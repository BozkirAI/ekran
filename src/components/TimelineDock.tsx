import {
  Pause,
  Play,
  Plus,
  Scissors,
  Sparkles,
  Trash2,
  Volume2,
  ZoomIn,
} from "lucide-react";
import { useRef, type PointerEvent } from "react";
import {
  MIN_TRIM_SPAN,
  formatTimecode,
  getEffectiveOutputDuration,
  updateZoomBlockBounds,
} from "../engine/timelineLogic";
import type { PlaybackSpeed, ProjectState, ZoomBlock } from "../engine/types";
import { useI18n } from "../i18n/I18nContext";
import { MorphIcon } from "./MorphIcon";

interface TimelineDockProps {
  project: ProjectState;
  isPlaying: boolean;
  liveFps: number;
  selectedZoomBlockId: string | null;
  playheadLineRef: React.RefObject<HTMLDivElement | null>;
  timecodeDisplayRef: React.RefObject<HTMLSpanElement | null>;
  trackSurfaceRef: React.RefObject<HTMLDivElement | null>;
  reducedMotion: boolean;
  onTogglePlay: () => void;
  onSeek: (timeSec: number) => void;
  onSelectZoomBlock: (id: string | null) => void;
  onAddZoomBlock: (atSec?: number) => void;
  onAddMiddleCut: () => void;
  onRemoveCut: (cutId: string) => void;
  onChangeSpeed: (speed: PlaybackSpeed) => void;
  onUpdateZoomBlocks: (nextBlocks: ZoomBlock[], commit?: boolean) => void;
  onUpdateTrim: (trimStart: number, trimEnd: number, commit?: boolean) => void;
}

const SPEEDS: PlaybackSpeed[] = [1, 1.25, 1.5, 2];

