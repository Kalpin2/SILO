import { COLOR_BUCKETS } from '../data/styleCatalog';
import type { ColorBucket, LayerSlot, WardrobeItem } from '../db/schema';

export interface PaletteShare {
  bucket: ColorBucket;
  label: string;
  hex: string;
  count: number;
  percent: number;
}

export interface ClosetAnalytics {
  totalCount: number;
  ownedCount: number;
  wishlistCount: number;
  wishlistTotalIdr: number;
  paletteShares: Array<PaletteShare>;
  slotCounts: Record<LayerSlot, number>;
  gapInsight: string;
}

const DARK_BUCKETS: ReadonlySet<ColorBucket> = new Set(['black', 'navy', 'brown', 'gray']);

export function computeClosetAnalytics(
  items: ReadonlyArray<WardrobeItem>,
): ClosetAnalytics {
  const slotCounts: Record<LayerSlot, number> = {
    inner: 0,
    mid: 0,
    outer: 0,
    bottom: 0,
    footwear: 0,
    accessory: 0,
  };

  let ownedCount = 0;
  let wishlistCount = 0;
  let wishlistTotalIdr = 0;
  const bucketCounts = new Map<ColorBucket, number>();

  for (const item of items) {
    slotCounts[item.layerSlot] += 1;
    if (item.source === 'marketplace') {
      wishlistCount += 1;
      if (item.priceIdr !== undefined && Number.isFinite(item.priceIdr) && item.priceIdr > 0) {
        wishlistTotalIdr += item.priceIdr;
      }
    } else {
      ownedCount += 1;
    }
    bucketCounts.set(item.colorBucket, (bucketCounts.get(item.colorBucket) ?? 0) + 1);
  }

  const totalCount = items.length;
  const paletteShares: Array<PaletteShare> = [];

  if (totalCount > 0) {
    const sorted = [...bucketCounts.entries()].sort((a, b) => b[1] - a[1]);
    const topFive = sorted.slice(0, 5);
    const coveredTotal = topFive.reduce((acc, [, count]) => acc + count, 0);

    const exactShares = topFive.map(([bucket, count]) => {
      const exact = (count / coveredTotal) * 100;
      const floored = Math.floor(exact);
      return {
        bucket,
        count,
        floored,
        remainder: exact - floored,
      };
    });

    let remaining = 100 - exactShares.reduce((acc, entry) => acc + entry.floored, 0);
    const byRemainder = [...exactShares].sort((a, b) => b.remainder - a.remainder);
    for (let i = 0; i < byRemainder.length && remaining > 0; i += 1) {
      const target = byRemainder[i];
      if (target) {
        target.floored += 1;
        remaining -= 1;
      }
    }

    for (const entry of exactShares) {
      const meta = COLOR_BUCKETS[entry.bucket];
      paletteShares.push({
        bucket: entry.bucket,
        label: meta.label,
        hex: meta.hex,
        count: entry.count,
        percent: entry.floored,
      });
    }
  }

  let gapInsight = 'Lemari masih kosong—unggah baju pertama atau tempel screenshot marketplace.';
  if (totalCount > 0) {
    const darkCount = items.filter((item) => DARK_BUCKETS.has(item.colorBucket)).length;
    const darkRatio = darkCount / totalCount;
    if (slotCounts.outer === 0) {
      gapInsight = 'Belum ada outer layering; tambahkan jaket atau blazer untuk variasi siluet.';
    } else if (slotCounts.bottom === 0) {
      gapInsight = 'Belum ada bawahan di lemari; tambahkan celana atau rok untuk padu padan lengkap.';
    } else if (darkRatio >= 0.7) {
      gapInsight = `Warna gelap dominan (${Math.round(darkRatio * 100)}%); tambahkan item netral terang untuk keseimbangan.`;
    } else if (slotCounts.footwear === 0) {
      gapInsight = 'Tambahkan minimal 1 sepatu agar siluet full-body di Studio makin utuh.';
    } else {
      gapInsight = `Capsule seimbang (${ownedCount} owned · ${wishlistCount} wishlist) siap dipadukan di Studio.`;
    }
  }

  return {
    totalCount,
    ownedCount,
    wishlistCount,
    wishlistTotalIdr,
    paletteShares,
    slotCounts,
    gapInsight,
  };
}
