"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Menu } from "@mantine/core";
import { frameName, starterExamples, type FrameDraft, type FrameMode, type StarterId } from "@/lib/playground";
import styles from "./playground-frames.module.css";

const modeLabels: Record<FrameMode, string> = {
  text: "Text",
  svg: "Image",
  composed: "Image + text",
};

export const frameModes = (Object.keys(modeLabels) as FrameMode[]).map((value) => ({
  value,
  label: modeLabels[value],
}));

const menuClassNames = { dropdown: "demo-dropdown", item: "demo-option" };
const addMotion = { duration: 160, easing: "cubic-bezier(0.2, 0.65, 0.3, 1)" };

export function FrameTypeIcon({ mode }: { mode: FrameMode }) {
  const paths = {
    text: "M4 5h16M12 5v14M8 19h8",
    svg: "M3 3h18v18H3zM3 16l5-5 5 5 3-3 5 5M16 7h.01",
    composed: "M3 3h18v12H3zM3 12l5-5 5 5 3-3 5 5M3 20h18M3 23h12",
  };
  return (
    <span className={styles.typeIcon} title={modeLabels[mode]} aria-hidden="true">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d={paths[mode]} />
      </svg>
    </span>
  );
}

interface StarterExamplesProps {
  activeId: StarterId;
  onLoad: (id: StarterId) => void;
}

