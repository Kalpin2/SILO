import { BODY_SHAPE_PRESETS, VERTICAL_PROPORTIONS } from '../data/bodyPresets';
import { COLOR_BUCKETS, LAYER_SLOT_DEFAULT_Z, PALETTE_CATALOG } from '../data/styleCatalog';
import type {
  ColorBucket,
  LayerSlot,
  OutfitLayerPlacement,
  RecommendationLog,
  UserProfile,
  WardrobeItem,
} from '../db/schema';

export type RecommendFilter =
  | 'all'
  | 'ngampus'
  | 'nongkrong'
  | 'formal'
  | 'layering'
  | 'wishlist_mix';

export interface RecommendedOutfit {
  id: string;
  signature: string;
  title: string;
  matchPercent: number;
  reasons: Array<string>;
  styleTags: Array<string>;
  colorPairKey: string;
  layers: Array<OutfitLayerPlacement>;
}

const MIN_MEMORY_WEIGHT = 0.4;
const MAX_MEMORY_WEIGHT = 2.5;
const MAX_SAMPLED_COMBOS = 120;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function createPrng(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) >>> 0;
    return state / 4_294_967_296;
  };
}

function toPlacement(item: WardrobeItem, tuckIn: boolean): OutfitLayerPlacement {
  let zIndex = LAYER_SLOT_DEFAULT_Z[item.layerSlot];
  if (tuckIn && item.layerSlot === 'inner') {
    zIndex = 3;
  } else if (tuckIn && item.layerSlot === 'bottom') {
    zIndex = 4;
  }
  return {
    itemId: item.id,
    slot: item.layerSlot,
    x: 0,
    y: 0,
    scale: 1,
    rotation: 0,
    flipX: false,
    zIndex,
  };
}

function scoreColorHarmony(
  buckets: ReadonlyArray<ColorBucket>,
  favoritePalettes: ReadonlyArray<string>,
  colorPairWeights: Readonly<Record<string, number>>,
): { score: number; reason: string; pairKey: string } {
  const unique = [...new Set(buckets)].sort();
  const pairKey = unique.slice(0, 2).join(':');
  const pairMult = clamp(colorPairWeights[pairKey] ?? 1, MIN_MEMORY_WEIGHT, MAX_MEMORY_WEIGHT);

  let neutralCount = 0;
  let earthCount = 0;
  let accentCount = 0;

  for (const bucket of buckets) {
    const meta = COLOR_BUCKETS[bucket];
    if (meta.isNeutral) {
      neutralCount += 1;
    } else {
      accentCount += 1;
    }
    if (meta.isEarth) {
      earthCount += 1;
    }
  }

  let base = 0.64;
  let reason = 'Kombinasi warna kontras seimbang.';

  if (accentCount === 0) {
    base = 0.92;
    reason = 'Palet monokrom/netral bersih tanpa distraksi.';
  } else if (accentCount === 1 && neutralCount >= 1) {
    base = 0.88;
    reason = 'Warna netral menahan satu warna aksen agar tetap tajam.';
  } else if (earthCount >= 2) {
    base = 0.86;
    reason = 'Harmoni earth-tone menyatu lembut di pencahayaan siang.';
  }

  let paletteBoost = 0;
  for (const palId of favoritePalettes) {
    const pal = PALETTE_CATALOG.find((p) => p.id === palId);
    if (pal && buckets.some((b) => pal.buckets.includes(b))) {
      paletteBoost = 0.08;
      break;
    }
  }

  const normalized = clamp((base + paletteBoost) * (0.72 + pairMult * 0.28), 0, 1);
  return { score: normalized, reason, pairKey };
}

function matchesFilter(
  combo: ReadonlyArray<WardrobeItem>,
  filter: RecommendFilter,
): boolean {
  if (filter === 'all') {
    return true;
  }
  if (filter === 'layering') {
    return combo.some((i) => i.layerSlot === 'outer' || i.layerSlot === 'mid');
  }
  if (filter === 'wishlist_mix') {
    return combo.some((i) => i.source === 'marketplace');
  }
  if (filter === 'formal') {
    return combo.some(
      (i) => i.styleTags.includes('smart_casual') || i.styleTags.includes('clean_chic'),
    );
  }
  if (filter === 'ngampus') {
    return combo.some(
      (i) =>
        i.styleTags.includes('minimalist') ||
        i.styleTags.includes('streetwear') ||
        i.styleTags.includes('smart_casual'),
    );
  }
  return combo.some(
    (i) =>
      i.styleTags.includes('streetwear') ||
      i.styleTags.includes('vintage') ||
      i.styleTags.includes('y2k') ||
      i.styleTags.includes('dark_grunge'),
  );
}

