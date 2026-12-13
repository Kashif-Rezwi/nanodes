import { Fragment, useEffect, type RefObject } from "react";
import {
  CodeField,
  MetaLabel,
  SegmentedControl,
  SelectField,
  TextField,
  ToggleRow,
} from "@/components/ui";
import { Disclosure } from "@/components/ui/Disclosure";
import { createFrame, frameModes, starterExamples } from "@/lib/playground";
import { controlRegistry, type Binding, type Control, type Section } from "@/lib/playground/controlRegistry";
import { defaults, type Diagnostic, type EditorState, type FrameDraft, type UpdateStrategy } from "@/lib/playground/types";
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

const sections: { id: InspectorPanel; title: string }[] = [
  { id: "frame", title: "Frame" },
  { id: "animation", title: "Animation" },
  { id: "appearance", title: "Appearance" },
  { id: "advanced", title: "Advanced" },
];

export function Inspector({ expanded, onToggle, settingsPanel, ...context }: FieldContext & {
  expanded: Record<InspectorPanel, boolean>; onToggle: (section: InspectorPanel) => void;
  settingsPanel: RefObject<HTMLDivElement | null>;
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
  const starter = starterExamples.find(example => example.id === state.activeId);
  const original = starter?.frames.find(item => item.id === frame?.id) ?? (frame && createFrame(frame.id, frame.mode));
  const baseline = { ...state, settings: defaults };
  const visibleControls = controlRegistry.filter(control => (control.section !== "frame" || frame) &&
    (!control.visibleWhen || control.visibleWhen(state, frame)));
  const frameNumber = state.drafts.findIndex(item => item.id === frame?.id) + 1;
  const totalFrames = state.drafts.length;

  function resetSection(controls: readonly Control[]) {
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
    if (next !== state) context.onChange(next, strategy);
  }

  return (
    <div className="pg-inspector-sections" ref={settingsPanel}>
      {sections.map(({ id, title }) => {
        const controls = visibleControls.filter(control => id === "advanced"
          ? control.tier === "advanced"
          : control.tier === "core" && control.section === id);
        const modified = controls.some(c => c.read(state, frame) !== c.read(baseline, original));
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
            onReset={() => resetSection(controls)}
          >
            {controls.map((control, index) => (
              <Fragment key={control.section === "frame" ? frame?.id + "-" + control.id : control.id}>
                {index === firstFrameAdvancedIndex && (
                  <MetaLabel as="div" uppercase className="pg-subheading" role="heading" aria-level={4}>
                    This frame
                  </MetaLabel>
                )}
                <RegistryField control={control} {...context} />
              </Fragment>
            ))}
            {id === "frame" && !frame && <small className="playground-empty">Add a frame to edit its content.</small>}
            {id === "frame" && diagnostic && !controls.some(c => c.id === diagnostic.field) &&
              <small className="ui-error" role="status">{diagnostic.message}</small>}
          </Disclosure>
        );
      })}
    </div>
  );
}
