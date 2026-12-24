import { Download, Heart, Layers, Sparkles, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { SavedOutfit, UserProfile, WardrobeItem } from '../../db/schema';
import { db } from '../../db/schema';
import { exportLookbookCardPng, triggerBlobDownload } from '../../engine/lookbookExporter';
import { useBlobUrl } from '../../hooks/useBlobUrl';
import { ModalSheet } from '../layout/ModalSheet';

export interface LookDetailModalProps {
  look: SavedOutfit | null;
  profile: UserProfile;
  itemsById: ReadonlyMap<string, WardrobeItem>;
  onClose: () => void;
  onEditInStudio: (look: SavedOutfit) => void;
  onStartTryOn?: (payload: {
    label: string;
    personBlob: Blob;
    garmentBlob: Blob;
    garmentDescription: string;
    outfitId?: string;
  }) => void;
}

export function LookDetailModal({
  look,
  profile,
  itemsById,
  onClose,
  onEditInStudio,
  onStartTryOn,
}: LookDetailModalProps) {
  const [previewMode, setPreviewMode] = useState<'2d' | 'ai'>('2d');
  const [exporting, setExporting] = useState(false);

  const twoDUrl = useBlobUrl(look?.compositePreviewBlob);
  const aiUrl = useBlobUrl(look?.tryOnResultBlob);

  if (!look) {
    return null;
  }

  const activeUrl = previewMode === 'ai' && aiUrl ? aiUrl : twoDUrl;

  const handleToggleFavorite = async () => {
    await db.outfits.update(look.id, { isFavorite: !look.isFavorite });
  };

  const handleDownloadCard = async () => {
    setExporting(true);
    try {
      const png = await exportLookbookCardPng(
        { name: look.name, occasion: look.occasion },
        profile,
        look.layers,
        look.hairSnapshot,
        itemsById,
      );
      const slug = look.name.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-') || 'silo-look';
      triggerBlobDownload(png, `${slug}-1080x1350.png`);
    } finally {
      setExporting(false);
    }
  };

  const handleDelete = async () => {
    await db.outfits.delete(look.id);
    onClose();
  };

  return (
    <ModalSheet
      open={Boolean(look)}
      title={look.name}
      subtitle={`${look.occasion.toUpperCase()} · ${look.layers.length} PIECES`}
      onClose={onClose}
      maxWidthClass="max-w-2xl"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
        <div className="space-y-2 sm:col-span-6">
          <div className="bg-cyclorama flex aspect-[420/640] items-center justify-center border border-[var(--border-hairline)] p-2">
            {activeUrl && (
              <img
                src={activeUrl}
                alt={look.name}
                className="max-h-full max-w-full object-contain"
              />
            )}
          </div>
          {aiUrl && (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setPreviewMode('2d');
                }}
                className={`min-h-[36px] rounded-[var(--radius-sharp)] border font-mono-spec text-[10px] ${
                  previewMode === '2d'
                    ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                    : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
                }`}
              >
                2D STUDIO
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewMode('ai');
                }}
                className={`min-h-[36px] rounded-[var(--radius-sharp)] border font-mono-spec text-[10px] ${
                  previewMode === 'ai'
                    ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                    : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
                }`}
              >
                AI TRY-ON
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between space-y-4 sm:col-span-6">
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {look.styleTags.map((tag) => (
                <span
                  key={tag}
                  className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono-spec text-[10px] text-[var(--text-secondary)]"
                >
                  {tag}
                </span>
              ))}
            </div>

            <div className="space-y-1.5">
              <span className="font-mono-spec block text-[10px] text-[var(--text-muted)]">
                PIECES ({look.layers.length})
              </span>
              {look.layers.map((layer) => {
                const item = itemsById.get(layer.itemId);
                return (
                  <div
                    key={`${layer.itemId}-${layer.slot}`}
                    className="flex items-center justify-between border border-[var(--border-hairline)] px-2.5 py-1.5 text-xs"
                  >
                    <span className="truncate font-medium text-[var(--text-primary)]">
                      {item?.name ?? 'Item terhapus'}
                    </span>
                    <span className="font-mono-spec text-[9px] text-[var(--text-muted)]">
                      {layer.slot.toUpperCase()}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 border-t border-[var(--border-hairline)] pt-3">
            <button
              type="button"
              onClick={() => {
                onEditInStudio(look);
                onClose();
              }}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[var(--radius-sharp)] border border-[var(--border-strong)] bg-[var(--text-primary)] text-xs font-medium text-white"
            >
              <Layers className="h-4 w-4" strokeWidth={1.5} />
              <span>Edit di Studio</span>
            </button>

            {onStartTryOn && (
              <button
                type="button"
                onClick={() => {
                  const sorted = [...look.layers].sort((a, b) => b.zIndex - a.zIndex);
                  const primaryLayer =
                    sorted.find((l) => l.slot === 'outer' || l.slot === 'mid' || l.slot === 'inner') ??
                    sorted[0];
                  const garmentItem = primaryLayer ? itemsById.get(primaryLayer.itemId) : undefined;
                  if (!garmentItem) {
                    return;
                  }
                  onStartTryOn({
                    label: look.name,
                    personBlob: look.compositePreviewBlob,
                    garmentBlob: garmentItem.imageBlob,
                    garmentDescription: garmentItem.name,
                    outfitId: look.id,
                  });
                  onClose();
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
              >
                <Sparkles className="h-4 w-4" strokeWidth={1.5} />
                <span>Render Realistic AI</span>
              </button>
            )}

            <button
              type="button"
              disabled={exporting}
              onClick={() => {
                void handleDownloadCard();
              }}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
            >
              <Download className="h-4 w-4" strokeWidth={1.5} />
              <span>{exporting ? 'Menyiapkan PNG...' : 'Download Card 1080×1350 PNG'}</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  void handleToggleFavorite();
                }}
                className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[var(--radius-sharp)] border text-xs font-medium ${
                  look.isFavorite
                    ? 'border-[var(--accent-wishlist)] bg-[var(--accent-wishlist)]/10 text-[var(--accent-wishlist)]'
                    : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
                }`}
              >
                <Heart className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>{look.isFavorite ? 'Favorit' : 'Favoritkan'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  void handleDelete();
                }}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white text-xs font-medium text-[var(--accent-wishlist)] hover:border-[var(--accent-wishlist)]"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Hapus</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalSheet>
  );
}
