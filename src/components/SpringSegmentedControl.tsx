import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  title?: string;
  icon?: ReactNode;
}

interface SpringSegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  size?: "xs" | "sm" | "md";
  fullWidth?: boolean;
  className?: string;
}

/**
 * Shared active pill control powered by a true CSS `linear()` spring curve (`--spring-pill`).
 * Measures the active option once per change/resize and animates via GPU translate3d + width.
 */
export function SpringSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  size = "sm",
  fullWidth = false,
  className = "",
}: SpringSegmentedControlProps<T>) {
  const trackRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pill, setPill] = useState<{ x: number; w: number; ready: boolean }>({
    x: 0,
    w: 0,
    ready: false,
  });

  const measure = () => {
    const activeBtn = btnRefs.current[value];
    if (!activeBtn) return;
    setPill({
      x: activeBtn.offsetLeft,
      w: activeBtn.offsetWidth,
      ready: true,
    });
  };

  useLayoutEffect(() => {
    measure();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, options.length]);

  useEffect(() => {
    const el = trackRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const padClass =
    size === "xs"
      ? "px-1.5 py-1.5 text-[11px] flex-col gap-0.5 sm:flex-row sm:gap-1"
      : size === "sm"
        ? "px-2.5 py-1.5 text-xs gap-1.5"
        : "px-3.5 py-2 text-sm gap-1.5";

  return (
    <div
      ref={trackRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`spring-pill-track ${fullWidth ? "flex w-full" : "inline-flex"} ${className}`}
    >
      {pill.ready && (
        <span
          aria-hidden="true"
          className="spring-pill-indicator"
          style={{
            width: `${pill.w}px`,
            transform: `translate3d(${pill.x}px, 0, 0)`,
          }}
        />
      )}
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            ref={(node) => {
              btnRefs.current[opt.value] = node;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            title={opt.title ?? opt.label}
            onClick={() => onChange(opt.value)}
            className={`relative z-10 inline-flex min-w-0 items-center justify-center whitespace-nowrap rounded-[var(--radius-control)] font-semibold transition-colors duration-150 ${padClass} ${
              fullWidth ? "flex-1" : ""
            }`}
            style={{
              color: active ? "var(--inv-ink)" : "var(--ink-secondary)",
            }}
          >
            {opt.icon && <span className="shrink-0" aria-hidden="true">{opt.icon}</span>}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
