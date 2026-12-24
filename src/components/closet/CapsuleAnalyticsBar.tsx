import { ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import type { ClosetAnalytics } from '../../engine/closetAnalytics';

export interface CapsuleAnalyticsBarProps {
  analytics: ClosetAnalytics;
}

export function CapsuleAnalyticsBar({ analytics }: CapsuleAnalyticsBarProps) {
  const [expanded, setExpanded] = useState(true);

  const wishlistFormatted = `Rp ${Math.round(analytics.wishlistTotalIdr).toLocaleString('id-ID')}`;

  return (
    <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
      <button
        type="button"
        onClick={() => {
          setExpanded((prev) => !prev);
        }}
        className="flex min-h-[44px] w-full items-center justify-between gap-3 px-4 py-2 text-left"
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="font-mono-spec text-[var(--text-primary)]">
            CAPSULE · {analytics.totalCount} PIECES
          </span>
          <span className="font-mono-spec text-[10px] text-[var(--accent-owned)]">
            {analytics.ownedCount} OWNED
          </span>
          <span className="font-mono-spec text-[10px] text-[var(--accent-wishlist)]">
            {analytics.wishlistCount} WISHLIST
            {analytics.wishlistTotalIdr > 0 ? ` · ${wishlistFormatted}` : ''}
          </span>
        </div>
        {expanded ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
        )}
      </button>

      {expanded && (
        <div className="space-y-3 border-t border-[var(--border-hairline)] px-4 py-3">
          {analytics.paletteShares.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex h-2 w-full overflow-hidden border border-[var(--border-hairline)] bg-white">
                {analytics.paletteShares.map((share) => (
                  <div
                    key={share.bucket}
                    title={`${share.label} ${share.percent}%`}
                    style={{
                      width: `${share.percent}%`,
                      backgroundColor: share.hex,
                    }}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1">
                {analytics.paletteShares.map((share) => (
                  <span
                    key={share.bucket}
                    className="inline-flex items-center gap-1 font-mono-spec text-[10px] text-[var(--text-secondary)]"
                  >
                    <span
                      className="inline-block h-2 w-2 border border-black/15"
                      style={{ backgroundColor: share.hex }}
                    />
                    {share.label} {share.percent}%
                  </span>
                ))}
              </div>
            </div>
          )}

          <p className="text-xs text-[var(--text-secondary)]">{analytics.gapInsight}</p>
        </div>
      )}
    </section>
  );
}
