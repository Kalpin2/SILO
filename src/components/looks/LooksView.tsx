import { useLiveQuery } from 'dexie-react-hooks';
import { Eye, Grid2x2, Heart, Layers } from 'lucide-react';
import { lazy, Suspense, useMemo, useState } from 'react';
import type { SavedOutfit, UserProfile, WardrobeItem } from '../../db/schema';
import { db } from '../../db/schema';
import { exportContactSheetPng, triggerBlobDownload } from '../../engine/lookbookExporter';
import { useBlobUrl } from '../../hooks/useBlobUrl';
import type { OpticalTabOption } from '../optical/OpticalGlassTabs';
import { OpticalGlassTabs } from '../optical/OpticalGlassTabs';
import type { RunwayLookItem } from '../runway/RunwayShowcase';

const RunwayShowcase = lazy(() =>
  import('../runway/RunwayShowcase').then((m) => ({ default: m.RunwayShowcase })),
);
const LookDetailModal = lazy(() =>
  import('./LookDetailModal').then((m) => ({ default: m.LookDetailModal })),
);

export interface LooksViewProps {
  profile: UserProfile;
  onEditInStudio: (look: SavedOutfit) => void;
  onGoStudio: () => void;
  onStartTryOn?: (payload: {
    label: string;
    personBlob: Blob;
    garmentBlob: Blob;
    garmentDescription: string;
    outfitId?: string;
  }) => void;
}

type ViewMode = 'runway' | 'grid';

const VIEW_OPTIONS: ReadonlyArray<OpticalTabOption<ViewMode>> = [
  { value: 'runway', label: 'RUNWAY' },
  { value: 'grid', label: 'GRID' },
];

function SavedLookGridCard({
  look,
  selectedForSheet,
  onToggleSelect,
  onOpenDetail,
}: {
  look: SavedOutfit;
  selectedForSheet: boolean;
  onToggleSelect: () => void;
  onOpenDetail: () => void;
}) {
  const url = useBlobUrl(look.compositePreviewBlob);
  return (
    <article className="flex flex-col overflow-hidden border border-[var(--border-hairline)] bg-white">
      <div className="relative">
        <button
          type="button"
          onClick={onOpenDetail}
          className="bg-cyclorama flex aspect-[420/640] w-full items-center justify-center p-2"
        >
          {url && <img src={url} alt={look.name} className="max-h-full max-w-full object-contain" />}
        </button>
        <label className="absolute top-2 left-2 flex h-7 w-7 cursor-pointer items-center justify-center border border-[var(--border-strong)] bg-white">
          <input
            type="checkbox"
            aria-label={`Pilih ${look.name} untuk Contact Sheet`}
            checked={selectedForSheet}
            onChange={onToggleSelect}
            className="h-4 w-4 accent-[var(--text-primary)]"
          />
        </label>
        {look.isFavorite && (
          <span className="absolute top-2 right-2 bg-[var(--accent-wishlist)] p-1 text-white">
            <Heart className="h-3 w-3" strokeWidth={1.5} />
          </span>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] p-3">
        <div className="min-w-0">
          <h3 className="truncate text-xs font-semibold text-[var(--text-primary)]">
            {look.name}
          </h3>
          <span className="font-mono-spec text-[9px] text-[var(--text-muted)]">
            {look.occasion.toUpperCase()} · {look.layers.length} PIECES
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenDetail}
          className="min-h-[34px] shrink-0 rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] px-2.5 font-mono-spec text-[10px] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
        >
          DETAIL
        </button>
      </div>
    </article>
  );
}

