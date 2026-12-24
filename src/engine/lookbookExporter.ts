import { BODY_SHAPE_PRESETS } from '../data/bodyPresets';
import { getHairPresetById } from '../data/hairCatalog';
import { LAYER_SLOT_LABELS } from '../data/styleCatalog';
import type {
  HairConfig,
  OutfitLayerPlacement,
  SavedOutfit,
  UserProfile,
  WardrobeItem,
} from '../db/schema';
import {
  AVATAR_VIEWBOX_HEIGHT,
  AVATAR_VIEWBOX_WIDTH,
  computeBodyGeometry,
} from './bodyGeometry';

function fillPath2D(
  ctx: CanvasRenderingContext2D,
  path: Path2D,
  rule: CanvasFillRule = 'nonzero',
): void {
  CanvasRenderingContext2D.prototype.fill.call(ctx, path, rule);
}

function loadImageFromSrc(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      resolve(img);
    };
    img.onerror = () => {
      resolve(null);
    };
    img.src = src;
  });
}

async function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement | null> {
  const url = URL.createObjectURL(blob);
  try {
    return await loadImageFromSrc(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: 'image/png' | 'image/webp',
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Gagal menghasilkan file gambar'));
        }
      },
      mime,
      quality,
    );
  });
}

export async function renderCompositeAvatarCanvas(
  profile: UserProfile,
  layers: ReadonlyArray<OutfitLayerPlacement>,
  hairConfig: HairConfig,
  itemsById: ReadonlyMap<string, WardrobeItem>,
  width: number,
  height: number,
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D tidak tersedia');
  }

  const bgGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.42,
    width * 0.05,
    width * 0.5,
    height * 0.48,
    Math.max(width, height) * 0.72,
  );
  bgGrad.addColorStop(0, '#FFFFFF');
  bgGrad.addColorStop(0.66, '#F8F8F5');
  bgGrad.addColorStop(1, '#EFEFEA');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  const scale = Math.min(width / AVATAR_VIEWBOX_WIDTH, height / AVATAR_VIEWBOX_HEIGHT);
  const offsetX = (width - AVATAR_VIEWBOX_WIDTH * scale) / 2;
  const offsetY = (height - AVATAR_VIEWBOX_HEIGHT * scale) / 2;

  const geometry = computeBodyGeometry({
    gender: profile.gender,
    heightCm: profile.heightCm,
    weightKg: profile.weightKg,
    bodyShape: profile.bodyShape,
    verticalProportion: profile.verticalProportion,
    bodyBuild: profile.bodyBuild,
    tweaks: profile.tweaks,
  });

  const hairPreset = getHairPresetById(hairConfig.styleId);
  const isOverlayHair = hairConfig.mode === 'custom_overlay';
  const hairScaleX = (geometry.headRx / 26) * Math.max(0.85, Math.min(1.2, 1 + hairConfig.scaleOffset));
  const hairScaleY = (geometry.headRy / 34) * Math.max(0.85, Math.min(1.2, 1 + hairConfig.scaleOffset));
  const frontHairZ =
    hairPreset.supportsShoulderFall && hairConfig.shoulderFall === 'back' ? 5 : 9;

  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);

  ctx.beginPath();
  ctx.ellipse(
    geometry.centerX,
    geometry.footBottomY + 4,
    Math.max(46, geometry.hipHalfW * 1.15),
    10,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fillStyle = 'rgba(13, 13, 13, 0.09)';
  ctx.fill();

  if (isOverlayHair) {
    ctx.save();
    ctx.translate(geometry.headCenter.x, geometry.headCenter.y);
    ctx.scale(hairScaleX, hairScaleY);
    const backP = new Path2D(hairPreset.backPath);
    ctx.fillStyle = hairConfig.colorHex;
    fillPath2D(ctx, backP);
    ctx.restore();
  }

  const bodyPaths = [
    new Path2D(geometry.leftArmPath),
    new Path2D(geometry.rightArmPath),
    new Path2D(geometry.leftLegPath),
    new Path2D(geometry.rightLegPath),
    new Path2D(geometry.torsoPath),
    new Path2D(geometry.neckPath),
  ];

  ctx.fillStyle = profile.skinToneHex;
  ctx.strokeStyle = 'rgba(13, 13, 13, 0.2)';
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const path of bodyPaths) {
    fillPath2D(ctx, path);
    ctx.stroke(path);
  }
  for (const path of bodyPaths) {
    fillPath2D(ctx, path);
  }

  ctx.beginPath();
  ctx.ellipse(
    geometry.headCenter.x,
    geometry.headCenter.y + geometry.headRy + 3,
    geometry.neckHalfW * 0.92,
    5.5,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fillStyle = 'rgba(13, 13, 13, 0.09)';
  ctx.fill();

  const headP = new Path2D(geometry.headPath);
  ctx.fillStyle = profile.skinToneHex;
  ctx.strokeStyle = 'rgba(13, 13, 13, 0.16)';
  ctx.lineWidth = 1.15;
  fillPath2D(ctx, headP);
  ctx.stroke(headP);

  const sortedLayers = [...layers].sort((a, b) => a.zIndex - b.zIndex);

  const drawFrontHair = () => {
    if (!isOverlayHair) {
      return;
    }
    ctx.save();
    ctx.translate(geometry.headCenter.x, geometry.headCenter.y);
    ctx.scale(hairScaleX, hairScaleY);
    const frontP = new Path2D(hairPreset.frontPath);
    ctx.fillStyle = hairConfig.colorHex;
    fillPath2D(ctx, frontP, 'evenodd');
    if (hairPreset.highlightPath) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 1.2;
      ctx.stroke(new Path2D(hairPreset.highlightPath));
    }
    ctx.restore();
  };

  let frontHairDrawn = false;

  for (const layer of sortedLayers) {
    if (!frontHairDrawn && frontHairZ <= layer.zIndex) {
      drawFrontHair();
      frontHairDrawn = true;
    }
    const item = itemsById.get(layer.itemId);
    if (!item) {
      continue;
    }
    const img = await loadImageFromBlob(item.imageBlob);
    if (!img) {
      continue;
    }
    const box = geometry.snapBoxes[layer.slot];
    const fitScale = Math.min(box.width / img.naturalWidth, box.height / img.naturalHeight);
    const drawW = img.naturalWidth * fitScale;
    const drawH = img.naturalHeight * fitScale;
    const centerX = box.x + box.width / 2 + layer.x;
    const centerY =
      layer.slot === 'footwear'
        ? box.y + box.height - drawH / 2 + layer.y
        : box.y + drawH / 2 + layer.y;

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate((layer.rotation * Math.PI) / 180);
    ctx.scale(layer.flipX ? -layer.scale : layer.scale, layer.scale);
    ctx.shadowColor = 'rgba(13, 13, 13, 0.14)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 5;
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }

  const activeSelfie = profile.selfieFaceBlobs[profile.activeSelfieIndex] ?? null;
  if (activeSelfie) {
    const faceImg = await loadImageFromBlob(activeSelfie);
    if (faceImg) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(
        geometry.headCenter.x,
        geometry.headCenter.y,
        geometry.headRx * (isOverlayHair ? 0.96 : 1.38),
        geometry.headRy * (isOverlayHair ? 0.97 : 1.32),
        0,
        0,
        Math.PI * 2,
      );
      ctx.clip();
      const fw = geometry.headRx * (isOverlayHair ? 2.1 : 2.9);
      const fh = geometry.headRy * (isOverlayHair ? 2.1 : 2.84);
      ctx.drawImage(
        faceImg,
        geometry.headCenter.x - fw / 2,
        geometry.headCenter.y - fh / 2,
        fw,
        fh,
      );
      ctx.restore();
    }
  }

  if (!frontHairDrawn) {
    drawFrontHair();
  }

  ctx.restore();
  return canvas;
}

