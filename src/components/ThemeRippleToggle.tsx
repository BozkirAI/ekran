import { Moon, Sun } from "lucide-react";
import type { MouseEvent } from "react";
import type { ThemePreset } from "../engine/types";
import { useI18n } from "../i18n/I18nContext";
import { MorphIcon } from "./MorphIcon";

interface ThemeRippleToggleProps {
  themePreset: ThemePreset;
  onSelectPreset: (next: ThemePreset) => void;
  reducedMotion: boolean;
}

const DARK_PRESETS: Record<ThemePreset, boolean> = {
  "bw-light": false,
  paper: false,
  "bw-dark": true,
  midnight: true,
};

const THEME_COLORS: Record<ThemePreset, string> = {
  "bw-light": "#ffffff",
  paper: "#f7f4ec",
  "bw-dark": "#000000",
  midnight: "#0b0f17",
};

export function applyThemePresetToDom(preset: ThemePreset): void {
  const isDark = DARK_PRESETS[preset];
  const mode = isDark ? "dark" : "light";
  document.documentElement.dataset.theme = mode;
  document.documentElement.dataset.preset = preset;
  try {
    localStorage.setItem("bozkiredu-ekran-theme", preset);
  } catch {
    // Ignore
  }
  const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
  if (colorSchemeMeta) colorSchemeMeta.setAttribute("content", mode);
  const tc = document.getElementById("theme-color-override") as HTMLMetaElement | null;
  if (tc) tc.content = THEME_COLORS[preset];
}

/**
 * Light/Dark theme switch powered by the View Transitions API circular ripple
 * expanding from the exact pointer click coordinate.
 */
export function ThemeRippleToggle({
  themePreset,
  onSelectPreset,
  reducedMotion,
}: ThemeRippleToggleProps) {
  const { t } = useI18n();
  const isDark = DARK_PRESETS[themePreset];

  const handleToggle = (e: MouseEvent<HTMLButtonElement>) => {
    const next: ThemePreset = isDark ? "bw-light" : "bw-dark";
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };

    const prefersReduced =
      reducedMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!doc.startViewTransition || prefersReduced) {
      applyThemePresetToDom(next);
      onSelectPreset(next);
      return;
    }

    const x = e.clientX || window.innerWidth - 40;
    const y = e.clientY || 28;
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    const transition = doc.startViewTransition(() => {
      applyThemePresetToDom(next);
      onSelectPreset(next);
    });

    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${Math.ceil(maxRadius)}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 460,
            easing: "cubic-bezier(0.23, 1, 0.32, 1)",
            pseudoElement: "::view-transition-new(root)",
          },
        );
      })
      .catch(() => {
        // Ignore if transition interrupted
      });
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={isDark ? t.common.switchToLight : t.common.switchToDark}
      title={isDark ? t.common.switchToLightTitle : t.common.switchToDarkTitle}
      className="pressable inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--surface-page)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
    >
      <MorphIcon iconKey={isDark ? "moon" : "sun"} reducedMotion={reducedMotion}>
        {isDark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
      </MorphIcon>
    </button>
  );
}
