/**
 * Zero-dependency, pure TypeScript binary GIF89a Encoder with Median-Cut Color Quantization
 * and Variable-Width LZW Compression.
 *
 * Designed for crystal-clear, low-footprint 960x540 GitHub README demo GIFs
 * running 100% offline in the browser (and Node.js for build/docs automation).
 */

export interface GifFrameInput {
  /** RGBA Uint8ClampedArray or Uint8Array of length width * height * 4 */
  rgba: Uint8Array | Uint8ClampedArray;
  /** Frame delay in milliseconds (converted to 1/100s centiseconds) */
  delayMs: number;
}

export interface GifEncodeOptions {
  width: number;
  height: number;
  /** Repeat count: 0 = loop forever */
  repeat?: number;
  /** Maximum palette size (power of 2, up to 256) */
  maxColors?: number;
  /** Apply ordered Bayer 2x2 subtle dithering for smooth gradients */
  dither?: boolean;
}

export interface ParsedGifHeader {
  signature: string;
  width: number;
  height: number;
  hasGlobalColorTable: boolean;
  globalColorTableSize: number;
  hasNetscapeLoop: boolean;
  frameCount: number;
  hasTrailer: boolean;
}

interface ColorBox {
  colors: number[]; // packed 0xRRGGBB sampled colors
  rMin: number;
  rMax: number;
  gMin: number;
  gMax: number;
  bMin: number;
  bMax: number;
}

function makeColorBox(colors: number[]): ColorBox {
  let rMin = 255;
  let rMax = 0;
  let gMin = 255;
  let gMax = 0;
  let bMin = 255;
  let bMax = 0;

  for (let i = 0; i < colors.length; i++) {
    const c = colors[i];
    const r = (c >> 16) & 0xff;
    const g = (c >> 8) & 0xff;
    const b = c & 0xff;
    if (r < rMin) rMin = r;
    if (r > rMax) rMax = r;
    if (g < gMin) gMin = g;
    if (g > gMax) gMax = g;
    if (b < bMin) bMin = b;
    if (b > bMax) bMax = b;
  }

  return { colors, rMin, rMax, gMin, gMax, bMin, bMax };
}

/**
 * Median-Cut Color Quantizer.
 * Samples pixels across RGBA frames and partitions RGB color space along widest channels
 * to produce an optimal `maxColors` (default 256) palette.
 */
