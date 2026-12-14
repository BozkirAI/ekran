import { createDemoProject } from "./demoScene";
import { ASPECT_RATIOS } from "./layoutMath";
import { normalizeZoomBlocks } from "./timelineLogic";
import type { AspectRatioId, ProjectState, StudioTemplate } from "./types";

const LS_PROJECT_KEY = "bozkiredu-ekran-active-project-v1";
const LS_TEMPLATES_KEY = "bozkiredu-ekran-templates-v1";
const IDB_NAME = "bozkiredu-ekran-studio-db";
const IDB_STORE = "templates";

/**
 * Serializes a ProjectState into a pretty-printed portable JSON backup string.
 */
export function serializeProject(project: ProjectState): string {
  const payload: ProjectState = {
    ...project,
    version: 1,
    updatedAt: project.updatedAt || new Date().toISOString(),
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * Validates and parses a JSON backup string back into a safe ProjectState.
 * Throws a clear Turkish error message if the JSON is malformed or incompatible.
 */
export function deserializeProject(jsonText: string): ProjectState {
  let raw: unknown;
  try {
    raw = JSON.parse(jsonText);
  } catch {
    throw new Error("Geçersiz JSON dosyası. Proje yedeği okunamadı.");
  }

  if (!raw || typeof raw !== "object") {
    throw new Error("Proje yedeği beklenen nesne yapısında değil.");
  }

  const obj = raw as Partial<ProjectState>;
  const fallback = createDemoProject();

  if (obj.version !== undefined && obj.version !== 1) {
    throw new Error(`Desteklenmeyen proje sürümü: ${String(obj.version)}`);
  }

  const validAspect: AspectRatioId =
    obj.aspectRatio && obj.aspectRatio in ASPECT_RATIOS ? obj.aspectRatio : fallback.aspectRatio;

  const durationSec = Math.max(
    0.5,
    typeof obj.timeline?.durationSec === "number" && Number.isFinite(obj.timeline.durationSec)
      ? obj.timeline.durationSec
      : fallback.timeline.durationSec,
  );

  const trimStartSec = Math.max(
    0,
    Math.min(
      durationSec - 0.2,
      typeof obj.timeline?.trimStartSec === "number" ? obj.timeline.trimStartSec : 0,
    ),
  );
  const trimEndSec = Math.max(
    trimStartSec + 0.2,
    Math.min(
      durationSec,
      typeof obj.timeline?.trimEndSec === "number" ? obj.timeline.trimEndSec : durationSec,
    ),
  );

  const rawSpeed = obj.timeline?.speed;
  const speed = rawSpeed === 1 || rawSpeed === 1.25 || rawSpeed === 1.5 || rawSpeed === 2 ? rawSpeed : 1;

  const zoomBlocks = Array.isArray(obj.timeline?.zoomBlocks)
    ? normalizeZoomBlocks(obj.timeline.zoomBlocks, durationSec)
    : [];

  return {
    version: 1,
    id: typeof obj.id === "string" && obj.id.trim() ? obj.id : fallback.id,
    name: typeof obj.name === "string" && obj.name.trim() ? obj.name.trim().slice(0, 120) : fallback.name,
    updatedAt: typeof obj.updatedAt === "string" ? obj.updatedAt : new Date().toISOString(),
    aspectRatio: validAspect,
    background: {
      wallpaperId:
        typeof obj.background?.wallpaperId === "string"
          ? obj.background.wallpaperId
          : fallback.background.wallpaperId,
      customImageDataUrl:
        typeof obj.background?.customImageDataUrl === "string"
          ? obj.background.customImageDataUrl
          : null,
      subtleGrain:
        typeof obj.background?.subtleGrain === "boolean"
          ? obj.background.subtleGrain
          : fallback.background.subtleGrain,
    },
    frame: {
      style:
        obj.frame?.style === "macos" ||
        obj.frame?.style === "browser" ||
        obj.frame?.style === "glass" ||
        obj.frame?.style === "none"
          ? obj.frame.style
          : fallback.frame.style,
      browserUrl:
        typeof obj.frame?.browserUrl === "string"
          ? obj.frame.browserUrl.slice(0, 140)
          : fallback.frame.browserUrl,
      windowTitle:
        typeof obj.frame?.windowTitle === "string"
          ? obj.frame.windowTitle.slice(0, 120)
          : fallback.frame.windowTitle,
      padding: clampNum(obj.frame?.padding, 0, 180, fallback.frame.padding),
      borderRadius: clampNum(obj.frame?.borderRadius, 0, 44, fallback.frame.borderRadius),
      shadowIntensity: clampNum(obj.frame?.shadowIntensity, 0, 1, fallback.frame.shadowIntensity),
      tiltX: clampNum(obj.frame?.tiltX, -18, 18, fallback.frame.tiltX),
      tiltY: clampNum(obj.frame?.tiltY, -18, 18, fallback.frame.tiltY),
    },
    camera: {
      springPreset:
        obj.camera?.springPreset === "cinematic" ||
        obj.camera?.springPreset === "snappy" ||
        obj.camera?.springPreset === "silk" ||
        obj.camera?.springPreset === "instant"
          ? obj.camera.springPreset
          : fallback.camera.springPreset,
      clickRippleEnabled:
        typeof obj.camera?.clickRippleEnabled === "boolean"
          ? obj.camera.clickRippleEnabled
          : fallback.camera.clickRippleEnabled,
      cursorHighlightEnabled:
        typeof obj.camera?.cursorHighlightEnabled === "boolean"
          ? obj.camera.cursorHighlightEnabled
          : fallback.camera.cursorHighlightEnabled,
      keystrokeHudEnabled:
        typeof obj.camera?.keystrokeHudEnabled === "boolean"
          ? obj.camera.keystrokeHudEnabled
          : fallback.camera.keystrokeHudEnabled,
    },
    webcam: {
      enabled: typeof obj.webcam?.enabled === "boolean" ? obj.webcam.enabled : fallback.webcam.enabled,
      shape: obj.webcam?.shape === "rounded" ? "rounded" : "circle",
      corner:
        obj.webcam?.corner === "bottom-left" ||
        obj.webcam?.corner === "bottom-right" ||
        obj.webcam?.corner === "top-left" ||
        obj.webcam?.corner === "top-right" ||
        obj.webcam?.corner === "custom"
          ? obj.webcam.corner
          : fallback.webcam.corner,
      x: clampNum(obj.webcam?.x, 0.05, 0.95, fallback.webcam.x),
      y: clampNum(obj.webcam?.y, 0.05, 0.95, fallback.webcam.y),
      sizeRatio: clampNum(obj.webcam?.sizeRatio, 0.1, 0.34, fallback.webcam.sizeRatio),
      borderWidth: clampNum(obj.webcam?.borderWidth, 0, 10, fallback.webcam.borderWidth),
      speakingRing:
        typeof obj.webcam?.speakingRing === "boolean"
          ? obj.webcam.speakingRing
          : fallback.webcam.speakingRing,
      mirror: typeof obj.webcam?.mirror === "boolean" ? obj.webcam.mirror : fallback.webcam.mirror,
    },
    audio: {
      micEnabled:
        typeof obj.audio?.micEnabled === "boolean" ? obj.audio.micEnabled : fallback.audio.micEnabled,
      systemAudioEnabled:
        typeof obj.audio?.systemAudioEnabled === "boolean"
          ? obj.audio.systemAudioEnabled
          : fallback.audio.systemAudioEnabled,
      volume: clampNum(obj.audio?.volume, 0, 1, fallback.audio.volume),
      waveformPeaks: Array.isArray(obj.audio?.waveformPeaks)
        ? obj.audio.waveformPeaks.filter((n): n is number => typeof n === "number").slice(0, 256)
        : fallback.audio.waveformPeaks,
    },
    timeline: {
      durationSec,
      trimStartSec,
      trimEndSec,
      cuts: Array.isArray(obj.timeline?.cuts) ? obj.timeline.cuts : [],
      speed,
      zoomBlocks,
      clickEvents: Array.isArray(obj.timeline?.clickEvents) ? obj.timeline.clickEvents : [],
      keystrokes: Array.isArray(obj.timeline?.keystrokes) ? obj.timeline.keystrokes : [],
    },
  };
}

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  if (typeof v !== "number" || !Number.isFinite(v)) return fallback;
  return Math.max(min, Math.min(max, v));
}

export function saveActiveProjectLocal(project: ProjectState): void {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(LS_PROJECT_KEY, serializeProject(project));
  } catch {
    // Storage quota exceeded (e.g., very large custom bg image) — ignore gracefully
  }
}