export async function renderOutfitThumbnailBlob(
  profile: UserProfile,
  layers: ReadonlyArray<OutfitLayerPlacement>,
  hairConfig: HairConfig,
  itemsById: ReadonlyMap<string, WardrobeItem>,
): Promise<Blob> {
  const canvas = await renderCompositeAvatarCanvas(
    profile,
    layers,
    hairConfig,
    itemsById,
    420,
    640,
  );
  try {
    return await canvasToBlob(canvas, 'image/webp', 0.88);
  } catch {
    return canvasToBlob(canvas, 'image/png', 1);
  }
}

export async function exportLookbookCardPng(
  meta: { name: string; occasion: string },
  profile: UserProfile,
  layers: ReadonlyArray<OutfitLayerPlacement>,
  hairConfig: HairConfig,
  itemsById: ReadonlyMap<string, WardrobeItem>,
): Promise<Blob> {
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D tidak tersedia');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = '#E2E2DD';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, width - 72, height - 72);

  const logoImg = await loadImageFromSrc('/brand/silo-mark.png');
  if (logoImg) {
    ctx.drawImage(logoImg, 64, 62, 42, 42);
  }

  ctx.fillStyle = '#0D0D0D';
  ctx.font = '400 38px "Instrument Serif", Georgia, serif';
  ctx.fillText('SILO', 118, 96);

  ctx.fillStyle = '#767670';
  ctx.font = '500 15px "IBM Plex Mono", monospace';
  ctx.textAlign = 'right';
  const dateStamp = new Date().toISOString().slice(0, 10);
  ctx.fillText(`SILO ARCHIVE · ${meta.occasion.toUpperCase()} · ${dateStamp}`, width - 64, 90);
  ctx.textAlign = 'left';

  ctx.strokeStyle = '#E2E2DD';
  ctx.beginPath();
  ctx.moveTo(64, 126);
  ctx.lineTo(width - 64, 126);
  ctx.stroke();

  const stageCanvas = await renderCompositeAvatarCanvas(
    profile,
    layers,
    hairConfig,
    itemsById,
    580,
    1080,
  );
  ctx.drawImage(stageCanvas, 64, 158, 580, 1080);
  ctx.strokeStyle = '#E2E2DD';
  ctx.strokeRect(64, 158, 580, 1080);

  const specX = 684;
  ctx.fillStyle = '#0D0D0D';
  ctx.font = '400 44px "Instrument Serif", Georgia, serif';
  ctx.fillText(meta.name.slice(0, 24) || 'Untitled Look', specX, 206);

  ctx.fillStyle = '#767670';
  ctx.font = '500 14px "IBM Plex Mono", monospace';
  ctx.fillText(`IN THIS LOOK — ${layers.length} PIECES`, specX, 244);

  const sorted = [...layers].sort((a, b) => b.zIndex - a.zIndex);
  let rowY = 290;
  for (let i = 0; i < sorted.length && rowY < 1120; i += 1) {
    const layer = sorted[i];
    if (!layer) {
      continue;
    }
    const item = itemsById.get(layer.itemId);
    if (!item) {
      continue;
    }
    const isWishlist = item.source === 'marketplace';

    ctx.fillStyle = '#0D0D0D';
    ctx.fillRect(specX, rowY - 18, 28, 28);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '500 13px "IBM Plex Mono", monospace';
    ctx.fillText(String(i + 1).padStart(2, '0'), specX + 6, rowY + 1);

    ctx.fillStyle = isWishlist ? '#C83E2B' : '#2B6B46';
    ctx.fillText(isWishlist ? 'WISHLIST' : 'OWNED', specX + 40, rowY - 6);

    ctx.fillStyle = '#767670';
    ctx.fillText(LAYER_SLOT_LABELS[item.layerSlot].toUpperCase(), specX + 132, rowY - 6);

    ctx.fillStyle = '#0D0D0D';
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    const shortName = item.name.length > 26 ? `${item.name.slice(0, 25)}…` : item.name;
    ctx.fillText(shortName, specX + 40, rowY + 20);

    if (item.priceIdr !== undefined && item.priceIdr > 0) {
      ctx.fillStyle = '#4A4A45';
      ctx.font = '400 13px "IBM Plex Mono", monospace';
      ctx.fillText(`Rp ${Math.round(item.priceIdr).toLocaleString('id-ID')}`, specX + 40, rowY + 42);
      rowY += 86;
    } else {
      rowY += 68;
    }

    ctx.strokeStyle = '#EFEFED';
    ctx.beginPath();
    ctx.moveTo(specX, rowY - 22);
    ctx.lineTo(width - 64, rowY - 22);
    ctx.stroke();
  }

  const shape = BODY_SHAPE_PRESETS[profile.bodyShape];
  ctx.fillStyle = '#767670';
  ctx.font = '500 14px "IBM Plex Mono", monospace';
  ctx.fillText(
    `${profile.heightCm} CM · ${profile.weightKg} KG · ${shape.shortLabel}`,
    specX,
    1224,
  );

  return canvasToBlob(canvas, 'image/png', 1);
}

