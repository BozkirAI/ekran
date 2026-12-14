import { encodeGif89a, type GifFrameInput } from "./gifEncoder";
import { ASPECT_RATIOS } from "./layoutMath";
import { renderStudioFrame } from "./sceneRenderer";
import { getEffectiveOutputDuration, mapOutputTimeToSourceTime } from "./timelineLogic";
import type { ExportFormat, ExportProgress, ProjectState, SourceKind } from "./types";

export interface ExportRunOptions {
  project: ProjectState;
  sourceKind: SourceKind;
  format: ExportFormat;
  currentPlayheadSec: number;
  videoEl?: HTMLVideoElement | null;
  webcamVideoEl?: HTMLVideoElement | null;
  customBgImage?: HTMLImageElement | null;
  reducedMotion?: boolean;
  onProgress?: (progress: ExportProgress) => void;
  signal?: AbortSignal;
}

export interface ExportResult {
  blob: Blob;
  filename: string;
  mimeType: string;
  width: number;
  height: number;
  sizeBytes: number;
}

function slugifyFilename(name: string): string {
  const trMap: Record<string, string> = {
    ç: "c",
    Ç: "c",
    ğ: "g",
    Ğ: "g",
    ı: "i",
    İ: "i",
    ö: "o",
    Ö: "o",
    ş: "s",
    Ş: "s",
    ü: "u",
    Ü: "u",
  };
  const ascii = name
    .split("")
    .map((c) => trMap[c] ?? c)
    .join("")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return ascii || "bozkiredu-ekran";
}

function seekVideoTo(video: HTMLVideoElement, timeSec: number): Promise<void> {
  return new Promise((resolve) => {
    const clamped = Math.max(0, Math.min(video.duration || timeSec, timeSec));
    if (Math.abs(video.currentTime - clamped) < 0.012 && video.readyState >= 2) {
      resolve();
      return;
    }
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      video.removeEventListener("seeked", done);
      resolve();
    };
    video.addEventListener("seeked", done, { once: true });
    video.currentTime = clamped;
    setTimeout(done, 180);
  });
}

function nextFrameYield(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => resolve());
    } else {
      setTimeout(resolve, 0);
    }
  });
}

/**
 * Exports a crystal-clear 4K PNG cover image (Thumbnail) at the current playhead timestamp.
 */
async function export4kPng(opts: ExportRunOptions): Promise<ExportResult> {
  const spec = ASPECT_RATIOS[opts.project.aspectRatio];
  const width = spec.export4kWidth;
  const height = spec.export4kHeight;

  opts.onProgress?.({
    active: true,
    format: "png-4k",
    progress: 0.25,
    currentFrame: 1,
    totalFrames: 1,
    fps: 60,
    stageLabel: `4K Kapak (${width}×${height}) çiziliyor...`,
  });

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D bağlamı oluşturulamadı.");

  if (opts.sourceKind !== "demo" && opts.videoEl) {
    await seekVideoTo(opts.videoEl, opts.currentPlayheadSec);
  }

  renderStudioFrame({
    ctx,
    width,
    height,
    project: opts.project,
    sourceKind: opts.sourceKind,
    timeSec: opts.currentPlayheadSec,
    videoEl: opts.videoEl,
    webcamVideoEl: opts.webcamVideoEl,
    customBgImage: opts.customBgImage,
    reducedMotion: opts.reducedMotion,
  });

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error("PNG çıktısı oluşturulamadı."));
    }, "image/png");
  });

  opts.onProgress?.({
    active: false,
    format: "png-4k",
    progress: 1,
    currentFrame: 1,
    totalFrames: 1,
    fps: 60,
    stageLabel: "4K PNG hazır",
  });

  return {
    blob,
    filename: `${slugifyFilename(opts.project.name)}-4k-kapak.png`,
    mimeType: "image/png",
    width,
    height,
    sizeBytes: blob.size,
  };
}

/**
 * Exports an optimized 960x540 animated GIF for GitHub README using our built-in
 * Median-Cut quantized GIF89a encoder. Steps frame-by-frame deterministically so no frames drop.
 */
async function exportReadmeGif(opts: ExportRunOptions): Promise<ExportResult> {
  const width = 960;
  const height = 540;
  const targetFps = 12;
  const effectiveDuration = Math.max(0.5, Math.min(20, getEffectiveOutputDuration(opts.project.timeline)));
  const totalFrames = Math.max(6, Math.round(effectiveDuration * targetFps));
  const delayMs = Math.round(1000 / targetFps);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("GIF tuvali oluşturulamadı.");

  const frames: GifFrameInput[] = [];
  const startWall = performance.now();

  for (let i = 0; i < totalFrames; i++) {
    if (opts.signal?.aborted) {
      throw new Error("Dışa aktarma iptal edildi.");
    }
    const outputSec = i / targetFps;
    const sourceSec = mapOutputTimeToSourceTime(opts.project.timeline, outputSec);

    if (opts.sourceKind !== "demo" && opts.videoEl) {
      await seekVideoTo(opts.videoEl, sourceSec);
    }

    renderStudioFrame({
      ctx,
      width,
      height,
      project: opts.project,
      sourceKind: opts.sourceKind,
      timeSec: sourceSec,
      videoEl: opts.videoEl,
      webcamVideoEl: opts.webcamVideoEl,
      customBgImage: opts.customBgImage,
      reducedMotion: opts.reducedMotion,
    });

    const imgData = ctx.getImageData(0, 0, width, height);
    frames.push({
      rgba: new Uint8Array(imgData.data),
      delayMs,
    });

    const elapsedSec = Math.max(0.05, (performance.now() - startWall) / 1000);
    opts.onProgress?.({
      active: true,
      format: "gif-readme",
      progress: ((i + 1) / totalFrames) * 0.72,
      currentFrame: i + 1,
      totalFrames,
      fps: Math.round((i + 1) / elapsedSec),
      stageLabel: `Kare yakalanıyor (${i + 1}/${totalFrames})...`,
    });

    if (i % 3 === 0) {
      await nextFrameYield();
    }
  }

  opts.onProgress?.({
    active: true,
    format: "gif-readme",
    progress: 0.82,
    currentFrame: totalFrames,
    totalFrames,
    fps: targetFps,
    stageLabel: "Median-Cut 256 renk paleti ve LZW kodlanıyor...",
  });
  await nextFrameYield();

  const gifBytes = encodeGif89a(frames, {
    width,
    height,
    repeat: 0,
    maxColors: 256,
    dither: true,
  });

  const blob = new Blob([gifBytes.buffer as ArrayBuffer], { type: "image/gif" });

  opts.onProgress?.({
    active: false,
    format: "gif-readme",
    progress: 1,
    currentFrame: totalFrames,
    totalFrames,
    fps: targetFps,
    stageLabel: "README demo.gif hazır",
  });

  return {
    blob,
    filename: `${slugifyFilename(opts.project.name)}-demo.gif`,
    mimeType: "image/gif",
    width,
    height,
    sizeBytes: blob.size,
  };
}

