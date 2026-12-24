import { Check, Download, Grid2x2, Heart } from 'lucide-react';
import { useState } from 'react';
import { OCCASION_CATALOG, STYLE_CATALOG } from '../../data/styleCatalog';
import type {
  HairConfig,
  OutfitLayerPlacement,
  SavedOutfit,
  UserProfile,
  WardrobeItem,
} from '../../db/schema';
import { db } from '../../db/schema';
import {
  exportContactSheetPng,
  exportLookbookCardPng,
  renderOutfitThumbnailBlob,
  triggerBlobDownload,
} from '../../engine/lookbookExporter';
import { ModalSheet } from '../layout/ModalSheet';

export interface SaveOutfitModalProps {
  open: boolean;
  profile: UserProfile;
  layers: ReadonlyArray<OutfitLayerPlacement>;
  hairConfig: HairConfig;
  itemsById: ReadonlyMap<string, WardrobeItem>;
  onClose: () => void;
  onSaved?: (outfit: SavedOutfit) => void;
}

const SAVE_OCCASIONS = OCCASION_CATALOG.filter(
  (occ) => occ.id !== 'all' && occ.id !== 'wishlist_mix',
);

export function SaveOutfitModal({
  open,
  profile,
  layers,
  hairConfig,
  itemsById,
  onClose,
  onSaved,
}: SaveOutfitModalProps) {
  const [name, setName] = useState('Studio Look 01');
  const [occasion, setOccasion] = useState('ngampus');
  const [styleTags, setStyleTags] = useState<Array<string>>(
    profile.favoriteStyles.length > 0 ? [profile.favoriteStyles[0] ?? 'minimalist'] : ['minimalist'],
  );
  const [isFavorite, setIsFavorite] = useState(false);
  const [isWorking, setIsWorking] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const toggleStyle = (id: string) => {
    setStyleTags((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((item) => item !== id)
          : prev
        : [...prev, id],
    );
  };

  const handleSaveLook = async () => {
    if (layers.length === 0) {
      return;
    }
    setIsWorking(true);
    setStatusMsg(null);
    try {
      const compositePreviewBlob = await renderOutfitThumbnailBlob(
        profile,
        layers,
        hairConfig,
        itemsById,
      );

      const outfit: SavedOutfit = {
        id: `look-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: name.trim() || 'Untitled Look',
        occasion,
        styleTags,
        layers: layers.map((layer) => ({ ...layer })),
        hairSnapshot: { ...hairConfig },
        compositePreviewBlob,
        isFavorite,
        createdAt: Date.now(),
      };

      await db.outfits.put(outfit);

      for (const layer of layers) {
        const item = itemsById.get(layer.itemId);
        if (item) {
          await db.items.update(item.id, { wearCount: item.wearCount + 1 });
        }
      }

      const buckets = layers
        .map((l) => itemsById.get(l.itemId)?.colorBucket)
        .filter((b): b is NonNullable<typeof b> => Boolean(b))
        .sort();
      const signature = layers
        .map((l) => l.itemId)
        .sort()
        .join('|');

      await db.logs.put({
        id: `log-${Date.now()}`,
        signature,
        styleTags,
        colorPairKey: buckets.slice(0, 2).join(':'),
        action: 'saved',
        timestamp: Date.now(),
      });

      setStatusMsg('Look tersimpan ke tab LOOKS.');
      onSaved?.(outfit);
    } catch (error) {
      setStatusMsg(error instanceof Error ? error.message : 'Gagal menyimpan look');
    } finally {
      setIsWorking(false);
    }
  };

  const handleExportCard = async () => {
    setIsWorking(true);
    setStatusMsg(null);
    try {
      const pngBlob = await exportLookbookCardPng(
        { name: name.trim() || 'SILO Look', occasion },
        profile,
        layers,
        hairConfig,
        itemsById,
      );
      const slug = (name.trim() || 'silo-look').toLowerCase().replaceAll(/[^a-z0-9]+/g, '-');
      triggerBlobDownload(pngBlob, `${slug}-1080x1350.png`);
      setStatusMsg('Lookbook Card 1080×1350 PNG siap diunduh.');
    } catch (error) {
      setStatusMsg(error instanceof Error ? error.message : 'Gagal ekspor PNG');
    } finally {
      setIsWorking(false);
    }
  };

  const handleExportContactSheet = async () => {
    setIsWorking(true);
    setStatusMsg(null);
    try {
      const savedLooks = await db.outfits.orderBy('createdAt').reverse().limit(4).toArray();
      let sheetLooks = savedLooks;
      if (sheetLooks.length === 0 && layers.length > 0) {
        const preview = await renderOutfitThumbnailBlob(
          profile,
          layers,
          hairConfig,
          itemsById,
        );
        sheetLooks = [
          {
            id: 'preview-sheet',
            name: name.trim() || 'SILO Look',
            occasion,
            styleTags,
            layers: layers.map((l) => ({ ...l })),
            hairSnapshot: { ...hairConfig },
            compositePreviewBlob: preview,
            isFavorite,
            createdAt: Date.now(),
          },
        ];
      }
      const pngBlob = await exportContactSheetPng(sheetLooks);
      triggerBlobDownload(pngBlob, `silo-contact-sheet-1440x1800.png`);
      setStatusMsg('Contact Sheet 2×2 (1440×1800 PNG) siap diunduh.');
    } catch (error) {
      setStatusMsg(error instanceof Error ? error.message : 'Gagal ekspor Contact Sheet');
    } finally {
      setIsWorking(false);
    }
  };

  return (
    <ModalSheet
      open={open}
      title="Simpan & Ekspor Look"
      subtitle={`${layers.length} PIECES · SILO ARCHIVE`}
      onClose={onClose}
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        <div>
          <label className="font-mono-spec mb-1 block text-[10px] text-[var(--text-muted)]">
            NAMA OUTFIT
          </label>
          <input
            type="text"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
            }}
            placeholder="Contoh: Monochrome Campus Layering"
            className="min-h-[44px] w-full rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
          />
        </div>

        <div>
          <span className="font-mono-spec mb-1.5 block text-[10px] text-[var(--text-muted)]">
            OCCASION
          </span>
          <div className="flex flex-wrap gap-1.5">
            {SAVE_OCCASIONS.map((occ) => (
              <button
                key={occ.id}
                type="button"
                onClick={() => {
                  setOccasion(occ.id);
                }}
                className={`min-h-[36px] rounded-[var(--radius-sharp)] border px-3 text-xs font-medium ${
                  occasion === occ.id
                    ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                    : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
                }`}
              >
                {occ.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="font-mono-spec mb-1.5 block text-[10px] text-[var(--text-muted)]">
            STYLE TAGS
          </span>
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

        <button
          type="button"
          onClick={() => {
            setIsFavorite((prev) => !prev);
          }}
          className={`inline-flex min-h-[40px] items-center gap-2 rounded-[var(--radius-sharp)] border px-3 text-xs font-medium ${
            isFavorite
              ? 'border-[var(--accent-wishlist)] bg-[var(--accent-wishlist)]/10 text-[var(--accent-wishlist)]'
              : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
          }`}
        >
          <Heart className="h-4 w-4" strokeWidth={1.5} />
          <span>{isFavorite ? 'Ditandai Favorit' : 'Tandai sebagai Favorit'}</span>
        </button>

        {statusMsg && (
          <p className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]">
            {statusMsg}
          </p>
        )}

        <div className="space-y-2 border-t border-[var(--border-hairline)] pt-3">
          <button
            type="button"
            disabled={isWorking || layers.length === 0}
            onClick={() => {
              void handleSaveLook();
            }}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[var(--radius-sharp)] border border-[var(--border-strong)] bg-[var(--text-primary)] px-4 text-xs font-medium text-white disabled:opacity-45"
          >
            <Check className="h-4 w-4" strokeWidth={1.5} />
            <span>{isWorking ? 'Memproses...' : 'Simpan ke Looks'}</span>
          </button>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              disabled={isWorking || layers.length === 0}
              onClick={() => {
                void handleExportCard();
              }}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-45"
            >
              <Download className="h-4 w-4" strokeWidth={1.5} />
              <span>Card 1080×1350 PNG</span>
            </button>
            <button
              type="button"
              disabled={isWorking || layers.length === 0}
              onClick={() => {
                void handleExportContactSheet();
              }}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-45"
            >
              <Grid2x2 className="h-4 w-4" strokeWidth={1.5} />
              <span>Contact Sheet 2×2</span>
            </button>
          </div>
        </div>
      </div>
    </ModalSheet>
  );
}
