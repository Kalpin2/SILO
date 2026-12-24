import { getStandardSizeChart } from '../data/sizeStandards';
import type {
  ColorBucket,
  FitType,
  Gender,
  LayerSlot,
  WardrobeItem,
} from './schema';
import { db } from './schema';

type GarmentSilhouette =
  | 'tee'
  | 'fitted_top'
  | 'shirt'
  | 'jacket'
  | 'blazer'
  | 'trousers'
  | 'shoes';

interface StarterSpec {
  id: string;
  name: string;
  layerSlot: LayerSlot;
  fitType: FitType;
  styleTags: Array<string>;
  dominantHex: string;
  shadeHex: string;
  highlightHex: string;
  colorBucket: ColorBucket;
  silhouette: GarmentSilhouette;
}

const MALE_STARTERS: ReadonlyArray<StarterSpec> = [
  {
    id: 'starter-m-tee',
    name: 'Heavyweight Boxy Tee — Chalk',
    layerSlot: 'inner',
    fitType: 'regular',
    styleTags: ['minimalist', 'streetwear'],
    dominantHex: '#EFECE6',
    shadeHex: '#D8D4CC',
    highlightHex: '#FAF9F6',
    colorBucket: 'white',
    silhouette: 'tee',
  },
  {
    id: 'starter-m-shirt',
    name: 'Relaxed Poplin Shirt — Slate',
    layerSlot: 'mid',
    fitType: 'regular',
    styleTags: ['smart_casual', 'minimalist'],
    dominantHex: '#4E6176',
    shadeHex: '#354556',
    highlightHex: '#697E94',
    colorBucket: 'blue',
    silhouette: 'shirt',
  },
  {
    id: 'starter-m-jacket',
    name: 'Structured Work Jacket — Charcoal',
    layerSlot: 'outer',
    fitType: 'oversized',
    styleTags: ['streetwear', 'dark_grunge', 'gorpcore'],
    dominantHex: '#2A2B2E',
    shadeHex: '#18191B',
    highlightHex: '#44464B',
    colorBucket: 'black',
    silhouette: 'jacket',
  },
  {
    id: 'starter-m-trousers',
    name: 'Wide Pleated Trousers — Obsidian',
    layerSlot: 'bottom',
    fitType: 'oversized',
    styleTags: ['minimalist', 'smart_casual', 'streetwear'],
    dominantHex: '#1F2022',
    shadeHex: '#121314',
    highlightHex: '#36383C',
    colorBucket: 'black',
    silhouette: 'trousers',
  },
  {
    id: 'starter-m-shoes',
    name: 'Minimal Leather Derby — Ink',
    layerSlot: 'footwear',
    fitType: 'regular',
    styleTags: ['smart_casual', 'minimalist'],
    dominantHex: '#1A1A1C',
    shadeHex: '#0D0D0E',
    highlightHex: '#3A3A40',
    colorBucket: 'black',
    silhouette: 'shoes',
  },
];

const FEMALE_STARTERS: ReadonlyArray<StarterSpec> = [
  {
    id: 'starter-f-top',
    name: 'Ribbed Knit Top — Ivory',
    layerSlot: 'inner',
    fitType: 'fitted',
    styleTags: ['clean_chic', 'minimalist'],
    dominantHex: '#F0ECE4',
    shadeHex: '#D7D1C6',
    highlightHex: '#FAF8F4',
    colorBucket: 'white',
    silhouette: 'fitted_top',
  },
  {
    id: 'starter-f-shirt',
    name: 'Tailored Linen Shirt — Sand',
    layerSlot: 'mid',
    fitType: 'regular',
    styleTags: ['clean_chic', 'smart_casual', 'vintage'],
    dominantHex: '#D2C2AC',
    shadeHex: '#B6A38A',
    highlightHex: '#E5D9C8',
    colorBucket: 'beige',
    silhouette: 'shirt',
  },
  {
    id: 'starter-f-blazer',
    name: 'Cropped Wool Blazer — Charcoal',
    layerSlot: 'outer',
    fitType: 'regular',
    styleTags: ['smart_casual', 'minimalist', 'clean_chic'],
    dominantHex: '#36373A',
    shadeHex: '#202124',
    highlightHex: '#505257',
    colorBucket: 'gray',
    silhouette: 'blazer',
  },
  {
    id: 'starter-f-trousers',
    name: 'High-Waist Wide Trousers — Espresso',
    layerSlot: 'bottom',
    fitType: 'oversized',
    styleTags: ['clean_chic', 'minimalist', 'vintage'],
    dominantHex: '#4E3B31',
    shadeHex: '#33251E',
    highlightHex: '#6A5246',
    colorBucket: 'brown',
    silhouette: 'trousers',
  },
  {
    id: 'starter-f-shoes',
    name: 'Square-Toe Studio Loafer — Onyx',
    layerSlot: 'footwear',
    fitType: 'regular',
    styleTags: ['smart_casual', 'clean_chic'],
    dominantHex: '#1B1B1D',
    shadeHex: '#0E0E10',
    highlightHex: '#3B3B40',
    colorBucket: 'black',
    silhouette: 'shoes',
  },
];

