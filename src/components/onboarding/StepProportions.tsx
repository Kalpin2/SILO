import { ChevronDown, ChevronUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  BODY_BUILDS,
  BODY_SHAPE_PRESETS,
  FIT_PREFERENCES,
  GENDER_BODY_SHAPES,
  inferBodyShapeFromZones,
  VERTICAL_PROPORTIONS,
} from '../../data/bodyPresets';
import type {
  BodyBuild,
  BodyShape,
  BodyZones,
  FitPreference,
  HairConfig,
  UserProfile,
  VerticalProportion,
  ZoneLevel,
} from '../../db/schema';
import type { BodyGeometryInput } from '../../engine/bodyGeometry';
import { AVATAR_VIEWBOX_HEIGHT, computeBodyGeometry } from '../../engine/bodyGeometry';
import { ParametricAvatar } from '../avatar/ParametricAvatar';
import { OpticalRangeSlider } from '../optical/OpticalRangeSlider';

export interface StepProportionsProps {
  profile: BodyGeometryInput;
  bodyZones: BodyZones;
  fitPreference: FitPreference;
  skinToneHex: string;
  hairConfig: HairConfig;
  onChange: (patch: {
    heightCm?: number;
    weightKg?: number;
    bodyZones?: BodyZones;
    bodyShape?: BodyShape;
    verticalProportion?: VerticalProportion;
    bodyBuild?: BodyBuild;
    fitPreference?: FitPreference;
    tweaks?: UserProfile['tweaks'];
  }) => void;
}

const ZONE_LEVELS: ReadonlyArray<ZoneLevel> = ['slimmer', 'average', 'fuller'];
const ZONE_KEYS: ReadonlyArray<keyof BodyZones> = ['chest', 'stomach', 'hips'];

const ZONE_LABELS: Record<keyof BodyZones, { title: string; labels: Record<ZoneLevel, string> }> = {
  chest: {
    title: 'Chest / Bust',
    labels: { slimmer: 'Slimmer', average: 'Average', fuller: 'Broader' },
  },
  stomach: {
    title: 'Stomach / Waist',
    labels: { slimmer: 'Flatter', average: 'Average', fuller: 'Rounder' },
  },
  hips: {
    title: 'Hips',
    labels: { slimmer: 'Narrower', average: 'Average', fuller: 'Fuller' },
  },
};

const TWEAK_CONTROLS: ReadonlyArray<{
  key: keyof UserProfile['tweaks'];
  label: string;
}> = [
  { key: 'shoulderWidth', label: 'Lebar Bahu' },
  { key: 'waistWidth', label: 'Lebar Pinggang' },
  { key: 'hipWidth', label: 'Lebar Pinggul' },
  { key: 'limbThickness', label: 'Ketebalan Lengan & Kaki' },
  { key: 'headScale', label: 'Proporsi Kepala' },
];

