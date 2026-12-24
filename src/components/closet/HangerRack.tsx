import { useEffect, useRef } from 'react';
import { LAYER_SLOT_LABELS } from '../../data/styleCatalog';
import type { WardrobeItem } from '../../db/schema';
import { useBlobUrl } from '../../hooks/useBlobUrl';
import { prefersReducedMotion } from '../optical/opticalBudget';

export interface HangerRackProps {
  items: ReadonlyArray<WardrobeItem>;
  onSelectItem: (item: WardrobeItem) => void;
}

function formatIdr(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString('id-ID')}`;
}

function HangerCard({
  item,
  onSelect,
}: {
  item: WardrobeItem;
  onSelect: () => void;
}) {
  const imageUrl = useBlobUrl(item.imageBlob);
  const isWishlist = item.source === 'marketplace';

  return (
    <article
      className="group relative flex w-[204px] shrink-0 flex-col pt-6 sm:w-[224px]"
      style={{
        transformOrigin: '50% 0%',
        transform: 'rotate(var(--rack-sway, 0deg))',
        willChange: 'transform',
      }}
    >
      <svg
        viewBox="0 0 80 28"
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 h-7 w-20 -translate-x-1/2"
      >
        <path
          d="M 40 2 C 40 2 46 2 46 7 C 46 11 40 12 40 16 L 12 26 L 68 26 L 40 16"
          fill="none"
          stroke="#262624"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <button
        type="button"
        onClick={onSelect}
        className="flex w-full flex-col overflow-hidden rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-white text-left transition-transform duration-300 ease-[var(--ease-editorial)] group-hover:[transform:perspective(720px)_rotateY(-4deg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--border-strong)]"
        style={{ boxShadow: 'var(--shadow-level-1)' }}
      >
        <div className="surface-grain relative flex aspect-[4/5] w-full items-center justify-center p-4">
          <span
            className={`font-mono-spec absolute top-2 left-2 rounded-[var(--radius-sharp)] px-1.5 py-0.5 text-[9px] text-white ${
              isWishlist ? 'bg-[var(--accent-wishlist)]' : 'bg-[var(--accent-owned)]'
            }`}
          >
            {isWishlist ? 'WISHLIST' : 'OWNED'}
          </span>
          <span className="font-mono-spec absolute top-2 right-2 bg-white/90 px-1.5 py-0.5 text-[9px] text-[var(--text-secondary)]">
            {LAYER_SLOT_LABELS[item.layerSlot]}
          </span>

          {imageUrl ? (
            <img
              src={imageUrl}
              alt={item.name}
              loading="lazy"
              decoding="async"
              className="garment-layer-shadow max-h-full max-w-full object-contain"
            />
          ) : (
            <div className="h-24 w-20 bg-[var(--bg-subtle)]" />
          )}
        </div>

        <div className="space-y-1 border-t border-[var(--border-hairline)] p-3">
          <h3 className="line-clamp-1 text-xs font-semibold text-[var(--text-primary)]">
            {item.name}
          </h3>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono-spec text-[10px] text-[var(--text-muted)]">
              <span
                className="inline-block h-2.5 w-2.5 border border-black/15"
                style={{ backgroundColor: item.dominantHex }}
              />
              {item.fitType}
            </span>
            {item.priceIdr !== undefined && item.priceIdr > 0 && (
              <span className="font-mono-spec text-[10px] text-[var(--text-primary)]">
                {formatIdr(item.priceIdr)}
              </span>
            )}
          </div>
        </div>
      </button>
    </article>
  );
}

export function HangerRack({ items, onSelectItem }: HangerRackProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const railContentRef = useRef<HTMLDivElement | null>(null);
  const lastScrollRef = useRef(0);
  const velocityRef = useRef(0);
  const angleRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const content = railContentRef.current;
    if (!scroller || !content) {
      return;
    }

    const stepSway = () => {
      const targetAngle = Math.max(-4, Math.min(4, -velocityRef.current * 0.14));
      angleRef.current += (targetAngle - angleRef.current) * 0.22;
      velocityRef.current *= 0.84;

      if (Math.abs(angleRef.current) < 0.03 && Math.abs(velocityRef.current) < 0.03) {
        angleRef.current = 0;
        content.style.setProperty('--rack-sway', '0deg');
        rafRef.current = null;
        return;
      }

      content.style.setProperty('--rack-sway', `${angleRef.current.toFixed(2)}deg`);
      rafRef.current = window.requestAnimationFrame(stepSway);
    };

    const handleScroll = () => {
      if (prefersReducedMotion()) {
        return;
      }
      const nextScroll = scroller.scrollLeft;
      velocityRef.current = nextScroll - lastScrollRef.current;
      lastScrollRef.current = nextScroll;
      if (rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(stepSway);
      }
    };

    scroller.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      scroller.removeEventListener('scroll', handleScroll);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  if (items.length === 0) {
    return (
      <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-12 text-center">
        <p className="font-display text-2xl text-[var(--text-primary)]">Rak Masih Kosong</p>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Ubah filter pencarian atau klik Tambah Baju untuk mengisi lemari.
        </p>
      </div>
    );
  }

  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[6px] right-0 left-0 z-10 h-[2px] bg-[#262624]"
      />
      <div
        ref={scrollerRef}
        className="overflow-x-auto pb-4 pt-1"
      >
        <div
          ref={railContentRef}
          className="flex min-w-max gap-4 px-1"
        >
          {items.map((item) => (
            <HangerCard
              key={item.id}
              item={item}
              onSelect={() => {
                onSelectItem(item);
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