export function StarterExamples({ activeId, onLoad }: StarterExamplesProps) {
  return (
    <Menu id="playground-starters" position="bottom-end" offset={6} classNames={menuClassNames} width={248}
      alignItemsLabels="all" withInitialFocusPlaceholder={false}>
      <Menu.Target>
        <button className={styles.starters} type="button" aria-label="Starter examples" title="Starter examples">
          <svg className={styles.starterIcon} aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"
            fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
            <rect x="2" y="2" width="5" height="5" rx="1" />
            <rect x="9" y="2" width="5" height="5" rx="1" />
            <rect x="2" y="9" width="5" height="5" rx="1" />
            <rect x="9" y="9" width="5" height="5" rx="1" />
          </svg>
          <span className={styles.starterLabel}>Starter examples</span>
          <svg className={styles.starterChevron} aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor"
            strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="m4 6 4 4 4-4" />
          </svg>
        </button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.RadioGroup value={activeId}>
          {starterExamples.map(({ id, typeLabel, title }) => (
            <Menu.RadioItem key={id} value={id} data-autofocus={id === activeId ? "" : undefined}
              onClick={() => onLoad(id)} closeMenuOnClick>
              <span className={styles.exampleTitle}>{title}</span>
              <span className={styles.exampleType}>{typeLabel}</span>
            </Menu.RadioItem>
          ))}
        </Menu.RadioGroup>
        <Menu.Divider />
        <Menu.Item disabled rightSection={<span className={styles.exampleType}>Planned</span>}>
          Single image
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}

interface PlaygroundFramesProps {
  frames: readonly FrameDraft[];
  selectedId: string | null;
  playingId: string | null;
  invalidIds: ReadonlySet<string>;
  onSelect: (id: string) => void;
  onAdd: (mode: FrameMode) => void;
  onRemove: (id: string) => void;
}

export function PlaygroundFrames({
  frames, selectedId, playingId, invalidIds, onSelect, onAdd, onRemove,
}: PlaygroundFramesProps) {
  const strip = useRef<HTMLOListElement>(null);
  const selectedCard = useRef<HTMLLIElement>(null);
  const addItem = useRef<HTMLLIElement>(null);
  const priorAddLeft = useRef<number | undefined>(undefined);
  const addAnimation = useRef<Animation | undefined>(undefined);
  const selectedIndex = frames.findIndex((frame) => frame.id === selectedId);

  useLayoutEffect(() => {
    const list = strip.current;
    const card = selectedCard.current;
    const add = addItem.current;
    const start = priorAddLeft.current;
    priorAddLeft.current = undefined;
    if (!list || !card || !add) return;

    const viewport = list.getBoundingClientRect();
    const { left, right } = card.getBoundingClientRect();
    const revealRight = start === undefined ? right : add.getBoundingClientRect().right;
    list.scrollLeft += left < viewport.left ? left - viewport.left : Math.max(0, revealRight - viewport.right);

    if (start === undefined || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Animate from the add control's former position after laying out the new frame.
    const shift = start - add.getBoundingClientRect().left;
    addAnimation.current = add.animate([{ transform: `translateX(${shift}px)` }, { transform: "none" }], addMotion);
    card.animate([{ opacity: 0.2 }, { opacity: 1 }], addMotion);
  }, [selectedId, selectedIndex]);

  return (
    <div className={styles.frames} role="group" aria-label="Frames">
      <ol className={styles.strip} ref={strip} role="list">
        {frames.map((frame, index) => {
          const name = frameName(frame);
          const label = `Frame ${index + 1}: ${name}`;
          const isSelected = frame.id === selectedId;
          const isPlaying = frame.id === playingId;
          const isInvalid = invalidIds.has(frame.id);
          return (
            <li
              key={frame.id}
              className={styles.frame}
              ref={isSelected ? selectedCard : undefined}
              data-selected={isSelected || undefined}
              data-playing={isPlaying || undefined}
            >
              <button
                id={`playground-frame-${frame.id}`}
                className={styles.frameSelect}
                type="button"
                aria-pressed={isSelected}
                aria-label={label}
                aria-description={[modeLabels[frame.mode], isInvalid ? "Needs attention" : isPlaying ? "Playing" : ""].filter(Boolean).join(". ")}
                onClick={() => onSelect(frame.id)}
              >
                <span className={styles.number}>
                  {isPlaying ? (
                    <svg className={styles.playing} aria-hidden="true" width="10" height="10" viewBox="0 0 16 16" fill="currentColor">
                      <path d="M4 2.5v11l9-5.5z" />
                    </svg>
                  ) : index + 1}
                </span>
                <span className={styles.frameLabel}>
                  <span className={styles.frameName} title={name}>{name}</span>
                  <FrameTypeIcon mode={frame.mode} />
                  {isInvalid && <span className={styles.warning} aria-hidden="true">!</span>}
                </span>
              </button>
              <button
                type="button"
                className={styles.remove}
                aria-label={`Remove frame ${index + 1}: ${name}`}
                onClick={() => onRemove(frame.id)}
              >
                <svg aria-hidden="true" width="12" height="12" viewBox="0 0 16 16" fill="none"
                  stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                  <path d="m4 4 8 8M12 4l-8 8" />
                </svg>
              </button>
            </li>
          );
        })}
        <li className={styles.addItem} ref={addItem}>
          <AddFrameMenu onAdd={(mode) => {
            priorAddLeft.current = addItem.current?.getBoundingClientRect().left;
            addAnimation.current?.cancel();
            onAdd(mode);
          }} />
        </li>
      </ol>
    </div>
  );
}

function AddFrameMenu({ onAdd }: Pick<PlaygroundFramesProps, "onAdd">) {
  // Keep Escape's focus return, while additions move focus to the new frame's inspector.
  const [added, setAdded] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const firstItem = useRef<HTMLButtonElement>(null);

  return (
    <Menu
      id="playground-add-frame"
      position="bottom-end"
      offset={6}
      classNames={menuClassNames}
      onOpen={() => setAdded(false)}
      returnFocus={!added}
      withInitialFocusPlaceholder={false}
      transitionProps={{
        onEntered: () => {
          // The overflow strip can delay positioning the menu past its initial focus.
          if (document.activeElement === trigger.current) firstItem.current?.focus({ preventScroll: true });
        },
      }}
    >
      <Menu.Target>
        <button ref={trigger} type="button" className={styles.add} aria-label="Add frame" title="Add frame">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor"
            strokeWidth="1.5" strokeLinecap="round">
            <path d="M8 4v8M4 8h8" />
          </svg>
        </button>
      </Menu.Target>
      <Menu.Dropdown>
        {frameModes.map(({ value, label }, index) => (
          <Menu.Item key={value} ref={index === 0 ? firstItem : undefined} data-autofocus={index === 0 ? "" : undefined}
            onClick={() => {
              setAdded(true);
              onAdd(value);
            }}>
            {label}
          </Menu.Item>
        ))}
      </Menu.Dropdown>
    </Menu>
  );
}
