import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, Search } from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { LAYER_SLOT_LABELS } from '../../data/styleCatalog';
import type { LayerSlot, UserProfile, WardrobeItem } from '../../db/schema';
import { db } from '../../db/schema';
import { computeClosetAnalytics } from '../../engine/closetAnalytics';
import { parseMarketplaceSizeChart } from '../../engine/sizeChartParser';
import type { OpticalTabOption } from '../optical/OpticalGlassTabs';
import { OpticalGlassTabs } from '../optical/OpticalGlassTabs';
import { CapsuleAnalyticsBar } from './CapsuleAnalyticsBar';
import { HangerRack } from './HangerRack';

const GarmentImporter = lazy(() =>
  import('./GarmentImporter').then((m) => ({ default: m.GarmentImporter })),
);
const GarmentDetailSheet = lazy(() =>
  import('./GarmentDetailSheet').then((m) => ({ default: m.GarmentDetailSheet })),
);

type SourceFilter = 'all' | 'closet' | 'marketplace';

const SOURCE_OPTIONS: ReadonlyArray<OpticalTabOption<SourceFilter>> = [
  { value: 'all', label: 'ALL' },
  { value: 'closet', label: 'OWNED' },
  { value: 'marketplace', label: 'WISHLIST' },
];

const SLOT_FILTERS: ReadonlyArray<'all' | LayerSlot> = [
  'all',
  'inner',
  'mid',
  'outer',
  'bottom',
  'footwear',
  'accessory',
];

export interface ClosetViewProps {
  profile: UserProfile;
  importerOpen: boolean;
  onOpenImporter: () => void;
  onCloseImporter: () => void;
  onTryInStudio: (item: WardrobeItem) => void;
}

export function ClosetView({
  profile,
  importerOpen,
  onOpenImporter,
  onCloseImporter,
  onTryInStudio,
}: ClosetViewProps) {
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [slotFilter, setSlotFilter] = useState<'all' | LayerSlot>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  const items = useLiveQuery(
    () => db.items.orderBy('createdAt').reverse().toArray(),
    [],
    [],
  );

  useEffect(() => {
    let active = true;
    const ensureSeed = async () => {
      const count = await db.items.count();
      if (count === 0 && active) {
        const { seedStarterClosetIfEmpty } = await import('../../db/seedStarter');
        await seedStarterClosetIfEmpty(profile.gender);
      }
    };
    void ensureSeed();
    return () => {
      active = false;
    };
  }, [profile.gender]);

  const analytics = useMemo(() => computeClosetAnalytics(items), [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (sourceFilter !== 'all' && item.source !== sourceFilter) {
        return false;
      }
      if (slotFilter !== 'all' && item.layerSlot !== slotFilter) {
        return false;
      }
      if (q && !item.name.toLowerCase().includes(q) && !item.colorBucket.includes(q)) {
        return false;
      }
      return true;
    });
  }, [items, sourceFilter, slotFilter, searchQuery]);

  const selectedItem = useMemo(
    () => items.find((item) => item.id === selectedItemId) ?? null,
    [items, selectedItemId],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-mono-spec text-[10px] text-[var(--text-muted)]">
            WARDROBE ARCHIVE
          </span>
          <h1 className="font-display text-3xl text-[var(--text-primary)]">Closet &amp; Rack</h1>
        </div>

        <button
          type="button"
          onClick={onOpenImporter}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-sharp)] border border-[var(--border-strong)] bg-[var(--text-primary)] px-4 text-xs font-medium text-white"
        >
          <Plus className="h-4 w-4" strokeWidth={1.5} />
          <span>Tambah Baju</span>
        </button>
      </div>

      <CapsuleAnalyticsBar analytics={analytics} />

      <div className="flex flex-wrap items-center justify-between gap-3 border border-[var(--border-hairline)] bg-white p-3">
        <OpticalGlassTabs
          options={SOURCE_OPTIONS}
          value={sourceFilter}
          onChange={setSourceFilter}
          ariaLabel="Filter sumber baju"
          size="sm"
        />

        <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            strokeWidth={1.5}
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value);
            }}
            placeholder="Cari baju atau warna..."
            className="min-h-[40px] w-full rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] pr-3 pl-9 text-xs text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        {SLOT_FILTERS.map((slot) => {
          const active = slotFilter === slot;
          return (
            <button
              key={slot}
              type="button"
              onClick={() => {
                setSlotFilter(slot);
              }}
              className={`min-h-[36px] shrink-0 rounded-[var(--radius-sharp)] border px-3 font-mono-spec text-[10px] transition-colors ${
                active
                  ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                  : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
              }`}
            >
              {slot === 'all' ? 'SEMUA' : LAYER_SLOT_LABELS[slot].toUpperCase()}
            </button>
          );
        })}
      </div>

      <HangerRack
        items={filteredItems}
        onSelectItem={(item) => {
          setSelectedItemId(item.id);
        }}
      />

      {importerOpen && (
        <Suspense fallback={null}>
          <GarmentImporter
            open={importerOpen}
            gender={profile.gender}
            onClose={onCloseImporter}
            onImported={(newItem) => {
              setSelectedItemId(newItem.id);
            }}
            onParseSizeChart={(text) => {
              const parsed = parseMarketplaceSizeChart(text);
              return parsed.rows.length > 0 ? parsed : undefined;
            }}
          />
        </Suspense>
      )}

      {selectedItem && (
        <Suspense fallback={null}>
          <GarmentDetailSheet
            item={selectedItem}
            profile={profile}
            onClose={() => {
              setSelectedItemId(null);
            }}
            onTryInStudio={onTryInStudio}
          />
        </Suspense>
      )}
    </div>
  );
}
