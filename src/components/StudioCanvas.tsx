import { Crosshair, Move, Video } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import {
  ASPECT_RATIOS,
  canvasPointToSourceNormalized,
  type StageGeometry,
} from "../engine/layoutMath";
import { computeWebcamBounds, renderStudioFrame } from "../engine/sceneRenderer";
import { evaluateCameraAtTime } from "../engine/springCamera";
import type { ProjectState, SourceKind } from "../engine/types";
import { useI18n } from "../i18n/I18nContext";

interface StudioCanvasProps {
  project: ProjectState;
  sourceKind: SourceKind;
  playheadRef: React.MutableRefObject<number>;
  isPlaying: boolean;
  isRecording: boolean;
  countdownValue: number | null;
  focusPickMode: boolean;
  selectedZoomBlockId: string | null;
  videoElRef: React.MutableRefObject<HTMLVideoElement | null>;
  webcamVideoElRef: React.MutableRefObject<HTMLVideoElement | null>;
  customBgImage: HTMLImageElement | null;
  audioLevelReaderRef: React.MutableRefObject<() => number>;
  reducedMotion: boolean;
  onPickFocusTarget: (nx: number, ny: number) => void;
  onMoveWebcam: (nx: number, ny: number) => void;
  onRecordClickRipple: (nx: number, ny: number) => void;
  onDropVideoFile: (file: File) => void;
  onFpsSample?: (fps: number) => void;
}

