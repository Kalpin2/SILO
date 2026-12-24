import type { Gender } from '../db/schema';

export type HairCategory = 'female' | 'hijab' | 'male';

export interface HairPreset {
  id: string;
  label: string;
  category: HairCategory;
  genders: ReadonlyArray<Gender>;
  supportsShoulderFall: boolean;
  backPath: string;
  frontPath: string;
  highlightPath?: string;
}

export const HAIR_COLOR_SWATCHES: ReadonlyArray<{ label: string; hex: string }> = [
  { label: 'Jet Black', hex: '#181818' },
  { label: 'Espresso', hex: '#34261E' },
  { label: 'Chestnut', hex: '#5A3A28' },
  { label: 'Warm Brown', hex: '#7A5438' },
  { label: 'Ash Taupe', hex: '#7D746B' },
  { label: 'Warm Sand', hex: '#C4B39B' },
  { label: 'Ivory Cream', hex: '#EAE5DC' },
  { label: 'Slate Charcoal', hex: '#40444B' },
  { label: 'Deep Olive', hex: '#4B5540' },
  { label: 'Burgundy', hex: '#5E272E' },
];

export const SKIN_TONE_SWATCHES: ReadonlyArray<{ label: string; hex: string }> = [
  { label: 'Porcelain', hex: '#F1D4C0' },
  { label: 'Fair Warm', hex: '#E8C3A8' },
  { label: 'Light Neutral', hex: '#DEB392' },
  { label: 'Medium Warm', hex: '#CEA07C' },
  { label: 'Tan Olive', hex: '#B98762' },
  { label: 'Deep Tan', hex: '#9E6D4B' },
  { label: 'Rich Brown', hex: '#7D5137' },
  { label: 'Deep Espresso', hex: '#5C3A28' },
];

