interface BrandLockupProps {
  compact?: boolean;
}

/**
 * Paired BozkırEdu + KonPLR official logo lockup using the user's exact uploaded monochrome assets.
 * Automatically inverts cleanly for dark themes via `.brand-logo-img`.
 */
export function BrandLockup({ compact = false }: BrandLockupProps) {
  const heightClass = compact ? "h-[14px] sm:h-[18px]" : "h-[18px] sm:h-[21px]";

  return (
    <span className={`inline-flex shrink-0 items-center ${compact ? "gap-2" : "gap-2.5"}`}>
      <img
        src="/brand/bozkiredu-black.png"
        alt="BozkırEdu"
        width={112}
        height={18}
        decoding="async"
        className={`brand-logo-img block w-auto select-none object-contain ${heightClass}`}
      />
      <span
        aria-hidden="true"
        className={`inline-block w-px bg-[var(--border-hairline)] ${compact ? "h-3.5" : "h-4"}`}
      />
      <img
        src="/brand/konplr-black.png"
        alt="KonPLR"
        width={92}
        height={18}
        decoding="async"
        className={`brand-logo-img block w-auto select-none object-contain ${heightClass}`}
      />
    </span>
  );
}
