import type { SpringParams, SpringPresetId, ZoomBlock } from "./types";

export const SPRING_PRESETS: Record<SpringPresetId, SpringParams> = {
  cinematic: {
    id: "cinematic",
    label: "Sinematik (Yumuşak)",
    stiffness: 140,
    damping: 23.66, // critically damped: 2 * sqrt(140)
    rampSeconds: 0.65,
  },
  snappy: {
    id: "snappy",
    label: "Keskin (Hızlı)",
    stiffness: 260,
    damping: 32.25, // 2 * sqrt(260)
    rampSeconds: 0.42,
  },
  silk: {
    id: "silk",
    label: "İpek (Ağır)",
    stiffness: 95,
    damping: 19.49, // 2 * sqrt(95)
    rampSeconds: 0.85,
  },
  instant: {
    id: "instant",
    label: "Anlık (Animasyonsuz)",
    stiffness: 1000,
    damping: 64,
    rampSeconds: 0.01,
  },
};

export interface CameraState {
  scale: number;
  /** Normalized source focal coordinate X [0..1] */
  focusX: number;
  /** Normalized source focal coordinate Y [0..1] */
  focusY: number;
  /** Active zoom block ID if currently zoomed or transitioning */
  activeBlockId: string | null;
}

/**
 * Exact analytical solution of a critically-damped spring starting from rest (x0 = 0, v0 = 0)
 * moving toward target 1 over elapsed time `dt` with angular frequency `omega0 = sqrt(stiffness)`.
 *
 * Critically damped response:
 *   x(t) = 1 - (1 + omega0 * t) * exp(-omega0 * t)
 *
 * Properties:
 * - Strictly monotonic in [0, 1] (zero overshoot / zero ringing)
 * - Smooth C1 velocity continuity (starts at 0 velocity, eases out smoothly to 0)
 * - Deterministic for any scrub timestamp `t` (works identically in 60 FPS preview & offline GIF render)
 */
export function criticallyDampedStep(dt: number, omega0: number): number {
  if (dt <= 0) return 0;
  const w = Math.max(0.001, omega0);
  const wt = w * dt;
  if (wt > 25) return 1;
  return 1 - (1 + wt) * Math.exp(-wt);
}

/**
 * Steps a 1D critically-damped spring state (value, velocity) toward target by `dt` seconds
 * using the exact analytical closed-form step (unconditionally stable for any dt).
 */
export function stepCriticallyDampedSpring(
  current: number,
  velocity: number,
  target: number,
  omega0: number,
  dt: number,
): { value: number; velocity: number } {
  if (dt <= 0) return { value: current, velocity };
  const w = Math.max(0.001, omega0);
  const x0 = current - target;
  const exp = Math.exp(-w * dt);
  const c1 = x0;
  const c2 = velocity + w * x0;
  const nextX = (c1 + c2 * dt) * exp;
  const nextV = (c2 - w * (c1 + c2 * dt)) * exp;
  return {
    value: target + nextX,
    velocity: nextV,
  };
}

/**
 * Computes the deterministic camera target (scale, focusX, focusY) for an arbitrary source timestamp `timeSec`
 * across all zoom blocks using critically-damped spring simulation over a fixed sub-stepped timeline.
 *
 * Because it simulates deterministically from the start of the active/preceding neighborhood,
 * scrubbing backwards, jumping to any frame, and exporting deterministic GIF frames always match 1:1.
 */
export function evaluateCameraAtTime(
  timeSec: number,
  zoomBlocks: ZoomBlock[],
  presetId: SpringPresetId = "cinematic",
  reducedMotion = false,
): CameraState {
  if (zoomBlocks.length === 0) {
    return { scale: 1, focusX: 0.5, focusY: 0.5, activeBlockId: null };
  }

  const sorted = [...zoomBlocks].sort((a, b) => a.startSec - b.startSec);

  if (reducedMotion || presetId === "instant") {
    for (const block of sorted) {
      if (timeSec >= block.startSec && timeSec <= block.endSec) {
        return {
          scale: clamp(block.scale, 1, 3.5),
          focusX: clamp(block.targetX, 0, 1),
          focusY: clamp(block.targetY, 0, 1),
          activeBlockId: block.id,
        };
      }
    }
    return { scale: 1, focusX: 0.5, focusY: 0.5, activeBlockId: null };
  }

  const preset = SPRING_PRESETS[presetId] ?? SPRING_PRESETS.cinematic;
  const omega0 = Math.sqrt(preset.stiffness);

  // Analytical simulation from t=0 up to timeSec using event boundaries + exact closed-form spring steps.
  // Because zoom block targets are piecewise-constant on intervals, the exact closed-form spring step
  // can jump across each entire interval in ONE analytical calculation — O(N) where N = zoomBlocks.length!
  let scale = 1;
  let scaleV = 0;
  let focusX = 0.5;
  let focusXV = 0;
  let focusY = 0.5;
  let focusYV = 0;

  let cursor = 0;
  let activeBlockId: string | null = null;

  const advanceTo = (nextT: number, targetScale: number, targetX: number, targetY: number) => {
    const dt = nextT - cursor;
    if (dt <= 0) return;
    const s = stepCriticallyDampedSpring(scale, scaleV, targetScale, omega0, dt);
    const x = stepCriticallyDampedSpring(focusX, focusXV, targetX, omega0, dt);
    const y = stepCriticallyDampedSpring(focusY, focusYV, targetY, omega0, dt);
    scale = s.value;
    scaleV = s.velocity;
    focusX = x.value;
    focusXV = x.velocity;
    focusY = y.value;
    focusYV = y.velocity;
    cursor = nextT;
  };

  for (const block of sorted) {
    if (timeSec <= cursor) break;

    // Gap before this block: target rests at neutral (1, 0.5, 0.5)
    if (block.startSec > cursor) {
      const gapEnd = Math.min(block.startSec, timeSec);
      advanceTo(gapEnd, 1, 0.5, 0.5);
    }

    if (timeSec <= cursor) break;

    // Inside this zoom block
    if (block.endSec > cursor) {
      const segEnd = Math.min(block.endSec, timeSec);
      advanceTo(
        segEnd,
        clamp(block.scale, 1, 3.5),
        clamp(block.targetX, 0, 1),
        clamp(block.targetY, 0, 1),
      );
      if (timeSec >= block.startSec && timeSec <= block.endSec) {
        activeBlockId = block.id;
      }
    }
  }

  // Remaining tail after last zoom block: settle back to neutral
  if (timeSec > cursor) {
    advanceTo(timeSec, 1, 0.5, 0.5);
  }

  // Snap microscopic floating residuals cleanly
  if (Math.abs(scale - 1) < 0.0005 && Math.abs(scaleV) < 0.001) {
    scale = 1;
    focusX = 0.5;
    focusY = 0.5;
  }

  return {
    scale: clamp(scale, 1, 3.5),
    focusX: clamp(focusX, 0, 1),
    focusY: clamp(focusY, 0, 1),
    activeBlockId,
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}
