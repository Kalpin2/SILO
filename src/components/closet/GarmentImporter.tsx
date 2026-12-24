import { ClipboardPaste, Scissors, Upload } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Area } from 'react-easy-crop';
import Cropper from 'react-easy-crop';
import { getStandardSizeChart } from '../../data/sizeStandards';
import { LAYER_SLOT_LABELS, STYLE_CATALOG } from '../../data/styleCatalog';
import type { FitType, Gender, LayerSlot, WardrobeItem } from '../../db/schema';
import { db } from '../../db/schema';
import type { ProcessedGarmentImage } from '../../engine/imageProcessor';
import { processGarmentImage } from '../../engine/imageProcessor';
import { useBlobUrl } from '../../hooks/useBlobUrl';
import { ModalSheet } from '../layout/ModalSheet';

export interface GarmentImporterProps {
  open: boolean;
  gender: Gender;
  onClose: () => void;
  onImported: (item: WardrobeItem) => void;
  onParseSizeChart?: (text: string, slot: LayerSlot) => WardrobeItem['sizeChart'];
}

const SLOTS: ReadonlyArray<LayerSlot> = [
  'inner',
  'mid',
  'outer',
  'bottom',
  'footwear',
  'accessory',
];

const FITS: ReadonlyArray<{ id: FitType; label: string }> = [
  { id: 'fitted', label: 'Fitted' },
  { id: 'regular', label: 'Regular' },
  { id: 'oversized', label: 'Oversized' },
];

