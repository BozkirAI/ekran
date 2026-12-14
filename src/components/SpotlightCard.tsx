import { useRef, type HTMLAttributes, type MouseEvent, type ReactNode } from "react";

interface SpotlightCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  className?: string;
}

/**
 * BozkırEdu editorial surface card with a zero-rerender pointer-tracking radial spotlight.
 */
export function SpotlightCard({ children, className = "", onMouseMove, onMouseLeave, ...rest }: SpotlightCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      el.style.setProperty("--spot-x", `${Math.round(e.clientX - rect.left)}px`);
      el.style.setProperty("--spot-y", `${Math.round(e.clientY - rect.top)}px`);
      el.style.setProperty("--spot-opacity", "1");
    }
    onMouseMove?.(e);
  };

  const handleLeave = (e: MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (el) {
      el.style.setProperty("--spot-opacity", "0");
    }
    onMouseLeave?.(e);
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`surface-card spotlight-card ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
