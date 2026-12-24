import { assert, constantFrom, double, integer, property, record } from 'fast-check';
import { describe, expect, it } from 'vitest';
import { GENDER_BODY_SHAPES } from '../../data/bodyPresets';
import type {
  BodyBuild,
  BodyShape,
  Gender,
  LayerSlot,
  VerticalProportion,
  ZoneLevel,
} from '../../db/schema';
import {
  AVATAR_VIEWBOX_HEIGHT,
  AVATAR_VIEWBOX_WIDTH,
  computeBodyGeometry,
  inferBodyShapeFromZones,
} from '../bodyGeometry';

const ALL_GENDERS: ReadonlyArray<Gender> = ['male', 'female'];
const ALL_SHAPES: ReadonlyArray<BodyShape> = [
  'rectangle',
  'trapezoid',
  'v_taper',
  'y_taper',
  'triangle',
  'oval',
  'hourglass',
  'pear',
  'inverted_triangle',
  'apple',
  'diamond',
];
const ALL_VERTICALS: ReadonlyArray<VerticalProportion> = [
  'short_torso_long_legs',
  'balanced',
  'long_torso_short_legs',
];
const ALL_BUILDS: ReadonlyArray<BodyBuild> = ['slim', 'average', 'athletic', 'broad_curvy'];
const ALL_ZONES: ReadonlyArray<ZoneLevel> = ['slimmer', 'average', 'fuller'];
const ALL_SLOTS: ReadonlyArray<LayerSlot> = [
  'inner',
  'mid',
  'outer',
  'bottom',
  'footwear',
  'accessory',
];

const bodyInputArb = record({
  gender: constantFrom(...ALL_GENDERS),
  heightCm: integer({ min: 140, max: 210 }),
  weightKg: integer({ min: 35, max: 140 }),
  bodyShape: constantFrom(...ALL_SHAPES),
  verticalProportion: constantFrom(...ALL_VERTICALS),
  bodyBuild: constantFrom(...ALL_BUILDS),
  tweaks: record({
    shoulderWidth: double({ min: -1, max: 1, noNaN: true }),
    waistWidth: double({ min: -1, max: 1, noNaN: true }),
    hipWidth: double({ min: -1, max: 1, noNaN: true }),
    limbThickness: double({ min: -1, max: 1, noNaN: true }),
    headScale: double({ min: -1, max: 1, noNaN: true }),
  }),
});

