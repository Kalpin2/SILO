import { useMemo, useRef } from 'react';
import type { HairConfig, OutfitLayerPlacement, UserProfile, WardrobeItem } from '../../db/schema';
import type { BodyGeometry } from '../../engine/bodyGeometry';
import {
  AVATAR_VIEWBOX_HEIGHT,
  AVATAR_VIEWBOX_WIDTH,
  computeBodyGeometry,
} from '../../engine/bodyGeometry';
import type { StudioSnapshot } from '../../engine/studioHistory';
import { useBlobUrl } from '../../hooks/useBlobUrl';
import { ParametricAvatar } from '../avatar/ParametricAvatar';

export interface OutfitCanvasProps {
  profile: UserProfile;
  layers: ReadonlyArray<OutfitLayerPlacement>;
  hairConfig: HairConfig;
  itemsById: ReadonlyMap<string, WardrobeItem>;
  selectedItemId: string | null;
  snapshotA: StudioSnapshot | null;
  isExporting?: boolean;
  onSelectLayer: (itemId: string) => void;
  onCommitLayerMove: (itemId: string, x: number, y: number) => void;
}

function buildLayerTransform(
  x: number,
  y: number,
  scale: number,
  rotation: number,
  flipX: boolean,
): string {
  const tx = (x / AVATAR_VIEWBOX_WIDTH) * 100;
  const ty = (y / AVATAR_VIEWBOX_HEIGHT) * 100;
  const sx = flipX ? -scale : scale;
  return `translate3d(${tx.toFixed(2)}%, ${ty.toFixed(2)}%, 0) scale(${sx.toFixed(3)}, ${scale.toFixed(3)}) rotate(${rotation.toFixed(1)}deg)`;
}

