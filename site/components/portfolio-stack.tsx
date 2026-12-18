import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useReducedMotion } from "@mantine/hooks";
import { mountDisplay, type DisplayController } from "nanodes";
import { Icon, IconButton } from "@/components/ui";
import { portfolioExample, prepareSequence } from "@/lib/playground";
import { defaults, type Settings } from "@/lib/playground/types";
import styles from "./use-case-gallery.module.css";

const stackFrames = portfolioExample.frames;

function frameIndexFromLabel(ariaLabel: string | null): number {
  if (!ariaLabel) return -1;
  return stackFrames.findIndex(
    frame => ariaLabel === frame.label || ariaLabel.startsWith(`${frame.label}.`),
  );
}

export function PortfolioStack({ settings }: { settings: Partial<Settings> }) {
  const host = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<DisplayController | null>(null);
  const reduced = Boolean(useReducedMotion());
  const [failed, setFailed] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    try {
      const options = { ...defaults, ...settings };
      const { art, errors } = prepareSequence(stackFrames, options, {
        columns: options.columns, rows: options.rows, items: new WeakMap(), rasterItems: new WeakMap(), accepted: new Map(),
      });
      if (errors.size) {
        setFailed(true);
        return;
      }
      setFailed(false);
      setPaused(false);
      const controller = mountDisplay(element, art.map(({ frame }) => frame), {
        autoplay: options.autoplay, loop: options.loop, interval: options.interval, duration: options.duration,
        transition: options.transition, advanceOnClick: options.advanceOnClick, branding: false,
      });
      controllerRef.current = controller;

      const glyph = element.querySelector<HTMLElement>(".nanodes-glyph");
      const syncActive = () => {
        const index = frameIndexFromLabel(glyph?.getAttribute("aria-label") ?? null);
        if (index >= 0) setActiveIndex(index);
      };
      syncActive();

      const observer = glyph ? new MutationObserver(syncActive) : null;
      if (glyph && observer) {
        observer.observe(glyph, { attributes: true, attributeFilter: ["aria-label"] });
      }

      return () => {
        observer?.disconnect();
        controller.destroy();
        controllerRef.current = null;
      };
    } catch {
      setFailed(true);
    }
  }, [settings]);

  function togglePlayback() {
    const controller = controllerRef.current;
    if (!controller || reduced) return;
    if (paused) {
      controller.play();
      setPaused(false);
    } else {
      controller.pause();
      setPaused(true);
    }
  }

  const activeColor = stackFrames[activeIndex]?.color ?? stackFrames[0].color;
  const isPlaying = !paused && !reduced;

  return (
    <div
      className={`glyph-renderer ${styles.stackPreview}`}
      role="group"
      aria-label="Portfolio tech stack preview"
    >
      <div className={styles.stackHost} ref={host} />
      {!failed && (
        <div
          className={styles.stackProgress}
          style={{ "--stack-active-color": activeColor } as CSSProperties}
        >
          <span className={styles.stackSegments} aria-hidden="true">
            {stackFrames.map((frame, index) => (
              <span
                key={frame.id}
                className={styles.stackSegment}
                data-active={index === activeIndex || undefined}
              />
            ))}
          </span>
          <div className={styles.stackControls}>
            {!reduced && (
              <IconButton
                variant="ghost"
                size="xs"
                className={styles.stackToggle}
                label={isPlaying ? "Pause tech stack" : "Play tech stack"}
                onClick={togglePlayback}
              >
                <Icon name={isPlaying ? "pause" : "play"} size={12} />
              </IconButton>
            )}
            <span className={styles.stackCounter} aria-hidden="true">
              {String(activeIndex + 1).padStart(2, "0")} / {String(stackFrames.length).padStart(2, "0")}
            </span>
          </div>
        </div>
      )}
      {failed && <p role="status">The tech stack preview could not load.</p>}
    </div>
  );
}
