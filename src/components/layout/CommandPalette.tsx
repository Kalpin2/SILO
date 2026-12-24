import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowRight, Download, Plus, Search, Shuffle, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { db } from '../../db/schema';
import type { AppTab } from './AppShell';

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigateTab: (tab: AppTab) => void;
  onTriggerAction: (action: 'add_garment' | 'shuffle_outfit' | 'export_backup') => void;
}

interface PaletteEntry {
  id: string;
  group: 'NAVIGASI' | 'AKSI CEPAT' | 'CLOSET' | 'LOOKS';
  label: string;
  meta: string;
  run: () => void;
}

export function CommandPalette({
  open,
  onClose,
  onNavigateTab,
  onTriggerAction,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const items = useLiveQuery(() => db.items.toArray(), [], []);
  const outfits = useLiveQuery(() => db.outfits.toArray(), [], []);

  useEffect(() => {
    if (!open) {
      return;
    }
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 10);
    return () => {
      window.clearTimeout(timer);
    };
  }, [open]);

  const entries = useMemo<Array<PaletteEntry>>(() => {
    const base: Array<PaletteEntry> = [
      {
        id: 'nav-closet',
        group: 'NAVIGASI',
        label: 'Buka Closet & Hanger Rack',
        meta: '1',
        run: () => {
          onNavigateTab('closet');
        },
      },
      {
        id: 'nav-studio',
        group: 'NAVIGASI',
        label: 'Buka Outfit Studio',
        meta: '2',
        run: () => {
          onNavigateTab('studio');
        },
      },
      {
        id: 'nav-foryou',
        group: 'NAVIGASI',
        label: 'Buka For You Runway',
        meta: '3',
        run: () => {
          onNavigateTab('foryou');
        },
      },
      {
        id: 'nav-looks',
        group: 'NAVIGASI',
        label: 'Buka Saved Looks',
        meta: '4',
        run: () => {
          onNavigateTab('looks');
        },
      },
      {
        id: 'nav-profile',
        group: 'NAVIGASI',
        label: 'Buka Profile & Storage',
        meta: 'PROFILE',
        run: () => {
          onNavigateTab('profile');
        },
      },
      {
        id: 'act-add',
        group: 'AKSI CEPAT',
        label: 'Tambah Baju Baru',
        meta: 'CLOSET',
        run: () => {
          onTriggerAction('add_garment');
        },
      },
      {
        id: 'act-shuffle',
        group: 'AKSI CEPAT',
        label: 'Acak Outfit Rekomendasi',
        meta: 'FOR YOU',
        run: () => {
          onTriggerAction('shuffle_outfit');
        },
      },
      {
        id: 'act-backup',
        group: 'AKSI CEPAT',
        label: 'Export Backup ZIP',
        meta: 'PROFILE',
        run: () => {
          onTriggerAction('export_backup');
        },
      },
    ];

    const garmentEntries: Array<PaletteEntry> = items.slice(0, 12).map((item) => ({
      id: `item-${item.id}`,
      group: 'CLOSET',
      label: item.name,
      meta: `${item.source === 'marketplace' ? 'WISHLIST' : 'OWNED'} · ${item.layerSlot.toUpperCase()}`,
      run: () => {
        onNavigateTab('closet');
      },
    }));

    const outfitEntries: Array<PaletteEntry> = outfits.slice(0, 8).map((look) => ({
      id: `look-${look.id}`,
      group: 'LOOKS',
      label: look.name,
      meta: `${look.layers.length} PIECES`,
      run: () => {
        onNavigateTab('looks');
      },
    }));

    const all = [...base, ...garmentEntries, ...outfitEntries];
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      return all;
    }
    return all.filter(
      (entry) =>
        entry.label.toLowerCase().includes(trimmed) ||
        entry.meta.toLowerCase().includes(trimmed) ||
        entry.group.toLowerCase().includes(trimmed),
    );
  }, [items, outfits, query, onNavigateTab, onTriggerAction]);

  const boundedIndex = entries.length > 0 ? Math.min(activeIndex, entries.length - 1) : 0;

  if (!open) {
    return null;
  }

  const executeEntry = (entry: PaletteEntry | undefined) => {
    if (!entry) {
      return;
    }
    entry.run();
    setQuery('');
    setActiveIndex(0);
    onClose();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      setQuery('');
      setActiveIndex(0);
      onClose();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (entries.length > 0) {
        setActiveIndex((boundedIndex + 1) % entries.length);
      }
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (entries.length > 0) {
        setActiveIndex((boundedIndex - 1 + entries.length) % entries.length);
      }
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      executeEntry(entries[boundedIndex]);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette SILO"
      onKeyDown={handleKeyDown}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 px-4 pt-[12vh]"
    >
      <div
        className="w-full max-w-[520px] overflow-hidden rounded-[var(--radius-sharp)] border border-[var(--border-strong)] bg-white"
        style={{ boxShadow: 'var(--shadow-level-3)' }}
      >
        <div className="flex items-center gap-2.5 border-b border-[var(--border-hairline)] px-3.5 py-3">
          <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            placeholder="Cari baju, saved look, tab, atau aksi..."
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <span className="font-mono-spec rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
            ESC
          </span>
        </div>

        <div className="max-h-[52vh] overflow-y-auto py-1.5">
          {entries.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-[var(--text-muted)]">
              Tidak ada hasil untuk &ldquo;{query}&rdquo;.
            </p>
          ) : (
            entries.map((entry, idx) => {
              const selected = idx === boundedIndex;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onMouseEnter={() => {
                    setActiveIndex(idx);
                  }}
                  onClick={() => {
                    executeEntry(entry);
                  }}
                  className={`flex min-h-[44px] w-full items-center justify-between px-3.5 py-2 text-left transition-colors ${
                    selected
                      ? 'bg-[var(--text-primary)] text-white'
                      : 'bg-white text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 text-xs font-medium">
                    {entry.id === 'act-add' && <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />}
                    {entry.id === 'act-shuffle' && (
                      <Shuffle className="h-3.5 w-3.5" strokeWidth={1.5} />
                    )}
                    {entry.id === 'act-backup' && (
                      <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
                    )}
                    {entry.group === 'NAVIGASI' && (
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                    )}
                    {(entry.group === 'CLOSET' || entry.group === 'LOOKS') && (
                      <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
                    )}
                    <span>{entry.label}</span>
                  </span>
                  <span
                    className={`font-mono-spec text-[10px] ${
                      selected ? 'text-white/75' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {entry.meta}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
