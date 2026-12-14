import { describe, expect, it } from "vitest";
import { createDemoProject } from "../src/engine/demoScene";
import { deserializeProject, serializeProject } from "../src/engine/storage";

describe("storage — proje ayarları JSON yedek round-trip doğrulaması", () => {
  it("preserves full ProjectState losslessly across serialize -> deserialize round-trip", () => {
    const original = createDemoProject();
    original.name = "BozkırEdu Özel Lansman";
    original.aspectRatio = "readme-gif";
    original.frame.tiltX = -6;
    original.frame.tiltY = 8;
    original.frame.browserUrl = "ekran.bozkiredu.org/test";
    original.timeline.speed = 1.5;
    original.timeline.cuts = [{ id: "cut-1", startSec: 3.2, endSec: 4.0 }];

    const json = serializeProject(original);
    const restored = deserializeProject(json);

    expect(restored.version).toBe(1);
    expect(restored.name).toBe("BozkırEdu Özel Lansman");
    expect(restored.aspectRatio).toBe("readme-gif");
    expect(restored.frame.tiltX).toBe(-6);
    expect(restored.frame.tiltY).toBe(8);
    expect(restored.frame.browserUrl).toBe("ekran.bozkiredu.org/test");
    expect(restored.timeline.speed).toBe(1.5);
    expect(restored.timeline.cuts).toEqual([{ id: "cut-1", startSec: 3.2, endSec: 4.0 }]);
    expect(restored.timeline.zoomBlocks).toHaveLength(original.timeline.zoomBlocks.length);
    expect(restored.timeline.keystrokes).toEqual(original.timeline.keystrokes);
    expect(restored.webcam).toEqual(original.webcam);
  });

  it("clamps invalid out-of-range numeric properties safely on import", () => {
    const corrupted = JSON.stringify({
      version: 1,
      name: "Test",
      frame: { padding: 9999, borderRadius: -50, tiltX: 90, shadowIntensity: 5 },
      timeline: { durationSec: 10, trimStartSec: -4, trimEndSec: 500, speed: 99 },
    });

    const restored = deserializeProject(corrupted);
    expect(restored.frame.padding).toBe(180);
    expect(restored.frame.borderRadius).toBe(0);
    expect(restored.frame.tiltX).toBe(18);
    expect(restored.frame.shadowIntensity).toBe(1);
    expect(restored.timeline.trimStartSec).toBe(0);
    expect(restored.timeline.trimEndSec).toBe(10);
    expect(restored.timeline.speed).toBe(1);
  });

  it("rejects malformed JSON or unsupported schema versions", () => {
    expect(() => deserializeProject("{not-valid-json")).toThrow();
    expect(() => deserializeProject(JSON.stringify({ version: 99 }))).toThrow();
  });
});
