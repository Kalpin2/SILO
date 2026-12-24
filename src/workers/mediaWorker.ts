import { unzipSync, zipSync } from 'fflate';
import { COLOR_BUCKETS } from '../data/styleCatalog';
import type { ColorBucket } from '../db/schema';

export type MediaWorkerRequest =
  | {
      id: number;
      type: 'harmonizeAndFeather';
      width: number;
      height: number;
      buffer: ArrayBuffer;
    }
  | {
      id: number;
      type: 'quantizeDominantColor';
      width: number;
      height: number;
      buffer: ArrayBuffer;
    }
  | {
      id: number;
      type: 'sampleSkinTone';
      width: number;
      height: number;
      buffer: ArrayBuffer;
    }
  | {
      id: number;
      type: 'zipPack';
      entries: Record<string, Uint8Array>;
    }
  | {
      id: number;
      type: 'zipUnpack';
      buffer: ArrayBuffer;
    };

export type MediaWorkerResponse =
  | {
      id: number;
      ok: true;
      type: 'harmonizeAndFeather';
      buffer: ArrayBuffer;
    }
  | {
      id: number;
      ok: true;
      type: 'quantizeDominantColor';
      dominantHex: string;
      colorBucket: ColorBucket;
    }
  | {
      id: number;
      ok: true;
      type: 'sampleSkinTone';
      skinToneHex: string;
    }
  | {
      id: number;
      ok: true;
      type: 'zipPack';
      buffer: ArrayBuffer;
    }
  | {
      id: number;
      ok: true;
      type: 'zipUnpack';
      entries: Record<string, Uint8Array>;
    }
  | {
      id: number;
      ok: false;
      error: string;
    };

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function toHex(r: number, g: number, b: number): string {
  const rHex = clampByte(r).toString(16).padStart(2, '0');
  const gHex = clampByte(g).toString(16).padStart(2, '0');
  const bHex = clampByte(b).toString(16).padStart(2, '0');
  return `#${rHex}${gHex}${bHex}`.toUpperCase();
}

function classifyColorBucket(r: number, g: number, b: number): ColorBucket {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lum = (max + min) / 2;
  const delta = max - min;

  if (lum < 48 && delta < 30) {
    return 'black';
  }
  if (lum > 224 && delta < 24) {
    return 'white';
  }
  if (delta < 20) {
    return 'gray';
  }

  let bestBucket: ColorBucket = 'gray';
  let bestDist = Number.POSITIVE_INFINITY;
  for (const meta of Object.values(COLOR_BUCKETS)) {
    const [br, bg, bb] = meta.rgb;
    const dr = r - br;
    const dg = g - bg;
    const db = b - bb;
    const dist = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11;
    if (dist < bestDist) {
      bestDist = dist;
      bestBucket = meta.id;
    }
  }
  return bestBucket;
}

function harmonizeAndFeather(
  data: Uint8ClampedArray,
  width: number,
  height: number,
): ArrayBuffer {
  const outBuf = new ArrayBuffer(data.byteLength);
  const output = new Uint8ClampedArray(outBuf);
  output.set(data);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      const a = data[idx + 3] ?? 0;
      if (a === 0) {
        continue;
      }

      const r = data[idx] ?? 0;
      const g = data[idx + 1] ?? 0;
      const b = data[idx + 2] ?? 0;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      let hasTransparentNeighbor = false;
      if (x > 0 && (data[idx - 4 + 3] ?? 0) < 32) {
        hasTransparentNeighbor = true;
      } else if (x < width - 1 && (data[idx + 4 + 3] ?? 0) < 32) {
        hasTransparentNeighbor = true;
      } else if (y > 0 && (data[idx - width * 4 + 3] ?? 0) < 32) {
        hasTransparentNeighbor = true;
      } else if (y < height - 1 && (data[idx + width * 4 + 3] ?? 0) < 32) {
        hasTransparentNeighbor = true;
      }

      if (hasTransparentNeighbor) {
        if (lum > 230) {
          output[idx + 3] = Math.round(a * 0.25);
        } else {
          output[idx + 3] = Math.round(a * 0.72);
        }
      }

      if (lum > 246) {
        const scale = 246 / lum;
        output[idx] = Math.round(r * scale);
        output[idx + 1] = Math.round(g * scale);
        output[idx + 2] = Math.round(b * scale);
      }
    }
  }
  return outBuf;
}

