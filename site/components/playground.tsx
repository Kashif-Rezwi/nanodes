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
  type FrameDraft,
  type FrameMode,
  type Settings,
  type StarterId,
  type UpdateStrategy,
  usesRaster,
} from "@/lib/playground/types";
import { decodeRaster, type RasterImage } from "@/lib/playground/raster";
import type { GalleryExample } from "@/lib/playground/gallery";
import { editorHistoryReducer, historyCommand } from "@/lib/playground-history";
import { CopyCodeButton, DownloadFrameButton } from "./playground/ExportActions";
import { Inspector } from "./playground/Inspector";
import { useNanodesDisplay } from "./playground/useNanodesDisplay";
import { PlaygroundFrames, StarterExamples } from "./playground-frames";
import { UseCaseGallery } from "./use-case-gallery";

const fallbackText = frameName(defaultExample.frames[0]);
const fallback = prepareTextFrame(fallbackText, { columns: defaults.columns, align: "center" });

function sameSettings(left: Settings, right: Settings) {
  return (Object.keys(defaults) as (keyof Settings)[]).every(key => left[key] === right[key]);
}

export function Playground() {
  const [history, dispatch] = useReducer(editorHistoryReducer, {
    past: [], future: [], mountRevision: 0,
    present: { drafts: defaultExample.frames, selectedId: defaultExample.frames[0].id, activeId: defaultExample.id, settings: defaults },
  });
  const state = history.present;
  const { drafts, selectedId, activeId } = state;
  const [pendingStarter, setPendingStarter] = useState<{ id: StarterId; gallery?: GalleryExample } | null>(null);
  const dialogOrigin = useRef("playground-starters");
  const confirmedGallery = useRef<GalleryExample | null>(null);
  const [expanded, setExpanded] = useState({ frame: true, animation: false, appearance: false, advanced: false });
  const [exportNotice, setExportNotice] = useState<{ id: number; message: string } | null>(null);
  const [feedback, setFeedback] = useState("");
  const [rasterLoading, setRasterLoading] = useState(false);
  const [rasterError, setRasterError] = useState("");
  const rasterRequest = useRef<{ controller: AbortController; frame?: FrameDraft } | null>(null);
  const saturnFrames = useRef<readonly FrameDraft[] | null>(null);
  const nextId = useRef(0);
  const nextFocus = useRef<string | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const preview = useNanodesDisplay(state, history.mountRevision, reduced, rasterLoading, id => {
    cancelRasterImport();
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
  const starterFrames = activeId === "saturn" ? saturnFrames.current
    : starterExamples.find(example => example.id === activeId)?.frames;
  const exportArt = rasterLoading ? undefined : preview.accepted;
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
  const holdNotice = preview.hold ? {
    hover: "Paused while inspecting preview.",
    control: "Paused while using controls.",
    raster: "Playback waiting for image.",
    preparation: "Playback waiting for preview.",
    visibility: "Paused while preview is out of view.",
  }[preview.hold] : "";
  const infoNotice = rasterLoading && !usesRaster(draft) ? "Reading image…"
    : !problem && !reducedBlocked ? (holdNotice || feedback) : "";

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

  useEffect(() => () => rasterRequest.current?.controller.abort(), []);

  useEffect(() => {
    if (nextFocus.current) {
      const target = document.getElementById(nextFocus.current)
        || (selectedId ? document.getElementById(`playground-frame-${selectedId}`) : null)
        || document.querySelector<HTMLElement>('.playground button[aria-label="Add frame"]');
      nextFocus.current = null;
      target?.focus({ preventScroll: true });
      const scrollTarget = target?.id === "playground-title"
        ? document.getElementById("playground") ?? target
        : target;
      scrollTarget?.scrollIntoView({ block: target?.id === "playground-title" ? "start" : "nearest", inline: "nearest", behavior: "instant" });
    }
  }, [state, selectedId]);

  function commitEdit(value: EditorState, strategy: UpdateStrategy, coalesceKey?: string, notice = "") {
    const target = rasterRequest.current?.frame;
    const sequenceOnly = value.drafts === state.drafts && value.selectedId === state.selectedId
      && value.activeId === state.activeId && value.galleryBaseline === state.galleryBaseline;
    if (!sequenceOnly || target?.id !== state.selectedId) cancelRasterImport();
    setFeedback(notice);
    const edit = { strategy, coalesceKey, timestamp: Date.now() };
    dispatch(sequenceOnly
      ? { type: "settings", settings: value.settings, ...edit }
      : { type: "change", value, ...edit });
  }

  function cancelRasterImport() {
    rasterRequest.current?.controller.abort();
    rasterRequest.current = null;
    setRasterLoading(false);
    setRasterError("");
  }

  async function importRaster(
    read: (signal: AbortSignal) => Promise<RasterImage>,
    apply: (raster: RasterImage) => void,
    onError: (message: string) => void,
    frame?: FrameDraft,
  ) {
    cancelRasterImport();
    const request = { controller: new AbortController(), frame };
    rasterRequest.current = request;
    setRasterLoading(true);
    try {
      const raster = await read(request.controller.signal);
      if (!request.controller.signal.aborted && rasterRequest.current === request) apply(raster);
    } catch (error) {
      if (request.controller.signal.aborted) return;
      const message = error instanceof Error ? error.message : "The image could not be opened.";
      onError(message);
    } finally {
      if (rasterRequest.current === request) {
        rasterRequest.current = null;
        setRasterLoading(false);
      }
    }
  }

  function pickRaster(file: File) {
    if (!draft || !usesRaster(draft)) return;
    void importRaster(
      signal => decodeRaster(file, signal),
      raster => {
        setFeedback("");
        dispatch({ type: "raster", frame: draft, raster, timestamp: Date.now() });
      },
      message => setRasterError(draft.raster ? message + " Kept the previous image." : message),
      draft,
    );
  }

  function loadStarter(id: StarterId, gallery?: GalleryExample) {
    const example = starterExamples.find((entry) => entry.id === id);
    if (!example) return;
    setPendingStarter(null);
    preview.stop();
    const resetGalleryBaseline = !gallery
      && state.galleryBaseline !== undefined
      && sameSettings(state.settings, state.galleryBaseline);
    const settings = gallery
      ? { ...defaults, ...gallery.settings }
      : resetGalleryBaseline
        ? defaults
        : state.settings;
    function apply(frames: readonly FrameDraft[]) {
      if (gallery) nextFocus.current = "playground-title";
      commitEdit({
        ...state, drafts: frames, selectedId: frames[0].id, activeId: id, settings,
        galleryBaseline: gallery ? settings : undefined,
      }, "remount");
      if (frames.length > 1 && settings.autoplay) preview.startSequence();
      if (id === "saturn") setExpanded(current => ({ ...current, frame: true }));
    }
    const asset = example.rasterAsset;
    if (!asset) {
      apply(example.frames);
      return;
    }
    if (saturnFrames.current) {
      apply(saturnFrames.current);
      return;
    }
    void importRaster(async signal => {
      const response = await fetch(asset, { signal });
      if (!response.ok) throw new Error("The README banner could not load.");
      return decodeRaster(new File([await response.blob()], "saturn.png"), signal);
    }, raster => {
      saturnFrames.current = example.frames.map(frame => ({ ...frame, raster }));
      apply(saturnFrames.current);
    }, () => notifyExport("The README banner could not load. Try opening it again."));
  }

  function requestStarter(id: StarterId, gallery?: GalleryExample) {
    if (!gallery) cancelRasterImport();
    const clean = starterFrames?.length === frameCount && drafts.every((item, index) => item === starterFrames[index]);
    if (!clean || (gallery && (rasterLoading || !sameSettings(state.settings, state.galleryBaseline ?? defaults)))) {
      dialogOrigin.current = gallery ? `gallery-open-${id}` : "playground-starters";
      setPendingStarter({ id, gallery });
      return;
    }
    if (id !== activeId || (gallery && !sameSettings(state.settings, { ...defaults, ...gallery.settings }))) {
      loadStarter(id, gallery);
    } else if (gallery) {
      const heading = document.getElementById("playground-title");
      heading?.focus({ preventScroll: true });
      (document.getElementById("playground") ?? heading)?.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }

  function confirmStarter() {
    if (!pendingStarter) return;
    if (pendingStarter.gallery) {
      confirmedGallery.current = pendingStarter.gallery;
      setPendingStarter(null);
    } else {
      loadStarter(pendingStarter.id);
    }
  }

  function finishStarterDialog() {
    const gallery = confirmedGallery.current;
    confirmedGallery.current = null;
    document.getElementById(dialogOrigin.current)?.focus({ preventScroll: true });
    if (gallery) loadStarter(gallery.id, gallery);
  }

  function addFrame(mode: FrameMode) {
    if (!canAdd) {
      setFeedback(`Maximum of ${MAX_FRAMES} frames reached.`);
      return;
    }
    const added = createFrame(`custom-${++nextId.current}`, mode);
    setExpanded(current => ({ ...current, frame: true }));
    nextFocus.current = mode === "svg" ? "pg-preset" : "pg-text";
    preview.stop();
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
    preview.stop();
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
    preview.stop();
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
    cancelRasterImport();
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

  const editor = (
    <div className="playground" ref={preview.interactionRoot} data-playback-pending={pendingStarter !== null || undefined}
      onFocus={revealInspectorFocus} onKeyDown={handleHistory} onClickCapture={(event) => {
      // Keep keyboard shortcuts available after Safari pointer interactions.
      const target = event.target;
      if (!(target instanceof Element)) return;
      const control = target.closest<HTMLElement>("button, input, textarea, [role='button']")
        ?? target.closest("label")?.control;
      if (control && event.currentTarget.contains(control)) control.focus({ preventScroll: true });
    }}>
      <div className="playground-heading">
        <div>
          <MetaLabel uppercase className="section-kicker">PLAYGROUND</MetaLabel>
          <h2 id="playground-title" tabIndex={-1}>Compose and preview live.</h2>
        </div>
        <p className="playground-hint">Pick a starter, paste an SVG path, or upload a PNG or JPEG.</p>
      </div>
      <Panel className="playground-layout">
        <div className="playground-timeline">
          <div className="playground-toolbar" data-playback-scope>
            <PlaygroundFrames
              frames={drafts}
              selectedId={selectedId}
              playingId={isPlaying ? preview.shownId : null}
              playbackHeld={Boolean(preview.hold)}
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
                  data-playback-control="press"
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
                  data-playback-control="press"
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
            <DownloadFrameButton state={state} art={exportArt} position={position} onNotice={notifyExport} />
          </div>
          <div className="playground-actions">
            <Dock label="Playback controls" className="playground-dock">
              <IconButton
                variant="ghost"
                size="xs"
                label="Previous frame"
                data-playback-control="press"
                disabled={!preview.previousId}
                onClick={() => preview.navigate(-1)}
              >
                <Icon name="previous" />
              </IconButton>
              <IconButton
                variant="ghost"
                size="xs"
                className="playground-play"
                data-playing={isPlaying || undefined}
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
                data-playback-control="press"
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
                {isPlaying && preview.canPlay && !preview.hold ? "Playing sequence." : preview.playback === "paused" ? "Sequence paused."
                  : preview.playback === "finished" ? "Sequence finished." : ""}
              </VisuallyHidden>
            </div>
          </div>
        </div>
        <aside className="playground-form" aria-label="Inspector" data-playback-scope>
          <Inspector state={state} frame={draft} diagnostic={error} expanded={expanded}
            originalFrame={starterFrames?.find(frame => frame.id === selectedId)}
            settingsPanel={preview.settingsPanel}
            rasterLoading={rasterLoading} rasterError={rasterError} onRasterPick={pickRaster}
            onToggle={section => setExpanded(current => ({ ...current, [section]: !current[section] }))}
            onChange={(value, strategy, coalesceKey) => {
              commitEdit(value, strategy, coalesceKey);
              if (value.settings.autoplay !== state.settings.autoplay) {
                if (value.settings.autoplay) preview.play();
                else preview.stop();
              }
            }} />
          <div className="pg-inspector-footer">
            <CopyCodeButton state={state} art={exportArt} onNotice={notifyExport} />
          </div>
        </aside>
      </Panel>
      <Modal
        opened={pendingStarter !== null}
        onClose={() => setPendingStarter(null)}
        onExitTransitionEnd={finishStarterDialog}
        title="Replace sequence"
        returnFocus={false}
        classNames={{ content: "ui-popup" }}
        centered
      >
        <p>{pendingStarter?.gallery
          ? "Open this example? It will replace your current frames and settings. You can undo this anytime."
          : "Load the starter example? Your current frames will be replaced. You can undo this anytime."}</p>
        <div className="playground-confirm">
          <Button variant="secondary" size="sm" data-autofocus onClick={() => setPendingStarter(null)}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={confirmStarter}>
            Replace sequence
          </Button>
        </div>
      </Modal>
    </div>
  );

  return (
    <>
      <UseCaseGallery onOpen={example => requestStarter(example.id, example)} />
      <section className="section band-deep" id="playground" aria-labelledby="playground-title">
        <div className="container stage-reveal">
          {editor}
        </div>
      </section>
      <span className="pg-export-notice" role="status">{exportNotice?.message ?? ""}</span>
    </>
  );
}