export function TimelineDock({
  project,
  isPlaying,
  liveFps,
  selectedZoomBlockId,
  playheadLineRef,
  timecodeDisplayRef,
  trackSurfaceRef,
  reducedMotion,
  onTogglePlay,
  onSeek,
  onSelectZoomBlock,
  onAddZoomBlock,
  onAddMiddleCut,
  onRemoveCut,
  onChangeSpeed,
  onUpdateZoomBlocks,
  onUpdateTrim,
}: TimelineDockProps) {
  const { t } = useI18n();
  const duration = Math.max(0.5, project.timeline.durationSec);
  const effectiveDuration = getEffectiveOutputDuration(project.timeline);

  const dragStateRef = useRef<{
    kind: "scrub" | "trim-start" | "trim-end" | "zoom-move" | "zoom-left" | "zoom-right";
    blockId?: string;
    originClientX: number;
    origStart: number;
    origEnd: number;
  } | null>(null);

  const clientXToTime = (clientX: number): number => {
    const surface = trackSurfaceRef.current;
    if (!surface) return 0;
    const rect = surface.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    return ratio * duration;
  };

  const handleRulerPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    dragStateRef.current = {
      kind: "scrub",
      originClientX: e.clientX,
      origStart: 0,
      origEnd: 0,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    onSeek(clientXToTime(e.clientX));
  };

  const handleTrackPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag) return;
    const surface = trackSurfaceRef.current;
    if (!surface) return;
    const width = Math.max(1, surface.getBoundingClientRect().width);
    const deltaSec = ((e.clientX - drag.originClientX) / width) * duration;

    if (drag.kind === "scrub") {
      onSeek(clientXToTime(e.clientX));
    } else if (drag.kind === "trim-start") {
      const nextStart = Math.max(
        0,
        Math.min(project.timeline.trimEndSec - MIN_TRIM_SPAN, drag.origStart + deltaSec),
      );
      onUpdateTrim(Math.round(nextStart * 100) / 100, project.timeline.trimEndSec, false);
    } else if (drag.kind === "trim-end") {
      const nextEnd = Math.min(
        duration,
        Math.max(project.timeline.trimStartSec + MIN_TRIM_SPAN, drag.origEnd + deltaSec),
      );
      onUpdateTrim(project.timeline.trimStartSec, Math.round(nextEnd * 100) / 100, false);
    } else if (drag.blockId) {
      let nextStart = drag.origStart;
      let nextEnd = drag.origEnd;
      if (drag.kind === "zoom-move") {
        const span = drag.origEnd - drag.origStart;
        nextStart = drag.origStart + deltaSec;
        nextEnd = nextStart + span;
      } else if (drag.kind === "zoom-left") {
        nextStart = drag.origStart + deltaSec;
      } else if (drag.kind === "zoom-right") {
        nextEnd = drag.origEnd + deltaSec;
      }
      const updated = updateZoomBlockBounds(
        project.timeline.zoomBlocks,
        drag.blockId,
        nextStart,
        nextEnd,
        duration,
      );
      onUpdateZoomBlocks(updated, false);
    }
  };

  const handleTrackPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current) return;
    const finished = dragStateRef.current;
    dragStateRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (finished.kind === "trim-start" || finished.kind === "trim-end") {
      onUpdateTrim(project.timeline.trimStartSec, project.timeline.trimEndSec, true);
    } else if (finished.blockId) {
      onUpdateZoomBlocks(project.timeline.zoomBlocks, true);
    }
  };

  const trimLeftPct = (project.timeline.trimStartSec / duration) * 100;
  const trimWidthPct = ((project.timeline.trimEndSec - project.timeline.trimStartSec) / duration) * 100;

  const tickCount = Math.min(10, Math.max(4, Math.ceil(duration)));
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => (i / tickCount) * duration);

  return (
    <section
      aria-label={t.timeline.sectionAria}
      className="flex shrink-0 flex-col border-t border-[var(--border-hairline)] bg-[var(--surface-page)]"
    >
      {/* Transport & Quick Timeline Actions Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-3 py-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? t.timeline.pauseAria : t.timeline.playAria}
            className="pressable inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] bg-[var(--inv-bg)] text-[var(--inv-ink)]"
          >
            <MorphIcon iconKey={isPlaying ? "pause" : "play"} reducedMotion={reducedMotion}>
              {isPlaying ? (
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5 translate-x-[0.5px]" aria-hidden="true" />
              )}
            </MorphIcon>
          </button>

          <div className="font-mono-tech flex items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs">
            <span ref={timecodeDisplayRef} className="font-bold text-[var(--ink-primary)]">
              {formatTimecode(project.timeline.trimStartSec)}
            </span>
            <span className="text-[var(--ink-muted)]">/</span>
            <span className="text-[var(--ink-secondary)]">{formatTimecode(duration)}</span>
          </div>

          <span
            title={t.timeline.fpsTitle}
            className="font-mono-tech hidden rounded-[var(--radius-chip)] border border-[var(--border-hairline)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-muted)] sm:inline-block"
          >
            {liveFps} FPS
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onAddZoomBlock()}
            className="pressable inline-flex items-center gap-1 rounded-[var(--radius-control)] border border-[var(--accent-zoom)] bg-[var(--accent-zoom-soft)] px-2.5 py-1 text-xs font-bold text-[var(--ink-primary)]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {t.timeline.addZoomBtn}
          </button>

          <button
            type="button"
            onClick={onAddMiddleCut}
            className="pressable inline-flex items-center gap-1 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
            title={t.timeline.addCutTitle}
          >
            <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
            {t.timeline.addCutBtn}
          </button>

          {/* Playback Speed selector */}
          <div
            role="group"
            aria-label={t.timeline.speedGroupAria}
            className="inline-flex items-center rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-0.5"
          >
            {SPEEDS.map((spd) => {
              const active = project.timeline.speed === spd;
              return (
                <button
                  key={spd}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeSpeed(spd)}
                  className={`font-mono-tech rounded-[var(--radius-chip)] px-1.5 py-0.5 text-[11px] font-bold transition-colors ${
                    active
                      ? "bg-[var(--inv-bg)] text-[var(--inv-ink)]"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {spd}×
                </button>
              );
            })}
          </div>

          <span className="font-mono-tech hidden text-[11px] text-[var(--ink-muted)] md:inline">
            {t.timeline.outputLabel} {effectiveDuration.toFixed(1)} {t.timeline.secUnit}
          </span>
        </div>
      </div>

      {/* Multi-Track Lanes */}
      <div className="flex overflow-x-auto">
        {/* Left Track Labels */}
        <div className="hidden w-32 shrink-0 flex-col border-r border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[11px] font-semibold text-[var(--ink-secondary)] sm:flex">
          <div className="flex h-6 items-center border-b border-[var(--border-hairline)] px-2.5 font-mono-tech text-[10px] text-[var(--ink-muted)]">
            {t.timeline.tracks.time}
          </div>
          <div className="flex h-9 items-center gap-1.5 border-b border-[var(--border-hairline)] px-2.5">
            <Scissors className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{t.timeline.tracks.videoTrim}</span>
          </div>
          <div className="flex h-10 items-center gap-1.5 border-b border-[var(--border-hairline)] px-2.5">
            <ZoomIn className="h-3 w-3 shrink-0 text-[var(--accent-zoom)]" aria-hidden="true" />
            <span className="truncate">{t.timeline.tracks.cameraZoom}</span>
          </div>
          <div className="flex h-7 items-center gap-1.5 border-b border-[var(--border-hairline)] px-2.5">
            <Sparkles className="h-3 w-3 shrink-0 text-[var(--accent-copper)]" aria-hidden="true" />
            <span className="truncate">{t.timeline.tracks.hudClick}</span>
          </div>
          <div className="flex h-8 items-center gap-1.5 px-2.5">
            <Volume2 className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{t.timeline.tracks.audioWave}</span>
          </div>
        </div>

        {/* Interactive Multi-Track Canvas Surface */}
        <div
          ref={trackSurfaceRef}
          onPointerMove={handleTrackPointerMove}
          onPointerUp={handleTrackPointerUp}
          onPointerCancel={handleTrackPointerUp}
          className="relative min-w-[460px] flex-1 select-none"
        >
          {/* GPU-Composited Playhead (driven directly by translate3d via ref — ZERO React rerenders) */}
          <div
            ref={playheadLineRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 bottom-0 left-0 z-30 w-[2px] bg-[var(--accent-rec)] will-change-transform"
            style={{ transform: "translate3d(0px, 0, 0)" }}
          >
            <div className="absolute -top-0.5 -left-[5px] h-2.5 w-3 rounded-b-sm bg-[var(--accent-rec)]" />
          </div>

          {/* Ruler */}
          <div
            onPointerDown={handleRulerPointerDown}
            className="relative flex h-6 cursor-ew-resize items-end justify-between border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1"
          >
            {ticks.map((tSec, idx) => (
              <span
                key={idx}
                className="font-mono-tech text-[10px] leading-none text-[var(--ink-muted)]"
              >
                {tSec.toFixed(1)}s
              </span>
            ))}
          </div>

          {/* Track 1: Video Clip & Trim / Middle Cuts */}
          <div className="relative h-9 border-b border-[var(--border-hairline)] bg-[var(--surface-page)]">
            {/* Dimmed trimmed-out areas */}
            <div
              className="pointer-events-none absolute inset-y-0 left-0 bg-black/10 dark:bg-white/5"
              style={{ width: `${trimLeftPct}%` }}
            />
            <div
              className="pointer-events-none absolute inset-y-0 right-0 bg-black/10 dark:bg-white/5"
              style={{ width: `${Math.max(0, 100 - trimLeftPct - trimWidthPct)}%` }}
            />

            {/* Active clip span */}
            <div
              className="absolute inset-y-1 rounded-[var(--radius-chip)] border border-[var(--border-strong)] bg-[var(--surface-subtle)]"
              style={{
                left: `${trimLeftPct}%`,
                width: `${trimWidthPct}%`,
              }}
            >
              {/* Left Trim Handle */}
              <div
                role="slider"
                aria-label={t.timeline.trimStartAria}
                aria-valuemin={0}
                aria-valuemax={duration}
                aria-valuenow={project.timeline.trimStartSec}
                tabIndex={0}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  dragStateRef.current = {
                    kind: "trim-start",
                    originClientX: e.clientX,
                    origStart: project.timeline.trimStartSec,
                    origEnd: project.timeline.trimEndSec,
                  };
                  trackSurfaceRef.current?.setPointerCapture(e.pointerId);
                }}
                className="absolute inset-y-0 left-0 flex w-2.5 cursor-ew-resize items-center justify-center rounded-l-[var(--radius-chip)] bg-[var(--inv-bg)]"
              >
                <span className="h-3 w-0.5 rounded-full bg-[var(--inv-ink)]" />
              </div>

              <div className="pointer-events-none flex h-full items-center justify-between px-4 text-[11px] font-semibold text-[var(--ink-secondary)]">
                <span className="truncate">{project.name}</span>
                <span className="font-mono-tech text-[10px] text-[var(--ink-muted)]">
                  {project.timeline.speed}×
                </span>
              </div>

              {/* Right Trim Handle */}
              <div
                role="slider"
                aria-label={t.timeline.trimEndAria}
                aria-valuemin={0}
                aria-valuemax={duration}
                aria-valuenow={project.timeline.trimEndSec}
                tabIndex={0}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  dragStateRef.current = {
                    kind: "trim-end",
                    originClientX: e.clientX,
                    origStart: project.timeline.trimStartSec,
                    origEnd: project.timeline.trimEndSec,
                  };
                  trackSurfaceRef.current?.setPointerCapture(e.pointerId);
                }}
                className="absolute inset-y-0 right-0 flex w-2.5 cursor-ew-resize items-center justify-center rounded-r-[var(--radius-chip)] bg-[var(--inv-bg)]"
              >
                <span className="h-3 w-0.5 rounded-full bg-[var(--inv-ink)]" />
              </div>
            </div>

            {/* Excluded Middle Cuts */}
            {project.timeline.cuts.map((cut) => {
              const cLeft = (cut.startSec / duration) * 100;
              const cWidth = ((cut.endSec - cut.startSec) / duration) * 100;
              return (
                <div
                  key={cut.id}
                  style={{ left: `${cLeft}%`, width: `${cWidth}%` }}
                  className="absolute inset-y-1 z-10 flex items-center justify-center rounded-[4px] border border-dashed border-[var(--accent-rec)] bg-[var(--accent-rec-soft)]"
                  title={t.timeline.cutTooltip}
                >
                  <button
                    type="button"
                    aria-label={t.timeline.removeCutAria}
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveCut(cut.id);
                    }}
                    className="rounded bg-[var(--surface-page)] p-0.5 text-[var(--accent-rec)] shadow-xs"
                  >
                    <Trash2 className="h-2.5 w-2.5" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Track 2: Blue / Copper Camera Zoom Blocks */}
          <div
            onDoubleClick={(e) => {
              onAddZoomBlock(clientXToTime(e.clientX));
            }}
            className="relative h-10 border-b border-[var(--border-hairline)] bg-[var(--surface-page)]"
            title={t.timeline.zoomTrackTooltip}
          >
            {project.timeline.zoomBlocks.map((block) => {
              const leftPct = (block.startSec / duration) * 100;
              const widthPct = ((block.endSec - block.startSec) / duration) * 100;
              const selected = block.id === selectedZoomBlockId;
              const isCopper = block.tone === "copper";

              return (
                <div
                  key={block.id}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onSelectZoomBlock(block.id);
                    dragStateRef.current = {
                      kind: "zoom-move",
                      blockId: block.id,
                      originClientX: e.clientX,
                      origStart: block.startSec,
                      origEnd: block.endSec,
                    };
                    trackSurfaceRef.current?.setPointerCapture(e.pointerId);
                  }}
                  style={{
                    left: `${leftPct}%`,
                    width: `${widthPct}%`,
                    backgroundColor: isCopper
                      ? "var(--accent-copper-soft)"
                      : "var(--accent-zoom-soft)",
                    borderColor: isCopper ? "var(--accent-copper)" : "var(--accent-zoom)",
                  }}
                  className={`zoom-block-enter absolute inset-y-1 flex cursor-grab items-center justify-between rounded-[var(--radius-chip)] border px-2 active:cursor-grabbing ${
                    selected ? "ring-2 ring-[var(--border-strong)]" : ""
                  }`}
                >
                  {/* Left stretch handle */}
                  <div
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onSelectZoomBlock(block.id);
                      dragStateRef.current = {
                        kind: "zoom-left",
                        blockId: block.id,
                        originClientX: e.clientX,
                        origStart: block.startSec,
                        origEnd: block.endSec,
                      };
                      trackSurfaceRef.current?.setPointerCapture(e.pointerId);
                    }}
                    className="absolute inset-y-0 left-0 w-2 cursor-ew-resize rounded-l-[var(--radius-chip)] hover:bg-black/15"
                  />

                  <span className="font-mono-tech truncate text-[11px] font-bold text-[var(--ink-primary)]">
                    {block.scale.toFixed(1)}× {block.label ? `· ${block.label}` : ""}
                  </span>

                  {/* Right stretch handle */}
                  <div
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onSelectZoomBlock(block.id);
                      dragStateRef.current = {
                        kind: "zoom-right",
                        blockId: block.id,
                        originClientX: e.clientX,
                        origStart: block.startSec,
                        origEnd: block.endSec,
                      };
                      trackSurfaceRef.current?.setPointerCapture(e.pointerId);
                    }}
                    className="absolute inset-y-0 right-0 w-2 cursor-ew-resize rounded-r-[var(--radius-chip)] hover:bg-black/15"
                  />
                </div>
              );
            })}
          </div>

          {/* Track 3: Keystroke HUD & Click Ripples */}
          <div className="relative h-7 border-b border-[var(--border-hairline)] bg-[var(--surface-page)]">
            {project.timeline.keystrokes.map((k) => {
              const leftPct = (k.startSec / duration) * 100;
              const widthPct = Math.max(4, ((k.endSec - k.startSec) / duration) * 100);
              return (
                <div
                  key={k.id}
                  style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                  className="font-mono-tech absolute inset-y-1 flex items-center truncate rounded-[4px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-1.5 text-[10px] font-semibold text-[var(--ink-primary)]"
                  title={`${k.keys} · ${k.caption}`}
                >
                  {k.keys}
                </div>
              );
            })}
            {project.timeline.clickEvents.map((click) => {
              const leftPct = (click.timeSec / duration) * 100;
              return (
                <span
                  key={click.id}
                  style={{ left: `${leftPct}%`, backgroundColor: click.color || "var(--accent-zoom)" }}
                  title={`${t.timeline.clickPinPrefix} · ${formatTimecode(click.timeSec)}`}
                  className="pointer-events-none absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[1px]"
                />
              );
            })}
          </div>

          {/* Track 4: Audio Waveform Peaks */}
          <div
            onPointerDown={handleRulerPointerDown}
            className="flex h-8 cursor-ew-resize items-center gap-[2px] bg-[var(--surface-page)] px-1"
          >
            {project.audio.waveformPeaks.map((amp, i) => {
              const tAtBar = (i / Math.max(1, project.audio.waveformPeaks.length)) * duration;
              const inTrim =
                tAtBar >= project.timeline.trimStartSec && tAtBar <= project.timeline.trimEndSec;
              return (
                <span
                  key={i}
                  className="flex-1 rounded-full"
                  style={{
                    height: `${Math.max(14, Math.round(amp * 92))}%`,
                    backgroundColor: inTrim ? "var(--ink-secondary)" : "var(--border-hairline)",
                    opacity: inTrim ? 0.65 : 0.35,
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
