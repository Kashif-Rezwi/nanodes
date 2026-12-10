"use client";

import { useEffect, useReducer, useRef, useState, type KeyboardEvent } from "react";
import { Modal, VisuallyHidden } from "@mantine/core";
import { useReducedMotion } from "@mantine/hooks";
import { prepareTextFrame } from "nanodes";
import { createFrame, defaultExample, frameName, starterExamples } from "@/lib/playground";
import {
  defaults,
  MAX_FRAMES,
  MIN_FRAMES,
  type EditorState,
  type FrameMode,
  type StarterId,
  type UpdateStrategy,
} from "@/lib/playground/types";
import { editorHistoryReducer, historyCommand } from "@/lib/playground-history";
import { Inspector } from "./playground/Inspector";
import { useNanodesDisplay } from "./playground/useNanodesDisplay";
import { PlaygroundFrames, StarterExamples } from "./playground-frames";

const fallbackText = frameName(defaultExample.frames[0]);
const fallback = prepareTextFrame(fallbackText, { columns: defaults.columns, align: "center" });

const playbackPaths = {
  previous: "m10 4-4 4 4 4",
  play: "M5.5 4.25 11.75 8 5.5 11.75Z",
  pause: "M6 4.5v7m4-7v7",
  next: "m6 4 4 4-4 4",
  undo: "M3.5 6.5h6a3.25 3.25 0 1 1 0 6.5H6M5.75 4.25 3.5 6.5l2.25 2.25",
  redo: "M12.5 6.5h-6a3.25 3.25 0 1 0 0 6.5H10M10.25 4.25 12.5 6.5l-2.25 2.25",
};

function PlaybackIcon({ name }: { name: keyof typeof playbackPaths }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={playbackPaths[name]} />
    </svg>
  );
}

