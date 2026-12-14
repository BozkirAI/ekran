import { describe, expect, it } from "vitest";
import {
  criticallyDampedStep,
  evaluateCameraAtTime,
  stepCriticallyDampedSpring,
} from "../src/engine/springCamera";
import type { ZoomBlock } from "../src/engine/types";

describe("springCamera — kritik sönümlü yay kamera fiziği", () => {
  it("criticallyDampedStep strictly increases from 0 to 1 without overshoot", () => {
    expect(criticallyDampedStep(0, 12)).toBe(0);
    let prev = 0;
    for (let t = 0.05; t <= 2.0; t += 0.05) {
      const val = criticallyDampedStep(t, 12);
      expect(val).toBeGreaterThanOrEqual(prev);
      expect(val).toBeLessThanOrEqual(1);
      prev = val;
    }
    expect(criticallyDampedStep(1.5, 12)).toBeGreaterThan(0.999);
  });

  it("stepCriticallyDampedSpring settles analytically toward target with zero overshoot", () => {
    let value = 1.0;
    let velocity = 0;
    const target = 2.2;
    const omega0 = Math.sqrt(140);

    for (let i = 0; i < 120; i++) {
      const next = stepCriticallyDampedSpring(value, velocity, target, omega0, 1 / 60);
      expect(next.value).toBeGreaterThanOrEqual(value - 1e-9);
      expect(next.value).toBeLessThanOrEqual(target + 1e-6);
      value = next.value;
      velocity = next.velocity;
    }
    expect(value).toBeCloseTo(target, 3);
  });

  it("smoothly zooms into a ZoomBlock and settles back to 1x after it ends", () => {
    const blocks: ZoomBlock[] = [
      {
        id: "z1",
        startSec: 1.0,
        endSec: 3.0,
        scale: 2.0,
        targetX: 0.75,
        targetY: 0.25,
        tone: "blue",
      },
    ];

    const before = evaluateCameraAtTime(0.5, blocks, "cinematic");
    expect(before.scale).toBe(1);
    expect(before.focusX).toBe(0.5);
    expect(before.focusY).toBe(0.5);

    const midRamp = evaluateCameraAtTime(1.18, blocks, "cinematic");
    expect(midRamp.scale).toBeGreaterThan(1.1);
    expect(midRamp.scale).toBeLessThan(1.98);
    expect(midRamp.focusX).toBeGreaterThan(0.55);
    expect(midRamp.focusX).toBeLessThan(0.75);
    expect(midRamp.activeBlockId).toBe("z1");

    const settledIn = evaluateCameraAtTime(2.6, blocks, "cinematic");
    expect(settledIn.scale).toBeCloseTo(2.0, 2);
    expect(settledIn.focusX).toBeCloseTo(0.75, 2);
    expect(settledIn.focusY).toBeCloseTo(0.25, 2);

    const settlingOut = evaluateCameraAtTime(3.2, blocks, "cinematic");
    expect(settlingOut.scale).toBeLessThan(settledIn.scale);
    expect(settlingOut.scale).toBeGreaterThan(1.02);

    const rested = evaluateCameraAtTime(5.0, blocks, "cinematic");
    expect(rested.scale).toBe(1);
    expect(rested.focusX).toBe(0.5);
    expect(rested.focusY).toBe(0.5);
  });

  it("jumps immediately when reducedMotion or instant preset is active", () => {
    const blocks: ZoomBlock[] = [
      {
        id: "z1",
        startSec: 1.0,
        endSec: 2.0,
        scale: 2.4,
        targetX: 0.2,
        targetY: 0.8,
        tone: "copper",
      },
    ];

    const inside = evaluateCameraAtTime(1.01, blocks, "cinematic", true);
    expect(inside.scale).toBe(2.4);
    expect(inside.focusX).toBe(0.2);
    expect(inside.focusY).toBe(0.8);

    const outside = evaluateCameraAtTime(2.01, blocks, "instant", false);
    expect(outside.scale).toBe(1);
  });
});
