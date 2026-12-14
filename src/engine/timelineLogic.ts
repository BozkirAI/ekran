import type { ClickRippleEvent, CutSegment, TimelineConfig, ZoomBlock } from "./types";

export const MIN_ZOOM_DURATION = 0.4;
export const MIN_TRIM_SPAN = 0.5;
export const MIN_ZOOM_SCALE = 1.3;
export const MAX_ZOOM_SCALE = 3.0;

/**
 * Resolves overlaps and clamps all zoom blocks within `[0, durationSec]`,
 * preserving chronological order and minimum block duration.
 */
export function normalizeZoomBlocks(blocks: ZoomBlock[], durationSec: number): ZoomBlock[] {
  const maxDur = Math.max(MIN_ZOOM_DURATION, durationSec);
  const sorted = [...blocks]
    .map((b) => {
      const start = clamp(b.startSec, 0, Math.max(0, maxDur - MIN_ZOOM_DURATION));
      const end = clamp(Math.max(b.endSec, start + MIN_ZOOM_DURATION), start + MIN_ZOOM_DURATION, maxDur);
      return {
        ...b,
        startSec: round3(start),
        endSec: round3(end),
        scale: round2(clamp(b.scale, MIN_ZOOM_SCALE, MAX_ZOOM_SCALE)),
        targetX: round3(clamp(b.targetX, 0, 1)),
        targetY: round3(clamp(b.targetY, 0, 1)),
      };
    })
    .sort((a, b) => a.startSec - b.startSec || a.endSec - b.endSec);

  const result: ZoomBlock[] = [];
  for (const item of sorted) {
    if (result.length === 0) {
      result.push(item);
      continue;
    }
    const prev = result[result.length - 1];
    if (item.startSec < prev.endSec) {
      // Push start right after prev end if room allows, else trim prev end
      const shiftedStart = prev.endSec;
      if (shiftedStart + MIN_ZOOM_DURATION <= maxDur) {
        const span = Math.max(MIN_ZOOM_DURATION, item.endSec - item.startSec);
        result.push({
          ...item,
          startSec: round3(shiftedStart),
          endSec: round3(Math.min(maxDur, shiftedStart + span)),
        });
      }
      // If no space left after prev, skip degenerate duplicate block
    } else {
      result.push(item);
    }
  }
  return result;
}

/**
 * Moves or resizes a single zoom block without overlapping its immediate neighbors.
 */
export function updateZoomBlockBounds(
  blocks: ZoomBlock[],
  blockId: string,
  nextStart: number,
  nextEnd: number,
  durationSec: number,
): ZoomBlock[] {
  const sorted = [...blocks].sort((a, b) => a.startSec - b.startSec);
  const idx = sorted.findIndex((b) => b.id === blockId);
  if (idx === -1) return blocks;

  const lowerBound = idx > 0 ? sorted[idx - 1].endSec : 0;
  const upperBound = idx < sorted.length - 1 ? sorted[idx + 1].startSec : durationSec;

  const clampedStart = clamp(nextStart, lowerBound, Math.max(lowerBound, upperBound - MIN_ZOOM_DURATION));
  const clampedEnd = clamp(nextEnd, clampedStart + MIN_ZOOM_DURATION, upperBound);

  if (clampedEnd - clampedStart < MIN_ZOOM_DURATION - 0.001) {
    return blocks;
  }

  return sorted.map((b) =>
    b.id === blockId
      ? {
          ...b,
          startSec: round3(clampedStart),
          endSec: round3(clampedEnd),
        }
      : b,
  );
}

/**
 * Adds a new zoom block near `atSec` in the nearest non-overlapping gap.
 * Returns null if no slot of at least `MIN_ZOOM_DURATION` fits.
 */