function GarmentLayerNode({
  layer,
  item,
  geometry,
  selected,
  interactive,
  stageRef,
  centerGuideRef,
  onSelect,
  onCommitMove,
}: {
  layer: OutfitLayerPlacement;
  item: WardrobeItem;
  geometry: BodyGeometry;
  selected: boolean;
  interactive: boolean;
  stageRef: React.RefObject<HTMLDivElement | null>;
  centerGuideRef: React.RefObject<HTMLDivElement | null>;
  onSelect: () => void;
  onCommitMove: (x: number, y: number) => void;
}) {
  const imageUrl = useBlobUrl(item.imageBlob);
  const elRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
    snappedCenter: boolean;
  }>({
    active: false,
    startClientX: 0,
    startClientY: 0,
    startX: 0,
    startY: 0,
    currentX: 0,
    currentY: 0,
    snappedCenter: false,
  });

  const box = geometry.snapBoxes[layer.slot];
  const leftPct = (box.x / AVATAR_VIEWBOX_WIDTH) * 100;
  const topPct = (box.y / AVATAR_VIEWBOX_HEIGHT) * 100;
  const widthPct = (box.width / AVATAR_VIEWBOX_WIDTH) * 100;
  const heightPct = (box.height / AVATAR_VIEWBOX_HEIGHT) * 100;

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) {
      return;
    }
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    onSelect();

    dragRef.current = {
      active: true,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: layer.x,
      startY: layer.y,
      currentX: layer.x,
      currentY: layer.y,
      snappedCenter: false,
    };

    if (elRef.current) {
      elRef.current.classList.remove('garment-layer-shadow');
      elRef.current.classList.add('garment-layer-dragging');
    }
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active || !stageRef.current || !elRef.current) {
      return;
    }
    const rect = stageRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }
    const dx = ((event.clientX - drag.startClientX) / rect.width) * AVATAR_VIEWBOX_WIDTH;
    const dy = ((event.clientY - drag.startClientY) / rect.height) * AVATAR_VIEWBOX_HEIGHT;

    let nextX = Math.max(-120, Math.min(120, drag.startX + dx));
    const nextY = Math.max(-160, Math.min(160, drag.startY + dy));

    const isNearCenter = Math.abs(nextX) <= 5;
    if (isNearCenter) {
      nextX = 0;
      if (!drag.snappedCenter) {
        drag.snappedCenter = true;
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(8);
        }
      }
    } else {
      drag.snappedCenter = false;
    }

    if (centerGuideRef.current) {
      centerGuideRef.current.style.opacity = isNearCenter ? '1' : '0';
    }

    drag.currentX = Math.round(nextX);
    drag.currentY = Math.round(nextY);
    elRef.current.style.transform = buildLayerTransform(
      drag.currentX,
      drag.currentY,
      layer.scale,
      layer.rotation,
      layer.flipX,
    );
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active) {
      return;
    }
    drag.active = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (elRef.current) {
      elRef.current.classList.remove('garment-layer-dragging');
      elRef.current.classList.add('garment-layer-shadow');
    }
    if (centerGuideRef.current) {
      centerGuideRef.current.style.opacity = '0';
    }
    if (drag.currentX !== layer.x || drag.currentY !== layer.y) {
      onCommitMove(drag.currentX, drag.currentY);
    }
  };

  return (
    <div
      ref={elRef}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? `Layer ${item.name}` : undefined}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onClick={(event) => {
        if (interactive) {
          event.stopPropagation();
          onSelect();
        }
      }}
      onKeyDown={(event) => {
        if (interactive && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          onSelect();
        }
      }}
      className={`garment-layer-shadow absolute flex items-center justify-center transition-[opacity] duration-200 ease-[var(--ease-editorial)] ${
        interactive ? 'cursor-grab touch-none active:cursor-grabbing' : 'pointer-events-none'
      } ${selected && interactive ? 'ring-1 ring-[var(--border-strong)] ring-offset-1' : ''}`}
      style={{
        left: `${leftPct.toFixed(2)}%`,
        top: `${topPct.toFixed(2)}%`,
        width: `${widthPct.toFixed(2)}%`,
        height: `${heightPct.toFixed(2)}%`,
        zIndex: layer.zIndex,
        transform: buildLayerTransform(
          layer.x,
          layer.y,
          layer.scale,
          layer.rotation,
          layer.flipX,
        ),
        willChange: 'transform',
      }}
    >
      {imageUrl && (
        <img
          src={imageUrl}
          alt={item.name}
          draggable={false}
          className={`pointer-events-none h-full w-full object-contain select-none ${
            layer.slot === 'footwear' ? 'object-bottom' : 'object-top'
          }`}
        />
      )}
    </div>
  );
}