export const HAIR_CATALOG: ReadonlyArray<HairPreset> = [
  {
    id: 'f_long_straight',
    label: 'Long Straight',
    category: 'female',
    genders: ['female'],
    supportsShoulderFall: true,
    backPath:
      'M -28 -22 C -34 -4 -36 32 -34 78 C -33 102 -24 114 -14 118 L 14 118 C 24 114 33 102 34 78 C 36 32 34 -4 28 -22 C 22 -38 -22 -38 -28 -22 Z',
    frontPath:
      'M 0 -39 C 19 -39 32 -26 32 -5 C 32 22 30 56 26 88 C 22 92 18 86 19 64 C 21 34 23 6 21 -12 C 18 -22 8 -26 0 -24 C -8 -26 -18 -22 -21 -12 C -23 6 -21 34 -19 64 C -18 86 -22 92 -26 88 C -30 56 -32 22 -32 -5 C -32 -26 -19 -39 0 -39 Z',
    highlightPath: 'M -12 -32 C -20 -24 -25 -6 -25 18 M 12 -32 C 20 -24 25 -6 25 18',
  },
  {
    id: 'f_long_wavy',
    label: 'Long Wavy',
    category: 'female',
    genders: ['female'],
    supportsShoulderFall: true,
    backPath:
      'M -30 -22 C -38 -2 -34 18 -40 40 C -45 60 -34 80 -38 100 C -39 112 -24 122 -12 120 L 12 120 C 24 122 39 112 38 100 C 34 80 45 60 40 40 C 34 18 38 -2 30 -22 C 22 -40 -22 -40 -30 -22 Z',
    frontPath:
      'M 0 -40 C 21 -40 34 -26 33 -4 C 32 16 37 36 33 58 C 30 74 24 88 20 86 C 17 76 23 58 24 38 C 25 18 22 -4 19 -14 C 14 -24 5 -26 0 -23 C -5 -26 -14 -24 -19 -14 C -22 -4 -25 18 -24 38 C -23 58 -17 76 -20 86 C -24 88 -30 74 -33 58 C -37 36 -32 16 -33 -4 C -34 -26 -21 -40 0 -40 Z',
    highlightPath: 'M -15 -31 C -25 -18 -26 4 -29 24 M 15 -31 C 25 -18 26 4 29 24',
  },
  {
    id: 'f_wolf_cut',
    label: 'Wolf Cut',
    category: 'female',
    genders: ['female'],
    supportsShoulderFall: true,
    backPath:
      'M -30 -20 C -37 -2 -36 22 -38 48 C -39 64 -30 78 -22 86 C -14 78 -8 84 0 86 C 8 84 14 78 22 86 C 30 78 39 64 38 48 C 36 22 37 -2 30 -20 C 22 -40 -22 -40 -30 -20 Z',
    frontPath:
      'M 0 -40 C 20 -40 34 -26 34 -4 C 34 14 31 32 25 46 C 21 38 22 24 22 10 C 22 -6 17 -16 9 -18 C 5 -11 2 -8 0 -10 C -2 -8 -5 -11 -9 -18 C -17 -16 -22 -6 -22 10 C -22 24 -21 38 -25 46 C -31 32 -34 14 -34 -4 C -34 -26 -20 -40 0 -40 Z',
    highlightPath: 'M -14 -30 C -22 -18 -25 0 -24 16 M 14 -30 C 22 -18 25 0 24 16',
  },
  {
    id: 'f_clean_bob',
    label: 'Clean Bob',
    category: 'female',
    genders: ['female'],
    supportsShoulderFall: false,
    backPath:
      'M -28 -22 C -34 -4 -35 18 -31 38 C -27 48 -14 52 0 52 C 14 52 27 48 31 38 C 35 18 34 -4 28 -22 C 20 -39 -20 -39 -28 -22 Z',
    frontPath:
      'M 0 -39 C 19 -39 32 -25 32 -4 C 32 14 30 30 23 42 C 19 41 18 35 20 24 C 22 10 22 -6 19 -14 C 15 -23 7 -26 0 -24 C -7 -26 -15 -23 -19 -14 C -22 -6 -22 10 -20 24 C -18 35 -19 41 -23 42 C -30 30 -32 14 -32 -4 C -32 -25 -19 -39 0 -39 Z',
    highlightPath: 'M -12 -31 C -21 -22 -24 -4 -24 14 M 12 -31 C 21 -22 24 -4 24 14',
  },
  {
    id: 'f_ponytail_bun',
    label: 'High Bun',
    category: 'female',
    genders: ['female'],
    supportsShoulderFall: false,
    backPath:
      'M -14 -44 C -16 -56 -8 -64 0 -64 C 8 -64 16 -56 14 -44 C 24 -36 29 -22 28 -4 C 26 14 18 26 0 26 C -18 26 -26 14 -28 -4 C -29 -22 -24 -36 -14 -44 Z',
    frontPath:
      'M 0 -38 C 17 -38 28 -26 28 -7 C 28 2 25 10 22 14 C 21 2 21 -10 18 -17 C 13 -24 6 -27 0 -27 C -6 -27 -13 -24 -18 -17 C -21 -10 -21 2 -22 14 C -25 10 -28 2 -28 -7 C -28 -26 -17 -38 0 -38 Z',
    highlightPath: 'M -7 -54 C -2 -58 4 -58 8 -54',
  },
  {
    id: 'f_curtain_halfup',
    label: 'Curtain Half-Up',
    category: 'female',
    genders: ['female'],
    supportsShoulderFall: true,
    backPath:
      'M -26 -24 C -32 -4 -35 28 -33 72 C -32 94 -20 106 0 108 C 20 106 32 94 33 72 C 35 28 32 -4 26 -24 C 19 -42 -19 -42 -26 -24 Z',
    frontPath:
      'M 0 -41 C 18 -41 30 -28 30 -8 C 30 6 28 18 23 26 C 19 20 20 6 19 -8 C 17 -17 10 -21 2 -17 C 1 -13 0 -13 0 -17 C -8 -21 -17 -17 -19 -8 C -20 6 -19 20 -23 26 C -28 18 -30 6 -30 -8 C -30 -28 -18 -41 0 -41 Z',
    highlightPath: 'M -11 -33 C -18 -24 -21 -10 -21 4 M 11 -33 C 18 -24 21 -10 21 4',
  },
  {
    id: 'f_hijab_pashmina',
    label: 'Hijab Pashmina',
    category: 'hijab',
    genders: ['female'],
    supportsShoulderFall: true,
    backPath:
      'M 0 -42 C 25 -42 38 -24 38 4 C 38 30 42 54 38 78 C 28 88 14 92 0 92 C -14 92 -28 88 -38 78 C -42 54 -38 30 -38 4 C -38 -24 -25 -42 0 -42 Z',
    frontPath:
      'M 0 -41 C 23 -41 36 -24 36 2 C 36 22 39 42 36 62 C 26 78 12 86 0 88 C -12 86 -26 78 -36 62 C -39 42 -36 22 -36 2 C -36 -24 -23 -41 0 -41 Z M 0 -24 C -14 -24 -22 -12 -21 4 C -20 20 -11 32 0 32 C 11 32 20 20 21 4 C 22 -12 14 -24 0 -24 Z',
    highlightPath: 'M -24 38 C -10 52 10 56 26 42 M -16 58 C -2 68 12 68 24 58',
  },
  {
    id: 'f_hijab_clean',
    label: 'Hijab Segi Empat',
    category: 'hijab',
    genders: ['female'],
    supportsShoulderFall: true,
    backPath:
      'M 0 -41 C 24 -41 36 -24 36 2 C 36 26 42 48 40 68 C 26 76 12 80 0 82 C -12 80 -26 76 -40 68 C -42 48 -36 26 -36 2 C -36 -24 -24 -41 0 -41 Z',
    frontPath:
      'M 0 -40 C 22 -40 34 -24 34 2 C 34 22 38 42 34 58 C 22 72 10 82 0 84 C -10 82 -22 72 -34 58 C -38 42 -34 22 -34 2 C -34 -24 -22 -40 0 -40 Z M 0 -23 C -13 -23 -21 -11 -20 4 C -19 19 -11 31 0 31 C 11 31 19 19 20 4 C 21 -11 13 -23 0 -23 Z',
    highlightPath: 'M -22 36 C -10 46 10 46 22 36',
  },
  {
    id: 'f_hijab_sport',
    label: 'Hijab Sport',
    category: 'hijab',
    genders: ['female'],
    supportsShoulderFall: false,
    backPath:
      'M 0 -40 C 22 -40 33 -24 33 2 C 33 22 32 40 28 54 C 18 60 10 62 0 62 C -10 62 -18 60 -28 54 C -32 40 -33 22 -33 2 C -33 -24 -22 -40 0 -40 Z',
    frontPath:
      'M 0 -39 C 21 -39 32 -23 32 2 C 32 20 31 36 26 50 C 17 56 9 58 0 58 C -9 58 -17 56 -26 50 C -31 36 -32 20 -32 2 C -32 -23 -21 -39 0 -39 Z M 0 -22 C -13 -22 -21 -11 -20 4 C -19 19 -10 31 0 31 C 10 31 19 19 20 4 C 21 -11 13 -22 0 -22 Z',
    highlightPath: 'M -18 38 C -8 44 8 44 18 38',
  },
  {
    id: 'm_buzz_cut',
    label: 'Buzz Cut',
    category: 'male',
    genders: ['male'],
    supportsShoulderFall: false,
    backPath:
      'M -25 -10 C -26 -28 -14 -37 0 -37 C 14 -37 26 -28 25 -10 C 25 -2 24 4 22 8 L -22 8 C -24 4 -25 -2 -25 -10 Z',
    frontPath:
      'M -24 -6 C -25 -26 -14 -37 0 -37 C 14 -37 25 -26 24 -6 C 24 -2 22 3 21 5 C 20 -4 19 -14 14 -20 C 8 -23 -8 -23 -14 -20 C -19 -14 -20 -4 -21 5 C -22 3 -24 -2 -24 -6 Z',
  },
  {
    id: 'm_two_block',
    label: 'Two Block',
    category: 'male',
    genders: ['male'],
    supportsShoulderFall: false,
    backPath:
      'M -26 -14 C -28 -32 -15 -41 0 -41 C 15 -41 28 -32 26 -14 C 26 -2 24 8 21 14 L -21 14 C -24 8 -26 -2 -26 -14 Z',
    frontPath:
      'M -27 -8 C -30 -28 -16 -42 0 -42 C 16 -42 30 -28 27 -8 C 26 -1 24 3 22 5 C 21 -4 20 -12 13 -16 C 6 -11 -2 -10 -7 -16 C -15 -14 -21 -6 -22 5 C -24 3 -26 -1 -27 -8 Z',
    highlightPath: 'M -10 -33 C -2 -36 8 -35 15 -30',
  },
  {
    id: 'm_middle_part',
    label: 'Middle Part',
    category: 'male',
    genders: ['male'],
    supportsShoulderFall: false,
    backPath:
      'M -27 -12 C -29 -32 -16 -42 0 -42 C 16 -42 29 -32 27 -12 C 26 2 24 12 20 18 L -20 18 C -24 12 -26 2 -27 -12 Z',
    frontPath:
      'M 0 -42 C 18 -42 30 -28 29 -6 C 28 3 25 10 21 12 C 21 0 18 -11 10 -15 C 5 -11 2 -9 0 -17 C -2 -9 -5 -11 -10 -15 C -18 -11 -21 0 -21 12 C -25 10 -28 3 -29 -6 C -30 -28 -18 -42 0 -42 Z',
    highlightPath: 'M -14 -32 C -20 -24 -22 -12 -21 -2 M 14 -32 C 20 -24 22 -12 21 -2',
  },
  {
    id: 'm_messy_fringe',
    label: 'Messy Fringe',
    category: 'male',
    genders: ['male'],
    supportsShoulderFall: false,
    backPath:
      'M -27 -12 C -29 -32 -16 -43 0 -43 C 16 -43 29 -32 27 -12 C 26 0 24 10 21 15 L -21 15 C -24 10 -26 0 -27 -12 Z',
    frontPath:
      'M 0 -43 C 18 -43 30 -29 29 -8 C 28 1 25 6 22 7 C 21 -3 19 -11 14 -13 C 10 -9 6 -10 2 -14 C -2 -9 -7 -9 -12 -14 C -18 -11 -21 -2 -22 7 C -25 6 -28 1 -29 -8 C -30 -29 -18 -43 0 -43 Z',
    highlightPath: 'M -12 -33 C -4 -37 6 -36 14 -31',
  },
  {
    id: 'm_mullet_wolf',
    label: 'Mullet Wolf',
    category: 'male',
    genders: ['male'],
    supportsShoulderFall: false,
    backPath:
      'M -28 -14 C -30 -32 -16 -42 0 -42 C 16 -42 30 -32 28 -14 C 28 6 32 26 28 42 C 20 46 10 42 0 46 C -10 42 -20 46 -28 42 C -32 26 -28 6 -28 -14 Z',
    frontPath:
      'M 0 -42 C 18 -42 30 -28 29 -7 C 28 3 26 10 22 14 C 21 1 19 -11 11 -15 C 5 -10 0 -11 -4 -15 C -12 -13 -20 -4 -22 14 C -26 10 -28 3 -29 -7 C -30 -28 -18 -42 0 -42 Z',
    highlightPath: 'M -14 -30 C -20 -20 -22 -6 -21 6 M 14 -30 C 20 -20 22 -6 21 6',
  },
  {
    id: 'm_curly_fade',
    label: 'Curly Fade',
    category: 'male',
    genders: ['male'],
    supportsShoulderFall: false,
    backPath:
      'M -26 -14 C -32 -26 -24 -42 -10 -44 C -2 -49 10 -47 16 -42 C 28 -38 32 -24 26 -12 C 25 -2 23 5 20 10 L -20 10 C -23 5 -25 -2 -26 -14 Z',
    frontPath:
      'M -25 -10 C -31 -24 -24 -42 -10 -43 C -3 -48 9 -47 16 -41 C 28 -38 31 -22 25 -10 C 23 -4 21 0 19 2 C 18 -8 15 -14 9 -16 C 4 -12 -2 -12 -7 -16 C -14 -14 -18 -7 -19 2 C -21 0 -23 -4 -25 -10 Z',
    highlightPath: 'M -12 -36 C -6 -41 4 -41 12 -35',
  },
  {
    id: 'm_slick_back',
    label: 'Slick Back',
    category: 'male',
    genders: ['male'],
    supportsShoulderFall: false,
    backPath:
      'M -25 -12 C -26 -30 -14 -41 0 -41 C 14 -41 26 -30 25 -12 C 24 -2 23 6 20 12 L -20 12 C -23 6 -24 -2 -25 -12 Z',
    frontPath:
      'M 0 -41 C 16 -41 26 -29 25 -10 C 25 -3 23 3 21 6 C 20 -4 19 -16 14 -22 C 6 -27 -6 -27 -14 -22 C -19 -16 -20 -4 -21 6 C -23 3 -25 -3 -25 -10 C -26 -29 -16 -41 0 -41 Z',
    highlightPath: 'M -10 -34 C -2 -37 6 -37 12 -33',
  },
];

export function getHairPresetById(id: string): HairPreset {
  for (const preset of HAIR_CATALOG) {
    if (preset.id === id) {
      return preset;
    }
  }
  const fallback = HAIR_CATALOG[0];
  if (!fallback) {
    throw new Error('HAIR_CATALOG is empty');
  }
  return fallback;
}

export function getDefaultHairIdForGender(gender: Gender): string {
  return gender === 'male' ? 'm_two_block' : 'f_long_straight';
}
