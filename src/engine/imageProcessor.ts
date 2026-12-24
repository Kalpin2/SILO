import type { Area } from 'react-easy-crop';
import type { ColorBucket } from '../db/schema';
import type { MediaWorkerRequest, MediaWorkerResponse } from '../workers/mediaWorker';

const MAX_INFERENCE_EDGE = 1024;
const TARGET_MAX_BYTES = 120 * 1024;

export interface ProcessGarmentOptions {
  skipBackgroundRemoval: boolean;
  onProgress?: (stage: string, percent: number) => void;
}

export interface ProcessedGarmentImage {
  blob: Blob;
  dominantHex: string;
  colorBucket: ColorBucket;
  width: number;
  height: number;
}

// QUIRK(ios-safari): createImageBitmap ignores EXIF orientation on pre-17 WebKit; decode via HTMLImageElement.
function decodeBlobToImage(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Gagal membaca file gambar'));
    };
    img.src = url;
  });
}

function drawCroppedDownscaled(
  img: HTMLImageElement,
  cropArea: Area | null,
): HTMLCanvasElement {
  const sx = cropArea ? Math.max(0, Math.round(cropArea.x)) : 0;
  const sy = cropArea ? Math.max(0, Math.round(cropArea.y)) : 0;
  const sw = cropArea ? Math.max(1, Math.round(cropArea.width)) : img.naturalWidth;
  const sh = cropArea ? Math.max(1, Math.round(cropArea.height)) : img.naturalHeight;

  const longEdge = Math.max(sw, sh);
  const scale = longEdge > MAX_INFERENCE_EDGE ? MAX_INFERENCE_EDGE / longEdge : 1;
  const dw = Math.max(1, Math.round(sw * scale));
  const dh = Math.max(1, Math.round(sh * scale));

  const canvas = document.createElement('canvas');
  canvas.width = dw;
  canvas.height = dh;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D tidak tersedia');
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
  return canvas;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: 'image/webp' | 'image/png',
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Gagal mengonversi gambar'));
        }
      },
      type,
      quality,
    );
  });
}

function runWorkerRequest(
  request: MediaWorkerRequest,
  transfers: Array<Transferable> = [],
): Promise<MediaWorkerResponse> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(
      new URL('../workers/mediaWorker.ts', import.meta.url),
      { type: 'module' },
    );

    worker.onmessage = (event: MessageEvent<MediaWorkerResponse>) => {
      worker.terminate();
      resolve(event.data);
    };

    worker.onerror = () => {
      worker.terminate();
      reject(new Error('Gagal menjalankan mediaWorker'));
    };

    worker.postMessage(request, transfers);
  });
}

async function compressAlphaWebp(canvas: HTMLCanvasElement): Promise<Blob> {
  const qualities = [0.88, 0.78, 0.68, 0.56];
  let bestBlob: Blob | null = null;

  for (const q of qualities) {
    const candidate = await canvasToBlob(canvas, 'image/webp', q);
    bestBlob = candidate;
    if (candidate.size <= TARGET_MAX_BYTES) {
      return candidate;
    }
  }

  if (bestBlob && bestBlob.size <= TARGET_MAX_BYTES) {
    return bestBlob;
  }

  const { default: imageCompression } = await import('browser-image-compression');
  const file = new File([bestBlob ?? (await canvasToBlob(canvas, 'image/png', 1))], 'garment.webp', {
    type: 'image/webp',
  });
  return imageCompression(file, {
    maxSizeMB: 0.115,
    maxWidthOrHeight: 820,
    fileType: 'image/webp',
    useWebWorker: true,
  });
}

export async function processGarmentImage(
  sourceBlob: Blob,
  cropArea: Area | null,
  options: ProcessGarmentOptions,
): Promise<ProcessedGarmentImage> {
  options.onProgress?.('Memotong & menyesuaikan ukuran...', 15);
  const decoded = await decodeBlobToImage(sourceBlob);
  const croppedCanvas = drawCroppedDownscaled(decoded, cropArea);

  let workingCanvas = croppedCanvas;

  if (!options.skipBackgroundRemoval) {
    options.onProgress?.('Menghapus latar belakang (CDN ML)...', 35);
    const croppedBlob = await canvasToBlob(croppedCanvas, 'image/png', 1);
    const { removeBackground } = await import('@imgly/background-removal');
    const cutoutBlob = await removeBackground(croppedBlob, {
      publicPath: 'https://staticimgly.com/@imgly/background-removal-data/1.7.0/dist/',
      progress: (_key: string, current: number, total: number) => {
        if (total > 0) {
          const pct = Math.min(72, 35 + Math.round((current / total) * 35));
          options.onProgress?.('Menghapus latar belakang...', pct);
        }
      },
    });
    const cutoutImg = await decodeBlobToImage(cutoutBlob);
    workingCanvas = drawCroppedDownscaled(cutoutImg, null);
  }

  const ctx = workingCanvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D tidak tersedia');
  }
  const width = workingCanvas.width;
  const height = workingCanvas.height;
  const imageData = ctx.getImageData(0, 0, width, height);

  options.onProgress?.('Harmonisasi tepi & cahaya studio...', 78);
  const featherBuf = new ArrayBuffer(imageData.data.byteLength);
  new Uint8ClampedArray(featherBuf).set(imageData.data);
  const featherRes = await runWorkerRequest(
    {
      id: 1,
      type: 'harmonizeAndFeather',
      width,
      height,
      buffer: featherBuf,
    },
    [featherBuf],
  );

  let finalPixels: Uint8ClampedArray = imageData.data;
  if (featherRes.ok && featherRes.type === 'harmonizeAndFeather') {
    finalPixels = new Uint8ClampedArray(featherRes.buffer);
    const updated = ctx.createImageData(width, height);
    updated.data.set(finalPixels);
    ctx.putImageData(updated, 0, 0);
  }

  options.onProgress?.('Mendeteksi warna dominan...', 88);
  const colorBuf = new ArrayBuffer(finalPixels.byteLength);
  new Uint8ClampedArray(colorBuf).set(finalPixels);
  const colorRes = await runWorkerRequest(
    {
      id: 2,
      type: 'quantizeDominantColor',
      width,
      height,
      buffer: colorBuf,
    },
    [colorBuf],
  );

  const dominantHex =
    colorRes.ok && colorRes.type === 'quantizeDominantColor'
      ? colorRes.dominantHex
      : '#8A8A85';
  const colorBucket: ColorBucket =
    colorRes.ok && colorRes.type === 'quantizeDominantColor'
      ? colorRes.colorBucket
      : 'gray';

  options.onProgress?.('Mengompres WebP transparan...', 94);
  const finalBlob = await compressAlphaWebp(workingCanvas);
  options.onProgress?.('Selesai', 100);

  return {
    blob: finalBlob,
    dominantHex,
    colorBucket,
    width,
    height,
  };
}
