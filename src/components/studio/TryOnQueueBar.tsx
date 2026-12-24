import { Check, Eye, Loader2, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ambientAudio } from '../../engine/ambientAudio';
import { useMediaQuery } from '../../hooks/useMediaQuery';

export interface TryOnQueueState {
  status: 'idle' | 'running' | 'done' | 'fallback' | 'cancelled';
  label: string;
  spaceId: string;
  startedAt: number;
  message?: string;
  resultBlob?: Blob;
  outfitId?: string;
}

export interface TryOnQueueBarProps {
  state: TryOnQueueState;
  onCancel: () => void;
  onDismiss: () => void;
  onViewResult: () => void;
}

const DESKTOP_WAITING_COPY =
  'Lagi render AI (~1–2 menit). Santai, buka tab TikTok atau Reels dulu—nanti bunyi pas beres.';
const MOBILE_WAITING_COPY =
  'Lagi proses AI (~1–2 menit). Nyalakan musik atau lanjut mix & match di sini ya, biarkan tab tetap terbuka supaya antrean tidak terputus.';

function formatElapsed(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function TryOnQueueBar({
  state,
  onCancel,
  onDismiss,
  onViewResult,
}: TryOnQueueBarProps) {
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const [musicOn, setMusicOn] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (state.status !== 'running') {
      return;
    }
    const timer = setInterval(() => {
      setElapsedSec(Math.max(0, Math.floor((Date.now() - state.startedAt) / 1000)));
    }, 1000);
    return () => {
      clearInterval(timer);
    };
  }, [state.status, state.startedAt]);

  useEffect(() => {
    if (state.status === 'done') {
      ambientAudio.playCompletionChime();
    }
    if (state.status === 'idle' || state.status === 'cancelled' || state.status === 'fallback') {
      ambientAudio.stop();
    }
  }, [state.status]);

  if (state.status === 'idle') {
    return null;
  }

  const handleToggleAudio = () => {
    const next = ambientAudio.toggle();
    setMusicOn(next);
  };

  return (
    <aside
      aria-live="polite"
      data-tryon-queue-bar="true"
      className="fixed right-3 bottom-16 left-3 z-40 mx-auto max-w-2xl border border-[var(--border-strong)] bg-white p-3 md:bottom-4"
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center bg-[var(--text-primary)] text-white">
            {state.status === 'running' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
            ) : state.status === 'done' ? (
              <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
            ) : (
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-spec text-[10px] font-semibold text-[var(--text-primary)]">
                AI TRY-ON · {state.label.toUpperCase()}
              </span>
              {state.status === 'running' && (
                <span className="font-mono-spec text-[10px] text-[var(--text-muted)]">
                  {formatElapsed(elapsedSec)} · {state.spaceId}
                </span>
              )}
            </div>

            {state.status === 'running' && (
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {isDesktop ? DESKTOP_WAITING_COPY : MOBILE_WAITING_COPY}
              </p>
            )}

            {state.status === 'done' && (
              <p className="text-xs text-[var(--accent-owned)]">
                Render AI selesai ({state.spaceId}). Hasil tersimpan lokal di cache perangkat Anda.
              </p>
            )}

            {(state.status === 'fallback' || state.status === 'cancelled') && (
              <p className="text-xs text-[var(--text-secondary)]">
                {state.message ?? 'Render AI dihentikan. Studio 2D tetap siap dipakai.'}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {state.status === 'running' && (
            <>
              <button
                type="button"
                onClick={handleToggleAudio}
                aria-label={musicOn ? 'Matikan musik Lo-Fi' : 'Nyalakan musik Lo-Fi'}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-[var(--radius-sharp)] border px-2.5 font-mono-spec text-[10px] ${
                  musicOn
                    ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                    : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
                }`}
              >
                {musicOn ? (
                  <Volume2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" strokeWidth={1.5} />
                )}
                <span>{musicOn ? 'LO-FI ON' : 'LO-FI OFF'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  ambientAudio.stop();
                  setMusicOn(false);
                  onCancel();
                }}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white px-2.5 font-mono-spec text-[10px] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>BATAL</span>
              </button>
            </>
          )}

          {state.status === 'done' && (
            <button
              type="button"
              onClick={onViewResult}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[var(--radius-sharp)] border border-[var(--border-strong)] bg-[var(--text-primary)] px-3 font-mono-spec text-[10px] text-white"
            >
              <Eye className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>LIHAT HASIL</span>
            </button>
          )}

          {state.status !== 'running' && (
            <button
              type="button"
              onClick={() => {
                ambientAudio.stop();
                setMusicOn(false);
                onDismiss();
              }}
              aria-label="Tutup bar AI Try-On"
              className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          )}
        </div>
      </div>

      {state.status === 'running' && (
        <div className="mt-2.5 h-1 w-full overflow-hidden bg-[var(--bg-surface)]">
          <div className="h-full w-1/3 animate-pulse bg-[var(--text-primary)]" />
        </div>
      )}
    </aside>
  );
}
