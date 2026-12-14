import {
  Camera,
  Circle,
  Cpu,
  Film,
  Layers,
  Lock,
  Play,
  Sparkles,
  Upload,
  WifiOff,
  ZoomIn,
} from "lucide-react";
import { useEffect, useRef, type ChangeEvent } from "react";
import { createDemoProject } from "../engine/demoScene";
import { renderStudioFrame } from "../engine/sceneRenderer";
import type { AspectRatioId, ThemePreset } from "../engine/types";
import { BrandLockup } from "./BrandLockup";
import { SpotlightCard } from "./SpotlightCard";
import { ThemeRippleToggle } from "./ThemeRippleToggle";

interface LandingViewProps {
  themePreset: ThemePreset;
  onSelectTheme: (preset: ThemePreset) => void;
  lowRamMode: boolean;
  onToggleLowRam: () => void;
  reducedMotion: boolean;
  onOpenDemoStudio: (aspectRatio?: AspectRatioId, wallpaperId?: string) => void;
  onStartQuickRecord: () => void;
  onImportVideoFile: (file: File) => void;
}

const GALLERY_PRESETS: Array<{
  id: string;
  aspect: AspectRatioId;
  wallpaperId: string;
  badge: string;
  title: string;
  desc: string;
  dimensions: string;
}> = [
  {
    id: "launch-16-9",
    aspect: "16:9",
    wallpaperId: "bozkir-dusk",
    badge: "16:9 Lansman",
    title: "Ürün Tanıtım Videosu",
    desc: "Tarayıcı adres çubuğu, kritik sönümlü yay kamera yakınlaştırması ve 4K kapak çıktısı.",
    dimensions: "1920×1080",
  },
  {
    id: "readme-gif",
    aspect: "readme-gif",
    wallpaperId: "obsidian-cobalt",
    badge: "960×540 README GIF",
    title: "GitHub README Demo GIF",
    desc: "Median-Cut 256 renk paletli, düşük dosya boyutlu ama cam gibi net otomatik döngülü GIF.",
    dimensions: "960×540",
  },
  {
    id: "reels-9-16",
    aspect: "9:16",
    wallpaperId: "anatolia-copper",
    badge: "9:16 Dikey",
    title: "Reels ve Shorts Akışı",
    desc: "Dikey mobil ekranlar için ortalanmış 3D eğimli pencere, tuş vuruşu hapı ve webcam balonu.",
    dimensions: "1080×1920",
  },
  {
    id: "square-1-1",
    aspect: "1:1",
    wallpaperId: "solid-warm-paper",
    badge: "1:1 Kare",
    title: "Editoryal Kare Sunum",
    desc: "LinkedIn ve dokümantasyon kartları için sıcak kâğıt zemin üzerinde macOS çerçeveli demo.",
    dimensions: "1080×1080",
  },
];

const FEATURE_BLOCKS = [
  {
    icon: ZoomIn,
    title: "Kritik sönümlü yay kamerası",
    body: "Doğrusal ve sert yakınlaştırma yerine analitik yay fiziği ile hedef koordinata ipek gibi kayar ve geri açılır.",
  },
  {
    icon: Layers,
    title: "Tıklama halkası ve Keystroke HUD",
    body: "Zaman çizelgesine tıklama dalgaları ve Ctrl + K · Komut Paleti gibi kısayol açıklamaları ekleyin.",
  },
  {
    icon: Camera,
    title: "Ses halkalı webcam balonu",
    body: "Daire veya yuvarlatılmış kare kamera balonunu sahnede istediğiniz yere sürükleyin; konuşurken ses halkası canlı tepki versin.",
  },
  {
    icon: Film,
    title: "Mevcut .mp4 / .webm kayıtları düzenle",
    body: "Yeni kayıt almadan elinizdeki herhangi bir ekran videosunu bırakın; aynı çerçeve, arka plan ve zoom motoruyla işleyin.",
  },
  {
    icon: Lock,
    title: "Sıfır sunucu, %100 tarayıcı içi",
    body: "Hiçbir kare, ses veya görsel sunucuya gönderilmez. Kayıtlar ve şablonlar yalnızca kendi cihazınızda kalır.",
  },
  {
    icon: WifiOff,
    title: "Çevrimdışı PWA ve düşük RAM modu",
    body: "Ana ekrana kurulur, okul ağlarında ve internetsiz ortamlarda harici CDN isteği atmadan çalışır.",
  },
];

