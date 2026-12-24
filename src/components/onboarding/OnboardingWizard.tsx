import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { getDefaultHairIdForGender } from '../../data/hairCatalog';
import type {
  BodyBuild,
  BodyShape,
  BodyZones,
  FitPreference,
  Gender,
  HairConfig,
  UserProfile,
  VerticalProportion,
} from '../../db/schema';
import { db } from '../../db/schema';
import { SiloLogo } from '../brand/SiloLogo';
import { StepGender } from './StepGender';

const StepProportions = lazy(() =>
  import('./StepProportions').then((m) => ({ default: m.StepProportions })),
);
const StepSelfieHair = lazy(() =>
  import('./StepSelfieHair').then((m) => ({ default: m.StepSelfieHair })),
);
const StepStyleInterests = lazy(() =>
  import('./StepStyleInterests').then((m) => ({ default: m.StepStyleInterests })),
);

export interface OnboardingWizardProps {
  onComplete: (profile: UserProfile) => void;
}

const STEP_LABELS = ['01 GENDER', '02 PROPORSI', '03 WAJAH & RAMBUT', '04 GAYA'] as const;

function createInitialDraft(
  gender: Gender,
): Omit<UserProfile, 'onboardingCompleted' | 'updatedAt'> {
  return {
    id: 'me',
    gender,
    heightCm: gender === 'male' ? 172 : 161,
    weightKg: gender === 'male' ? 64 : 53,
    bodyZones: { chest: 'average', stomach: 'average', hips: 'average' },
    bodyShape: gender === 'male' ? 'trapezoid' : 'hourglass',
    verticalProportion: 'balanced',
    bodyBuild: 'average',
    tweaks: {
      shoulderWidth: 0,
      waistWidth: 0,
      hipWidth: 0,
      limbThickness: 0,
      headScale: 0,
    },
    selfieFaceBlobs: [],
    activeSelfieIndex: 0,
    skinToneHex: '#DEB392',
    hairConfig: {
      mode: 'custom_overlay',
      styleId: getDefaultHairIdForGender(gender),
      colorHex: '#181818',
      shoulderFall: 'front',
      scaleOffset: 0,
    },
    favoriteStyles: ['minimalist', 'smart_casual'],
    favoritePalettes: ['monochrome', 'earth_tone'],
    fitPreference: 'regular',
    runwayModeDesktop: '3d_ring',
    runwayModeMobile: 'catwalk_cinema',
    styleWeights: {},
    colorPairWeights: {},
  };
}

function StepSkeleton() {
  return (
    <div className="min-h-[420px] border border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
  );
}

