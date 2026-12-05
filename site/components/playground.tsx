"use client";

import { useEffect, useReducer, useRef, useState, type KeyboardEvent } from "react";
import { Button, Modal, SegmentedControl, Select, Switch, TextInput, VisuallyHidden } from "@mantine/core";
import { useReducedMotion } from "@mantine/hooks";
import { prepareTextFrame } from "nanodes";
import {
  characterHint, createFrame, defaultExample, draftError, playgroundShapes, starterExamples,
  type FrameDraft, type FrameMode, type StarterId,
} from "@/lib/playground";
import { editorHistoryReducer } from "@/lib/playground-history";
import { FrameTypeIcon, frameModes, PlaygroundFrames, StarterExamples } from "./playground-frames";
import { usePlaygroundPreview, type PreviewTransition } from "./use-playground-preview";

const shapeOptions = playgroundShapes.map(({ id, title }) => ({ value: id, label: title }));
const modeOptions = frameModes.map(({ value, label }) => ({
  value,
  label: (
    <span className="demo-mode-label" title={label}>
      <FrameTypeIcon mode={value} />
      <span className="demo-mode-text" aria-hidden="true">{label}</span>
      <VisuallyHidden>{label}</VisuallyHidden>
    </span>
  ),
}));
const transitions = [
  { value: "shimmer", label: "Shimmer" },
  { value: "none", label: "Instant" },
];
const fallbackText = defaultExample.frames[0].caption;
const fallback = prepareTextFrame(fallbackText, { columns: 52, align: "center" });
const selectProps = {
  allowDeselect: false,
  rightSectionPointerEvents: "none" as const,
  rightSection: <Chevron />,
  classNames: { dropdown: "demo-dropdown", option: "demo-option" },
  comboboxProps: { offset: 8, dropdownPadding: 6 },
};

function Chevron() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
      className="demo-chevron">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function FrameArrow({ next = false }: { next?: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={next ? "M4 8h8m-3.5-3.5L12 8l-3.5 3.5" : "M12 8H4m3.5-3.5L4 8l3.5 3.5"} />
    </svg>
  );
}

