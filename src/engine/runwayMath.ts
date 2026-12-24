import type { RunwayMode } from '../db/schema';

export const MAX_MOUNTED_RUNWAY_LOOKS = 5;

export interface RunwaySlotTransform {
  index: number;
  offset: number;
  translateX: number;
  translateY: number;
  scale: number;
  rotateY: number;
  opacity: number;
  zIndex: number;
  showPins: boolean;
  cssTransform: string;
}

const OFFSETS: ReadonlyArray<number> = [0, -1, 1, -2, 2];

export function computeRunwayWindow(
  total: number,
  activeIndex: number,
  mode: RunwayMode,
  isMobile: boolean,
): Array<RunwaySlotTransform> {
  if (total <= 0) {
    return [];
  }

  const normalizedCenter = ((Math.trunc(activeIndex) % total) + total) % total;
  const seen = new Set<number>();
  const slots: Array<RunwaySlotTransform> = [];

  for (const offset of OFFSETS) {
    if (slots.length >= MAX_MOUNTED_RUNWAY_LOOKS) {
      break;
    }
    const idx = ((normalizedCenter + offset) % total + total) % total;
    if (seen.has(idx)) {
      continue;
    }
    seen.add(idx);

    const abs = Math.abs(offset);
    let translateX: number;
    let translateY: number;
    let scale: number;
    let rotateY: number;
    let opacity: number;
    const zIndex = abs === 0 ? 30 : abs === 1 ? 20 : 10;

    if (mode === '3d_ring') {
      const spreadX = isMobile ? 118 : 196;
      translateX = offset * spreadX * (abs === 2 ? 0.84 : 1);
      translateY = abs === 0 ? 0 : abs === 1 ? -14 : -28;
      scale = abs === 0 ? 1 : abs === 1 ? 0.8 : 0.62;
      rotateY = -offset * (isMobile ? 18 : 24);
      opacity = abs === 0 ? 1 : abs === 1 ? 0.72 : 0.36;
    } else if (mode === 'catwalk_cinema') {
      const spreadX = isMobile ? 96 : 156;
      translateX = offset * spreadX;
      translateY = abs === 0 ? 0 : abs === 1 ? -26 : -48;
      scale = abs === 0 ? 1 : abs === 1 ? 0.76 : 0.56;
      rotateY = 0;
      opacity = abs === 0 ? 1 : abs === 1 ? 0.66 : 0.32;
    } else {
      const spreadX = isMobile ? 92 : 148;
      translateX = offset * spreadX;
      translateY = -abs * 18;
      scale = abs === 0 ? 1 : abs === 1 ? 0.84 : 0.68;
      rotateY = -offset * 8;
      opacity = abs === 0 ? 1 : abs === 1 ? 0.74 : 0.4;
    }

    const cssTransform = `translate3d(${translateX.toFixed(1)}px, ${translateY.toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotateY(${rotateY.toFixed(1)}deg)`;

    slots.push({
      index: idx,
      offset,
      translateX,
      translateY,
      scale,
      rotateY,
      opacity,
      zIndex,
      showPins: offset === 0,
      cssTransform,
    });
  }

  return slots.sort((a, b) => a.zIndex - b.zIndex);
}