export function Playground() {
  const [history, dispatch] = useReducer(editorHistoryReducer, {
    past: [], future: [], mountRevision: 0,
    present: { drafts: defaultExample.frames, selectedId: defaultExample.frames[0].id, activeId: defaultExample.id, settings: defaults },
  });
  const state = history.present;
  const { drafts, selectedId, activeId } = state;
  const [pendingStarter, setPendingStarter] = useState<StarterId | null>(null);
  const [expanded, setExpanded] = useState({ frame: true, animation: false, appearance: false, advanced: false });
  const [feedback, setFeedback] = useState("");
  const nextId = useRef(0);
  const nextFocus = useRef<string | null>(null);
  const reduced = useReducedMotion();
  const preview = useNanodesDisplay(state, history.mountRevision, reduced, id => {
    setFeedback("");
    dispatch({ type: "select", id });
  });
  const frameCount = drafts.length;
  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;
  const canAdd = frameCount < MAX_FRAMES;
  const canRemove = frameCount > MIN_FRAMES;
  const position = drafts.findIndex(frame => frame.id === selectedId);
  const draft = drafts[position];
  const errors = preview.validation?.errors;
  const firstInvalid = drafts.findIndex(frame => errors?.has(frame.id));
  const error = selectedId ? errors?.get(selectedId) : undefined;
  const problem = preview.validation?.failure || (firstInvalid >= 0 ? `Fix frame ${firstInvalid + 1} to play the sequence.` : "");
  const isPlaying = preview.playback === "playing";
  const playDisabled = !preview.canPlay && !isPlaying;
  const playLabel = { idle: "Play sequence", playing: "Pause", paused: "Resume", finished: "Replay" }[preview.playback];
  const progress = position < 0 ? "No frames" : `Frame ${position + 1} of ${frameCount}`;
  const readoutText = position < 0
    ? "00 / 00"
    : `${String(position + 1).padStart(2, "0")} / ${String(frameCount).padStart(2, "0")}`;
  const reducedBlocked = Boolean(reduced && frameCount > 1 && !problem);
  const singleFrameNote = !problem && frameCount === 1 ? "Add another frame to play a sequence." : "";
  const infoNotice = !problem && !reducedBlocked
    ? (preview.holding ? "Paused while inspecting preview." : feedback)
    : "";

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(""), 4000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    if (nextFocus.current) {
      const target = document.getElementById(nextFocus.current)
        || (selectedId ? document.getElementById(`playground-frame-${selectedId}`) : null)
        || document.querySelector<HTMLElement>('.playground button[aria-label="Add frame"]');
      nextFocus.current = null;
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
    }
  }, [state, selectedId]);

  function commitEdit(value: EditorState, strategy: UpdateStrategy, coalesceKey?: string, notice = "") {
    preview.stop();
    setFeedback(notice);
    dispatch({ type: "change", value, strategy, coalesceKey, timestamp: Date.now() });
  }

  function loadStarter(id: StarterId) {
    const example = starterExamples.find((entry) => entry.id === id);
    if (!example) return;
    commitEdit({ ...state, drafts: example.frames, selectedId: example.frames[0].id, activeId: id }, "remount");
    if (state.settings.autoplay) preview.autoplay(true);
    setPendingStarter(null);
  }

  function requestStarter(id: StarterId) {
    const starter = starterExamples.find((entry) => entry.id === activeId);
    const clean = starter?.frames.length === frameCount && drafts.every((item, index) => item === starter.frames[index]);
    if (!clean) setPendingStarter(id);
    else if (id !== activeId) loadStarter(id);
  }

  function addFrame(mode: FrameMode) {
    if (!canAdd) {
      setFeedback(`Maximum of ${MAX_FRAMES} frames reached.`);
      return;
    }
    const added = createFrame(`custom-${++nextId.current}`, mode);
    setExpanded(current => ({ ...current, frame: true }));
    nextFocus.current = mode === "svg" ? "pg-preset" : "pg-text";
    commitEdit({ ...state, drafts: [...drafts, added], selectedId: added.id }, "remount");
  }

  function removeFrame(id: string) {
    if (!canRemove) {
      setFeedback("Keep at least 1 frame in the sequence.");
      return;
    }
    const index = drafts.findIndex((item) => item.id === id);
    if (index < 0) return;
    const removedName = frameName(drafts[index]);
    const wasSelected = id === selectedId;
    const remaining = drafts.filter((item) => item.id !== id);
    const neighbor = remaining[index] ?? remaining[index - 1];
    const next = wasSelected ? neighbor?.id ?? null : selectedId;
    nextFocus.current = neighbor ? `playground-frame-${neighbor.id}` : "playground-add-frame";
    commitEdit(
      { ...state, drafts: remaining, selectedId: next },
      "remount",
      undefined,
      `Removed frame ${index + 1} (${removedName}) — Undo to restore.`,
    );
  }

  function moveFrame(id: string, toIndex: number) {
    const fromIndex = drafts.findIndex((item) => item.id === id);
    if (fromIndex < 0 || toIndex < 0 || toIndex >= drafts.length || fromIndex === toIndex) return;
    const reordered = [...drafts];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);
    nextFocus.current = `playground-frame-${id}`;
    commitEdit(
      { ...state, drafts: reordered, selectedId: id },
      "remount",
      "reorder:" + id,
      `Moved to frame ${toIndex + 1} of ${drafts.length}.`,
    );
  }

  function runHistory(command: "undo" | "redo", activeElement?: Element | null) {
    const target = command === "undo" ? history.past.at(-1) : history.future[0];
    if (!target) return;
    preview.stop();
    setFeedback("");
    const keepCurrentControl = activeElement instanceof HTMLElement
      && Boolean(activeElement.id)
      && !activeElement.id.startsWith("playground-frame-");
    nextFocus.current = keepCurrentControl
      ? activeElement.id
      : target.state.selectedId ? `playground-frame-${target.state.selectedId}` : "playground-add-frame";
    dispatch({ type: command });
  }

  function handleHistory(event: KeyboardEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.nativeEvent.isComposing || !(event.target instanceof Node)
      || !event.currentTarget.contains(event.target)) return;
    const command = historyCommand(event);
    if (!command) return;
    event.preventDefault();
    runHistory(command, event.target instanceof Element ? event.target : null);
  }

  return (
    <div className="playground" onKeyDown={handleHistory} onClickCapture={(event) => {
      // Keep keyboard shortcuts available after Safari pointer interactions.
      const target = event.target;
      if (!(target instanceof Element)) return;
      const control = target.closest<HTMLElement>("button, input, textarea, [role='button']")
        ?? target.closest("label")?.control;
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
              canAdd={canAdd}
              canRemove={canRemove}
              errors={errors}
              onSelect={preview.inspect}
              onAdd={addFrame}
              onRemove={removeFrame}
              onMove={moveFrame}
              onLimitReached={() => setFeedback(`Maximum of ${MAX_FRAMES} frames reached.`)}
              onMinReached={() => setFeedback("Keep at least 1 frame in the sequence.")}
            />
            <div className="playground-toolbar-actions">
              <div className="playground-history" role="group" aria-label="History">
                <button
                  id="playground-undo"
                  type="button"
                  className="playground-history-btn"
                  aria-label="Undo"
                  title="Undo (⌘Z)"
                  aria-disabled={!canUndo || undefined}
                  onClick={(event) => { if (canUndo) runHistory("undo", event.currentTarget); }}
                >
                  <PlaybackIcon name="undo" />
                </button>
                <button
                  id="playground-redo"
                  type="button"
                  className="playground-history-btn"
                  aria-label="Redo"
                  title="Redo (⇧⌘Z)"
                  aria-disabled={!canRedo || undefined}
                  onClick={(event) => { if (canRedo) runHistory("redo", event.currentTarget); }}
                >
                  <PlaybackIcon name="redo" />
                </button>
              </div>
              <StarterExamples activeId={activeId} onLoad={requestStarter} />
            </div>
          </div>
        </div>
        <div className="playground-main glyph-renderer" role="group" aria-label="Sequence preview">
          <div className="glyph-surface">
            <div ref={preview.host} className="glyph-host" hidden={preview.shownId === null} />
            {!preview.validation && <pre className="glyph-fallback" role="img" aria-label={fallbackText}>{fallback}</pre>}
            {preview.validation && preview.shownId === null && (
              <p className="playground-empty">
                {frameCount === 0 ? "Add a frame to preview it." : "This frame has no valid preview yet."}
              </p>
            )}
          </div>
          <div className="playground-actions">
            <div className="playground-dock" role="group" aria-label="Playback controls">
              <button
                type="button"
                aria-label="Previous frame"
                title="Previous frame"
                aria-disabled={!preview.previousId || undefined}
                onClick={() => { if (preview.previousId) preview.navigate(-1); }}
              >
                <PlaybackIcon name="previous" />
              </button>
              <button
                type="button"
                className="playground-play"
                aria-disabled={playDisabled || undefined}
                aria-label={playLabel}
                aria-describedby={reducedBlocked ? "playground-motion-note" : undefined}
                title={reducedBlocked ? "Play sequence (reduced motion is on)" : singleFrameNote || playLabel}
                onClick={() => {
                  if (isPlaying) preview.pause();
                  else if (preview.canPlay) preview.play();
                }}
              >
                <PlaybackIcon name={isPlaying ? "pause" : "play"} />
              </button>
              <button
                type="button"
                aria-label="Next frame"
                title="Next frame"
                aria-disabled={!preview.nextId || undefined}
                onClick={() => { if (preview.nextId) preview.navigate(1); }}
              >
                <PlaybackIcon name="next" />
              </button>
              <span className="playground-dock-divider" aria-hidden="true" />
              <span className="playground-dock-readout" aria-hidden="true">{readoutText}</span>
            </div>
            <VisuallyHidden className="playground-counter">{progress}</VisuallyHidden>
            <div className="playground-status">
              {error && preview.shownId === selectedId && <div className="playground-notice">Last valid preview</div>}
              <div className="playground-notice pg-error" role="status">{problem}</div>
              {reducedBlocked && (
                <div id="playground-motion-note" className="playground-notice">
                  Reduced motion is on — use Previous or Next to step frames.
                </div>
              )}
              {infoNotice && <div className="playground-notice" role="status">{infoNotice}</div>}
              <VisuallyHidden role="status">
                {isPlaying ? "Playing sequence." : preview.playback === "paused" ? "Sequence paused."
                  : preview.playback === "finished" ? "Sequence finished." : ""}
              </VisuallyHidden>
            </div>
          </div>
        </div>
        <Inspector state={state} frame={draft} diagnostic={error} expanded={expanded}
          onToggle={section => setExpanded(current => ({ ...current, [section]: !current[section] }))}
          onChange={(value, strategy, coalesceKey) => {
            commitEdit(value, strategy, coalesceKey);
            if (value.settings.autoplay && !state.settings.autoplay) preview.autoplay(false);
          }} />
      </div>
      <Modal
        opened={pendingStarter !== null}
        onClose={() => setPendingStarter(null)}
        onExitTransitionEnd={() => document.getElementById("playground-starters")?.focus({ preventScroll: true })}
        title="Replace sequence"
        returnFocus={false}
        classNames={{ content: "pg-popup" }}
        centered
      >
        <p>Load the starter example? Your current frames will be replaced.</p>
        <div className="playground-confirm">
          <button type="button" className="pg-button" data-autofocus onClick={() => setPendingStarter(null)}>Cancel</button>
          <button type="button" className="pg-button pg-primary" onClick={() => pendingStarter && loadStarter(pendingStarter)}>Replace sequence</button>
        </div>
      </Modal>
    </div>
  );
}
