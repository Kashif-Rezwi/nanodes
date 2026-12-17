"use client";

import { useEffect, useRef, useState } from "react";
import { mountDisplay, prepareFrames, type DisplayController, type GlyphFrame } from "nanodes";

const brandFrames: readonly GlyphFrame[] = (() => {
  const [settled] = prepareFrames(
    [{ label: "Nanodes", color: "#c5baff", nodes: [{ type: "text", text: "NANODES" }] }],
    { columns: 29 },
  );
  const blankAscii = settled.ascii
    .split("\n")
    .map(row => " ".repeat(row.length))
    .join("\n");
  return [
    settled,
    {
      label: "Nanodes",
      color: settled.color,
      ascii: blankAscii,
    },
  ];
})();

const PULSE_RETURN_MS = 120;

export function BrandLive({ wordmark }: { wordmark: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<DisplayController | null>(null);
  const timerRef = useRef<number | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const element = hostRef.current;
    if (!element) return;

    const controller = mountDisplay(element, brandFrames, {
      variant: "text",
      transition: "cluster",
      duration: 260,
      autoplay: false,
      loop: false,
      advanceOnClick: false,
      pauseOnHover: false,
      branding: false,
    });
    controllerRef.current = controller;
    setMounted(true);

    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = null;
      controller.destroy();
      controllerRef.current = null;
    };
  }, []);

  function triggerCluster() {
    const controller = controllerRef.current;
    if (!controller || typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    controller.show(1);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      controllerRef.current?.show(0);
    }, PULSE_RETURN_MS);
  }

  return (
    <a
      className="brand"
      href="#top"
      aria-label="Nanodes home"
      onClick={triggerCluster}
    >
      <div className="brand-wordmark" aria-hidden="true">
        <div ref={hostRef} className="brand-wordmark-host" />
        {!mounted && (
          <div className="nanodes-text">
            <pre className="nanodes-text-art">{wordmark}</pre>
          </div>
        )}
      </div>
    </a>
  );
}
