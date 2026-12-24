import { assert, boolean, constantFrom, integer, property } from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { RunwayMode } from '../../db/schema';
import { computeRunwayWindow, MAX_MOUNTED_RUNWAY_LOOKS } from '../runwayMath';

const ALL_MODES: ReadonlyArray<RunwayMode> = [
  '3d_ring',
  'catwalk_cinema',
  'classic_queue',
];

describe('runwayMath invariants', () => {
  it('mounts at most min(5, total) unique looks with center exclusivity and zero blur', async () => {
    await assert(
      property(
        integer({ min: 1, max: 60 }),
        integer({ min: -50, max: 120 }),
        constantFrom(...ALL_MODES),
        boolean(),
        (total, activeIndex, mode, isMobile) => {
          const slots = computeRunwayWindow(total, activeIndex, mode, isMobile);

          expect(slots.length).toBeLessThanOrEqual(Math.min(MAX_MOUNTED_RUNWAY_LOOKS, total));
          expect(slots.length).toBeGreaterThanOrEqual(1);

          const indices = new Set(slots.map((s) => s.index));
          expect(indices.size).toBe(slots.length);

          const center = slots.find((s) => s.offset === 0);
          expect(center).toBeDefined();
          if (!center) {
            return;
          }

          expect(center.opacity).toBe(1);
          expect(center.showPins).toBe(true);

          for (const slot of slots) {
            expect(slot.cssTransform.toLowerCase()).not.toContain('blur');
            expect(slot.showPins).toBe(slot.offset === 0);
            if (slot.offset !== 0) {
              expect(slot.zIndex).toBeLessThan(center.zIndex);
              expect(slot.opacity).toBeLessThan(1);
            }
          }
        },
      ),
      { numRuns: 150 },
    );
  });

  it('returns empty array when total <= 0', () => {
    expect(computeRunwayWindow(0, 0, '3d_ring', false)).toEqual([]);
    expect(computeRunwayWindow(-3, 1, 'catwalk_cinema', true)).toEqual([]);
  });
});
