import { useCallback, useEffect, useRef } from 'react';
import type { OpticalLensHandle } from './opticalBudget';
import { mountOpticalLens } from './opticalBudget';

export interface OpticalTabOption<T extends string> {
  value: T;
  label: string;
  badge?: string | number;
}

export interface OpticalGlassTabsProps<T extends string> {
  options: ReadonlyArray<OpticalTabOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  size?: 'sm' | 'md';
  className?: string;
}

export function OpticalGlassTabs<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  size = 'md',
  className = '',
}: OpticalGlassTabsProps<T>) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lensRef = useRef<OpticalLensHandle | null>(null);
  const buttonRefs = useRef<Map<T, HTMLButtonElement>>(new Map());

  const syncPillGeometry = useCallback(() => {
    const container = containerRef.current;
    const pill = pillRef.current;
    const activeBtn = buttonRefs.current.get(value);
    if (!container || !pill || !activeBtn) {
      return;
    }
    const left = activeBtn.offsetLeft;
    const width = activeBtn.offsetWidth;
    const height = activeBtn.offsetHeight;
    pill.style.transform = `translate3d(${left}px, 0, 0)`;
    pill.style.width = `${width}px`;
    pill.style.height = `${height}px`;
    lensRef.current?.render(width, height, 0.2);
  }, [value]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const handle = mountOpticalLens(canvas, () => {
      canvas.style.opacity = '0';
      lensRef.current = null;
    });
    if (!handle) {
      canvas.style.opacity = '0';
      return;
    }
    lensRef.current = handle;
    canvas.style.opacity = '1';
    const pill = pillRef.current;
    if (pill && pill.offsetWidth > 0 && pill.offsetHeight > 0) {
      handle.render(pill.offsetWidth, pill.offsetHeight, 0.2);
    }
    return () => {
      handle.dispose();
      lensRef.current = null;
    };
  }, []);

  useEffect(() => {
    syncPillGeometry();
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') {
      return;
    }
    const observer = new ResizeObserver(() => {
      syncPillGeometry();
    });
    observer.observe(container);
    return () => {
      observer.disconnect();
    };
  }, [syncPillGeometry, options]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = options.findIndex((opt) => opt.value === value);
    if (currentIndex < 0) {
      return;
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      const next = options[(currentIndex + 1) % options.length];
      if (next) {
        onChange(next.value);
      }
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      const prev = options[(currentIndex - 1 + options.length) % options.length];
      if (prev) {
        onChange(prev.value);
      }
    }
  };

  const heightClass = size === 'sm' ? 'min-h-[36px] px-3 text-[11px]' : 'min-h-[40px] px-4 text-xs';

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={`relative inline-flex items-center rounded-[var(--radius-lens)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-[3px] select-none ${className}`}
    >
      <div
        ref={pillRef}
        aria-hidden="true"
        className="optical-glass-surface pointer-events-none absolute top-[3px] left-0 rounded-[var(--radius-lens)] transition-[transform,width] duration-200 ease-[var(--ease-editorial)]"
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full rounded-[var(--radius-lens)] opacity-0"
        />
      </div>

      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <button
            key={option.value}
            ref={(el) => {
              if (el) {
                buttonRefs.current.set(option.value, el);
              } else {
                buttonRefs.current.delete(option.value);
              }
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => {
              onChange(option.value);
            }}
            className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-[var(--radius-lens)] font-mono-spec transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--border-strong)] ${heightClass} ${
              isActive
                ? 'font-medium text-[var(--text-primary)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
            }`}
          >
            <span>{option.label}</span>
            {option.badge !== undefined && (
              <span className="text-[10px] opacity-75">{option.badge}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
