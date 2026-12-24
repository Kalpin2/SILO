import { useLiveQuery } from 'dexie-react-hooks';
import { Bookmark, Layers, Shuffle, SkipForward } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import type {
  HairConfig,
  OutfitLayerPlacement,
  SavedOutfit,
  UserProfile,
  WardrobeItem,
} from '../../db/schema';
import { db } from '../../db/schema';
import { renderOutfitThumbnailBlob } from '../../engine/lookbookExporter';
import type { RecommendedOutfit, RecommendFilter } from '../../engine/recommender';
import { generateRecommendations, updateMemoryWeights } from '../../engine/recommender';
import type { OpticalTabOption } from '../optical/OpticalGlassTabs';
import { OpticalGlassTabs } from '../optical/OpticalGlassTabs';
import type { RunwayLookItem } from '../runway/RunwayShowcase';

const RunwayShowcase = lazy(() =>
  import('../runway/RunwayShowcase').then((m) => ({ default: m.RunwayShowcase })),
);

export interface ForYouViewProps {
  profile: UserProfile;
  shuffleToken: number;
  onEditInStudio: (layers: Array<OutfitLayerPlacement>, hairConfig: HairConfig) => void;
  onGoCloset: () => void;
}

type ViewMode = 'runway' | 'grid';

const VIEW_OPTIONS: ReadonlyArray<OpticalTabOption<ViewMode>> = [
  { value: 'runway', label: 'RUNWAY' },
  { value: 'grid', label: 'GRID' },
];

const FILTER_OPTIONS: ReadonlyArray<{ id: RecommendFilter; label: string }> = [
  { id: 'all', label: 'Semua' },
  { id: 'ngampus', label: 'Ngampus' },
  { id: 'nongkrong', label: 'Nongkrong' },
  { id: 'formal', label: 'Formal' },
  { id: 'layering', label: 'Layering' },
  { id: 'wishlist_mix', label: 'Wishlist Mix' },
];

