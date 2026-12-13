"use client";

import { useEffect, useReducer, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import { Modal, VisuallyHidden } from "@mantine/core";
import { useReducedMotion } from "@mantine/hooks";
import { prepareTextFrame } from "nanodes";
import { Button, Dock, DockDivider, DockReadout, Icon, IconButton, MetaLabel, Panel } from "@/components/ui";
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
import { CopyCodeButton, DownloadFrameButton } from "./playground/ExportActions";
import { Inspector } from "./playground/Inspector";
import { useNanodesDisplay } from "./playground/useNanodesDisplay";
import { PlaygroundFrames, StarterExamples } from "./playground-frames";

const fallbackText = frameName(defaultExample.frames[0]);
const fallback = prepareTextFrame(fallbackText, { columns: defaults.columns, align: "center" });

export function Playground() {
  const [history, dispatch] = useReducer(editorHistoryReducer, {
    past: [], future: [], mountRevision: 0,
    present: { drafts: defaultExample.frames, selectedId: defaultExample.frames[0].id, activeId: defaultExample.id, settings: defaults },
  });
  const state = history.present;
  const { drafts, selectedId, activeId } = state;
  const [pendingStarter, setPendingStarter] = useState<StarterId | null>(null);
  const [expanded, setExpanded] = useState({ frame: true, animation: false, appearance: false, advanced: false });
  const [exportNotice, setExportNotice] = useState<{ id: number; message: string } | null>(null);
  const [feedback, setFeedback] = useState("");
  const nextId = useRef(0);
  const nextFocus = useRef<string | null>(null);
  const stage = useRef<HTMLDivElement>(null);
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

  function notifyExport(message: string) {
    setExportNotice(current => ({ id: (current?.id ?? 0) + 1, message }));
  }

  useEffect(() => {
    if (!exportNotice) return;
    const timer = window.setTimeout(() => setExportNotice(null), 3500);
    return () => window.clearTimeout(timer);
  }, [exportNotice]);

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

  function revealInspectorFocus(event: FocusEvent<HTMLDivElement>) {
    const target = event.target;
    const previewStage = stage.current;
    if (!previewStage || !target.closest(".playground-form") || !target.matches(":focus-visible")) return;

    const stageBounds = previewStage.getBoundingClientRect();
    const targetBounds = target.getBoundingClientRect();
    // Native focus scrolling cannot see that the pinned preview covers an onscreen control.
    if (stageBounds.top <= 0 && targetBounds.top < stageBounds.bottom && targetBounds.bottom > stageBounds.top
      && getComputedStyle(previewStage).position === "sticky") {
      window.scrollBy({ top: targetBounds.top - stageBounds.bottom - 8, behavior: "instant" });
    }
  }

  return (
    <div className="playground" onFocus={revealInspectorFocus} onKeyDown={handleHistory} onClickCapture={(event) => {
      // Keep keyboard shortcuts available after Safari pointer interactions.
      const target = event.target;
      if (!(target instanceof Element)) return;
      const control = target.closest<HTMLElement>("button, input, textarea, [role='button']")
        ?? target.closest("label")?.control;
      if (control && event.currentTarget.contains(control)) control.focus({ preventScroll: true });
    }}>
      <div className="playground-heading">
        <MetaLabel uppercase className="section-kicker">PLAYGROUND</MetaLabel>
        <h2 id="playground-title">Compose and preview live.</h2>
      </div>
      <Panel className="playground-layout">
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
                <IconButton
                  id="playground-undo"
                  variant="secondary"
                  size="sm"
                  label="Undo"
                  title="Undo (⌘Z)"
                  disabled={!canUndo}
                  onClick={(event) => runHistory("undo", event.currentTarget)}
                >
                  <Icon name="undo" />
                </IconButton>
                <IconButton
                  id="playground-redo"
                  variant="secondary"
                  size="sm"
                  label="Redo"
                  title="Redo (⇧⌘Z)"
                  disabled={!canRedo}
                  onClick={(event) => runHistory("redo", event.currentTarget)}
                >
                  <Icon name="redo" />
                </IconButton>
              </div>
              <StarterExamples activeId={activeId} onLoad={requestStarter} />
            </div>
          </div>
        </div>
        <div ref={stage} className="playground-main glyph-renderer" role="group" aria-label="Sequence preview">
          <div className="glyph-surface">
            <div ref={preview.host} className="glyph-host" hidden={preview.shownId === null} />
            {!preview.validation && <pre className="glyph-fallback" role="img" aria-label={fallbackText}>{fallback}</pre>}
            {preview.validation && preview.shownId === null && (
              <p className="playground-empty">
                {frameCount === 0 ? "Add a frame to preview it." : "This frame has no valid preview yet."}
              </p>
            )}
            <DownloadFrameButton state={state} art={preview.accepted} position={position} onNotice={notifyExport} />
          </div>
          <div className="playground-actions">
            <Dock label="Playback controls" className="playground-dock">
              <IconButton
                variant="ghost"
                size="xs"
                label="Previous frame"
                disabled={!preview.previousId}
                onClick={() => preview.navigate(-1)}
              >
                <Icon name="previous" />
              </IconButton>
              <IconButton
                variant="ghost"
                size="xs"
                className="playground-play"
                disabled={playDisabled}
                label={playLabel}
                aria-describedby={reducedBlocked ? "playground-motion-note" : undefined}
                title={reducedBlocked ? "Play sequence (reduced motion is on)" : singleFrameNote || playLabel}
                onClick={() => {
                  if (isPlaying) preview.pause();
                  else preview.play();
                }}
              >
                <Icon name={isPlaying ? "pause" : "play"} />
              </IconButton>
              <IconButton
                variant="ghost"
                size="xs"
                label="Next frame"
                disabled={!preview.nextId}
                onClick={() => preview.navigate(1)}
              >
                <Icon name="next" />
              </IconButton>
              <DockDivider />
              <DockReadout>{readoutText}</DockReadout>
            </Dock>
            <VisuallyHidden className="playground-counter">{progress}</VisuallyHidden>
            <div className="playground-status">
              {error && preview.shownId === selectedId && <div className="playground-notice">Last valid preview</div>}
              <div className="playground-notice ui-error" role="status">{problem}</div>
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
        <aside className="playground-form" aria-label="Inspector">
          <Inspector state={state} frame={draft} diagnostic={error} expanded={expanded}
            settingsPanel={preview.settingsPanel}
            onToggle={section => setExpanded(current => ({ ...current, [section]: !current[section] }))}
            onChange={(value, strategy, coalesceKey) => {
              commitEdit(value, strategy, coalesceKey);
              if (value.settings.autoplay && !state.settings.autoplay) preview.autoplay(false);
            }} />
          <div className="pg-inspector-footer">
            <CopyCodeButton state={state} art={preview.accepted} onNotice={notifyExport} />
          </div>
        </aside>
      </Panel>
      <span className="pg-export-notice" role="status">{exportNotice?.message ?? ""}</span>
      <Modal
        opened={pendingStarter !== null}
        onClose={() => setPendingStarter(null)}
        onExitTransitionEnd={() => document.getElementById("playground-starters")?.focus({ preventScroll: true })}
        title="Replace sequence"
        returnFocus={false}
        classNames={{ content: "ui-popup" }}
        centered
      >
        <p>Load the starter example? Your current frames will be replaced.</p>
        <div className="playground-confirm">
          <Button variant="secondary" size="sm" data-autofocus onClick={() => setPendingStarter(null)}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={() => pendingStarter && loadStarter(pendingStarter)}>
            Replace sequence
          </Button>
        </div>
      </Modal>
    </div>
  );
}
