import { useLiveQuery } from 'dexie-react-hooks';
import { lazy, Suspense, useCallback, useState } from 'react';
import type { AppTab } from './components/layout/AppShell';
import { TabErrorBoundary } from './components/layout/TabErrorBoundary';
import type { OutfitLayerPlacement, WardrobeItem } from './db/schema';
import { db } from './db/schema';
import { useGlobalShortcuts } from './hooks/useGlobalShortcuts';

const AppShell = lazy(() =>
  import('./components/layout/AppShell').then((m) => ({
    default: m.AppShell,
  })),
);
const OnboardingWizard = lazy(() =>
  import('./components/onboarding/OnboardingWizard').then((m) => ({
    default: m.OnboardingWizard,
  })),
);
const CommandPalette = lazy(() =>
  import('./components/layout/CommandPalette').then((m) => ({
    default: m.CommandPalette,
  })),
);
const ClosetView = lazy(() =>
  import('./components/closet/ClosetView').then((m) => ({
    default: m.ClosetView,
  })),
);
const StudioView = lazy(() =>
  import('./components/studio/StudioView').then((m) => ({
    default: m.StudioView,
  })),
);
const ForYouView = lazy(() =>
  import('./components/recommend/ForYouView').then((m) => ({
    default: m.ForYouView,
  })),
);
const LooksView = lazy(() =>
  import('./components/looks/LooksView').then((m) => ({
    default: m.LooksView,
  })),
);
const ProfileView = lazy(() =>
  import('./components/profile/ProfileView').then((m) => ({
    default: m.ProfileView,
  })),
);

const TAB_TITLES: Record<AppTab, string> = {
  closet: 'CLOSET',
  studio: 'STUDIO',
  foryou: 'FOR YOU',
  looks: 'LOOKS',
  profile: 'PROFILE',
};

function WorkspaceSkeleton() {
  return (
    <div className="min-h-[380px] border border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
  );
}

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('closet');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [importerOpen, setImporterOpen] = useState(false);
  const [shuffleToken, setShuffleToken] = useState(0);
  const [studioSeedItem, setStudioSeedItem] = useState<WardrobeItem | null>(null);
  const [studioSeedLayers, setStudioSeedLayers] = useState<Array<OutfitLayerPlacement> | null>(
    null,
  );
  const [studioSessionKey, setStudioSessionKey] = useState(0);

  const profileQuery = useLiveQuery(async () => {
    const record = await db.profile.get('me');
    return { loaded: true as const, profile: record ?? null };
  }, []);

  const togglePalette = useCallback(() => {
    setPaletteOpen((prev) => !prev);
  }, []);

  useGlobalShortcuts({
    onTogglePalette: togglePalette,
    onSelectTab: setActiveTab,
    paletteOpen,
  });

  if (!profileQuery?.loaded) {
    return <div className="min-h-screen bg-[var(--bg-canvas)]" />;
  }

  const profile = profileQuery.profile;
  if (!profile || !profile.onboardingCompleted) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[var(--bg-canvas)]" />}>
        <OnboardingWizard
          onComplete={() => {
            setActiveTab('closet');
          }}
        />
      </Suspense>
    );
  }

  return (
    <>
      <Suspense fallback={<div className="min-h-screen bg-[var(--bg-canvas)]" />}>
        <AppShell
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onOpenCommandPalette={() => {
            setPaletteOpen(true);
          }}
        >
          <TabErrorBoundary tabLabel={TAB_TITLES[activeTab]} resetKey={activeTab}>
            <Suspense fallback={<WorkspaceSkeleton />}>
              {activeTab === 'closet' && (
                <ClosetView
                  profile={profile}
                  importerOpen={importerOpen}
                  onOpenImporter={() => {
                    setImporterOpen(true);
                  }}
                  onCloseImporter={() => {
                    setImporterOpen(false);
                  }}
                  onTryInStudio={(item) => {
                    setStudioSeedItem(item);
                    setStudioSeedLayers(null);
                    setStudioSessionKey((prev) => prev + 1);
                    setActiveTab('studio');
                  }}
                />
              )}

              {activeTab === 'studio' && (
                <StudioView
                  key={studioSessionKey}
                  profile={profile}
                  initialItem={studioSeedItem}
                  initialLayers={studioSeedLayers}
                />
              )}

              {activeTab === 'foryou' && (
                <ForYouView
                  profile={profile}
                  shuffleToken={shuffleToken}
                  onEditInStudio={(layers) => {
                    setStudioSeedItem(null);
                    setStudioSeedLayers(layers);
                    setStudioSessionKey((prev) => prev + 1);
                    setActiveTab('studio');
                  }}
                  onGoCloset={() => {
                    setActiveTab('closet');
                  }}
                />
              )}

              {activeTab === 'looks' && (
                <LooksView
                  profile={profile}
                  onEditInStudio={(look) => {
                    setStudioSeedItem(null);
                    setStudioSeedLayers(look.layers);
                    setStudioSessionKey((prev) => prev + 1);
                    setActiveTab('studio');
                  }}
                  onGoStudio={() => {
                    setActiveTab('studio');
                  }}
                />
              )}

              {activeTab === 'profile' && <ProfileView profile={profile} />}
            </Suspense>
          </TabErrorBoundary>
        </AppShell>
      </Suspense>

      {paletteOpen && (
        <Suspense fallback={null}>
          <CommandPalette
            open={paletteOpen}
            onClose={() => {
              setPaletteOpen(false);
            }}
            onNavigateTab={setActiveTab}
            onTriggerAction={(action) => {
              if (action === 'add_garment') {
                setActiveTab('closet');
                setImporterOpen(true);
              } else if (action === 'shuffle_outfit') {
                setActiveTab('foryou');
                setShuffleToken((prev) => prev + 1);
              } else {
                setActiveTab('profile');
              }
            }}
          />
        </Suspense>
      )}
    </>
  );
}
