import { array, assert, constantFrom, integer, option, property, record } from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { ColorBucket, FitType, LayerSlot, WardrobeItem } from '../../db/schema';
import { computeClosetAnalytics } from '../closetAnalytics';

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
  'green',
  'yellow',
  'purple',
  'pink',
];
const ALL_SLOTS: ReadonlyArray<LayerSlot> = [
  'inner',
  'mid',
  'outer',
  'bottom',
  'footwear',
  'accessory',
];
const ALL_FITS: ReadonlyArray<FitType> = ['fitted', 'regular', 'oversized'];

const dummyBlob = new Blob([], { type: 'image/webp' });

const itemArb = record({
  id: integer({ min: 1, max: 10_000 }).map((n) => `item-${n}`),
  source: constantFrom<'closet' | 'marketplace'>('closet', 'marketplace'),
  priceIdr: option(integer({ min: 10_000, max: 5_000_000 }), { nil: undefined }),
  layerSlot: constantFrom(...ALL_SLOTS),
  fitType: constantFrom(...ALL_FITS),
  colorBucket: constantFrom(...ALL_BUCKETS),
}).map((raw): WardrobeItem => {
  const item: WardrobeItem = {
    id: raw.id,
    name: raw.id,
    source: raw.source,
    layerSlot: raw.layerSlot,
    styleTags: ['minimalist'],
    fitType: raw.fitType,
    dominantHex: '#1A1A1A',
    colorBucket: raw.colorBucket,
    imageBlob: dummyBlob,
    isStarter: false,
    wearCount: 0,
    createdAt: 1,
  };
  if (raw.priceIdr !== undefined) {
    item.priceIdr = raw.priceIdr;
  }
  return item;
});

describe('closetAnalytics invariants', () => {
  it('maintains palette sum in [99,101] (or 0 when empty) and exact wishlist IDR total with zero NaN', async () => {
    await assert(
      property(array(itemArb, { minLength: 0, maxLength: 100 }), (items) => {
        const analytics = computeClosetAnalytics(items);

        expect(analytics.totalCount).toBe(items.length);
        expect(analytics.ownedCount + analytics.wishlistCount).toBe(items.length);
        expect(Number.isNaN(analytics.wishlistTotalIdr)).toBe(false);

        const expectedWishlistIdr = items
          .filter((item) => item.source === 'marketplace')
          .reduce((acc, item) => acc + (item.priceIdr ?? 0), 0);
        expect(analytics.wishlistTotalIdr).toBe(expectedWishlistIdr);

        const percentSum = analytics.paletteShares.reduce((acc, share) => acc + share.percent, 0);
        if (items.length === 0) {
          expect(percentSum).toBe(0);
          expect(analytics.paletteShares.length).toBe(0);
        } else {
          expect(percentSum).toBeGreaterThanOrEqual(99);
          expect(percentSum).toBeLessThanOrEqual(101);
        }
      }),
      { numRuns: 120 },
    );
  });
});