export function ForYouView({
  profile,
  shuffleToken,
  onEditInStudio,
  onGoCloset,
}: ForYouViewProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('runway');
  const [filter, setFilter] = useState<RecommendFilter>('all');
  const [seedOffset, setSeedOffset] = useState(0);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  const items = useLiveQuery(() => db.items.toArray(), [], []);
  const logs = useLiveQuery(() => db.logs.toArray(), [], []);

  const effectiveSeed = 101 + seedOffset + shuffleToken * 17;

  const shuffle = useCallback(() => {
    setSeedOffset((prev) => prev + 1);
    setFeedbackBanner(null);
  }, []);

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
      if (!event.metaKey && !event.ctrlKey && !event.altKey && event.key.toLowerCase() === 'r') {
        event.preventDefault();
        shuffle();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [shuffle]);

  const itemsById = useMemo(() => {
    const map = new Map<string, WardrobeItem>();
    for (const item of items) {
      map.set(item.id, item);
    }
    return map;
  }, [items]);

  const recommendations = useMemo(
    () =>
      generateRecommendations(profile, items, logs, {
        filter,
        seed: effectiveSeed,
        limit: 8,
      }),
    [profile, items, logs, filter, effectiveSeed],
  );

  const runwayLooks = useMemo<Array<RunwayLookItem>>(
    () =>
      recommendations.map((rec) => ({
        id: rec.id,
        title: rec.title,
        matchPercent: rec.matchPercent,
        reasons: rec.reasons,
        layers: rec.layers,
        hairConfig: profile.hairConfig,
      })),
    [recommendations, profile.hairConfig],
  );

  const handleSaveRec = async (rec: RecommendedOutfit) => {
    const preview = await renderOutfitThumbnailBlob(
      profile,
      rec.layers,
      profile.hairConfig,
      itemsById,
    );
    const saved: SavedOutfit = {
      id: `look-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: rec.title,
      occasion: filter === 'all' ? 'ngampus' : filter,
      styleTags: rec.styleTags,
      layers: rec.layers.map((l) => ({ ...l })),
      hairSnapshot: { ...profile.hairConfig },
      compositePreviewBlob: preview,
      isFavorite: false,
      createdAt: Date.now(),
    };
    await db.outfits.put(saved);

    const nextWeights = updateMemoryWeights(
      {
        styleWeights: profile.styleWeights,
        colorPairWeights: profile.colorPairWeights,
      },
      { styleTags: rec.styleTags, colorPairKey: rec.colorPairKey, action: 'saved' },
    );
    await db.profile.update('me', { ...nextWeights, updatedAt: Date.now() });
    await db.logs.put({
      id: `log-${Date.now()}`,
      signature: rec.signature,
      styleTags: rec.styleTags,
      colorPairKey: rec.colorPairKey,
      action: 'saved',
      timestamp: Date.now(),
    });
    setFeedbackBanner(`"${rec.title}" disimpan ke LOOKS.`);
  };

  const handleSkipRec = async (rec: RecommendedOutfit) => {
    const nextWeights = updateMemoryWeights(
      {
        styleWeights: profile.styleWeights,
        colorPairWeights: profile.colorPairWeights,
      },
      { styleTags: rec.styleTags, colorPairKey: rec.colorPairKey, action: 'skipped' },
    );
    await db.profile.update('me', { ...nextWeights, updatedAt: Date.now() });
    await db.logs.put({
      id: `log-${Date.now()}`,
      signature: rec.signature,
      styleTags: rec.styleTags,
      colorPairKey: rec.colorPairKey,
      action: 'skipped',
      timestamp: Date.now(),
    });
    shuffle();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-mono-spec text-[10px] text-[var(--text-muted)]">
            OFFLINE RECOMMENDER · &lt; 15MS
          </span>
          <h1 className="font-display text-3xl text-[var(--text-primary)]">For You Runway</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <OpticalGlassTabs
            options={VIEW_OPTIONS}
            value={viewMode}
            onChange={setViewMode}
            ariaLabel="Mode tampilan For You"
            size="sm"
          />
          <button
            type="button"
            onClick={shuffle}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-sharp)] border border-[var(--border-strong)] bg-[var(--text-primary)] px-3.5 text-xs font-medium text-white"
          >
            <Shuffle className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Acak Lagi (R)</span>
          </button>
        </div>
      </div>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        {FILTER_OPTIONS.map((occ) => {
          const active = filter === occ.id;
          return (
            <button
              key={occ.id}
              type="button"
              onClick={() => {
                setFilter(occ.id);
              }}
              className={`min-h-[36px] shrink-0 rounded-[var(--radius-sharp)] border px-3 font-mono-spec text-[10px] ${
                active
                  ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                  : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
              }`}
            >
              {occ.label.toUpperCase()}
            </button>
          );
        })}
      </div>

      {feedbackBanner && (
        <div className="border border-[var(--accent-owned)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs text-[var(--text-primary)]">
          {feedbackBanner}
        </div>
      )}

      {recommendations.length === 0 ? (
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-12 text-center">
          <p className="font-display text-2xl text-[var(--text-primary)]">
            Kombinasi Belum Tersedia
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Tambahkan minimal 1 atasan dan 1 bawahan (atau ganti filter occasion) agar mesin rekomendasi offline dapat meracik outfit.
          </p>
          <button
            type="button"
            onClick={onGoCloset}
            className="mt-4 inline-flex min-h-[44px] items-center rounded-[var(--radius-sharp)] border border-[var(--border-strong)] bg-[var(--text-primary)] px-4 text-xs font-medium text-white"
          >
            Buka Closet
          </button>
        </div>
      ) : viewMode === 'runway' ? (
        <Suspense
          fallback={
            <div className="min-h-[520px] border border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
          }
        >
          <RunwayShowcase
            looks={runwayLooks}
            profile={profile}
            itemsById={itemsById}
            renderActions={(activeLook) => {
              const rec = recommendations.find((r) => r.id === activeLook.id);
              if (!rec) {
                return null;
              }
              return (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      onEditInStudio(rec.layers, profile.hairConfig);
                    }}
                    className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-[var(--radius-sharp)] border border-[var(--border-strong)] bg-[var(--text-primary)] px-3 text-xs font-medium text-white"
                  >
                    <Layers className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>Edit di Studio</span>
                  </button>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        void handleSaveRec(rec);
                      }}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white px-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                    >
                      <Bookmark className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>Simpan</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void handleSkipRec(rec);
                      }}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white px-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                    >
                      <SkipForward className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>Skip</span>
                    </button>
                  </div>
                </div>
              );
            }}
          />
        </Suspense>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {recommendations.map((rec) => (
            <article
              key={rec.id}
              className="flex flex-col justify-between border border-[var(--border-hairline)] bg-white p-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-2xl text-[var(--text-primary)]">{rec.title}</h2>
                  <span className="font-mono-spec bg-[var(--accent-owned)] px-2 py-0.5 text-[10px] text-white">
                    {rec.matchPercent}% MATCH
                  </span>
                </div>
                <p className="font-mono-spec text-[10px] text-[var(--text-muted)]">
                  {rec.layers.length} PIECES
                </p>
                <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
                  {rec.reasons.map((r) => (
                    <li key={r}>· {r}</li>
                  ))}
                </ul>
              </div>
              <div className="mt-4 flex gap-2 border-t border-[var(--border-hairline)] pt-3">
                <button
                  type="button"
                  onClick={() => {
                    onEditInStudio(rec.layers, profile.hairConfig);
                  }}
                  className="min-h-[40px] flex-1 rounded-[var(--radius-sharp)] border border-[var(--border-strong)] bg-[var(--text-primary)] text-xs font-medium text-white"
                >
                  Edit di Studio
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void handleSaveRec(rec);
                  }}
                  className="min-h-[40px] rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white px-3 text-xs font-medium text-[var(--text-primary)]"
                >
                  Simpan
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
