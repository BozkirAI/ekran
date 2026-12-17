import { describe, expect, it } from "vitest";
import { TRANSLATIONS } from "../src/i18n/translations";

function collectLeafStrings(obj: unknown, prefix = ""): Array<[string, string]> {
  const entries: Array<[string, string]> = [];
  if (typeof obj === "string") {
    entries.push([prefix, obj]);
  } else if (Array.isArray(obj)) {
    obj.forEach((item, idx) => {
      entries.push(...collectLeafStrings(item, `${prefix}[${idx}]`));
    });
  } else if (obj && typeof obj === "object") {
    for (const [k, v] of Object.entries(obj)) {
      if (typeof v === "function") continue;
      entries.push(...collectLeafStrings(v, prefix ? `${prefix}.${k}` : k));
    }
  }
  return entries;
}

describe("i18n — Türkçe ve İngilizce çeviri sözlüğü bütünlüğü", () => {
  it("contains identical non-empty string key paths for both tr and en", () => {
    const trEntries = collectLeafStrings(TRANSLATIONS.tr);
    const enEntries = collectLeafStrings(TRANSLATIONS.en);

    expect(trEntries.length).toBeGreaterThan(80);
    expect(enEntries.length).toBe(trEntries.length);

    const trKeys = trEntries.map(([k]) => k);
    const enKeys = enEntries.map(([k]) => k);
    expect(enKeys).toEqual(trKeys);

    for (const [key, value] of enEntries) {
      expect(value.trim().length, `Empty EN translation for ${key}`).toBeGreaterThan(0);
    }
  });

  it("produces valid localized dynamic notice strings in both tr and en", () => {
    expect(TRANSLATIONS.tr.notices.autoZoomCreated(3)).toContain("3");
    expect(TRANSLATIONS.en.notices.autoZoomCreated(3)).toContain("3");
    expect(TRANSLATIONS.en.notices.focusPicked(42, 68)).toBe("Camera focus set to (42%, 68%).");
    expect(TRANSLATIONS.tr.notices.focusPicked(42, 68)).toBe(
      "Kamera odağı (%42, %68) olarak ayarlandı.",
    );
  });
});
