import type { WallpaperPreset } from "./types";

/**
 * 16 curated high-aesthetic gradient wallpapers + 3 solid editorial BozkırEdu colors.
 * All drawn procedurally on Canvas2D (zero external assets, 100% offline).
 */
export const WALLPAPER_PRESETS: WallpaperPreset[] = [
  // 16 Curated Gradients
  {
    id: "bozkir-dusk",
    name: "Bozkır Şafağı",
    kind: "gradient",
    angle: 135,
    css: "linear-gradient(135deg, #0f172a 0%, #1e3a5f 48%, #c2591a 100%)",
    stops: [
      { offset: 0, color: "#0f172a" },
      { offset: 0.48, color: "#1e3a5f" },
      { offset: 1, color: "#c2591a" },
    ],
    meshGlow: [
      { x: 0.22, y: 0.25, r: 0.55, color: "rgba(96, 165, 250, 0.28)" },
      { x: 0.82, y: 0.78, r: 0.5, color: "rgba(245, 158, 11, 0.24)" },
    ],
  },
  {
    id: "nordic-ice",
    name: "Kuzey Buzulu",
    kind: "gradient",
    angle: 135,
    css: "linear-gradient(135deg, #dbeafe 0%, #eff6ff 45%, #bfdbfe 100%)",
    stops: [
      { offset: 0, color: "#dbeafe" },
      { offset: 0.45, color: "#eff6ff" },
      { offset: 1, color: "#bfdbfe" },
    ],
    meshGlow: [{ x: 0.75, y: 0.2, r: 0.6, color: "rgba(59, 130, 246, 0.2)" }],
  },
  {
    id: "obsidian-cobalt",
    name: "Obsidiyen Kobalt",
    kind: "gradient",
    angle: 140,
    css: "linear-gradient(140deg, #050816 0%, #0f1c3f 55%, #1d4ed8 100%)",
    stops: [
      { offset: 0, color: "#050816" },
      { offset: 0.55, color: "#0f1c3f" },
      { offset: 1, color: "#1d4ed8" },
    ],
    meshGlow: [{ x: 0.78, y: 0.28, r: 0.52, color: "rgba(96, 165, 250, 0.3)" }],
  },
  {
    id: "anatolia-copper",
    name: "Anadolu Bakırı",
    kind: "gradient",
    angle: 125,
    css: "linear-gradient(125deg, #1c1310 0%, #5c2b16 52%, #d97736 100%)",
    stops: [
      { offset: 0, color: "#1c1310" },
      { offset: 0.52, color: "#5c2b16" },
      { offset: 1, color: "#d97736" },
    ],
    meshGlow: [{ x: 0.28, y: 0.75, r: 0.55, color: "rgba(251, 191, 36, 0.2)" }],
  },
  {
    id: "studio-silver",
    name: "Alüminyum Stüdyo",
    kind: "gradient",
    angle: 135,
    css: "linear-gradient(135deg, #e5e7eb 0%, #f9fafb 50%, #cbd5e1 100%)",
    stops: [
      { offset: 0, color: "#e5e7eb" },
      { offset: 0.5, color: "#f9fafb" },
      { offset: 1, color: "#cbd5e1" },
    ],
  },
  {
    id: "pine-terminal",
    name: "Çam Atölyesi",
    kind: "gradient",
    angle: 135,
    css: "linear-gradient(135deg, #052e16 0%, #0f3f2c 52%, #15803d 100%)",
    stops: [
      { offset: 0, color: "#052e16" },
      { offset: 0.52, color: "#0f3f2c" },
      { offset: 1, color: "#15803d" },
    ],
    meshGlow: [{ x: 0.75, y: 0.25, r: 0.45, color: "rgba(74, 222, 128, 0.2)" }],
  },
  {
    id: "warm-sand",
    name: "Sıcak Kumtaşı",
    kind: "gradient",
    angle: 130,
    css: "linear-gradient(130deg, #f5ebe0 0%, #e3d5ca 55%, #d5bdaf 100%)",
    stops: [
      { offset: 0, color: "#f5ebe0" },
      { offset: 0.55, color: "#e3d5ca" },
      { offset: 1, color: "#d5bdaf" },
    ],
  },
  {
    id: "midnight-slate",
    name: "Gece Grafiti",
    kind: "gradient",
    angle: 145,
    css: "linear-gradient(145deg, #090d16 0%, #172033 50%, #334155 100%)",
    stops: [
      { offset: 0, color: "#090d16" },
      { offset: 0.5, color: "#172033" },
      { offset: 1, color: "#334155" },
    ],
  },
  {
    id: "indigo-horizon",
    name: "Çivit Ufku",
    kind: "gradient",
    angle: 135,
    css: "linear-gradient(135deg, #1e1b4b 0%, #3730a3 50%, #0ea5e9 100%)",
    stops: [
      { offset: 0, color: "#1e1b4b" },
      { offset: 0.5, color: "#3730a3" },
      { offset: 1, color: "#0ea5e9" },
    ],
    meshGlow: [{ x: 0.2, y: 0.8, r: 0.5, color: "rgba(129, 140, 248, 0.26)" }],
  },
  {
    id: "coral-sunset",
    name: "Mercan Akşamı",
    kind: "gradient",
    angle: 135,
    css: "linear-gradient(135deg, #431407 0%, #c2410c 50%, #fb923c 100%)",
    stops: [
      { offset: 0, color: "#431407" },
      { offset: 0.5, color: "#c2410c" },
      { offset: 1, color: "#fb923c" },
    ],
  },
  {
    id: "mint-ceramic",
    name: "Nane Seramik",
    kind: "gradient",
    angle: 135,
    css: "linear-gradient(135deg, #ecfdf5 0%, #d1fae5 50%, #a7f3d0 100%)",
    stops: [
      { offset: 0, color: "#ecfdf5" },
      { offset: 0.5, color: "#d1fae5" },
      { offset: 1, color: "#a7f3d0" },
    ],
  },
  {
    id: "crimson-noir",
    name: "Bordo Siyah",
    kind: "gradient",
    angle: 140,
    css: "linear-gradient(140deg, #0c0a09 0%, #450a0a 52%, #991b1b 100%)",
    stops: [
      { offset: 0, color: "#0c0a09" },
      { offset: 0.52, color: "#450a0a" },
      { offset: 1, color: "#991b1b" },
    ],
  },
  {
    id: "deep-teal",
    name: "Derin Turkuaz",
    kind: "gradient",
    angle: 135,
    css: "linear-gradient(135deg, #042f2e 0%, #0f766e 55%, #2dd4bf 100%)",
    stops: [
      { offset: 0, color: "#042f2e" },
      { offset: 0.55, color: "#0f766e" },
      { offset: 1, color: "#2dd4bf" },
    ],
  },
  {
    id: "editorial-fog",
    name: "Editoryal Sis",
    kind: "gradient",
    angle: 150,
    css: "linear-gradient(150deg, #f8fafc 0%, #e2e8f0 55%, #94a3b8 100%)",
    stops: [
      { offset: 0, color: "#f8fafc" },
      { offset: 0.55, color: "#e2e8f0" },
      { offset: 1, color: "#94a3b8" },
    ],
  },
  {
    id: "amber-studio",
    name: "Kehribar Stüdyo",
    kind: "gradient",
    angle: 135,
    css: "linear-gradient(135deg, #1a120b 0%, #78350f 52%, #f59e0b 100%)",
    stops: [
      { offset: 0, color: "#1a120b" },
      { offset: 0.52, color: "#78350f" },
      { offset: 1, color: "#f59e0b" },
    ],
  },
  {
    id: "steel-carbon",
    name: "Karbon Çelik",
    kind: "gradient",
    angle: 135,
    css: "linear-gradient(135deg, #111111 0%, #262626 50%, #525252 100%)",
    stops: [
      { offset: 0, color: "#111111" },
      { offset: 0.5, color: "#262626" },
      { offset: 1, color: "#525252" },
    ],
  },

  // 3 Solid Editorial BozkırEdu Colors
  {
    id: "solid-pure-white",
    name: "Saf Beyaz",
    kind: "solid",
    css: "#ffffff",
    stops: [{ offset: 0, color: "#ffffff" }],
  },
  {
    id: "solid-warm-paper",
    name: "Sıcak Kâğıt",
    kind: "solid",
    css: "#f7f4ec",
    stops: [{ offset: 0, color: "#f7f4ec" }],
  },
  {
    id: "solid-oled-charcoal",
    name: "OLED Kömür",
    kind: "solid",
    css: "#09090b",
    stops: [{ offset: 0, color: "#09090b" }],
  },
];

export function getWallpaperById(id: string): WallpaperPreset {
  return WALLPAPER_PRESETS.find((w) => w.id === id) ?? WALLPAPER_PRESETS[0];
}
