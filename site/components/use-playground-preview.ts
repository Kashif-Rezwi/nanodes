"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { mountDisplay, type DisplayController, type DisplayOptions, type GlyphFrame } from "nanodes";
import { preparePlaygroundFrame, type FrameDraft } from "@/lib/playground";

export type PreviewTransition = NonNullable<DisplayOptions["transition"]>;
type Playback = "idle" | "playing" | "paused" | "finished";
type PreparedFrame = { id: string; frame: GlyphFrame };
type Validation = { drafts: readonly FrameDraft[]; errors: ReadonlyMap<string, string>; message?: string };

const frameDelay = 900;
const editDelay = 150;

export function usePlaygroundPreview(
  drafts: readonly FrameDraft[],
  selectedId: string | null,
  transition: PreviewTransition,
  loop: boolean,
) {
  const host = useRef<HTMLDivElement>(null);
  const mounted = useRef<{ display: DisplayController; frames: PreparedFrame[] } | null>(null);
  const cache = useRef(new WeakMap<FrameDraft, ReturnType<typeof preparePlaygroundFrame>>());
  const checked = useRef<Validation | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const [validation, setValidation] = useState<Validation | null>(null);
  const [shownId, setShownId] = useState<string | null>(null);
  const [playback, setPlayback] = useState<Playback>("idle");

  function present(id: string | null, effect: PreviewTransition = "none") {
    const current = mounted.current;
    const index = current?.frames.findIndex((entry) => entry.id === id) ?? -1;
    if (!current || index === -1) {
      setShownId(null);
      return;
    }
    current.display.setTransition(effect);
    current.display.show(index);
    setShownId(id);
  }

  function syncDrafts() {
    const element = host.current;
    if (!element || checked.current?.drafts === drafts) return;
    const errors = new Map<string, string>();
    const result: Validation = { drafts, errors };

    try {
      const previous = mounted.current?.frames ?? [];
      const lastValid = new Map(previous.map(({ id, frame }) => [id, frame]));
      const frames: PreparedFrame[] = [];
      for (const draft of drafts) {
        let prepared = cache.current.get(draft);
        if (!prepared) {
          prepared = preparePlaygroundFrame(draft);
          cache.current.set(draft, prepared);
        }
        if ("error" in prepared) errors.set(draft.id, prepared.error);
        const frame = "frame" in prepared ? prepared.frame : lastValid.get(draft.id);
        if (frame) frames.push({ id: draft.id, frame });
      }

      const unchanged = frames.length === previous.length && frames.every(({ id, frame }, index) => {
        const old = previous[index];
        return id === old.id && frame.ascii === old.frame.ascii
          && frame.label === old.frame.label && frame.color === old.frame.color;
      });
      if (!unchanged) {
        // Keep the accepted artwork mounted until the next display is ready.
        const display = frames.length ? mountDisplay(element, frames.map(({ frame }) => frame), {
          autoplay: false,
          advanceOnClick: false,
          pauseOnHover: false,
          transition: "none",
        }) : null;
        mounted.current?.display.destroy();
        mounted.current = display ? { display, frames } : null;
      }
      present(selectedId);
    } catch {
      result.message = "The preview could not render. Edit a frame to try again.";
    }

    checked.current = result;
    setValidation(result);
  }

  function stopTimer() {
    window.clearTimeout(timer.current);
    timer.current = undefined;
  }

  function inspect(id: string | null) {
    stopTimer();
    setPlayback("idle");
    present(id);
  }

  function pause() {
    stopTimer();
    mounted.current?.display.setTransition("none");
    setPlayback("paused");
  }

  function play() {
    syncDrafts();
    const result = checked.current;
    if (result?.drafts !== drafts || result.message || result.errors.size || drafts.length < 2) return;
    if (playback !== "paused") present(drafts[0].id);
    setPlayback("playing");
  }

  const sync = useEffectEvent(syncDrafts);
  useEffect(() => {
    if (checked.current === null) {
      sync();
      return;
    }
    const debounce = window.setTimeout(() => sync(), editDelay);
    return () => window.clearTimeout(debounce);
  }, [drafts]);

  const advance = useEffectEvent(() => {
    const index = drafts.findIndex(({ id }) => id === shownId);
    if (index === drafts.length - 1 && !loop) {
      setPlayback("finished");
      return;
    }
    present(drafts[(index + 1) % drafts.length].id, transition);
  });

  useEffect(() => {
    if (playback !== "playing" || shownId === null) return;
    timer.current = window.setTimeout(() => advance(), frameDelay);
    return stopTimer;
  }, [playback, shownId]);

  const pauseIfHidden = useEffectEvent(() => {
    if (document.hidden && playback === "playing") pause();
  });

  useEffect(() => {
    document.addEventListener("visibilitychange", pauseIfHidden);
    return () => {
      document.removeEventListener("visibilitychange", pauseIfHidden);
      mounted.current?.display.destroy();
      mounted.current = null;
      checked.current = null;
    };
  }, []);

  return {
    host,
    shownId,
    playback,
    validation: validation?.drafts === drafts ? validation : null,
    loading: validation === null,
    inspect,
    play,
    pause,
    setTransition(value: PreviewTransition) {
      mounted.current?.display.setTransition(value);
    },
  };
}
