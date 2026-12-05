"use client";

import { useEffect, useRef, useState } from "react";
import { mountDisplay, prepareImageFrames, prepareTextFrame, type GlyphFrame } from "nanodes";
import { shapes } from "@/lib/content";

let frames: GlyphFrame[] | undefined;
const fallback = prepareTextFrame("NANODES", { columns: 30, align: "center" });

export function GlyphDisplay() {
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    try {
      const display = mountDisplay(element, (frames ??= prepareImageFrames(shapes)), { autoplay: false });
      setReady(true);
      setError("");
      return () => display.destroy();
    } catch (error) {
      setReady(false);
      setError(error instanceof Error ? error.message : "The preview could not be rendered.");
    }
  }, []);

  return (
    <div className="glyph-renderer glyph-hero">
      <div className="glyph-surface">
        <div ref={host} className="glyph-host" />
        {!ready && !error && (
          <pre className="glyph-fallback" aria-hidden="true">{fallback}</pre>
        )}
        {error && <p className="preview-error" role="status">{error}</p>}
      </div>
    </div>
  );
}
