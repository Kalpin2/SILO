import { BODY_SHAPE_PRESETS } from '../../data/bodyPresets';
import type { UserProfile } from '../../db/schema';
import { ParametricAvatar } from '../avatar/ParametricAvatar';
import type { AppTab } from './AppShell';

const TAB_TITLES: Record<AppTab, string> = {
  closet: 'CLOSET',
  studio: 'STUDIO',
  foryou: 'FOR YOU',
  looks: 'LOOKS',
  profile: 'PROFILE',
};

export interface TabWorkspacePreviewProps {
  tab: AppTab;
  profile: UserProfile;
}

export function TabWorkspacePreview({ tab, profile }: TabWorkspacePreviewProps) {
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