export function StudioCanvas({
  project,
  sourceKind,
  playheadRef,
  isPlaying,
  isRecording,
  countdownValue,
  focusPickMode,
  selectedZoomBlockId,
  videoElRef,
  webcamVideoElRef,
  customBgImage,
  audioLevelReaderRef,
  reducedMotion,
  onPickFocusTarget,
  onMoveWebcam,
  onRecordClickRipple,
  onDropVideoFile,
  onFpsSample,
}: StudioCanvasProps) {
  const { t } = useI18n();
  const frameWrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lastGeometryRef = useRef<StageGeometry | null>(null);
  const draggingWebcamRef = useRef(false);
  const prevRectRef = useRef<DOMRect | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const aspectSpec = ASPECT_RATIOS[project.aspectRatio];
  const aspectRatioCss = `${aspectSpec.width} / ${aspectSpec.height}`;

  // FLIP animation whenever Aspect Ratio changes
  useLayoutEffect(() => {
    const el = frameWrapperRef.current;
    if (!el) return;
    const nextRect = el.getBoundingClientRect();
    const prevRect = prevRectRef.current;
    prevRectRef.current = nextRect;

    if (!prevRect || reducedMotion || prevRect.width === 0 || nextRect.width === 0) return;

    const dx = prevRect.left + prevRect.width / 2 - (nextRect.left + nextRect.width / 2);
    const dy = prevRect.top + prevRect.height / 2 - (nextRect.top + nextRect.height / 2);
    const sx = prevRect.width / nextRect.width;
    const sy = prevRect.height / nextRect.height;

    if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) {
      return;
    }

    el.animate(
      [
        { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})` },
        { transform: "translate3d(0px, 0px, 0) scale(1, 1)" },
      ],
      {
        duration: 420,
        easing: "cubic-bezier(0.23, 1, 0.32, 1)",
      },
    );
  }, [project.aspectRatio, reducedMotion]);

  // High-DPI 60 FPS Canvas render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let active = true;
    let framesInWindow = 0;
    let windowStart = performance.now();

    const drawOnce = () => {
      if (!active) return;

      const rect = canvas.getBoundingClientRect();
      if (rect.width > 4 && rect.height > 4) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const targetW = Math.round(rect.width * dpr);
        const targetH = Math.round(rect.height * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }

        const selectedBlock = selectedZoomBlockId
          ? project.timeline.zoomBlocks.find((b) => b.id === selectedZoomBlockId) ?? null
          : null;

        const focusReticle =
          focusPickMode && selectedBlock
            ? { x: selectedBlock.targetX, y: selectedBlock.targetY }
            : null;

        const audioLevel = audioLevelReaderRef.current ? audioLevelReaderRef.current() : 0;

        lastGeometryRef.current = renderStudioFrame({
          ctx,
          width: targetW,
          height: targetH,
          project,
          sourceKind,
          timeSec: playheadRef.current,
          videoEl: videoElRef.current,
          webcamVideoEl: webcamVideoElRef.current,
          customBgImage,
          audioLevel,
          reducedMotion,
          focusPickerTarget: focusReticle,
        });

        framesInWindow++;
        const now = performance.now();
        if (now - windowStart >= 650) {
          const fps = Math.min(60, Math.round((framesInWindow * 1000) / (now - windowStart)));
          onFpsSample?.(fps);
          framesInWindow = 0;
          windowStart = now;
        }
      }

      rafId = requestAnimationFrame(drawOnce);
    };

    rafId = requestAnimationFrame(drawOnce);
    return () => {
      active = false;
      cancelAnimationFrame(rafId);
    };
  }, [
    project,
    sourceKind,
    playheadRef,
    isPlaying,
    isRecording,
    focusPickMode,
    selectedZoomBlockId,
    videoElRef,
    webcamVideoElRef,
    customBgImage,
    audioLevelReaderRef,
    reducedMotion,
    onFpsSample,
  ]);

  const getCanvasPointer = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    return {
      cx: (e.clientX - rect.left) * scaleX,
      cy: (e.clientY - rect.top) * scaleY,
      canvasW: canvas.width,
      canvasH: canvas.height,
    };
  };

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPointer(e);
    const geom = lastGeometryRef.current;
    if (!pt || !geom) return;

    // 1. Check if pointer hit the Webcam Bubble for dragging
    if (project.webcam.enabled) {
      const wb = computeWebcamBounds(pt.canvasW, pt.canvasH, project.webcam);
      const dist = Math.hypot(pt.cx - wb.cx, pt.cy - wb.cy);
      if (dist <= wb.size * 0.56) {
        draggingWebcamRef.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }
    }

    // 2. Map click into source normalized space
    const cam = evaluateCameraAtTime(
      playheadRef.current,
      project.timeline.zoomBlocks,
      project.camera.springPreset,
      reducedMotion,
    );
    const mapped = canvasPointToSourceNormalized(
      pt.cx,
      pt.cy,
      geom.screenRect,
      cam.scale,
      cam.focusX,
      cam.focusY,
    );

    if (!mapped.inside) return;

    if (isRecording) {
      onRecordClickRipple(mapped.x, mapped.y);
      return;
    }

    if (focusPickMode || selectedZoomBlockId) {
      onPickFocusTarget(mapped.x, mapped.y);
    }
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!draggingWebcamRef.current) return;
    const pt = getCanvasPointer(e);
    if (!pt) return;
    const nx = Math.max(0.06, Math.min(0.94, pt.cx / Math.max(1, pt.canvasW)));
    const ny = Math.max(0.06, Math.min(0.94, pt.cy / Math.max(1, pt.canvasH)));
    onMoveWebcam(nx, ny);
  };

  const handlePointerUp = (e: PointerEvent<HTMLCanvasElement>) => {
    if (draggingWebcamRef.current) {
      draggingWebcamRef.current = false;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  return (
    <div
      className={`relative flex h-full w-full flex-col overflow-hidden p-2.5 sm:p-4 ${
        dragOver ? "ring-2 ring-[var(--accent-zoom)] ring-inset" : ""
      }`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file && (file.type.startsWith("video/") || /\.(mp4|webm|mov)$/i.test(file.name))) {
          onDropVideoFile(file);
        }
      }}
    >
      {/* Dedicated non-overlapping stage telemetry strip */}
      <div className="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono-tech inline-flex items-center gap-1.5 rounded-[var(--radius-chip)] border border-[var(--border-hairline)] bg-[var(--surface-page)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-secondary)]">
            {aspectSpec.width}×{aspectSpec.height}
          </span>
          {focusPickMode && (
            <span className="inline-flex items-center gap-1 rounded-[var(--radius-chip)] border border-[var(--accent-zoom)] bg-[var(--accent-zoom-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-primary)]">
              <Crosshair className="h-3 w-3" aria-hidden="true" />
              {t.studio.focusPickBanner}
            </span>
          )}
        </div>
        {project.webcam.enabled && !focusPickMode && (
          <span className="hidden items-center gap-1 rounded-[var(--radius-chip)] border border-[var(--border-hairline)] bg-[var(--surface-page)] px-2 py-0.5 text-[11px] text-[var(--ink-muted)] sm:inline-flex">
            <Move className="h-3 w-3" aria-hidden="true" />
            {t.studio.webcamDraggableHint}
          </span>
        )}
      </div>

      {/* Stage Frame Container with FLIP Aspect Ratio Transition */}
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <div
          ref={frameWrapperRef}
          className="relative flex max-h-full max-w-full items-center justify-center overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-hairline)] shadow-[var(--shadow-elevated)]"
          style={{
            aspectRatio: aspectRatioCss,
            height: project.aspectRatio === "9:16" ? "100%" : "auto",
            width: project.aspectRatio === "9:16" ? "auto" : "100%",
            maxHeight: "100%",
            maxWidth: "100%",
          }}
        >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          aria-label={t.studio.canvasAria}
          className={`block h-full w-full ${
            focusPickMode ? "cursor-crosshair" : "cursor-default"
          }`}
        />

        {/* Drag-and-Drop Overlay Hint */}
        {dragOver && (
          <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/70 text-white backdrop-blur-xs">
            <Video className="h-10 w-10" aria-hidden="true" />
            <p className="mt-2 text-base font-bold">{t.studio.dropOverlayTitle}</p>
            <p className="text-xs text-white/75">{t.studio.dropOverlaySubtitle}</p>
          </div>
        )}

        {/* Cinematic 3 - 2 - 1 Circular SVG Countdown Ring */}
        {countdownValue !== null && (
          <div
            role="status"
            aria-live="assertive"
            className="absolute inset-0 z-30 flex items-center justify-center bg-black/55 backdrop-blur-xs"
          >
            <div className="relative flex h-36 w-36 items-center justify-center">
              <svg className="h-36 w-36 -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="rgba(0,0,0,0.45)"
                  stroke="rgba(255,255,255,0.2)"
                  strokeWidth="5"
                />
                <circle
                  key={countdownValue}
                  cx="60"
                  cy="60"
                  r="52"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 52}
                  strokeDashoffset="0"
                >
                  {!reducedMotion && (
                    <animate
                      attributeName="stroke-dashoffset"
                      from="0"
                      to={String(2 * Math.PI * 52)}
                      dur="0.92s"
                      fill="freeze"
                    />
                  )}
                </circle>
              </svg>
              <span className="font-mono-tech absolute text-5xl font-extrabold text-white">
                {countdownValue}
              </span>
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  );
}
