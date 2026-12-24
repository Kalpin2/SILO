import Dexie from 'dexie';
import type { EntityTable } from 'dexie';

export type Gender = 'male' | 'female';

export type BodyShape =
  | 'rectangle'
  | 'trapezoid'
  | 'v_taper'
  | 'y_taper'
  | 'triangle'
  | 'oval'
  | 'hourglass'
  | 'pear'
  | 'inverted_triangle'
  | 'apple'
  | 'diamond';

export type VerticalProportion =
  | 'short_torso_long_legs'
  | 'balanced'
  | 'long_torso_short_legs';

export type BodyBuild = 'slim' | 'average' | 'athletic' | 'broad_curvy';
export type ZoneLevel = 'slimmer' | 'average' | 'fuller';
export type FitPreference = 'close' | 'regular' | 'relaxed';
export type RunwayMode = '3d_ring' | 'catwalk_cinema' | 'classic_queue';
export type LayerSlot = 'inner' | 'mid' | 'outer' | 'bottom' | 'footwear' | 'accessory';
export type FitType = 'fitted' | 'regular' | 'oversized';
export type SizeLabel = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';

export type ColorBucket =
  | 'black'
  | 'white'
  | 'gray'
  | 'navy'
  | 'beige'
  | 'brown'
  | 'olive'
  | 'red'
  | 'blue'
  | 'green'
  | 'yellow'
  | 'purple'
  | 'pink';

export interface BodyZones {
  chest: ZoneLevel;
  stomach: ZoneLevel;
  hips: ZoneLevel;
}

export interface HairConfig {
  mode: 'selfie_original' | 'custom_overlay';
  styleId: string;
  colorHex: string;
  shoulderFall: 'front' | 'back';
  scaleOffset: number;
}

export interface SizeMeasurementRow {
  size: SizeLabel;
  chestCm?: number;
  waistCm?: number;
  hipCm?: number;
  lengthCm?: number;
}

export interface GarmentSizeChart {
  source: 'standard_asia' | 'standard_eu' | 'parsed_text' | 'ocr' | 'manual';
  rows: Array<SizeMeasurementRow>;
}

export interface UserProfile {
  id: 'me';
  gender: Gender;
  heightCm: number;
  weightKg: number;
  bodyZones: BodyZones;
  bodyShape: BodyShape;
  verticalProportion: VerticalProportion;
  bodyBuild: BodyBuild;
  tweaks: {
    shoulderWidth: number;
    waistWidth: number;
    hipWidth: number;
    limbThickness: number;
    headScale: number;
  };
  selfieFaceBlobs: Array<Blob>;
  activeSelfieIndex: number;
  skinToneHex: string;
  hairConfig: HairConfig;
  favoriteStyles: Array<string>;
  favoritePalettes: Array<string>;
  fitPreference: FitPreference;
  runwayModeDesktop: RunwayMode;
  runwayModeMobile: RunwayMode;
  styleWeights: Record<string, number>;
  colorPairWeights: Record<string, number>;
  onboardingCompleted: boolean;
  updatedAt: number;
}

export interface WardrobeItem {
  id: string;
  name: string;
  source: 'closet' | 'marketplace';
  marketplaceUrl?: string;
  priceIdr?: number;
  layerSlot: LayerSlot;
  styleTags: Array<string>;
  fitType: FitType;
  dominantHex: string;
  colorBucket: ColorBucket;
  sizeChart?: GarmentSizeChart;
  imageBlob: Blob;
  isStarter: boolean;
  wearCount: number;
  createdAt: number;
}

export interface OutfitLayerPlacement {
  itemId: string;
  slot: LayerSlot;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  flipX: boolean;
  zIndex: number;
}

export interface SavedOutfit {
  id: string;
  name: string;
  occasion: string;
  styleTags: Array<string>;
  layers: Array<OutfitLayerPlacement>;
  hairSnapshot: HairConfig;
  compositePreviewBlob: Blob;
  tryOnResultBlob?: Blob;
  isFavorite: boolean;
  createdAt: number;
}

export interface RecommendationLog {
  id: string;
  signature: string;
  styleTags: Array<string>;
  colorPairKey: string;
  action: 'saved' | 'accepted' | 'skipped';
  timestamp: number;
}

export interface TryOnCacheEntry {
  hash: string;
  resultBlob: Blob;
  spaceId: string;
  createdAt: number;
}

export class SiloDB extends Dexie {
  profile!: EntityTable<UserProfile, 'id'>;
  items!: EntityTable<WardrobeItem, 'id'>;
  outfits!: EntityTable<SavedOutfit, 'id'>;
  logs!: EntityTable<RecommendationLog, 'id'>;
  tryOnCache!: EntityTable<TryOnCacheEntry, 'hash'>;

  constructor() {
    super('silo_local_v1');
    this.version(1).stores({
      profile: 'id',
      items: 'id, source, layerSlot, colorBucket, createdAt',
      outfits: 'id, occasion, isFavorite, createdAt',
      logs: 'id, signature, action, timestamp',
      tryOnCache: 'hash, createdAt',
    });
  }
}

export const db = new SiloDB();
