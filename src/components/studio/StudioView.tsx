import { useLiveQuery } from 'dexie-react-hooks';
import {
  Columns2,
  Redo2,
  RotateCcw,
  Save,
  Scissors,
  Sparkles,
  Undo2,
} from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { LAYER_SLOT_DEFAULT_Z, LAYER_SLOT_LABELS } from '../../data/styleCatalog';
import type {
  HairConfig,
  LayerSlot,
  OutfitLayerPlacement,
  UserProfile,
  WardrobeItem,
} from '../../db/schema';
import { db } from '../../db/schema';
import { renderOutfitThumbnailBlob } from '../../engine/lookbookExporter';
import {
  canRedo,
  canUndo,
  captureCompareSlotA,
  clearCompareSlotA,
  createStudioHistory,
  getCurrentSnapshot,
  pushStudioState,
  redoStudioState,
  undoStudioState,
} from '../../engine/studioHistory';
import { useBlobUrl } from '../../hooks/useBlobUrl';
import { ModalSheet } from '../layout/ModalSheet';
import { OpticalRangeSlider } from '../optical/OpticalRangeSlider';
import { LayerStackPanel } from './LayerStackPanel';
import { OutfitCanvas } from './OutfitCanvas';

const HairPickerPanel = lazy(() =>
  import('../avatar/HairPickerPanel').then((m) => ({ default: m.HairPickerPanel })),
);
const SaveOutfitModal = lazy(() =>
  import('./SaveOutfitModal').then((m) => ({ default: m.SaveOutfitModal })),
);

export interface StudioViewProps {
  profile: UserProfile;
  initialItem?: WardrobeItem | null;
  initialLayers?: ReadonlyArray<OutfitLayerPlacement> | null;
  onRequestSaveModal?: (payload: {
    layers: Array<OutfitLayerPlacement>;
    hairConfig: HairConfig;
  }) => void;
  onStartTryOn?: (payload: {
    label: string;
    personBlob: Blob;
    garmentBlob: Blob;
    garmentDescription: string;
  }) => void;
}

const PICKER_SLOTS: ReadonlyArray<'all' | LayerSlot> = [
  'all',
  'inner',
  'mid',
  'outer',
  'bottom',
  'footwear',
  'accessory',
];