export function buildMedianCutPalette(
  frames: Array<{ rgba: Uint8Array | Uint8ClampedArray }>,
  maxColors = 256,
): Uint8Array {
  const targetColors = Math.max(2, Math.min(256, maxColors));
  const sampled: number[] = [];

  // Adaptive stride to sample up to ~48,000 representative pixels fast
  const totalPixels = frames.reduce((acc, f) => acc + (f.rgba.length >> 2), 0);
  const stride = Math.max(1, Math.floor(totalPixels / 48000));

  for (let fi = 0; fi < frames.length; fi++) {
    const rgba = frames[fi].rgba;
    const len = rgba.length;
    for (let i = 0; i < len; i += stride * 4) {
      const r = rgba[i];
      const g = rgba[i + 1];
      const b = rgba[i + 2];
      sampled.push((r << 16) | (g << 8) | b);
    }
  }

  if (sampled.length === 0) {
    sampled.push(0x000000, 0xffffff);
  }

  const boxes: ColorBox[] = [makeColorBox(sampled)];

  while (boxes.length < targetColors) {
    // Pick splittable box with largest channel range * log(count)
    let bestIdx = -1;
    let bestScore = -1;
    for (let i = 0; i < boxes.length; i++) {
      const box = boxes[i];
      if (box.colors.length < 2) continue;
      const range = Math.max(box.rMax - box.rMin, box.gMax - box.gMin, box.bMax - box.bMin);
      if (range === 0) continue;
      const score = range * Math.log2(box.colors.length + 1);
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }

    if (bestIdx === -1) break;
    const box = boxes.splice(bestIdx, 1)[0];

    const rRange = box.rMax - box.rMin;
    const gRange = box.gMax - box.gMin;
    const bRange = box.bMax - box.bMin;

    if (rRange >= gRange && rRange >= bRange) {
      box.colors.sort((a, b) => ((a >> 16) & 0xff) - ((b >> 16) & 0xff));
    } else if (gRange >= rRange && gRange >= bRange) {
      box.colors.sort((a, b) => ((a >> 8) & 0xff) - ((b >> 8) & 0xff));
    } else {
      box.colors.sort((a, b) => (a & 0xff) - (b & 0xff));
    }

    const mid = box.colors.length >> 1;
    boxes.push(makeColorBox(box.colors.slice(0, mid)));
    boxes.push(makeColorBox(box.colors.slice(mid)));
  }

  // Palette table size must be a power of 2 (2..256)
  let tableEntries = 2;
  while (tableEntries < boxes.length && tableEntries < 256) {
    tableEntries <<= 1;
  }

  const palette = new Uint8Array(tableEntries * 3);
  for (let i = 0; i < boxes.length && i < tableEntries; i++) {
    const cols = boxes[i].colors;
    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    for (let j = 0; j < cols.length; j++) {
      const c = cols[j];
      rSum += (c >> 16) & 0xff;
      gSum += (c >> 8) & 0xff;
      bSum += c & 0xff;
    }
    const n = Math.max(1, cols.length);
    palette[i * 3] = Math.round(rSum / n);
    palette[i * 3 + 1] = Math.round(gSum / n);
    palette[i * 3 + 2] = Math.round(bSum / n);
  }

  return palette;
}

/**
 * Maps an RGBA pixel buffer to palette indices using a fast 5-bit RGB cube lookup cache (32x32x32 = 32768 entries)
 * with optional subtle 2x2 Bayer ordered dithering for smooth wallpaper gradients.
 */
function quantizeFrameToIndices(
  rgba: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
  palette: Uint8Array,
  lookupCache: Int16Array,
  dither: boolean,
): Uint8Array {
  const paletteLen = palette.length / 3;
  const indices = new Uint8Array(width * height);
  const bayer2x2 = [
    [-6, 4],
    [2, -2],
  ];

  for (let y = 0; y < height; y++) {
    const rowOff = y * width;
    const bayerRow = bayer2x2[y & 1];
    for (let x = 0; x < width; x++) {
      const pIdx = rowOff + x;
      const off = pIdx << 2;
      const d = dither ? bayerRow[x & 1] : 0;

      const r = clampByte(rgba[off] + d);
      const g = clampByte(rgba[off + 1] + d);
      const b = clampByte(rgba[off + 2] + d);

      const cacheKey = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
      let best = lookupCache[cacheKey];
      if (best === -1) {
        let bestDist = Infinity;
        best = 0;
        for (let ci = 0; ci < paletteLen; ci++) {
          const dr = r - palette[ci * 3];
          const dg = g - palette[ci * 3 + 1];
          const db = b - palette[ci * 3 + 2];
          // Perceptual weighted Euclidean distance
          const dist = dr * dr * 2 + dg * dg * 4 + db * db;
          if (dist < bestDist) {
            bestDist = dist;
            best = ci;
            if (dist === 0) break;
          }
        }
        lookupCache[cacheKey] = best;
      }
      indices[pIdx] = best;
    }
  }

  return indices;
}

/**
 * GIF LZW encoder with 12-bit dictionary table and clear-code reset.
 * Writes sub-blocks directly into `out`.
 */