function createFabricGradient(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  spec: StarterSpec,
): CanvasGradient {
  const grad = ctx.createLinearGradient(x0, 0, x1, 0);
  grad.addColorStop(0, spec.shadeHex);
  grad.addColorStop(0.28, spec.dominantHex);
  grad.addColorStop(0.5, spec.highlightHex);
  grad.addColorStop(0.76, spec.dominantHex);
  grad.addColorStop(1, spec.shadeHex);
  return grad;
}

function drawStarterGarment(ctx: CanvasRenderingContext2D, spec: StarterSpec): void {
  const strokeColor = 'rgba(13, 13, 13, 0.24)';
  const seamColor = 'rgba(255, 255, 255, 0.16)';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (spec.silhouette === 'tee' || spec.silhouette === 'fitted_top') {
    const waistInset = spec.silhouette === 'fitted_top' ? 148 : 130;
    const hemY = spec.silhouette === 'fitted_top' ? 430 : 460;
    const sleeveEnd = spec.silhouette === 'fitted_top' ? 76 : 52;

    ctx.beginPath();
    ctx.moveTo(196, 86);
    ctx.quadraticCurveTo(240, 118, 284, 86);
    ctx.lineTo(356, 108);
    ctx.lineTo(480 - sleeveEnd, 206);
    ctx.lineTo(480 - sleeveEnd - 44, 246);
    ctx.lineTo(350, 198);
    ctx.quadraticCurveTo(480 - waistInset, 315, 344, hemY);
    ctx.quadraticCurveTo(240, hemY + 12, 136, hemY);
    ctx.quadraticCurveTo(waistInset, 315, 130, 198);
    ctx.lineTo(sleeveEnd + 44, 246);
    ctx.lineTo(sleeveEnd, 206);
    ctx.lineTo(124, 108);
    ctx.closePath();

    ctx.fillStyle = createFabricGradient(ctx, 80, 400, spec);
    ctx.fill();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(194, 88);
    ctx.quadraticCurveTo(240, 132, 286, 88);
    ctx.strokeStyle = 'rgba(13, 13, 13, 0.28)';
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(140, hemY - 12);
    ctx.quadraticCurveTo(240, hemY - 2, 340, hemY - 12);
    ctx.strokeStyle = seamColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    return;
  }

  if (spec.silhouette === 'shirt') {
    ctx.beginPath();
    ctx.moveTo(196, 84);
    ctx.lineTo(284, 84);
    ctx.lineTo(366, 112);
    ctx.lineTo(426, 392);
    ctx.lineTo(374, 402);
    ctx.lineTo(348, 214);
    ctx.lineTo(352, 476);
    ctx.quadraticCurveTo(240, 492, 128, 476);
    ctx.lineTo(132, 214);
    ctx.lineTo(106, 402);
    ctx.lineTo(54, 392);
    ctx.lineTo(114, 112);
    ctx.closePath();

    ctx.fillStyle = createFabricGradient(ctx, 70, 410, spec);
    ctx.fill();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(196, 84);
    ctx.lineTo(216, 134);
    ctx.lineTo(240, 110);
    ctx.lineTo(264, 134);
    ctx.lineTo(284, 84);
    ctx.strokeStyle = 'rgba(13, 13, 13, 0.32)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(240, 110);
    ctx.lineTo(240, 480);
    ctx.strokeStyle = 'rgba(13, 13, 13, 0.2)';
    ctx.lineWidth = 2;
    ctx.stroke();

    for (let y = 165; y <= 430; y += 54) {
      ctx.beginPath();
      ctx.arc(240, y, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fill();
    }
    return;
  }

  if (spec.silhouette === 'jacket' || spec.silhouette === 'blazer') {
    const hemY = spec.silhouette === 'blazer' ? 426 : 464;
    ctx.beginPath();
    ctx.moveTo(188, 82);
    ctx.lineTo(292, 82);
    ctx.lineTo(378, 110);
    ctx.lineTo(436, 402);
    ctx.lineTo(376, 410);
    ctx.lineTo(354, 218);
    ctx.lineTo(356, hemY);
    ctx.lineTo(256, hemY);
    ctx.lineTo(252, 168);
    ctx.lineTo(228, 168);
    ctx.lineTo(224, hemY);
    ctx.lineTo(124, hemY);
    ctx.lineTo(126, 218);
    ctx.lineTo(104, 410);
    ctx.lineTo(44, 402);
    ctx.lineTo(102, 110);
    ctx.closePath();

    ctx.fillStyle = createFabricGradient(ctx, 50, 430, spec);
    ctx.fill();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(188, 82);
    ctx.lineTo(228, 186);
    ctx.lineTo(184, 174);
    ctx.closePath();
    ctx.moveTo(292, 82);
    ctx.lineTo(252, 186);
    ctx.lineTo(296, 174);
    ctx.closePath();
    ctx.fillStyle = spec.highlightHex;
    ctx.fill();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.strokeStyle = seamColor;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(146, hemY - 96, 56, 52);
    ctx.strokeRect(278, hemY - 96, 56, 52);
    return;
  }

  if (spec.silhouette === 'trousers') {
    ctx.beginPath();
    ctx.moveTo(76, 18);
    ctx.lineTo(284, 18);
    ctx.lineTo(308, 178);
    ctx.lineTo(302, 662);
    ctx.lineTo(198, 662);
    ctx.lineTo(180, 214);
    ctx.lineTo(162, 662);
    ctx.lineTo(58, 662);
    ctx.lineTo(52, 178);
    ctx.closePath();

    ctx.fillStyle = createFabricGradient(ctx, 52, 308, spec);
    ctx.fill();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(76, 48);
    ctx.lineTo(284, 48);
    ctx.moveTo(126, 48);
    ctx.lineTo(118, 290);
    ctx.moveTo(234, 48);
    ctx.lineTo(242, 290);
    ctx.strokeStyle = seamColor;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    return;
  }

  const drawSingleShoe = (cx: number, flip: -1 | 1) => {
    ctx.beginPath();
    ctx.moveTo(cx - 46 * flip, 28);
    ctx.lineTo(cx + 38 * flip, 28);
    ctx.quadraticCurveTo(cx + 56 * flip, 118, cx + 48 * flip, 198);
    ctx.quadraticCurveTo(cx, 222, cx - 54 * flip, 196);
    ctx.quadraticCurveTo(cx - 58 * flip, 118, cx - 46 * flip, 28);
    ctx.closePath();
    ctx.fillStyle = createFabricGradient(ctx, cx - 56, cx + 56, spec);
    ctx.fill();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx, 66, 26, 13, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fill();
  };

  drawSingleShoe(136, 1);
  drawSingleShoe(304, -1);
}

async function renderStarterBlob(spec: StarterSpec): Promise<Blob> {
  const canvas = document.createElement('canvas');
  if (spec.silhouette === 'trousers') {
    canvas.width = 360;
    canvas.height = 680;
  } else if (spec.silhouette === 'shoes') {
    canvas.width = 440;
    canvas.height = 240;
  } else {
    canvas.width = 480;
    canvas.height = 560;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return new Blob([], { type: 'image/webp' });
  }
  drawStarterGarment(ctx, spec);

  const webp = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/webp', 0.9);
  });
  if (webp && webp.size > 0) {
    return webp;
  }
  const png = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/png');
  });
  return png ?? new Blob([], { type: 'image/png' });
}

