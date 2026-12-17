import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { mountDisplay, type DisplayController } from "nanodes";
import { prepareSequence, type Artwork, type PreviewCache } from "@/lib/playground";
import type { Diagnostic, EditorState, Settings } from "@/lib/playground/types";

type Playback = "idle" | "playing" | "paused" | "finished";
type Transition = Settings["transition"];
interface Mounted {
  display: DisplayController;
  glyph: HTMLElement;
  art: Artwork[];
  shownId: string | null;
}
interface Validation { revision: number; art?: readonly Artwork[]; errors: ReadonlyMap<string, Diagnostic>; failure?: string }

export function useNanodesDisplay(state: EditorState, revision: number, reduced: boolean, select: (id: string | null) => void) {
  const { drafts, selectedId, settings } = state;
  const host = useRef<HTMLDivElement>(null);
  const settingsPanel = useRef<HTMLDivElement>(null);
  const mounted = useRef<Mounted | null>(null);
  const cache = useRef<PreviewCache>({
    columns: 0, rows: "auto", items: new WeakMap(), rasterItems: new WeakMap(), accepted: new Map(),
  });
  const [validation, setValidation] = useState<Validation | null>(null);
  const [shownId, setShownId] = useState<string | null>(null);
  const [playback, setPlayback] = useState<Playback>("idle");
  const [offscreen, setOffscreen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [hovered, setHovered] = useState(false);
  const firstMount = useRef(true);
  const autoplayOnMount = useRef(settings.autoplay);
  const spaceTarget = useRef<EventTarget | null>(null);
  const accepted = validation?.revision === revision && !validation.errors.size && validation.art?.length === drafts.length
    ? validation.art : undefined;
  const canPlay = Boolean(accepted) && drafts.length > 1 && !reduced;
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
    autoplayOnMount.current = false;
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
      if (restoreFocus && mounted.current?.glyph.tabIndex === 0) mounted.current.glyph.focus({ preventScroll: true });
      setValidation({ revision, errors, art });
      if (autoplayOnMount.current && settings.autoplay && !errors.size && art.length > 1) {
        setPlayback("playing");
      }
    } catch (error) {
      mounted.current?.display.destroy();
      mounted.current = null;
      setHovered(false);
      setShownId(null);
      setValidation({ revision, errors, failure: error instanceof Error ? error.message : "Preview could not render." });
    }
    autoplayOnMount.current = false;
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
    function enter(event: PointerEvent) { if (event.pointerType !== "touch") setHovered(isGlyph(event.target)); }
    function exit(event: PointerEvent) {
      if (event.pointerType !== "touch" && isGlyph(event.target) && !isGlyph(event.relatedTarget)) setHovered(false);
    }
    function blur() { spaceTarget.current = null; }
    const listeners = new AbortController();
    const opts = { signal: listeners.signal };
    element.addEventListener("click", click, opts);
    element.addEventListener("keydown", keydown, opts);
    element.addEventListener("keyup", keyup, opts);
    element.addEventListener("pointerover", enter, opts);
    element.addEventListener("pointerout", exit, opts);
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

  function play() {
    if (!canPlay) return;
    if (playback === "finished" || !nextId) {
      present(drafts[0].id, settings.transition);
      select(drafts[0].id);
    }
    setPlayback("playing");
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

  useEffect(() => {
    if (playback !== "playing" || !canPlay || !nextId || hidden || offscreen || hovered) return;
    const panel = settingsPanel.current;
    const holdsPlayback = (target: EventTarget | null) =>
      Boolean(panel && target instanceof HTMLElement && panel.contains(target) && target.id !== "pg-transition");
    let timer: number | undefined;
    const stopTimer = () => {
      window.clearTimeout(timer);
      timer = undefined;
    };
    const startTimer = () => {
      stopTimer();
      timer = window.setTimeout(() => {
        if (!holdsPlayback(document.activeElement)) step();
      }, settings.interval);
    };
    function enterSettings(event: FocusEvent) {
      if (holdsPlayback(event.target)) stopTimer();
      else if (timer === undefined) startTimer();
    }
    function leaveSettings(event: FocusEvent) {
      if (!holdsPlayback(event.relatedTarget) && timer === undefined) startTimer();
    }
    panel?.addEventListener("focusin", enterSettings);
    panel?.addEventListener("focusout", leaveSettings);
    if (!holdsPlayback(document.activeElement)) startTimer();
    return () => {
      stopTimer();
      panel?.removeEventListener("focusin", enterSettings);
      panel?.removeEventListener("focusout", leaveSettings);
    };
  }, [playback, canPlay, nextId, selectedId, settings.interval, hidden, offscreen, hovered]);

  function autoplay(afterMount: boolean) {
    if (afterMount || validation?.revision !== revision) autoplayOnMount.current = true;
    else play();
  }
  const holding = playback === "playing" && canPlay && !!nextId && hovered;
  return {
    host, validation, accepted, shownId, playback: reduced && playback === "playing" ? "idle" as const : playback,
    holding, canPlay, previousId, nextId, settingsPanel,
    inspect, navigate, play, pause: () => setPlayback("paused"), stop, autoplay,
  };
}
