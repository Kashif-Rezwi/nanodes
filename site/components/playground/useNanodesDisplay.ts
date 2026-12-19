import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { mountDisplay, type DisplayController } from "nanodes";
import { prepareSequence, type Artwork, type PreviewCache } from "@/lib/playground";
import type { Diagnostic, EditorState, Settings } from "@/lib/playground/types";
import { frameControl, useFrameInteraction } from "./useFrameInteraction";

type Playback = "idle" | "playing" | "paused" | "finished" | "restarting";
type Transition = Settings["transition"];
type PlaybackHold = "hover" | "control" | "raster" | "preparation" | "visibility";
interface Mounted {
  display: DisplayController;
  glyph: HTMLElement;
  art: Artwork[];
  shownId: string | null;
}
interface Validation { revision: number; art?: readonly Artwork[]; errors: ReadonlyMap<string, Diagnostic>; failure?: string }

export function useNanodesDisplay(state: EditorState, revision: number, reduced: boolean, rasterLoading: boolean, select: (id: string | null) => void) {
  const { drafts, selectedId, settings } = state;
  const host = useRef<HTMLDivElement>(null);
  const settingsPanel = useRef<HTMLDivElement>(null);
  const interactionRoot = useRef<HTMLDivElement>(null);
  const frameInteraction = useFrameInteraction(interactionRoot);
  const frameFocus = useRef<{ control: string; target: HTMLElement; header?: HTMLElement | null } | null>(null);
  const mounted = useRef<Mounted | null>(null);
  const cache = useRef<PreviewCache>({
    columns: 0, rows: "auto", items: new WeakMap(), rasterItems: new WeakMap(), accepted: new Map(),
  });
  const [validation, setValidation] = useState<Validation | null>(null);
  const [shownId, setShownId] = useState<string | null>(null);
  const [playback, setPlayback] = useState<Playback>(settings.autoplay && drafts.length > 1 ? "playing" : "idle");
  const [offscreen, setOffscreen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [hovered, setHovered] = useState(false);
  const firstMount = useRef(true);
  const spaceTarget = useRef<EventTarget | null>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const accepted = validation?.revision === revision && !validation.errors.size && validation.art?.length === drafts.length
    ? validation.art : undefined;
  const canPlay = Boolean(accepted) && drafts.length > 1 && !reduced && !rasterLoading;
  const selectedIndex = drafts.findIndex(frame => frame.id === selectedId);

  function adjacentId(offset: -1 | 1) {
    if (selectedIndex < 0 || drafts.length < 2) return;
    const index = selectedIndex + offset;
    const target = settings.loop ? (index + drafts.length) % drafts.length : index;
    return drafts[target]?.id;
  }

  const previousId = adjacentId(-1);
  const nextId = adjacentId(1);

  function present(id: string | null, transition: Transition) {
    const current = mounted.current;
    const index = current?.art.findIndex(entry => entry.id === id) ?? -1;
    if (current && index >= 0) {
      current.display.setTransition(reduced ? "none" : transition);
      current.display.show(index);
      current.shownId = id;
      syncControl();
      setShownId(id);
    } else {
      if (current) current.shownId = null;
      setHovered(false);
      setShownId(null);
    }
  }

  function stop() {
    setPlayback("idle");
  }
  function inspect(id: string | null, transition: Transition = "none") {
    stop();
    present(id, transition);
    select(id);
  }
  function navigate(offset: -1 | 1) {
    const id = offset === -1 ? previousId : nextId;
    if (id) inspect(id, settings.transition);
  }

  const rebuild = useEffectEvent(() => {
    const element = host.current;
    if (!element) return;
    const { duration, variant, branding } = settings;
    const restoreFocus = mounted.current?.glyph === document.activeElement;
    mounted.current?.display.destroy();
    mounted.current = null;
    spaceTarget.current = null;
    let errors: ReadonlyMap<string, Diagnostic> = new Map();
    try {
      const prepared = prepareSequence(drafts, settings, cache.current);
      const { art } = prepared;
      errors = prepared.errors;
      if (art.length) {
        const display = mountDisplay(element, art.map(entry => entry.frame), {
          autoplay: false, advanceOnClick: false, pauseOnHover: false,
          duration, variant, branding, transition: "none",
        });
        const glyph = element.querySelector<HTMLElement>(".nanodes-glyph");
        if (!glyph) {
          display.destroy();
          throw new Error("Preview could not render.");
        }
        mounted.current = { display, glyph, art, shownId: null };
      }
      present(selectedId, "none");
      const position = pointer.current;
      const target = position && document.elementFromPoint(position.x, position.y);
      setHovered(Boolean(target && mounted.current?.shownId && mounted.current.glyph.contains(target)));
      if (restoreFocus && mounted.current?.glyph.tabIndex === 0) mounted.current.glyph.focus({ preventScroll: true });
      setValidation({ revision, errors, art });
    } catch (error) {
      mounted.current?.display.destroy();
      mounted.current = null;
      setHovered(false);
      setShownId(null);
      setValidation({ revision, errors, failure: error instanceof Error ? error.message : "Preview could not render." });
    }
  });

  useEffect(() => {
    if (firstMount.current) { firstMount.current = false; rebuild(); return; }
    const timer = window.setTimeout(rebuild, 80);
    return () => window.clearTimeout(timer);
  }, [revision]);

  function syncControl() {
    const current = mounted.current;
    if (!current) return;
    const frame = current.art.find(entry => entry.id === current.shownId);
    const interactive = settings.advanceOnClick && drafts.length > 1;
    const atEnd = !settings.loop && current.shownId === drafts.at(-1)?.id;
    current.glyph.setAttribute("role", interactive ? "button" : "img");
    if (interactive) current.glyph.tabIndex = 0;
    else current.glyph.removeAttribute("tabindex");
    if (interactive && atEnd) current.glyph.setAttribute("aria-disabled", "true");
    else current.glyph.removeAttribute("aria-disabled");
    if (frame) current.glyph.setAttribute("aria-label", frame.frame.label + (interactive ? ". Next frame" : ""));
  }

  const reflectSelection = useEffectEvent(() => {
    if (mounted.current?.shownId !== selectedId) present(selectedId, "none");
    else syncControl();
    const frame = drafts[selectedIndex];
    const element = host.current;
    if (element && frame) element.style.setProperty("--nanodes-color", frame.color);
    element?.style.setProperty("--nanodes-font-size", settings.glyphSize + "px");
    element?.style.setProperty("--nanodes-glow-radius", settings.glowRadius + "px");
  });
  useLayoutEffect(() => {
    reflectSelection();
  }, [selectedId, drafts, settings, validation]);

  useLayoutEffect(() => {
    const previous = frameFocus.current;
    frameFocus.current = null;
    if (!previous || document.activeElement !== document.body) return;
    const { control, target, header } = previous;
    const replacement = settingsPanel.current?.querySelector<HTMLElement>(`[data-frame-control="${CSS.escape(control)}"]`);
    let next: HTMLElement | null | undefined;
    if (replacement?.matches("button")) next = replacement;
    else if (target.id) next = replacement?.querySelector<HTMLElement>(`#${CSS.escape(target.id)}`);
    else if (target.matches('input[type="radio"]')) next = replacement?.querySelector<HTMLElement>('input[type="radio"]:checked');
    else if (target.matches('button[aria-pressed][tabindex]')) next = replacement?.querySelector<HTMLElement>('button[aria-pressed][tabindex="0"]');
    else {
      const label = target.getAttribute("aria-label");
      if (replacement && label) next = Array.from(replacement.querySelectorAll<HTMLElement>("[aria-label]"))
        .find(node => node.getAttribute("aria-label") === label);
    }
    (next ?? header)?.focus({ preventScroll: true });
  }, [selectedId]);

  useEffect(() => {
    mounted.current?.display.setTransition(reduced ? "none" : settings.transition);
  }, [settings.transition, reduced]);

  const step = useEffectEvent(() => {
    if (!nextId) return;
    present(nextId, settings.transition);
    select(nextId);
  });
  const activate = useEffectEvent(() => { if (settings.advanceOnClick) step(); });
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const isGlyph = (target: EventTarget | null) => target instanceof Node && !!mounted.current?.glyph.contains(target);
    function click(event: MouseEvent) { if (isGlyph(event.target)) activate(); }
    function keydown(event: KeyboardEvent) {
      if (!isGlyph(event.target) || mounted.current?.glyph.tabIndex !== 0 || !["Enter", " "].includes(event.key)) return;
      event.preventDefault();
      if (event.repeat) return;
      if (event.key === "Enter") activate();
      else spaceTarget.current = event.target;
    }
    function keyup(event: KeyboardEvent) {
      if (event.key !== " " || !spaceTarget.current) return;
      const match = spaceTarget.current === event.target && isGlyph(event.target);
      spaceTarget.current = null;
      event.preventDefault();
      if (match) activate();
    }
    function visibility() { setHidden(document.hidden); if (document.hidden) spaceTarget.current = null; }
    function trackPointer(event: PointerEvent) {
      if (event.pointerType === "touch") return;
      pointer.current = { x: event.clientX, y: event.clientY };
      setHovered(isGlyph(event.target));
    }
    function exit(event: PointerEvent) {
      if (event.pointerType !== "touch" && isGlyph(event.target) && !isGlyph(event.relatedTarget)) setHovered(false);
    }
    function leaveHost(event: PointerEvent) {
      if (event.pointerType === "touch") return;
      pointer.current = null;
      setHovered(false);
    }
    function blur() { spaceTarget.current = null; }
    const listeners = new AbortController();
    const opts = { signal: listeners.signal };
    element.addEventListener("click", click, opts);
    element.addEventListener("keydown", keydown, opts);
    element.addEventListener("keyup", keyup, opts);
    element.addEventListener("pointerover", trackPointer, opts);
    element.addEventListener("pointermove", trackPointer, opts);
    element.addEventListener("pointerout", exit, opts);
    element.addEventListener("pointerleave", leaveHost, opts);
    element.addEventListener("pointercancel", leaveHost, opts);
    element.addEventListener("focusout", blur, opts);
    document.addEventListener("visibilitychange", visibility, opts);
    visibility();
    const observer = typeof IntersectionObserver === "undefined" ? null :
      new IntersectionObserver(([entry]) => setOffscreen(!entry.isIntersecting));
    observer?.observe(element);
    return () => {
      listeners.abort();
      observer?.disconnect();
      mounted.current?.display.destroy();
      mounted.current = null;
      firstMount.current = true;
    };
  }, []);

  function restartSequence() {
    present(drafts[0].id, settings.transition);
    select(drafts[0].id);
    setPlayback("playing");
  }
  const playbackReady = canPlay && !hidden && !offscreen && !hovered;
  function play() {
    if (drafts.length < 2) return;
    if (playback === "finished" || !nextId) {
      // Keep the current frame while validation or another playback hold prevents a replay.
      if (playbackReady && !frameInteraction.activeNow.current) restartSequence();
      else setPlayback("restarting");
    } else setPlayback("playing");
  }
  const finishing = playback === "playing" && canPlay && !settings.loop && selectedIndex === drafts.length - 1;
  useEffect(() => {
    if (!finishing) return;
    const duration = settings.transition === "none" ? 0 : settings.duration;
    // Count from a paint so the final morph has started. Finish on a paint at or after both deadlines.
    let timer: number | undefined;
    let frame = window.requestAnimationFrame(() => {
      timer = window.setTimeout(() => {
        frame = window.requestAnimationFrame(() => setPlayback("finished"));
      }, Math.max(settings.interval, duration));
    });
    return () => {
      window.clearTimeout(timer);
      window.cancelAnimationFrame(frame);
    };
  }, [finishing, settings.transition, settings.duration, settings.interval]);

  const restarting = playback === "restarting";
  const requested = playback === "playing" || restarting;
  const canAdvance = requested && playbackReady && !frameInteraction.active && Boolean(nextId || restarting);
  const advanceAutomatically = useEffectEvent((scheduledRevision: number) => {
    // A completed press can invalidate the timer before its deferred release paint.
    if (!canAdvance || frameInteraction.activeNow.current || scheduledRevision !== frameInteraction.revisionNow.current) return;
    const target = document.activeElement;
    const control = frameControl(settingsPanel.current, target);
    if (control?.dataset.frameControl && target instanceof HTMLElement) frameFocus.current = {
      control: control.dataset.frameControl, target, header: control.closest(".ui-section")?.querySelector<HTMLElement>("h3 button"),
    };
    if (restarting) restartSequence();
    else step();
  });
  useEffect(() => {
    if (!canAdvance) return;
    const timer = window.setTimeout(advanceAutomatically, restarting ? 0 : settings.interval, frameInteraction.revision);
    return () => window.clearTimeout(timer);
  }, [canAdvance, restarting, nextId, selectedId, settings.interval, drafts, frameInteraction.revision]);

  let hold: PlaybackHold | undefined;
  if (requested && !reduced) {
    if (rasterLoading) hold = "raster";
    else if (!accepted) hold = "preparation";
    else if (hidden || offscreen) hold = "visibility";
    else if (nextId || restarting) {
      if (hovered) hold = "hover";
      else if (frameInteraction.active) hold = "control";
    }
  }
  return {
    host, validation, accepted, shownId, playback: reduced && requested ? "idle" as const : restarting ? "playing" as const : playback,
    hold, canPlay, previousId, nextId, settingsPanel, interactionRoot,
    inspect, navigate, play, pause: () => setPlayback("paused"), stop,
    startSequence: () => setPlayback("playing"),
  };
}
