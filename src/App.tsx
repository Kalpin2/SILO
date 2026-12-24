import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useState } from 'react';
import { ParametricAvatar } from './components/avatar/ParametricAvatar';
import type { AppTab } from './components/layout/AppShell';
import { AppShell } from './components/layout/AppShell';
import { CommandPalette } from './components/layout/CommandPalette';
import { TabErrorBoundary } from './components/layout/TabErrorBoundary';
import { OnboardingWizard } from './components/onboarding/OnboardingWizard';
import { BODY_SHAPE_PRESETS } from './data/bodyPresets';
import type { UserProfile } from './db/schema';
import { db } from './db/schema';
import { useGlobalShortcuts } from './hooks/useGlobalShortcuts';

const TAB_TITLES: Record<AppTab, string> = {
  closet: 'CLOSET',
  studio: 'STUDIO',
  foryou: 'FOR YOU',
  looks: 'LOOKS',
  profile: 'PROFILE',
};

function TabWorkspacePreview({
  tab,
  profile,
}: {
  tab: AppTab;
  profile: UserProfile;
}) {
  const shape = BODY_SHAPE_PRESETS[profile.bodyShape];
  const activeSelfie = profile.selfieFaceBlobs[profile.activeSelfieIndex] ?? null;

  return (
    <section className="grid grid-cols-1 gap-6 border border-[var(--border-hairline)] bg-white p-5 lg:grid-cols-12">
      <div className="space-y-2 lg:col-span-8">
        <span className="font-mono-spec text-[var(--text-muted)]">
          SILO ARCHIVE · {TAB_TITLES[tab]}
        </span>
        <h1 className="font-display text-3xl text-[var(--text-primary)]">
          {profile.heightCm} CM · {profile.weightKg} KG · {shape.shortLabel}
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">{shape.stylingTip}</p>
      </div>
      <div className="mx-auto w-full max-w-[180px] lg:col-span-4">
        <ParametricAvatar
          profile={{
            gender: profile.gender,
            heightCm: profile.heightCm,
            weightKg: profile.weightKg,
            bodyShape: profile.bodyShape,
            verticalProportion: profile.verticalProportion,
            bodyBuild: profile.bodyBuild,
            tweaks: profile.tweaks,
          }}
          skinToneHex={profile.skinToneHex}
          hairConfig={profile.hairConfig}
          selfieFaceBlob={activeSelfie}
        />
      </div>
    </section>
  );
}

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('closet');
  const [paletteOpen, setPaletteOpen] = useState(false);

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
      <OnboardingWizard
        onComplete={() => {
          setActiveTab('closet');
        }}
      />
    );
  }

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenCommandPalette={() => {
          setPaletteOpen(true);
        }}
      >
        <TabErrorBoundary tabLabel={TAB_TITLES[activeTab]} resetKey={activeTab}>
          <TabWorkspacePreview tab={activeTab} profile={profile} />
        </TabErrorBoundary>
      </AppShell>

      <CommandPalette
        open={paletteOpen}
        onClose={() => {
          setPaletteOpen(false);
        }}
        onNavigateTab={setActiveTab}
        onTriggerAction={(action) => {
          if (action === 'add_garment') {
            setActiveTab('closet');
          } else if (action === 'shuffle_outfit') {
            setActiveTab('foryou');
          } else {
            setActiveTab('profile');
          }
        }}
      />
    </>
  );
}