export async function seedStarterClosetIfEmpty(gender: Gender): Promise<number> {
  const existingCount = await db.items.count();
  if (existingCount > 0) {
    return 0;
  }

  const specs = gender === 'male' ? MALE_STARTERS : FEMALE_STARTERS;
  const now = Date.now();
  const items: Array<WardrobeItem> = [];

  for (let i = 0; i < specs.length; i += 1) {
    const spec = specs[i];
    if (!spec) {
      continue;
    }
    const imageBlob = await renderStarterBlob(spec);
    const hasSizeChart =
      spec.layerSlot === 'inner' ||
      spec.layerSlot === 'mid' ||
      spec.layerSlot === 'outer' ||
      spec.layerSlot === 'bottom';

    const item: WardrobeItem = {
      id: spec.id,
      name: spec.name,
      source: 'closet',
      layerSlot: spec.layerSlot,
      styleTags: [...spec.styleTags],
      fitType: spec.fitType,
      dominantHex: spec.dominantHex,
      colorBucket: spec.colorBucket,
      imageBlob,
      isStarter: true,
      wearCount: 0,
      createdAt: now - (specs.length - i) * 1000,
    };

    if (hasSizeChart) {
      item.sizeChart = getStandardSizeChart(gender, spec.layerSlot, 'standard_asia');
    }

    items.push(item);
  }

  await db.items.bulkPut(items);
  return items.length;
}