describe('bodyGeometry invariants', () => {
  it('preserves strict vertical monotonicity and finite viewBox bounds across all extremes', async () => {
    await assert(
      property(bodyInputArb, (input) => {
        const g = computeBodyGeometry(input);

        const yOrder = [
          g.rulerTopY,
          g.headCenter.y,
          g.neckY,
          g.shoulderY,
          g.chestY,
          g.waistY,
          g.hipY,
          g.crotchY,
          g.kneeY,
          g.ankleY,
          g.footBottomY,
          AVATAR_VIEWBOX_HEIGHT,
        ];

        for (let i = 0; i < yOrder.length; i += 1) {
          const val = yOrder[i];
          expect(val).toBeDefined();
          expect(Number.isFinite(val)).toBe(true);
          if (i > 0) {
            const prev = yOrder[i - 1] ?? 0;
            expect(val ?? 0).toBeGreaterThan(prev);
          }
        }

        const positiveWidths = [
          g.headRx,
          g.headRy,
          g.neckHalfW,
          g.shoulderHalfW,
          g.chestHalfW,
          g.waistHalfW,
          g.hipHalfW,
          g.thighHalfW,
          g.kneeHalfW,
          g.ankleHalfW,
          g.armMetrics.armThickness,
        ];

        for (const w of positiveWidths) {
          expect(Number.isFinite(w)).toBe(true);
          expect(w).toBeGreaterThan(0);
          expect(g.centerX + w).toBeLessThan(AVATAR_VIEWBOX_WIDTH);
          expect(g.centerX - w).toBeGreaterThan(0);
        }
      }),
      { numRuns: 150 },
    );
  });

  it('keeps arms non-collapsing and strictly outside torso boundaries', async () => {
    await assert(
      property(bodyInputArb, (input) => {
        const g = computeBodyGeometry(input);
        const torsoOuterElbow = g.centerX + Math.max(g.chestHalfW, g.waistHalfW);
        const torsoOuterWrist = g.centerX + Math.max(g.waistHalfW, g.hipHalfW);

        expect(g.armMetrics.elbowInnerX).toBeGreaterThan(torsoOuterElbow);
        expect(g.armMetrics.wristInnerX).toBeGreaterThan(torsoOuterWrist);
        expect(g.armMetrics.elbowOuterX).toBeGreaterThan(g.armMetrics.elbowInnerX);
        expect(g.armMetrics.wristOuterX).toBeGreaterThan(g.armMetrics.wristInnerX);
        expect(g.armMetrics.elbowOuterX).toBeLessThan(AVATAR_VIEWBOX_WIDTH);
        expect(g.armMetrics.wristOuterX).toBeLessThan(AVATAR_VIEWBOX_WIDTH);
      }),
      { numRuns: 150 },
    );
  });

  it('emits strictly positive snapBoxes inside 400x760 for every LayerSlot', async () => {
    await assert(
      property(bodyInputArb, (input) => {
        const g = computeBodyGeometry(input);
        for (const slot of ALL_SLOTS) {
          const box = g.snapBoxes[slot];
          expect(Number.isFinite(box.x)).toBe(true);
          expect(Number.isFinite(box.y)).toBe(true);
          expect(Number.isFinite(box.width)).toBe(true);
          expect(Number.isFinite(box.height)).toBe(true);
          expect(box.width).toBeGreaterThan(0);
          expect(box.height).toBeGreaterThan(0);
          expect(box.x).toBeGreaterThanOrEqual(0);
          expect(box.y).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width).toBeLessThanOrEqual(AVATAR_VIEWBOX_WIDTH);
          expect(box.y + box.height).toBeLessThanOrEqual(AVATAR_VIEWBOX_HEIGHT);
        }

        expect(g.snapBoxes.inner.width).toBeGreaterThanOrEqual(g.shoulderHalfW * 2);
        expect(g.snapBoxes.mid.width).toBeGreaterThanOrEqual(g.snapBoxes.inner.width);
        expect(g.snapBoxes.outer.width).toBeGreaterThanOrEqual(g.snapBoxes.mid.width);

        expect(g.snapBoxes.bottom.width).toBeGreaterThanOrEqual(g.hipHalfW * 2);
        expect(g.snapBoxes.bottom.y).toBeLessThanOrEqual(g.waistY);
        expect(g.snapBoxes.bottom.y + g.snapBoxes.bottom.height).toBeGreaterThanOrEqual(
          g.ankleY - 12,
        );

        expect(g.snapBoxes.footwear.y).toBeGreaterThanOrEqual(g.kneeY);
        expect(g.snapBoxes.footwear.y + g.snapBoxes.footwear.height).toBeGreaterThanOrEqual(
          g.ankleY,
        );
        expect(g.snapBoxes.footwear.width).toBeGreaterThanOrEqual(g.hipHalfW * 1.8);
      }),
      { numRuns: 150 },
    );
  });

  it('always infers a gender-valid BodyShape for every 3-zone combination', async () => {
    await assert(
      property(
        constantFrom(...ALL_GENDERS),
        constantFrom(...ALL_ZONES),
        constantFrom(...ALL_ZONES),
        constantFrom(...ALL_ZONES),
        (gender, chest, stomach, hips) => {
          const inferred = inferBodyShapeFromZones(gender, { chest, stomach, hips });
          expect(GENDER_BODY_SHAPES[gender]).toContain(inferred);
        },
      ),
      { numRuns: 100 },
    );
  });
});
