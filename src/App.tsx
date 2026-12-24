import { useLiveQuery } from 'dexie-react-hooks';
import { lazy, Suspense, useCallback, useRef, useState } from 'react';
import type { AppTab } from './components/layout/AppShell';
import { TabErrorBoundary } from './components/layout/TabErrorBoundary';
import type { TryOnQueueState } from './components/studio/TryOnQueueBar';
import type { OutfitLayerPlacement, WardrobeItem } from './db/schema';
import { db } from './db/schema';
import { useBlobUrl } from './hooks/useBlobUrl';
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
const TryOnQueueBar = lazy(() =>
  import('./components/studio/TryOnQueueBar').then((m) => ({
    default: m.TryOnQueueBar,
  })),
);
const ModalSheet = lazy(() =>
  import('./components/layout/ModalSheet').then((m) => ({
    default: m.ModalSheet,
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

const IDLE_TRYON_STATE: TryOnQueueState = {
  status: 'idle',
  label: '',
  spaceId: '',
  startedAt: 0,
};

function TryOnResultPreview({ blob, label }: { blob: Blob; label: string }) {
  const url = useBlobUrl(blob);
  if (!url) {
    return null;
  }
  return (
    <div className="bg-cyclorama flex aspect-[420/640] max-h-[65vh] items-center justify-center border border-[var(--border-hairline)] p-2">
      <img src={url} alt={label} className="max-h-full max-w-full object-contain" />
    </div>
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
  const [tryOnState, setTryOnState] = useState<TryOnQueueState>(IDLE_TRYON_STATE);
  const [tryOnPreviewOpen, setTryOnPreviewOpen] = useState(false);
  const tryOnAbortRef = useRef<AbortController | null>(null);

  const handleStartTryOn = useCallback(
    (payload: {
      label: string;
      personBlob: Blob;
      garmentBlob: Blob;
      garmentDescription: string;
      outfitId?: string;
    }) => {
      tryOnAbortRef.current?.abort();
      const controller = new AbortController();
      tryOnAbortRef.current = controller;

      setTryOnPreviewOpen(false);
      setTryOnState({
        status: 'running',
        label: payload.label,
        spaceId: 'menghubungkan...',
        startedAt: Date.now(),
        ...(payload.outfitId ? { outfitId: payload.outfitId } : null),
      });

      void (async () => {
        const { runTryOnJob } = await import('./engine/tryOnClient');
        const result = await runTryOnJob({
          personBlob: payload.personBlob,
          garmentBlob: payload.garmentBlob,
          garmentDescription: payload.garmentDescription,
          signal: controller.signal,
          onProgress: (update) => {
            setTryOnState((prev) =>
              prev.status === 'running' ? { ...prev, spaceId: update.spaceId } : prev,
            );
          },
        });

        if (result.status === 'cache_hit' || result.status === 'rendered') {
          if (payload.outfitId) {
            await db.outfits.update(payload.outfitId, {
              tryOnResultBlob: result.resultBlob,
            });
          }
          setTryOnState({
            status: 'done',
            label: payload.label,
            spaceId: result.spaceId,
            startedAt: Date.now(),
            resultBlob: result.resultBlob,
            ...(payload.outfitId ? { outfitId: payload.outfitId } : null),
          });
        } else if (result.status === 'cancelled') {
          setTryOnState({
            status: 'cancelled',
            label: payload.label,
            spaceId: '',
            startedAt: Date.now(),
            message: result.message,
          });
        } else if (result.status === 'fallback') {
          setTryOnState({
            status: 'fallback',
            label: payload.label,
            spaceId: '',
            startedAt: Date.now(),
            message: result.message,
          });
        }
      })();
    },
    [],
  );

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
          overlay={
            tryOnState.status !== 'idle' ? (
              <Suspense fallback={null}>
                <TryOnQueueBar
                  state={tryOnState}
                  onCancel={() => {
                    tryOnAbortRef.current?.abort();
                    tryOnAbortRef.current = null;
                    setTryOnState((prev) => ({
                      ...prev,
                      status: 'cancelled',
                      message: 'Proses AI Try-On dibatalkan.',
                    }));
                  }}
                  onDismiss={() => {
                    setTryOnState(IDLE_TRYON_STATE);
                  }}
                  onViewResult={() => {
                    setTryOnPreviewOpen(true);
                  }}
                />
              </Suspense>
            ) : null
          }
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
                  onStartTryOn={handleStartTryOn}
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
                  onStartTryOn={handleStartTryOn}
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
      {tryOnPreviewOpen && tryOnState.resultBlob && (
        <Suspense fallback={null}>
          <ModalSheet
            open={tryOnPreviewOpen}
            title={`AI Try-On · ${tryOnState.label}`}
            subtitle={`SOURCE: ${tryOnState.spaceId.toUpperCase()} · LOCAL CACHE`}
            onClose={() => {
              setTryOnPreviewOpen(false);
            }}
            maxWidthClass="max-w-md"
          >
            <TryOnResultPreview blob={tryOnState.resultBlob} label={tryOnState.label} />
          </ModalSheet>
        </Suspense>
      )}
    </>
  );
}
