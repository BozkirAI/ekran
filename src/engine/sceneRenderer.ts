import { renderDemoScene } from "./demoScene";
import {
  computeStageGeometry,
  computeZoomedDrawRect,
  sourceNormalizedToCanvasPoint,
  type StageGeometry,
} from "./layoutMath";
import { criticallyDampedStep, evaluateCameraAtTime } from "./springCamera";
import type { ProjectState, SourceKind, WebcamConfig } from "./types";
import { getWallpaperById } from "./wallpapers";

export interface RenderSceneOptions {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  project: ProjectState;
  sourceKind: SourceKind;
  timeSec: number;
  videoEl?: HTMLVideoElement | null;
  webcamVideoEl?: HTMLVideoElement | null;
  customBgImage?: HTMLImageElement | null;
  audioLevel?: number;
  reducedMotion?: boolean;
  /** Optional interactive focus picker reticle */
  focusPickerTarget?: { x: number; y: number } | null;
}

export interface WebcamBounds {
  cx: number;
  cy: number;
  size: number;
  x: number;
  y: number;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function computeWebcamBounds(
  canvasWidth: number,
  canvasHeight: number,
  webcam: WebcamConfig,
): WebcamBounds {
  const minDim = Math.min(canvasWidth, canvasHeight);
  const size = Math.round(minDim * Math.max(0.1, Math.min(0.35, webcam.sizeRatio)));
  const margin = Math.round(minDim * 0.045);

  let cx = canvasWidth - margin - size / 2;
  let cy = canvasHeight - margin - size / 2;

  switch (webcam.corner) {
    case "bottom-right":
      cx = canvasWidth - margin - size / 2;
      cy = canvasHeight - margin - size / 2;
      break;
    case "bottom-left":
      cx = margin + size / 2;
      cy = canvasHeight - margin - size / 2;
      break;
    case "top-right":
      cx = canvasWidth - margin - size / 2;
      cy = margin + size / 2;
      break;
    case "top-left":
      cx = margin + size / 2;
      cy = margin + size / 2;
      break;
    case "custom":
      cx = Math.max(size / 2 + 8, Math.min(canvasWidth - size / 2 - 8, webcam.x * canvasWidth));
      cy = Math.max(size / 2 + 8, Math.min(canvasHeight - size / 2 - 8, webcam.y * canvasHeight));
      break;
  }

  return {
    cx,
    cy,
    size,
    x: cx - size / 2,
    y: cy - size / 2,
  };
}

function drawWallpaper(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  project: ProjectState,
  customBgImage?: HTMLImageElement | null,
) {
  if (customBgImage && customBgImage.complete && customBgImage.naturalWidth > 0) {
    const imgAspect = customBgImage.naturalWidth / customBgImage.naturalHeight;
    const canvasAspect = width / height;
    let drawW = width;
    let drawH = height;
    let dx = 0;
    let dy = 0;
    if (imgAspect > canvasAspect) {
      drawW = height * imgAspect;
      dx = (width - drawW) / 2;
    } else {
      drawH = width / imgAspect;
      dy = (height - drawH) / 2;
    }
    ctx.drawImage(customBgImage, dx, dy, drawW, drawH);
    return;
  }

  const wp = getWallpaperById(project.background.wallpaperId);
  if (wp.kind === "solid") {
    ctx.fillStyle = wp.stops[0].color;
    ctx.fillRect(0, 0, width, height);
    return;
  }

  const rad = ((wp.angle ?? 135) * Math.PI) / 180;
  const cx = width / 2;
  const cy = height / 2;
  const len = Math.hypot(width, height) / 2;
  const x0 = cx - Math.cos(rad) * len;
  const y0 = cy - Math.sin(rad) * len;
  const x1 = cx + Math.cos(rad) * len;
  const y1 = cy + Math.sin(rad) * len;

  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const stop of wp.stops) {
    grad.addColorStop(stop.offset, stop.color);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  if (wp.meshGlow) {
    for (const g of wp.meshGlow) {
      const gx = g.x * width;
      const gy = g.y * height;
      const gr = g.r * Math.max(width, height);
      const rg = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
      rg.addColorStop(0, g.color);
      rg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, width, height);
    }
  }