export function LooksView({
  profile,
  onEditInStudio,
  onGoStudio,
  onStartTryOn,
}: LooksViewProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('runway');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Array<string>>([]);
  const [detailLookId, setDetailLookId] = useState<string | null>(null);
  const [exportingSheet, setExportingSheet] = useState(false);

  const outfits = useLiveQuery(
    () => db.outfits.orderBy('createdAt').reverse().toArray(),
    [],
    [],
  );
  const items = useLiveQuery(() => db.items.toArray(), [], []);

  const itemsById = useMemo(() => {
    const map = new Map<string, WardrobeItem>();
    for (const item of items) {
      map.set(item.id, item);
    }
    return map;
  }, [items]);

  const filteredOutfits = useMemo(
    () => (favoritesOnly ? outfits.filter((o) => o.isFavorite) : outfits),
    [outfits, favoritesOnly],
  );

  const runwayLooks = useMemo<Array<RunwayLookItem>>(
    () =>
      filteredOutfits.map((outfit) => ({
        id: outfit.id,
        title: outfit.name,
        layers: outfit.layers,
        hairConfig: outfit.hairSnapshot,
        previewBlob: outfit.compositePreviewBlob,
      })),
    [filteredOutfits],
  );

  const detailLook = useMemo(
    () => outfits.find((o) => o.id === detailLookId) ?? null,
    [outfits, detailLookId],
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const handleExportSheet = async () => {
    const chosen =
      selectedIds.length > 0
        ? outfits.filter((o) => selectedIds.includes(o.id)).slice(0, 4)
        : filteredOutfits.slice(0, 4);
    if (chosen.length === 0) {
      return;
    }
    setExportingSheet(true);
    try {
      const png = await exportContactSheetPng(chosen);
      triggerBlobDownload(png, 'silo-contact-sheet-1440x1800.png');
    } finally {
      setExportingSheet(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-mono-spec text-[10px] text-[var(--text-muted)]">
            SAVED ARCHIVE · {outfits.length} LOOKS
          </span>
          <h1 className="font-display text-3xl text-[var(--text-primary)]">Saved Looks</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <OpticalGlassTabs
            options={VIEW_OPTIONS}
            value={viewMode}
            onChange={setViewMode}
            ariaLabel="Mode tampilan Saved Looks"
            size="sm"
          />
          <button
            type="button"
            onClick={() => {
              setFavoritesOnly((prev) => !prev);
            }}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-sharp)] border px-3 font-mono-spec text-[10px] ${
              favoritesOnly
                ? 'border-[var(--accent-wishlist)] bg-[var(--accent-wishlist)] text-white'
                : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
            }`}
          >
            <Heart className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>FAVORIT</span>
          </button>
          {filteredOutfits.length > 0 && (
            <button
              type="button"
              disabled={exportingSheet}
              onClick={() => {
                void handleExportSheet();
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-sharp)] border border-[var(--border-strong)] bg-[var(--text-primary)] px-3.5 text-xs font-medium text-white disabled:opacity-45"
            >
              <Grid2x2 className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>
                {exportingSheet
                  ? 'Exporting...'
                  : `Contact Sheet 2×2${selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}`}
              </span>
            </button>
          )}
        </div>
      </div>

      {filteredOutfits.length === 0 ? (
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-12 text-center">
          <p className="font-display text-2xl text-[var(--text-primary)]">
            Belum Ada Outfit Tersimpan
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Susun outfit di Studio atau simpan rekomendasi dari FOR YOU untuk membangun arsip lookbook Anda.
          </p>
          <button
            type="button"
            onClick={onGoStudio}
            className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-sharp)] border border-[var(--border-strong)] bg-[var(--text-primary)] px-4 text-xs font-medium text-white"
          >
            <Layers className="h-4 w-4" strokeWidth={1.5} />
            <span>Buka Studio</span>
          </button>
        </div>
      ) : viewMode === 'runway' ? (
        <Suspense
          fallback={
            <div className="min-h-[520px] border border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
          }
        >
          <RunwayShowcase
            looks={runwayLooks}
            profile={profile}
            itemsById={itemsById}
            renderActions={(activeLook) => {
              const outfit = outfits.find((o) => o.id === activeLook.id);
              if (!outfit) {
                return null;
              }
              return (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onEditInStudio(outfit);
                    }}
                    className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-[var(--radius-sharp)] border border-[var(--border-strong)] bg-[var(--text-primary)] px-2 text-xs font-medium text-white"
                  >
                    <Layers className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDetailLookId(outfit.id);
                    }}
                    className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white px-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                  >
                    <Eye className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>Detail &amp; PNG</span>
                  </button>
                </div>
              );
            }}
          />
        </Suspense>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {filteredOutfits.map((look) => (
            <SavedLookGridCard
              key={look.id}
              look={look}
              selectedForSheet={selectedIds.includes(look.id)}
              onToggleSelect={() => {
                toggleSelect(look.id);
              }}
              onOpenDetail={() => {
                setDetailLookId(look.id);
              }}
            />
          ))}
        </div>
      )}

      {detailLook && (
        <Suspense fallback={null}>
          <LookDetailModal
            look={detailLook}
            profile={profile}
            itemsById={itemsById}
            onClose={() => {
              setDetailLookId(null);
            }}
            onEditInStudio={onEditInStudio}
            {...(onStartTryOn ? { onStartTryOn } : {})}
          />
        </Suspense>
      )}
    </div>
  );
}
