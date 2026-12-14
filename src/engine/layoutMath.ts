import type { AspectRatioId, AspectRatioSpec, FrameConfig } from "./types";

export const ASPECT_RATIOS: Record<AspectRatioId, AspectRatioSpec> = {
  "16:9": {
    id: "16:9",
    label: "16:9 Lansman",
    shortLabel: "16:9",
    width: 1920,
    height: 1080,
    export4kWidth: 3840,
    export4kHeight: 2160,
    description: "YouTube, ürün tanıtımı ve web sitesi hero videosu",
  },
  "9:16": {
    id: "9:16",
    label: "9:16 Dikey",
    shortLabel: "9:16",
    width: 1080,
    height: 1920,
    export4kWidth: 2160,
    export4kHeight: 3840,
    description: "Instagram Reels, YouTube Shorts ve mobil dikey akış",
  },
  "1:1": {
    id: "1:1",
    label: "1:1 Kare",
    shortLabel: "1:1",
    width: 1080,
    height: 1080,
    export4kWidth: 2160,
    export4kHeight: 2160,
    description: "LinkedIn, X ve sosyal medya kare gönderileri",
  },
  "readme-gif": {
    id: "readme-gif",
    label: "960×540 README GIF",
    shortLabel: "GIF 960",
    width: 960,
    height: 540,
    export4kWidth: 3840,
    export4kHeight: 2160,
    description: "GitHub README ve belge vitrini için optimize 16:9 GIF",
  },
};

export const ASPECT_RATIO_ORDER: AspectRatioId[] = ["16:9", "9:16", "1:1", "readme-gif"];

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface StageGeometry {
  canvasWidth: number;
  canvasHeight: number;
  /** Full outer window frame including title/address bar */
  frameRect: Rect;
  /** Chrome header height inside frameRect */
  chromeHeight: number;
  /** Active screen viewport inside frameRect where video/demo renders */
  screenRect: Rect;
  /** Scaled border radius for outer frame */
  outerRadius: number;
  /** Scaled border radius for inner screen */
  innerRadius: number;
}

export function getChromeBaseHeight(style: FrameConfig["style"]): number {
  switch (style) {
    case "macos":
      return 38;
    case "browser":
      return 46;
    case "glass":
      return 0;
    case "none":
      return 0;
  }
}

/**
 * Computes exact pixel geometry of the framed window and inner screen inside an output canvas
 * of `(canvasWidth, canvasHeight)` for a source media of `(sourceWidth, sourceHeight)` while
 * strictly preserving native source aspect ratio (never stretches media).
 */
export function computeStageGeometry(
  canvasWidth: number,
  canvasHeight: number,
  sourceWidth: number,
  sourceHeight: number,
  frame: FrameConfig,
): StageGeometry {
  const safeSrcW = Math.max(1, sourceWidth);
  const safeSrcH = Math.max(1, sourceHeight);
  const minDim = Math.min(canvasWidth, canvasHeight);
  const scaleFactor = minDim / 1080;

  const pad = Math.max(0, frame.padding) * scaleFactor;
  const chromeHeight = Math.round(getChromeBaseHeight(frame.style) * scaleFactor);
  const glassBezel = frame.style === "glass" ? Math.round(10 * scaleFactor) : 0;

  const availW = Math.max(64, canvasWidth - pad * 2 - glassBezel * 2);
  const availH = Math.max(64, canvasHeight - pad * 2 - chromeHeight - glassBezel * 2);

  const srcAspect = safeSrcW / safeSrcH;
  let screenW = availW;
  let screenH = screenW / srcAspect;

  if (screenH > availH) {
    screenH = availH;
    screenW = screenH * srcAspect;
  }

  const frameW = screenW + glassBezel * 2;
  const frameH = screenH + chromeHeight + glassBezel * 2;

  const frameX = (canvasWidth - frameW) / 2;
  const frameY = (canvasHeight - frameH) / 2;

  const screenX = frameX + glassBezel;
  const screenY = frameY + chromeHeight + glassBezel;

  const baseRadius = Math.max(0, frame.borderRadius) * scaleFactor;
  const innerRadius = baseRadius;
  const outerRadius = frame.style === "glass" ? innerRadius + glassBezel : innerRadius;

  return {
    canvasWidth,
    canvasHeight,
    frameRect: { x: frameX, y: frameY, width: frameW, height: frameH },
    chromeHeight,
    screenRect: { x: screenX, y: screenY, width: screenW, height: screenH },
    outerRadius,
    innerRadius,
  };
}

/**
 * Computes the zoomed draw rectangle of the source video inside `screenRect`, clamped strictly
 * so the zoomed image never reveals empty edges outside the screen viewport.
 */
export function computeZoomedDrawRect(
  screenRect: Rect,
  scale: number,
  focusX: number,
  focusY: number,
): Rect {
  const clampedScale = Math.max(1, scale);
  const drawW = screenRect.width * clampedScale;
  const drawH = screenRect.height * clampedScale;

  const fx = Math.max(0, Math.min(1, focusX));
  const fy = Math.max(0, Math.min(1, focusY));

  // Place normalized focus point near the viewport center, then clamp to viewport edges
  const idealX = screenRect.x + screenRect.width / 2 - fx * drawW;
  const idealY = screenRect.y + screenRect.height / 2 - fy * drawH;

  const minX = screenRect.x + screenRect.width - drawW;
  const maxX = screenRect.x;
  const minY = screenRect.y + screenRect.height - drawH;
  const maxY = screenRect.y;

  return {
    x: Math.max(minX, Math.min(maxX, idealX)),
    y: Math.max(minY, Math.min(maxY, idealY)),
    width: drawW,
    height: drawH,
  };
}

/**
 * Maps a canvas pointer click `(canvasX, canvasY)` back to normalized source coordinates `(0..1, 0..1)`
 * accounting for current camera zoom & pan so clicking on the canvas picks the exact pixel target.
 */
export function canvasPointToSourceNormalized(
  canvasX: number,
  canvasY: number,
  screenRect: Rect,
  scale: number,
  focusX: number,
  focusY: number,
): { x: number; y: number; inside: boolean } {
  const inside =
    canvasX >= screenRect.x &&
    canvasX <= screenRect.x + screenRect.width &&
    canvasY >= screenRect.y &&
    canvasY <= screenRect.y + screenRect.height;

  const drawRect = computeZoomedDrawRect(screenRect, scale, focusX, focusY);
  const nx = (canvasX - drawRect.x) / Math.max(1, drawRect.width);
  const ny = (canvasY - drawRect.y) / Math.max(1, drawRect.height);

  return {
    x: Math.max(0, Math.min(1, nx)),
    y: Math.max(0, Math.min(1, ny)),
    inside,
  };
}

/**
 * Maps normalized source coordinates `(nx, ny)` to canvas coordinates inside the zoomed viewport.
 */
export function sourceNormalizedToCanvasPoint(
  nx: number,
  ny: number,
  screenRect: Rect,
  scale: number,
  focusX: number,
  focusY: number,
): { x: number; y: number } {
  const drawRect = computeZoomedDrawRect(screenRect, scale, focusX, focusY);
  return {
    x: drawRect.x + Math.max(0, Math.min(1, nx)) * drawRect.width,
    y: drawRect.y + Math.max(0, Math.min(1, ny)) * drawRect.height,
  };
}
