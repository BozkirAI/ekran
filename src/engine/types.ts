export type ThemePreset = "bw-light" | "bw-dark" | "paper" | "midnight";

export type AspectRatioId = "16:9" | "9:16" | "1:1" | "readme-gif";

export interface AspectRatioSpec {
  id: AspectRatioId;
  label: string;
  shortLabel: string;
  width: number;
  height: number;
  export4kWidth: number;
  export4kHeight: number;
  description: string;
}

export type FrameStyleId = "macos" | "browser" | "glass" | "none";

export type SpringPresetId = "cinematic" | "snappy" | "silk" | "instant";

export interface SpringParams {
  id: SpringPresetId;
  label: string;
  stiffness: number;
  damping: number;
  /** Transition lead-in/out duration in seconds */
  rampSeconds: number;
}

export type WallpaperKind = "gradient" | "solid" | "custom";

export interface WallpaperPreset {
  id: string;
  name: string;
  kind: "gradient" | "solid";
  /** CSS preview string */
  css: string;
  /** Canvas rendering stops or solid color */
  angle?: number;
  stops: Array<{ offset: number; color: string }>;
  meshGlow?: Array<{ x: number; y: number; r: number; color: string }>;
}

export interface ZoomBlock {
  id: string;
  startSec: number;
  endSec: number;
  /** 1.3 to 3.0 */
  scale: number;
  /** Normalized focus point in source screen [0..1] */
  targetX: number;
  targetY: number;
  /** Visual accent color on timeline */
  tone: "blue" | "copper";
  label?: string;
}

export interface CutSegment {
  id: string;
  startSec: number;
  endSec: number;
}

export interface ClickRippleEvent {
  id: string;
  timeSec: number;
  /** Normalized source coordinates [0..1] */
  x: number;
  y: number;
  color: string;
}

export interface KeystrokeCue {
  id: string;
  startSec: number;
  endSec: number;
  keys: string;
  caption: string;
}

export type WebcamCorner = "bottom-right" | "bottom-left" | "top-right" | "top-left" | "custom";

export interface WebcamConfig {
  enabled: boolean;
  shape: "circle" | "rounded";
  corner: WebcamCorner;
  /** Normalized canvas position when corner === 'custom' */
  x: number;
  y: number;
  /** Diameter / width as fraction of output min dimension (0.12 .. 0.32) */
  sizeRatio: number;
  borderWidth: number;
  speakingRing: boolean;
  mirror: boolean;
}

export interface AudioConfig {
  micEnabled: boolean;
  systemAudioEnabled: boolean;
  volume: number;
  waveformPeaks: number[];
}

export interface FrameConfig {
  style: FrameStyleId;
  browserUrl: string;
  windowTitle: string;
  /** 0 .. 180 logical px on 1920 reference */
  padding: number;
  /** 0 .. 44 logical px */
  borderRadius: number;
  /** 0 .. 1 */
  shadowIntensity: number;
  /** -18 .. 18 degrees */
  tiltX: number;
  /** -18 .. 18 degrees */
  tiltY: number;
}

export interface BackgroundConfig {
  wallpaperId: string;
  customImageDataUrl: string | null;
  subtleGrain: boolean;
}

export interface CameraConfig {
  springPreset: SpringPresetId;
  clickRippleEnabled: boolean;
  cursorHighlightEnabled: boolean;
  keystrokeHudEnabled: boolean;
}

export type PlaybackSpeed = 1 | 1.25 | 1.5 | 2;

export interface TimelineConfig {
  durationSec: number;
  trimStartSec: number;
  trimEndSec: number;
  cuts: CutSegment[];
  speed: PlaybackSpeed;
  zoomBlocks: ZoomBlock[];
  clickEvents: ClickRippleEvent[];
  keystrokes: KeystrokeCue[];
}

export type SourceKind = "demo" | "recording" | "imported";

export interface ProjectState {
  version: 1;
  id: string;
  name: string;
  updatedAt: string;
  aspectRatio: AspectRatioId;
  background: BackgroundConfig;
  frame: FrameConfig;
  camera: CameraConfig;
  webcam: WebcamConfig;
  audio: AudioConfig;
  timeline: TimelineConfig;
}

export interface StudioTemplate {
  id: string;
  name: string;
  createdAt: string;
  aspectRatio: AspectRatioId;
  background: BackgroundConfig;
  frame: FrameConfig;
  camera: CameraConfig;
  webcam: WebcamConfig;
}

export type ExportFormat = "webm" | "mp4" | "gif-readme" | "png-4k";

export interface ExportProgress {
  active: boolean;
  format: ExportFormat;
  progress: number;
  currentFrame: number;
  totalFrames: number;
  fps: number;
  stageLabel: string;
}
