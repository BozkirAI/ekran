import type { ProjectState } from "./types";

export const DEMO_DURATION_SEC = 8.0;
export const DEMO_SOURCE_WIDTH = 1280;
export const DEMO_SOURCE_HEIGHT = 720;

export function generateDemoWaveform(samples = 96): number[] {
  const peaks: number[] = [];
  for (let i = 0; i < samples; i++) {
    const t = (i / samples) * DEMO_DURATION_SEC;
    // Natural speech cadence with pauses between beats
    const env1 = Math.exp(-Math.pow((t - 1.4) / 0.85, 2));
    const env2 = Math.exp(-Math.pow((t - 3.6) / 0.95, 2));
    const env3 = Math.exp(-Math.pow((t - 6.1) / 1.1, 2));
    const carrier = 0.55 + 0.45 * Math.abs(Math.sin(i * 1.37) * Math.cos(i * 0.53));
    const level = Math.min(1, 0.08 + (env1 * 0.78 + env2 * 0.92 + env3 * 0.85) * carrier);
    peaks.push(Math.round(level * 1000) / 1000);
  }
  return peaks;
}

export function createDemoProject(): ProjectState {
  return {
    version: 1,
    id: "bozkiredu-demo-projesi",
    name: "BozkırEdu Dershane Lansman Demosu",
    updatedAt: new Date().toISOString(),
    aspectRatio: "16:9",
    background: {
      wallpaperId: "bozkir-dusk",
      customImageDataUrl: null,
      subtleGrain: true,
    },
    frame: {
      style: "browser",
      browserUrl: "dershane.bozkiredu.org/atolye",
      windowTitle: "BozkırEdu — Etkileşimli Bilişim Atölyesi",
      padding: 68,
      borderRadius: 18,
      shadowIntensity: 0.72,
      tiltX: 0,
      tiltY: 0,
    },
    camera: {
      springPreset: "cinematic",
      clickRippleEnabled: true,
      cursorHighlightEnabled: true,
      keystrokeHudEnabled: true,
    },
    webcam: {
      enabled: true,
      shape: "circle",
      corner: "bottom-right",
      x: 0.88,
      y: 0.82,
      sizeRatio: 0.17,
      borderWidth: 3,
      speakingRing: true,
      mirror: true,
    },
    audio: {
      micEnabled: true,
      systemAudioEnabled: false,
      volume: 0.9,
      waveformPeaks: generateDemoWaveform(96),
    },
    timeline: {
      durationSec: DEMO_DURATION_SEC,
      trimStartSec: 0,
      trimEndSec: DEMO_DURATION_SEC,
      cuts: [],
      speed: 1,
      zoomBlocks: [
        {
          id: "demo-zoom-1",
          startSec: 1.15,
          endSec: 3.1,
          scale: 1.95,
          targetX: 0.5,
          targetY: 0.34,
          tone: "blue",
          label: "Komut Paleti",
        },
        {
          id: "demo-zoom-2",
          startSec: 4.35,
          endSec: 6.75,
          scale: 2.1,
          targetX: 0.67,
          targetY: 0.56,
          tone: "copper",
          label: "Canlı Kod Çıktısı",
        },
      ],
      clickEvents: [
        { id: "demo-click-1", timeSec: 1.35, x: 0.52, y: 0.14, color: "#3b82f6" },
        { id: "demo-click-2", timeSec: 2.55, x: 0.5, y: 0.38, color: "#3b82f6" },
        { id: "demo-click-3", timeSec: 4.55, x: 0.76, y: 0.44, color: "#f59e0b" },
        { id: "demo-click-4", timeSec: 6.1, x: 0.68, y: 0.74, color: "#10b981" },
      ],
      keystrokes: [
        {
          id: "demo-key-1",
          startSec: 1.25,
          endSec: 3.05,
          keys: "Ctrl + K",
          caption: "Komut Paleti",
        },
        {
          id: "demo-key-2",
          startSec: 4.5,
          endSec: 6.6,
          keys: "Ctrl + Enter",
          caption: "Python Kodunu Çalıştır",
        },
      ],
    },
  };
}

