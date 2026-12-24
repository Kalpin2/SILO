import { Bookmark, Layers, Search, Shirt, Sparkles, User } from 'lucide-react';
import type { ReactNode } from 'react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { SiloLogo } from '../brand/SiloLogo';
import type { OpticalTabOption } from '../optical/OpticalGlassTabs';
import { OpticalGlassTabs } from '../optical/OpticalGlassTabs';

export type AppTab = 'closet' | 'studio' | 'foryou' | 'looks' | 'profile';
type PrimaryTab = Exclude<AppTab, 'profile'>;

export interface AppShellProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenCommandPalette: () => void;
  overlay?: ReactNode;
  children: ReactNode;
}

const PRIMARY_TAB_OPTIONS: ReadonlyArray<OpticalTabOption<PrimaryTab>> = [
  { value: 'closet', label: 'CLOSET' },
  { value: 'studio', label: 'STUDIO' },
  { value: 'foryou', label: 'FOR YOU' },
  { value: 'looks', label: 'LOOKS' },
];

const MOBILE_NAV_ITEMS: ReadonlyArray<{
  id: AppTab;
  label: string;
  Icon: typeof Shirt;
}> = [
  { id: 'closet', label: 'CLOSET', Icon: Shirt },
  { id: 'studio', label: 'STUDIO', Icon: Layers },
  { id: 'foryou', label: 'FOR YOU', Icon: Sparkles },
  { id: 'looks', label: 'LOOKS', Icon: Bookmark },
  { id: 'profile', label: 'PROFILE', Icon: User },
];

export function AppShell({
  activeTab,
  onSelectTab,
  onOpenCommandPalette,
  overlay,
  children,
}: AppShellProps) {
  const primaryActive: PrimaryTab = activeTab === 'profile' ? 'closet' : activeTab;
  const isDesktopNav = useMediaQuery('(min-width: 768px)');

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-white/95 backdrop-blur-xs">
        {isDesktopNav ? (
          <div className="mx-auto flex h-[52px] max-w-7xl items-center justify-between px-4">
            <button
              type="button"
              onClick={() => {
                onSelectTab('closet');
              }}
              className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--border-strong)]"
            >
              <SiloLogo size="sm" />
            </button>

            <OpticalGlassTabs
              options={PRIMARY_TAB_OPTIONS}
              value={primaryActive}
              onChange={(next) => {
                onSelectTab(next);
              }}
              ariaLabel="Navigasi utama SILO"
              size="sm"
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenCommandPalette}
                className="inline-flex min-h-[36px] items-center gap-2 rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 font-mono-spec text-[11px] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              >
                <Search className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>CMD+K</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectTab('profile');
                }}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-[var(--radius-sharp)] border px-3 font-mono-spec text-[11px] transition-colors ${
                  activeTab === 'profile'
                    ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                    : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <User className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>PROFILE</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex h-[48px] items-center justify-between px-3">
            <SiloLogo size="sm" />
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onOpenCommandPalette}
                aria-label="Cari di SILO"
                className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-sharp)] text-[var(--text-secondary)]"
              >
                <Search className="h-5 w-5" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-7xl px-3 py-4 pb-24 sm:px-4 md:py-6 md:pb-10">
        {children}
      </main>

      {overlay}

      {!isDesktopNav && (
        <nav
          aria-label="Navigasi bawah SILO"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-hairline)] bg-white pb-[env(safe-area-inset-bottom)]"
        >
          <div className="grid h-[56px] grid-cols-5">
            {MOBILE_NAV_ITEMS.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    onSelectTab(id);
                  }}
                  className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 transition-colors ${
                    active ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={active ? 1.85 : 1.5} />
                  <span className="font-mono-spec text-[9px]">{label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
