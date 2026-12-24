import type { ColorBucket, LayerSlot } from '../db/schema';

export interface StyleOption {
  id: string;
  label: string;
  description: string;
}

export const STYLE_CATALOG: ReadonlyArray<StyleOption> = [
  { id: 'streetwear', label: 'Streetwear', description: 'Boxy, layered, grafis tegas, siluet santai' },
  { id: 'minimalist', label: 'Minimalist', description: 'Potongan bersih, monokrom, tanpa distraksi' },
  { id: 'dark_grunge', label: 'Dark Grunge', description: 'Washed black, charcoal, layering kontras' },
  { id: 'vintage', label: 'Vintage', description: 'Siluet retro, denim pudar, tekstur hangat' },
  { id: 'smart_casual', label: 'Smart Casual', description: 'Kemeja rapi, blazer ringan, celana lurus' },
  { id: 'y2k', label: 'Y2K', description: 'Proporsi kontras, aksen metalik atau crop' },
  { id: 'gorpcore', label: 'Gorpcore', description: 'Outer fungsional, cargo, palet alam' },
  { id: 'clean_chic', label: 'Clean Chic', description: 'Netral lembut, tailored effortless' },
];

export interface PaletteOption {
  id: string;
  label: string;
  swatches: ReadonlyArray<string>;
  buckets: ReadonlyArray<ColorBucket>;
}

export const PALETTE_CATALOG: ReadonlyArray<PaletteOption> = [
  {
    id: 'monochrome',
    label: 'Monochrome',
    swatches: ['#0D0D0D', '#4A4A45', '#D6D6D0', '#F7F7F5'],
    buckets: ['black', 'gray', 'white'],
  },
  {
    id: 'earth_tone',
    label: 'Earth Tone',
    swatches: ['#5A4231', '#8C7A62', '#556045', '#D7C8B2'],
    buckets: ['brown', 'beige', 'olive'],
  },
  {
    id: 'neutral_warm',
    label: 'Neutral Warm',
    swatches: ['#1F2A3C', '#D8CEBE', '#6E5A49', '#F4F1EA'],
    buckets: ['navy', 'beige', 'brown', 'white'],
  },
  {
    id: 'pastel',
    label: 'Soft Pastel',
    swatches: ['#DCE5EE', '#EEDCE2', '#DCEAE0', '#F2EBD5'],
    buckets: ['blue', 'pink', 'green', 'yellow', 'white'],
  },
  {
    id: 'bold_accent',
    label: 'Bold Accent',
    swatches: ['#0D0D0D', '#B63428', '#224B8F', '#F7F7F5'],
    buckets: ['black', 'white', 'red', 'blue', 'purple'],
  },
];

export interface ColorBucketMeta {
  id: ColorBucket;
  label: string;
  hex: string;
  rgb: readonly [number, number, number];
  isNeutral: boolean;
  isEarth: boolean;
}

export const COLOR_BUCKETS: Record<ColorBucket, ColorBucketMeta> = {
  black: { id: 'black', label: 'Hitam', hex: '#1A1A1A', rgb: [26, 26, 26], isNeutral: true, isEarth: false },
  white: { id: 'white', label: 'Putih', hex: '#F2F2EE', rgb: [242, 242, 238], isNeutral: true, isEarth: false },
  gray: { id: 'gray', label: 'Abu-abu', hex: '#8A8A85', rgb: [138, 138, 133], isNeutral: true, isEarth: false },
  navy: { id: 'navy', label: 'Navy', hex: '#1E2C44', rgb: [30, 44, 68], isNeutral: true, isEarth: false },
  beige: { id: 'beige', label: 'Beige', hex: '#D6C8B4', rgb: [214, 200, 180], isNeutral: true, isEarth: true },
  brown: { id: 'brown', label: 'Cokelat', hex: '#6B4E37', rgb: [107, 78, 55], isNeutral: false, isEarth: true },
  olive: { id: 'olive', label: 'Olive', hex: '#586446', rgb: [88, 100, 70], isNeutral: false, isEarth: true },
  red: { id: 'red', label: 'Merah', hex: '#B43A2E', rgb: [180, 58, 46], isNeutral: false, isEarth: false },
  blue: { id: 'blue', label: 'Biru', hex: '#3B6BA5', rgb: [59, 107, 165], isNeutral: false, isEarth: false },
  green: { id: 'green', label: 'Hijau', hex: '#2F6F4E', rgb: [47, 111, 78], isNeutral: false, isEarth: false },
  yellow: { id: 'yellow', label: 'Kuning', hex: '#CFA43B', rgb: [207, 164, 59], isNeutral: false, isEarth: false },
  purple: { id: 'purple', label: 'Ungu', hex: '#6A4D85', rgb: [106, 77, 133], isNeutral: false, isEarth: false },
  pink: { id: 'pink', label: 'Pink', hex: '#CC8A96', rgb: [204, 138, 150], isNeutral: false, isEarth: false },
};

export const OCCASION_CATALOG: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'all', label: 'Semua' },
  { id: 'ngampus', label: 'Ngampus' },
  { id: 'nongkrong', label: 'Nongkrong' },
  { id: 'formal', label: 'Formal' },
  { id: 'layering', label: 'Layering Outer' },
  { id: 'wishlist_mix', label: 'Campur Wishlist' },
];

export const LAYER_SLOT_LABELS: Record<LayerSlot, string> = {
  inner: 'Inner',
  mid: 'Mid Layer',
  outer: 'Outer',
  bottom: 'Bottom',
  footwear: 'Footwear',
  accessory: 'Aksesori',
};

export const LAYER_SLOT_DEFAULT_Z: Record<LayerSlot, number> = {
  footwear: 2,
  bottom: 3,
  inner: 4,
  mid: 5,
  outer: 6,
  accessory: 7,
};
