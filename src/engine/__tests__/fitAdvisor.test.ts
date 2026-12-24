import { assert, constantFrom, double, integer, property, record } from 'fast-check';
import { describe, expect, it } from 'vitest';
import { getStandardSizeChart } from '../../data/sizeStandards';
import type {
  BodyBuild,
  BodyShape,
  FitPreference,
  Gender,
  LayerSlot,
  SizeLabel,
  ZoneLevel,
} from '../../db/schema';
import { evaluateFitAdvisor } from '../fitAdvisor';

const SIZE_INDEX: Record<SizeLabel, number> = {
  XS: 0,
  S: 1,
  M: 2,
  L: 3,
  XL: 4,
  XXL: 5,
};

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
const ALL_BUILDS: ReadonlyArray<BodyBuild> = ['slim', 'average', 'athletic', 'broad_curvy'];
const ALL_ZONES: ReadonlyArray<ZoneLevel> = ['slimmer', 'average', 'fuller'];
const ALL_PREFS: ReadonlyArray<FitPreference> = ['close', 'regular', 'relaxed'];
const MEASURABLE_SLOTS: ReadonlyArray<LayerSlot> = ['inner', 'mid', 'outer', 'bottom'];

const profileBaseArb = record({
  gender: constantFrom(...ALL_GENDERS),
  heightCm: integer({ min: 140, max: 210 }),
  weightKg: integer({ min: 35, max: 140 }),
  bodyZones: record({
    chest: constantFrom(...ALL_ZONES),
    stomach: constantFrom(...ALL_ZONES),
    hips: constantFrom(...ALL_ZONES),
  }),
  bodyShape: constantFrom(...ALL_SHAPES),
  bodyBuild: constantFrom(...ALL_BUILDS),
  tweaks: record({
    shoulderWidth: double({ min: -1, max: 1, noNaN: true }),
    waistWidth: double({ min: -1, max: 1, noNaN: true }),
    hipWidth: double({ min: -1, max: 1, noNaN: true }),
    limbThickness: double({ min: -1, max: 1, noNaN: true }),
    headScale: double({ min: -1, max: 1, noNaN: true }),
  }),
});

describe('fitAdvisor invariants', () => {
  it('guarantees non-decreasing zone deltas for ordered sizes and integer [0,100] fitMatchPercent', async () => {
    await assert(
      property(
        profileBaseArb,
        constantFrom(...ALL_PREFS),
        constantFrom(...MEASURABLE_SLOTS),
        constantFrom('standard_asia', 'standard_eu'),
        (base, fitPreference, slot, region) => {
          const chart = getStandardSizeChart(base.gender, slot, region);
          const result = evaluateFitAdvisor({ ...base, fitPreference }, chart, slot);

          expect(result.evaluations.length).toBe(chart.rows.length);

          for (let i = 0; i < result.evaluations.length; i += 1) {
            const ev = result.evaluations[i];
            expect(ev).toBeDefined();
            if (!ev) {
              continue;
            }
            expect(Number.isInteger(ev.fitMatchPercent)).toBe(true);
            expect(ev.fitMatchPercent).toBeGreaterThanOrEqual(0);
            expect(ev.fitMatchPercent).toBeLessThanOrEqual(100);
            expect(Number.isNaN(ev.fitMatchPercent)).toBe(false);

            if (i > 0) {
              const prev = result.evaluations[i - 1];
              if (prev) {
                for (let z = 0; z < ev.zones.length; z += 1) {
                  const curZone = ev.zones[z];
                  const prevZone = prev.zones[z];
                  if (curZone && prevZone) {
                    expect(curZone.deltaCm).toBeGreaterThanOrEqual(prevZone.deltaCm);
                  }
                }
              }
            }
          }
        },
      ),
      { numRuns: 120 },
    );
  });

  it('never recommends a smaller size when moving close -> regular -> relaxed', async () => {
    await assert(
      property(
        profileBaseArb,
        constantFrom(...MEASURABLE_SLOTS),
        constantFrom('standard_asia', 'standard_eu'),
        (base, slot, region) => {
          const chart = getStandardSizeChart(base.gender, slot, region);
          const closeRec = evaluateFitAdvisor({ ...base, fitPreference: 'close' }, chart, slot);
          const regularRec = evaluateFitAdvisor({ ...base, fitPreference: 'regular' }, chart, slot);
          const relaxedRec = evaluateFitAdvisor({ ...base, fitPreference: 'relaxed' }, chart, slot);

          expect(SIZE_INDEX[regularRec.recommendedSize]).toBeGreaterThanOrEqual(
            SIZE_INDEX[closeRec.recommendedSize],
          );
          expect(SIZE_INDEX[relaxedRec.recommendedSize]).toBeGreaterThanOrEqual(
            SIZE_INDEX[regularRec.recommendedSize],
          );
        },
      ),
      { numRuns: 120 },
    );
  });
});
