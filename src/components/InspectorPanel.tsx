import {
  Camera,
  Crosshair,
  Download,
  Frame,
  ImagePlus,
  Keyboard,
  Palette,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
} from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";
import { SPRING_PRESETS } from "../engine/springCamera";
import { MAX_ZOOM_SCALE, MIN_ZOOM_SCALE, formatTimecode } from "../engine/timelineLogic";
import type {
  FrameStyleId,
  ProjectState,
  SpringPresetId,
  StudioTemplate,
  WebcamCorner,
} from "../engine/types";
import { WALLPAPER_PRESETS } from "../engine/wallpapers";
import { useI18n } from "../i18n/I18nContext";
import { SpringSegmentedControl } from "./SpringSegmentedControl";

export type InspectorTabId = "background" | "frame" | "camera" | "webcam" | "layers";

interface InspectorPanelProps {
  project: ProjectState;
  activeTab: InspectorTabId;
  onTabChange: (tab: InspectorTabId) => void;
  selectedZoomBlockId: string | null;
  focusPickMode: boolean;
  onToggleFocusPickMode: () => void;
  templates: StudioTemplate[];
  hasLiveWebcam: boolean;
  onUpdateProject: (updater: (prev: ProjectState) => ProjectState, recordHistory?: boolean) => void;
  onAddZoomAtPlayhead: () => void;
  onAutoSuggestZooms: () => void;
  onDeleteZoomBlock: (id: string) => void;
  onAddKeystrokeAtPlayhead: (keys: string, caption: string) => void;
  onDeleteKeystroke: (id: string) => void;
  onAddClickRippleAtPlayhead: () => void;
  onDeleteClickRipple: (id: string) => void;
  onToggleLiveWebcamPreview: () => void;
  onSaveTemplate: (name: string) => void;
  onApplyTemplate: (template: StudioTemplate) => void;
  onDeleteTemplate: (id: string) => void;
  onExportProjectJson: () => void;
  onImportProjectJson: (file: File) => void;
}