  if (project.background.subtleGrain) {
    ctx.save();
    ctx.fillStyle = "rgba(255,255,255,0.025)";
    const step = Math.max(20, Math.round(width / 56));
    for (let x = step / 2; x < width; x += step) {
      for (let y = step / 2; y < height; y += step) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.restore();
  }
}

function drawWindowChrome(
  ctx: CanvasRenderingContext2D,
  geometry: StageGeometry,
  project: ProjectState,
) {
  const { frameRect, chromeHeight, outerRadius } = geometry;
  const { style, browserUrl, windowTitle } = project.frame;
  const scaleFactor = Math.min(geometry.canvasWidth, geometry.canvasHeight) / 1080;

  if (style === "glass") {
    ctx.save();
    roundRect(ctx, frameRect.x, frameRect.y, frameRect.width, frameRect.height, outerRadius);
    ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
    ctx.lineWidth = Math.max(1, 1.5 * scaleFactor);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (style === "none" || chromeHeight <= 0) {
    return;
  }

  ctx.save();
  // Clip to top frame outer corners
  roundRect(ctx, frameRect.x, frameRect.y, frameRect.width, frameRect.height, outerRadius);
  ctx.clip();

  // Header bar background
  ctx.fillStyle = "#18181b";
  ctx.fillRect(frameRect.x, frameRect.y, frameRect.width, chromeHeight);
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.fillRect(frameRect.x, frameRect.y + chromeHeight - 1, frameRect.width, 1);

  // macOS traffic lights (for both macos and browser styles)
  const dotR = Math.max(3, 5.5 * scaleFactor);
  const dotY = frameRect.y + chromeHeight / 2;
  const dotStartX = frameRect.x + Math.max(14, 20 * scaleFactor);
  const dotGap = Math.max(11, 19 * scaleFactor);
  const dotColors = ["#ff5f56", "#ffbd2e", "#27c93f"];

  dotColors.forEach((col, i) => {
    ctx.beginPath();
    ctx.arc(dotStartX + i * dotGap, dotY, dotR, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  });

  if (style === "macos") {
    ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
    ctx.font = `600 ${Math.max(10, Math.round(13 * scaleFactor))}px "Plus Jakarta Sans Variable", system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      windowTitle || "BozkırEdu Ekran Stüdyosu",
      frameRect.x + frameRect.width / 2,
      dotY,
    );
  } else if (style === "browser") {
    const pillW = Math.min(frameRect.width * 0.54, 460 * scaleFactor);
    const pillH = Math.max(18, chromeHeight * 0.62);
    const pillX = frameRect.x + (frameRect.width - pillW) / 2;
    const pillY = frameRect.y + (chromeHeight - pillH) / 2;

    roundRect(ctx, pillX, pillY, pillW, pillH, Math.max(4, 7 * scaleFactor));
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    ctx.font = `500 ${Math.max(9, Math.round(12 * scaleFactor))}px "JetBrains Mono Variable", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const safeUrl = (browserUrl || "ekran.bozkiredu.org").trim();
    ctx.fillText(safeUrl, pillX + pillW / 2, pillY + pillH / 2 + 0.5);
  }

  ctx.restore();
}

function drawKeystrokeHud(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  project: ProjectState,
  timeSec: number,
  reducedMotion: boolean,
) {
  if (!project.camera.keystrokeHudEnabled) return;
  const activeCue = project.timeline.keystrokes.find(
    (k) => timeSec >= k.startSec && timeSec <= k.endSec,
  );
  if (!activeCue) return;

  const scaleFactor = Math.min(width, height) / 1080;
  const enterElapsed = timeSec - activeCue.startSec;
  const exitRemaining = activeCue.endSec - timeSec;

  const enterP = reducedMotion ? 1 : criticallyDampedStep(enterElapsed, 14);
  const exitP = reducedMotion ? 1 : Math.min(1, Math.max(0, exitRemaining / 0.18));
  const visibility = Math.min(enterP, exitP);

  const fontSize = Math.max(13, Math.round(20 * scaleFactor));
  const keyFontSize = Math.max(12, Math.round(18 * scaleFactor));

  ctx.save();
  ctx.globalAlpha = visibility;

  ctx.font = `700 ${keyFontSize}px "JetBrains Mono Variable", monospace`;
  const keyMetrics = ctx.measureText(activeCue.keys);
  ctx.font = `600 ${fontSize}px "Plus Jakarta Sans Variable", system-ui, sans-serif`;
  const captionMetrics = ctx.measureText(activeCue.caption);

  const padX = Math.round(20 * scaleFactor);
  const keyPadX = Math.round(12 * scaleFactor);
  const gap = Math.round(14 * scaleFactor);
  const pillH = Math.round(52 * scaleFactor);
  const keyBoxW = keyMetrics.width + keyPadX * 2;
  const hasCaption = activeCue.caption.trim().length > 0;
  const totalW = padX * 2 + keyBoxW + (hasCaption ? gap + captionMetrics.width : 0);

  const yOffset = (1 - enterP) * 18 * scaleFactor;
  const px = (width - totalW) / 2;
  const py = height - Math.round(84 * scaleFactor) + yOffset;

  ctx.shadowColor = "rgba(0, 0, 0, 0.36)";
  ctx.shadowBlur = 24 * scaleFactor;
  ctx.shadowOffsetY = 10 * scaleFactor;

  roundRect(ctx, px, py, totalW, pillH, pillH / 2);
  ctx.fillStyle = "rgba(12, 12, 14, 0.9)";
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
  ctx.lineWidth = Math.max(1, 1.5 * scaleFactor);
  ctx.stroke();

  // Keycap pill
  const keyBoxH = Math.round(32 * scaleFactor);
  const keyBoxY = py + (pillH - keyBoxH) / 2;
  roundRect(ctx, px + padX * 0.65, keyBoxY, keyBoxW, keyBoxH, Math.round(8 * scaleFactor));
  ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = `700 ${keyFontSize}px "JetBrains Mono Variable", monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(activeCue.keys, px + padX * 0.65 + keyBoxW / 2, py + pillH / 2 + 0.5);

  if (hasCaption) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    ctx.font = `600 ${fontSize}px "Plus Jakarta Sans Variable", system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText(
      `·  ${activeCue.caption}`,
      px + padX * 0.65 + keyBoxW + gap * 0.55,
      py + pillH / 2 + 0.5,
    );
  }

  ctx.restore();
}

function drawWebcamBubble(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  project: ProjectState,
  timeSec: number,
  webcamVideoEl?: HTMLVideoElement | null,
  audioLevel = 0,
) {
  if (!project.webcam.enabled) return;

  const bounds = computeWebcamBounds(width, height, project.webcam);
  const scaleFactor = Math.min(width, height) / 1080;
  const radius =
    project.webcam.shape === "circle" ? bounds.size / 2 : Math.round(bounds.size * 0.22);

  // Derive simulated voice energy from waveform peaks when no live mic audio level is active
  let voiceEnergy = audioLevel;
  if (voiceEnergy <= 0.01 && project.audio.waveformPeaks.length > 0) {
    const norm = Math.max(
      0,
      Math.min(0.999, timeSec / Math.max(0.1, project.timeline.durationSec)),
    );
    const idx = Math.floor(norm * project.audio.waveformPeaks.length);
    voiceEnergy = project.audio.waveformPeaks[idx] ?? 0;
  }

  ctx.save();

  // Speaking audio reactive outer halo
  if (project.webcam.speakingRing && voiceEnergy > 0.14) {
    const ringGrow = (4 + voiceEnergy * 14) * scaleFactor;
    roundRect(
      ctx,
      bounds.x - ringGrow,
      bounds.y - ringGrow,
      bounds.size + ringGrow * 2,
      bounds.size + ringGrow * 2,
      radius + ringGrow,
    );
    ctx.strokeStyle = `rgba(96, 165, 250, ${Math.min(0.85, 0.28 + voiceEnergy * 0.55)})`;
    ctx.lineWidth = Math.max(2, 3.5 * scaleFactor);
    ctx.stroke();
  }

  // Elevation shadow
  ctx.shadowColor = "rgba(0, 0, 0, 0.42)";
  ctx.shadowBlur = 24 * scaleFactor;
  ctx.shadowOffsetY = 10 * scaleFactor;
  roundRect(ctx, bounds.x, bounds.y, bounds.size, bounds.size, radius);
  ctx.fillStyle = "#111827";
  ctx.fill();
  ctx.shadowColor = "transparent";

  // Clipped interior
  ctx.save();
  roundRect(ctx, bounds.x, bounds.y, bounds.size, bounds.size, radius);
  ctx.clip();

  if (webcamVideoEl && webcamVideoEl.readyState >= 2 && webcamVideoEl.videoWidth > 0) {
    const vw = webcamVideoEl.videoWidth;
    const vh = webcamVideoEl.videoHeight;
    const side = Math.min(vw, vh);
    const sx = (vw - side) / 2;
    const sy = (vh - side) / 2;

    if (project.webcam.mirror) {
      ctx.translate(bounds.x + bounds.size, bounds.y);
      ctx.scale(-1, 1);
      ctx.drawImage(webcamVideoEl, sx, sy, side, side, 0, 0, bounds.size, bounds.size);
    } else {
      ctx.drawImage(
        webcamVideoEl,
        sx,
        sy,
        side,
        side,
        bounds.x,
        bounds.y,
        bounds.size,
        bounds.size,
      );
    }
  } else {
    // Editorial Studio Presenter placeholder (so Demo mode immediately previews the webcam bubble)
    const bgGrad = ctx.createLinearGradient(
      bounds.x,
      bounds.y,
      bounds.x + bounds.size,
      bounds.y + bounds.size,
    );
    bgGrad.addColorStop(0, "#1e293b");
    bgGrad.addColorStop(1, "#0f172a");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(bounds.x, bounds.y, bounds.size, bounds.size);

    // Subtle studio rim light
    const rim = ctx.createRadialGradient(
      bounds.x + bounds.size * 0.25,
      bounds.y + bounds.size * 0.2,
      bounds.size * 0.05,
      bounds.cx,
      bounds.cy,
      bounds.size * 0.7,
    );
    rim.addColorStop(0, "rgba(96, 165, 250, 0.35)");
    rim.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rim;
    ctx.fillRect(bounds.x, bounds.y, bounds.size, bounds.size);

    // Minimalist presenter silhouette + equalizer bars
    ctx.fillStyle = "#e2e8f0";
    ctx.beginPath();
    ctx.arc(bounds.cx, bounds.y + bounds.size * 0.38, bounds.size * 0.16, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(
      bounds.cx,
      bounds.y + bounds.size * 0.86,
      bounds.size * 0.32,
      bounds.size * 0.28,
      0,
      Math.PI,
      Math.PI * 2,
    );
    ctx.fill();

    // Small live voice indicator bars at bottom
    const barCount = 5;
    const barW = Math.max(2, bounds.size * 0.032);
    const barGap = barW * 1.4;
    const barsTotalW = barCount * barW + (barCount - 1) * barGap;
    const startX = bounds.cx - barsTotalW / 2;
    const baseY = bounds.y + bounds.size * 0.86;
    ctx.fillStyle = "#60a5fa";
    for (let i = 0; i < barCount; i++) {
      const wave = 0.35 + 0.65 * Math.abs(Math.sin(timeSec * 8 + i * 1.1));
      const bh = Math.max(3, bounds.size * 0.11 * (0.25 + voiceEnergy * 0.9) * wave);
      roundRect(ctx, startX + i * (barW + barGap), baseY - bh / 2, barW, bh, barW / 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Crisp outer border
  if (project.webcam.borderWidth > 0) {
    roundRect(ctx, bounds.x, bounds.y, bounds.size, bounds.size, radius);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.88)";
    ctx.lineWidth = Math.max(1.5, project.webcam.borderWidth * scaleFactor);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Renders one complete frame of the BozkırEdu Ekran Stüdyosu scene to `ctx`.
 * Returns the computed StageGeometry so callers can map pointer clicks accurately.
 */
export function renderStudioFrame(options: RenderSceneOptions): StageGeometry {
  const {
    ctx,
    width,
    height,
    project,
    sourceKind,
    timeSec,
    videoEl,
    webcamVideoEl,
    customBgImage,
    audioLevel = 0,
    reducedMotion = false,
    focusPickerTarget = null,
  } = options;

  const hasLiveVideo =
    sourceKind !== "demo" && videoEl && videoEl.readyState >= 2 && videoEl.videoWidth > 0;
  const sourceW = hasLiveVideo ? videoEl.videoWidth : 1280;
  const sourceH = hasLiveVideo ? videoEl.videoHeight : 720;

  const geometry = computeStageGeometry(width, height, sourceW, sourceH, project.frame);
  const camera = evaluateCameraAtTime(
    timeSec,
    project.timeline.zoomBlocks,
    project.camera.springPreset,
    reducedMotion,
  );
  const scaleFactor = Math.min(width, height) / 1080;

  // 1. Background Wallpaper / Solid / Custom Image
  ctx.clearRect(0, 0, width, height);
  drawWallpaper(ctx, width, height, project, customBgImage);

  // 2. Apply subtle 3D isometric presentation tilt transform around stage center
  const tiltXRad = (project.frame.tiltX * Math.PI) / 180;
  const tiltYRad = (project.frame.tiltY * Math.PI) / 180;
  const cx = geometry.frameRect.x + geometry.frameRect.width / 2;
  const cy = geometry.frameRect.y + geometry.frameRect.height / 2;

  ctx.save();
  if (Math.abs(project.frame.tiltX) > 0.05 || Math.abs(project.frame.tiltY) > 0.05) {
    ctx.translate(cx, cy);
    // Clean affine projection approximating subtle 3D isometric desk tilt
    const scaleX = Math.cos(tiltYRad);
    const scaleY = Math.cos(tiltXRad);
    const skewY = Math.sin(tiltYRad) * 0.24;
    const skewX = -Math.sin(tiltXRad) * 0.24;
    ctx.transform(scaleX, skewY, skewX, scaleY, 0, 0);
    ctx.translate(-cx, -cy);
  }

  // 3. Multi-layer realistic studio depth shadow
  if (project.frame.shadowIntensity > 0.01) {
    const s = project.frame.shadowIntensity;
    const { frameRect, outerRadius } = geometry;

    // Ambient far shadow
    ctx.save();
    ctx.shadowColor = `rgba(0, 0, 0, ${(0.34 * s).toFixed(3)})`;
    ctx.shadowBlur = 64 * scaleFactor * s;
    ctx.shadowOffsetY = 28 * scaleFactor * s;
    ctx.shadowOffsetX = -project.frame.tiltY * 1.4 * scaleFactor;
    roundRect(ctx, frameRect.x, frameRect.y, frameRect.width, frameRect.height, outerRadius);
    ctx.fillStyle = "#09090b";
    ctx.fill();
    ctx.restore();

    // Tight contact shadow
    ctx.save();
    ctx.shadowColor = `rgba(0, 0, 0, ${(0.24 * s).toFixed(3)})`;
    ctx.shadowBlur = 16 * scaleFactor * s;
    ctx.shadowOffsetY = 6 * scaleFactor * s;
    roundRect(ctx, frameRect.x, frameRect.y, frameRect.width, frameRect.height, outerRadius);
    ctx.fillStyle = "#09090b";
    ctx.fill();
    ctx.restore();
  }

  // 4. Window Chrome (macOS / Browser / Glass)
  drawWindowChrome(ctx, geometry, project);

  // 5. Clipped Active Screen Viewport with Critically-Damped Spring Camera Zoom
  ctx.save();
  const { screenRect, innerRadius, chromeHeight } = geometry;
  if (chromeHeight > 0) {
    // Only bottom corners rounded when attached below chrome header
    ctx.beginPath();
    ctx.moveTo(screenRect.x, screenRect.y);
    ctx.lineTo(screenRect.x + screenRect.width, screenRect.y);
    ctx.lineTo(screenRect.x + screenRect.width, screenRect.y + screenRect.height - innerRadius);
    ctx.arcTo(
      screenRect.x + screenRect.width,
      screenRect.y + screenRect.height,
      screenRect.x + screenRect.width - innerRadius,
      screenRect.y + screenRect.height,
      innerRadius,
    );
    ctx.lineTo(screenRect.x + innerRadius, screenRect.y + screenRect.height);
    ctx.arcTo(
      screenRect.x,
      screenRect.y + screenRect.height,
      screenRect.x,
      screenRect.y + screenRect.height - innerRadius,
      innerRadius,
    );
    ctx.closePath();
  } else {
    roundRect(ctx, screenRect.x, screenRect.y, screenRect.width, screenRect.height, innerRadius);
  }
  ctx.clip();

  const drawRect = computeZoomedDrawRect(screenRect, camera.scale, camera.focusX, camera.focusY);

  if (hasLiveVideo && videoEl) {
    ctx.drawImage(videoEl, drawRect.x, drawRect.y, drawRect.width, drawRect.height);
  } else {
    ctx.save();
    ctx.translate(drawRect.x, drawRect.y);
    renderDemoScene(
      ctx,
      drawRect.width,
      drawRect.height,
      timeSec,
      project.camera.cursorHighlightEnabled,
    );
    ctx.restore();
  }

  // 6. Click Ripples mapped into zoomed screen space
  if (project.camera.clickRippleEnabled) {
    for (const click of project.timeline.clickEvents) {
      const age = timeSec - click.timeSec;
      if (age >= 0 && age <= 0.65) {
        const progress = age / 0.65;
        const pt = sourceNormalizedToCanvasPoint(
          click.x,
          click.y,
          screenRect,
          camera.scale,
          camera.focusX,
          camera.focusY,
        );
        const maxR = 44 * scaleFactor * Math.sqrt(camera.scale);
        const r1 = (6 + maxR * progress) * (reducedMotion ? 0.65 : 1);
        const alpha = (1 - progress) * 0.85;

        ctx.save();
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r1, 0, Math.PI * 2);
        ctx.strokeStyle = click.color || "#3b82f6";
        ctx.globalAlpha = alpha;
        ctx.lineWidth = Math.max(2, 3.2 * scaleFactor);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r1 * 0.45, 0, Math.PI * 2);
        ctx.fillStyle = click.color || "#3b82f6";
        ctx.globalAlpha = alpha * 0.35;
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // Optional interactive Focus Target Reticle when editing a Zoom Block
  if (focusPickerTarget) {
    const pt = sourceNormalizedToCanvasPoint(
      focusPickerTarget.x,
      focusPickerTarget.y,
      screenRect,
      camera.scale,
      camera.focusX,
      camera.focusY,
    );
    const r = Math.max(12, 22 * scaleFactor);
    ctx.save();
    ctx.strokeStyle = "#2563eb";
    ctx.lineWidth = Math.max(1.8, 2.5 * scaleFactor);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(pt.x - r * 1.45, pt.y);
    ctx.lineTo(pt.x - r * 0.45, pt.y);
    ctx.moveTo(pt.x + r * 0.45, pt.y);
    ctx.lineTo(pt.x + r * 1.45, pt.y);
    ctx.moveTo(pt.x, pt.y - r * 1.45);
    ctx.lineTo(pt.x, pt.y - r * 0.45);
    ctx.moveTo(pt.x, pt.y + r * 0.45);
    ctx.lineTo(pt.x, pt.y + r * 1.45);
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, Math.max(2.5, 4 * scaleFactor), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore(); // end screen clip

  // Subtle 1px pure white/black inner edge outline (better-ui discipline)
  ctx.save();
  roundRect(
    ctx,
    geometry.frameRect.x,
    geometry.frameRect.y,
    geometry.frameRect.width,
    geometry.frameRect.height,
    geometry.outerRadius,
  );
  ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  ctx.restore(); // end 3D tilt transform

  // 7. Keystroke HUD Pill (floating crisp over stage bottom center)
  drawKeystrokeHud(ctx, width, height, project, timeSec, reducedMotion);

  // 8. Draggable Webcam Bubble with Voice-Reactive Speaking Ring
  drawWebcamBubble(ctx, width, height, project, timeSec, webcamVideoEl, audioLevel);

  return geometry;
}
