import { describe, expect, it } from "vitest";
import { buildMedianCutPalette, encodeGif89a, parseGifHeader } from "../src/engine/gifEncoder";

function makeGradientFrame(width: number, height: number, phase: number): Uint8Array {
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const off = (y * width + x) * 4;
      rgba[off] = Math.round(((x + phase * 12) % width) / width * 255);
      rgba[off + 1] = Math.round((y / height) * 200);
      rgba[off + 2] = Math.round(((x + y) % 255));
      rgba[off + 3] = 255;
    }
  }
  return rgba;
}

describe("gifEncoder — GIF89a ikili başlık, Median-Cut palet ve LZW doğrulaması", () => {
  it("builds a valid power-of-2 Median-Cut palette up to 256 RGB colors", () => {
    const frameA = makeGradientFrame(64, 36, 0);
    const frameB = makeGradientFrame(64, 36, 1);
    const palette = buildMedianCutPalette([{ rgba: frameA }, { rgba: frameB }], 256);

    const entryCount = palette.length / 3;
    expect(entryCount).toBeGreaterThanOrEqual(16);
    expect(entryCount).toBeLessThanOrEqual(256);
    expect((entryCount & (entryCount - 1))).toBe(0); // power of 2
  });

  it("encodes valid GIF89a binary bytes with Netscape loop, exact frame count, and trailer", () => {
    const width = 96;
    const height = 54;
    const frames = [
      { rgba: makeGradientFrame(width, height, 0), delayMs: 80 },
      { rgba: makeGradientFrame(width, height, 1), delayMs: 80 },
      { rgba: makeGradientFrame(width, height, 2), delayMs: 80 },
    ];

    const bytes = encodeGif89a(frames, {
      width,
      height,
      repeat: 0,
      maxColors: 128,
      dither: true,
    });

    const parsed = parseGifHeader(bytes);
    expect(parsed.signature).toBe("GIF89a");
    expect(parsed.width).toBe(width);
    expect(parsed.height).toBe(height);
    expect(parsed.hasGlobalColorTable).toBe(true);
    expect(parsed.globalColorTableSize).toBeGreaterThanOrEqual(16);
    expect(parsed.globalColorTableSize).toBeLessThanOrEqual(128);
    expect(parsed.hasNetscapeLoop).toBe(true);
    expect(parsed.frameCount).toBe(3);
    expect(parsed.hasTrailer).toBe(true);
    expect(bytes[bytes.length - 1]).toBe(0x3b);
  });

  it("throws when asked to encode empty frame list", () => {
    expect(() => encodeGif89a([], { width: 100, height: 100 })).toThrow();
  });
});