export function InspectorPanel({
  project,
  activeTab,
  onTabChange,
  selectedZoomBlockId,
  focusPickMode,
  onToggleFocusPickMode,
  templates,
  hasLiveWebcam,
  onUpdateProject,
  onAddZoomAtPlayhead,
  onAutoSuggestZooms,
  onDeleteZoomBlock,
  onAddKeystrokeAtPlayhead,
  onDeleteKeystroke,
  onAddClickRippleAtPlayhead,
  onDeleteClickRipple,
  onToggleLiveWebcamPreview,
  onSaveTemplate,
  onApplyTemplate,
  onDeleteTemplate,
  onExportProjectJson,
  onImportProjectJson,
}: InspectorPanelProps) {
  const { locale, t } = useI18n();
  const bgFileRef = useRef<HTMLInputElement>(null);
  const jsonFileRef = useRef<HTMLInputElement>(null);

  const [newKeyCombo, setNewKeyCombo] = useState("Ctrl + K");
  const [newKeyCaption, setNewKeyCaption] = useState("");
  const [templateName, setTemplateName] = useState("");

  const selectedZoom = selectedZoomBlockId
    ? project.timeline.zoomBlocks.find((b) => b.id === selectedZoomBlockId) ?? null
    : project.timeline.zoomBlocks[0] ?? null;

  const gradients = WALLPAPER_PRESETS.filter((w) => w.kind === "gradient");
  const solids = WALLPAPER_PRESETS.filter((w) => w.kind === "solid");

  const inspectorTabs = [
    {
      value: "background" as const,
      label: t.inspector.tabs.background.label,
      title: t.inspector.tabs.background.title,
      icon: <Palette className="h-3.5 w-3.5" />,
    },
    {
      value: "frame" as const,
      label: t.inspector.tabs.frame.label,
      title: t.inspector.tabs.frame.title,
      icon: <Frame className="h-3.5 w-3.5" />,
    },
    {
      value: "camera" as const,
      label: t.inspector.tabs.camera.label,
      title: t.inspector.tabs.camera.title,
      icon: <Wand2 className="h-3.5 w-3.5" />,
    },
    {
      value: "webcam" as const,
      label: t.inspector.tabs.webcam.label,
      title: t.inspector.tabs.webcam.title,
      icon: <Camera className="h-3.5 w-3.5" />,
    },
    {
      value: "layers" as const,
      label: t.inspector.tabs.layers.label,
      title: t.inspector.tabs.layers.title,
      icon: <Keyboard className="h-3.5 w-3.5" />,
    },
  ];

  const fmtPct = (v: number) => (locale === "tr" ? `%${v}` : `${v}%`);

  const handleBgImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onUpdateProject(
          (prev) => ({
            ...prev,
            background: { ...prev.background, customImageDataUrl: reader.result as string },
          }),
          true,
        );
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  return (
    <aside
      aria-label={t.inspector.asideAria}
      className="flex h-full flex-col border-t border-[var(--border-hairline)] bg-[var(--surface-page)] lg:w-[376px] lg:shrink-0 lg:border-t-0 lg:border-l"
    >
      {/* Tab Header with true CSS linear() spring sliding active pill */}
      <div className="border-b border-[var(--border-hairline)] p-2">
        <SpringSegmentedControl
          options={inspectorTabs}
          value={activeTab}
          onChange={onTabChange}
          ariaLabel={t.inspector.tabsAria}
          size="xs"
          fullWidth
        />
      </div>

      {/* Tab Body */}
      <div className="studio-scroll flex-1 space-y-5 overflow-y-auto p-4">
        {/* TAB 1: BACKGROUND & WALLPAPER */}
        {activeTab === "background" && (
          <>
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[var(--ink-primary)]">
                  {t.inspector.background.curatedTitle}
                </h3>
                <span className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                  Canvas2D
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {gradients.map((wp) => {
                  const active =
                    !project.background.customImageDataUrl && project.background.wallpaperId === wp.id;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      title={wp.name}
                      aria-label={`${t.inspector.background.wallpaperAriaPrefix} ${wp.name}`}
                      aria-pressed={active}
                      onClick={() =>
                        onUpdateProject(
                          (prev) => ({
                            ...prev,
                            background: {
                              ...prev.background,
                              wallpaperId: wp.id,
                              customImageDataUrl: null,
                            },
                          }),
                          true,
                        )
                      }
                      className={`pressable h-11 rounded-[var(--radius-control)] border ${
                        active
                          ? "border-[var(--border-strong)] ring-2 ring-[var(--border-strong)] ring-offset-2 ring-offset-[var(--surface-page)]"
                          : "border-[var(--border-hairline)]"
                      }`}
                      style={{ background: wp.css }}
                    />
                  );
                })}
              </div>
            </section>

            <section className="space-y-2.5">
              <h3 className="text-xs font-bold text-[var(--ink-primary)]">
                {t.inspector.background.solidTitle}
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {solids.map((wp) => {
                  const active =
                    !project.background.customImageDataUrl && project.background.wallpaperId === wp.id;
                  const solidLabel =
                    t.inspector.background.solidNames[
                      wp.id as keyof typeof t.inspector.background.solidNames
                    ] ?? wp.name;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        onUpdateProject(
                          (prev) => ({
                            ...prev,
                            background: {
                              ...prev.background,
                              wallpaperId: wp.id,
                              customImageDataUrl: null,
                            },
                          }),
                          true,
                        )
                      }
                      className={`pressable flex flex-col items-center justify-center gap-1.5 rounded-[var(--radius-control)] border px-2 py-2.5 text-[11px] font-semibold ${
                        active
                          ? "border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--ink-primary)]"
                          : "border-[var(--border-hairline)] text-[var(--ink-secondary)]"
                      }`}
                    >
                      <span
                        className="h-5 w-5 shrink-0 rounded-full border border-black/25 dark:border-white/25"
                        style={{ backgroundColor: wp.css }}
                        aria-hidden="true"
                      />
                      <span className="whitespace-nowrap">{solidLabel}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="space-y-2.5">
              <h3 className="text-xs font-bold text-[var(--ink-primary)]">
                {t.inspector.background.customTitle}
              </h3>
              <input
                ref={bgFileRef}
                type="file"
                accept="image/*"
                onChange={handleBgImageUpload}
                className="hidden"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => bgFileRef.current?.click()}
                  className="pressable inline-flex flex-1 items-center justify-center gap-2 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                >
                  <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.inspector.background.uploadBtn}
                </button>
                {project.background.customImageDataUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateProject(
                        (prev) => ({
                          ...prev,
                          background: { ...prev.background, customImageDataUrl: null },
                        }),
                        true,
                      )
                    }
                    className="pressable rounded-[var(--radius-control)] border border-[var(--border-hairline)] px-3 py-2 text-xs font-semibold text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                  >
                    {t.common.remove}
                  </button>
                )}
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-[var(--radius-control)] border border-[var(--border-hairline)] px-3 py-2.5 text-xs font-medium text-[var(--ink-primary)]">
                <span>{t.inspector.background.grainToggle}</span>
                <input
                  type="checkbox"
                  checked={project.background.subtleGrain}
                  onChange={(e) =>
                    onUpdateProject(
                      (prev) => ({
                        ...prev,
                        background: { ...prev.background, subtleGrain: e.target.checked },
                      }),
                      true,
                    )
                  }
                  className="h-4 w-4 accent-[var(--inv-bg)]"
                />
              </label>
            </section>
          </>
        )}

        {/* TAB 2: FRAME, SHADOW & 3D TILT */}
        {activeTab === "frame" && (
          <>
            <section className="space-y-2.5">
              <h3 className="text-xs font-bold text-[var(--ink-primary)]">
                {t.inspector.frame.styleTitle}
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {(["macos", "browser", "glass", "none"] as FrameStyleId[]).map((id) => {
                  const active = project.frame.style === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        onUpdateProject(
                          (prev) => ({ ...prev, frame: { ...prev.frame, style: id } }),
                          true,
                        )
                      }
                      className={`pressable rounded-[var(--radius-control)] border px-3 py-2 text-left text-xs font-semibold ${
                        active
                          ? "border-[var(--border-strong)] bg-[var(--inv-bg)] text-[var(--inv-ink)]"
                          : "border-[var(--border-hairline)] bg-[var(--surface-page)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      {t.inspector.frame.styles[id]}
                    </button>
                  );
                })}
              </div>

              {project.frame.style === "browser" && (
                <div className="space-y-1 pt-1">
                  <label
                    htmlFor="browser-url-input"
                    className="block text-xs font-semibold text-[var(--ink-secondary)]"
                  >
                    {t.inspector.frame.browserUrlLabel}
                  </label>
                  <input
                    id="browser-url-input"
                    type="text"
                    value={project.frame.browserUrl}
                    onChange={(e) =>
                      onUpdateProject(
                        (prev) => ({
                          ...prev,
                          frame: { ...prev.frame, browserUrl: e.target.value },
                        }),
                        false,
                      )
                    }
                    placeholder="dershane.bozkiredu.org"
                    className="font-mono-tech w-full rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-[var(--border-strong)] focus:outline-none"
                  />
                </div>
              )}

              {project.frame.style === "macos" && (
                <div className="space-y-1 pt-1">
                  <label
                    htmlFor="window-title-input"
                    className="block text-xs font-semibold text-[var(--ink-secondary)]"
                  >
                    {t.inspector.frame.windowTitleLabel}
                  </label>
                  <input
                    id="window-title-input"
                    type="text"
                    value={project.frame.windowTitle}
                    onChange={(e) =>
                      onUpdateProject(
                        (prev) => ({
                          ...prev,
                          frame: { ...prev.frame, windowTitle: e.target.value },
                        }),
                        false,
                      )
                    }
                    className="w-full rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-[var(--border-strong)] focus:outline-none"
                  />
                </div>
              )}
            </section>

            <section className="space-y-3.5">
              <SliderField
                id="slider-padding"
                label={t.inspector.frame.padding}
                value={project.frame.padding}
                min={0}
                max={160}
                step={2}
                display={`${project.frame.padding} px`}
                onChange={(v) =>
                  onUpdateProject(
                    (prev) => ({ ...prev, frame: { ...prev.frame, padding: v } }),
                    false,
                  )
                }
              />
              <SliderField
                id="slider-radius"
                label={t.inspector.frame.borderRadius}
                value={project.frame.borderRadius}
                min={0}
                max={40}
                step={1}
                display={`${project.frame.borderRadius} px`}
                onChange={(v) =>
                  onUpdateProject(
                    (prev) => ({ ...prev, frame: { ...prev.frame, borderRadius: v } }),
                    false,
                  )
                }
              />
              <SliderField
                id="slider-shadow"
                label={t.inspector.frame.shadowDepth}
                value={Math.round(project.frame.shadowIntensity * 100)}
                min={0}
                max={100}
                step={2}
                display={fmtPct(Math.round(project.frame.shadowIntensity * 100))}
                onChange={(v) =>
                  onUpdateProject(
                    (prev) => ({ ...prev, frame: { ...prev.frame, shadowIntensity: v / 100 } }),
                    false,
                  )
                }
              />
              <div className="border-t border-[var(--border-hairline)] pt-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--ink-primary)]">
                    {t.inspector.frame.tiltSectionTitle}
                  </span>
                  {(project.frame.tiltX !== 0 || project.frame.tiltY !== 0) && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateProject(
                          (prev) => ({
                            ...prev,
                            frame: { ...prev.frame, tiltX: 0, tiltY: 0 },
                          }),
                          true,
                        )
                      }
                      className="text-[11px] font-semibold text-[var(--accent-zoom)] hover:underline"
                    >
                      {t.common.reset}
                    </button>
                  )}
                </div>
                <div className="space-y-3">
                  <SliderField
                    id="slider-tilt-x"
                    label={t.inspector.frame.tiltX}
                    value={project.frame.tiltX}
                    min={-16}
                    max={16}
                    step={1}
                    display={`${project.frame.tiltX}°`}
                    onChange={(v) =>
                      onUpdateProject(
                        (prev) => ({ ...prev, frame: { ...prev.frame, tiltX: v } }),
                        false,
                      )
                    }
                  />
                  <SliderField
                    id="slider-tilt-y"
                    label={t.inspector.frame.tiltY}
                    value={project.frame.tiltY}
                    min={-16}
                    max={16}
                    step={1}
                    display={`${project.frame.tiltY}°`}
                    onChange={(v) =>
                      onUpdateProject(
                        (prev) => ({ ...prev, frame: { ...prev.frame, tiltY: v } }),
                        false,
                      )
                    }
                  />
                </div>
              </div>
            </section>
          </>
        )}

        {/* TAB 3: CAMERA ZOOM & CURSOR PHYSICS */}
        {activeTab === "camera" && (
          <>
            <section className="space-y-2.5">
              <h3 className="text-xs font-bold text-[var(--ink-primary)]">
                {t.inspector.camera.springTitle}
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(SPRING_PRESETS) as SpringPresetId[]).map((id) => {
                  const active = project.camera.springPreset === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        onUpdateProject(
                          (prev) => ({
                            ...prev,
                            camera: { ...prev.camera, springPreset: id },
                          }),
                          true,
                        )
                      }
                      className={`pressable rounded-[var(--radius-control)] border px-2.5 py-2 text-left text-xs font-semibold ${
                        active
                          ? "border-[var(--border-strong)] bg-[var(--inv-bg)] text-[var(--inv-ink)]"
                          : "border-[var(--border-hairline)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      {t.inspector.camera.springs[id]}
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="space-y-3 rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-[var(--ink-primary)]">
                  {selectedZoom
                    ? `${t.inspector.camera.selectedBlockPrefix} · ${selectedZoom.label ?? "Zoom"}`
                    : t.inspector.camera.zoomBlockFallback}
                </h3>
                <button
                  type="button"
                  onClick={onAddZoomAtPlayhead}
                  className="pressable inline-flex items-center gap-1 rounded-[var(--radius-chip)] bg-[var(--inv-bg)] px-2.5 py-1 text-[11px] font-bold text-[var(--inv-ink)]"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                  {t.inspector.camera.addZoomBtn}
                </button>
              </div>

              {selectedZoom ? (
                <div className="space-y-3">
                  <div className="font-mono-tech flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
                    <span>
                      {formatTimecode(selectedZoom.startSec)} – {formatTimecode(selectedZoom.endSec)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteZoomBlock(selectedZoom.id)}
                      className="inline-flex items-center gap-1 font-sans text-xs font-semibold text-[var(--accent-rec)] hover:underline"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      {t.common.delete}
                    </button>
                  </div>

                  <SliderField
                    id="slider-zoom-scale"
                    label={t.inspector.camera.scaleLabel}
                    value={selectedZoom.scale}
                    min={MIN_ZOOM_SCALE}
                    max={MAX_ZOOM_SCALE}
                    step={0.05}
                    display={`${selectedZoom.scale.toFixed(2)}×`}
                    onChange={(v) =>
                      onUpdateProject(
                        (prev) => ({
                          ...prev,
                          timeline: {
                            ...prev.timeline,
                            zoomBlocks: prev.timeline.zoomBlocks.map((b) =>
                              b.id === selectedZoom.id ? { ...b, scale: v } : b,
                            ),
                          },
                        }),
                        false,
                      )
                    }
                  />

                  <SliderField
                    id="slider-zoom-x"
                    label={t.inspector.camera.focusXLabel}
                    value={Math.round(selectedZoom.targetX * 100)}
                    min={0}
                    max={100}
                    step={1}
                    display={fmtPct(Math.round(selectedZoom.targetX * 100))}
                    onChange={(v) =>
                      onUpdateProject(
                        (prev) => ({
                          ...prev,
                          timeline: {
                            ...prev.timeline,
                            zoomBlocks: prev.timeline.zoomBlocks.map((b) =>
                              b.id === selectedZoom.id ? { ...b, targetX: v / 100 } : b,
                            ),
                          },
                        }),
                        false,
                      )
                    }
                  />

                  <SliderField
                    id="slider-zoom-y"
                    label={t.inspector.camera.focusYLabel}
                    value={Math.round(selectedZoom.targetY * 100)}
                    min={0}
                    max={100}
                    step={1}
                    display={fmtPct(Math.round(selectedZoom.targetY * 100))}
                    onChange={(v) =>
                      onUpdateProject(
                        (prev) => ({
                          ...prev,
                          timeline: {
                            ...prev.timeline,
                            zoomBlocks: prev.timeline.zoomBlocks.map((b) =>
                              b.id === selectedZoom.id ? { ...b, targetY: v / 100 } : b,
                            ),
                          },
                        }),
                        false,
                      )
                    }
                  />

                  <button
                    type="button"
                    onClick={onToggleFocusPickMode}
                    aria-pressed={focusPickMode}
                    className={`pressable inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-control)] border px-3 py-2 text-xs font-bold ${
                      focusPickMode
                        ? "border-[var(--accent-zoom)] bg-[var(--accent-zoom)] text-white"
                        : "border-[var(--border-hairline)] bg-[var(--surface-page)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
                    {focusPickMode
                      ? t.inspector.camera.pickFocusActive
                      : t.inspector.camera.pickFocusIdle}
                  </button>
                </div>
              ) : (
                <p className="text-xs text-[var(--ink-secondary)]">
                  {t.inspector.camera.emptyZoomHint}
                </p>
              )}
            </section>

            <section className="space-y-2">
              <button
                type="button"
                onClick={onAutoSuggestZooms}
                className="pressable inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--surface-page)] px-3 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
              >
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent-copper)]" aria-hidden="true" />
                {t.inspector.camera.autoSuggestBtn} ({project.timeline.clickEvents.length})
              </button>

              <label className="flex cursor-pointer items-center justify-between rounded-[var(--radius-control)] border border-[var(--border-hairline)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)]">
                <span>{t.inspector.camera.clickRippleToggle}</span>
                <input
                  type="checkbox"
                  checked={project.camera.clickRippleEnabled}
                  onChange={(e) =>
                    onUpdateProject(
                      (prev) => ({
                        ...prev,
                        camera: { ...prev.camera, clickRippleEnabled: e.target.checked },
                      }),
                      true,
                    )
                  }
                  className="h-4 w-4 accent-[var(--inv-bg)]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-[var(--radius-control)] border border-[var(--border-hairline)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)]">
                <span>{t.inspector.camera.cursorHighlightToggle}</span>
                <input
                  type="checkbox"
                  checked={project.camera.cursorHighlightEnabled}
                  onChange={(e) =>
                    onUpdateProject(
                      (prev) => ({
                        ...prev,
                        camera: { ...prev.camera, cursorHighlightEnabled: e.target.checked },
                      }),
                      true,
                    )
                  }
                  className="h-4 w-4 accent-[var(--inv-bg)]"
                />
              </label>
            </section>
          </>
        )}

        {/* TAB 4: WEBCAM BUBBLE & AUDIO */}
        {activeTab === "webcam" && (
          <>
            <section className="space-y-3">
              <label className="flex cursor-pointer items-center justify-between rounded-[var(--radius-control)] border border-[var(--border-hairline)] px-3 py-2.5 text-xs font-bold text-[var(--ink-primary)]">
                <span>{t.inspector.webcam.enableToggle}</span>
                <input
                  type="checkbox"
                  checked={project.webcam.enabled}
                  onChange={(e) =>
                    onUpdateProject(
                      (prev) => ({
                        ...prev,
                        webcam: { ...prev.webcam, enabled: e.target.checked },
                      }),
                      true,
                    )
                  }
                  className="h-4 w-4 accent-[var(--inv-bg)]"
                />
              </label>

              <button
                type="button"
                onClick={onToggleLiveWebcamPreview}
                className="pressable inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
              >
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                {hasLiveWebcam ? t.inspector.webcam.liveCloseBtn : t.inspector.webcam.liveOpenBtn}
              </button>

              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-[var(--ink-secondary)]">
                  {t.inspector.webcam.shapeLabel}
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: "circle", label: t.inspector.webcam.shapeCircle },
                      { id: "rounded", label: t.inspector.webcam.shapeRounded },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={project.webcam.shape === item.id}
                      onClick={() =>
                        onUpdateProject(
                          (prev) => ({
                            ...prev,
                            webcam: { ...prev.webcam, shape: item.id },
                          }),
                          true,
                        )
                      }
                      className={`pressable rounded-[var(--radius-control)] border px-3 py-2 text-xs font-semibold ${
                        project.webcam.shape === item.id
                          ? "border-[var(--border-strong)] bg-[var(--inv-bg)] text-[var(--inv-ink)]"
                          : "border-[var(--border-hairline)] text-[var(--ink-primary)]"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-[var(--ink-secondary)]">
                  {t.inspector.webcam.cornerLabel}
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {(["top-left", "top-right", "bottom-left", "bottom-right"] as Exclude<
                    WebcamCorner,
                    "custom"
                  >[]).map((cid) => (
                    <button
                      key={cid}
                      type="button"
                      aria-pressed={project.webcam.corner === cid}
                      onClick={() =>
                        onUpdateProject(
                          (prev) => ({
                            ...prev,
                            webcam: { ...prev.webcam, corner: cid },
                          }),
                          true,
                        )
                      }
                      className={`pressable rounded-[var(--radius-control)] border px-2.5 py-1.5 text-xs font-semibold ${
                        project.webcam.corner === cid
                          ? "border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--ink-primary)]"
                          : "border-[var(--border-hairline)] text-[var(--ink-secondary)]"
                      }`}
                    >
                      {t.inspector.webcam.corners[cid]}
                    </button>
                  ))}
                </div>
              </div>

              <SliderField
                id="slider-webcam-size"
                label={t.inspector.webcam.sizeLabel}
                value={Math.round(project.webcam.sizeRatio * 100)}
                min={12}
                max={30}
                step={1}
                display={fmtPct(Math.round(project.webcam.sizeRatio * 100))}
                onChange={(v) =>
                  onUpdateProject(
                    (prev) => ({
                      ...prev,
                      webcam: { ...prev.webcam, sizeRatio: v / 100 },
                    }),
                    false,
                  )
                }
              />

              <label className="flex cursor-pointer items-center justify-between rounded-[var(--radius-control)] border border-[var(--border-hairline)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)]">
                <span>{t.inspector.webcam.speakingRingToggle}</span>
                <input
                  type="checkbox"
                  checked={project.webcam.speakingRing}
                  onChange={(e) =>
                    onUpdateProject(
                      (prev) => ({
                        ...prev,
                        webcam: { ...prev.webcam, speakingRing: e.target.checked },
                      }),
                      true,
                    )
                  }
                  className="h-4 w-4 accent-[var(--inv-bg)]"
                />
              </label>
            </section>

            <section className="space-y-2.5 border-t border-[var(--border-hairline)] pt-4">
              <h3 className="text-xs font-bold text-[var(--ink-primary)]">
                {t.inspector.webcam.audioTitle}
              </h3>
              <label className="flex cursor-pointer items-center justify-between rounded-[var(--radius-control)] border border-[var(--border-hairline)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)]">
                <span>{t.inspector.webcam.micToggle}</span>
                <input
                  type="checkbox"
                  checked={project.audio.micEnabled}
                  onChange={(e) =>
                    onUpdateProject(
                      (prev) => ({
                        ...prev,
                        audio: { ...prev.audio, micEnabled: e.target.checked },
                      }),
                      true,
                    )
                  }
                  className="h-4 w-4 accent-[var(--inv-bg)]"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-[var(--radius-control)] border border-[var(--border-hairline)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)]">
                <span>{t.inspector.webcam.systemAudioToggle}</span>
                <input
                  type="checkbox"
                  checked={project.audio.systemAudioEnabled}
                  onChange={(e) =>
                    onUpdateProject(
                      (prev) => ({
                        ...prev,
                        audio: { ...prev.audio, systemAudioEnabled: e.target.checked },
                      }),
                      true,
                    )
                  }
                  className="h-4 w-4 accent-[var(--inv-bg)]"
                />
              </label>
            </section>
          </>
        )}

        {/* TAB 5: KEYSTROKE HUD, CLICK RIPPLES, TEMPLATES & JSON BACKUP */}
        {activeTab === "layers" && (
          <>
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[var(--ink-primary)]">
                  {t.inspector.layers.hudTitle}
                </h3>
                <input
                  type="checkbox"
                  aria-label={t.inspector.layers.hudEnableAria}
                  checked={project.camera.keystrokeHudEnabled}
                  onChange={(e) =>
                    onUpdateProject(
                      (prev) => ({
                        ...prev,
                        camera: { ...prev.camera, keystrokeHudEnabled: e.target.checked },
                      }),
                      true,
                    )
                  }
                  className="h-4 w-4 accent-[var(--inv-bg)]"
                />
              </div>

              <div className="space-y-2 rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-2.5">
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    aria-label={t.inspector.layers.keysAria}
                    value={newKeyCombo}
                    onChange={(e) => setNewKeyCombo(e.target.value)}
                    placeholder={t.inspector.layers.keysPlaceholder}
                    className="font-mono-tech rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--surface-page)] px-2.5 py-1.5 text-xs text-[var(--ink-primary)]"
                  />
                  <input
                    type="text"
                    aria-label={t.inspector.layers.captionAria}
                    value={newKeyCaption}
                    onChange={(e) => setNewKeyCaption(e.target.value)}
                    placeholder={t.inspector.layers.captionPlaceholder}
                    className="rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--surface-page)] px-2.5 py-1.5 text-xs text-[var(--ink-primary)]"
                  />
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (!newKeyCombo.trim()) return;
                      onAddKeystrokeAtPlayhead(
                        newKeyCombo.trim(),
                        newKeyCaption.trim() || t.inspector.layers.captionPlaceholder,
                      );
                    }}
                    className="pressable inline-flex flex-1 items-center justify-center gap-1 rounded-[var(--radius-control)] bg-[var(--inv-bg)] px-2.5 py-1.5 text-xs font-bold text-[var(--inv-ink)]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.inspector.layers.addAtPlayheadBtn}
                  </button>
                  <button
                    type="button"
                    onClick={onAddClickRippleAtPlayhead}
                    className="pressable rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--surface-page)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink-primary)]"
                    title={t.inspector.layers.addClickTitle}
                  >
                    {t.inspector.layers.addClickBtn}
                  </button>
                </div>
              </div>

              <ul className="space-y-1.5">
                {project.timeline.keystrokes.map((k) => (
                  <li
                    key={k.id}
                    className="flex items-center justify-between gap-2 rounded-[var(--radius-control)] border border-[var(--border-hairline)] px-2.5 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-mono-tech font-bold text-[var(--ink-primary)]">
                        {k.keys}
                      </span>
                      {k.caption && (
                        <span className="text-[var(--ink-secondary)]"> · {k.caption}</span>
                      )}
                      <div className="font-mono-tech text-[10px] text-[var(--ink-muted)]">
                        {formatTimecode(k.startSec)} – {formatTimecode(k.endSec)}
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={`${k.keys} ${t.inspector.layers.deleteHudAriaSuffix}`}
                      onClick={() => onDeleteKeystroke(k.id)}
                      className="pressable rounded p-1 text-[var(--ink-muted)] hover:text-[var(--accent-rec)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>

              {project.timeline.clickEvents.length > 0 && (
                <div className="pt-1">
                  <span className="text-[11px] font-semibold text-[var(--ink-muted)]">
                    {t.inspector.layers.clickRipplesLabel} ({project.timeline.clickEvents.length})
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {project.timeline.clickEvents.map((c) => (
                      <span
                        key={c.id}
                        className="font-mono-tech inline-flex items-center gap-1 rounded-[var(--radius-chip)] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px]"
                      >
                        {formatTimecode(c.timeSec)}
                        <button
                          type="button"
                          aria-label={t.inspector.layers.deleteClickAria}
                          onClick={() => onDeleteClickRipple(c.id)}
                          className="text-[var(--ink-muted)] hover:text-[var(--accent-rec)]"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* IndexedDB + localStorage Templates */}
            <section className="space-y-2.5 border-t border-[var(--border-hairline)] pt-4">
              <h3 className="text-xs font-bold text-[var(--ink-primary)]">
                {t.inspector.layers.templatesTitle}
              </h3>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  aria-label={t.inspector.layers.templateNameAria}
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                  placeholder={t.inspector.layers.templatePlaceholder}
                  className="min-w-0 flex-1 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-xs text-[var(--ink-primary)]"
                />
                <button
                  type="button"
                  onClick={() => {
                    onSaveTemplate(
                      templateName.trim() || t.notices.templateDefaultName(templates.length + 1),
                    );
                    setTemplateName("");
                  }}
                  className="pressable inline-flex items-center gap-1 rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-page)] px-2.5 py-1.5 text-xs font-bold text-[var(--ink-primary)]"
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.common.save}
                </button>
              </div>
              {templates.length > 0 ? (
                <ul className="space-y-1.5">
                  {templates.map((tpl) => (
                    <li
                      key={tpl.id}
                      className="flex items-center justify-between gap-2 rounded-[var(--radius-control)] border border-[var(--border-hairline)] px-2.5 py-2 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => onApplyTemplate(tpl)}
                        className="truncate text-left font-semibold text-[var(--ink-primary)] hover:underline"
                      >
                        {tpl.name}
                      </button>
                      <button
                        type="button"
                        aria-label={`${tpl.name} ${t.inspector.layers.deleteTemplateAriaSuffix}`}
                        onClick={() => onDeleteTemplate(tpl.id)}
                        className="text-[var(--ink-muted)] hover:text-[var(--accent-rec)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[11px] text-[var(--ink-muted)]">
                  {t.inspector.layers.templatesEmpty}
                </p>
              )}
            </section>

            {/* Full Project JSON Backup Round-Trip */}
            <section className="space-y-2 border-t border-[var(--border-hairline)] pt-4">
              <h3 className="text-xs font-bold text-[var(--ink-primary)]">
                {t.inspector.layers.backupTitle}
              </h3>
              <input
                ref={jsonFileRef}
                type="file"
                accept="application/json,.json"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onImportProjectJson(f);
                  e.target.value = "";
                }}
                className="hidden"
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onExportProjectJson}
                  className="pressable inline-flex items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.inspector.layers.exportJsonBtn}
                </button>
                <button
                  type="button"
                  onClick={() => jsonFileRef.current?.click()}
                  className="pressable inline-flex items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.inspector.layers.importJsonBtn}
                </button>
              </div>
            </section>
          </>
        )}
      </div>
    </aside>
  );
}

interface SliderFieldProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (value: number) => void;
}

function SliderField({ id, label, value, min, max, step, display, onChange }: SliderFieldProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <label htmlFor={id} className="font-medium text-[var(--ink-secondary)]">
          {label}
        </label>
        <span className="font-mono-tech font-semibold text-[var(--ink-primary)]">{display}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="studio-slider"
      />
    </div>
  );
}
