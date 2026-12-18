"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { mountDisplay, prepareFrames, type DisplayController, type DisplayOptions } from "nanodes";
import { CodeBlock } from "./code-block";
import { Icon, MetaLabel } from "./ui";
import { docs, example } from "@/lib/content";
import styles from "./how-it-works.module.css";

type DemoTransition = Exclude<NonNullable<DisplayOptions["transition"]>, "none">;

const transitions: readonly { id: DemoTransition; label: string }[] = [
  { id: "shimmer", label: "Shimmer" },
  { id: "scatter", label: "Scatter" },
  { id: "dither", label: "Dither" },
  { id: "cluster", label: "Cluster" },
];

const steps: readonly {
  id: number;
  number: string;
  title: string;
  body: string;
  lines: readonly [number, number];
}[] = [
  {
    id: 0,
    number: "01",
    title: "Prepare your frames",
    body: "Use text, filled SVG paths, or both. Nanodes converts your content into glyphs.",
    lines: [4, 7],
  },
  {
    id: 1,
    number: "02",
    title: "Mount your display",
    body: "Pass the frames to a host element. Set the color, size, and glow to suit your site.",
    lines: [9, 13],
  },
  {
    id: 2,
    number: "03",
    title: "Make it move",
    body: "Pick a transition — autoplay, click-to-advance, and reduced motion are built in.",
    lines: [12, 12],
  },
];

const demoFrames = prepareFrames(
  [
    { label: "Hello", color: "#a9c8ff", nodes: [{ type: "text", text: "HELLO" }] },
    { label: "World", color: "#c5baff", nodes: [{ type: "text", text: "WORLD" }] },
  ],
  { columns: 21, align: "left" },
);

export function HowItWorks() {
  const hostRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<DisplayController | null>(null);
  const [mode, setMode] = useState<DemoTransition>("shimmer");
  const [pinnedStep, setPinnedStep] = useState<number | null>(null);
  const [hoveredStep, setHoveredStep] = useState<number | null>(null);
  const [focusedStep, setFocusedStep] = useState<number | null>(null);
  const activeStep = hoveredStep ?? focusedStep ?? pinnedStep;

  useEffect(() => {
    const element = hostRef.current;
    if (!element) return;
    const controller = mountDisplay(element, demoFrames, {
      variant: "text",
      transition: "shimmer",
      autoplay: false,
      loop: true,
      advanceOnClick: true,
      branding: false,
    });
    controllerRef.current = controller;
    return () => {
      controller.destroy();
      controllerRef.current = null;
    };
  }, []);

  function selectTransition(next: DemoTransition) {
    setMode(next);
    const controller = controllerRef.current;
    if (controller) {
      controller.setTransition(next);
      controller.next();
    }
  }

  const snippet = example.replace("transition: 'shimmer'", `transition: '${mode}'`);
  const highlightLines = activeStep === null ? null : steps[activeStep].lines;
  const modeIndex = Math.max(0, transitions.findIndex(item => item.id === mode));

  return (
    <section
      className="section"
      id="how-it-works"
      aria-labelledby="how-title"
    >
      <div className="container stage-reveal">
        <div className="section-heading">
          <div>
            <MetaLabel uppercase className="section-kicker">
              HOW IT WORKS
            </MetaLabel>
            <h2 id="how-title">From content to motion.</h2>
          </div>
          <a className="text-link" href={`${docs}#prepare-content`} target="_blank" rel="noopener noreferrer" aria-description="Opens in a new tab">
            Explore the API <Icon name="arrow-right" />
          </a>
        </div>
        <div className="how-layout">
          <ol className="how-steps">
            {steps.map(step => {
              const active = activeStep === step.id;
              return (
                <li key={step.number}>
                  <button
                    type="button"
                    className={styles.stepButton}
                    data-active={active || undefined}
                    aria-pressed={pinnedStep === step.id}
                    onClick={() => setPinnedStep(prev => (prev === step.id ? null : step.id))}
                    onMouseEnter={() => setHoveredStep(step.id)}
                    onMouseLeave={() => setHoveredStep(prev => (prev === step.id ? null : prev))}
                    onFocus={() => setFocusedStep(step.id)}
                    onBlur={() => setFocusedStep(prev => (prev === step.id ? null : prev))}
                  >
                    <MetaLabel tone="brand" className="step-number" aria-hidden="true">
                      {step.number}
                    </MetaLabel>
                    <div>
                      <h3>{step.title}</h3>
                      <p>{step.body}</p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="example-block">
            <CodeBlock
              title="hello.js"
              code={snippet}
              language="javascript"
              label="JavaScript usage example"
              highlightLines={highlightLines}
              topSlot={
                <div className={`glyph-dot-surface ${styles.liveStrip}`}>
                  <div className={`glyph-renderer ${styles.liveGlyphHost}`} ref={hostRef} />
                  <div
                    className={`ui-segments ${styles.modePills}`}
                    role="group"
                    aria-label="Transition mode"
                    style={{ "--segments": transitions.length, "--selected": modeIndex } as CSSProperties}
                  >
                    {transitions.map(item => (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={mode === item.id}
                        onClick={() => selectTransition(item.id)}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              }
            />
            <p className="example-note">
              Add <code>{'<div id="display"></div>'}</code> where you want the
              glyph to render.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
