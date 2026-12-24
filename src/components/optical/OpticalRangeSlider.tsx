import { useCallback, useEffect, useRef } from 'react';
import type { OpticalLensHandle } from './opticalBudget';
import { mountOpticalLens } from './opticalBudget';

export interface OpticalRangeSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  formatValue?: (value: number) => string;
  onChange: (value: number) => void;
  onCommit?: (value: number) => void;
  className?: string;
}

function clampAndStep(raw: number, min: number, max: number, step: number): number {
  const clamped = Math.min(max, Math.max(min, raw));
  const stepped = Math.round((clamped - min) / step) * step + min;
  const decimals = step.toString().split('.')[1]?.length ?? 0;
  return Number(Math.min(max, Math.max(min, stepped)).toFixed(decimals));
}

export function OpticalRangeSlider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  formatValue,
  onChange,
  onCommit,
  className = '',
}: OpticalRangeSliderProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lensRef = useRef<OpticalLensHandle | null>(null);
  const draggingRef = useRef(false);
  const latestValueRef = useRef(value);

  useEffect(() => {
    latestValueRef.current = value;
  }, [value]);

  const ratio = max > min ? (value - min) / (max - min) : 0;
  const percent = Math.min(100, Math.max(0, ratio * 100));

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
    handle.render(40, 24, 0.15);
    return () => {
      handle.dispose();
      lensRef.current = null;
    };
  }, []);

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const track = trackRef.current;
      if (!track) {
        return value;
      }
      const rect = track.getBoundingClientRect();
      if (rect.width <= 0) {
        return value;
      }
      const nextRatio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      const nextValue = clampAndStep(min + nextRatio * (max - min), min, max, step);
      latestValueRef.current = nextValue;
      onChange(nextValue);
      return nextValue;
    },
    [min, max, step, onChange, value],
  );

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    draggingRef.current = true;
    lensRef.current?.render(40, 24, 0.85);
    updateFromClientX(event.clientX);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) {
      return;
    }
    updateFromClientX(event.clientX);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) {
      return;
    }
    draggingRef.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    lensRef.current?.render(40, 24, 0.15);
    onCommit?.(latestValueRef.current);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    let next: number;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      next = clampAndStep(value + step, min, max, step);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      next = clampAndStep(value - step, min, max, step);
    } else if (event.key === 'Home') {
      next = min;
    } else if (event.key === 'End') {
      next = max;
    } else {
      return;
    }
    event.preventDefault();
    onChange(next);
    onCommit?.(next);
  };

  const displayValue = formatValue ? formatValue(value) : `${value}${unit ? ` ${unit}` : ''}`;

  return (
    <div className={`w-full select-none ${className}`}>
      <div className="mb-1.5 flex items-baseline justify-between">
        <span className="font-mono-spec text-[var(--text-secondary)]">{label}</span>
        <span className="font-mono-spec font-medium text-[var(--text-primary)]">
          {displayValue}
        </span>
      </div>

      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={displayValue}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        className="relative flex min-h-[44px] w-full cursor-pointer touch-none items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--border-strong)]"
      >
        <div className="relative h-[3px] w-full bg-[var(--border-hairline)]">
          <div
            className="absolute inset-y-0 left-0 bg-[var(--text-primary)]"
            style={{ width: `${percent}%` }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex justify-between px-0.5"
          >
            <span className="h-[5px] w-px -translate-y-[1px] bg-[var(--border-hairline)]" />
            <span className="h-[5px] w-px -translate-y-[1px] bg-[var(--border-hairline)]" />
            <span className="h-[5px] w-px -translate-y-[1px] bg-[var(--border-hairline)]" />
            <span className="h-[5px] w-px -translate-y-[1px] bg-[var(--border-hairline)]" />
            <span className="h-[5px] w-px -translate-y-[1px] bg-[var(--border-hairline)]" />
          </div>
        </div>

        <div
          aria-hidden="true"
          className="optical-glass-surface pointer-events-none absolute top-1/2 h-[24px] w-[40px] -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius-lens)]"
          style={{ left: `${percent}%` }}
        >
          <canvas
            ref={canvasRef}
            className="block h-full w-full rounded-[var(--radius-lens)] opacity-0"
          />
          <span className="pointer-events-none absolute top-1/2 left-1/2 h-2.5 w-[1.5px] -translate-x-1/2 -translate-y-1/2 bg-[var(--text-primary)] opacity-60" />
        </div>
      </div>
    </div>
  );
}
