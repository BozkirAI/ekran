import { describe, expect, it } from "vitest";
import {
  ASPECT_RATIOS,
  canvasPointToSourceNormalized,
  computeStageGeometry,
  computeZoomedDrawRect,
  sourceNormalizedToCanvasPoint,
} from "../src/engine/layoutMath";
import type { FrameConfig } from "../src/engine/types";

const BASE_FRAME: FrameConfig = {
  style: "browser",
  browserUrl: "ekran.bozkiredu.org",
  windowTitle: "Demo",
  padding: 64,
  borderRadius: 18,
  shadowIntensity: 0.7,
  tiltX: 0,
  tiltY: 0,
};

describe("layoutMath — en-boy oranı, çerçeve ve zoom koordinat matematiği", () => {
  it("preserves exact native 16:9 source aspect ratio across all 4 aspect ratio presets", () => {
    const srcW = 1920;
    const srcH = 1080;
    const targetAspect = srcW / srcH;

    for (const spec of Object.values(ASPECT_RATIOS)) {
      const geom = computeStageGeometry(spec.width, spec.height, srcW, srcH, BASE_FRAME);
      const renderedAspect = geom.screenRect.width / geom.screenRect.height;
      expect(renderedAspect).toBeCloseTo(targetAspect, 3);
      expect(geom.frameRect.x).toBeGreaterThanOrEqual(0);
      expect(geom.frameRect.y).toBeGreaterThanOrEqual(0);
      expect(geom.frameRect.x + geom.frameRect.width).toBeLessThanOrEqual(spec.width + 0.01);
      expect(geom.frameRect.y + geom.frameRect.height).toBeLessThanOrEqual(spec.height + 0.01);
    }
  });

  it("computes concentric outerRadius > innerRadius for glass bezel style", () => {
    const glassFrame: FrameConfig = { ...BASE_FRAME, style: "glass", borderRadius: 16 };
    const geom = computeStageGeometry(1920, 1080, 1280, 720, glassFrame);
    expect(geom.outerRadius).toBeGreaterThan(geom.innerRadius);
    expect(geom.chromeHeight).toBe(0);
  });

  it("clamps zoomed draw rectangle strictly to screenRect bounds so no empty margin leaks", () => {
    const geom = computeStageGeometry(1920, 1080, 1280, 720, BASE_FRAME);
    const extremeCorners = [
      { fx: 0, fy: 0 },
      { fx: 1, fy: 0 },
      { fx: 0, fy: 1 },
      { fx: 1, fy: 1 },
    ];

    for (const c of extremeCorners) {
      const draw = computeZoomedDrawRect(geom.screenRect, 2.5, c.fx, c.fy);
      expect(draw.x).toBeLessThanOrEqual(geom.screenRect.x + 1e-6);
      expect(draw.y).toBeLessThanOrEqual(geom.screenRect.y + 1e-6);
      expect(draw.x + draw.width).toBeGreaterThanOrEqual(
        geom.screenRect.x + geom.screenRect.width - 1e-6,
      );
      expect(draw.y + draw.height).toBeGreaterThanOrEqual(
        geom.screenRect.y + geom.screenRect.height - 1e-6,
      );
    }
  });

  it("inverts sourceNormalized <-> canvasPoint cleanly even while zoomed to 2.2x", () => {
    const geom = computeStageGeometry(1920, 1080, 1280, 720, BASE_FRAME);
    const scale = 2.2;
    const focusX = 0.62;
    const focusY = 0.38;

    const canvasPt = sourceNormalizedToCanvasPoint(0.68, 0.42, geom.screenRect, scale, focusX, focusY);
    const back = canvasPointToSourceNormalized(
      canvasPt.x,
      canvasPt.y,
      geom.screenRect,
      scale,
      focusX,
      focusY,
    );

    expect(back.inside).toBe(true);
    expect(back.x).toBeCloseTo(0.68, 4);
    expect(back.y).toBeCloseTo(0.42, 4);
  });
});
