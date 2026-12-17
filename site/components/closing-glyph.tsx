"use client";

import { useEffect, useRef } from "react";
import { mountDisplay, prepareFrames } from "nanodes";

const closingFrames = prepareFrames(
  [
    { label: "READY", color: "#c5baff", nodes: [{ type: "text", text: "READY" }] },
    { label: "SHIP IT", color: "#a9c8ff", nodes: [{ type: "text", text: "SHIP IT" }] },
    { label: "NANODES", color: "#c5baff", nodes: [{ type: "text", text: "NANODES" }] },
  ],
  { columns: 30, align: "center" },
);

export function ClosingGlyph() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = hostRef.current;
    if (!element) return;
    const controller = mountDisplay(element, closingFrames, {
      variant: "text",
      transition: "dither",
      autoplay: false,
      loop: true,
      advanceOnClick: true,
      branding: false,
    });
    return () => controller.destroy();
  }, []);

  return (
    <div className="closing-glyph-wrap">
      <div className="glyph-renderer closing-glyph-host" ref={hostRef} />
      <span className="closing-glyph-hint" aria-hidden="true">
        Click, tap, or press Enter to morph
      </span>
    </div>
  );
}
