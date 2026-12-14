import {
  ArrowLeft,
  Circle,
  Cpu,
  Download,
  Redo2,
  Sparkles,
  Square,
  Undo2,
  Upload,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import { BrandLockup } from "./components/BrandLockup";
import { ExportModal } from "./components/ExportModal";
import { InspectorPanel, type InspectorTabId } from "./components/InspectorPanel";
import { LandingView } from "./components/LandingView";
import { MorphIcon } from "./components/MorphIcon";
import { SpringSegmentedControl } from "./components/SpringSegmentedControl";
import { StudioCanvas } from "./components/StudioCanvas";
import { applyThemePresetToDom, ThemeRippleToggle } from "./components/ThemeRippleToggle";
import { TimelineDock } from "./components/TimelineDock";
import { createDemoProject } from "./engine/demoScene";
import { ASPECT_RATIOS, ASPECT_RATIO_ORDER } from "./engine/layoutMath";
import {
  extractAudioWaveform,
  startScreenCaptureSession,
  type ActiveRecordingSession,
} from "./engine/recorder";
import {
  deleteTemplate,
  deserializeProject,
  loadActiveProjectLocal,
  loadTemplates,
  saveActiveProjectLocal,
  saveTemplate,
  serializeProject,
} from "./engine/storage";
import {
  createZoomBlockAt,
  formatTimecode,
  skipCutIfNeeded,
  suggestZoomBlocksFromClicks,
} from "./engine/timelineLogic";
import type {
  AspectRatioId,
  ExportFormat,
  ExportProgress,
  PlaybackSpeed,
  ProjectState,
  SourceKind,
  StudioTemplate,
  ThemePreset,
  ZoomBlock,
} from "./engine/types";
import { runStudioExport, triggerBlobDownload } from "./engine/videoExporter";

type ViewMode = "landing" | "studio";

function readInitialTheme(): ThemePreset {
  try {
    const saved = localStorage.getItem("bozkiredu-ekran-theme");
    if (saved === "bw-light" || saved === "bw-dark" || saved === "paper" || saved === "midnight") {
      return saved;
    }
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "bw-dark" : "bw-light";
  } catch {
    return "bw-light";
  }
}

function readInitialLowRam(): boolean {
  try {
    return localStorage.getItem("bozkiredu-ekran-lowram") === "1";
  } catch {
    return false;
  }
}

export function App() {
  const [viewMode, setViewMode] = useState<ViewMode>(() =>
    window.location.hash === "#studio" ? "studio" : "landing",
  );
  const [themePreset, setThemePreset] = useState<ThemePreset>(readInitialTheme);
  const [lowRamMode, setLowRamMode] = useState<boolean>(readInitialLowRam);
  const [osReducedMotion, setOsReducedMotion] = useState<boolean>(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );

  const reducedMotion = lowRamMode || osReducedMotion;

  // Project + Undo/Redo history stacks
  const [project, setProject] = useState<ProjectState>(
    () => loadActiveProjectLocal() ?? createDemoProject(),
  );
  const [undoStack, setUndoStack] = useState<ProjectState[]>([]);
  const [redoStack, setRedoStack] = useState<ProjectState[]>([]);

  const [sourceKind, setSourceKind] = useState<SourceKind>("demo");
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [liveFps, setLiveFps] = useState<number>(60);
  const [inspectorTab, setInspectorTab] = useState<InspectorTabId>("background");
  const [selectedZoomBlockId, setSelectedZoomBlockId] = useState<string | null>(
    () => project.timeline.zoomBlocks[0]?.id ?? null,
  );
  const [focusPickMode, setFocusPickMode] = useState<boolean>(false);

  // Live capture & media refs
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [countdownValue, setCountdownValue] = useState<number | null>(null);
  const [hasLiveWebcam, setHasLiveWebcam] = useState<boolean>(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Export modal state
  const [exportOpen, setExportOpen] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [lastExportInfo, setLastExportInfo] = useState<{
    filename: string;
    sizeBytes: number;
    width: number;
    height: number;
  } | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);

  // Templates (IndexedDB + localStorage)
  const [templates, setTemplates] = useState<StudioTemplate[]>([]);

  // Imperative refs for zero-rerender 60 FPS playback & playhead transform
  const playheadRef = useRef<number>(project.timeline.trimStartSec);
  const playheadLineRef = useRef<HTMLDivElement | null>(null);
  const timecodeDisplayRef = useRef<HTMLSpanElement | null>(null);
  const trackSurfaceRef = useRef<HTMLDivElement | null>(null);

  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const webcamVideoElRef = useRef<HTMLVideoElement | null>(null);
  const mediaObjectUrlRef = useRef<string | null>(null);
  const recordingSessionRef = useRef<ActiveRecordingSession | null>(null);
  const standaloneWebcamRef = useRef<MediaStream | null>(null);
  const audioLevelReaderRef = useRef<() => number>(() => 0);
  const recordingStartWallRef = useRef<number>(0);

  const importFileInputRef = useRef<HTMLInputElement>(null);
  const [customBgImage, setCustomBgImage] = useState<HTMLImageElement | null>(null);

  // Dismiss zero-flash boot curtain smoothly after mount
  useEffect(() => {
    const curtain = document.getElementById("boot-curtain");
    if (!curtain) return;
    const delay = reducedMotion ? 0 : 280;
    const timer = window.setTimeout(() => {
      curtain.dataset.ready = "true";
    }, delay);
    return () => window.clearTimeout(timer);
  }, [reducedMotion]);

  // Listen to OS reduced-motion preference changes
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e: MediaQueryListEvent) => setOsReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Load templates from IndexedDB + localStorage
  useEffect(() => {
    loadTemplates().then(setTemplates).catch(() => {});
  }, []);

  // Autosave active project to localStorage (debounced)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveActiveProjectLocal(project);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [project]);

  // Load custom background image into HTMLImageElement for Canvas2D
  useEffect(() => {
    const dataUrl = project.background.customImageDataUrl;
    if (!dataUrl) {
      setCustomBgImage(null);
      return;
    }
    const img = new Image();
    img.onload = () => setCustomBgImage(img);
    img.src = dataUrl;
  }, [project.background.customImageDataUrl]);

  // Auto-hide transient status notice
  useEffect(() => {
    if (!statusNotice) return;
    const t = window.setTimeout(() => setStatusNotice(null), 4200);
    return () => window.clearTimeout(t);
  }, [statusNotice]);

  // Sync Low-RAM attribute on root
  const handleToggleLowRam = useCallback(() => {
    setLowRamMode((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.dataset.animations = "off";
        document.documentElement.dataset.effects = "off";
      } else {
        delete document.documentElement.dataset.animations;
        delete document.documentElement.dataset.effects;
      }
      try {
        localStorage.setItem("bozkiredu-ekran-lowram", next ? "1" : "0");
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const handleSelectTheme = useCallback((next: ThemePreset) => {
    applyThemePresetToDom(next);
    setThemePreset(next);
  }, []);

  // Project updater with optional undo history commit
  const updateProject = useCallback(
    (updater: (prev: ProjectState) => ProjectState, recordHistory = true) => {
      setProject((prev) => {
        const next = updater(prev);
        if (next === prev) return prev;
        if (recordHistory) {
          setUndoStack((stack) => [...stack.slice(-29), prev]);
          setRedoStack([]);
        }
        return { ...next, updatedAt: new Date().toISOString() };
      });
    },
    [],
  );

  const handleUndo = useCallback(() => {
    setUndoStack((stack) => {
      if (stack.length === 0) return stack;
      const previous = stack[stack.length - 1];
      setProject((current) => {
        setRedoStack((r) => [...r.slice(-29), current]);
        return previous;
      });
      return stack.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setRedoStack((stack) => {
      if (stack.length === 0) return stack;
      const nextProj = stack[stack.length - 1];
      setProject((current) => {
        setUndoStack((u) => [...u.slice(-29), current]);
        return nextProj;
      });
      return stack.slice(0, -1);
    });
  }, []);

  // Directly position the timeline playhead line + timecode text via DOM refs (ZERO React rerenders!)
  const syncPlayheadDom = useCallback((timeSec: number, durationSec: number) => {
    const line = playheadLineRef.current;
    const surface = trackSurfaceRef.current;
    if (line && surface) {
      const w = surface.clientWidth;
      const px = (Math.max(0, Math.min(durationSec, timeSec)) / Math.max(0.1, durationSec)) * w;
      line.style.transform = `translate3d(${px.toFixed(1)}px, 0, 0)`;
    }
    const tc = timecodeDisplayRef.current;
    if (tc) {
      tc.textContent = formatTimecode(timeSec);
    }
  }, []);

  // Main 60 FPS Playhead advancement loop (completely decoupled from React state!)
  useEffect(() => {
    if (viewMode !== "studio") return;

    let rafId = 0;
    let lastNow = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.1, (now - lastNow) / 1000);
      lastNow = now;

      const tl = project.timeline;
      const duration = Math.max(0.5, tl.durationSec);

      if (isRecording) {
        const elapsed = (now - recordingStartWallRef.current) / 1000;
        playheadRef.current = elapsed;
        syncPlayheadDom(elapsed, Math.max(duration, elapsed));
      } else if (isPlaying) {
        let nextT = playheadRef.current + dt * tl.speed;
        nextT = skipCutIfNeeded(tl, nextT);

        if (nextT >= tl.trimEndSec || nextT < tl.trimStartSec) {
          nextT = tl.trimStartSec;
        }
        playheadRef.current = nextT;

        // Keep HTMLVideoElement synchronized when playing recorded/imported clips
        if (sourceKind !== "demo" && videoElRef.current && videoElRef.current.readyState >= 2) {
          const vid = videoElRef.current;
          if (Math.abs(vid.currentTime - nextT) > 0.14) {
            vid.currentTime = nextT;
          }
          if (vid.paused) {
            vid.playbackRate = tl.speed;
            vid.play().catch(() => {});
          }
        }
        syncPlayheadDom(nextT, duration);
      } else {
        if (sourceKind !== "demo" && videoElRef.current && !videoElRef.current.paused) {
          videoElRef.current.pause();
        }
        syncPlayheadDom(playheadRef.current, duration);
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [viewMode, isPlaying, isRecording, project.timeline, sourceKind, syncPlayheadDom]);

  // Keyboard shortcuts inside Studio (Space = Play/Pause, Ctrl+Z = Undo, Ctrl+Shift+Z = Redo)
  useEffect(() => {
    if (viewMode !== "studio") return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (e.code === "Space" && !exportOpen && countdownValue === null) {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [viewMode, exportOpen, countdownValue, handleUndo, handleRedo]);

  const handleSeek = useCallback(
    (timeSec: number) => {
      const clamped = Math.max(0, Math.min(project.timeline.durationSec, timeSec));
      playheadRef.current = clamped;
      if (sourceKind !== "demo" && videoElRef.current && videoElRef.current.readyState >= 1) {
        videoElRef.current.currentTime = clamped;
      }
      syncPlayheadDom(clamped, project.timeline.durationSec);
    },
    [project.timeline.durationSec, sourceKind, syncPlayheadDom],
  );

  // Load an existing MP4 / WebM video file directly into the Studio engine
  const handleImportVideoFile = useCallback(
    async (file: File) => {
      try {
        if (mediaObjectUrlRef.current) {
          URL.revokeObjectURL(mediaObjectUrlRef.current);
        }
        const url = URL.createObjectURL(file);
        mediaObjectUrlRef.current = url;

        const vid = videoElRef.current;
        if (!vid) return;
        vid.srcObject = null;
        vid.src = url;
        vid.muted = false;
        vid.load();

        const durationSec = await new Promise<number>((resolve) => {
          const onMeta = () => {
            const d = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : 10;
            resolve(Math.min(600, Math.max(0.5, d)));
          };
          vid.addEventListener("loadedmetadata", onMeta, { once: true });
          setTimeout(() => resolve(10), 2500);
        });

        const peaks = await extractAudioWaveform(file, 96);
        const cleanName = file.name.replace(/\.[^.]+$/, "");

        setSourceKind("imported");
        setViewMode("studio");
        window.location.hash = "#studio";
        playheadRef.current = 0;

        updateProject(
          (prev) => ({
            ...prev,
            name: cleanName || "İçe Aktarılan Kayıt",
            audio: { ...prev.audio, waveformPeaks: peaks },
            timeline: {
              ...prev.timeline,
              durationSec: Math.round(durationSec * 100) / 100,
              trimStartSec: 0,
              trimEndSec: Math.round(durationSec * 100) / 100,
              cuts: [],
              zoomBlocks: [],
              clickEvents: [],
              keystrokes: [],
            },
          }),
          true,
        );
        setSelectedZoomBlockId(null);
        setIsPlaying(true);
        setStatusNotice(`"${file.name}" tarayıcıya yüklendi — sıfır sunucu aktarımı.`);
      } catch {
        setStatusNotice("Video dosyası okunamadı. Geçerli bir .mp4 veya .webm dosyası seçin.");
      }
    },
    [updateProject],
  );

  const handleLoadDemoScene = useCallback(
    (aspectOverride?: AspectRatioId, wallpaperOverride?: string) => {
      if (videoElRef.current) {
        videoElRef.current.pause();
        videoElRef.current.srcObject = null;
        videoElRef.current.removeAttribute("src");
      }
      const demo = createDemoProject();
      if (aspectOverride) demo.aspectRatio = aspectOverride;
      if (wallpaperOverride) demo.background.wallpaperId = wallpaperOverride;

      setSourceKind("demo");
      setProject(demo);
      setUndoStack([]);
      setRedoStack([]);
      setSelectedZoomBlockId(demo.timeline.zoomBlocks[0]?.id ?? null);
      playheadRef.current = 0;
      setIsPlaying(true);
      setViewMode("studio");
      window.location.hash = "#studio";
    },
    [],
  );

  // Stop active screen recording and load recorded blob directly into Timeline for editing
  const handleStopRecording = useCallback(async () => {
    const session = recordingSessionRef.current;
    if (!session) return;
    recordingSessionRef.current = null;
    audioLevelReaderRef.current = () => 0;

    setIsRecording(false);
    setHasLiveWebcam(false);

    const { blob, durationSec } = await session.stop();
    if (mediaObjectUrlRef.current) {
      URL.revokeObjectURL(mediaObjectUrlRef.current);
    }
    const url = URL.createObjectURL(blob);
    mediaObjectUrlRef.current = url;

    if (videoElRef.current) {
      videoElRef.current.srcObject = null;
      videoElRef.current.src = url;
      videoElRef.current.load();
    }
    if (webcamVideoElRef.current) {
      webcamVideoElRef.current.srcObject = null;
    }

    const peaks = await extractAudioWaveform(blob, 96);
    const roundedDur = Math.max(0.6, Math.round(durationSec * 100) / 100);

    setSourceKind("recording");
    playheadRef.current = 0;
    setIsPlaying(true);

    updateProject(
      (prev) => ({
        ...prev,
        name: `Ekran Kaydı ${new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}`,
        audio: { ...prev.audio, waveformPeaks: peaks },
        timeline: {
          ...prev.timeline,
          durationSec: roundedDur,
          trimStartSec: 0,
          trimEndSec: roundedDur,
          cuts: [],
        },
      }),
      true,
    );
    setStatusNotice(`Kayıt tamamlandı (${roundedDur.toFixed(1)} sn). Zoom ve çerçeve düzenlemeye hazır.`);
  }, [updateProject]);

  // Start Screen Recording with cinematic 3 - 2 - 1 SVG Countdown
  const handleStartRecording = useCallback(async () => {
    if (isRecording) {
      await handleStopRecording();
      return;
    }

    setViewMode("studio");
    window.location.hash = "#studio";
    setIsPlaying(false);

    try {
      const session = await startScreenCaptureSession({
        includeMic: project.audio.micEnabled,
        includeSystemAudio: project.audio.systemAudioEnabled,
        includeWebcam: project.webcam.enabled,
        onStopUnexpected: () => {
          handleStopRecording();
        },
      });

      // Attach live streams to preview video elements immediately
      if (videoElRef.current) {
        videoElRef.current.src = "";
        videoElRef.current.srcObject = session.screenStream;
        videoElRef.current.muted = true;
        await videoElRef.current.play().catch(() => {});
      }
      if (session.webcamStream && webcamVideoElRef.current) {
        webcamVideoElRef.current.srcObject = session.webcamStream;
        webcamVideoElRef.current.muted = true;
        await webcamVideoElRef.current.play().catch(() => {});
        setHasLiveWebcam(true);
      }

      setSourceKind("recording");
      recordingSessionRef.current = session;
      audioLevelReaderRef.current = session.audioLevelReader;

      // Cinematic 3 - 2 - 1 countdown (instant in Low-RAM / reduced-motion mode)
      if (!reducedMotion) {
        for (const n of [3, 2, 1]) {
          setCountdownValue(n);
          await new Promise((r) => setTimeout(r, 920));
        }
      }
      setCountdownValue(null);

      // Clear previous click events for fresh auto-zoom tracking
      updateProject(
        (prev) => ({
          ...prev,
          timeline: { ...prev.timeline, clickEvents: [], zoomBlocks: [] },
        }),
        false,
      );

      recordingStartWallRef.current = performance.now();
      playheadRef.current = 0;
      setIsRecording(true);
      setStatusNotice("Canlı kayıt başladı. Sahneye tıklayarak akıllı odak noktaları işaretleyebilirsiniz.");
    } catch (err) {
      setCountdownValue(null);
      const msg =
        err instanceof Error && err.name === "NotAllowedError"
          ? "Ekran paylaşımı izni iptal edildi. Hazır demo sahnesiyle çalışmaya devam edebilirsiniz."
          : err instanceof Error
            ? err.message
            : "Ekran kaydı başlatılamadı.";
      setStatusNotice(msg);
    }
  }, [
    isRecording,
    handleStopRecording,
    project.audio.micEnabled,
    project.audio.systemAudioEnabled,
    project.webcam.enabled,
    reducedMotion,
    updateProject,
  ]);

  // Toggle standalone live webcam preview (getUserMedia)
  const handleToggleLiveWebcamPreview = useCallback(async () => {
    if (standaloneWebcamRef.current) {
      standaloneWebcamRef.current.getTracks().forEach((t) => t.stop());
      standaloneWebcamRef.current = null;
      if (webcamVideoElRef.current) webcamVideoElRef.current.srcObject = null;
      setHasLiveWebcam(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 640 }, facingMode: "user" },
        audio: false,
      });
      standaloneWebcamRef.current = stream;
      if (webcamVideoElRef.current) {
        webcamVideoElRef.current.srcObject = stream;
        webcamVideoElRef.current.muted = true;
        await webcamVideoElRef.current.play().catch(() => {});
      }
      setHasLiveWebcam(true);
      updateProject((prev) => ({ ...prev, webcam: { ...prev.webcam, enabled: true } }), true);
    } catch {
      setStatusNotice("Kamera izni verilmedi. Demo sunucu balonuyla devam ediliyor.");
    }
  }, [updateProject]);

  // Timeline actions
  const handleAddZoomBlock = useCallback(
    (atSec?: number) => {
      const targetTime = atSec ?? playheadRef.current;
      const created = createZoomBlockAt(
        project.timeline.zoomBlocks,
        targetTime,
        project.timeline.durationSec,
      );
      if (!created) {
        setStatusNotice("Zaman çizelgesinde yeni zoom bloğu için boş aralık kalmadı.");
        return;
      }
      updateProject(
        (prev) => ({
          ...prev,
          timeline: {
            ...prev.timeline,
            zoomBlocks: [...prev.timeline.zoomBlocks, created].sort(
              (a, b) => a.startSec - b.startSec,
            ),
          },
        }),
        true,
      );
      setSelectedZoomBlockId(created.id);
      setInspectorTab("camera");
    },
    [project.timeline.zoomBlocks, project.timeline.durationSec, updateProject],
  );

  const handleAutoSuggestZooms = useCallback(() => {
    const suggested = suggestZoomBlocksFromClicks(
      project.timeline.clickEvents,
      project.timeline.durationSec,
    );
    if (suggested.length === 0) {
      setStatusNotice("Öneri üretmek için zaman çizelgesinde en az bir tıklama olayı gerekir.");
      return;
    }
    updateProject(
      (prev) => ({
        ...prev,
        timeline: { ...prev.timeline, zoomBlocks: suggested },
      }),
      true,
    );
    setSelectedZoomBlockId(suggested[0]?.id ?? null);
    setStatusNotice(`${suggested.length} akıllı kamera zoom bloğu oluşturuldu.`);
  }, [project.timeline.clickEvents, project.timeline.durationSec, updateProject]);

  const handleAddMiddleCut = useCallback(() => {
    const t = playheadRef.current;
    const dur = project.timeline.durationSec;
    const half = Math.min(0.45, dur * 0.08);
    const startSec = Math.max(project.timeline.trimStartSec + 0.1, t - half);
    const endSec = Math.min(project.timeline.trimEndSec - 0.1, t + half);
    if (endSec - startSec < 0.15) {
      setStatusNotice("Ara kesme eklemek için oynatma çubuğunu klibin orta kısmına getirin.");
      return;
    }
    updateProject(
      (prev) => ({
        ...prev,
        timeline: {
          ...prev.timeline,
          cuts: [
            ...prev.timeline.cuts,
            {
              id: `cut-${Date.now().toString(36)}`,
              startSec: Math.round(startSec * 100) / 100,
              endSec: Math.round(endSec * 100) / 100,
            },
          ],
        },
      }),
      true,
    );
  }, [project.timeline.durationSec, project.timeline.trimEndSec, project.timeline.trimStartSec, updateProject]);

  // Export orchestration
  const handleStartExport = useCallback(
    async (format: ExportFormat) => {
      setExportError(null);
      setLastExportInfo(null);
      setIsPlaying(false);

      const controller = new AbortController();
      exportAbortRef.current = controller;

      try {
        const res = await runStudioExport({
          project,
          sourceKind,
          format,
          currentPlayheadSec: playheadRef.current,
          videoEl: videoElRef.current,
          webcamVideoEl: webcamVideoElRef.current,
          customBgImage,
          reducedMotion,
          onProgress: (p) => setExportProgress(p),
          signal: controller.signal,
        });
        triggerBlobDownload(res.blob, res.filename);
        setLastExportInfo({
          filename: res.filename,
          sizeBytes: res.sizeBytes,
          width: res.width,
          height: res.height,
        });
      } catch (err) {
        setExportError(err instanceof Error ? err.message : "Dışa aktarma başarısız oldu.");
        setExportProgress(null);
      } finally {
        exportAbortRef.current = null;
      }
    },
    [project, sourceKind, customBgImage, reducedMotion],
  );

  const handleExportProjectJson = useCallback(() => {
    const json = serializeProject(project);
    const blob = new Blob([json], { type: "application/json" });
    triggerBlobDownload(blob, `${project.id || "bozkiredu-proje"}.json`);
    setStatusNotice("Proje ayarları .json yedeği olarak indirildi.");
  }, [project]);

  const handleImportProjectJson = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const restored = deserializeProject(text);
        setProject(restored);
        setSelectedZoomBlockId(restored.timeline.zoomBlocks[0]?.id ?? null);
        playheadRef.current = restored.timeline.trimStartSec;
        setStatusNotice(`"${restored.name}" proje yedeği başarıyla geri yüklendi.`);
      } catch (err) {
        setStatusNotice(err instanceof Error ? err.message : "Proje yedeği okunamadı.");
      }
    },
    [],
  );

  const aspectOptions = ASPECT_RATIO_ORDER.map((id) => ({
    value: id,
    label: ASPECT_RATIOS[id].shortLabel,
    title: `${ASPECT_RATIOS[id].label} (${ASPECT_RATIOS[id].width}×${ASPECT_RATIOS[id].height})`,
  }));

  const handleFileInputImport = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) handleImportVideoFile(f);
    e.target.value = "";
  };

  return (
    <>
      {/* Hidden hardware-backed media elements shared between Landing & Studio */}
      <video ref={videoElRef} playsInline className="hidden" />
      <video ref={webcamVideoElRef} playsInline muted className="hidden" />
      <input
        ref={importFileInputRef}
        type="file"
        accept="video/mp4,video/webm,video/*"
        onChange={handleFileInputImport}
        className="hidden"
      />

      {viewMode === "landing" ? (
        <LandingView
          themePreset={themePreset}
          onSelectTheme={handleSelectTheme}
          lowRamMode={lowRamMode}
          onToggleLowRam={handleToggleLowRam}
          reducedMotion={reducedMotion}
          onOpenDemoStudio={(aspect, wallpaper) => handleLoadDemoScene(aspect, wallpaper)}
          onStartQuickRecord={handleStartRecording}
          onImportVideoFile={handleImportVideoFile}
        />
      ) : (
        <div className="flex h-dvh flex-col overflow-hidden bg-[var(--surface-page)]">
          {/* TOP STUDIO BAR (Screen Studio Desktop Ergonomics) */}
          <header className="glass-header z-30 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-3 py-2">
            {/* Left: Home + Editable Project Name + Recording Indicator */}
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setViewMode("landing");
                  window.location.hash = "";
                }}
                aria-label="Tanıtım sayfasına dön"
                title="KonPLR — BozkırEdu Ekran Stüdyosu Ana Sayfa"
                className="pressable inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--surface-page)] px-2 text-xs text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline-flex">
                  <BrandLockup compact />
                </span>
              </button>

              <input
                type="text"
                aria-label="Proje adı"
                value={project.name}
                onChange={(e) =>
                  updateProject((prev) => ({ ...prev, name: e.target.value }), false)
                }
                className="w-36 truncate rounded-[var(--radius-control)] border border-transparent bg-transparent px-2 py-1 text-xs font-bold text-[var(--ink-primary)] hover:border-[var(--border-hairline)] focus:border-[var(--border-strong)] focus:bg-[var(--surface-subtle)] focus:outline-none sm:w-52"
              />

              {isRecording && (
                <span
                  role="status"
                  className="font-mono-tech inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-rec)] bg-[var(--accent-rec-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent-rec)]"
                >
                  <span className="rec-dot-breathe h-2 w-2 rounded-full bg-[var(--accent-rec)]" />
                  KAYITTA
                </span>
              )}
            </div>

            {/* Center: Source Selector + Aspect Ratio Spring Segmented Control */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleStartRecording}
                className={`pressable inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-control)] border px-2.5 text-xs font-bold ${
                  isRecording
                    ? "border-[var(--accent-rec)] bg-[var(--accent-rec)] text-white"
                    : "border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                }`}
              >
                <MorphIcon iconKey={isRecording ? "stop" : "rec"} reducedMotion={reducedMotion}>
                  {isRecording ? (
                    <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                  ) : (
                    <Circle
                      className="h-3 w-3 fill-[var(--accent-rec)] text-[var(--accent-rec)]"
                      aria-hidden="true"
                    />
                  )}
                </MorphIcon>
                <span>{isRecording ? "Kaydı Durdur" : "Ekran Kaydet"}</span>
              </button>

              <button
                type="button"
                onClick={() => importFileInputRef.current?.click()}
                className="pressable inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--surface-page)] px-2.5 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                title="Mevcut .mp4 veya .webm ekran kaydını içe aktar"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden md:inline">Video İçe Aktar</span>
              </button>

              <button
                type="button"
                onClick={() => handleLoadDemoScene(project.aspectRatio)}
                className={`pressable inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-control)] border px-2.5 text-xs font-semibold ${
                  sourceKind === "demo"
                    ? "border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--ink-primary)]"
                    : "border-[var(--border-hairline)] bg-[var(--surface-page)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                }`}
                title="Yerleşik 8 saniyelik BozkırEdu demo sahnesini yükle"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden xl:inline">Demo Sahne</span>
              </button>

              <div className="hidden sm:block">
                <SpringSegmentedControl<AspectRatioId>
                  options={aspectOptions}
                  value={project.aspectRatio}
                  onChange={(ratio) =>
                    updateProject((prev) => ({ ...prev, aspectRatio: ratio }), true)
                  }
                  ariaLabel="En-boy oranı seçici"
                  size="sm"
                />
              </div>
            </div>

            {/* Right: Undo/Redo + Low-RAM + Theme + Export */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleUndo}
                disabled={undoStack.length === 0}
                aria-label="Geri al (Ctrl+Z)"
                title="Geri Al (Ctrl+Z)"
                className="pressable inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--surface-page)] text-[var(--ink-primary)] disabled:opacity-35"
              >
                <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={redoStack.length === 0}
                aria-label="Yinele (Ctrl+Shift+Z)"
                title="Yinele (Ctrl+Shift+Z)"
                className="pressable inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--surface-page)] text-[var(--ink-primary)] disabled:opacity-35"
              >
                <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleToggleLowRam}
                aria-pressed={lowRamMode}
                aria-label="Animasyonsuz ve Düşük RAM Modu"
                title="Animasyonsuz / Düşük RAM Modu"
                className={`pressable inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] border ${
                  lowRamMode
                    ? "border-[var(--border-strong)] bg-[var(--inv-bg)] text-[var(--inv-ink)]"
                    : "border-[var(--border-hairline)] bg-[var(--surface-page)] text-[var(--ink-secondary)]"
                }`}
              >
                <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <ThemeRippleToggle
                themePreset={themePreset}
                onSelectPreset={handleSelectTheme}
                reducedMotion={reducedMotion}
              />

              <button
                type="button"
                onClick={() => {
                  setExportError(null);
                  setExportOpen(true);
                }}
                className="pressable inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-control)] bg-[var(--inv-bg)] px-3 text-xs font-bold text-[var(--inv-ink)]"
              >
                <MorphIcon iconKey={exportProgress?.active ? "busy" : "dl"} reducedMotion={reducedMotion}>
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                </MorphIcon>
                <span>Dışa Aktar</span>
              </button>
            </div>
          </header>

          {/* Compact mobile aspect ratio switcher */}
          <div className="flex items-center justify-center border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-1.5 sm:hidden">
            <SpringSegmentedControl<AspectRatioId>
              options={aspectOptions}
              value={project.aspectRatio}
              onChange={(ratio) =>
                updateProject((prev) => ({ ...prev, aspectRatio: ratio }), true)
              }
              ariaLabel="En-boy oranı seçici"
              size="sm"
              fullWidth
            />
          </div>

          {/* Inline non-blocking status banner */}
          {statusNotice && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-1.5 text-xs font-medium text-[var(--ink-primary)]"
            >
              <span>{statusNotice}</span>
              <button
                type="button"
                onClick={() => setStatusNotice(null)}
                className="ml-3 font-bold text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                Kapat
              </button>
            </div>
          )}

          {/* MAIN WORKSPACE: Center Canvas Monitor + Right Tabbed Inspector */}
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
            <main className="relative flex min-h-[280px] flex-1 flex-col overflow-hidden bg-[var(--surface-subtle)]">
              <StudioCanvas
                project={project}
                sourceKind={sourceKind}
                playheadRef={playheadRef}
                isPlaying={isPlaying}
                isRecording={isRecording}
                countdownValue={countdownValue}
                focusPickMode={focusPickMode}
                selectedZoomBlockId={selectedZoomBlockId}
                videoElRef={videoElRef}
                webcamVideoElRef={webcamVideoElRef}
                customBgImage={customBgImage}
                audioLevelReaderRef={audioLevelReaderRef}
                reducedMotion={reducedMotion}
                onPickFocusTarget={(nx, ny) => {
                  const targetId = selectedZoomBlockId ?? project.timeline.zoomBlocks[0]?.id;
                  if (!targetId) {
                    const created = createZoomBlockAt(
                      project.timeline.zoomBlocks,
                      playheadRef.current,
                      project.timeline.durationSec,
                      { targetX: nx, targetY: ny },
                    );
                    if (created) {
                      updateProject(
                        (prev) => ({
                          ...prev,
                          timeline: {
                            ...prev.timeline,
                            zoomBlocks: [...prev.timeline.zoomBlocks, created].sort(
                              (a, b) => a.startSec - b.startSec,
                            ),
                          },
                        }),
                        true,
                      );
                      setSelectedZoomBlockId(created.id);
                    }
                  } else {
                    updateProject(
                      (prev) => ({
                        ...prev,
                        timeline: {
                          ...prev.timeline,
                          zoomBlocks: prev.timeline.zoomBlocks.map((b) =>
                            b.id === targetId
                              ? {
                                  ...b,
                                  targetX: Math.round(nx * 1000) / 1000,
                                  targetY: Math.round(ny * 1000) / 1000,
                                }
                              : b,
                          ),
                        },
                      }),
                      true,
                    );
                  }
                  setFocusPickMode(false);
                  setStatusNotice(
                    `Kamera odağı (%${Math.round(nx * 100)}, %${Math.round(ny * 100)}) olarak ayarlandı.`,
                  );
                }}
                onMoveWebcam={(nx, ny) => {
                  updateProject(
                    (prev) => ({
                      ...prev,
                      webcam: {
                        ...prev.webcam,
                        corner: "custom",
                        x: Math.round(nx * 1000) / 1000,
                        y: Math.round(ny * 1000) / 1000,
                      },
                    }),
                    false,
                  );
                }}
                onRecordClickRipple={(nx, ny) => {
                  const t = Math.round(playheadRef.current * 100) / 100;
                  updateProject(
                    (prev) => ({
                      ...prev,
                      timeline: {
                        ...prev.timeline,
                        clickEvents: [
                          ...prev.timeline.clickEvents,
                          {
                            id: `click-${Date.now().toString(36)}`,
                            timeSec: t,
                            x: Math.round(nx * 1000) / 1000,
                            y: Math.round(ny * 1000) / 1000,
                            color: "#3b82f6",
                          },
                        ],
                      },
                    }),
                    false,
                  );
                }}
                onDropVideoFile={handleImportVideoFile}
                onFpsSample={setLiveFps}
              />
            </main>

            <InspectorPanel
              project={project}
              activeTab={inspectorTab}
              onTabChange={setInspectorTab}
              selectedZoomBlockId={selectedZoomBlockId}
              focusPickMode={focusPickMode}
              onToggleFocusPickMode={() => setFocusPickMode((v) => !v)}
              templates={templates}
              hasLiveWebcam={hasLiveWebcam}
              onUpdateProject={updateProject}
              onAddZoomAtPlayhead={() => handleAddZoomBlock()}
              onAutoSuggestZooms={handleAutoSuggestZooms}
              onDeleteZoomBlock={(id) => {
                updateProject(
                  (prev) => ({
                    ...prev,
                    timeline: {
                      ...prev.timeline,
                      zoomBlocks: prev.timeline.zoomBlocks.filter((b) => b.id !== id),
                    },
                  }),
                  true,
                );
                if (selectedZoomBlockId === id) setSelectedZoomBlockId(null);
              }}
              onAddKeystrokeAtPlayhead={(keys, caption) => {
                const start = Math.round(playheadRef.current * 100) / 100;
                const end = Math.min(project.timeline.durationSec, Math.round((start + 1.8) * 100) / 100);
                updateProject(
                  (prev) => ({
                    ...prev,
                    timeline: {
                      ...prev.timeline,
                      keystrokes: [
                        ...prev.timeline.keystrokes,
                        {
                          id: `key-${Date.now().toString(36)}`,
                          startSec: start,
                          endSec: Math.max(start + 0.4, end),
                          keys,
                          caption,
                        },
                      ],
                    },
                  }),
                  true,
                );
              }}
              onDeleteKeystroke={(id) =>
                updateProject(
                  (prev) => ({
                    ...prev,
                    timeline: {
                      ...prev.timeline,
                      keystrokes: prev.timeline.keystrokes.filter((k) => k.id !== id),
                    },
                  }),
                  true,
                )
              }
              onAddClickRippleAtPlayhead={() => {
                const t = Math.round(playheadRef.current * 100) / 100;
                updateProject(
                  (prev) => ({
                    ...prev,
                    timeline: {
                      ...prev.timeline,
                      clickEvents: [
                        ...prev.timeline.clickEvents,
                        {
                          id: `click-${Date.now().toString(36)}`,
                          timeSec: t,
                          x: 0.5,
                          y: 0.5,
                          color: "#3b82f6",
                        },
                      ],
                    },
                  }),
                  true,
                );
              }}
              onDeleteClickRipple={(id) =>
                updateProject(
                  (prev) => ({
                    ...prev,
                    timeline: {
                      ...prev.timeline,
                      clickEvents: prev.timeline.clickEvents.filter((c) => c.id !== id),
                    },
                  }),
                  true,
                )
              }
              onToggleLiveWebcamPreview={handleToggleLiveWebcamPreview}
              onSaveTemplate={async (name) => {
                const tpl: StudioTemplate = {
                  id: `tpl-${Date.now().toString(36)}`,
                  name,
                  createdAt: new Date().toISOString(),
                  aspectRatio: project.aspectRatio,
                  background: { ...project.background },
                  frame: { ...project.frame },
                  camera: { ...project.camera },
                  webcam: { ...project.webcam },
                };
                const updated = await saveTemplate(tpl);
                setTemplates(updated);
                setStatusNotice(`"${name}" şablonu IndexedDB deposuna kaydedildi.`);
              }}
              onApplyTemplate={(tpl) => {
                updateProject(
                  (prev) => ({
                    ...prev,
                    aspectRatio: tpl.aspectRatio,
                    background: { ...tpl.background },
                    frame: { ...tpl.frame },
                    camera: { ...tpl.camera },
                    webcam: { ...tpl.webcam },
                  }),
                  true,
                );
                setStatusNotice(`"${tpl.name}" şablonu uygulandı.`);
              }}
              onDeleteTemplate={async (id) => {
                const remaining = await deleteTemplate(id);
                setTemplates(remaining);
              }}
              onExportProjectJson={handleExportProjectJson}
              onImportProjectJson={handleImportProjectJson}
            />
          </div>

          {/* BOTTOM MULTI-TRACK TIMELINE */}
          <TimelineDock
            project={project}
            isPlaying={isPlaying}
            liveFps={liveFps}
            selectedZoomBlockId={selectedZoomBlockId}
            playheadLineRef={playheadLineRef}
            timecodeDisplayRef={timecodeDisplayRef}
            trackSurfaceRef={trackSurfaceRef}
            reducedMotion={reducedMotion}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onSeek={handleSeek}
            onSelectZoomBlock={(id) => {
              setSelectedZoomBlockId(id);
              if (id) setInspectorTab("camera");
            }}
            onAddZoomBlock={handleAddZoomBlock}
            onAddMiddleCut={handleAddMiddleCut}
            onRemoveCut={(cutId) =>
              updateProject(
                (prev) => ({
                  ...prev,
                  timeline: {
                    ...prev.timeline,
                    cuts: prev.timeline.cuts.filter((c) => c.id !== cutId),
                  },
                }),
                true,
              )
            }
            onChangeSpeed={(speed: PlaybackSpeed) =>
              updateProject(
                (prev) => ({
                  ...prev,
                  timeline: { ...prev.timeline, speed },
                }),
                true,
              )
            }
            onUpdateZoomBlocks={(nextBlocks: ZoomBlock[], commit = false) =>
              updateProject(
                (prev) => ({
                  ...prev,
                  timeline: { ...prev.timeline, zoomBlocks: nextBlocks },
                }),
                commit,
              )
            }
            onUpdateTrim={(trimStartSec, trimEndSec, commit = false) =>
              updateProject(
                (prev) => ({
                  ...prev,
                  timeline: { ...prev.timeline, trimStartSec, trimEndSec },
                }),
                commit,
              )
            }
          />
        </div>
      )}

      {/* EXPORT MODAL */}
      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        project={project}
        exportProgress={exportProgress}
        lastResultInfo={lastExportInfo}
        errorMessage={exportError}
        onStartExport={handleStartExport}
        onCancelExport={() => {
          exportAbortRef.current?.abort();
          setExportProgress(null);
        }}
        reducedMotion={reducedMotion}
      />
    </>
  );
}

export default App;
