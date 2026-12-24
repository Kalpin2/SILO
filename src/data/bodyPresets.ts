import type {
  BodyBuild,
  BodyShape,
  BodyZones,
  FitPreference,
  FitType,
  Gender,
  VerticalProportion,
} from '../db/schema';

export interface BodyShapePreset {
  id: BodyShape;
  label: string;
  shortLabel: string;
  genders: ReadonlyArray<Gender>;
  shoulderRatio: number;
  chestRatio: number;
  waistRatio: number;
  hipRatio: number;
  preferredTopFits: ReadonlyArray<FitType>;
  preferredBottomFits: ReadonlyArray<FitType>;
  stylingTip: string;
}

export const BODY_SHAPE_PRESETS: Record<BodyShape, BodyShapePreset> = {
  rectangle: {
    id: 'rectangle',
    label: 'Rectangle',
    shortLabel: 'RECTANGLE',
    genders: ['male', 'female'],
    shoulderRatio: 1.0,
    chestRatio: 1.0,
    waistRatio: 0.96,
    hipRatio: 0.99,
    preferredTopFits: ['regular', 'oversized'],
    preferredBottomFits: ['regular', 'oversized'],
    stylingTip: 'Layering outer terstruktur atau potongan boxy memberi dimensi bahu dan pinggang.',
  },
  trapezoid: {
    id: 'trapezoid',
    label: 'Trapezoid',
    shortLabel: 'TRAPEZOID',
    genders: ['male'],
    shoulderRatio: 1.08,
    chestRatio: 1.06,
    waistRatio: 0.94,
    hipRatio: 0.97,
    preferredTopFits: ['fitted', 'regular'],
    preferredBottomFits: ['regular', 'fitted'],
    stylingTip: 'Proporsi bahu dan pinggang seimbang; hampir semua potongan regular hingga relaxed cocok.',
  },
  v_taper: {
    id: 'v_taper',
    label: 'V-Taper',
    shortLabel: 'V-TAPER',
    genders: ['male'],
    shoulderRatio: 1.15,
    chestRatio: 1.11,
    waistRatio: 0.88,
    hipRatio: 0.94,
    preferredTopFits: ['fitted', 'regular'],
    preferredBottomFits: ['regular', 'oversized'],
    stylingTip: 'Bawahan straight atau wide-leg menyeimbangkan garis bahu yang bidang.',
  },
  y_taper: {
    id: 'y_taper',
    label: 'Y-Taper',
    shortLabel: 'Y-TAPER',
    genders: ['male'],
    shoulderRatio: 1.18,
    chestRatio: 1.07,
    waistRatio: 0.85,
    hipRatio: 0.90,
    preferredTopFits: ['regular', 'oversized'],
    preferredBottomFits: ['regular', 'oversized'],
    stylingTip: 'Celana bervolume sedang atau relaxed mencegah siluet kaki terlihat terlalu ramping.',
  },
  triangle: {
    id: 'triangle',
    label: 'Triangle',
    shortLabel: 'TRIANGLE',
    genders: ['male'],
    shoulderRatio: 0.92,
    chestRatio: 0.96,
    waistRatio: 1.05,
    hipRatio: 1.08,
    preferredTopFits: ['regular', 'oversized'],
    preferredBottomFits: ['regular', 'fitted'],
    stylingTip: 'Outer berkerah tegas dan warna atasan lebih cerah menarik fokus ke garis bahu.',
  },
  oval: {
    id: 'oval',
    label: 'Oval',
    shortLabel: 'OVAL',
    genders: ['male'],
    shoulderRatio: 0.97,
    chestRatio: 1.06,
    waistRatio: 1.15,
    hipRatio: 1.05,
    preferredTopFits: ['regular', 'oversized'],
    preferredBottomFits: ['regular'],
    stylingTip: 'Layering vertikal terbuka dengan outer ringan merapikan garis tengah tubuh.',
  },
  hourglass: {
    id: 'hourglass',
    label: 'Hourglass',
    shortLabel: 'HOURGLASS',
    genders: ['female'],
    shoulderRatio: 1.03,
    chestRatio: 1.07,
    waistRatio: 0.80,
    hipRatio: 1.10,
    preferredTopFits: ['fitted', 'regular'],
    preferredBottomFits: ['fitted', 'regular'],
    stylingTip: 'Atasan tuck-in atau potongan mengikuti garis pinggang menjaga proporsi alami.',
  },
  pear: {
    id: 'pear',
    label: 'Pear',
    shortLabel: 'PEAR',
    genders: ['female'],
    shoulderRatio: 0.91,
    chestRatio: 0.94,
    waistRatio: 0.88,
    hipRatio: 1.16,
    preferredTopFits: ['regular', 'oversized'],
    preferredBottomFits: ['regular', 'oversized'],
    stylingTip: 'Outer berstruktur di bahu dan bawahan jatuh lurus menyeimbangkan pinggul.',
  },
  inverted_triangle: {
    id: 'inverted_triangle',
    label: 'Inverted Triangle',
    shortLabel: 'INV. TRIANGLE',
    genders: ['female'],
    shoulderRatio: 1.13,
    chestRatio: 1.06,
    waistRatio: 0.90,
    hipRatio: 0.92,
    preferredTopFits: ['fitted', 'regular'],
    preferredBottomFits: ['oversized', 'regular'],
    stylingTip: 'Celana wide-leg atau rok bervolume memberi keseimbangan pada bahu yang lebar.',
  },
  apple: {
    id: 'apple',
    label: 'Apple',
    shortLabel: 'APPLE',
    genders: ['female'],
    shoulderRatio: 1.01,
    chestRatio: 1.08,
    waistRatio: 1.12,
    hipRatio: 1.02,
    preferredTopFits: ['regular', 'oversized'],
    preferredBottomFits: ['fitted', 'regular'],
    stylingTip: 'Atasan jatuh santai dipadu bawahan lurus menciptakan siluet memanjang.',
  },
  diamond: {
    id: 'diamond',
    label: 'Diamond',
    shortLabel: 'DIAMOND',
    genders: ['female'],
    shoulderRatio: 0.93,
    chestRatio: 0.98,
    waistRatio: 1.08,
    hipRatio: 1.12,
    preferredTopFits: ['regular', 'oversized'],
    preferredBottomFits: ['regular'],
    stylingTip: 'Layering bahu tegas dan potongan celana lurus merapikan proporsi atas dan bawah.',
  },
};

