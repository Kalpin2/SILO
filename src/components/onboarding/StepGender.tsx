import type { Gender } from '../../db/schema';
import { ParametricAvatar } from '../avatar/ParametricAvatar';
import { SiloLogo } from '../brand/SiloLogo';

export interface StepGenderProps {
  gender: Gender;
  onSelect: (gender: Gender) => void;
}

const ZERO_TWEAKS = {
  shoulderWidth: 0,
  waistWidth: 0,
  hipWidth: 0,
  limbThickness: 0,
  headScale: 0,
};

export function StepGender({ gender, onSelect }: StepGenderProps) {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-2 text-center">
        <div className="flex justify-center">
          <SiloLogo size="lg" />
        </div>
        <h1 className="font-display text-3xl text-[var(--text-primary)] sm:text-4xl">
          Pilih Siluet Dasar Anda
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Menentukan preset proporsi tubuh, katalog gaya rambut, dan koleksi baju starter lokal.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-5">
        <button
          type="button"
          onClick={() => {
            onSelect('male');
          }}
          className={`group flex flex-col items-center rounded-[var(--radius-sharp)] border p-3 text-left transition-colors sm:p-5 ${
            gender === 'male'
              ? 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
              : 'border-[var(--border-hairline)] bg-white hover:border-[var(--text-secondary)]'
          }`}
        >
          <div className="w-full max-w-[140px]">
            <ParametricAvatar
              profile={{
                gender: 'male',
                heightCm: 174,
                weightKg: 66,
                bodyShape: 'trapezoid',
                verticalProportion: 'balanced',
                bodyBuild: 'average',
                tweaks: ZERO_TWEAKS,
              }}
              skinToneHex="#DEB392"
              hairConfig={{
                mode: 'custom_overlay',
                styleId: 'm_two_block',
                colorHex: '#181818',
                shoulderFall: 'front',
                scaleOffset: 0,
              }}
              isExporting
            />
          </div>
          <div className="mt-3 w-full border-t border-[var(--border-hairline)] pt-3">
            <span className="font-mono-spec block text-[var(--text-muted)]">SILHOUETTE 01</span>
            <span className="font-display text-2xl text-[var(--text-primary)]">Pria</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            onSelect('female');
          }}
          className={`group flex flex-col items-center rounded-[var(--radius-sharp)] border p-3 text-left transition-colors sm:p-5 ${
            gender === 'female'
              ? 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
              : 'border-[var(--border-hairline)] bg-white hover:border-[var(--text-secondary)]'
          }`}
        >
          <div className="w-full max-w-[140px]">
            <ParametricAvatar
              profile={{
                gender: 'female',
                heightCm: 162,
                weightKg: 54,
                bodyShape: 'hourglass',
                verticalProportion: 'balanced',
                bodyBuild: 'average',
                tweaks: ZERO_TWEAKS,
              }}
              skinToneHex="#E8C3A8"
              hairConfig={{
                mode: 'custom_overlay',
                styleId: 'f_long_straight',
                colorHex: '#34261E',
                shoulderFall: 'front',
                scaleOffset: 0,
              }}
              isExporting
            />
          </div>
          <div className="mt-3 w-full border-t border-[var(--border-hairline)] pt-3">
            <span className="font-mono-spec block text-[var(--text-muted)]">SILHOUETTE 02</span>
            <span className="font-display text-2xl text-[var(--text-primary)]">Wanita</span>
          </div>
        </button>
      </div>
    </div>
  );
}