export function Playground() {
  const [history, dispatch] = useReducer(editorHistoryReducer, {
    past: [],
    present: { drafts: defaultExample.frames, selectedId: defaultExample.frames[0].id, activeId: defaultExample.id },
    future: [],
  });
  const { drafts, selectedId, activeId } = history.present;
  const [pendingStarter, setPendingStarter] = useState<StarterId | null>(null);
  const [transition, setTransition] = useState<PreviewTransition>("shimmer");
  const [loop, setLoop] = useState(false);
  const frameCount = drafts.length;
  const nextId = useRef(0);
  const nextFocus = useRef<string | null>(null);
  const reducedMotion = useReducedMotion();
  const looping = loop && !reducedMotion;
  const preview = usePlaygroundPreview(drafts, selectedId, reducedMotion ? "none" : transition, looping);
  const selectedIndex = drafts.findIndex(({ id }) => id === selectedId);
  const draft = drafts[selectedIndex];
  const invalidIds = new Set(drafts.filter((item) =>
    draftError(item) || preview.validation?.errors.has(item.id),
  ).map(({ id }) => id));
  const firstInvalid = drafts.findIndex(({ id }) => invalidIds.has(id));
  const canPlay = !preview.loading && frameCount > 1 && firstInvalid === -1 && !preview.validation?.message;
  const isPlaying = preview.playback === "playing";
  const shownIndex = drafts.findIndex(({ id }) => id === preview.shownId);
  const position = preview.playback === "idle" ? selectedIndex : shownIndex;
  const framePosition = `${shownIndex + 1} of ${frameCount}`;
  const progress = shownIndex < 0 ? "" : {
    playing: `Playing frame ${framePosition}`,
    paused: `Paused at frame ${framePosition}`,
    finished: `Finished at frame ${framePosition}`,
    idle: `Frame ${framePosition}`,
  }[preview.playback];
  const error = draft && (draftError(draft) || preview.validation?.errors.get(draft.id));
  const problem = preview.validation?.message
    || (firstInvalid >= 0 ? `Fix frame ${firstInvalid + 1} to play the sequence.` : "");
  const playLabel = {
    idle: "Play sequence", playing: "Pause", paused: "Resume", finished: "Replay",
  }[preview.playback];

  useEffect(() => {
    if (nextFocus.current) {
      const target = document.getElementById(nextFocus.current)
        || document.getElementById(selectedId ? `playground-frame-${selectedId}` : "playground-add-frame");
      nextFocus.current = null;
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
    }
  }, [drafts, selectedId]);

  function inspect(id: string | null) {
    preview.inspect(id);
    dispatch({ type: "select", id });
  }

  function loadStarter(id: StarterId) {
    const example = starterExamples.find((entry) => entry.id === id);
    if (!example) return;
    preview.inspect(example.frames[0].id);
    dispatch({ type: "change", value: { drafts: example.frames, selectedId: example.frames[0].id, activeId: id } });
    setPendingStarter(null);
  }

  function requestStarter(id: StarterId) {
    const starter = starterExamples.find((entry) => entry.id === activeId);
    const clean = starter?.frames.length === frameCount && drafts.every((item, index) => item === starter.frames[index]);
    if (!clean) setPendingStarter(id);
    else if (id !== activeId) loadStarter(id);
  }

  function editDraft(changes: Partial<Omit<FrameDraft, "id">>) {
    preview.inspect(selectedId);
    dispatch({ type: "change", value: {
      ...history.present,
      drafts: drafts.map((item) => item.id === selectedId ? { ...item, ...changes } : item),
    } });
  }

  function addFrame(mode: FrameMode) {
    const added = createFrame(`custom-${++nextId.current}`, mode);
    preview.inspect(added.id);
    nextFocus.current = mode === "text" ? "demo-text" : mode === "svg" ? "demo-shape" : "demo-caption";
    dispatch({ type: "change", value: { ...history.present, drafts: [...drafts, added], selectedId: added.id } });
  }

  function removeFrame(id: string) {
    const index = drafts.findIndex((item) => item.id === id);
    if (index < 0) return;
    const wasSelected = id === selectedId;
    const remaining = drafts.filter((item) => item.id !== id);
    const neighbor = remaining[index] ?? remaining[index - 1];
    const next = wasSelected ? neighbor?.id ?? null : selectedId;
    preview.inspect(next);
    nextFocus.current = neighbor ? `playground-frame-${neighbor.id}` : "playground-add-frame";
    dispatch({ type: "change", value: { ...history.present, drafts: remaining, selectedId: next } });
  }

  function handleHistory(event: KeyboardEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.nativeEvent.isComposing || event.altKey
      || !(event.metaKey || event.ctrlKey) || !event.currentTarget.contains(event.target as Node)) return;
    const key = event.key.toLowerCase();
    const undo = key === "z" && !event.shiftKey;
    const redo = (key === "z" && event.shiftKey) || (key === "y" && event.ctrlKey && !event.shiftKey);
    if (!undo && !redo) return;
    event.preventDefault();
    const target = undo ? history.past.at(-1) : history.future[0];
    if (!target) return;
    preview.inspect(target.selectedId);
    nextFocus.current = event.target instanceof HTMLInputElement ? event.target.id
      : target.selectedId ? `playground-frame-${target.selectedId}` : "playground-add-frame";
    dispatch({ type: undo ? "undo" : "redo" });
  }

  const textField = draft?.mode === "text" ? "text" : "caption";
  return (
    <div className="playground" onKeyDown={handleHistory} onClickCapture={(event) => {
      // Keep keyboard shortcuts available after Safari pointer interactions.
      const target = event.target as Element;
      const control = target.closest("button") || target.closest("label")?.control;
      if (control && event.currentTarget.contains(control)) control.focus({ preventScroll: true });
    }}>
      <h2 id="playground-title">Playground</h2>
      <div className="playground-layout">
        <div className="playground-timeline">
          <div className="playground-toolbar">
            <PlaygroundFrames
              frames={drafts}
              selectedId={selectedId}
              playingId={isPlaying ? preview.shownId : null}
              invalidIds={invalidIds}
              onSelect={inspect}
              onAdd={addFrame}
              onRemove={removeFrame}
            />
            <StarterExamples activeId={activeId} onLoad={requestStarter} />
          </div>
        </div>
        <div className="playground-main" role="group" aria-label="Sequence preview">
          <div className="glyph-renderer">
            <div className="glyph-surface">
              <div ref={preview.host} className="glyph-host" hidden={preview.shownId === null} />
              {preview.loading && <pre className="glyph-fallback" role="img" aria-label={fallbackText}>{fallback}</pre>}
              {!preview.loading && preview.shownId === null && (
                <p className="playground-empty">
                  {frameCount === 0 ? "Add a frame to preview it." : "This frame has no valid preview yet."}
                </p>
              )}
            </div>
          </div>
          <div className="playground-actions">
            <div className="playground-transport">
              <Button type="button" variant="subtle" aria-label="Previous frame" title="Previous frame"
                disabled={frameCount < 2 || position < 0 || (!looping && position === 0)}
                onClick={() => inspect(drafts[(position - 1 + frameCount) % frameCount].id)}>
                <FrameArrow />
              </Button>
              <Button type="button" variant="light" className="playground-play" disabled={!canPlay}
                aria-label={playLabel} title={playLabel}
                onClick={isPlaying ? preview.pause : preview.play}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                  <path d={isPlaying ? "M4 3h3v10H4zm5 0h3v10H9z" : "M4 2.5v11l9-5.5z"} />
                </svg>
              </Button>
              <Button type="button" variant="subtle" aria-label="Next frame" title="Next frame"
                disabled={frameCount < 2 || position < 0 || (!looping && position === frameCount - 1)}
                onClick={() => inspect(drafts[(position + 1) % frameCount].id)}>
                <FrameArrow next />
              </Button>
            </div>
            <div className="playground-status">
              {progress}
              {error && shownIndex === selectedIndex && " · Last valid preview"}
              <div role="status">{problem}</div>
              <VisuallyHidden role="status">
                {isPlaying ? "Playing sequence." : preview.playback === "paused" ? "Sequence paused."
                  : preview.playback === "finished" ? "Sequence finished." : ""}
              </VisuallyHidden>
            </div>
          </div>
        </div>
        <div className="playground-form">
          <div className="playground-field" role="group" aria-labelledby="playground-frame-label">
            <div className="playground-frame-heading">
              <h3 id="playground-frame-label">{draft ? `Edit frame ${selectedIndex + 1}` : "Frame settings"}</h3>
            </div>
            {draft && <>
              <SegmentedControl
                className="demo-modes"
                fullWidth
                withItemsBorders={false}
                role="radiogroup"
                aria-label="Frame type"
                value={draft.mode}
                data={modeOptions}
                onChange={(mode) => {
                  if (mode === "text" || mode === "svg" || mode === "composed") editDraft({ mode });
                }}
              />
              {draft.mode !== "text" && (
                <Select id="demo-shape" className="demo-control" label="SVG shape" data={shapeOptions}
                  value={draft.shape.id}
                  onChange={(id) => {
                    const shape = playgroundShapes.find((item) => item.id === id);
                    if (shape) editDraft({ shape });
                  }}
                  {...selectProps}
                />
              )}
              {draft.mode !== "svg" && (
                <TextInput id={`demo-${textField}`} className="demo-control"
                  label={textField === "text" ? "Text" : "Caption"}
                  description={characterHint}
                  inputWrapperOrder={["label", "input", "description", "error"]}
                  value={draft[textField]}
                  maxLength={32}
                  onChange={(event) => editDraft({ [textField]: event.currentTarget.value })}
                  error={error || undefined}
                  autoComplete="off"
                  spellCheck={false}
                />
              )}
            </>}
          </div>
          <div className="playground-playback" role="group" aria-label="Playback settings">
            <Select id="demo-transition" className="demo-control" label="Transition" data={transitions}
              value={reducedMotion ? "none" : transition}
              disabled={reducedMotion}
              onChange={(value) => {
                if (value !== "shimmer" && value !== "none") return;
                setTransition(value);
                preview.setTransition(value);
              }}
              {...selectProps}
            />
            <Switch id="demo-loop" className="demo-cycle-control" label="Loop" labelPosition="left"
              size="sm" withThumbIndicator={false} disabled={frameCount < 2 || reducedMotion}
              aria-description={reducedMotion ? "Reduced motion on" : undefined}
              checked={looping} onChange={(event) => setLoop(event.currentTarget.checked)}
            />
          </div>
        </div>
      </div>
      <Modal
        opened={pendingStarter !== null}
        onClose={() => setPendingStarter(null)}
        onExitTransitionEnd={() => document.getElementById("playground-starters")?.focus({ preventScroll: true })}
        title="Replace sequence"
        returnFocus={false}
        centered
      >
        <p>Load the starter example? Your current frames will be replaced.</p>
        <div className="playground-confirm">
          <Button type="button" variant="default" data-autofocus onClick={() => setPendingStarter(null)}>Cancel</Button>
          <Button type="button" onClick={() => pendingStarter && loadStarter(pendingStarter)}>Replace sequence</Button>
        </div>
      </Modal>
    </div>
  );
}