export function generateRecommendations(
  profile: UserProfile,
  items: ReadonlyArray<WardrobeItem>,
  logs: ReadonlyArray<RecommendationLog>,
  options: { filter?: RecommendFilter; seed?: number; limit?: number } = {},
): Array<RecommendedOutfit> {
  if (items.length === 0) {
    return [];
  }

  const filter = options.filter ?? 'all';
  const limit = options.limit ?? 8;
  const rand = createPrng(options.seed ?? 42);

  const bySlot: Record<LayerSlot, Array<WardrobeItem>> = {
    inner: [],
    mid: [],
    outer: [],
    bottom: [],
    footwear: [],
    accessory: [],
  };

  for (const item of items) {
    bySlot[item.layerSlot].push(item);
  }

  const tops = [...bySlot.inner, ...bySlot.mid];
  const bottoms = bySlot.bottom;
  if (tops.length === 0 || bottoms.length === 0) {
    return [];
  }

  const skippedSignatures = new Set<string>();
  for (const log of logs) {
    if (log.action === 'skipped') {
      skippedSignatures.add(log.signature);
    }
  }

  const shapePreset = BODY_SHAPE_PRESETS[profile.bodyShape];
  const verticalMeta = VERTICAL_PROPORTIONS[profile.verticalProportion];
  const preferTuckIn = profile.verticalProportion === 'long_torso_short_legs';

  const seenSignatures = new Set<string>();
  const scored: Array<RecommendedOutfit> = [];
  const attempts = Math.min(MAX_SAMPLED_COMBOS * 2, 240);

  for (let i = 0; i < attempts && scored.length < MAX_SAMPLED_COMBOS; i += 1) {
    const innerPool = bySlot.inner;
    const midPool = bySlot.mid;
    const outerPool = bySlot.outer;
    const footwearPool = bySlot.footwear;

    const chosen: Array<WardrobeItem> = [];
    const usedSlots = new Set<LayerSlot>();

    const pickFrom = (pool: ReadonlyArray<WardrobeItem>): WardrobeItem | undefined => {
      if (pool.length === 0) {
        return undefined;
      }
      const idx = Math.floor(rand() * pool.length);
      return pool[idx];
    };

    const inner = pickFrom(innerPool);
    if (inner) {
      chosen.push(inner);
      usedSlots.add('inner');
    }

    const wantMid = midPool.length > 0 && (!inner || rand() < 0.45);
    if (wantMid) {
      const mid = pickFrom(midPool);
      if (mid && !usedSlots.has('mid')) {
        chosen.push(mid);
        usedSlots.add('mid');
      }
    }

    const wantOuter = outerPool.length > 0 && (filter === 'layering' || rand() < 0.65);
    if (wantOuter) {
      const outer = pickFrom(outerPool);
      if (outer && !usedSlots.has('outer')) {
        chosen.push(outer);
        usedSlots.add('outer');
      }
    }

    const bottom = pickFrom(bottoms);
    if (bottom && !usedSlots.has('bottom')) {
      chosen.push(bottom);
      usedSlots.add('bottom');
    }

    const shoe = pickFrom(footwearPool);
    if (shoe && !usedSlots.has('footwear')) {
      chosen.push(shoe);
      usedSlots.add('footwear');
    }

    if (chosen.length < 2) {
      continue;
    }

    const signature = chosen
      .map((item) => item.id)
      .sort()
      .join('|');
    if (seenSignatures.has(signature)) {
      continue;
    }
    seenSignatures.add(signature);

    if (!matchesFilter(chosen, filter)) {
      continue;
    }

    let bodyScore = 0.62;
    for (const item of chosen) {
      if (
        (item.layerSlot === 'inner' || item.layerSlot === 'mid' || item.layerSlot === 'outer') &&
        shapePreset.preferredTopFits.includes(item.fitType)
      ) {
        bodyScore += 0.14;
      }
      if (
        item.layerSlot === 'bottom' &&
        shapePreset.preferredBottomFits.includes(item.fitType)
      ) {
        bodyScore += 0.16;
      }
    }
    bodyScore = clamp(bodyScore, 0, 1);

    const tagSet = new Set<string>();
    for (const item of chosen) {
      for (const tag of item.styleTags) {
        tagSet.add(tag);
      }
    }
    const comboTags = [...tagSet];
    let styleHits = 0;
    let weightSum = 0;
    for (const tag of comboTags) {
      const w = clamp(profile.styleWeights[tag] ?? 1, MIN_MEMORY_WEIGHT, MAX_MEMORY_WEIGHT);
      weightSum += w;
      if (profile.favoriteStyles.includes(tag)) {
        styleHits += 1;
      }
    }
    const avgWeight = comboTags.length > 0 ? weightSum / comboTags.length : 1;
    const favRatio = comboTags.length > 0 ? styleHits / Math.max(1, profile.favoriteStyles.length) : 0;
    const styleScore = clamp((0.45 + favRatio * 0.45) * (0.65 + avgWeight * 0.35), 0, 1);

    const colorResult = scoreColorHarmony(
      chosen.map((item) => item.colorBucket),
      profile.favoritePalettes,
      profile.colorPairWeights,
    );

    const avgWear =
      chosen.reduce((acc, item) => acc + item.wearCount, 0) / chosen.length;
    let freshnessScore = clamp(1 - avgWear * 0.08, 0.35, 1);
    if (skippedSignatures.has(signature)) {
      freshnessScore *= 0.25;
    }

    const total =
      bodyScore * 30 +
      styleScore * 35 +
      colorResult.score * 25 +
      freshnessScore * 10;
    const matchPercent = Math.round(clamp(total, 0, 100));

    const reasons: Array<string> = [
      `Proporsi cocok untuk ${shapePreset.label} (${verticalMeta.shortLabel}).`,
      colorResult.reason,
    ];
    if (chosen.some((item) => item.source === 'marketplace')) {
      reasons.push('Memadukan item Wishlist dengan koleksi Owned Anda.');
    } else if (chosen.some((item) => item.layerSlot === 'outer')) {
      reasons.push('Layering outer memberi struktur bahu yang tegas.');
    }

    const titleLead = chosen.find((item) => item.layerSlot === 'outer') ?? chosen[0];
    scored.push({
      id: `rec-${i}-${signature.slice(0, 12)}`,
      signature,
      title: titleLead ? `${titleLead.name.split('—')[0]?.trim() ?? 'Studio'} Look` : 'Studio Look',
      matchPercent,
      reasons,
      styleTags: comboTags,
      colorPairKey: colorResult.pairKey,
      layers: chosen.map((item) => toPlacement(item, preferTuckIn)),
    });
  }

  scored.sort((a, b) => b.matchPercent - a.matchPercent);
  return scored.slice(0, limit);
}