export const GENDER_BODY_SHAPES: Record<Gender, ReadonlyArray<BodyShape>> = {
  male: ['rectangle', 'trapezoid', 'v_taper', 'y_taper', 'triangle', 'oval'],
  female: ['hourglass', 'pear', 'inverted_triangle', 'rectangle', 'apple', 'diamond'],
};

export interface VerticalProportionMeta {
  id: VerticalProportion;
  label: string;
  shortLabel: string;
  torsoRatio: number;
  legRatio: number;
  stylingTip: string;
}

export const VERTICAL_PROPORTIONS: Record<VerticalProportion, VerticalProportionMeta> = {
  short_torso_long_legs: {
    id: 'short_torso_long_legs',
    label: 'Kaki Jenjang (Short Torso)',
    shortLabel: 'SHORT TORSO',
    torsoRatio: 0.45,
    legRatio: 0.55,
    stylingTip: 'Atasan jatuh sedikit melewati pinggang menjaga keseimbangan torso dan kaki.',
  },
  balanced: {
    id: 'balanced',
    label: 'Seimbang (Balanced)',
    shortLabel: 'BALANCED',
    torsoRatio: 0.49,
    legRatio: 0.51,
    stylingTip: 'Proporsi torso dan kaki seimbang; tuck-in maupun untucked sama-sama proporsional.',
  },
  long_torso_short_legs: {
    id: 'long_torso_short_legs',
    label: 'Torso Panjang (Long Torso)',
    shortLabel: 'LONG TORSO',
    torsoRatio: 0.53,
    legRatio: 0.47,
    stylingTip: 'Atasan crop atau tuck-in dengan bawahan high-waist memperpanjang garis kaki.',
  },
};

export interface BodyBuildMeta {
  id: BodyBuild;
  label: string;
  widthScale: number;
  limbScale: number;
}

export const BODY_BUILDS: Record<BodyBuild, BodyBuildMeta> = {
  slim: { id: 'slim', label: 'Slim', widthScale: 0.90, limbScale: 0.88 },
  average: { id: 'average', label: 'Average', widthScale: 1.0, limbScale: 1.0 },
  athletic: { id: 'athletic', label: 'Athletic', widthScale: 1.06, limbScale: 1.06 },
  broad_curvy: { id: 'broad_curvy', label: 'Broad / Curvy', widthScale: 1.15, limbScale: 1.14 },
};

export interface FitPreferenceMeta {
  id: FitPreference;
  label: string;
  shortLabel: string;
  easeOffsetCm: number;
}

export const FIT_PREFERENCES: Record<FitPreference, FitPreferenceMeta> = {
  close: { id: 'close', label: 'Close (Pas Badan)', shortLabel: 'CLOSE', easeOffsetCm: -3 },
  regular: { id: 'regular', label: 'Regular (As Designed)', shortLabel: 'REGULAR', easeOffsetCm: 0 },
  relaxed: { id: 'relaxed', label: 'Relaxed (Longgar)', shortLabel: 'RELAXED', easeOffsetCm: 5 },
};

export function inferBodyShapeFromZones(gender: Gender, zones: BodyZones): BodyShape {
  const { chest, stomach, hips } = zones;

  if (gender === 'male') {
    if (stomach === 'fuller' && chest !== 'fuller') {
      return hips === 'fuller' ? 'triangle' : 'oval';
    }
    if (stomach === 'fuller' && chest === 'fuller') {
      return 'oval';
    }
    if (chest === 'fuller' && stomach === 'slimmer') {
      return hips === 'slimmer' ? 'y_taper' : 'v_taper';
    }
    if (chest === 'fuller' && stomach === 'average') {
      return hips === 'slimmer' ? 'v_taper' : 'trapezoid';
    }
    if (hips === 'fuller' && chest === 'slimmer') {
      return 'triangle';
    }
    if (chest === 'average' && stomach === 'slimmer' && hips === 'average') {
      return 'trapezoid';
    }
    return 'rectangle';
  }

  if (chest === 'fuller' && hips === 'fuller' && stomach === 'slimmer') {
    return 'hourglass';
  }
  if (chest === 'average' && hips === 'average' && stomach === 'slimmer') {
    return 'hourglass';
  }
  if (hips === 'fuller' && chest !== 'fuller' && stomach !== 'fuller') {
    return 'pear';
  }
  if (chest === 'fuller' && hips === 'slimmer') {
    return 'inverted_triangle';
  }
  if (chest === 'fuller' && hips === 'average' && stomach !== 'fuller') {
    return 'inverted_triangle';
  }
  if (stomach === 'fuller' && hips === 'fuller' && chest === 'slimmer') {
    return 'diamond';
  }
  if (stomach === 'fuller') {
    return 'apple';
  }
  return 'rectangle';
}
