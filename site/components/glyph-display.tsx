"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@mantine/core";
import {
  mountDisplay,
  prepareFrames,
  prepareImageFrames,
  prepareTextFrame,
  type DisplayController,
  type GlyphFrame,
} from "nanodes";
import { shapes } from "@/lib/content";

export type Mode = "text" | "svg" | "composed";
interface Props {
  mode?: Mode;
  text?: string;
  shape?: string;
  autoplay?: boolean;
  transition?: "shimmer" | "none";
  hero?: boolean;
}

let svgFrames: GlyphFrame[] | undefined;
let composedFrames: GlyphFrame[] | undefined;

const fallback = prepareTextFrame("NANODES", { columns: 30, align: "center" });

function content(mode: Mode, text: string, shape: string): GlyphFrame[] {
  if (mode !== "text") {
    const frames =
      mode === "composed"
        ? (composedFrames ??= prepareImageFrames(shapes))
        : (svgFrames ??= prepareFrames(
            shapes.map((item) => ({
              label: item.name,
              color: item.color,
              nodes: [{ type: "svg", path: item.svg }],
            })),
            { columns: 38 },
          ));
    return shape === "all"
      ? frames
      : frames.filter((_, index) => shapes[index].id === shape);
  }
  return prepareFrames(
    [text, "CREATE", "NANODES"].map((label) => ({
      label,
      color: "#a8c2ff",
      nodes: [{ type: "text", text: label, align: "center", wrap: true }],
    })),
    { columns: 52 },
  );
}

export function GlyphDisplay({
  mode = "composed",
  text = "HELLO WORLD",
  shape = "all",
  autoplay = false,
  transition = "shimmer",
  hero = false,
}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const instance = useRef<DisplayController | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const playback = useRef({ autoplay, transition });

  useEffect(() => {
    playback.current.autoplay = autoplay;
    if (autoplay) instance.current?.play();
    else instance.current?.pause();
  }, [autoplay]);

  useEffect(() => {
    playback.current.transition = transition;
    instance.current?.setTransition(transition);
  }, [transition]);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let display: DisplayController;
    try {
      display = mountDisplay(element, content(mode, text, shape), {
        variant: mode === "text" ? "text" : "image",
        autoplay: playback.current.autoplay,
        transition: playback.current.transition,
      });
      instance.current = display;
      setReady(true);
      setError("");
    } catch (error) {
      setReady(false);
      setError(
        error instanceof Error ? error.message : "The preview could not be rendered.",
      );
      return;
    }
    return () => {
      display.destroy();
      instance.current = null;
    };
  }, [mode, text, shape]);

  const count = mode === "text" || shape === "all" ? 3 : 1;
  return (
    <div className={`glyph-renderer ${hero ? "glyph-hero" : ""}`}>
      <div className="glyph-surface">
        <div ref={host} className="glyph-host" />
        {!ready && !error && (
          <pre className="glyph-fallback" aria-hidden="true">{fallback}</pre>
        )}
        {error && <p className="preview-error" role="status">{error}</p>}
        {!hero && (
          <div className="glyph-controls">
            {count > 1 && (
              <Button
                className="glyph-next"
                variant="subtle"
                size="sm"
                type="button"
                onClick={() => instance.current?.next()}
                disabled={!ready}
                aria-label="Show next playground item"
                rightSection={
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M5 12h14m-5-5 5 5-5 5" />
                  </svg>
                }
              >
                Next
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
