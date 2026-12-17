import { Check, Download, Film, Image as ImageIcon, Sparkles, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { ASPECT_RATIOS } from "../engine/layoutMath";
import { getEffectiveOutputDuration } from "../engine/timelineLogic";
import type { ExportFormat, ExportProgress, ProjectState } from "../engine/types";
import { useI18n } from "../i18n/I18nContext";
import { MorphIcon } from "./MorphIcon";

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  project: ProjectState;
  exportProgress: ExportProgress | null;
  lastResultInfo: { filename: string; sizeBytes: number; width: number; height: number } | null;
  errorMessage: string | null;
  onStartExport: (format: ExportFormat) => void;
  onCancelExport: () => void;
  reducedMotion: boolean;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ExportModal({
  open,
  onClose,
  project,
  exportProgress,
  lastResultInfo,
  errorMessage,
  onStartExport,
  onCancelExport,
  reducedMotion,
}: ExportModalProps) {
  const { locale, t } = useI18n();
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !exportProgress?.active) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, exportProgress?.active]);

  if (!open) return null;

  const aspectSpec = ASPECT_RATIOS[project.aspectRatio];
  const outDuration = getEffectiveOutputDuration(project.timeline);
  const isBusy = Boolean(exportProgress?.active);
  const pct = Math.round((exportProgress?.progress ?? 0) * 100);
  const ringR = 46;
  const ringCircumference = 2 * Math.PI * ringR;
  const ringOffset = ringCircumference * (1 - Math.max(0, Math.min(1, exportProgress?.progress ?? 0)));
  const unit = t.exportModal.secUnit;

  const formats: Array<{
    id: ExportFormat;
    title: string;
    badge: string;
    meta: string;
    desc: string;
    icon: typeof Film;
    featured?: boolean;
  }> = [
    {
      id: "gif-readme",
      title: t.exportModal.formats["gif-readme"].title,
      badge: t.exportModal.formats["gif-readme"].badge,
      meta: `~${outDuration.toFixed(1)} ${unit} · ${t.exportModal.formats["gif-readme"].metaSuffix}`,
      desc: t.exportModal.formats["gif-readme"].desc,
      icon: Sparkles,
      featured: true,
    },
    {
      id: "webm",
      title: t.exportModal.formats.webm.title,
      badge: `${aspectSpec.width}×${aspectSpec.height} · 10 Mbps`,
      meta: `${outDuration.toFixed(1)} ${unit} · ${t.exportModal.formats.webm.metaSuffix}`,
      desc: t.exportModal.formats.webm.desc,
      icon: Film,
    },
    {
      id: "mp4",
      title: t.exportModal.formats.mp4.title,
      badge: `${aspectSpec.width}×${aspectSpec.height} · H.264`,
      meta: `${outDuration.toFixed(1)} ${unit} · ${t.exportModal.formats.mp4.metaSuffix}`,
      desc: t.exportModal.formats.mp4.desc,
      icon: Film,
    },
    {
      id: "png-4k",
      title: t.exportModal.formats["png-4k"].title,
      badge: `${aspectSpec.export4kWidth}×${aspectSpec.export4kHeight} · ${t.exportModal.formats["png-4k"].badgeSuffix}`,
      meta: t.exportModal.formats["png-4k"].meta,
      desc: t.exportModal.formats["png-4k"].desc,
      icon: ImageIcon,
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isBusy) onClose();
      }}
    >
      <div className="studio-scroll relative max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--surface-page)] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
          <div>
            <h2 id="export-modal-title" className="text-xl font-extrabold text-[var(--ink-primary)]">
              {t.exportModal.title}
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">{t.exportModal.subtitle}</p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            disabled={isBusy}
            onClick={onClose}
            aria-label={t.exportModal.closeAria}
            className="pressable inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border-hairline)] text-[var(--ink-primary)] disabled:opacity-40"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Active Render Cinematic Circular Progress Ring */}
        {isBusy && exportProgress && (
          <div className="my-6 flex flex-col items-center justify-center rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-6 text-center">
            <div className="relative flex h-32 w-32 items-center justify-center">
              <svg className="h-32 w-32 -rotate-90" viewBox="0 0 112 112" aria-hidden="true">
                <circle
                  cx="56"
                  cy="56"
                  r={ringR}
                  fill="none"
                  stroke="var(--border-hairline)"
                  strokeWidth="6"
                />
                <circle
                  cx="56"
                  cy="56"
                  r={ringR}
                  fill="none"
                  stroke="var(--accent-zoom)"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  style={{ transition: reducedMotion ? "none" : "stroke-dashoffset 140ms linear" }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono-tech text-2xl font-extrabold text-[var(--ink-primary)]">
                  {locale === "tr" ? `%${pct}` : `${pct}%`}
                </span>
                <span className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                  {exportProgress.fps} FPS
                </span>
              </div>
            </div>

            <p className="mt-4 text-sm font-semibold text-[var(--ink-primary)]">
              {exportProgress.stageLabel}
            </p>
            <p className="font-mono-tech mt-1 text-xs text-[var(--ink-muted)]">
              {t.exportModal.frameProgress} {exportProgress.currentFrame} / {exportProgress.totalFrames}
            </p>
            <button
              type="button"
              onClick={onCancelExport}
              className="pressable mt-4 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--surface-page)] px-4 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
            >
              {t.exportModal.cancelBtn}
            </button>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-[var(--radius-control)] border border-[var(--accent-rec)] bg-[var(--accent-rec-soft)] px-4 py-3 text-sm text-[var(--ink-primary)]"
          >
            {errorMessage}
          </div>
        )}

        {lastResultInfo && !isBusy && (
          <div
            role="status"
            className="mt-4 flex items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-4 py-3 text-sm"
          >
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--inv-bg)] text-[var(--inv-ink)]">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <div>
                <p className="font-semibold text-[var(--ink-primary)]">
                  {t.exportModal.downloadedPrefix}{" "}
                  <span className="font-mono-tech">{lastResultInfo.filename}</span>
                </p>
                <p className="font-mono-tech text-xs text-[var(--ink-muted)]">
                  {lastResultInfo.width}×{lastResultInfo.height} · {formatBytes(lastResultInfo.sizeBytes)}
                </p>
              </div>
            </div>
          </div>
        )}

        {!isBusy && (
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {formats.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onStartExport(item.id)}
                  className={`pressable group flex flex-col items-start justify-between rounded-[var(--radius-card)] border p-4 text-left ${
                    item.featured
                      ? "border-[var(--border-strong)] bg-[var(--surface-subtle)]"
                      : "border-[var(--border-hairline)] bg-[var(--surface-page)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div className="w-full">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--surface-page)] text-[var(--ink-primary)]">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="font-mono-tech rounded-[var(--radius-chip)] border border-[var(--border-hairline)] bg-[var(--surface-page)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-secondary)]">
                        {item.badge}
                      </span>
                    </div>
                    <h3 className="mt-3 text-base font-bold text-[var(--ink-primary)]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                      {item.desc}
                    </p>
                  </div>
                  <div className="mt-4 flex w-full items-center justify-between border-t border-[var(--border-hairline)] pt-3">
                    <span className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                      {item.meta}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--ink-primary)]">
                      <MorphIcon iconKey="dl" reducedMotion={reducedMotion}>
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      </MorphIcon>
                      {t.exportModal.produceBtn}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