export function LandingView({
  themePreset,
  onSelectTheme,
  lowRamMode,
  onToggleLowRam,
  reducedMotion,
  onOpenDemoStudio,
  onStartQuickRecord,
  onImportVideoFile,
}: LandingViewProps) {
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Live lightweight 60 FPS preview of the built-in 8-second demo scene right in the Hero
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const demoProject = createDemoProject();
    let rafId = 0;
    let active = true;
    const startMs = performance.now();

    const tick = (now: number) => {
      if (!active) return;
      const elapsed = reducedMotion ? 1.85 : ((now - startMs) / 1000) % 8;
      renderStudioFrame({
        ctx,
        width: canvas.width,
        height: canvas.height,
        project: demoProject,
        sourceKind: "demo",
        timeSec: elapsed,
        reducedMotion,
      });
      if (!reducedMotion) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      active = false;
      cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onImportVideoFile(file);
    e.target.value = "";
  };

  return (
    <div className="min-h-dvh flex flex-col">
      <a href="#main-content" className="skip-link">
        Ana içeriğe atla
      </a>

      {/* Editorial Sticky Header (matching mtal.bozkiredu.org discipline) */}
      <header className="glass-header sticky top-0 z-40 border-b border-[var(--border-hairline)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3.5 sm:gap-3 sm:px-6">
          <a
            href="#top"
            className="inline-flex min-w-0 items-center gap-2 text-[15px] text-[var(--ink-primary)] no-underline sm:gap-2.5 sm:text-lg"
          >
            <BrandLockup compact />
            <span className="font-mono-tech hidden rounded-[var(--radius-chip)] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-secondary)] md:inline-flex">
              ekran.bozkiredu.org
            </span>
          </a>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onToggleLowRam}
              aria-pressed={lowRamMode}
              aria-label="Düşük RAM modu"
              title="Animasyonları ve cam efektlerini kapatan düşük RAM modu"
              className={`pressable inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] border px-2 text-xs font-semibold sm:px-2.5 ${
                lowRamMode
                  ? "border-[var(--border-strong)] bg-[var(--inv-bg)] text-[var(--inv-ink)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface-page)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
              }`}
            >
              <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Düşük RAM</span>
            </button>

            <ThemeRippleToggle
              themePreset={themePreset}
              onSelectPreset={onSelectTheme}
              reducedMotion={reducedMotion}
            />

            <button
              type="button"
              onClick={() => onOpenDemoStudio()}
              className="pressable inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-control)] bg-[var(--inv-bg)] px-2.5 text-xs font-bold text-[var(--inv-ink)] sm:px-3.5"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sm:hidden">Stüdyo</span>
              <span className="hidden sm:inline">Stüdyoyu Aç</span>
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        {/* Editorial Hero Section */}
        <section className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="space-y-5 lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-tech rounded-[var(--radius-chip)] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink-primary)]">
                Ücretsiz · Reklamsız · Filigransız
              </span>
              <span className="font-mono-tech rounded-[var(--radius-chip)] border border-[var(--border-hairline)] bg-[var(--surface-page)] px-2.5 py-1 text-[11px] text-[var(--ink-muted)]">
                MIT · Çevrimdışı PWA
              </span>
            </div>

            <h1 className="text-3xl leading-[1.12] font-extrabold text-[var(--ink-primary)] sm:text-5xl">
              Sinematik ekran kaydı ve README demo GIF stüdyosu.
            </h1>

            <p className="max-w-xl text-base text-[var(--ink-secondary)]">
              Ekranınızı kaydedin veya elinizdeki <code className="font-mono-tech text-sm">.mp4</code>{" "}
              / <code className="font-mono-tech text-sm">.webm</code> videosunu bırakın. Yay fizikli
              kamera yakınlaştırma, pencere çerçevesi, tıklama halkası, tuş vuruşu katmanı ve
              960×540 demo GIF çıktısını hiçbir sunucuya yüklemeden doğrudan tarayıcınızda üretin.
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept="video/mp4,video/webm,video/*"
              onChange={handleFileChange}
              className="hidden"
            />

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onOpenDemoStudio()}
                className="pressable inline-flex h-11 items-center gap-2 rounded-[var(--radius-control)] bg-[var(--inv-bg)] px-5 text-sm font-bold text-[var(--inv-ink)]"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Hazır Demo ile Stüdyoyu Dene
              </button>

              <button
                type="button"
                onClick={onStartQuickRecord}
                className="pressable inline-flex h-11 items-center gap-2 rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-page)] px-4 text-sm font-bold text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
              >
                <Circle className="h-3.5 w-3.5 fill-[var(--accent-rec)] text-[var(--accent-rec)]" aria-hidden="true" />
                Yeni Ekran Kaydet
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="pressable inline-flex h-11 items-center gap-2 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                Video İçe Aktar
              </button>
            </div>

            <div className="font-mono-tech flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--border-hairline)] pt-4 text-xs text-[var(--ink-muted)]">
              <span>Süre sınırı: Yok</span>
              <span>Sunucu yüklemesi: 0 KB</span>
              <span>Çıktı: WebM · MP4 · GIF · 4K PNG</span>
            </div>
          </div>

          {/* Live Interactive Hero Canvas Monitor */}
          <div className="lg:col-span-6">
            <SpotlightCard className="p-2.5 sm:p-3">
              <div className="mb-2 flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[var(--accent-zoom)]" aria-hidden="true" />
                  <span className="font-mono-tech text-[11px] font-semibold text-[var(--ink-secondary)]">
                    CANLI ÖNİZLEME · 8.0s YERLEŞİK DEMO
                  </span>
                </div>
                <span className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                  60 FPS Canvas2D
                </span>
              </div>
              <button
                type="button"
                onClick={() => onOpenDemoStudio()}
                aria-label="Yerleşik demo sahnesini stüdyoda aç"
                className="group relative block w-full overflow-hidden rounded-[var(--radius-control)] border border-[var(--border-hairline)]"
              >
                <canvas
                  ref={previewCanvasRef}
                  width={960}
                  height={540}
                  className="block aspect-video w-full bg-black"
                />
              </button>
              <div className="mt-2.5 flex items-center justify-between gap-2 px-1">
                <span className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                  Zoom Blokları · Keystroke HUD · Webcam Balonu
                </span>
                <button
                  type="button"
                  onClick={() => onOpenDemoStudio()}
                  className="pressable inline-flex items-center gap-1.5 rounded-[var(--radius-chip)] bg-[var(--inv-bg)] px-2.5 py-1 text-xs font-bold text-[var(--inv-ink)]"
                >
                  <Play className="h-3 w-3" aria-hidden="true" />
                  Stüdyoda Düzenle
                </button>
              </div>
            </SpotlightCard>
          </div>
        </section>

        {/* Example Preset Gallery Cards */}
        <section className="mt-16 space-y-5" aria-labelledby="gallery-heading">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
            <div>
              <h2 id="gallery-heading" className="text-2xl font-extrabold text-[var(--ink-primary)]">
                Hazır Stüdyo Şablonları
              </h2>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                Bir en-boy oranı seçin; yerleşik demo projesi doğrudan seçtiğiniz sahne düzeniyle açılsın.
              </p>
            </div>
            <span className="font-mono-tech text-xs text-[var(--ink-muted)]">
              İzin vermeden anında deneyin
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {GALLERY_PRESETS.map((card) => (
              <SpotlightCard key={card.id} className="flex flex-col justify-between p-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tech rounded-[var(--radius-chip)] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-bold text-[var(--ink-primary)]">
                      {card.badge}
                    </span>
                    <span className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                      {card.dimensions}
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-bold text-[var(--ink-primary)]">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {card.desc}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenDemoStudio(card.aspect, card.wallpaperId)}
                  className="pressable mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-bold text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                >
                  Bu Şablonla Başla
                </button>
              </SpotlightCard>
            ))}
          </div>
        </section>

        {/* Core Capabilities Grid */}
        <section className="mt-16 space-y-5" aria-labelledby="capabilities-heading">
          <div className="border-b border-[var(--border-hairline)] pb-4">
            <h2 id="capabilities-heading" className="text-2xl font-extrabold text-[var(--ink-primary)]">
              Masaüstü stüdyo ergonomisi, tarayıcı gizliliği
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Öğrenciler, öğretmenler ve açık kaynak geliştiriciler için sade, hızlı ve tamamen yerel üretim hattı.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURE_BLOCKS.map((feat) => {
              const Icon = feat.icon;
              return (
                <SpotlightCard key={feat.title} className="p-5">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink-primary)]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h3 className="mt-3.5 text-base font-bold text-[var(--ink-primary)]">
                    {feat.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">{feat.body}</p>
                </SpotlightCard>
              );
            })}
          </div>
        </section>
      </main>

      {/* BozkırEdu Editorial Footer */}
      <footer className="mt-14 border-t border-[var(--border-hairline)] bg-[var(--surface-subtle)]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-7 text-xs text-[var(--ink-secondary)] sm:flex-row sm:items-center sm:px-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 text-sm text-[var(--ink-primary)]">
              <BrandLockup compact />
              <span className="font-mono-tech text-xs text-[var(--ink-muted)]">
                · ekran.bozkiredu.org
              </span>
            </div>
            <p>
              Geliştirici: <strong>Deniz Çınar Güven</strong> (BozkırAI / BozkırEdu) · Lisans: MIT
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href="https://mtal.bozkiredu.org"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[var(--ink-primary)] underline-offset-4 hover:underline"
            >
              mtal.bozkiredu.org
            </a>
            <a
              href="https://github.com/BozkirAI/ekran"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[var(--ink-primary)] underline-offset-4 hover:underline"
            >
              GitHub · BozkirAI/ekran
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
