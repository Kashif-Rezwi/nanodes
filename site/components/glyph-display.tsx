"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useReducedMotion } from "@mantine/hooks";
import {
  mountDisplay,
  prepareImageFrames,
  prepareTextFrame,
  type DisplayController,
  type GlyphFrame,
} from "nanodes";
import { Dock, DockDivider, DockReadout, Icon, IconButton } from "@/components/ui";
import { shapes } from "@/lib/content";

let cachedFrames: GlyphFrame[] | undefined;
const fallback = prepareTextFrame("NANODES", { columns: 30, align: "center" });
const HERO_INTERVAL_MS = 3200;

interface MountedSpecimen {
  display: DisplayController;
  glyph: HTMLElement;
  frames: readonly GlyphFrame[];
}

export function GlyphDisplay() {
  const host = useRef<HTMLDivElement>(null);
  const mounted = useRef<MountedSpecimen | null>(null);
  const indexRef = useRef(0);
  const spaceTarget = useRef<EventTarget | null>(null);
  const reduced = Boolean(useReducedMotion());
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const isPlaying = playing && !reduced;
  const [hovered, setHovered] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [offscreen, setOffscreen] = useState(false);

  function showFrame(nextIndex: number) {
    const current = mounted.current;
    if (!current) return;
    const normalized = (nextIndex + current.frames.length) % current.frames.length;
    indexRef.current = normalized;
    current.display.show(normalized);
    current.glyph.setAttribute(
      "aria-label",
      `${current.frames[normalized].label}. Show next item`,
    );
    setIndex(normalized);
  }

  function stepBy(offset: -1 | 1) {
    setPlaying(false);
    showFrame(indexRef.current + offset);
  }

  function togglePlay() {
    if (reduced) return;
    if (playing) {
      setPlaying(false);
      return;
    }
    showFrame(indexRef.current + 1);
    setPlaying(true);
  }

  const activateGlyph = useEffectEvent(() => {
    showFrame(indexRef.current + 1);
  });

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    try {
      const prepared = (cachedFrames ??= prepareImageFrames(shapes));
      const display = mountDisplay(element, prepared, {
        autoplay: false,
        advanceOnClick: false,
        pauseOnHover: false,
        branding: false,
      });
      const glyph = element.querySelector<HTMLElement>(".nanodes-glyph");
      if (!glyph) {
        display.destroy();
        throw new Error("The preview could not be rendered.");
      }
      glyph.tabIndex = 0;
      glyph.setAttribute("role", "button");
      glyph.setAttribute("aria-label", `${prepared[0].label}. Show next item`);
      mounted.current = { display, glyph, frames: prepared };
      indexRef.current = 0;
      setIndex(0);
      setReady(true);
      setError("");

      const isGlyph = (target: EventTarget | null) =>
        target instanceof Node && Boolean(mounted.current?.glyph.contains(target));

      function onClick(event: MouseEvent) {
        if (isGlyph(event.target)) {
          event.preventDefault();
          activateGlyph();
        }
      }
      function onKeyDown(event: KeyboardEvent) {
        if (!isGlyph(event.target) || !["Enter", " "].includes(event.key)) return;
        event.preventDefault();
        if (event.repeat) return;
        if (event.key === "Enter") activateGlyph();
        else spaceTarget.current = event.target;
      }
      function onKeyUp(event: KeyboardEvent) {
        if (event.key !== " " || !spaceTarget.current) return;
        const matched = spaceTarget.current === event.target && isGlyph(event.target);
        spaceTarget.current = null;
        event.preventDefault();
        if (matched) activateGlyph();
      }
      function onPointerOver(event: PointerEvent) {
        if (event.pointerType !== "touch") setHovered(isGlyph(event.target));
      }
      function onPointerOut(event: PointerEvent) {
        if (
          event.pointerType !== "touch"
          && isGlyph(event.target)
          && !isGlyph(event.relatedTarget)
        ) {
          setHovered(false);
        }
      }
      function onFocusOut() {
        spaceTarget.current = null;
      }
      function onVisibility() {
        setHidden(document.hidden);
        if (document.hidden) spaceTarget.current = null;
      }

      const listeners = new AbortController();
      const opts = { signal: listeners.signal };
      element.addEventListener("click", onClick, opts);
      element.addEventListener("keydown", onKeyDown, opts);
      element.addEventListener("keyup", onKeyUp, opts);
      element.addEventListener("pointerover", onPointerOver, opts);
      element.addEventListener("pointerout", onPointerOut, opts);
      element.addEventListener("focusout", onFocusOut, opts);
      document.addEventListener("visibilitychange", onVisibility, opts);
      onVisibility();

      const observer =
        typeof IntersectionObserver === "undefined"
          ? null
          : new IntersectionObserver(([entry]) => setOffscreen(!entry.isIntersecting));
      observer?.observe(element);

      return () => {
        listeners.abort();
        observer?.disconnect();
        display.destroy();
        mounted.current = null;
      };
    } catch (caught) {
      setReady(false);
      setError(
        caught instanceof Error ? caught.message : "The preview could not be rendered.",
      );
    }
  }, []);

  const advanceTimer = useEffectEvent(() => {
    showFrame(indexRef.current + 1);
  });

  useEffect(() => {
    if (!ready || !isPlaying || hidden || offscreen || hovered) return;
    const timer = window.setTimeout(advanceTimer, HERO_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [ready, isPlaying, index, hidden, offscreen, hovered]);

  const readout = `${String(index + 1).padStart(2, "0")} / ${String(shapes.length).padStart(2, "0")}`;

  return (
    <div className="glyph-renderer glyph-hero">
      <div className="glyph-surface">
        <div ref={host} className="glyph-host" />
        {!ready && !error && (
          <pre className="glyph-fallback" aria-hidden="true">
            {fallback}
          </pre>
        )}
        {error && (
          <p className="preview-error" role="status">
            {error}
          </p>
        )}
      </div>
      <div className="hero-specimen-controls">
        {ready && !error && (
          <Dock label="Hero specimen controls" className="hero-dock">
            <IconButton
              variant="ghost"
              size="xs"
              label="Previous specimen"
              onClick={() => stepBy(-1)}
            >
              <Icon name="previous" />
            </IconButton>
            <IconButton
              variant="ghost"
              size="xs"
              className="hero-dock-play"
              data-playing={isPlaying || undefined}
              disabled={reduced}
              label={isPlaying ? "Pause specimen" : "Play specimen"}
              aria-describedby={reduced ? "hero-motion-note" : undefined}
              title={
                reduced
                  ? "Play specimen (reduced motion is on)"
                    : isPlaying
                    ? "Pause specimen"
                    : "Play specimen"
              }
              onClick={togglePlay}
            >
              <Icon name={isPlaying ? "pause" : "play"} />
            </IconButton>
            <IconButton
              variant="ghost"
              size="xs"
              label="Next specimen"
              onClick={() => stepBy(1)}
            >
              <Icon name="next" />
            </IconButton>
            <DockDivider />
            <DockReadout>{readout}</DockReadout>
          </Dock>
        )}
        {!error && (
          <p id="hero-motion-note" className="hero-motion-note" data-ready={ready || undefined}>
            Reduced motion is on — use Previous or Next to step.
          </p>
        )}
      </div>
    </div>
  );
}