export async function exportContactSheetPng(
  looks: ReadonlyArray<SavedOutfit>,
): Promise<Blob> {
  const width = 1440;
  const height = 1800;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D tidak tersedia');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = '#E2E2DD';
  ctx.lineWidth = 2;
  ctx.strokeRect(40, 40, width - 80, height - 80);

  const logoImg = await loadImageFromSrc('/brand/silo-mark.png');
  if (logoImg) {
    ctx.drawImage(logoImg, 72, 68, 44, 44);
  }

  ctx.fillStyle = '#0D0D0D';
  ctx.font = '400 42px "Instrument Serif", Georgia, serif';
  ctx.fillText('SILO CONTACT SHEET', 130, 104);

  ctx.fillStyle = '#767670';
  ctx.font = '500 16px "IBM Plex Mono", monospace';
  ctx.textAlign = 'right';
  const sheetLooks = looks.slice(0, 4);
  ctx.fillText(`${sheetLooks.length} LOOKS · SILO ARCHIVE`, width - 72, 98);
  ctx.textAlign = 'left';

  const cellW = 628;
  const cellH = 760;
  const gap = 40;
  const startX = 72;
  const startY = 160;

  for (let i = 0; i < 4; i += 1) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = startX + col * (cellW + gap);
    const y = startY + row * (cellH + gap);

    ctx.fillStyle = '#F7F7F5';
    ctx.fillRect(x, y, cellW, cellH);
    ctx.strokeStyle = '#E2E2DD';
    ctx.strokeRect(x, y, cellW, cellH);

    const look = sheetLooks[i];
    if (!look) {
      ctx.fillStyle = '#767670';
      ctx.font = '500 14px "IBM Plex Mono", monospace';
      ctx.fillText(`FRAME ${String(i + 1).padStart(2, '0')} · EMPTY`, x + 24, y + cellH - 28);
      continue;
    }

    const previewImg = await loadImageFromBlob(look.compositePreviewBlob);
    if (previewImg) {
      const imgAreaH = cellH - 94;
      const fit = Math.min((cellW - 32) / previewImg.naturalWidth, (imgAreaH - 24) / previewImg.naturalHeight);
      const dw = previewImg.naturalWidth * fit;
      const dh = previewImg.naturalHeight * fit;
      ctx.drawImage(
        previewImg,
        x + (cellW - dw) / 2,
        y + 16 + (imgAreaH - 24 - dh) / 2,
        dw,
        dh,
      );
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x, y + cellH - 86, cellW, 86);
    ctx.strokeStyle = '#E2E2DD';
    ctx.beginPath();
    ctx.moveTo(x, y + cellH - 86);
    ctx.lineTo(x + cellW, y + cellH - 86);
    ctx.stroke();

    ctx.fillStyle = '#767670';
    ctx.font = '500 14px "IBM Plex Mono", monospace';
    ctx.fillText(
      `${String(i + 1).padStart(2, '0')} · ${look.occasion.toUpperCase()} · ${look.layers.length} PIECES`,
      x + 20,
      y + cellH - 52,
    );

    ctx.fillStyle = '#0D0D0D';
    ctx.font = '400 28px "Instrument Serif", Georgia, serif';
    ctx.fillText(look.name.slice(0, 30), x + 20, y + cellH - 20);
  }

  return canvasToBlob(canvas, 'image/png', 1);
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);
}