export function GarmentImporter({
  open,
  gender,
  onClose,
  onImported,
  onParseSizeChart,
}: GarmentImporterProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [rawBlob, setRawBlob] = useState<Blob | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedArea, setCroppedArea] = useState<Area | null>(null);
  const [skipBg, setSkipBg] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressStage, setProgressStage] = useState('');
  const [progressPct, setProgressPct] = useState(0);
  const [processed, setProcessed] = useState<ProcessedGarmentImage | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [source, setSource] = useState<'closet' | 'marketplace'>('closet');
  const [layerSlot, setLayerSlot] = useState<LayerSlot>('inner');
  const [fitType, setFitType] = useState<FitType>('regular');
  const [styleTags, setStyleTags] = useState<Array<string>>(['minimalist']);
  const [marketplaceUrl, setMarketplaceUrl] = useState('');
  const [priceIdrText, setPriceIdrText] = useState('');
  const [sizeChartText, setSizeChartText] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const rawUrl = useBlobUrl(rawBlob);
  const processedUrl = useBlobUrl(processed?.blob);

  const resetAll = useCallback(() => {
    setRawBlob(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedArea(null);
    setSkipBg(false);
    setIsProcessing(false);
    setProgressStage('');
    setProgressPct(0);
    setProcessed(null);
    setErrorMsg(null);
    setName('');
    setSource('closet');
    setLayerSlot('inner');
    setFitType('regular');
    setStyleTags(['minimalist']);
    setMarketplaceUrl('');
    setPriceIdrText('');
    setSizeChartText('');
  }, []);

  const acceptIncomingFile = useCallback((file: Blob) => {
    setErrorMsg(null);
    setProcessed(null);
    setRawBlob(file);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }
    const handlePaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items;
      if (!items) {
        return;
      }
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            event.preventDefault();
            acceptIncomingFile(blob);
            return;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => {
      window.removeEventListener('paste', handlePaste);
    };
  }, [open, acceptIncomingFile]);

  const handleCropComplete = useCallback((_: Area, pixels: Area) => {
    setCroppedArea(pixels);
  }, []);

  const handleProcess = async () => {
    if (!rawBlob) {
      return;
    }
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      const result = await processGarmentImage(rawBlob, croppedArea, {
        skipBackgroundRemoval: skipBg,
        onProgress: (stage, pct) => {
          setProgressStage(stage);
          setProgressPct(pct);
        },
      });
      setProcessed(result);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Gagal memproses gambar');
    } finally {
      setIsProcessing(false);
    }
  };

  const toggleStyle = (id: string) => {
    setStyleTags((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((item) => item !== id)
          : prev
        : [...prev, id],
    );
  };

  const handleSave = async () => {
    if (!processed) {
      return;
    }
    setIsSaving(true);
    setErrorMsg(null);
    try {
      const parsedPrice = Number(priceIdrText.replaceAll(/[^0-9]/g, ''));
      const trimmedUrl = marketplaceUrl.trim();
      const trimmedChart = sizeChartText.trim();

      let sizeChart: WardrobeItem['sizeChart'];
      if (trimmedChart && onParseSizeChart) {
        sizeChart = onParseSizeChart(trimmedChart, layerSlot);
      }
      if (
        !sizeChart &&
        (layerSlot === 'inner' ||
          layerSlot === 'mid' ||
          layerSlot === 'outer' ||
          layerSlot === 'bottom')
      ) {
        sizeChart = getStandardSizeChart(gender, layerSlot, 'standard_asia');
      }

      const item: WardrobeItem = {
        id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: name.trim() || `${LAYER_SLOT_LABELS[layerSlot]} Baru`,
        source,
        layerSlot,
        styleTags,
        fitType,
        dominantHex: processed.dominantHex,
        colorBucket: processed.colorBucket,
        imageBlob: processed.blob,
        isStarter: false,
        wearCount: 0,
        createdAt: Date.now(),
      };

      if (trimmedUrl) {
        item.marketplaceUrl = trimmedUrl;
      }
      if (Number.isFinite(parsedPrice) && parsedPrice > 0) {
        item.priceIdr = parsedPrice;
      }
      if (sizeChart) {
        item.sizeChart = sizeChart;
      }

      await db.items.put(item);
      onImported(item);
      resetAll();
      onClose();
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Gagal menyimpan baju');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ModalSheet
      open={open}
      title="Tambah Baju"
      subtitle="UPLOAD · DRAG & DROP · CTRL+V SCREENSHOT MARKETPLACE"
      onClose={() => {
        resetAll();
        onClose();
      }}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        {!rawBlob && (
          <div
            onDragOver={(event) => {
              event.preventDefault();
            }}
            onDrop={(event) => {
              event.preventDefault();
              const file = event.dataTransfer.files[0];
              if (file && file.type.startsWith('image/')) {
                acceptIncomingFile(file);
              }
            }}
            className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-[var(--radius-sharp)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 text-center"
          >
            <Upload className="h-6 w-6 text-[var(--text-primary)]" strokeWidth={1.5} />
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Unggah foto baju atau screenshot Shopee / Tokopedia
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Tarik file ke sini, tekan Ctrl+V dari clipboard, atau pilih dari galeri.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  fileInputRef.current?.click();
                }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-sharp)] border border-[var(--border-strong)] bg-[var(--text-primary)] px-4 text-xs font-medium text-white"
              >
                <Upload className="h-4 w-4" strokeWidth={1.5} />
                <span>Pilih Gambar</span>
              </button>
              <span className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white px-3 font-mono-spec text-[10px] text-[var(--text-secondary)]">
                <ClipboardPaste className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>CTRL+V READY</span>
              </span>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (file) {
                  acceptIncomingFile(file);
                }
              }}
              className="sr-only"
            />
          </div>
        )}

        {rawBlob && !processed && rawUrl && (
          <div className="space-y-3">
            <div className="relative h-72 w-full overflow-hidden bg-[#1A1A18]">
              <Cropper
                image={rawUrl}
                crop={crop}
                zoom={zoom}
                aspect={4 / 5}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={handleCropComplete}
              />
            </div>

            <div className="flex items-center gap-3">
              <span className="font-mono-spec text-[var(--text-muted)]">ZOOM</span>
              <input
                type="range"
                aria-label="Zoom potongan baju"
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

            <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={skipBg}
                onChange={(event) => {
                  setSkipBg(event.target.checked);
                }}
                className="h-4 w-4 accent-[var(--text-primary)]"
              />
              <span>Lewati Hapus BG (pakai langsung untuk foto studio/PNG transparan)</span>
            </label>

            {isProcessing && (
              <div className="space-y-1.5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--text-secondary)]">{progressStage}</span>
                  <span className="font-mono-spec text-[var(--text-primary)]">{progressPct}%</span>
                </div>
                <div className="h-1 w-full bg-[var(--border-hairline)]">
                  <div
                    className="h-full bg-[var(--text-primary)] transition-[width] duration-150"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => {
                  setRawBlob(null);
                }}
                className="min-h-[44px] rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white px-4 text-xs font-medium text-[var(--text-secondary)]"
              >
                Ganti Foto
              </button>
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleProcess}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-sharp)] border border-[var(--border-strong)] bg-[var(--text-primary)] px-5 text-xs font-medium text-white disabled:opacity-45"
              >
                <Scissors className="h-4 w-4" strokeWidth={1.5} />
                <span>{isProcessing ? 'Memproses...' : 'Potong & Harmonisasi'}</span>
              </button>
            </div>
          </div>
        )}

        {processed && processedUrl && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
            <div className="sm:col-span-5">
              <div className="surface-grain flex aspect-[4/5] items-center justify-center border border-[var(--border-hairline)] p-4">
                <img
                  src={processedUrl}
                  alt="Hasil cutout baju"
                  className="garment-layer-shadow max-h-full max-w-full object-contain"
                />
              </div>
              <div className="mt-2 flex items-center justify-between border border-[var(--border-hairline)] bg-white px-2.5 py-1.5">
                <span className="font-mono-spec text-[10px] text-[var(--text-muted)]">
                  WARNA · {processed.colorBucket.toUpperCase()}
                </span>
                <span
                  className="h-4 w-4 border border-black/15"
                  style={{ backgroundColor: processed.dominantHex }}
                />
              </div>
            </div>

            <div className="space-y-3 sm:col-span-7">
              <div>
                <label className="font-mono-spec mb-1 block text-[var(--text-muted)]">
                  NAMA ITEM
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                  }}
                  placeholder="Contoh: Boxy Work Jacket Charcoal"
                  className="min-h-[44px] w-full rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSource('closet');
                  }}
                  className={`min-h-[44px] rounded-[var(--radius-sharp)] border font-mono-spec text-[11px] ${
                    source === 'closet'
                      ? 'border-[var(--accent-owned)] bg-[var(--accent-owned)] text-white'
                      : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
                  }`}
                >
                  OWNED (MILIK SENDIRI)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSource('marketplace');
                  }}
                  className={`min-h-[44px] rounded-[var(--radius-sharp)] border font-mono-spec text-[11px] ${
                    source === 'marketplace'
                      ? 'border-[var(--accent-wishlist)] bg-[var(--accent-wishlist)] text-white'
                      : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
                  }`}
                >
                  WISHLIST (MARKETPLACE)
                </button>
              </div>

              <div>
                <span className="font-mono-spec mb-1 block text-[var(--text-muted)]">
                  KATEGORI LAYER
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => {
                        setLayerSlot(slot);
                      }}
                      className={`min-h-[38px] rounded-[var(--radius-sharp)] border text-xs font-medium ${
                        layerSlot === slot
                          ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                          : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
                      }`}
                    >
                      {LAYER_SLOT_LABELS[slot]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="font-mono-spec mb-1 block text-[var(--text-muted)]">POTONGAN FIT</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {FITS.map((fit) => (
                    <button
                      key={fit.id}
                      type="button"
                      onClick={() => {
                        setFitType(fit.id);
                      }}
                      className={`min-h-[38px] rounded-[var(--radius-sharp)] border text-xs font-medium ${
                        fitType === fit.id
                          ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                          : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
                      }`}
                    >
                      {fit.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="font-mono-spec mb-1 block text-[var(--text-muted)]">STYLE TAGS</span>
                <div className="flex flex-wrap gap-1.5">
                  {STYLE_CATALOG.map((style) => {
                    const active = styleTags.includes(style.id);
                    return (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => {
                          toggleStyle(style.id);
                        }}
                        className={`min-h-[34px] rounded-[var(--radius-sharp)] border px-2.5 text-[11px] font-medium ${
                          active
                            ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                            : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
                        }`}
                      >
                        {style.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-mono-spec mb-1 block text-[var(--text-muted)]">
                    HARGA (IDR, OPSIONAL)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={priceIdrText}
                    onChange={(event) => {
                      setPriceIdrText(event.target.value);
                    }}
                    placeholder="189000"
                    className="min-h-[40px] w-full rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] px-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="font-mono-spec mb-1 block text-[var(--text-muted)]">
                    LINK PRODUK (OPSIONAL)
                  </label>
                  <input
                    type="url"
                    value={marketplaceUrl}
                    onChange={(event) => {
                      setMarketplaceUrl(event.target.value);
                    }}
                    placeholder="https://shopee.co.id/..."
                    className="min-h-[40px] w-full rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] px-2.5 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="font-mono-spec mb-1 block text-[var(--text-muted)]">
                  PASTE SIZE CHART MARKETPLACE (OPSIONAL)
                </label>
                <textarea
                  rows={2}
                  value={sizeChartText}
                  onChange={(event) => {
                    setSizeChartText(event.target.value);
                  }}
                  placeholder="Contoh: M: LD 52 PB 70 / L: LD 108 PB 72"
                  className="w-full rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] p-2 text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setProcessed(null);
                  }}
                  className="min-h-[44px] rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white px-4 text-xs font-medium text-[var(--text-secondary)]"
                >
                  Potong Ulang
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleSave}
                  className="min-h-[44px] rounded-[var(--radius-sharp)] border border-[var(--border-strong)] bg-[var(--text-primary)] px-5 text-xs font-medium text-white disabled:opacity-45"
                >
                  {isSaving ? 'Menyimpan...' : 'Simpan ke Closet'}
                </button>
              </div>
            </div>
          </div>
        )}

        {errorMsg && (
          <p className="text-xs text-[var(--accent-wishlist)]">{errorMsg}</p>
        )}
      </div>
    </ModalSheet>
  );
}