function pickVideoMimeType(format: "webm" | "mp4"): { mimeType: string; ext: string } {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("Tarayıcınız MediaRecorder video dışa aktarımını desteklemiyor.");
  }

  const mp4Candidates = [
    "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
    "video/mp4;codecs=avc1.42E01E",
    "video/mp4",
  ];
  const webmCandidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];

  const order = format === "mp4" ? [...mp4Candidates, ...webmCandidates] : [...webmCandidates, ...mp4Candidates];
  for (const mime of order) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return { mimeType: mime, ext: mime.startsWith("video/mp4") ? "mp4" : "webm" };
    }
  }
  return { mimeType: "video/webm", ext: "webm" };
}

/**
 * Exports a watermark-free, high-bitrate WebM or MP4 video at full target resolution using
 * canvas.captureStream + MediaRecorder.
 */
async function exportVideo(opts: ExportRunOptions, format: "webm" | "mp4"): Promise<ExportResult> {
  const spec = ASPECT_RATIOS[opts.project.aspectRatio];
  const width = spec.width;
  const height = spec.height;
  const targetFps = 30;
  const effectiveDuration = Math.max(0.5, getEffectiveOutputDuration(opts.project.timeline));
  const totalFrames = Math.max(15, Math.round(effectiveDuration * targetFps));

  const { mimeType, ext } = pickVideoMimeType(format);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Video dışa aktarma tuvali oluşturulamadı.");

  const stream = canvas.captureStream(targetFps);
  const chunks: Blob[] = [];
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 10_000_000,
  });

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const stoppedPromise = new Promise<void>((resolve, reject) => {
    recorder.onstop = () => resolve();
    recorder.onerror = () => reject(new Error("Video kaydedici hata verdi."));
  });

  recorder.start(200);

  const startWall = performance.now();
  const frameDurationMs = 1000 / targetFps;

  for (let i = 0; i < totalFrames; i++) {
    if (opts.signal?.aborted) {
      recorder.stop();
      throw new Error("Video dışa aktarma iptal edildi.");
    }

    const outputSec = i / targetFps;
    const sourceSec = mapOutputTimeToSourceTime(opts.project.timeline, outputSec);

    if (opts.sourceKind !== "demo" && opts.videoEl) {
      await seekVideoTo(opts.videoEl, sourceSec);
    }

    renderStudioFrame({
      ctx,
      width,
      height,
      project: opts.project,
      sourceKind: opts.sourceKind,
      timeSec: sourceSec,
      videoEl: opts.videoEl,
      webcamVideoEl: opts.webcamVideoEl,
      customBgImage: opts.customBgImage,
      reducedMotion: opts.reducedMotion,
    });

    const elapsedSec = Math.max(0.05, (performance.now() - startWall) / 1000);
    opts.onProgress?.({
      active: true,
      format,
      progress: (i + 1) / totalFrames,
      currentFrame: i + 1,
      totalFrames,
      fps: Math.min(60, Math.round((i + 1) / elapsedSec)),
      stageLabel: `${ext.toUpperCase()} işleniyor (${width}×${height})...`,
    });

    // Pace frames roughly to MediaRecorder clock so timestamps remain smooth
    const targetWall = startWall + (i + 1) * frameDurationMs;
    const waitMs = Math.max(4, Math.min(34, targetWall - performance.now()));
    await new Promise((r) => setTimeout(r, waitMs));
  }

  recorder.stop();
  await stoppedPromise;
  stream.getTracks().forEach((t) => t.stop());

  const blob = new Blob(chunks, { type: mimeType });

  opts.onProgress?.({
    active: false,
    format,
    progress: 1,
    currentFrame: totalFrames,
    totalFrames,
    fps: targetFps,
    stageLabel: `${ext.toUpperCase()} video hazır`,
  });

  return {
    blob,
    filename: `${slugifyFilename(opts.project.name)}.${ext}`,
    mimeType,
    width,
    height,
    sizeBytes: blob.size,
  };
}

export async function runStudioExport(opts: ExportRunOptions): Promise<ExportResult> {
  switch (opts.format) {
    case "png-4k":
      return export4kPng(opts);
    case "gif-readme":
      return exportReadmeGif(opts);
    case "mp4":
      return exportVideo(opts, "mp4");
    case "webm":
      return exportVideo(opts, "webm");
  }
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