export function createZoomBlockAt(
  existingBlocks: ZoomBlock[],
  atSec: number,
  durationSec: number,
  options?: Partial<Pick<ZoomBlock, "scale" | "targetX" | "targetY" | "tone" | "label">>,
): ZoomBlock | null {
  const sorted = normalizeZoomBlocks(existingBlocks, durationSec);
  const preferredSpan = Math.min(1.8, Math.max(MIN_ZOOM_DURATION, durationSec * 0.22));
  const desiredStart = clamp(atSec, 0, Math.max(0, durationSec - MIN_ZOOM_DURATION));

  // Build free intervals
  const gaps: Array<{ start: number; end: number }> = [];
  let cursor = 0;
  for (const b of sorted) {
    if (b.startSec - cursor >= MIN_ZOOM_DURATION) {
      gaps.push({ start: cursor, end: b.startSec });
    }
    cursor = Math.max(cursor, b.endSec);
  }
  if (durationSec - cursor >= MIN_ZOOM_DURATION) {
    gaps.push({ start: cursor, end: durationSec });
  }

  if (gaps.length === 0) return null;

  // Pick gap containing desiredStart, or closest gap
  let chosen = gaps.find((g) => desiredStart >= g.start && desiredStart <= g.end);
  if (!chosen) {
    chosen = gaps.reduce((best, g) => {
      const distBest = Math.min(Math.abs(desiredStart - best.start), Math.abs(desiredStart - best.end));
      const distG = Math.min(Math.abs(desiredStart - g.start), Math.abs(desiredStart - g.end));
      return distG < distBest ? g : best;
    });
  }

  let start = clamp(desiredStart, chosen.start, Math.max(chosen.start, chosen.end - MIN_ZOOM_DURATION));
  let end = Math.min(chosen.end, start + preferredSpan);
  if (end - start < MIN_ZOOM_DURATION) {
    start = Math.max(chosen.start, chosen.end - MIN_ZOOM_DURATION);
    end = chosen.end;
  }

  return {
    id: `zoom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    startSec: round3(start),
    endSec: round3(end),
    scale: round2(clamp(options?.scale ?? 1.85, MIN_ZOOM_SCALE, MAX_ZOOM_SCALE)),
    targetX: round3(clamp(options?.targetX ?? 0.5, 0, 1)),
    targetY: round3(clamp(options?.targetY ?? 0.5, 0, 1)),
    tone: options?.tone ?? (sorted.length % 2 === 0 ? "blue" : "copper"),
    label: options?.label ?? `Zoom ${sorted.length + 1}`,
  };
}

/**
 * Computes active playable source intervals after applying `[trimStartSec, trimEndSec]`
 * and excluding middle `cuts`.
 */
export function getPlayableSourceSegments(
  timeline: Pick<TimelineConfig, "durationSec" | "trimStartSec" | "trimEndSec" | "cuts">,
): Array<{ startSec: number; endSec: number }> {
  const start = clamp(timeline.trimStartSec, 0, timeline.durationSec);
  const end = clamp(timeline.trimEndSec, start, timeline.durationSec);
  if (end <= start) return [];

  const sortedCuts = mergeCuts(timeline.cuts, start, end);
  const segments: Array<{ startSec: number; endSec: number }> = [];
  let cursor = start;

  for (const cut of sortedCuts) {
    if (cut.startSec > cursor + 0.001) {
      segments.push({ startSec: round3(cursor), endSec: round3(cut.startSec) });
    }
    cursor = Math.max(cursor, cut.endSec);
  }

  if (end > cursor + 0.001) {
    segments.push({ startSec: round3(cursor), endSec: round3(end) });
  }

  return segments;
}

export function mergeCuts(cuts: CutSegment[], minSec: number, maxSec: number): CutSegment[] {
  const valid = cuts
    .map((c) => ({
      ...c,
      startSec: clamp(c.startSec, minSec, maxSec),
      endSec: clamp(c.endSec, minSec, maxSec),
    }))
    .filter((c) => c.endSec - c.startSec > 0.02)
    .sort((a, b) => a.startSec - b.startSec);

  const merged: CutSegment[] = [];
  for (const cut of valid) {
    if (merged.length === 0) {
      merged.push(cut);
    } else {
      const prev = merged[merged.length - 1];
      if (cut.startSec <= prev.endSec) {
        prev.endSec = Math.max(prev.endSec, cut.endSec);
      } else {
        merged.push(cut);
      }
    }
  }
  return merged;
}

/**
 * Total output duration in seconds considering trim, middle cuts, and playback speed.
 */
export function getEffectiveOutputDuration(timeline: TimelineConfig): number {
  const segments = getPlayableSourceSegments(timeline);
  const rawSpan = segments.reduce((sum, seg) => sum + (seg.endSec - seg.startSec), 0);
  const speed = Math.max(0.25, timeline.speed || 1);
  return round3(rawSpan / speed);
}

/**
 * Maps an output/export elapsed timestamp `outputSec` (0 .. effectiveDuration)
 * to the corresponding source media timestamp `sourceSec`, skipping excluded cuts.
 */
export function mapOutputTimeToSourceTime(timeline: TimelineConfig, outputSec: number): number {
  const segments = getPlayableSourceSegments(timeline);
  if (segments.length === 0) return timeline.trimStartSec;

  const speed = Math.max(0.25, timeline.speed || 1);
  let remainingSource = Math.max(0, outputSec * speed);

  for (const seg of segments) {
    const segLen = seg.endSec - seg.startSec;
    if (remainingSource <= segLen) {
      return round3(seg.startSec + remainingSource);
    }
    remainingSource -= segLen;
  }

  return segments[segments.length - 1].endSec;
}

/**
 * Given a source playback timestamp `sourceSec`, if it falls inside an excluded cut,
 * jumps forward to the end of that cut.
 */
export function skipCutIfNeeded(timeline: TimelineConfig, sourceSec: number): number {
  const merged = mergeCuts(timeline.cuts, timeline.trimStartSec, timeline.trimEndSec);
  for (const cut of merged) {
    if (sourceSec >= cut.startSec && sourceSec < cut.endSec) {
      return cut.endSec;
    }
  }
  return sourceSec;
}

/**
 * Generates smart ZoomBlock suggestions from captured click events by clustering
 * nearby clicks and creating non-overlapping focal blocks.
 */
export function suggestZoomBlocksFromClicks(
  clicks: ClickRippleEvent[],
  durationSec: number,
): ZoomBlock[] {
  if (clicks.length === 0) return [];
  const sorted = [...clicks].sort((a, b) => a.timeSec - b.timeSec);
  const suggested: ZoomBlock[] = [];

  for (const click of sorted) {
    const start = Math.max(0, click.timeSec - 0.35);
    const end = Math.min(durationSec, click.timeSec + 1.35);
    const last = suggested[suggested.length - 1];
    if (last && start < last.endSec + 0.25) {
      // Extend existing cluster slightly
      last.endSec = round3(Math.min(durationSec, Math.max(last.endSec, end)));
      last.targetX = round3((last.targetX + click.x) / 2);
      last.targetY = round3((last.targetY + click.y) / 2);
      continue;
    }
    if (end - start >= MIN_ZOOM_DURATION) {
      suggested.push({
        id: `auto-zoom-${suggested.length + 1}-${Math.round(click.timeSec * 100)}`,
        startSec: round3(start),
        endSec: round3(end),
        scale: 1.85,
        targetX: round3(click.x),
        targetY: round3(click.y),
        tone: suggested.length % 2 === 0 ? "blue" : "copper",
        label: `Otomatik Odak ${suggested.length + 1}`,
      });
    }
  }

  return normalizeZoomBlocks(suggested, durationSec);
}

export function formatTimecode(sec: number): string {
  const safe = Math.max(0, Number.isFinite(sec) ? sec : 0);
  const mins = Math.floor(safe / 60);
  const rem = safe - mins * 60;
  const wholeSecs = Math.floor(rem);
  const centis = Math.floor((rem - wholeSecs) * 100);
  return `${String(mins).padStart(2, "0")}:${String(wholeSecs).padStart(2, "0")}.${String(centis).padStart(2, "0")}`;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function round3(v: number): number {
  return Math.round(v * 1000) / 1000;
}