function easeInOutCubic(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/**
 * Renders the built-in 8-second live procedural BozkırEdu Application Demo Scene at any timestamp `t`.
 * Crisp 1280x720 virtual screen showing BozkırEdu editorial layout, Command Palette interaction,
 * Python code execution, animated cursor, and instant pass telemetry.
 */
export function renderDemoScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number,
  cursorHighlight = true,
) {
  const t = ((timeSec % DEMO_DURATION_SEC) + DEMO_DURATION_SEC) % DEMO_DURATION_SEC;

  ctx.save();
  ctx.scale(width / DEMO_SOURCE_WIDTH, height / DEMO_SOURCE_HEIGHT);

  // Base editorial surface
  ctx.fillStyle = "#fafaf9";
  ctx.fillRect(0, 0, DEMO_SOURCE_WIDTH, DEMO_SOURCE_HEIGHT);

  // Subtle dot grid (signature BozkırEdu editorial canvas)
  ctx.fillStyle = "rgba(0,0,0,0.055)";
  for (let gx = 20; gx < DEMO_SOURCE_WIDTH; gx += 28) {
    for (let gy = 20; gy < DEMO_SOURCE_HEIGHT; gy += 28) {
      ctx.fillRect(gx, gy, 1.5, 1.5);
    }
  }

  // Top App Navigation Bar
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, DEMO_SOURCE_WIDTH, 66);
  ctx.fillStyle = "#e4e4e7";
  ctx.fillRect(0, 65, DEMO_SOURCE_WIDTH, 1);

  // BozkırEdu wordmark
  ctx.fillStyle = "#09090b";
  ctx.font = '300 22px "Plus Jakarta Sans Variable", system-ui, sans-serif';
  ctx.fillText("Bozkır", 32, 41);
  ctx.font = 'italic 800 22px "Plus Jakarta Sans Variable", system-ui, sans-serif';
  ctx.fillText("Edu", 97, 41);

  // Pill badge
  roundRectPath(ctx, 146, 21, 108, 25, 6);
  ctx.fillStyle = "#f4f4f5";
  ctx.fill();
  ctx.strokeStyle = "#d4d4d8";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = "#27272a";
  ctx.font = '600 11px "JetBrains Mono Variable", monospace';
  ctx.fillText("ATÖLYE v2.6", 159, 37);

  // Command palette trigger in header
  const searchPulse = t >= 1.25 && t <= 1.65 ? 1 : 0;
  roundRectPath(ctx, 470, 16, 340, 34, 8);
  ctx.fillStyle = searchPulse ? "#eff6ff" : "#f4f4f5";
  ctx.fill();
  ctx.strokeStyle = searchPulse ? "#2563eb" : "#d4d4d8";
  ctx.lineWidth = searchPulse ? 1.5 : 1;
  ctx.stroke();
  ctx.fillStyle = "#52525b";
  ctx.font = '500 13px "Plus Jakarta Sans Variable", system-ui, sans-serif';
  ctx.fillText("Ders, algoritma veya komut ara...", 488, 37);
  roundRectPath(ctx, 742, 22, 58, 22, 5);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = "#d4d4d8";
  ctx.stroke();
  ctx.fillStyle = "#18181b";
  ctx.font = '600 11px "JetBrains Mono Variable", monospace';
  ctx.fillText("Ctrl+K", 750, 36);

  // Right status chip
  roundRectPath(ctx, 1110, 19, 138, 28, 7);
  ctx.fillStyle = "#09090b";
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = '600 12px "Plus Jakarta Sans Variable", system-ui, sans-serif';
  ctx.fillText("Çevrimdışı Hazır", 1131, 37);

  // Left Sidebar (Curriculum tree)
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 66, 268, DEMO_SOURCE_HEIGHT - 66);
  ctx.fillStyle = "#e4e4e7";
  ctx.fillRect(267, 66, 1, DEMO_SOURCE_HEIGHT - 66);

  ctx.fillStyle = "#71717a";
  ctx.font = '600 11px "JetBrains Mono Variable", monospace';
  ctx.fillText("10. SINIF · PYTHON", 28, 102);

  const lessons = [
    { name: "01. Algoritma Akışı", done: true },
    { name: "02. Özyineleme & Sıralama", done: true },
    { name: "03. Veri Yapıları Atölyesi", active: true },
    { name: "04. İkili Arama Ağacı", done: false },
    { name: "05. Sınav Provası (15 Soru)", done: false },
  ];

  lessons.forEach((item, idx) => {
    const y = 122 + idx * 48;
    roundRectPath(ctx, 18, y, 232, 38, 8);
    if (item.active) {
      ctx.fillStyle = "#09090b";
      ctx.fill();
      ctx.fillStyle = "#ffffff";
    } else {
      ctx.fillStyle = idx % 2 === 0 ? "#fafafa" : "#ffffff";
      ctx.fill();
      ctx.strokeStyle = "#ececec";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "#27272a";
    }
    ctx.font = `${item.active ? 700 : 500} 13px "Plus Jakarta Sans Variable", system-ui, sans-serif`;
    ctx.fillText(item.name, 34, y + 23);
  });

  // Progress card in sidebar
  roundRectPath(ctx, 18, 420, 232, 128, 12);
  ctx.fillStyle = "#fafafa";
  ctx.fill();
  ctx.strokeStyle = "#e4e4e7";
  ctx.stroke();
  ctx.fillStyle = "#71717a";
  ctx.font = '600 11px "JetBrains Mono Variable", monospace';
  ctx.fillText("HAFTALIK İLERLEME", 34, 448);
  ctx.fillStyle = "#09090b";
  ctx.font = '800 32px "JetBrains Mono Variable", monospace';
  ctx.fillText("%84", 34, 488);
  roundRectPath(ctx, 34, 506, 198, 8, 4);
  ctx.fillStyle = "#e4e4e7";
  ctx.fill();
  roundRectPath(ctx, 34, 506, 166, 8, 4);
  ctx.fillStyle = "#2563eb";
  ctx.fill();
  ctx.fillStyle = "#52525b";
  ctx.font = '500 11px "Plus Jakarta Sans Variable", system-ui, sans-serif';
  ctx.fillText("16 / 19 laboratuvar görevi tamam", 34, 534);

  // Main Workspace Content (Right of sidebar)
  ctx.fillStyle = "#09090b";
  ctx.font = '800 28px "Plus Jakarta Sans Variable", system-ui, sans-serif';
  ctx.fillText("Hızlı Sıralama & Karmaşıklık Analizi", 304, 118);

  ctx.fillStyle = "#52525b";
  ctx.font = '400 14px "Plus Jakarta Sans Variable", system-ui, sans-serif';
  ctx.fillText(
    "Tarayıcı içi korumalı Python çalıştırıcı ile adım adım kıyaslama ve bellek izleme.",
    304,
    144,
  );

  // Metric strip
  const metrics = [
    { label: "ORTALAMA", value: "O(n log n)", accent: "#2563eb" },
    { label: "BELLEK", value: "14.2 KB", accent: "#c2591a" },
    { label: "TEST DURUMU", value: t >= 4.7 ? "6 / 6 GEÇTİ" : "HAZIR", accent: t >= 4.7 ? "#15803d" : "#52525b" },
  ];
  metrics.forEach((m, i) => {
    const mx = 304 + i * 314;
    roundRectPath(ctx, mx, 166, 298, 72, 10);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.strokeStyle = "#e4e4e7";
    ctx.stroke();
    ctx.fillStyle = "#71717a";
    ctx.font = '600 11px "JetBrains Mono Variable", monospace';
    ctx.fillText(m.label, mx + 18, 192);
    ctx.fillStyle = m.accent;
    ctx.font = '700 20px "JetBrains Mono Variable", monospace';
    ctx.fillText(m.value, mx + 18, 222);
  });

  // Code Editor Card
  roundRectPath(ctx, 304, 258, 926, 424, 12);
  ctx.fillStyle = "#0c0e14";
  ctx.fill();
  ctx.strokeStyle = "#27272a";
  ctx.stroke();

  // Editor header bar
  ctx.fillStyle = "#161923";
  roundRectPath(ctx, 305, 259, 924, 44, 11);
  ctx.fill();
  ctx.fillStyle = "#27272a";
  ctx.fillRect(305, 302, 924, 1);

  ctx.fillStyle = "#e4e4e7";
  ctx.font = '600 12px "JetBrains Mono Variable", monospace';
  ctx.fillText("quicksort_analiz.py", 326, 286);

  // Run Button inside editor
  const runPressed = t >= 4.45 && t <= 4.8;
  roundRectPath(ctx, 1068, 267, 144, 28, 7);
  ctx.fillStyle = runPressed ? "#1d4ed8" : "#2563eb";
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = '700 12px "Plus Jakarta Sans Variable", system-ui, sans-serif';
  ctx.fillText(t >= 4.7 ? "✓ Çalıştırıldı" : "▶ Kodu Çalıştır", 1094, 285);

  // Code lines
  const codeLines = [
    { no: "01", text: "def hizli_sirala(dizi: list[int]) -> list[int]:", color: "#93c5fd" },
    { no: "02", text: "    if len(dizi) <= 1:", color: "#e4e4e7" },
    { no: "03", text: "        return dizi", color: "#fca5a5" },
    { no: "04", text: "    pivot = dizi[len(dizi) // 2]", color: "#fde68a" },
    { no: "05", text: "    sol = [x for x in dizi if x < pivot]", color: "#e4e4e7" },
    { no: "06", text: "    orta = [x for x in dizi if x == pivot]", color: "#e4e4e7" },
    { no: "07", text: "    sag = [x for x in dizi if x > pivot]", color: "#e4e4e7" },
    { no: "08", text: "    return hizli_sirala(sol) + orta + hizli_sirala(sag)", color: "#86efac" },
  ];

  codeLines.forEach((line, i) => {
    const ly = 336 + i * 26;
    ctx.fillStyle = "#52525b";
    ctx.font = '500 13px "JetBrains Mono Variable", monospace';
    ctx.fillText(line.no, 326, ly);
    ctx.fillStyle = line.color;
    ctx.fillText(line.text, 362, ly);
  });

  // Terminal output panel inside editor
  roundRectPath(ctx, 324, 548, 886, 114, 8);
  ctx.fillStyle = "#07090e";
  ctx.fill();
  ctx.strokeStyle = t >= 4.7 ? "#15803d" : "#27272a";
  ctx.lineWidth = t >= 4.7 ? 1.5 : 1;
  ctx.stroke();

  ctx.fillStyle = "#71717a";
  ctx.font = '600 11px "JetBrains Mono Variable", monospace';
  ctx.fillText("ÇIKTI TERMİNALİ · SIFIR SUNUCU", 342, 572);

  if (t >= 4.7) {
    const reveal = easeInOutCubic((t - 4.7) / 0.45);
    ctx.save();
    ctx.globalAlpha = reveal;
    ctx.fillStyle = "#4ade80";
    ctx.font = '600 13px "JetBrains Mono Variable", monospace';
    ctx.fillText("✓ [0.42ms] Girdi: [42, 7, 19, 3, 88, 12] -> [3, 7, 12, 19, 42, 88]", 342, 600);
    ctx.fillStyle = "#93c5fd";
    ctx.fillText("✓ 6 birim testi geçti · Bellek izi: 14.2 KB · Karmaşıklık: O(n log n)", 342, 624);
    ctx.fillStyle = "#fbbf24";
    ctx.fillText("→ BozkırEdu Ekran Stüdyosu ile 960x540 README GIF çıktısına hazır.", 342, 646);
    ctx.restore();
  } else {
    ctx.fillStyle = "#52525b";
    ctx.font = '500 13px "JetBrains Mono Variable", monospace';
    ctx.fillText("$ Çalıştırmak için Ctrl + Enter tuşlarına basın...", 342, 606);
  }

  // Command Palette Modal Overlay (visible during t in [1.3, 3.15])
  if (t >= 1.3 && t <= 3.25) {
    const enterP = t < 1.55 ? easeInOutCubic((t - 1.3) / 0.25) : 1;
    const exitP = t > 2.95 ? 1 - easeInOutCubic((t - 2.95) / 0.3) : 1;
    const modalAlpha = Math.max(0, Math.min(1, enterP * exitP));

    ctx.save();
    ctx.globalAlpha = modalAlpha;
    ctx.fillStyle = "rgba(9, 9, 11, 0.35)";
    ctx.fillRect(0, 0, DEMO_SOURCE_WIDTH, DEMO_SOURCE_HEIGHT);

    const mw = 540;
    const mh = 236;
    const mx = (DEMO_SOURCE_WIDTH - mw) / 2;
    const my = 152 + (1 - enterP) * 14;

    ctx.shadowColor = "rgba(0,0,0,0.28)";
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 16;
    roundRectPath(ctx, mx, my, mw, mh, 14);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.strokeStyle = "#d4d4d8";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Typing query inside palette
    const fullQuery = "hizli sirala python";
    const typedCount = Math.floor(
      Math.max(0, Math.min(1, (t - 1.5) / 0.75)) * fullQuery.length,
    );
    const typedText = fullQuery.slice(0, typedCount);

    ctx.fillStyle = "#09090b";
    ctx.font = '600 16px "Plus Jakarta Sans Variable", system-ui, sans-serif';
    ctx.fillText(typedText || "Komut veya ders ara...", mx + 22, my + 38);

    ctx.fillStyle = "#e4e4e7";
    ctx.fillRect(mx, my + 56, mw, 1);

    // Highlighted result
    roundRectPath(ctx, mx + 12, my + 68, mw - 24, 48, 8);
    ctx.fillStyle = "#eff6ff";
    ctx.fill();
    ctx.strokeStyle = "#93c5fd";
    ctx.stroke();
    ctx.fillStyle = "#1e3a8a";
    ctx.font = '700 14px "Plus Jakarta Sans Variable", system-ui, sans-serif';
    ctx.fillText("Hızlı Sıralama & Karmaşıklık Analizi", mx + 26, my + 90);
    ctx.fillStyle = "#3b82f6";
    ctx.font = '500 11px "JetBrains Mono Variable", monospace';
    ctx.fillText("10. Sınıf · Python Atölyesi · Enter ile aç", mx + 26, my + 107);

    // Secondary result
    ctx.fillStyle = "#3f3f46";
    ctx.font = '500 14px "Plus Jakarta Sans Variable", system-ui, sans-serif';
    ctx.fillText("İkili Arama (Binary Search) Laboratuvarı", mx + 26, my + 146);
    ctx.fillStyle = "#71717a";
    ctx.font = '500 14px "Plus Jakarta Sans Variable", system-ui, sans-serif';
    ctx.fillText("A4 Yazılı Çalışma Kâğıdı Çıktısı", mx + 26, my + 186);

    ctx.restore();
  }

  // Animated studio cursor path across the 8-second demo
  const waypoints = [
    { t: 0.0, x: 0.28, y: 0.36 },
    { t: 1.25, x: 0.52, y: 0.05 }, // clicks search bar
    { t: 2.35, x: 0.5, y: 0.36 }, // selects command palette item
    { t: 3.4, x: 0.56, y: 0.48 }, // reads code
    { t: 4.5, x: 0.89, y: 0.39 }, // clicks Run Code button
    { t: 5.9, x: 0.62, y: 0.82 }, // inspects terminal output
    { t: 7.4, x: 0.42, y: 0.62 },
    { t: 8.0, x: 0.28, y: 0.36 },
  ];

  let cx = waypoints[0].x;
  let cy = waypoints[0].y;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    if (t >= a.t && t <= b.t) {
      const p = easeInOutCubic((t - a.t) / Math.max(0.001, b.t - a.t));
      cx = lerp(a.x, b.x, p);
      cy = lerp(a.y, b.y, p);
      break;
    }
  }

  const px = cx * DEMO_SOURCE_WIDTH;
  const py = cy * DEMO_SOURCE_HEIGHT;

  if (cursorHighlight) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(px + 6, py + 8, 22, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(37, 99, 235, 0.16)";
    ctx.fill();
    ctx.restore();
  }

  // Crisp macOS-style vector pointer cursor
  ctx.save();
  ctx.translate(px, py);
  ctx.shadowColor = "rgba(0,0,0,0.32)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 22);
  ctx.lineTo(6.2, 16.5);
  ctx.lineTo(10.5, 25);
  ctx.lineTo(14.2, 23.2);
  ctx.lineTo(9.8, 14.8);
  ctx.lineTo(16.8, 14.8);
  ctx.closePath();
  ctx.fillStyle = "#09090b";
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}
