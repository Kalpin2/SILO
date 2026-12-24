import { ChevronDown, ChevronUp, ExternalLink, Ruler } from 'lucide-react';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { LAYER_SLOT_LABELS } from '../../data/styleCatalog';
import type { OutfitLayerPlacement, WardrobeItem } from '../../db/schema';
import { useBlobUrl } from '../../hooks/useBlobUrl';

export interface InThisLookPanelProps {
  title: string;
  matchPercent?: number;
  reasons?: ReadonlyArray<string>;
  layers: ReadonlyArray<OutfitLayerPlacement>;
  itemsById: ReadonlyMap<string, WardrobeItem>;
  highlightedItemId: string | null;
  onHighlightItem: (itemId: string | null) => void;
  onCheckSize: (item: WardrobeItem) => void;
  actions?: ReactNode;
}

function PieceRow({
  index,
  item,
  highlighted,
  onHighlight,
  onCheckSize,
}: {
  index: number;
  item: WardrobeItem;
  highlighted: boolean;
  onHighlight: (active: boolean) => void;
  onCheckSize: () => void;
}) {
  const url = useBlobUrl(item.imageBlob);
  const isWishlist = item.source === 'marketplace';
  const canCheckSize =
    item.layerSlot === 'inner' ||
    item.layerSlot === 'mid' ||
    item.layerSlot === 'outer' ||
    item.layerSlot === 'bottom';

  return (
    <div
      onMouseEnter={() => {
        onHighlight(true);
      }}
      onMouseLeave={() => {
        onHighlight(false);
      }}
      className={`flex items-center gap-2.5 rounded-[var(--radius-sharp)] border p-2 transition-colors ${
        highlighted
          ? 'border-[var(--accent-wishlist)] bg-[var(--bg-surface)]'
          : 'border-[var(--border-hairline)] bg-white'
      }`}
    >
      <button
        type="button"
        onClick={() => {
          onHighlight(!highlighted);
        }}
        className={`flex h-6 w-6 shrink-0 items-center justify-center font-mono-spec text-[10px] text-white ${
          highlighted ? 'bg-[var(--accent-wishlist)]' : 'bg-[var(--text-primary)]'
        }`}
      >
        {index + 1}
      </button>

      <div className="surface-grain flex h-11 w-10 shrink-0 items-center justify-center border border-[var(--border-hairline)] p-1">
        {url && <img src={url} alt={item.name} className="max-h-full max-w-full object-contain" />}
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <span
              className={`font-mono-spec shrink-0 px-1 py-0.5 text-[8px] text-white ${
                isWishlist ? 'bg-[var(--accent-wishlist)]' : 'bg-[var(--accent-owned)]'
              }`}
            >
              {isWishlist ? 'WISHLIST' : 'OWNED'}
            </span>
            <span className="font-mono-spec truncate text-[9px] text-[var(--text-muted)]">
              {LAYER_SLOT_LABELS[item.layerSlot]}
            </span>
          </div>
          {canCheckSize && (
            <button
              type="button"
              onClick={onCheckSize}
              className="inline-flex min-h-[26px] shrink-0 items-center gap-1 rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white px-2 font-mono-spec text-[9px] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
            >
              <Ruler className="h-2.5 w-2.5" strokeWidth={1.5} />
              <span>Cek Size</span>
            </button>
          )}
        </div>
        <p className="truncate text-xs font-medium text-[var(--text-primary)]">{item.name}</p>
        <div className="flex items-center justify-between gap-2">
          {item.priceIdr !== undefined && item.priceIdr > 0 && (
            <p className="font-mono-spec text-[9px] text-[var(--text-secondary)]">
              Rp {Math.round(item.priceIdr).toLocaleString('id-ID')}
            </p>
          )}
          {item.marketplaceUrl && (
            <a
              href={item.marketplaceUrl}
              target="_blank"
              rel="noreferrer"
              aria-label={`Buka link ${item.name}`}
              className="inline-flex items-center gap-1 font-mono-spec text-[9px] text-[var(--text-muted)] underline"
            >
              <ExternalLink className="h-2.5 w-2.5" strokeWidth={1.5} />
              <span>Link</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

export function InThisLookPanel({
  title,
  matchPercent,
  reasons,
  layers,
  itemsById,
  highlightedItemId,
  onHighlightItem,
  onCheckSize,
  actions,
}: InThisLookPanelProps) {
  const [mobileExpanded, setMobileExpanded] = useState(true);

  const orderedItems = [...layers]
    .sort((a, b) => b.zIndex - a.zIndex)
    .map((layer) => itemsById.get(layer.itemId))
    .filter((item): item is WardrobeItem => Boolean(item));

  return (
    <aside className="border border-[var(--border-hairline)] bg-white">
      <button
        type="button"
        onClick={() => {
          setMobileExpanded((prev) => !prev);
        }}
        className="flex min-h-[44px] w-full items-center justify-between border-b border-[var(--border-hairline)] px-3.5 py-2.5 text-left lg:pointer-events-none"
      >
        <div>
          <span className="font-mono-spec block text-[10px] text-[var(--text-muted)]">
            IN THIS LOOK — {orderedItems.length} PIECES
          </span>
          <h2 className="font-display text-2xl text-[var(--text-primary)]">{title}</h2>
        </div>
        <div className="flex items-center gap-2">
          {matchPercent !== undefined && (
            <span className="font-mono-spec bg-[var(--accent-owned)] px-2 py-0.5 text-[10px] text-white">
              {matchPercent}% MATCH
            </span>
          )}
          <span className="lg:hidden">
            {mobileExpanded ? (
              <ChevronUp className="h-4 w-4 text-[var(--text-muted)]" strokeWidth={1.5} />
            ) : (
              <ChevronDown className="h-4 w-4 text-[var(--text-muted)]" strokeWidth={1.5} />
            )}
          </span>
        </div>
      </button>

      <div className={`${mobileExpanded ? 'block' : 'hidden'} space-y-3 p-3.5 lg:block`}>
        {reasons && reasons.length > 0 && (
          <ul className="space-y-1 border-b border-[var(--border-hairline)] pb-3 text-xs text-[var(--text-secondary)]">
            {reasons.map((reason) => (
              <li key={reason} className="leading-snug">
                · {reason}
              </li>
            ))}
          </ul>
        )}

        <div className="space-y-2">
          {orderedItems.map((item, idx) => (
            <PieceRow
              key={item.id}
              index={idx}
              item={item}
              highlighted={highlightedItemId === item.id}
              onHighlight={(active) => {
                onHighlightItem(active ? item.id : null);
              }}
              onCheckSize={() => {
                onCheckSize(item);
              }}
            />
          ))}
        </div>

        {actions && (
          <div className="border-t border-[var(--border-hairline)] pt-3">{actions}</div>
        )}
      </div>
    </aside>
  );
}
