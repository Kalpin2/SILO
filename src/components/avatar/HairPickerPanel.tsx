import { useState } from 'react';
import type { HairCategory } from '../../data/hairCatalog';
import { getHairPresetById, HAIR_CATALOG, HAIR_COLOR_SWATCHES } from '../../data/hairCatalog';
import type { Gender, HairConfig } from '../../db/schema';

export interface HairPickerPanelProps {
  gender: Gender;
  hairConfig: HairConfig;
  onChange: (next: HairConfig) => void;
  compact?: boolean;
}

const CATEGORY_LABELS: Record<HairCategory, string> = {
  female: 'Wanita',
  hijab: 'Hijab',
  male: 'Pria',
};

export function HairPickerPanel({
  gender,
  hairConfig,
  onChange,
  compact = false,
}: HairPickerPanelProps) {
  const [category, setCategory] = useState<HairCategory>(
    gender === 'male' ? 'male' : 'female',
  );

  const activePreset = getHairPresetById(hairConfig.styleId);
  const filteredPresets = HAIR_CATALOG.filter((preset) => preset.category === category);
  const categoryOrder: ReadonlyArray<HairCategory> =
    gender === 'male' ? ['male', 'female', 'hijab'] : ['female', 'hijab', 'male'];

  return (
    <div className="space-y-4">
      <div>
        <span className="font-mono-spec mb-2 block text-[var(--text-muted)]">MODE RAMBUT</span>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              onChange({ ...hairConfig, mode: 'custom_overlay' });
            }}
            className={`min-h-[44px] rounded-[var(--radius-sharp)] border px-3 py-2 text-xs font-medium transition-colors ${
              hairConfig.mode === 'custom_overlay'
                ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
            }`}
          >
            Ganti Gaya Rambut
          </button>
          <button
            type="button"
            onClick={() => {
              onChange({ ...hairConfig, mode: 'selfie_original' });
            }}
            className={`min-h-[44px] rounded-[var(--radius-sharp)] border px-3 py-2 text-xs font-medium transition-colors ${
              hairConfig.mode === 'selfie_original'
                ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
            }`}
          >
            Pakai Rambut Asli
          </button>
        </div>
      </div>

      {hairConfig.mode === 'custom_overlay' && (
        <>
          <div className="flex gap-1.5 border-b border-[var(--border-hairline)] pb-2">
            {categoryOrder.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                }}
                className={`min-h-[36px] rounded-[var(--radius-sharp)] px-3 font-mono-spec transition-colors ${
                  category === cat
                    ? 'bg-[var(--text-primary)] text-white'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>

          <div
            className={`grid gap-2 ${
              compact ? 'grid-cols-3' : 'grid-cols-3 sm:grid-cols-4'
            }`}
          >
            {filteredPresets.map((preset) => {
              const selected = preset.id === hairConfig.styleId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    onChange({
                      ...hairConfig,
                      styleId: preset.id,
                    });
                  }}
                  className={`flex min-h-[84px] flex-col items-center justify-between rounded-[var(--radius-sharp)] border p-2 text-center transition-colors ${
                    selected
                      ? 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
                      : 'border-[var(--border-hairline)] bg-white hover:border-[var(--text-secondary)]'
                  }`}
                >
                  <svg
                    viewBox="-55 -72 110 175"
                    className="h-12 w-12"
                    aria-hidden="true"
                  >
                    <path d={preset.backPath} fill={hairConfig.colorHex} />
                    <ellipse cx="0" cy="0" rx="24" ry="31" fill="#E8C3A8" />
                    <path
                      d={preset.frontPath}
                      fill={hairConfig.colorHex}
                      fillRule="evenodd"
                    />
                  </svg>
                  <span className="mt-1 line-clamp-1 text-[11px] font-medium text-[var(--text-primary)]">
                    {preset.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono-spec text-[var(--text-muted)]">WARNA RAMBUT / HIJAB</span>
              <span className="font-mono-spec text-[var(--text-secondary)]">
                {hairConfig.colorHex}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {HAIR_COLOR_SWATCHES.map((swatch) => {
                const isSelected =
                  swatch.hex.toUpperCase() === hairConfig.colorHex.toUpperCase();
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    aria-label={swatch.label}
                    title={swatch.label}
                    onClick={() => {
                      onChange({ ...hairConfig, colorHex: swatch.hex });
                    }}
                    className={`h-8 w-8 rounded-full border transition-transform ${
                      isSelected
                        ? 'scale-110 border-[var(--border-strong)] ring-2 ring-[var(--border-strong)] ring-offset-1'
                        : 'border-[var(--border-hairline)]'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  />
                );
              })}
              <label className="relative flex h-8 cursor-pointer items-center rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white px-2 font-mono-spec text-[10px] text-[var(--text-secondary)]">
                HEX
                <input
                  type="color"
                  aria-label="Pilih warna custom rambut atau hijab"
                  value={hairConfig.colorHex}
                  onChange={(event) => {
                    onChange({
                      ...hairConfig,
                      colorHex: event.target.value.toUpperCase(),
                    });
                  }}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          {activePreset.supportsShoulderFall && (
            <div className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
              <span className="font-mono-spec text-[var(--text-muted)]">JATUH BAHU</span>
              <div className="inline-flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onChange({ ...hairConfig, shoulderFall: 'front' });
                  }}
                  className={`min-h-[36px] rounded-[var(--radius-sharp)] border px-3 text-xs font-medium ${
                    hairConfig.shoulderFall === 'front'
                      ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                      : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
                  }`}
                >
                  Depan Bahu
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChange({ ...hairConfig, shoulderFall: 'back' });
                  }}
                  className={`min-h-[36px] rounded-[var(--radius-sharp)] border px-3 text-xs font-medium ${
                    hairConfig.shoulderFall === 'back'
                      ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                      : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
                  }`}
                >
                  Belakang Bahu
                </button>
              </div>
            </div>
          )}

          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="font-mono-spec text-[var(--text-muted)]">SKALA RAMBUT</span>
              <span className="font-mono-spec text-[var(--text-secondary)]">
                {Math.round((1 + hairConfig.scaleOffset) * 100)}%
              </span>
            </div>
            <input
              type="range"
              aria-label="Skala rambut"
              min={-0.12}
              max={0.12}
              step={0.01}
              value={hairConfig.scaleOffset}
              onChange={(event) => {
                onChange({
                  ...hairConfig,
                  scaleOffset: Number(event.target.value),
                });
              }}
              className="h-1 w-full cursor-pointer appearance-none bg-[var(--border-hairline)] accent-[var(--text-primary)]"
            />
          </div>
        </>
      )}
    </div>
  );
}
