import type { ReactNode } from 'react';
import { useId, useMemo } from 'react';
import { getHairPresetById } from '../../data/hairCatalog';
import type { HairConfig } from '../../db/schema';
import type { BodyGeometry, BodyGeometryInput } from '../../engine/bodyGeometry';
import {
  AVATAR_VIEWBOX_HEIGHT,
  AVATAR_VIEWBOX_WIDTH,
  computeBodyGeometry,
} from '../../engine/bodyGeometry';
import { useBlobUrl } from '../../hooks/useBlobUrl';

export interface ParametricAvatarProps {
  profile: BodyGeometryInput;
  skinToneHex: string;
  hairConfig: HairConfig;
  selfieFaceBlob?: Blob | null;
  showBackdrop?: boolean;
  isExporting?: boolean;
  className?: string;
  children?: ReactNode;
}

function getHairTransform(geometry: BodyGeometry, hairConfig: HairConfig): string {
  const baseScaleX = geometry.headRx / 26;
  const baseScaleY = geometry.headRy / 34;
  const userScale = Math.max(0.85, Math.min(1.2, 1 + hairConfig.scaleOffset));
  const sx = (baseScaleX * userScale).toFixed(3);
  const sy = (baseScaleY * userScale).toFixed(3);
  return `translate(${geometry.headCenter.x} ${geometry.headCenter.y}) scale(${sx} ${sy})`;
}

export function ParametricAvatar({
  profile,
  skinToneHex,
  hairConfig,
  selfieFaceBlob,
  showBackdrop = true,
  isExporting = false,
  className = '',
  children,
}: ParametricAvatarProps) {
  const clipId = useId();
  const faceUrl = useBlobUrl(selfieFaceBlob);

  const geometry = useMemo(() => computeBodyGeometry(profile), [profile]);
  const hairPreset = useMemo(
    () => getHairPresetById(hairConfig.styleId),
    [hairConfig.styleId],
  );
  const hairTransform = useMemo(
    () => getHairTransform(geometry, hairConfig),
    [geometry, hairConfig],
  );

  const isOverlayHair = hairConfig.mode === 'custom_overlay';
  const frontHairZ =
    hairPreset.supportsShoulderFall && hairConfig.shoulderFall === 'back' ? 5 : 9;

  return (
    <div
      className={`relative aspect-[400/760] w-full overflow-hidden select-none ${
        showBackdrop ? 'bg-cyclorama' : ''
      } ${className}`}
    >
      <div
        className={`relative h-full w-full ${isExporting ? '' : 'avatar-idle-breathe'}`}
      >
        <svg
          viewBox={`0 0 ${AVATAR_VIEWBOX_WIDTH} ${AVATAR_VIEWBOX_HEIGHT}`}
          className="pointer-events-none absolute inset-0 h-full w-full"
          style={{ zIndex: 0 }}
          aria-hidden="true"
        >
          <ellipse
            cx={geometry.centerX}
            cy={geometry.footBottomY + 4}
            rx={Math.max(46, geometry.hipHalfW * 1.15)}
            ry={10}
            fill="rgba(13, 13, 13, 0.09)"
          />
          {isOverlayHair && (
            <g transform={hairTransform}>
              <path
                d={hairPreset.backPath}
                fill={hairConfig.colorHex}
                stroke="rgba(13, 13, 13, 0.14)"
                strokeWidth="0.9"
              />
            </g>
          )}
        </svg>

        <svg
          viewBox={`0 0 ${AVATAR_VIEWBOX_WIDTH} ${AVATAR_VIEWBOX_HEIGHT}`}
          className="pointer-events-none absolute inset-0 h-full w-full"
          style={{ zIndex: 1 }}
          role="img"
          aria-label="Avatar 2D parametrik SILO"
        >
          <g
            fill={skinToneHex}
            stroke="rgba(13, 13, 13, 0.2)"
            strokeWidth="2.4"
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            <path d={geometry.leftArmPath} />
            <path d={geometry.rightArmPath} />
            <path d={geometry.leftLegPath} />
            <path d={geometry.rightLegPath} />
            <path d={geometry.torsoPath} />
            <path d={geometry.neckPath} />
          </g>
          <g fill={skinToneHex} stroke="none">
            <path d={geometry.leftArmPath} />
            <path d={geometry.rightArmPath} />
            <path d={geometry.leftLegPath} />
            <path d={geometry.rightLegPath} />
            <path d={geometry.torsoPath} />
            <path d={geometry.neckPath} />
          </g>
          <ellipse
            cx={geometry.headCenter.x}
            cy={geometry.headCenter.y + geometry.headRy + 3}
            rx={geometry.neckHalfW * 0.92}
            ry={5.5}
            fill="rgba(13, 13, 13, 0.09)"
          />
          <path
            d={geometry.headPath}
            fill={skinToneHex}
            stroke="rgba(13, 13, 13, 0.16)"
            strokeWidth="1.15"
            strokeLinejoin="round"
          />
          <path
            d={`M ${geometry.centerX - geometry.shoulderHalfW * 0.4} ${geometry.shoulderY + 9} Q ${geometry.centerX} ${geometry.shoulderY + 15} ${geometry.centerX + geometry.shoulderHalfW * 0.4} ${geometry.shoulderY + 9}`}
            fill="none"
            stroke="rgba(13, 13, 13, 0.1)"
            strokeWidth="1.05"
            strokeLinecap="round"
          />
        </svg>

        {children}

        {faceUrl && (
          <svg
            viewBox={`0 0 ${AVATAR_VIEWBOX_WIDTH} ${AVATAR_VIEWBOX_HEIGHT}`}
            className="pointer-events-none absolute inset-0 h-full w-full"
            style={{ zIndex: 8 }}
            aria-hidden="true"
          >
            <defs>
              <clipPath id={clipId}>
                <ellipse
                  cx={geometry.headCenter.x}
                  cy={geometry.headCenter.y}
                  rx={geometry.headRx * (isOverlayHair ? 0.96 : 1.38)}
                  ry={geometry.headRy * (isOverlayHair ? 0.97 : 1.32)}
                />
              </clipPath>
            </defs>
            <image
              href={faceUrl}
              x={geometry.headCenter.x - geometry.headRx * (isOverlayHair ? 1.05 : 1.45)}
              y={geometry.headCenter.y - geometry.headRy * (isOverlayHair ? 1.05 : 1.42)}
              width={geometry.headRx * (isOverlayHair ? 2.1 : 2.9)}
              height={geometry.headRy * (isOverlayHair ? 2.1 : 2.84)}
              preserveAspectRatio="xMidYMid slice"
              clipPath={`url(#${clipId})`}
            />
          </svg>
        )}

        {isOverlayHair && (
          <svg
            viewBox={`0 0 ${AVATAR_VIEWBOX_WIDTH} ${AVATAR_VIEWBOX_HEIGHT}`}
            className="pointer-events-none absolute inset-0 h-full w-full"
            style={{ zIndex: frontHairZ }}
            aria-hidden="true"
          >
            <g transform={hairTransform}>
              <path
                d={hairPreset.frontPath}
                fill={hairConfig.colorHex}
                fillRule="evenodd"
                stroke="rgba(13, 13, 13, 0.14)"
                strokeWidth="0.9"
              />
              {hairPreset.highlightPath && (
                <path
                  d={hairPreset.highlightPath}
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.18)"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              )}
            </g>
          </svg>
        )}
      </div>
    </div>
  );
}