export function StepProportions({
  profile,
  bodyZones,
  fitPreference,
  skinToneHex,
  hairConfig,
  onChange,
}: StepProportionsProps) {
  const [showDetails, setShowDetails] = useState(false);

  const geometry = useMemo(() => computeBodyGeometry(profile), [profile]);
  const genderShapes = GENDER_BODY_SHAPES[profile.gender];
  const activeShapeMeta = BODY_SHAPE_PRESETS[profile.bodyShape];

  const topPct = (geometry.rulerTopY / AVATAR_VIEWBOX_HEIGHT) * 100;
  const bottomPct = (geometry.rulerBottomY / AVATAR_VIEWBOX_HEIGHT) * 100;

  const handleZoneChange = (zone: keyof BodyZones, level: ZoneLevel) => {
    const nextZones: BodyZones = { ...bodyZones, [zone]: level };
    const inferred = inferBodyShapeFromZones(profile.gender, nextZones);
    onChange({ bodyZones: nextZones, bodyShape: inferred });
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <div className="sticky top-4 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
          <div className="mb-2 flex items-center justify-between border-b border-[var(--border-hairline)] pb-2">
            <span className="font-mono-spec text-[var(--text-primary)]">
              {profile.heightCm} CM · {profile.weightKg} KG
            </span>
            <span className="font-mono-spec text-[var(--text-muted)]">
              {activeShapeMeta.shortLabel}
            </span>
          </div>

          <div className="relative mx-auto flex max-w-[290px] items-stretch">
            <div
              aria-hidden="true"
              className="relative w-10 shrink-0 border-r border-[var(--border-hairline)]"
            >
              <div
                className="absolute right-0 left-0 border-t border-b border-[var(--border-strong)]"
                style={{
                  top: `${topPct.toFixed(1)}%`,
                  height: `${(bottomPct - topPct).toFixed(1)}%`,
                }}
              >
                <span className="font-mono-spec absolute -top-2.5 right-1 bg-[var(--bg-surface)] px-0.5 text-[9px] text-[var(--text-primary)]">
                  {profile.heightCm}
                </span>
                <span className="font-mono-spec absolute right-1 -bottom-2.5 bg-[var(--bg-surface)] px-0.5 text-[9px] text-[var(--text-muted)]">
                  0
                </span>
              </div>
            </div>

            <div className="flex-1">
              <ParametricAvatar
                profile={profile}
                skinToneHex={skinToneHex}
                hairConfig={hairConfig}
              />
            </div>
          </div>

          <p className="mt-2 border-t border-[var(--border-hairline)] pt-2 text-xs text-[var(--text-secondary)]">
            {activeShapeMeta.stylingTip}
          </p>
        </div>
      </div>

      <div className="space-y-5 lg:col-span-7">
        <div className="space-y-4 border border-[var(--border-hairline)] bg-white p-4">
          <OpticalRangeSlider
            label="TINGGI BADAN"
            value={profile.heightCm}
            min={140}
            max={210}
            step={1}
            unit="CM"
            onChange={(val) => {
              onChange({ heightCm: val });
            }}
          />
          <OpticalRangeSlider
            label="BERAT BADAN"
            value={profile.weightKg}
            min={35}
            max={140}
            step={1}
            unit="KG"
            onChange={(val) => {
              onChange({ weightKg: val });
            }}
          />
        </div>

        <div className="space-y-3 border border-[var(--border-hairline)] bg-white p-4">
          <span className="font-mono-spec block text-[var(--text-muted)]">
            3-ZONE BODY PICKER
          </span>
          {ZONE_KEYS.map((zoneKey) => {
            const config = ZONE_LABELS[zoneKey];
            return (
              <div key={zoneKey} className="space-y-1.5">
                <span className="text-xs font-medium text-[var(--text-primary)]">
                  {config.title}
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {ZONE_LEVELS.map((level) => {
                    const active = bodyZones[zoneKey] === level;
                    return (
                      <button
                        key={level}
                        type="button"
                        onClick={() => {
                          handleZoneChange(zoneKey, level);
                        }}
                        className={`min-h-[44px] rounded-[var(--radius-sharp)] border px-2 text-xs font-medium transition-colors ${
                          active
                            ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                            : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)] hover:border-[var(--text-secondary)]'
                        }`}
                      >
                        {config.labels[level]}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="space-y-2 border border-[var(--border-hairline)] bg-white p-4">
          <span className="font-mono-spec block text-[var(--text-muted)]">
            BENTUK TUBUH (OTOMATIS / OVERRIDE)
          </span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {genderShapes.map((shapeId) => {
              const preset = BODY_SHAPE_PRESETS[shapeId];
              const active = profile.bodyShape === shapeId;
              return (
                <button
                  key={shapeId}
                  type="button"
                  onClick={() => {
                    onChange({ bodyShape: shapeId });
                  }}
                  className={`min-h-[44px] rounded-[var(--radius-sharp)] border px-3 py-2 text-left transition-colors ${
                    active
                      ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                      : 'border-[var(--border-hairline)] bg-white text-[var(--text-primary)] hover:border-[var(--text-secondary)]'
                  }`}
                >
                  <span className="block text-xs font-semibold">{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 border border-[var(--border-hairline)] bg-white p-4 sm:grid-cols-2">
          <div className="space-y-2">
            <span className="font-mono-spec block text-[var(--text-muted)]">
              PROPORSI VERTIKAL
            </span>
            <div className="space-y-1.5">
              {Object.values(VERTICAL_PROPORTIONS).map((item) => {
                const active = profile.verticalProportion === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onChange({ verticalProportion: item.id });
                    }}
                    className={`flex min-h-[44px] w-full items-center justify-between rounded-[var(--radius-sharp)] border px-3 text-left text-xs font-medium ${
                      active
                        ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                        : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
                    }`}
                  >
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <span className="font-mono-spec block text-[var(--text-muted)]">BODY BUILD</span>
            <div className="grid grid-cols-2 gap-1.5">
              {Object.values(BODY_BUILDS).map((item) => {
                const active = profile.bodyBuild === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onChange({ bodyBuild: item.id });
                    }}
                    className={`min-h-[44px] rounded-[var(--radius-sharp)] border px-2 text-xs font-medium ${
                      active
                        ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                        : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <span className="font-mono-spec block pt-2 text-[var(--text-muted)]">
              PREFERENSI FIT
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {Object.values(FIT_PREFERENCES).map((pref) => {
                const active = fitPreference === pref.id;
                return (
                  <button
                    key={pref.id}
                    type="button"
                    onClick={() => {
                      onChange({ fitPreference: pref.id });
                    }}
                    className={`min-h-[44px] rounded-[var(--radius-sharp)] border px-1.5 text-[11px] font-medium ${
                      active
                        ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                        : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
                    }`}
                  >
                    {pref.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="border border-[var(--border-hairline)] bg-white">
          <button
            type="button"
            onClick={() => {
              setShowDetails((prev) => !prev);
            }}
            className="flex min-h-[44px] w-full items-center justify-between px-4 text-xs font-medium text-[var(--text-primary)]"
          >
            <span className="font-mono-spec">ATUR DETAIL PROPORSI</span>
            {showDetails ? (
              <ChevronUp className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <ChevronDown className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>

          {showDetails && (
            <div className="space-y-3 border-t border-[var(--border-hairline)] p-4">
              {TWEAK_CONTROLS.map((ctrl) => {
                const val = profile.tweaks[ctrl.key];
                return (
                  <div key={ctrl.key}>
                    <div className="mb-1 flex items-center justify-between">
                      <span className="text-xs text-[var(--text-secondary)]">{ctrl.label}</span>
                      <span className="font-mono-spec text-[var(--text-primary)]">
                        {val > 0 ? `+${val.toFixed(2)}` : val.toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label={ctrl.label}
                      min={-1}
                      max={1}
                      step={0.05}
                      value={val}
                      onChange={(event) => {
                        onChange({
                          tweaks: {
                            ...profile.tweaks,
                            [ctrl.key]: Number(event.target.value),
                          },
                        });
                      }}
                      className="h-1 w-full cursor-pointer appearance-none bg-[var(--border-hairline)] accent-[var(--text-primary)]"
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
