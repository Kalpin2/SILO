import {
  array,
  assert,
  boolean,
  constantFrom,
  double,
  integer,
  oneof,
  property,
  record,
} from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { HairConfig, LayerSlot, OutfitLayerPlacement } from '../../db/schema';
import type { StudioSnapshot } from '../studioHistory';
import {
  canRedo,
  canUndo,
  captureCompareSlotA,
  createStudioHistory,
  getCurrentSnapshot,
  MAX_STUDIO_HISTORY,
  pushStudioState,
  redoStudioState,
  undoStudioState,
} from '../studioHistory';

const ALL_SLOTS: ReadonlyArray<LayerSlot> = [
  'inner',
  'mid',
  'outer',
  'bottom',
  'footwear',
  'accessory',
];

const layerArb = record<OutfitLayerPlacement>({
  itemId: integer({ min: 1, max: 50 }).map((n) => `item-${n}`),
  slot: constantFrom(...ALL_SLOTS),
  x: integer({ min: -50, max: 50 }),
  y: integer({ min: -50, max: 50 }),
  scale: double({ min: 0.6, max: 1.6, noNaN: true }),
  rotation: integer({ min: -15, max: 15 }),
  flipX: boolean(),
  zIndex: integer({ min: 2, max: 7 }),
});

const hairArb = record<HairConfig>({
  mode: constantFrom<'selfie_original' | 'custom_overlay'>('selfie_original', 'custom_overlay'),
  styleId: constantFrom('m_two_block', 'f_long_straight', 'f_hijab_pashmina'),
  colorHex: constantFrom('#181818', '#34261E', '#4B5540'),
  shoulderFall: constantFrom<'front' | 'back'>('front', 'back'),
  scaleOffset: double({ min: -0.1, max: 0.1, noNaN: true }),
});

const snapshotArb = record<StudioSnapshot>({
  layers: array(layerArb, { minLength: 0, maxLength: 6 }),
  hairConfig: hairArb,
});

const opArb = oneof(
  record({ type: constantFrom<'push'>('push'), snapshot: snapshotArb }),
  record({ type: constantFrom<'undo'>('undo') }),
  record({ type: constantFrom<'redo'>('redo') }),
);

describe('studioHistory invariants', () => {
  it('never exceeds 30 entries and preserves cursor bounds across arbitrary sequences', async () => {
    await assert(
      property(snapshotArb, array(opArb, { minLength: 1, maxLength: 80 }), (initial, ops) => {
        let state = createStudioHistory(initial);

        for (const op of ops) {
          if (op.type === 'push') {
            state = pushStudioState(state, op.snapshot);
            expect(canRedo(state)).toBe(false);
          } else if (op.type === 'undo') {
            state = undoStudioState(state);
          } else {
            state = redoStudioState(state);
          }

          expect(state.entries.length).toBeGreaterThanOrEqual(1);
          expect(state.entries.length).toBeLessThanOrEqual(MAX_STUDIO_HISTORY);
          expect(state.cursor).toBeGreaterThanOrEqual(0);
          expect(state.cursor).toBeLessThan(state.entries.length);
        }
      }),
      { numRuns: 120 },
    );
  });

  it('satisfies undo/redo symmetry and truncates redo branch cleanly on new push', async () => {
    await assert(
      property(
        snapshotArb,
        snapshotArb,
        snapshotArb,
        (s0, s1, s2) => {
          let state = createStudioHistory(s0);
          state = pushStudioState(state, s1);

          expect(canUndo(state)).toBe(true);
          const beforeUndo = getCurrentSnapshot(state);
          const undone = undoStudioState(state);
          expect(getCurrentSnapshot(undone)).toEqual(s0);
          expect(canRedo(undone)).toBe(true);

          const redone = redoStudioState(undone);
          expect(getCurrentSnapshot(redone)).toEqual(beforeUndo);

          const branched = pushStudioState(undone, s2);
          expect(canRedo(branched)).toBe(false);
          expect(getCurrentSnapshot(branched)).toEqual(s2);
        },
      ),
      { numRuns: 120 },
    );
  });

  it('keeps A/B snapshotA strictly immutable while Slot B mutates', async () => {
    await assert(
      property(snapshotArb, array(snapshotArb, { minLength: 1, maxLength: 12 }), (base, edits) => {
        let state = createStudioHistory(base);
        state = captureCompareSlotA(state);
        const frozenA = JSON.stringify(state.snapshotA);

        for (const next of edits) {
          state = pushStudioState(state, next);
        }
        state = undoStudioState(state);

        expect(JSON.stringify(state.snapshotA)).toBe(frozenA);
      }),
      { numRuns: 120 },
    );
  });
});