export function OnboardingWizard({ onComplete }: OnboardingWizardProps) {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState(() => createInitialDraft('male'));
  const [isSaving, setIsSaving] = useState(false);

  const handleSelectGender = (gender: Gender) => {
    setDraft((prev) => ({
      ...createInitialDraft(gender),
      favoriteStyles: prev.favoriteStyles,
      favoritePalettes: prev.favoritePalettes,
    }));
  };

  const handleFinish = async () => {
    setIsSaving(true);
    try {
      const styleWeights: Record<string, number> = {};
      for (const styleId of draft.favoriteStyles) {
        styleWeights[styleId] = 1.25;
      }
      const profile: UserProfile = {
        ...draft,
        styleWeights,
        onboardingCompleted: true,
        updatedAt: Date.now(),
      };
      await db.profile.put(profile);
      const { seedStarterClosetIfEmpty } = await import('../../db/seedStarter');
      await seedStarterClosetIfEmpty(profile.gender);
      onComplete(profile);
    } finally {
      setIsSaving(false);
    }
  };

  const canNext =
    step < 3 || (draft.favoriteStyles.length >= 1 && draft.favoritePalettes.length >= 1);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <header className="sticky top-0 z-20 border-b border-[var(--border-hairline)] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4">
          <SiloLogo size="sm" />
          <span className="font-mono-spec whitespace-nowrap text-[10px] font-medium text-[var(--text-primary)] sm:hidden">
            {STEP_LABELS[step]} · {step + 1}/4
          </span>
          <div className="hidden items-center gap-2 sm:flex">
            {STEP_LABELS.map((label, idx) => (
              <span
                key={label}
                className={`font-mono-spec whitespace-nowrap px-2 py-1 text-[10px] ${
                  idx === step
                    ? 'border-b-2 border-[var(--border-strong)] font-medium text-[var(--text-primary)]'
                    : idx < step
                      ? 'text-[var(--text-secondary)]'
                      : 'text-[var(--text-muted)]'
                }`}
              >
                {label}
              </span>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 pb-24">
        {step === 0 && (
          <StepGender gender={draft.gender} onSelect={handleSelectGender} />
        )}

        <Suspense fallback={<StepSkeleton />}>
          {step === 1 && (
            <StepProportions
              profile={{
                gender: draft.gender,
                heightCm: draft.heightCm,
                weightKg: draft.weightKg,
                bodyShape: draft.bodyShape,
                verticalProportion: draft.verticalProportion,
                bodyBuild: draft.bodyBuild,
                tweaks: draft.tweaks,
              }}
              bodyZones={draft.bodyZones}
              fitPreference={draft.fitPreference}
              skinToneHex={draft.skinToneHex}
              hairConfig={draft.hairConfig}
              onChange={(patch: {
                heightCm?: number;
                weightKg?: number;
                bodyZones?: BodyZones;
                bodyShape?: BodyShape;
                verticalProportion?: VerticalProportion;
                bodyBuild?: BodyBuild;
                fitPreference?: FitPreference;
                tweaks?: UserProfile['tweaks'];
              }) => {
                setDraft((prev) => ({
                  ...prev,
                  ...patch,
                }));
              }}
            />
          )}

          {step === 2 && (
            <StepSelfieHair
              profile={{
                gender: draft.gender,
                heightCm: draft.heightCm,
                weightKg: draft.weightKg,
                bodyShape: draft.bodyShape,
                verticalProportion: draft.verticalProportion,
                bodyBuild: draft.bodyBuild,
                tweaks: draft.tweaks,
              }}
              selfieFaceBlobs={draft.selfieFaceBlobs}
              activeSelfieIndex={draft.activeSelfieIndex}
              skinToneHex={draft.skinToneHex}
              hairConfig={draft.hairConfig}
              onUpdateSelfies={(blobs, activeIndex) => {
                setDraft((prev) => ({
                  ...prev,
                  selfieFaceBlobs: blobs,
                  activeSelfieIndex: activeIndex,
                }));
              }}
              onUpdateSkinTone={(hex) => {
                setDraft((prev) => ({ ...prev, skinToneHex: hex }));
              }}
              onUpdateHair={(hair: HairConfig) => {
                setDraft((prev) => ({ ...prev, hairConfig: hair }));
              }}
            />
          )}

          {step === 3 && (
            <StepStyleInterests
              favoriteStyles={draft.favoriteStyles}
              favoritePalettes={draft.favoritePalettes}
              onChangeStyles={(styles) => {
                setDraft((prev) => ({ ...prev, favoriteStyles: styles }));
              }}
              onChangePalettes={(palettes) => {
                setDraft((prev) => ({ ...prev, favoritePalettes: palettes }));
              }}
            />
          )}
        </Suspense>
      </main>

      <footer className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--border-hairline)] bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => {
              setStep((prev) => Math.max(0, prev - 1));
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white px-4 text-xs font-medium text-[var(--text-primary)] disabled:opacity-35"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
            <span>Kembali</span>
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={() => {
                setStep((prev) => Math.min(3, prev + 1));
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-sharp)] border border-[var(--border-strong)] bg-[var(--text-primary)] px-5 text-xs font-medium text-white"
            >
              <span>Lanjut</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </button>
          ) : (
            <button
              type="button"
              disabled={!canNext || isSaving}
              onClick={handleFinish}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-sharp)] border border-[var(--border-strong)] bg-[var(--text-primary)] px-5 text-xs font-medium text-white disabled:opacity-40"
            >
              <Check className="h-4 w-4" strokeWidth={1.5} />
              <span>{isSaving ? 'Menyimpan...' : 'Masuk ke SILO'}</span>
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
