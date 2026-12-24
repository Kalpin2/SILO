import { HardDrive, RotateCcw, Trash2 } from 'lucide-react';
import { lazy, Suspense, useEffect, useState } from 'react';
import {
  BODY_SHAPE_PRESETS,
  FIT_PREFERENCES,
  GENDER_BODY_SHAPES,
  VERTICAL_PROPORTIONS,
} from '../../data/bodyPresets';
import { STYLE_CATALOG } from '../../data/styleCatalog';
import type {
  Gender,
  RunwayMode,
  UserProfile,
} from '../../db/schema';
import { db } from '../../db/schema';

const HairPickerPanel = lazy(() =>
  import('../avatar/HairPickerPanel').then((m) => ({ default: m.HairPickerPanel })),
);

export interface ProfileViewProps {
  profile: UserProfile;
}

const RUNWAY_MODES: ReadonlyArray<{ id: RunwayMode; label: string }> = [
  { id: '3d_ring', label: '3D Ring' },
  { id: 'catwalk_cinema', label: 'Catwalk Cinema' },
  { id: 'classic_queue', label: 'Classic Queue' },
];

async function updateProfile(patch: Partial<UserProfile>): Promise<void> {
  await db.profile.update('me', { ...patch, updatedAt: Date.now() });
}

export function ProfileView({ profile }: ProfileViewProps) {
  const [storageInfo, setStorageInfo] = useState<{
    usageMb: string;
    quotaMb: string;
    percent: number;
    supported: boolean;
  }>({ usageMb: '0.0', quotaMb: '0.0', percent: 0, supported: false });
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const checkQuota = async () => {
      if (
        typeof navigator === 'undefined' ||
        !navigator.storage ||
        typeof navigator.storage.estimate !== 'function'
      ) {
        return;
      }
      try {
        const estimate = await navigator.storage.estimate();
        const usage = estimate.usage ?? 0;
        const quota = estimate.quota ?? 1;
        if (!active) {
          return;
        }
        setStorageInfo({
          usageMb: (usage / (1024 * 1024)).toFixed(2),
          quotaMb: (quota / (1024 * 1024)).toFixed(0),
          percent: Math.min(100, Math.round((usage / Math.max(1, quota)) * 100)),
          supported: true,
        });
      } catch {
        return;
      }
    };
    void checkQuota();
    return () => {
      active = false;
    };
  }, []);

  const handlePurgeTryOnCache = async () => {
    const count = await db.tryOnCache.count();
    await db.tryOnCache.clear();
    setNotice(`Cache AI Try-On dibersihkan (${count} entri dihapus).`);
  };

  const handleResetMemory = async () => {
    await db.logs.clear();
    await updateProfile({ styleWeights: {}, colorPairWeights: {} });
    setNotice('Bobot memori rekomendasi direset ke netral.');
  };

  const genderShapes = GENDER_BODY_SHAPES[profile.gender];

  return (
    <div className="space-y-5">
      <div>
        <span className="font-mono-spec text-[10px] text-[var(--text-muted)]">
          LOCAL-FIRST PROFILE · ZERO BACKEND
        </span>
        <h1 className="font-display text-3xl text-[var(--text-primary)]">Profile &amp; Storage</h1>
      </div>

      {notice && (
        <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs text-[var(--text-primary)]">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="space-y-4 border border-[var(--border-hairline)] bg-white p-4">
          <span className="font-mono-spec block text-[10px] text-[var(--text-muted)]">
            UKURAN &amp; PROPORSI TUBUH
          </span>

          <div className="grid grid-cols-2 gap-2">
            {(['male', 'female'] as ReadonlyArray<Gender>).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => {
                  const defaultShape = g === 'male' ? 'trapezoid' : 'hourglass';
                  void updateProfile({ gender: g, bodyShape: defaultShape });
                }}
                className={`min-h-[44px] rounded-[var(--radius-sharp)] border text-xs font-medium ${
                  profile.gender === g
                    ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                    : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
                }`}
              >
                {g === 'male' ? 'Pria' : 'Wanita'}
              </button>
            ))}
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="font-mono-spec text-[10px] text-[var(--text-secondary)]">
                TINGGI BADAN
              </span>
              <span className="font-mono-spec text-xs text-[var(--text-primary)]">
                {profile.heightCm} CM
              </span>
            </div>
            <input
              type="range"
              aria-label="Tinggi badan"
              min={140}
              max={210}
              step={1}
              value={profile.heightCm}
              onChange={(event) => {
                void updateProfile({ heightCm: Number(event.target.value) });
              }}
              className="h-1 w-full cursor-pointer appearance-none bg-[var(--border-hairline)] accent-[var(--text-primary)]"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="font-mono-spec text-[10px] text-[var(--text-secondary)]">
                BERAT BADAN
              </span>
              <span className="font-mono-spec text-xs text-[var(--text-primary)]">
                {profile.weightKg} KG
              </span>
            </div>
            <input
              type="range"
              aria-label="Berat badan"
              min={35}
              max={140}
              step={1}
              value={profile.weightKg}
              onChange={(event) => {
                void updateProfile({ weightKg: Number(event.target.value) });
              }}
              className="h-1 w-full cursor-pointer appearance-none bg-[var(--border-hairline)] accent-[var(--text-primary)]"
            />
          </div>

          <div>
            <span className="font-mono-spec mb-1.5 block text-[10px] text-[var(--text-muted)]">
              BENTUK TUBUH
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {genderShapes.map((shapeId) => (
                <button
                  key={shapeId}
                  type="button"
                  onClick={() => {
                    void updateProfile({ bodyShape: shapeId });
                  }}
                  className={`min-h-[38px] rounded-[var(--radius-sharp)] border px-2 text-xs font-medium ${
                    profile.bodyShape === shapeId
                      ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                      : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
                  }`}
                >
                  {BODY_SHAPE_PRESETS[shapeId].label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <span className="font-mono-spec mb-1.5 block text-[10px] text-[var(--text-muted)]">
                PROPORSI VERTIKAL
              </span>
              <div className="space-y-1">
                {Object.values(VERTICAL_PROPORTIONS).map((vp) => (
                  <button
                    key={vp.id}
                    type="button"
                    onClick={() => {
                      void updateProfile({ verticalProportion: vp.id });
                    }}
                    className={`min-h-[36px] w-full rounded-[var(--radius-sharp)] border px-2.5 text-left text-xs ${
                      profile.verticalProportion === vp.id
                        ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                        : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
                    }`}
                  >
                    {vp.shortLabel}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="font-mono-spec mb-1.5 block text-[10px] text-[var(--text-muted)]">
                PREFERENSI FIT
              </span>
              <div className="space-y-1">
                {Object.values(FIT_PREFERENCES).map((fp) => (
                  <button
                    key={fp.id}
                    type="button"
                    onClick={() => {
                      void updateProfile({ fitPreference: fp.id });
                    }}
                    className={`min-h-[36px] w-full rounded-[var(--radius-sharp)] border px-2.5 text-left text-xs ${
                      profile.fitPreference === fp.id
                        ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                        : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
                    }`}
                  >
                    {fp.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-4 border border-[var(--border-hairline)] bg-white p-4">
          <span className="font-mono-spec block text-[10px] text-[var(--text-muted)]">
            MODE RUNWAY (DESKTOP &amp; MOBILE TERPISAH)
          </span>

          <div className="space-y-2">
            <span className="text-xs font-medium text-[var(--text-primary)]">Desktop Default</span>
            <div className="grid grid-cols-3 gap-1.5">
              {RUNWAY_MODES.map((m) => (
                <button
                  key={`d-${m.id}`}
                  type="button"
                  onClick={() => {
                    void updateProfile({ runwayModeDesktop: m.id });
                  }}
                  className={`min-h-[40px] rounded-[var(--radius-sharp)] border px-2 text-xs font-medium ${
                    profile.runwayModeDesktop === m.id
                      ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                      : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-medium text-[var(--text-primary)]">Mobile Default</span>
            <div className="grid grid-cols-3 gap-1.5">
              {RUNWAY_MODES.map((m) => (
                <button
                  key={`m-${m.id}`}
                  type="button"
                  onClick={() => {
                    void updateProfile({ runwayModeMobile: m.id });
                  }}
                  className={`min-h-[40px] rounded-[var(--radius-sharp)] border px-2 text-xs font-medium ${
                    profile.runwayModeMobile === m.id
                      ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                      : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 border-t border-[var(--border-hairline)] pt-3">
            <span className="font-mono-spec block text-[10px] text-[var(--text-muted)]">
              GAYA FAVORIT
            </span>
            <div className="flex flex-wrap gap-1.5">
              {STYLE_CATALOG.map((style) => {
                const active = profile.favoriteStyles.includes(style.id);
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => {
                      const next = active
                        ? profile.favoriteStyles.length > 1
                          ? profile.favoriteStyles.filter((s) => s !== style.id)
                          : profile.favoriteStyles
                        : [...profile.favoriteStyles, style.id];
                      void updateProfile({ favoriteStyles: next });
                    }}
                    className={`min-h-[34px] rounded-[var(--radius-sharp)] border px-2.5 text-[11px] font-medium ${
                      active
                        ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                        : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
                    }`}
                  >
                    {style.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5 border-t border-[var(--border-hairline)] pt-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono-spec text-[10px] text-[var(--text-muted)]">
                <HardDrive className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>PENYIMPANAN LOKAL (INDEXEDDB)</span>
              </span>
              <span className="font-mono-spec text-[10px] text-[var(--text-primary)]">
                {storageInfo.supported
                  ? `${storageInfo.usageMb} MB / ${storageInfo.quotaMb} MB`
                  : 'Browser tidak melaporkan kuota'}
              </span>
            </div>
            <div className="h-1.5 w-full bg-[var(--border-hairline)]">
              <div
                className="h-full bg-[var(--text-primary)]"
                style={{ width: `${Math.max(2, storageInfo.percent)}%` }}
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  void handlePurgeTryOnCache();
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Hapus Cache AI Try-On</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  void handleResetMemory();
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white px-3 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Reset Memori Rekomendasi</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      <section className="border border-[var(--border-hairline)] bg-white p-4">
        <span className="font-mono-spec mb-3 block text-[10px] text-[var(--text-muted)]">
          GAYA RAMBUT &amp; HIJAB DEFAULT
        </span>
        <Suspense
          fallback={
            <div className="min-h-[200px] border border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
          }
        >
          <HairPickerPanel
            gender={profile.gender}
            hairConfig={profile.hairConfig}
            onChange={(nextHair) => {
              void updateProfile({ hairConfig: nextHair });
            }}
          />
        </Suspense>
      </section>
    </div>
  );
}
