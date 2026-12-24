import { ChevronLeft, ChevronRight, MapPin, SlidersHorizontal } from 'lucide-react';
import type { ReactNode } from 'react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  HairConfig,
  OutfitLayerPlacement,
  RunwayMode,
  UserProfile,
  WardrobeItem,
} from '../../db/schema';
import { db } from '../../db/schema';
import {
  AVATAR_VIEWBOX_HEIGHT,
  AVATAR_VIEWBOX_WIDTH,
  computeBodyGeometry,
} from '../../engine/bodyGeometry';
import { computeRunwayWindow } from '../../engine/runwayMath';
import { useBlobUrl } from '../../hooks/useBlobUrl';
import { ParametricAvatar } from '../avatar/ParametricAvatar';
import { ModalSheet } from '../layout/ModalSheet';
import { InThisLookPanel } from './InThisLookPanel';

const SizeAdvisorPanel = lazy(() =>
  import('../closet/SizeAdvisorPanel').then((m) => ({ default: m.SizeAdvisorPanel })),
);

export interface RunwayLookItem {
  id: string;
  title: string;
  matchPercent?: number;
  reasons?: ReadonlyArray<string>;
  layers: ReadonlyArray<OutfitLayerPlacement>;
  hairConfig: HairConfig;
  previewBlob?: Blob;
}

export interface RunwayShowcaseProps {
  looks: ReadonlyArray<RunwayLookItem>;
  profile: UserProfile;
  itemsById: ReadonlyMap<string, WardrobeItem>;
  renderActions?: (activeLook: RunwayLookItem) => ReactNode;
}

const MODE_LABELS: Record<RunwayMode, string> = {
  '3d_ring': '3D Ring',
  catwalk_cinema: 'Catwalk Cinema',
  classic_queue: 'Classic Queue',
};

const ALL_MODES: ReadonlyArray<RunwayMode> = [
  '3d_ring',
  'catwalk_cinema',
  'classic_queue',
];

const PIN_SLOT_OFFSETS: Record<OutfitLayerPlacement['slot'], { dx: number; dy: number }> = {
  outer: { dx: -36, dy: -28 },
  mid: { dx: 36, dy: -6 },
  inner: { dx: -28, dy: 22 },
  bottom: { dx: 28, dy: 4 },
  footwear: { dx: -26, dy: -8 },
  accessory: { dx: 34, dy: -36 },
};

function RunwayGarmentImage({
  layer,
  item,
  geometry,
}: {
  layer: OutfitLayerPlacement;
  item: WardrobeItem;
  geometry: ReturnType<typeof computeBodyGeometry>;
}) {
  const url = useBlobUrl(item.imageBlob);
  const box = geometry.snapBoxes[layer.slot];
  const leftPct = (box.x / AVATAR_VIEWBOX_WIDTH) * 100;
  const topPct = (box.y / AVATAR_VIEWBOX_HEIGHT) * 100;
  const widthPct = (box.width / AVATAR_VIEWBOX_WIDTH) * 100;
  const heightPct = (box.height / AVATAR_VIEWBOX_HEIGHT) * 100;
  const tx = (layer.x / AVATAR_VIEWBOX_WIDTH) * 100;
  const ty = (layer.y / AVATAR_VIEWBOX_HEIGHT) * 100;
  const sx = layer.flipX ? -layer.scale : layer.scale;

  return (
    <div
      className="garment-layer-shadow pointer-events-none absolute"
      style={{
        left: `${leftPct.toFixed(2)}%`,
        top: `${topPct.toFixed(2)}%`,
        width: `${widthPct.toFixed(2)}%`,
        height: `${heightPct.toFixed(2)}%`,
        zIndex: layer.zIndex,
        transform: `translate3d(${tx.toFixed(2)}%, ${ty.toFixed(2)}%, 0) scale(${sx.toFixed(3)}, ${layer.scale.toFixed(3)}) rotate(${layer.rotation.toFixed(1)}deg)`,
      }}
    >
      {url && (
        <img
          src={url}
          alt={item.name}
          draggable={false}
          className={`h-full w-full object-contain ${
            layer.slot === 'footwear' ? 'object-bottom' : 'object-top'
          }`}
        />
      )}
    </div>
  );
}

