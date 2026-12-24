import { ExternalLink, Layers, Trash2 } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { LAYER_SLOT_LABELS } from '../../data/styleCatalog';
import type { UserProfile, WardrobeItem } from '../../db/schema';
import { db } from '../../db/schema';
import { useBlobUrl } from '../../hooks/useBlobUrl';
import { ModalSheet } from '../layout/ModalSheet';

const SizeAdvisorPanel = lazy(() =>
  import('./SizeAdvisorPanel').then((m) => ({ default: m.SizeAdvisorPanel })),
);

export interface GarmentDetailSheetProps {
  item: WardrobeItem | null;
  profile: UserProfile;
  initialTab?: 'detail' | 'size';
  onClose: () => void;
  onTryInStudio: (item: WardrobeItem) => void;
}

export function GarmentDetailSheet({
  item,
  profile,
  initialTab = 'detail',
  onClose,
  onTryInStudio,
}: GarmentDetailSheetProps) {
  const [activeTab, setActiveTab] = useState<'detail' | 'size'>(initialTab);
  const imageUrl = useBlobUrl(item?.imageBlob);

  if (!item) {
    return null;
  }

  const isWishlist = item.source === 'marketplace';
  const supportsSizeAdvisor =
    item.layerSlot === 'inner' ||
    item.layerSlot === 'mid' ||
    item.layerSlot === 'outer' ||
    item.layerSlot === 'bottom';

  const handleDelete = async () => {
    await db.items.delete(item.id);
    onClose();
  };

  return (
    <ModalSheet
      open={Boolean(item)}
      title={item.name}
      subtitle={`${isWishlist ? 'WISHLIST' : 'OWNED'} · ${LAYER_SLOT_LABELS[item.layerSlot].toUpperCase()} · ${item.fitType.toUpperCase()}`}
      onClose={onClose}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-1.5 border-b border-[var(--border-hairline)] pb-3">
          <button
            type="button"
            onClick={() => {
              setActiveTab('detail');
            }}
            className={`min-h-[44px] rounded-[var(--radius-sharp)] border font-mono-spec text-xs ${
              activeTab === 'detail'
                ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
            }`}
          >
            DETAIL ITEM
          </button>
          <button
            type="button"
            disabled={!supportsSizeAdvisor}
            onClick={() => {
              setActiveTab('size');
            }}
            className={`min-h-[44px] rounded-[var(--radius-sharp)] border font-mono-spec text-xs disabled:opacity-40 ${
              activeTab === 'size'
                ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
            }`}
          >
            SIZE ADVISOR
          </button>
        </div>

        {activeTab === 'detail' && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
            <div className="surface-grain flex aspect-[4/5] items-center justify-center border border-[var(--border-hairline)] p-4 sm:col-span-5">
              {imageUrl && (
                <img
                  src={imageUrl}
                  alt={item.name}
                  className="garment-layer-shadow max-h-full max-w-full object-contain"
                />
              )}
            </div>

            <div className="flex flex-col justify-between space-y-4 sm:col-span-7">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`font-mono-spec px-2 py-0.5 text-[10px] text-white ${
                      isWishlist ? 'bg-[var(--accent-wishlist)]' : 'bg-[var(--accent-owned)]'
                    }`}
                  >
                    {isWishlist ? 'WISHLIST' : 'OWNED'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 border border-[var(--border-hairline)] px-2 py-0.5 font-mono-spec text-[10px]">
                    <span
                      className="inline-block h-2.5 w-2.5 border border-black/15"
                      style={{ backgroundColor: item.dominantHex }}
                    />
                    {item.colorBucket.toUpperCase()}
                  </span>
                  <span className="border border-[var(--border-hairline)] px-2 py-0.5 font-mono-spec text-[10px]">
                    DIPAKAI {item.wearCount}X
                  </span>
                </div>

                {item.priceIdr !== undefined && item.priceIdr > 0 && (
                  <p className="font-mono-spec text-sm font-medium text-[var(--text-primary)]">
                    Rp {Math.round(item.priceIdr).toLocaleString('id-ID')}
                  </p>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {item.styleTags.map((tag) => (
                    <span
                      key={tag}
                      className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 font-mono-spec text-[10px] text-[var(--text-secondary)]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                {item.marketplaceUrl && (
                  <a
                    href={item.marketplaceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium text-[var(--text-primary)] underline underline-offset-4"
                  >
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>Buka Link Marketplace</span>
                  </a>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
                <button
                  type="button"
                  onClick={() => {
                    void handleDelete();
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] px-3 text-xs font-medium text-[var(--accent-wishlist)] hover:border-[var(--accent-wishlist)]"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                  <span>Hapus</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onTryInStudio(item);
                    onClose();
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-sharp)] border border-[var(--border-strong)] bg-[var(--text-primary)] px-4 text-xs font-medium text-white"
                >
                  <Layers className="h-4 w-4" strokeWidth={1.5} />
                  <span>Pakai di Studio</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'size' && supportsSizeAdvisor && (
          <Suspense
            fallback={
              <div className="min-h-[260px] border border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
            }
          >
            <SizeAdvisorPanel item={item} profile={profile} />
          </Suspense>
        )}
      </div>
    </ModalSheet>
  );
}
