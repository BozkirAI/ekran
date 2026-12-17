import { useI18n } from "../i18n/I18nContext";

interface LanguageToggleProps {
  compact?: boolean;
}

export function LanguageToggle({ compact = false }: LanguageToggleProps) {
  const { locale, t, toggleLocale } = useI18n();
  const nextLabel = locale === "tr" ? "EN" : "TR";

  return (
    <button
      type="button"
      onClick={toggleLocale}
      aria-label={t.common.languageSwitchAria}
      title={t.common.languageSwitchTitle}
      className={`pressable font-mono-tech inline-flex items-center justify-center rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--surface-page)] font-bold text-[var(--ink-primary)] hover:border-[var(--border-strong)] ${
        compact ? "h-8 px-2 text-[11px]" : "h-9 px-2.5 text-xs"
      }`}
    >
      {nextLabel}
    </button>
  );
}