function PickerThumb({
  item,
  equipped,
  onClick,
}: {
  item: WardrobeItem;
  equipped: boolean;
  onClick: () => void;
}) {
  const url = useBlobUrl(item.imageBlob);
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col overflow-hidden rounded-[var(--radius-sharp)] border text-left transition-colors ${
        equipped
          ? 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
          : 'border-[var(--border-hairline)] bg-white hover:border-[var(--border-strong)]'
      }`}
    >
      <div className="surface-grain flex aspect-square w-full items-center justify-center p-2">
        {url && (
          <img
            src={url}
            alt={item.name}
            className="garment-layer-shadow max-h-full max-w-full object-contain"
          />
        )}
      </div>
      <div className="border-t border-[var(--border-hairline)] px-2 py-1.5">
        <span className="line-clamp-1 text-[11px] font-medium text-[var(--text-primary)]">
          {item.name}
        </span>
        <span className="font-mono-spec text-[9px] text-[var(--text-muted)]">
          {LAYER_SLOT_LABELS[item.layerSlot]}
        </span>
      </div>
    </button>
  );
}

function createPlacement(item: WardrobeItem): OutfitLayerPlacement {
  return {
    itemId: item.id,
    slot: item.layerSlot,
    x: 0,
    y: 0,
    scale: 1,
    rotation: 0,
    flipX: false,
    zIndex: LAYER_SLOT_DEFAULT_Z[item.layerSlot],
  };
}

export function StudioView({
  profile,
  initialItem = null,
  initialLayers = null,
  onRequestSaveModal,
  onStartTryOn,
}: StudioViewProps) {
  const items = useLiveQuery(
    () => db.items.orderBy('createdAt').reverse().toArray(),
    [],
    [],
  );

  const [history, setHistory] = useState(() =>
    createStudioHistory({
      layers:
        initialLayers && initialLayers.length > 0
          ? initialLayers.map((l) => ({ ...l }))
          : initialItem
            ? [createPlacement(initialItem)]
            : [],
      hairConfig: profile.hairConfig,
    }),
  );
  const [selectedItemId, setSelectedItemId] = useState<string | null>(
    initialLayers?.[0]?.itemId ?? initialItem?.id ?? null,
  );
  const [pickerSlot, setPickerSlot] = useState<'all' | LayerSlot>('all');
  const [hairModalOpen, setHairModalOpen] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [liveScaleDraft, setLiveScaleDraft] = useState<number | null>(null);
  const [liveRotateDraft, setLiveRotateDraft] = useState<number | null>(null);

  const current = getCurrentSnapshot(history);

  const itemsById = useMemo(() => {
    const map = new Map<string, WardrobeItem>();
    for (const item of items) {
      map.set(item.id, item);
    }
    return map;
  }, [items]);

  const filteredItems = useMemo(
    () =>
      pickerSlot === 'all'
        ? items
        : items.filter((item) => item.layerSlot === pickerSlot),
    [items, pickerSlot],
  );

  const selectedLayer = useMemo(
    () => current.layers.find((l) => l.itemId === selectedItemId) ?? current.layers[0] ?? null,
    [current.layers, selectedItemId],
  );

  const commitLayers = useCallback(
    (nextLayers: Array<OutfitLayerPlacement>) => {
      setHistory((prev) =>
        pushStudioState(prev, {
          layers: nextLayers,
          hairConfig: getCurrentSnapshot(prev).hairConfig,
        }),
      );
    },
    [],
  );

  const handleEquipItem = (item: WardrobeItem) => {
    const exists = current.layers.some((l) => l.itemId === item.id);
    if (exists) {
      const next = current.layers.filter((l) => l.itemId !== item.id);
      commitLayers(next);
      if (selectedItemId === item.id) {
        setSelectedItemId(next[0]?.itemId ?? null);
      }
      return;
    }

    const exclusiveSlots: ReadonlySet<LayerSlot> = new Set([
      'inner',
      'mid',
      'outer',
      'bottom',
      'footwear',
    ]);
    const filtered = exclusiveSlots.has(item.layerSlot)
      ? current.layers.filter((l) => l.slot !== item.layerSlot)
      : [...current.layers];
    const next = [...filtered, createPlacement(item)];
    commitLayers(next);
    setSelectedItemId(item.id);
  };

  const handleMoveZ = useCallback(
    (itemId: string, delta: 1 | -1) => {
      const next = current.layers.map((layer) => {
        if (layer.itemId !== itemId) {
          return layer;
        }
        return {
          ...layer,
          zIndex: Math.max(2, Math.min(7, layer.zIndex + delta)),
        };
      });
      commitLayers(next);
    },
    [current.layers, commitLayers],
  );

  const handleToggleTuckIn = () => {
    const inner = current.layers.find((l) => l.slot === 'inner');
    const bottom = current.layers.find((l) => l.slot === 'bottom');
    if (!inner || !bottom) {
      return;
    }
    const currentlyTucked = bottom.zIndex > inner.zIndex;
    const next = current.layers.map((layer) => {
      if (layer.slot === 'inner') {
        return { ...layer, zIndex: currentlyTucked ? 4 : 3 };
      }
      if (layer.slot === 'bottom') {
        return { ...layer, zIndex: currentlyTucked ? 3 : 4 };
      }
      return layer;
    });
    commitLayers(next);
  };

  const handleToggleFlip = (itemId: string) => {
    const next = current.layers.map((layer) =>
      layer.itemId === itemId ? { ...layer, flipX: !layer.flipX } : layer,
    );
    commitLayers(next);
  };

  const handleRemoveLayer = useCallback(
    (itemId: string) => {
      const next = current.layers.filter((l) => l.itemId !== itemId);
      commitLayers(next);
      if (selectedItemId === itemId) {
        setSelectedItemId(next[0]?.itemId ?? null);
      }
    },
    [current.layers, commitLayers, selectedItemId],
  );

  const handleCommitMove = (itemId: string, x: number, y: number) => {
    const next = current.layers.map((layer) =>
      layer.itemId === itemId ? { ...layer, x, y } : layer,
    );
    commitLayers(next);
  };

  const handleCommitScale = (scale: number) => {
    setLiveScaleDraft(null);
    if (!selectedLayer) {
      return;
    }
    const next = current.layers.map((layer) =>
      layer.itemId === selectedLayer.itemId ? { ...layer, scale } : layer,
    );
    commitLayers(next);
  };

  const handleCommitRotate = (rotation: number) => {
    setLiveRotateDraft(null);
    if (!selectedLayer) {
      return;
    }
    const next = current.layers.map((layer) =>
      layer.itemId === selectedLayer.itemId ? { ...layer, rotation } : layer,
    );
    commitLayers(next);
  };

  const handleHairChange = (nextHair: HairConfig) => {
    setHistory((prev) =>
      pushStudioState(prev, {
        layers: getCurrentSnapshot(prev).layers,
        hairConfig: nextHair,
      }),
    );
    void db.profile.update('me', { hairConfig: nextHair, updatedAt: Date.now() });
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target &&
        typeof target === 'object' &&
        'tagName' in target &&
        (String(target.tagName) === 'INPUT' || String(target.tagName) === 'TEXTAREA')
      ) {
        return;
      }

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) {
          setHistory((prev) => redoStudioState(prev));
        } else {
          setHistory((prev) => undoStudioState(prev));
        }
        return;
      }

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        setSaveModalOpen(true);
        onRequestSaveModal?.({
          layers: current.layers,
          hairConfig: current.hairConfig,
        });
        return;
      }

      if (!selectedLayer) {
        return;
      }

      if (event.key === ']') {
        event.preventDefault();
        handleMoveZ(selectedLayer.itemId, 1);
      } else if (event.key === '[') {
        event.preventDefault();
        handleMoveZ(selectedLayer.itemId, -1);
      } else if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault();
        handleRemoveLayer(selectedLayer.itemId);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [
    current.layers,
    current.hairConfig,
    selectedLayer,
    handleMoveZ,
    handleRemoveLayer,
    onRequestSaveModal,
  ]);

  const renderedLayers = useMemo(() => {
    if (!selectedLayer || (liveScaleDraft === null && liveRotateDraft === null)) {
      return current.layers;
    }
    return current.layers.map((layer) => {
      if (layer.itemId !== selectedLayer.itemId) {
        return layer;
      }
      return {
        ...layer,
        scale: liveScaleDraft ?? layer.scale,
        rotation: liveRotateDraft ?? layer.rotation,
      };
    });
  }, [current.layers, selectedLayer, liveScaleDraft, liveRotateDraft]);

  const equippedIds = useMemo(
    () => new Set(current.layers.map((l) => l.itemId)),
    [current.layers],
  );

  const activeScaleValue = liveScaleDraft ?? selectedLayer?.scale ?? 1;
  const activeRotateValue = liveRotateDraft ?? selectedLayer?.rotation ?? 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border border-[var(--border-hairline)] bg-white px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={!canUndo(history)}
            onClick={() => {
              setHistory((prev) => undoStudioState(prev));
            }}
            aria-label="Undo"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white px-2.5 text-xs text-[var(--text-primary)] disabled:opacity-35"
          >
            <Undo2 className="h-4 w-4" strokeWidth={1.5} />
            <span className="hidden sm:inline">Undo</span>
          </button>
          <button
            type="button"
            disabled={!canRedo(history)}
            onClick={() => {
              setHistory((prev) => redoStudioState(prev));
            }}
            aria-label="Redo"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white px-2.5 text-xs text-[var(--text-primary)] disabled:opacity-35"
          >
            <Redo2 className="h-4 w-4" strokeWidth={1.5} />
            <span className="hidden sm:inline">Redo</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setHistory((prev) =>
                prev.snapshotA ? clearCompareSlotA(prev) : captureCompareSlotA(prev),
              );
            }}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-sharp)] border px-3 font-mono-spec text-[10px] ${
              history.snapshotA
                ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>{history.snapshotA ? 'TUTUP A/B' : 'COMPARE A/B'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setHairModalOpen(true);
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white px-3 text-xs font-medium text-[var(--text-primary)]"
          >
            <Scissors className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Rambut</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {onStartTryOn && (
            <button
              type="button"
              disabled={current.layers.length === 0}
              onClick={() => {
                void (async () => {
                  const sorted = [...current.layers].sort((a, b) => b.zIndex - a.zIndex);
                  const primaryLayer =
                    sorted.find(
                      (l) => l.slot === 'outer' || l.slot === 'mid' || l.slot === 'inner',
                    ) ?? sorted[0];
                  const garmentItem = primaryLayer
                    ? itemsById.get(primaryLayer.itemId)
                    : undefined;
                  if (!garmentItem) {
                    return;
                  }
                  const personBlob = await renderOutfitThumbnailBlob(
                    profile,
                    current.layers,
                    current.hairConfig,
                    itemsById,
                  );
                  onStartTryOn({
                    label: garmentItem.name,
                    personBlob,
                    garmentBlob: garmentItem.imageBlob,
                    garmentDescription: garmentItem.name,
                  });
                })();
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40"
            >
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Render Realistic AI</span>
            </button>
          )}
          <button
            type="button"
            disabled={current.layers.length === 0}
            onClick={() => {
              setSaveModalOpen(true);
              onRequestSaveModal?.({
                layers: current.layers,
                hairConfig: current.hairConfig,
              });
            }}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-[var(--radius-sharp)] border border-[var(--border-strong)] bg-[var(--text-primary)] px-4 text-xs font-medium text-white disabled:opacity-40"
          >
            <Save className="h-4 w-4" strokeWidth={1.5} />
            <span>Simpan Look</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="order-2 space-y-2 border border-[var(--border-hairline)] bg-white p-3 lg:order-1 lg:col-span-3">
          <span className="font-mono-spec block text-[10px] text-[var(--text-muted)]">
            PILIH BAJU ({items.length})
          </span>
          <div className="no-scrollbar flex gap-1 overflow-x-auto pb-1">
            {PICKER_SLOTS.map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => {
                  setPickerSlot(slot);
                }}
                className={`min-h-[32px] shrink-0 rounded-[var(--radius-sharp)] border px-2 font-mono-spec text-[9px] ${
                  pickerSlot === slot
                    ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                    : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
                }`}
              >
                {slot === 'all' ? 'SEMUA' : LAYER_SLOT_LABELS[slot].toUpperCase()}
              </button>
            ))}
          </div>
          <div className="grid max-h-[460px] grid-cols-3 gap-2 overflow-y-auto lg:grid-cols-2">
            {filteredItems.map((item) => (
              <PickerThumb
                key={item.id}
                item={item}
                equipped={equippedIds.has(item.id)}
                onClick={() => {
                  handleEquipItem(item);
                }}
              />
            ))}
          </div>
        </section>

        <section className="order-1 lg:order-2 lg:col-span-5">
          <OutfitCanvas
            profile={profile}
            layers={renderedLayers}
            hairConfig={current.hairConfig}
            itemsById={itemsById}
            selectedItemId={selectedLayer?.itemId ?? null}
            snapshotA={history.snapshotA}
            onSelectLayer={setSelectedItemId}
            onCommitLayerMove={handleCommitMove}
          />
        </section>

        <section className="order-3 space-y-3 lg:col-span-4">
          <div className="space-y-3 border border-[var(--border-hairline)] bg-white p-3">
            <div className="flex items-center justify-between">
              <span className="font-mono-spec text-[10px] text-[var(--text-muted)]">
                TRANSFORM LAYER AKTIF
              </span>
              {selectedLayer && (
                <button
                  type="button"
                  onClick={() => {
                    const next = current.layers.map((l) =>
                      l.itemId === selectedLayer.itemId
                        ? { ...l, x: 0, y: 0, scale: 1, rotation: 0, flipX: false }
                        : l,
                    );
                    commitLayers(next);
                  }}
                  className="inline-flex items-center gap-1 font-mono-spec text-[10px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
                  <span>RESET</span>
                </button>
              )}
            </div>

            <OpticalRangeSlider
              label="SKALA BAJU"
              value={activeScaleValue}
              min={0.6}
              max={1.6}
              step={0.02}
              formatValue={(val) => `${val.toFixed(2)}x`}
              onChange={(val) => {
                setLiveScaleDraft(val);
              }}
              onCommit={handleCommitScale}
            />

            <div>
              <div className="mb-1 flex items-center justify-between">
                <span className="font-mono-spec text-[10px] text-[var(--text-secondary)]">
                  ROTASI
                </span>
                <span className="font-mono-spec text-[10px] text-[var(--text-primary)]">
                  {activeRotateValue}°
                </span>
              </div>
              <input
                type="range"
                aria-label="Rotasi baju"
                min={-15}
                max={15}
                step={1}
                disabled={!selectedLayer}
                value={activeRotateValue}
                onChange={(event) => {
                  setLiveRotateDraft(Number(event.target.value));
                }}
                onPointerUp={() => {
                  if (liveRotateDraft !== null) {
                    handleCommitRotate(liveRotateDraft);
                  }
                }}
                onKeyUp={() => {
                  if (liveRotateDraft !== null) {
                    handleCommitRotate(liveRotateDraft);
                  }
                }}
                className="h-1 w-full cursor-pointer appearance-none bg-[var(--border-hairline)] accent-[var(--text-primary)] disabled:opacity-40"
              />
            </div>
          </div>

          <LayerStackPanel
            layers={current.layers}
            itemsById={itemsById}
            selectedItemId={selectedLayer?.itemId ?? null}
            onSelect={setSelectedItemId}
            onMoveZ={handleMoveZ}
            onToggleFlip={handleToggleFlip}
            onRemove={handleRemoveLayer}
            onToggleTuckIn={handleToggleTuckIn}
          />
        </section>
      </div>

      <ModalSheet
        open={hairModalOpen}
        title="Gaya Rambut & Hijab"
        subtitle="2-LAYER SVG · DEPAN / BELAKANG BAHU"
        onClose={() => {
          setHairModalOpen(false);
        }}
      >
        <Suspense
          fallback={
            <div className="min-h-[240px] border border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
          }
        >
          <HairPickerPanel
            gender={profile.gender}
            hairConfig={current.hairConfig}
            onChange={handleHairChange}
            compact
          />
        </Suspense>
      </ModalSheet>

      {saveModalOpen && (
        <Suspense fallback={null}>
          <SaveOutfitModal
            open={saveModalOpen}
            profile={profile}
            layers={current.layers}
            hairConfig={current.hairConfig}
            itemsById={itemsById}
            onClose={() => {
              setSaveModalOpen(false);
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
