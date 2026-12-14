interface BrandLockupProps {
  compact?: boolean;
}

/**
 * Paired BozkırEdu + KonPLR typographic brand lockup.
 * Matches the uploaded KonPLR geometric monochrome wordmark alongside the BozkırEdu editorial signature.
 */
export function BrandLockup({ compact = false }: BrandLockupProps) {
  return (
    <span className={`inline-flex shrink-0 items-center ${compact ? "gap-1.5" : "gap-2.5"}`}>
      <span className="inline-flex items-baseline leading-none">
        <span className="brand-light">bozkır</span>
        <span className="brand-emphasis">edu</span>
      </span>
      <span
        aria-hidden="true"
        className={`inline-block w-px bg-[var(--border-hairline)] ${compact ? "h-3.5" : "h-4"}`}
      />
      <span
        aria-label="KonPLR"
        className="inline-flex items-baseline leading-none tracking-[-0.03em]"
      >
        <span className="font-normal">Kon</span>
        <span className="font-extrabold">PLR</span>
      </span>
    </span>
  );
}
