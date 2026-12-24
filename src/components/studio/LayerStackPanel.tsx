import { ArrowDown, ArrowUp, FlipHorizontal2, Shirt, Trash2 } from 'lucide-react';
import { LAYER_SLOT_LABELS } from '../../data/styleCatalog';
import type { OutfitLayerPlacement, WardrobeItem } from '../../db/schema';

export interface LayerStackPanelProps {
  layers: ReadonlyArray<OutfitLayerPlacement>;
  itemsById: ReadonlyMap<string, WardrobeItem>;
  selectedItemId: string | null;
  onSelect: (itemId: string) => void;
  onMoveZ: (itemId: string, delta: 1 | -1) => void;
  onToggleFlip: (itemId: string) => void;
  onRemove: (itemId: string) => void;
  onToggleTuckIn: () => void;
}

export function LayerStackPanel({
  layers,
  itemsById,
  selectedItemId,
  onSelect,
  onMoveZ,
  onToggleFlip,
  onRemove,
  onToggleTuckIn,
}: LayerStackPanelProps) {
  const sorted = [...layers].sort((a, b) => b.zIndex - a.zIndex);
  const innerLayer = layers.find((l) => l.slot === 'inner');
  const bottomLayer = layers.find((l) => l.slot === 'bottom');
  const isTuckedIn = Boolean(
    innerLayer && bottomLayer && bottomLayer.zIndex > innerLayer.zIndex,
  );

  return (
    <div className="space-y-2 border border-[var(--border-hairline)] bg-white p-3">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-2">
        <span className="font-mono-spec text-[10px] text-[var(--text-muted)]">
          LAYER STACK ({layers.length})
        </span>
        {innerLayer && bottomLayer && (
          <button
            type="button"
            onClick={onToggleTuckIn}
            className={`inline-flex min-h-[32px] items-center gap-1 rounded-[var(--radius-sharp)] border px-2 font-mono-spec text-[10px] transition-colors ${
              isTuckedIn
                ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
            }`}
          >
            <Shirt className="h-3 w-3" strokeWidth={1.5} />
            <span>{isTuckedIn ? 'TUCK-IN AKTIF' : 'TUCK-IN'}</span>
          </button>
        )}
      </div>

      {sorted.length === 0 ? (
        <p className="py-4 text-center text-xs text-[var(--text-muted)]">
          Pilih baju di panel kiri untuk mulai menyusun outfit.
        </p>
      ) : (
        <div className="space-y-1.5">
          {sorted.map((layer) => {
            const item = itemsById.get(layer.itemId);
            if (!item) {
              return null;
            }
            const active = layer.itemId === selectedItemId;
            return (
              <div
                key={`${layer.itemId}-${layer.slot}`}
                className={`flex items-center justify-between gap-2 rounded-[var(--radius-sharp)] border px-2.5 py-1.5 ${
                  active
                    ? 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
                    : 'border-[var(--border-hairline)] bg-white'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelect(layer.itemId);
                  }}
                  className="min-w-0 flex-1 text-left"
                >
                  <span className="block truncate text-xs font-medium text-[var(--text-primary)]">
                    {item.name}
                  </span>
                  <span className="font-mono-spec text-[9px] text-[var(--text-muted)]">
                    {LAYER_SLOT_LABELS[layer.slot]} · Z{layer.zIndex}
                  </span>
                </button>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Naikkan layer ${item.name}`}
                    onClick={() => {
                      onMoveZ(layer.itemId, 1);
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  >
                    <ArrowUp className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Turunkan layer ${item.name}`}
                    onClick={() => {
                      onMoveZ(layer.itemId, -1);
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  >
                    <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Balik horizontal ${item.name}`}
                    onClick={() => {
                      onToggleFlip(layer.itemId);
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  >
                    <FlipHorizontal2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus layer ${item.name}`}
                    onClick={() => {
                      onRemove(layer.itemId);
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white text-[var(--accent-wishlist)] hover:border-[var(--accent-wishlist)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
