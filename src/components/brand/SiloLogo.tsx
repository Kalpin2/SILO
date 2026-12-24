export interface SiloLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

const MARK_SIZE_PX: Record<'sm' | 'md' | 'lg', number> = {
  sm: 24,
  md: 28,
  lg: 44,
};

const WORDMARK_CLASS: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'text-[22px]',
  md: 'text-[26px]',
  lg: 'text-[40px]',
};

export function SiloLogo({
  size = 'md',
  showWordmark = true,
  className = '',
}: SiloLogoProps) {
  const px = MARK_SIZE_PX[size];

  return (
    <span className={`inline-flex items-center gap-2 select-none ${className}`}>
      <img
        src="/brand/silo-mark.png"
        alt="SILO"
        width={px}
        height={px}
        decoding="async"
        className="block shrink-0 object-contain"
        style={{ width: px, height: px }}
      />
      {showWordmark && (
        <span
          className={`font-display tracking-[0.06em] text-[var(--text-primary)] ${WORDMARK_CLASS[size]}`}
        >
          SILO
        </span>
      )}
    </span>
  );
}