function lzwEncode(indices: Uint8Array, minCodeSize: number, out: number[]): void {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;

  out.push(minCodeSize);

  const subBlock = new Uint8Array(255);
  let subLen = 0;
  let bitBuf = 0;
  let bitCount = 0;

  const flushSubBlock = () => {
    if (subLen > 0) {
      out.push(subLen);
      for (let i = 0; i < subLen; i++) out.push(subBlock[i]);
      subLen = 0;
    }
  };

  const emitCode = (code: number, codeSize: number) => {
    bitBuf |= code << bitCount;
    bitCount += codeSize;
    while (bitCount >= 8) {
      subBlock[subLen++] = bitBuf & 0xff;
      bitBuf >>= 8;
      bitCount -= 8;
      if (subLen === 255) {
        flushSubBlock();
      }
    }
  };

  // Hash table for (prefix << 8 | k) -> code, open-addressing power-of-2 table (16384 slots)
  const TABLE_SIZE = 16384;
  const TABLE_MASK = TABLE_SIZE - 1;
  const keys = new Int32Array(TABLE_SIZE);
  const vals = new Int16Array(TABLE_SIZE);
  keys.fill(-1);

  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;
  let maxCodeForSize = (1 << codeSize) - 1;

  emitCode(clearCode, codeSize);

  if (indices.length === 0) {
    emitCode(eoiCode, codeSize);
    if (bitCount > 0) subBlock[subLen++] = bitBuf & 0xff;
    flushSubBlock();
    out.push(0);
    return;
  }

  let prefix = indices[0];

  for (let i = 1; i < indices.length; i++) {
    const k = indices[i];
    const key = (prefix << 8) | k;

    let slot = ((key * 2654435761) >>> 18) & TABLE_MASK;
    let found = -1;
    while (keys[slot] !== -1) {
      if (keys[slot] === key) {
        found = vals[slot];
        break;
      }
      slot = (slot + 1) & TABLE_MASK;
    }

    if (found !== -1) {
      prefix = found;
    } else {
      emitCode(prefix, codeSize);

      if (nextCode < 4096) {
        keys[slot] = key;
        vals[slot] = nextCode;
        if (nextCode > maxCodeForSize && codeSize < 12) {
          codeSize++;
          maxCodeForSize = (1 << codeSize) - 1;
        }
        nextCode++;
      } else {
        emitCode(clearCode, codeSize);
        keys.fill(-1);
        codeSize = minCodeSize + 1;
        nextCode = eoiCode + 1;
        maxCodeForSize = (1 << codeSize) - 1;
      }

      prefix = k;
    }
  }

  emitCode(prefix, codeSize);
  emitCode(eoiCode, codeSize);

  if (bitCount > 0) {
    subBlock[subLen++] = bitBuf & 0xff;
  }
  flushSubBlock();
  out.push(0); // block terminator
}

/**
 * Encodes an array of RGBA frames into a valid, compact binary GIF89a Uint8Array.
 */
