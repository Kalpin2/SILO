import { Check, Trash2, Upload, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Area } from 'react-easy-crop';
import Cropper from 'react-easy-crop';
import { SKIN_TONE_SWATCHES } from '../../data/hairCatalog';
import type { HairConfig } from '../../db/schema';
import type { BodyGeometryInput } from '../../engine/bodyGeometry';
import { useBlobUrl } from '../../hooks/useBlobUrl';
import type { MediaWorkerRequest, MediaWorkerResponse } from '../../workers/mediaWorker';
import { HairPickerPanel } from '../avatar/HairPickerPanel';
import { ParametricAvatar } from '../avatar/ParametricAvatar';

export interface StepSelfieHairProps {
  profile: BodyGeometryInput;
  selfieFaceBlobs: ReadonlyArray<Blob>;
  activeSelfieIndex: number;
  skinToneHex: string;
  hairConfig: HairConfig;
  onUpdateSelfies: (blobs: Array<Blob>, activeIndex: number) => void;
  onUpdateSkinTone: (hex: string) => void;
  onUpdateHair: (hair: HairConfig) => void;
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve(img);
    };
    img.onerror = () => {
      reject(new Error('Gagal memuat gambar selfie'));
    };
    img.src = src;
  });
}

async function sampleSkinToneInWorker(
  imageData: ImageData,
): Promise<string> {
  return new Promise((resolve) => {
    const worker = new Worker(
      new URL('../../workers/mediaWorker.ts', import.meta.url),
      { type: 'module' },
    );
    const outBuf = new ArrayBuffer(imageData.data.byteLength);
    new Uint8ClampedArray(outBuf).set(imageData.data);

    const request: MediaWorkerRequest = {
      id: 1,
      type: 'sampleSkinTone',
      width: imageData.width,
      height: imageData.height,
      buffer: outBuf,
    };

    const cleanup = () => {
      worker.terminate();
    };

    worker.onmessage = (event: MessageEvent<MediaWorkerResponse>) => {
      const data = event.data;
      cleanup();
      if (data.ok && data.type === 'sampleSkinTone') {
        resolve(data.skinToneHex);
      } else {
        resolve('#D9B396');
      }
    };

    worker.onerror = () => {
      cleanup();
      resolve('#D9B396');
    };

    worker.postMessage(request, [outBuf]);
  });
}

async function cropFaceToBlob(
  imageSrc: string,
  cropArea: Area,
): Promise<{ blob: Blob; imageData: ImageData }> {
  const image = await loadHtmlImage(imageSrc);
  const targetW = 320;
  const targetH = Math.round(targetW / 0.76);
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D tidak tersedia');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    image,
    cropArea.x,
    cropArea.y,
    cropArea.width,
    cropArea.height,
    0,
    0,
    targetW,
    targetH,
  );

  const imageData = ctx.getImageData(0, 0, targetW, targetH);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) {
          resolve(result);
        } else {
          reject(new Error('Gagal menyimpan potongan wajah'));
        }
      },
      'image/webp',
      0.9,
    );
  });

  return { blob, imageData };
}