export function OutfitCanvas({
  profile,
  layers,
  hairConfig,
  itemsById,
  selectedItemId,
  snapshotA,
  isExporting = false,
  onSelectLayer,
  onCommitLayerMove,
}: OutfitCanvasProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const centerGuideRef = useRef<HTMLDivElement | null>(null);
  const slotAClipRef = useRef<HTMLDivElement | null>(null);
  const dividerRef = useRef<HTMLDivElement | null>(null);
  const draggingSplitRef = useRef(false);

  const bodyInput = useMemo(
    () => ({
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

  const geometry = useMemo(() => computeBodyGeometry(bodyInput), [bodyInput]);
  const activeSelfie = profile.selfieFaceBlobs[profile.activeSelfieIndex] ?? null;

  const updateSplitFromClientX = (clientX: number) => {
    const stage = stageRef.current;
    const clipEl = slotAClipRef.current;
    const divEl = dividerRef.current;
    if (!stage || !clipEl || !divEl) {
      return;
    }
    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0) {
      return;
    }
    const pct = Math.max(8, Math.min(92, ((clientX - rect.left) / rect.width) * 100));
    clipEl.style.clipPath = `inset(0 ${(100 - pct).toFixed(2)}% 0 0)`;
    divEl.style.left = `${pct.toFixed(2)}%`;
  };

  return (
    <div
      ref={stageRef}
      className="relative mx-auto aspect-[400/760] w-full max-w-[380px] overflow-hidden border border-[var(--border-hairline)] bg-cyclorama select-none"
    >
      <div
        ref={centerGuideRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-1/2 z-20 w-px -translate-x-1/2 bg-[var(--accent-wishlist)] opacity-0 transition-opacity duration-100"
      />

      <ParametricAvatar
        profile={bodyInput}
        skinToneHex={profile.skinToneHex}
        hairConfig={hairConfig}
        selfieFaceBlob={activeSelfie}
        showBackdrop={false}
        isExporting={isExporting}
      >
        {layers.map((layer) => {
          const item = itemsById.get(layer.itemId);
          if (!item) {
            return null;
          }
          return (
            <GarmentLayerNode
              key={`${layer.itemId}-${layer.slot}`}
              layer={layer}
              item={item}
              geometry={geometry}
              selected={layer.itemId === selectedItemId}
              interactive={!isExporting}
              stageRef={stageRef}
              centerGuideRef={centerGuideRef}
              onSelect={() => {
                onSelectLayer(layer.itemId);
              }}
              onCommitMove={(x, y) => {
                onCommitLayerMove(layer.itemId, x, y);
              }}
            />
          );
        })}
      </ParametricAvatar>

      {snapshotA && (
        <>
          <div
            ref={slotAClipRef}
            className="pointer-events-none absolute inset-0 z-20 bg-cyclorama"
            style={{ clipPath: 'inset(0 50% 0 0)' }}
          >
            <ParametricAvatar
              profile={bodyInput}
              skinToneHex={profile.skinToneHex}
              hairConfig={snapshotA.hairConfig}
              selfieFaceBlob={activeSelfie}
              showBackdrop={false}
              isExporting={isExporting}
            >
              {snapshotA.layers.map((layer) => {
                const item = itemsById.get(layer.itemId);
                if (!item) {
                  return null;
                }
                return (
                  <GarmentLayerNode
                    key={`slotA-${layer.itemId}-${layer.slot}`}
                    layer={layer}
                    item={item}
                    geometry={geometry}
                    selected={false}
                    interactive={false}
                    stageRef={stageRef}
                    centerGuideRef={centerGuideRef}
                    onSelect={() => {}}
                    onCommitMove={() => {}}
                  />
                );
              })}
            </ParametricAvatar>
          </div>

          <span className="font-mono-spec pointer-events-none absolute top-2.5 left-2.5 z-30 bg-[var(--text-primary)] px-2 py-0.5 text-[10px] text-white">
            SLOT A
          </span>
          <span className="font-mono-spec pointer-events-none absolute top-2.5 right-2.5 z-30 border border-[var(--border-strong)] bg-white/95 px-2 py-0.5 text-[10px] text-[var(--text-primary)]">
            SLOT B
          </span>

          <div
            ref={dividerRef}
            role="slider"
            tabIndex={0}
            aria-label="Geser pembanding A dan B"
            aria-valuemin={8}
            aria-valuemax={92}
            aria-valuenow={50}
            onPointerDown={(event) => {
              event.stopPropagation();
              event.currentTarget.setPointerCapture(event.pointerId);
              draggingSplitRef.current = true;
              updateSplitFromClientX(event.clientX);
            }}
            onPointerMove={(event) => {
              if (!draggingSplitRef.current) {
                return;
              }
              updateSplitFromClientX(event.clientX);
            }}
            onPointerUp={(event) => {
              if (!draggingSplitRef.current) {
                return;
              }
              draggingSplitRef.current = false;
              if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                event.currentTarget.releasePointerCapture(event.pointerId);
              }
            }}
            onPointerCancel={() => {
              draggingSplitRef.current = false;
            }}
            className="absolute inset-y-0 z-30 w-8 -translate-x-1/2 cursor-ew-resize touch-none"
            style={{ left: '50%' }}
          >
            <div className="mx-auto h-full w-px bg-[var(--border-strong)]" />
            <div className="font-mono-spec absolute top-1/2 left-1/2 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center border border-[var(--border-strong)] bg-white text-[9px] font-medium text-[var(--text-primary)]">
              A|B
            </div>
          </div>
        </>
      )}
    </div>
  );
}
