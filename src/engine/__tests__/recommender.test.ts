import { array, assert, constantFrom, integer, property, record } from 'fast-check';
import { describe, expect, it } from 'vitest';
import type {
  ColorBucket,
  FitType,
  LayerSlot,
  RecommendationLog,
  UserProfile,
  WardrobeItem,
} from '../../db/schema';
import { generateRecommendations, updateMemoryWeights } from '../recommender';

const ALL_SLOTS: ReadonlyArray<LayerSlot> = [
  'inner',
  'mid',
  'outer',
  'bottom',
  'footwear',
  'accessory',
];
const ALL_BUCKETS: ReadonlyArray<ColorBucket> = [
  'black',
  'white',
  'gray',
  'navy',
  'beige',
  'brown',
  'olive',
  'red',
  'blue',
];
const ALL_FITS: ReadonlyArray<FitType> = ['fitted', 'regular', 'oversized'];
const ALL_STYLES = ['minimalist', 'streetwear', 'smart_casual', 'clean_chic', 'vintage'];

const dummyBlob = new Blob([], { type: 'image/webp' });

const baseProfile: UserProfile = {
  id: 'me',
  gender: 'male',
  heightCm: 174,
  weightKg: 66,
  bodyZones: { chest: 'average', stomach: 'average', hips: 'average' },
  bodyShape: 'trapezoid',
  verticalProportion: 'balanced',
  bodyBuild: 'average',
  tweaks: {
    shoulderWidth: 0,
    waistWidth: 0,
    hipWidth: 0,
    limbThickness: 0,
    headScale: 0,
  },
  selfieFaceBlobs: [],
  activeSelfieIndex: 0,
  skinToneHex: '#DEB392',
  hairConfig: {
    mode: 'custom_overlay',
    styleId: 'm_two_block',
    colorHex: '#181818',
    shoulderFall: 'front',
    scaleOffset: 0,
  },
  favoriteStyles: ['minimalist', 'smart_casual'],
  favoritePalettes: ['monochrome', 'earth_tone'],
  fitPreference: 'regular',
  runwayModeDesktop: '3d_ring',
  runwayModeMobile: 'catwalk_cinema',
  styleWeights: { minimalist: 1.2 },
  colorPairWeights: {},
  onboardingCompleted: true,
  updatedAt: 1,
};

const itemArb = record({
  idx: integer({ min: 1, max: 500 }),
  slot: constantFrom(...ALL_SLOTS),
  bucket: constantFrom(...ALL_BUCKETS),
  fit: constantFrom(...ALL_FITS),
  style: constantFrom(...ALL_STYLES),
  source: constantFrom<'closet' | 'marketplace'>('closet', 'marketplace'),
  wearCount: integer({ min: 0, max: 20 }),
}).map((r): WardrobeItem => ({
  id: `item-${r.idx}-${r.slot}`,
  name: `Piece ${r.idx}`,
  source: r.source,
  layerSlot: r.slot,
  styleTags: [r.style],
  fitType: r.fit,
  dominantHex: '#1A1A1A',
  colorBucket: r.bucket,
  imageBlob: dummyBlob,
  isStarter: false,
  wearCount: r.wearCount,
  createdAt: r.idx,
}));

const logEventArb = record({
  styleTags: array(constantFrom(...ALL_STYLES), { minLength: 1, maxLength: 3 }),
  colorPairKey: constantFrom('black:white', 'beige:brown', 'gray:navy'),
  action: constantFrom<'saved' | 'accepted' | 'skipped'>('saved', 'accepted', 'skipped'),
});

describe('recommender invariants', () => {
  it('never throws on empty/partial closets, never duplicates exclusive slots, and emits valid scores & reasons', async () => {
    await assert(
      property(
        array(itemArb, { minLength: 0, maxLength: 40 }),
        integer({ min: 1, max: 1000 }),
        (items, seed) => {
          const recs = generateRecommendations(baseProfile, items, [], { seed, limit: 8 });

          for (const rec of recs) {
            expect(Number.isInteger(rec.matchPercent)).toBe(true);
            expect(rec.matchPercent).toBeGreaterThanOrEqual(0);
            expect(rec.matchPercent).toBeLessThanOrEqual(100);
            expect(rec.reasons.length).toBeGreaterThanOrEqual(1);

            const exclusiveSeen = new Set<LayerSlot>();
            for (const layer of rec.layers) {
              if (
                layer.slot === 'inner' ||
                layer.slot === 'bottom' ||
                layer.slot === 'footwear'
              ) {
                expect(exclusiveSeen.has(layer.slot)).toBe(false);
                exclusiveSeen.add(layer.slot);
              }
            }
          }
        },
      ),
      { numRuns: 120 },
    );
  });

  it('strictly clamps styleWeights and colorPairWeights inside [0.4, 2.5]', async () => {
    await assert(
      property(array(logEventArb, { minLength: 1, maxLength: 40 }), (events) => {
        let weights: {
          styleWeights: Record<string, number>;
          colorPairWeights: Record<string, number>;
        } = { styleWeights: {}, colorPairWeights: {} };

        for (const ev of events) {
          weights = updateMemoryWeights(weights, ev);
          for (const val of Object.values(weights.styleWeights)) {
            expect(val).toBeGreaterThanOrEqual(0.4);
            expect(val).toBeLessThanOrEqual(2.5);
          }
          for (const val of Object.values(weights.colorPairWeights)) {
            expect(val).toBeGreaterThanOrEqual(0.4);
            expect(val).toBeLessThanOrEqual(2.5);
          }
        }
      }),
      { numRuns: 120 },
    );
  });

  it('scores an 80-item closet in under 15ms', () => {
    const eightyItems: Array<WardrobeItem> = Array.from({ length: 80 }, (_, idx) => ({
      id: `bench-${idx}`,
      name: `Garment ${idx}`,
      source: idx % 4 === 0 ? 'marketplace' : 'closet',
      layerSlot: ALL_SLOTS[idx % ALL_SLOTS.length] ?? 'inner',
      styleTags: [ALL_STYLES[idx % ALL_STYLES.length] ?? 'minimalist'],
      fitType: ALL_FITS[idx % ALL_FITS.length] ?? 'regular',
      dominantHex: '#222222',
      colorBucket: ALL_BUCKETS[idx % ALL_BUCKETS.length] ?? 'black',
      imageBlob: dummyBlob,
      isStarter: false,
      wearCount: idx % 5,
      createdAt: idx,
    }));

    const logs: Array<RecommendationLog> = [];
    const start = performance.now();
    const recs = generateRecommendations(baseProfile, eightyItems, logs, { seed: 77, limit: 8 });
    const elapsedMs = performance.now() - start;

    expect(recs.length).toBeGreaterThan(0);
    expect(elapsedMs).toBeLessThan(15);
  });
});