export function updateMemoryWeights(
  current: {
    styleWeights: Record<string, number>;
    colorPairWeights: Record<string, number>;
  },
  log: Pick<RecommendationLog, 'styleTags' | 'colorPairKey' | 'action'>,
): {
  styleWeights: Record<string, number>;
  colorPairWeights: Record<string, number>;
} {
  const delta =
    log.action === 'saved' ? 0.18 : log.action === 'accepted' ? 0.1 : -0.12;

  const nextStyleWeights: Record<string, number> = { ...current.styleWeights };
  for (const tag of log.styleTags) {
    const prev = nextStyleWeights[tag] ?? 1;
    nextStyleWeights[tag] = Number(
      clamp(prev + delta, MIN_MEMORY_WEIGHT, MAX_MEMORY_WEIGHT).toFixed(3),
    );
  }

  const nextColorPairWeights: Record<string, number> = { ...current.colorPairWeights };
  if (log.colorPairKey) {
    const prev = nextColorPairWeights[log.colorPairKey] ?? 1;
    nextColorPairWeights[log.colorPairKey] = Number(
      clamp(prev + delta, MIN_MEMORY_WEIGHT, MAX_MEMORY_WEIGHT).toFixed(3),
    );
  }

  return {
    styleWeights: nextStyleWeights,
    colorPairWeights: nextColorPairWeights,
  };
}
