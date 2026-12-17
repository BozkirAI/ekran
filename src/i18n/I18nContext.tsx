import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { TRANSLATIONS, type Locale, type Translations } from "./translations";

const LS_LANG_KEY = "bozkiredu-ekran-lang";

function readInitialLocale(): Locale {
  try {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const urlLang = params.get("lang");
      if (urlLang === "en" || urlLang === "tr") return urlLang;
    }
    if (typeof localStorage !== "undefined") {
      const saved = localStorage.getItem(LS_LANG_KEY);
      if (saved === "en" || saved === "tr") return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return "tr";
}

interface I18nContextValue {
  locale: Locale;
  t: Translations;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
}

const I18nContext = createContext<I18nContextValue>({
  locale: "tr",
  t: TRANSLATIONS.tr,
  setLocale: () => {},
  toggleLocale: () => {},
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readInitialLocale);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      localStorage.setItem(LS_LANG_KEY, next);
    } catch {
      // Ignore
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocaleState((prev) => {
      const next: Locale = prev === "tr" ? "en" : "tr";
      try {
        localStorage.setItem(LS_LANG_KEY, next);
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = TRANSLATIONS[locale].meta.title;
  }, [locale]);

  return (
    <I18nContext.Provider value={{ locale, t: TRANSLATIONS[locale], setLocale, toggleLocale }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