function quantizeDominantColor(data: Uint8ClampedArray): {
  dominantHex: string;
  colorBucket: ColorBucket;
} {
  const counts = new Map<number, { count: number; rSum: number; gSum: number; bSum: number }>();
  const pixelCount = data.length / 4;
  const stride = Math.max(1, Math.floor(pixelCount / 6000));

  for (let p = 0; p < pixelCount; p += stride) {
    const idx = p * 4;
    const a = data[idx + 3] ?? 0;
    if (a < 200) {
      continue;
    }
    const r = data[idx] ?? 0;
    const g = data[idx + 1] ?? 0;
    const b = data[idx + 2] ?? 0;
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const bucket = counts.get(key);
    if (bucket) {
      bucket.count += 1;
      bucket.rSum += r;
      bucket.gSum += g;
      bucket.bSum += b;
    } else {
      counts.set(key, { count: 1, rSum: r, gSum: g, bSum: b });
    }
  }

  let best: { count: number; rSum: number; gSum: number; bSum: number } | null = null;
  for (const entry of counts.values()) {
    if (!best || entry.count > best.count) {
      best = entry;
    }
  }

  if (!best || best.count === 0) {
    return { dominantHex: '#8A8A85', colorBucket: 'gray' };
  }

  const r = best.rSum / best.count;
  const g = best.gSum / best.count;
  const b = best.bSum / best.count;
  return {
    dominantHex: toHex(r, g, b),
    colorBucket: classifyColorBucket(r, g, b),
  };
}

function sampleSkinTone(data: Uint8ClampedArray, width: number, height: number): string {
  const xStart = Math.floor(width * 0.28);
  const xEnd = Math.ceil(width * 0.72);
  const yStart = Math.floor(height * 0.45);
  const yEnd = Math.ceil(height * 0.72);

  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let count = 0;

  for (let y = yStart; y < yEnd; y += 2) {
    for (let x = xStart; x < xEnd; x += 2) {
      const idx = (y * width + x) * 4;
      const a = data[idx + 3] ?? 0;
      if (a < 200) {
        continue;
      }
      const r = data[idx] ?? 0;
      const g = data[idx + 1] ?? 0;
      const b = data[idx + 2] ?? 0;
      if (r >= g && g >= b - 12 && r > 60 && r < 252) {
        rSum += r;
        gSum += g;
        bSum += b;
        count += 1;
      }
    }
  }

  if (count === 0) {
    return '#D9B396';
  }

  const r = Math.max(92, Math.min(242, rSum / count));
  const g = Math.max(62, Math.min(214, gSum / count));
  const b = Math.max(46, Math.min(192, bSum / count));
  return toHex(r, g, b);
}

self.onmessage = (event: MessageEvent<MediaWorkerRequest>) => {
  const msg = event.data;
  try {
    if (msg.type === 'harmonizeAndFeather') {
      const input = new Uint8ClampedArray(msg.buffer);
      const outBuffer = harmonizeAndFeather(input, msg.width, msg.height);
      const res: MediaWorkerResponse = {
        id: msg.id,
        ok: true,
        type: 'harmonizeAndFeather',
        buffer: outBuffer,
      };
      self.postMessage(res, { transfer: [outBuffer] });
      return;
    }

    if (msg.type === 'quantizeDominantColor') {
      const input = new Uint8ClampedArray(msg.buffer);
      const { dominantHex, colorBucket } = quantizeDominantColor(input);
      const res: MediaWorkerResponse = {
        id: msg.id,
        ok: true,
        type: 'quantizeDominantColor',
        dominantHex,
        colorBucket,
      };
      self.postMessage(res);
      return;
    }

    if (msg.type === 'sampleSkinTone') {
      const input = new Uint8ClampedArray(msg.buffer);
      const skinToneHex = sampleSkinTone(input, msg.width, msg.height);
      const res: MediaWorkerResponse = {
        id: msg.id,
        ok: true,
        type: 'sampleSkinTone',
        skinToneHex,
      };
      self.postMessage(res);
      return;
    }

    if (msg.type === 'zipPack') {
      const packed = zipSync(msg.entries, { level: 6 });
      const copy = new Uint8Array(packed.byteLength);
      copy.set(packed);
      const res: MediaWorkerResponse = {
        id: msg.id,
        ok: true,
        type: 'zipPack',
        buffer: copy.buffer,
      };
      self.postMessage(res, { transfer: [copy.buffer] });
      return;
    }

    if (msg.type === 'zipUnpack') {
      const unpacked = unzipSync(new Uint8Array(msg.buffer));
      const res: MediaWorkerResponse = {
        id: msg.id,
        ok: true,
        type: 'zipUnpack',
        entries: unpacked,
      };
      self.postMessage(res);
    }
  } catch (error) {
    const res: MediaWorkerResponse = {
      id: msg.id,
      ok: false,
      error: error instanceof Error ? error.message : 'Worker processing failed',
    };
    self.postMessage(res);
  }
};
