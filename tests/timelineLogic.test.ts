import { describe, expect, it } from "vitest";
import {
  createZoomBlockAt,
  formatTimecode,
  getEffectiveOutputDuration,
  getPlayableSourceSegments,
  mapOutputTimeToSourceTime,
  normalizeZoomBlocks,
  skipCutIfNeeded,
  suggestZoomBlocksFromClicks,
  updateZoomBlockBounds,
} from "../src/engine/timelineLogic";
import type { TimelineConfig, ZoomBlock } from "../src/engine/types";

describe("timelineLogic — zoom bloğu çakışma, kırpma ve hız mantığı", () => {
  it("resolves overlapping zoom blocks and clamps scales to [1.3, 3.0]", () => {
    const raw: ZoomBlock[] = [
      { id: "a", startSec: 1.0, endSec: 3.0, scale: 5.0, targetX: 1.5, targetY: -0.2, tone: "blue" },
      { id: "b", startSec: 2.0, endSec: 3.5, scale: 0.9, targetX: 0.5, targetY: 0.5, tone: "copper" },
    ];

    const normalized = normalizeZoomBlocks(raw, 8.0);
    expect(normalized).toHaveLength(2);
    expect(normalized[0].scale).toBe(3.0);
    expect(normalized[0].targetX).toBe(1);
    expect(normalized[0].targetY).toBe(0);
    expect(normalized[1].scale).toBe(1.3);
    expect(normalized[1].startSec).toBeGreaterThanOrEqual(normalized[0].endSec);
  });

  it("clamps zoom block resizing against neighbor bounds without overlapping", () => {
    const blocks: ZoomBlock[] = [
      { id: "z1", startSec: 0.5, endSec: 2.0, scale: 1.8, targetX: 0.5, targetY: 0.5, tone: "blue" },
      { id: "z2", startSec: 3.0, endSec: 4.5, scale: 2.0, targetX: 0.6, targetY: 0.6, tone: "copper" },
    ];

    const stretched = updateZoomBlockBounds(blocks, "z1", 0.5, 3.8, 8.0);
    expect(stretched[0].endSec).toBe(3.0);
    expect(stretched[1].startSec).toBe(3.0);
  });

  it("finds a valid non-overlapping slot when adding a new zoom block", () => {
    const existing: ZoomBlock[] = [
      { id: "z1", startSec: 0, endSec: 3.0, scale: 1.8, targetX: 0.5, targetY: 0.5, tone: "blue" },
    ];

    const added = createZoomBlockAt(existing, 1.5, 8.0);
    expect(added).not.toBeNull();
    expect(added!.startSec).toBeGreaterThanOrEqual(3.0);
    expect(added!.endSec).toBeLessThanOrEqual(8.0);
  });

  it("computes effective duration and maps output timestamps across trims, cuts, and speed", () => {
    const tl: TimelineConfig = {
      durationSec: 10,
      trimStartSec: 1,
      trimEndSec: 9,
      cuts: [{ id: "c1", startSec: 4, endSec: 6 }],
      speed: 2,
      zoomBlocks: [],
      clickEvents: [],
      keystrokes: [],
    };

    // Active source intervals: [1, 4] (3s) + [6, 9] (3s) = 6s raw / 2x speed = 3.0s output
    const segments = getPlayableSourceSegments(tl);
    expect(segments).toEqual([
      { startSec: 1, endSec: 4 },
      { startSec: 6, endSec: 9 },
    ]);
    expect(getEffectiveOutputDuration(tl)).toBe(3);

    // Output t = 0 -> source 1.0; output t = 1.5s (3.0s source elapsed) -> source 4.0;
    // output t = 2.0s (4.0s source elapsed) -> skips [4, 6] cut -> source 7.0
    expect(mapOutputTimeToSourceTime(tl, 0)).toBe(1);
    expect(mapOutputTimeToSourceTime(tl, 2.0)).toBe(7);
    expect(skipCutIfNeeded(tl, 4.5)).toBe(6);
  });

  it("clusters click events into non-overlapping auto-zoom suggestions", () => {
    const suggested = suggestZoomBlocksFromClicks(
      [
        { id: "c1", timeSec: 1.2, x: 0.3, y: 0.4, color: "#3b82f6" },
        { id: "c2", timeSec: 1.5, x: 0.4, y: 0.4, color: "#3b82f6" },
        { id: "c3", timeSec: 5.5, x: 0.8, y: 0.7, color: "#f59e0b" },
      ],
      8.0,
    );
    expect(suggested).toHaveLength(2);
    expect(suggested[0].endSec).toBeLessThanOrEqual(suggested[1].startSec);
  });

  it("formats tabular timecodes as MM:SS.CC", () => {
    expect(formatTimecode(0)).toBe("00:00.00");
    expect(formatTimecode(4.12)).toBe("00:04.12");
    expect(formatTimecode(65.89)).toBe("01:05.89");
  });
});
