import { Fragment, useEffect, useRef, useState, type RefObject } from "react";
import {
  Button,
  CodeField,
  MetaLabel,
  SegmentedControl,
  SelectField,
  TextField,
  ToggleRow,
} from "@/components/ui";
import { Disclosure } from "@/components/ui/Disclosure";
import { createFrame, frameModes } from "@/lib/playground";
import { controlRegistry, type Binding, type Control, type Section } from "@/lib/playground/controlRegistry";
import { defaults, usesRaster, type Diagnostic, type EditorState, type FrameDraft, type UpdateStrategy } from "@/lib/playground/types";
import { FrameTypeIcon } from "./FrameTypeIcon";
import { ColorSwatchPicker } from "./primitives/ColorSwatchPicker";
import { ScrubberSlider } from "./primitives/ScrubberSlider";

type Change = (state: EditorState, strategy: UpdateStrategy, coalesceKey?: string) => void;
interface FieldContext {
  state: EditorState;
  frame?: FrameDraft;
  diagnostic?: Diagnostic;
  onChange: Change;
}

function renderModeIcon(value: string) {
  const mode = frameModes.find(option => option.value === value);
  return mode && <FrameTypeIcon mode={mode.value} />;
}

function RegistryField({ control, state, frame, diagnostic, onChange }: FieldContext & { control: Control }) {
  const field = {
    id: "pg-" + control.id,
    label: control.id === "text" && frame?.mode === "composed" ? "Caption" : control.label,
    hint: control.hint,
    error: diagnostic?.field === control.id ? diagnostic.message : undefined,
  };
  const continuous = control.controlType === "slider" || control.controlType === "text"
    || control.controlType === "path" || control.controlType === "color";
  const coalesceKey = continuous
    ? (control.section === "frame" ? (frame?.id ?? "frame") : "sequence") + ":" + control.id
    : undefined;
  function bind<T>(binding: Binding<T>) {
    const value = binding.read(state, frame);
    return {
      value,
      onChange(next: T) {
        if (next !== value) onChange(binding.write(state, frame, next), control.updateStrategy, coalesceKey);
      },
    };
  }
  switch (control.controlType) {
    case "segmented": return <SegmentedControl {...field} {...bind(control)} options={control.options}
      renderIcon={control.id === "mode" ? renderModeIcon : undefined} />;
    case "select": return <SelectField {...field} {...bind(control)} options={control.options} />;
    case "slider": return <ScrubberSlider {...field} {...bind(control)} range={control} />;
    case "color": return <ColorSwatchPicker {...field} {...bind(control)} />;
    case "toggle": return <ToggleRow {...field} {...bind(control)} />;
    case "path": return <CodeField {...field} {...bind(control)} path />;
    case "text": return control.multiline ? <CodeField {...field} {...bind(control)} /> : <TextField {...field} {...bind(control)} />;
  }
}

type InspectorPanel = Section | "advanced";

function RasterField({ frame, loading, error, onPick }: {
  frame: FrameDraft; loading: boolean; error?: string; onPick: (file: File) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [choosing, setChoosing] = useState(false);
  const raster = frame.raster;
  useEffect(() => {
    const element = input.current;
    const cancel = () => setChoosing(false);
    element?.addEventListener("cancel", cancel);
    return () => element?.removeEventListener("cancel", cancel);
  }, []);
  return (
    <div className="ui-field">
      <Button id="pg-raster" data-playback-control="popup" aria-describedby={error ? "pg-raster-details pg-raster-error" : "pg-raster-details"}
        onClick={() => { setChoosing(true); input.current?.click(); }}>
        {raster ? "Replace image" : "Choose image"}
      </Button>
      <input ref={input} type="file" hidden aria-label="PNG or JPEG file" accept="image/png,image/jpeg,.png,.jpg,.jpeg"
        onChange={event => {
          setChoosing(false);
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) onPick(file);
        }} />
      <small id="pg-raster-details" className="pg-raster-details" role="status" data-playback-pending={choosing || undefined}>
        {loading ? "Reading image…" : raster ? `${raster.name} · ${raster.width} × ${raster.height}` : "PNG or JPEG · up to 10 MiB"}
      </small>
      {error && <small id="pg-raster-error" className="ui-error" role="status">{error}</small>}
    </div>
  );
}

const sections: { id: InspectorPanel; title: string }[] = [
  { id: "frame", title: "Frame" },
  { id: "animation", title: "Animation" },
  { id: "appearance", title: "Appearance" },
  { id: "advanced", title: "Advanced" },
];