export function loadActiveProjectLocal(): ProjectState | null {
  try {
    if (typeof localStorage === "undefined") return null;
    const raw = localStorage.getItem(LS_PROJECT_KEY);
    if (!raw) return null;
    return deserializeProject(raw);
  } catch {
    return null;
  }
}

function openTemplatesDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadTemplates(): Promise<StudioTemplate[]> {
  // Prefer IndexedDB, fallback to localStorage
  const db = await openTemplatesDb();
  if (db) {
    try {
      const items = await new Promise<StudioTemplate[]>((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readonly");
        const req = tx.objectStore(IDB_STORE).getAll();
        req.onsuccess = () => resolve((req.result as StudioTemplate[]) || []);
        req.onerror = () => reject(req.error);
      });
      db.close();
      if (items.length > 0) {
        return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      }
    } catch {
      db.close();
    }
  }

  try {
    if (typeof localStorage === "undefined") return [];
    const raw = localStorage.getItem(LS_TEMPLATES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StudioTemplate[]) : [];
  } catch {
    return [];
  }
}

export async function saveTemplate(template: StudioTemplate): Promise<StudioTemplate[]> {
  const db = await openTemplatesDb();
  if (db) {
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).put(template);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch {
      db.close();
    }
  }

  // Mirror to localStorage for instant resilience
  const existing = await loadTemplates();
  const deduped = [template, ...existing.filter((t) => t.id !== template.id)];
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(LS_TEMPLATES_KEY, JSON.stringify(deduped));
    }
  } catch {
    // Ignore quota limit
  }
  return deduped;
}

export async function deleteTemplate(templateId: string): Promise<StudioTemplate[]> {
  const db = await openTemplatesDb();
  if (db) {
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).delete(templateId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch {
      db.close();
    }
  }

  const remaining = (await loadTemplates()).filter((t) => t.id !== templateId);
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(LS_TEMPLATES_KEY, JSON.stringify(remaining));
    }
  } catch {
    // Ignore
  }
  return remaining;
}