export function encodeGif89a(frames: GifFrameInput[], options: GifEncodeOptions): Uint8Array {
  const { width, height, repeat = 0, maxColors = 256, dither = true } = options;
  if (width <= 0 || height <= 0 || frames.length === 0) {
    throw new Error("GIF kodlamak için geçerli boyut ve en az bir kare gerekir.");
  }

  const palette = buildMedianCutPalette(frames, maxColors);
  const colorCount = palette.length / 3;
  const colorTableExp = Math.max(0, Math.min(7, Math.round(Math.log2(colorCount)) - 1));
  const minCodeSize = Math.max(2, colorTableExp + 1);

  const out: number[] = [];

  // 1. Header: "GIF89a"
  out.push(0x47, 0x49, 0x46, 0x38, 0x39, 0x61);

  // 2. Logical Screen Descriptor
  out.push(width & 0xff, (width >> 8) & 0xff);
  out.push(height & 0xff, (height >> 8) & 0xff);
  // Packed field: Global Color Table Flag (1) | Color Resolution (7) | Sort (0) | Size of GCT
  const packed = 0x80 | (0x07 << 4) | colorTableExp;
  out.push(packed);
  out.push(0x00); // background color index
  out.push(0x00); // pixel aspect ratio

  // 3. Global Color Table
  for (let i = 0; i < palette.length; i++) {
    out.push(palette[i]);
  }

  // 4. Netscape 2.0 Application Extension (Looping)
  if (repeat >= 0) {
    out.push(
      0x21,
      0xff,
      0x0b,
      // "NETSCAPE2.0"
      0x4e,
      0x45,
      0x54,
      0x53,
      0x43,
      0x41,
      0x50,
      0x45,
      0x32,
      0x2e,
      0x30,
      0x03,
      0x01,
      repeat & 0xff,
      (repeat >> 8) & 0xff,
      0x00,
    );
  }

  const lookupCache = new Int16Array(32768);
  lookupCache.fill(-1);

  // 5. Frames
  for (let i = 0; i < frames.length; i++) {
    const frame = frames[i];
    const delayCs = Math.max(2, Math.round(frame.delayMs / 10));

    // Graphic Control Extension
    out.push(
      0x21,
      0xf9,
      0x04,
      0x04, // disposal method: do not dispose
      delayCs & 0xff,
      (delayCs >> 8) & 0xff,
      0x00, // transparent color index (unused)
      0x00, // terminator
    );

    // Image Descriptor
    out.push(
      0x2c,
      0x00,
      0x00, // left
      0x00,
      0x00, // top
      width & 0xff,
      (width >> 8) & 0xff,
      height & 0xff,
      (height >> 8) & 0xff,
      0x00, // no local color table, not interlaced
    );

    const indices = quantizeFrameToIndices(
      frame.rgba,
      width,
      height,
      palette,
      lookupCache,
      dither,
    );
    lzwEncode(indices, minCodeSize, out);
  }

  // 6. GIF Trailer
  out.push(0x3b);

  return new Uint8Array(out);
}

/**
 * Parses and validates binary GIF89a header, global color table, Netscape loop block,
 * image frame count, and trailer byte (used for verification & Vitest suite).
 */
export function parseGifHeader(bytes: Uint8Array): ParsedGifHeader {
  if (bytes.length < 14) {
    throw new Error("GIF verisi çok kısa.");
  }

  const signature = String.fromCharCode(
    bytes[0],
    bytes[1],
    bytes[2],
    bytes[3],
    bytes[4],
    bytes[5],
  );
  const width = bytes[6] | (bytes[7] << 8);
  const height = bytes[8] | (bytes[9] << 8);
  const packed = bytes[10];
  const hasGlobalColorTable = (packed & 0x80) !== 0;
  const globalColorTableSize = hasGlobalColorTable ? 1 << ((packed & 0x07) + 1) : 0;

  let offset = 13 + globalColorTableSize * 3;
  let hasNetscapeLoop = false;
  let frameCount = 0;
  let hasTrailer = false;

  while (offset < bytes.length) {
    const introducer = bytes[offset++];
    if (introducer === 0x3b) {
      hasTrailer = true;
      break;
    }
    if (introducer === 0x21) {
      const label = bytes[offset++];
      if (label === 0xff && offset + 11 < bytes.length) {
        const blockSize = bytes[offset];
        const appId = String.fromCharCode(...bytes.slice(offset + 1, offset + 1 + blockSize));
        if (appId === "NETSCAPE2.0") {
          hasNetscapeLoop = true;
        }
      }
      // Skip sub-blocks
      while (offset < bytes.length) {
        const subLen = bytes[offset++];
        if (subLen === 0) break;
        offset += subLen;
      }
    } else if (introducer === 0x2c) {
      frameCount++;
      const imgPacked = bytes[offset + 8];
      offset += 9;
      if ((imgPacked & 0x80) !== 0) {
        const lctSize = 1 << ((imgPacked & 0x07) + 1);
        offset += lctSize * 3;
      }
      offset += 1; // LZW min code size
      while (offset < bytes.length) {
        const subLen = bytes[offset++];
        if (subLen === 0) break;
        offset += subLen;
      }
    } else {
      break;
    }
  }

  return {
    signature,
    width,
    height,
    hasGlobalColorTable,
    globalColorTableSize,
    hasNetscapeLoop,
    frameCount,
    hasTrailer,
  };
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}