export function Inspector({ expanded, onToggle, settingsPanel, originalFrame, rasterLoading, rasterError, onRasterPick, ...context }: FieldContext & {
  expanded: Record<InspectorPanel, boolean>; onToggle: (section: InspectorPanel) => void;
  settingsPanel: RefObject<HTMLDivElement | null>;
  originalFrame?: FrameDraft;
  rasterLoading: boolean;
  rasterError?: string;
  onRasterPick: (file: File) => void;
}) {
  useEffect(() => {
    const viewport = settingsPanel.current;
    const surround = viewport?.parentElement;
    if (!viewport || !surround) return;

    const updateShadows = () => {
      surround.toggleAttribute("data-scroll-above", viewport.scrollTop > 1);
      surround.toggleAttribute("data-scroll-below", viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop > 1);
    };

    viewport.addEventListener("scroll", updateShadows, { passive: true });
    const resize = new ResizeObserver(updateShadows);
    resize.observe(viewport);
    for (const section of viewport.children) resize.observe(section);
    updateShadows();
    return () => {
      viewport.removeEventListener("scroll", updateShadows);
      resize.disconnect();
    };
  }, [settingsPanel]);

  const { state, frame, diagnostic } = context;
  const original = originalFrame ?? (frame && createFrame(frame.id, frame.mode));
  const rasterModified = Boolean(frame && original?.raster && (
    frame.raster !== original.raster || frame.imageSource !== original.imageSource
    || (frame.rasterTone ?? "dark") !== (original.rasterTone ?? "dark")
  ));
  const baseline = { ...state, settings: defaults };
  const visibleControls = controlRegistry.filter(control => (control.section !== "frame" || frame) &&
    (!control.visibleWhen || control.visibleWhen(state, frame)));
  const frameNumber = state.drafts.findIndex(item => item.id === frame?.id) + 1;
  const totalFrames = state.drafts.length;

  function resetSection(controls: readonly Control[], restoreRaster: boolean) {
    let next = state;
    let currentFrame = frame;
    let strategy: UpdateStrategy = "cssVar";
    for (const control of controls) {
      const targetValue = control.read(baseline, original);
      if (control.read(next, currentFrame) !== targetValue) {
        next = (control as unknown as Binding<unknown>).write(next, currentFrame, targetValue);
        currentFrame = next.drafts.find(item => item.id === frame?.id);
        if (control.updateStrategy === "remount") strategy = "remount";
        else if (control.updateStrategy === "controller" && strategy !== "remount") strategy = "controller";
      }
    }
    if (restoreRaster && currentFrame && original) {
      const restored = {
        ...currentFrame,
        imageSource: original.imageSource,
        raster: original.raster,
        rasterTone: original.rasterTone,
      };
      next = { ...next, drafts: next.drafts.map(item => item === currentFrame ? restored : item) };
      strategy = "remount";
    }
    if (next !== state) context.onChange(next, strategy);
  }

  return (
    <div className="pg-inspector-sections" ref={settingsPanel}>
      {sections.map(({ id, title }) => {
        const controls = visibleControls.filter(control => id === "advanced"
          ? control.tier === "advanced"
          : control.tier === "core" && control.section === id);
        const restoreRaster = id === "frame" && rasterModified;
        const modified = restoreRaster || controls.some(c => c.read(state, frame) !== c.read(baseline, original));
        const firstFrameAdvancedIndex = id === "advanced"
          ? controls.findIndex(control => control.section === "frame")
          : -1;
        const detail = id === "frame" && frame
          ? `${String(frameNumber).padStart(2, "0")} / ${String(totalFrames).padStart(2, "0")}`
          : id === "advanced"
            ? "Grid + frame"
            : "Sequence";
        const spokenDetail = id === "frame" && frame
          ? `Frame ${frameNumber} of ${totalFrames}`
          : id === "advanced"
            ? "Sequence grid and frame overrides"
            : "Applies to all frames";

        return (
          <Disclosure
            key={id}
            title={title}
            open={expanded[id]}
            onToggle={() => onToggle(id)}
            detail={detail}
            spokenDetail={spokenDetail}
            modified={modified}
            onReset={() => resetSection(controls, restoreRaster)}
            resetDataAttributes={controls.some(control => control.section === "frame") ? { "data-frame-control": `reset-${id}` } : undefined}
          >
            {controls.map((control, index) => (
              <Fragment key={control.section === "frame" ? frame?.id + "-" + control.id : control.id}>
                {index === firstFrameAdvancedIndex && (
                  <MetaLabel as="div" uppercase className="pg-subheading" role="heading" aria-level={4}>
                    This frame
                  </MetaLabel>
                )}
                {control.section === "frame" ? (
                  <div data-frame-control={control.id}>
                    <RegistryField control={control} {...context} />
                    {control.id === "image-source" && frame && usesRaster(frame) && (
                      <RasterField frame={frame} loading={rasterLoading}
                        error={rasterError || (!rasterLoading && diagnostic?.field === "raster" ? diagnostic.message : undefined)}
                        onPick={onRasterPick} />
                    )}
                  </div>
                ) : <RegistryField control={control} {...context} />}
              </Fragment>
            ))}
            {id === "frame" && !frame && <small className="playground-empty">Add a frame to edit its content.</small>}
            {id === "frame" && diagnostic && diagnostic.field !== "raster" && !controls.some(c => c.id === diagnostic.field) &&
              <small className="ui-error" role="status">{diagnostic.message}</small>}
          </Disclosure>
        );
      })}
    </div>
  );
}