function RunwayLookStageCard({
  look,
  profile,
  itemsById,
  geometry,
  showPins,
  pinsVisible,
  highlightedItemId,
  onSelectPin,
}: {
  look: RunwayLookItem;
  profile: UserProfile;
  itemsById: ReadonlyMap<string, WardrobeItem>;
  geometry: ReturnType<typeof computeBodyGeometry>;
  showPins: boolean;
  pinsVisible: boolean;
  highlightedItemId: string | null;
  onSelectPin: (itemId: string) => void;
}) {
  const previewUrl = useBlobUrl(look.previewBlob);
  const activeSelfie = profile.selfieFaceBlobs[profile.activeSelfieIndex] ?? null;

  const sortedLayers = useMemo(
    () => [...look.layers].sort((a, b) => b.zIndex - a.zIndex),
    [look.layers],
  );

  return (
    <div className="relative aspect-[400/760] w-[190px] overflow-hidden sm:w-[230px] lg:w-[250px]">
      {previewUrl ? (
        <img
          src={previewUrl}
          alt={look.title}
          draggable={false}
          className="h-full w-full object-contain select-none"
        />
      ) : (
        <ParametricAvatar
          profile={{
            gender: profile.gender,
            heightCm: profile.heightCm,
            weightKg: profile.weightKg,
            bodyShape: profile.bodyShape,
            verticalProportion: profile.verticalProportion,
            bodyBuild: profile.bodyBuild,
            tweaks: profile.tweaks,
          }}
          skinToneHex={profile.skinToneHex}
          hairConfig={look.hairConfig}
          selfieFaceBlob={activeSelfie}
          showBackdrop={false}
        >
          {look.layers.map((layer) => {
            const item = itemsById.get(layer.itemId);
            if (!item) {
              return null;
            }
            return (
              <RunwayGarmentImage
                key={`${layer.itemId}-${layer.slot}`}
                layer={layer}
                item={item}
                geometry={geometry}
              />
            );
          })}
        </ParametricAvatar>
      )}

      {showPins && pinsVisible && (
        <div className="pointer-events-none absolute inset-0 z-30">
          {sortedLayers.map((layer, idx) => {
            const box = geometry.snapBoxes[layer.slot];
            const offset = PIN_SLOT_OFFSETS[layer.slot];
            const leftPct = ((box.anchorX + offset.dx) / AVATAR_VIEWBOX_WIDTH) * 100;
            const topPct = ((box.anchorY + offset.dy) / AVATAR_VIEWBOX_HEIGHT) * 100;
            const active = highlightedItemId === layer.itemId;
            return (
              <button
                key={`pin-${layer.itemId}`}
                type="button"
                aria-label={`Pin ${idx + 1}`}
                onClick={(event) => {
                  event.stopPropagation();
                  onSelectPin(layer.itemId);
                }}
                className={`pointer-events-auto absolute flex h-[22px] w-[22px] -translate-x-1/2 -translate-y-1/2 items-center justify-center font-mono-spec text-[10px] text-white transition-colors ${
                  active
                    ? 'scale-110 bg-[var(--accent-wishlist)]'
                    : 'bg-[var(--text-primary)] hover:bg-[var(--accent-wishlist)]'
                }`}
                style={{
                  left: `${Math.max(12, Math.min(88, leftPct)).toFixed(1)}%`,
                  top: `${Math.max(12, Math.min(90, topPct)).toFixed(1)}%`,
                }}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function RunwayShowcase({
  looks,
  profile,
  itemsById,
  renderActions,
}: RunwayShowcaseProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [pinsVisible, setPinsVisible] = useState(true);
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [highlightedItemId, setHighlightedItemId] = useState<string | null>(null);
  const [sizeAdvisorItem, setSizeAdvisorItem] = useState<WardrobeItem | null>(null);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false,
  );
  const pointerStartXRef = useRef<number | null>(null);

  useEffect(() => {
    const onResize = () => {
      setIsMobile(window.innerWidth < 1024);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const safeIndex = looks.length > 0 ? ((activeIndex % looks.length) + looks.length) % looks.length : 0;
  const activeLook = looks[safeIndex] ?? null;
  const activeMode: RunwayMode = isMobile
    ? profile.runwayModeMobile
    : profile.runwayModeDesktop;

  const stepIndex = useCallback(
    (delta: number) => {
      if (looks.length <= 1) {
        return;
      }
      setActiveIndex((prev) => (prev + delta + looks.length) % looks.length);
      setHighlightedItemId(null);
    },
    [looks.length],
  );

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
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        stepIndex(1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        stepIndex(-1);
      } else if (event.key === ' ') {
        event.preventDefault();
        setPinsVisible((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [stepIndex]);

  const geometry = useMemo(
    () =>
      computeBodyGeometry({
        gender: profile.gender,
        heightCm: profile.heightCm,
        weightKg: profile.weightKg,
        bodyShape: profile.bodyShape,
        verticalProportion: profile.verticalProportion,
        bodyBuild: profile.bodyBuild,
        tweaks: profile.tweaks,
      }),
    [profile],
  );

  const windowSlots = useMemo(
    () => computeRunwayWindow(looks.length, safeIndex, activeMode, isMobile),
    [looks.length, safeIndex, activeMode, isMobile],
  );

  const handleSelectMode = async (mode: RunwayMode) => {
    setModeMenuOpen(false);
    if (isMobile) {
      await db.profile.update('me', { runwayModeMobile: mode, updatedAt: Date.now() });
    } else {
      await db.profile.update('me', { runwayModeDesktop: mode, updatedAt: Date.now() });
    }
  };

  if (!activeLook) {
    return null;
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
      <div className="relative flex min-h-[540px] flex-col justify-between overflow-hidden border border-[var(--border-hairline)] bg-cyclorama sm:min-h-[580px]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 left-0 h-px bg-[var(--border-hairline)]"
          style={{ top: '82%' }}
        />

        <div className="relative z-40 flex items-center justify-between gap-2 p-3">
          <span className="font-mono-spec bg-white/90 px-2 py-1 text-[10px] text-[var(--text-primary)]">
            LOOK {String(safeIndex + 1).padStart(2, '0')} / {String(looks.length).padStart(2, '0')} ·{' '}
            {MODE_LABELS[activeMode].toUpperCase()}
          </span>

          <div className="relative flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setPinsVisible((prev) => !prev);
              }}
              className={`inline-flex min-h-[36px] items-center gap-1 rounded-[var(--radius-sharp)] border px-2.5 font-mono-spec text-[10px] ${
                pinsVisible
                  ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                  : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
              }`}
            >
              <MapPin className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>PIN</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setModeMenuOpen((prev) => !prev);
              }}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white px-2.5 font-mono-spec text-[10px] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>MODE</span>
            </button>

            {modeMenuOpen && (
              <div
                className="absolute top-10 right-0 z-50 w-44 rounded-[var(--radius-sharp)] border border-[var(--border-strong)] bg-white p-1"
                style={{ boxShadow: 'var(--shadow-level-2)' }}
              >
                {ALL_MODES.map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      void handleSelectMode(mode);
                    }}
                    className={`flex min-h-[38px] w-full items-center justify-between px-2.5 text-left text-xs ${
                      activeMode === mode
                        ? 'bg-[var(--text-primary)] font-medium text-white'
                        : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
                    }`}
                  >
                    <span>{MODE_LABELS[mode]}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div
          onPointerDown={(event) => {
            pointerStartXRef.current = event.clientX;
          }}
          onPointerUp={(event) => {
            if (pointerStartXRef.current === null) {
              return;
            }
            const dx = event.clientX - pointerStartXRef.current;
            pointerStartXRef.current = null;
            if (Math.abs(dx) >= 36) {
              stepIndex(dx < 0 ? 1 : -1);
            }
          }}
          className="relative flex flex-1 touch-pan-y items-center justify-center overflow-hidden select-none"
          style={{ perspective: '1100px' }}
        >
          {windowSlots.map((slot) => {
            const look = looks[slot.index];
            if (!look) {
              return null;
            }
            return (
              <div
                key={look.id}
                data-runway-look="true"
                onClick={() => {
                  if (slot.offset !== 0) {
                    setActiveIndex(slot.index);
                    setHighlightedItemId(null);
                  }
                }}
                className={`absolute transition-[transform,opacity] duration-300 ease-[var(--ease-editorial)] ${
                  slot.offset !== 0 ? 'cursor-pointer' : ''
                }`}
                style={{
                  transform: slot.cssTransform,
                  opacity: slot.opacity,
                  zIndex: slot.zIndex,
                  willChange: 'transform, opacity',
                }}
              >
                <RunwayLookStageCard
                  look={look}
                  profile={profile}
                  itemsById={itemsById}
                  geometry={geometry}
                  showPins={slot.showPins}
                  pinsVisible={pinsVisible}
                  highlightedItemId={highlightedItemId}
                  onSelectPin={(itemId) => {
                    setHighlightedItemId((prev) => (prev === itemId ? null : itemId));
                  }}
                />
              </div>
            );
          })}
        </div>

        <div className="relative z-40 flex items-center justify-between p-3">
          <button
            type="button"
            disabled={looks.length <= 1}
            onClick={() => {
              stepIndex(-1);
            }}
            aria-label="Look sebelumnya"
            className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-35"
          >
            <ChevronLeft className="h-5 w-5" strokeWidth={1.5} />
          </button>

          <span className="font-mono-spec text-[10px] text-[var(--text-muted)]">
            SWIPE · ← / → · SPACE PIN
          </span>

          <button
            type="button"
            disabled={looks.length <= 1}
            onClick={() => {
              stepIndex(1);
            }}
            aria-label="Look berikutnya"
            className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-35"
          >
            <ChevronRight className="h-5 w-5" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      <InThisLookPanel
        title={activeLook.title}
        {...(activeLook.matchPercent !== undefined
          ? { matchPercent: activeLook.matchPercent }
          : {})}
        {...(activeLook.reasons ? { reasons: activeLook.reasons } : {})}
        layers={activeLook.layers}
        itemsById={itemsById}
        highlightedItemId={highlightedItemId}
        onHighlightItem={setHighlightedItemId}
        onCheckSize={(item) => {
          setSizeAdvisorItem(item);
        }}
        actions={renderActions?.(activeLook)}
      />

      {sizeAdvisorItem && (
        <ModalSheet
          open={Boolean(sizeAdvisorItem)}
          title={sizeAdvisorItem.name}
          subtitle="SIZE ADVISOR · RUNWAY INSPECTOR"
          onClose={() => {
            setSizeAdvisorItem(null);
          }}
          maxWidthClass="max-w-2xl"
        >
          <Suspense
            fallback={
              <div className="min-h-[240px] border border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
            }
          >
            <SizeAdvisorPanel item={sizeAdvisorItem} profile={profile} />
          </Suspense>
        </ModalSheet>
      )}
    </div>
  );
}