function SelfieThumbButton({
  blob,
  index,
  active,
  onSelect,
  onRemove,
}: {
  blob: Blob;
  index: number;
  active: boolean;
  onSelect: () => void;
  onRemove: () => void;
}) {
  const url = useBlobUrl(blob);
  return (
    <div
      className={`relative h-14 w-14 overflow-hidden rounded-[var(--radius-sharp)] border ${
        active ? 'border-[var(--border-strong)] ring-1 ring-[var(--border-strong)]' : 'border-[var(--border-hairline)]'
      }`}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-label={`Pilih selfie ${index + 1}`}
        className="h-full w-full"
      >
        {url && <img src={url} alt={`Selfie ${index + 1}`} className="h-full w-full object-cover" />}
      </button>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Hapus selfie ${index + 1}`}
        className="absolute top-0.5 right-0.5 flex h-5 w-5 items-center justify-center bg-black/70 text-white"
      >
        <Trash2 className="h-3 w-3" strokeWidth={1.5} />
      </button>
    </div>
  );
}

export function StepSelfieHair({
  profile,
  selfieFaceBlobs,
  activeSelfieIndex,
  skinToneHex,
  hairConfig,
  onUpdateSelfies,
  onUpdateSkinTone,
  onUpdateHair,
}: StepSelfieHairProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingSrc, setPendingSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (pendingSrc) {
        URL.revokeObjectURL(pendingSrc);
      }
    };
  }, [pendingSrc]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }
    setErrorMessage(null);
    if (pendingSrc) {
      URL.revokeObjectURL(pendingSrc);
    }
    setPendingSrc(URL.createObjectURL(file));
    setCrop({ x: 0, y: 0 });
    setZoom(1);
  };

  const handleCropComplete = useCallback((_: Area, areaPixels: Area) => {
    setCroppedAreaPixels(areaPixels);
  }, []);

  const handleConfirmCrop = async () => {
    if (!pendingSrc || !croppedAreaPixels) {
      return;
    }
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const { blob, imageData } = await cropFaceToBlob(pendingSrc, croppedAreaPixels);
      const sampledHex = await sampleSkinToneInWorker(imageData);
      const nextBlobs = [...selfieFaceBlobs.slice(0, 2), blob];
      onUpdateSelfies(nextBlobs, nextBlobs.length - 1);
      onUpdateSkinTone(sampledHex);
      URL.revokeObjectURL(pendingSrc);
      setPendingSrc(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Gagal memproses selfie');
    } finally {
      setIsProcessing(false);
    }
  };

  const activeSelfieBlob = selfieFaceBlobs[activeSelfieIndex] ?? null;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
          <div className="mx-auto max-w-[260px]">
            <ParametricAvatar
              profile={profile}
              skinToneHex={skinToneHex}
              hairConfig={hairConfig}
              selfieFaceBlob={activeSelfieBlob}
            />
          </div>
        </div>
      </div>

      <div className="space-y-6 lg:col-span-7">
        <div className="border border-[var(--border-hairline)] bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Foto Wajah (Opsional, 1–3 Selfie)
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Warna kulit avatar otomatis menyesuaikan area pipi selfie, atau lanjut pakai siluet netral.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                fileInputRef.current?.click();
              }}
              disabled={selfieFaceBlobs.length >= 3}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-sharp)] border border-[var(--border-strong)] bg-[var(--text-primary)] px-3.5 text-xs font-medium text-white disabled:opacity-40"
            >
              <Upload className="h-4 w-4" strokeWidth={1.5} />
              <span>Unggah Selfie</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="sr-only"
            />
          </div>

          {selfieFaceBlobs.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {selfieFaceBlobs.map((blob, index) => (
                <SelfieThumbButton
                  key={index}
                  blob={blob}
                  index={index}
                  active={index === activeSelfieIndex}
                  onSelect={() => {
                    onUpdateSelfies([...selfieFaceBlobs], index);
                  }}
                  onRemove={() => {
                    const next = selfieFaceBlobs.filter((_, idx) => idx !== index);
                    const nextIndex = Math.max(0, Math.min(activeSelfieIndex, next.length - 1));
                    onUpdateSelfies(next, nextIndex);
                  }}
                />
              ))}
            </div>
          )}

          {pendingSrc && (
            <div className="mt-4 space-y-3 border-t border-[var(--border-hairline)] pt-4">
              <div className="relative h-64 w-full overflow-hidden bg-[#1A1A18]">
                <Cropper
                  image={pendingSrc}
                  crop={crop}
                  zoom={zoom}
                  aspect={0.76}
                  cropShape="round"
                  showGrid={false}
                  onCropChange={setCrop}
                  onZoomChange={setZoom}
                  onCropComplete={handleCropComplete}
                />
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono-spec text-[var(--text-muted)]">ZOOM</span>
                <input
                  type="range"
                  aria-label="Zoom potongan wajah"
                  min={1}
                  max={3}
                  step={0.05}
                  value={zoom}
                  onChange={(event) => {
                    setZoom(Number(event.target.value));
                  }}
                  className="h-1 flex-1 cursor-pointer appearance-none bg-[var(--border-hairline)] accent-[var(--text-primary)]"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(pendingSrc);
                    setPendingSrc(null);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white px-3 text-xs font-medium text-[var(--text-secondary)]"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} />
                  <span>Batal</span>
                </button>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={handleConfirmCrop}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-sharp)] border border-[var(--border-strong)] bg-[var(--text-primary)] px-4 text-xs font-medium text-white disabled:opacity-50"
                >
                  <Check className="h-4 w-4" strokeWidth={1.5} />
                  <span>{isProcessing ? 'Memproses...' : 'Terapkan Wajah'}</span>
                </button>
              </div>
            </div>
          )}

          {errorMessage && (
            <p className="mt-2 text-xs text-[var(--accent-wishlist)]">{errorMessage}</p>
          )}
        </div>

        <div className="border border-[var(--border-hairline)] bg-white p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono-spec text-[var(--text-muted)]">SKIN TONE AVATAR</span>
            <span className="font-mono-spec text-[var(--text-secondary)]">{skinToneHex}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {SKIN_TONE_SWATCHES.map((swatch) => {
              const selected = swatch.hex.toUpperCase() === skinToneHex.toUpperCase();
              return (
                <button
                  key={swatch.hex}
                  type="button"
                  aria-label={swatch.label}
                  title={swatch.label}
                  onClick={() => {
                    onUpdateSkinTone(swatch.hex);
                  }}
                  className={`h-8 w-8 rounded-full border transition-transform ${
                    selected
                      ? 'scale-110 border-[var(--border-strong)] ring-2 ring-[var(--border-strong)] ring-offset-1'
                      : 'border-[var(--border-hairline)]'
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                />
              );
            })}
            <label className="relative flex h-8 cursor-pointer items-center rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white px-2 font-mono-spec text-[10px] text-[var(--text-secondary)]">
              HEX
              <input
                type="color"
                aria-label="Pilih warna kulit custom"
                value={skinToneHex}
                onChange={(event) => {
                  onUpdateSkinTone(event.target.value.toUpperCase());
                }}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        <div className="border border-[var(--border-hairline)] bg-white p-4">
          <HairPickerPanel
            gender={profile.gender}
            hairConfig={hairConfig}
            onChange={onUpdateHair}
          />
        </div>
      </div>
    </div>
  );
}
