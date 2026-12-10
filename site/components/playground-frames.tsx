"use client";

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { CheckIcon, Menu, VisuallyHidden } from "@mantine/core";
import { frameModes, frameName, starterExamples } from "@/lib/playground";
import { MAX_FRAMES, type Diagnostic, type FrameDraft, type FrameMode, type StarterId } from "@/lib/playground/types";
import { FrameTypeIcon } from "./playground/FrameTypeIcon";
import styles from "./playground-frames.module.css";

const menuClassNames = { dropdown: "pg-popup pg-menu", item: "pg-option" };
const addMotion = { duration: 120, easing: "ease-out" };

interface StarterExamplesProps {
  activeId: StarterId;
  onLoad: (id: StarterId) => void;
}

export function StarterExamples({ activeId, onLoad }: StarterExamplesProps) {
  const trigger = useRef<HTMLButtonElement>(null);
  const activeItem = useRef<HTMLButtonElement>(null);

  return (
    <Menu id="playground-starters" position="bottom-end" offset={8} classNames={menuClassNames} width={248}
      transitionProps={{
        onEntered: () => {
          if (document.activeElement === trigger.current) activeItem.current?.focus({ preventScroll: true });
        },
      }}
      checkIcon={<CheckIcon size={12} />} withInitialFocusPlaceholder={false}>
      <Menu.Target>
        <button ref={trigger} className={styles.starters} type="button" aria-label="Starter examples" title="Starter examples">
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
            <Menu.RadioItem key={id} value={id} ref={id === activeId ? activeItem : undefined}
              data-autofocus={id === activeId ? "" : undefined}
              onClick={() => onLoad(id)} closeMenuOnClick>
              <span className={styles.exampleTitle}>{title}</span>
              <span className={styles.exampleType}>{typeLabel}</span>
            </Menu.RadioItem>
          ))}
        </Menu.RadioGroup>
      </Menu.Dropdown>
    </Menu>
  );
}

interface PlaygroundFramesProps {
  frames: readonly FrameDraft[];
  selectedId: string | null;
  playingId: string | null;
  canAdd: boolean;
  canRemove: boolean;
  errors?: ReadonlyMap<string, Diagnostic>;
  onSelect: (id: string) => void;
  onAdd: (mode: FrameMode) => void;
  onRemove: (id: string) => void;
  onMove: (id: string, toIndex: number) => void;
  onLimitReached: () => void;
  onMinReached: () => void;
}

export function PlaygroundFrames({
  frames, selectedId, playingId, canAdd, canRemove, errors,
  onSelect, onAdd, onRemove, onMove, onLimitReached, onMinReached,
}: PlaygroundFramesProps) {
  const strip = useRef<HTMLOListElement>(null);
  const selectedCard = useRef<HTMLLIElement>(null);
  const addSlot = useRef<HTMLDivElement>(null);
  const priorAddLeft = useRef<number | undefined>(undefined);
  const addAnimation = useRef<Animation | undefined>(undefined);
  const [fades, setFades] = useState({ start: false, end: false });
  const selectedIndex = frames.findIndex((frame) => frame.id === selectedId);
  const activeIndex = selectedIndex >= 0 ? selectedIndex : 0;

  useEffect(() => {
    const list = strip.current;
    const first = list?.firstElementChild;
    const last = list?.lastElementChild;
    if (!list || !first || !last || typeof IntersectionObserver === "undefined") {
      setFades({ start: false, end: false });
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        setFades((current) => {
          let { start, end } = current;
          for (const entry of entries) {
            const clipped = entry.intersectionRatio < 0.98;
            if (entry.target === first) start = clipped;
            if (entry.target === last) end = clipped;
          }
          return start === current.start && end === current.end ? current : { start, end };
        });
      },
      { root: list, threshold: [0, 0.98, 1], rootMargin: "1px" },
    );
    observer.observe(first);
    if (last !== first) observer.observe(last);
    return () => observer.disconnect();
  }, [frames]);

  useLayoutEffect(() => {
    const list = strip.current;
    const card = selectedCard.current;
    const add = addSlot.current;
    const start = priorAddLeft.current;
    priorAddLeft.current = undefined;
    if (!list || !card) return;

    const viewport = list.getBoundingClientRect();
    const { left, right } = card.getBoundingClientRect();
    if (left < viewport.left) list.scrollLeft += left - viewport.left - 12;
    else if (right > viewport.right) list.scrollLeft += right - viewport.right + 12;

    if (start === undefined || !add || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const shift = start - add.getBoundingClientRect().left;
    if (Math.abs(shift) > 1) {
      addAnimation.current = add.animate([{ transform: `translateX(${shift}px)` }, { transform: "none" }], addMotion);
    }
    card.animate([{ opacity: 0.2 }, { opacity: 1 }], addMotion);
  }, [selectedId, selectedIndex, frames.length]);

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number, frameId: string) {
    if (event.metaKey || event.ctrlKey) return;
    if (event.altKey) {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      const destination = index + (event.key === "ArrowLeft" ? -1 : 1);
      if (destination >= 0 && destination < frames.length) onMove(frameId, destination);
      return;
    }
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      if (canRemove) onRemove(frameId);
      else onMinReached();
      return;
    }
    const destinations: Record<string, number> = {
      ArrowLeft: (index - 1 + frames.length) % frames.length,
      ArrowRight: (index + 1) % frames.length,
      Home: 0,
      End: frames.length - 1,
    };
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    const target = frames[destinations[event.key]];
    if (!target) return;
    onSelect(target.id);
    document.getElementById(`playground-frame-${target.id}`)?.focus({ preventScroll: true });
  }

  return (
    <div className={styles.frames} role="group" aria-label="Frames">
      <ol
        className={styles.strip}
        ref={strip}
        role="list"
        data-more-start={fades.start || undefined}
        data-more-end={fades.end || undefined}
      >
        {frames.map((frame, index) => {
          const name = frameName(frame);
          const numberText = String(index + 1).padStart(2, "0");
          const label = `Frame ${index + 1}: ${name}`;
          const isSelected = frame.id === selectedId;
          const isActiveStop = index === activeIndex;
          const isPlaying = frame.id === playingId;
          const isInvalid = errors?.has(frame.id);
          const modeLabel = frameModes.find(({ value }) => value === frame.mode)?.label;
          const description = [modeLabel, isInvalid ? "Needs attention" : isPlaying ? "Playing" : ""]
            .filter(Boolean)
            .join(". ");
          const descId = `playground-frame-${frame.id}-desc`;

          return (
            <li
              key={frame.id}
              className={styles.frame}
              ref={isSelected ? selectedCard : undefined}
              data-selected={isSelected || undefined}
              data-playing={isPlaying || undefined}
              data-removable={canRemove || undefined}
            >
              <button
                id={`playground-frame-${frame.id}`}
                className={styles.frameSelect}
                type="button"
                tabIndex={isActiveStop ? 0 : -1}
                aria-pressed={isSelected}
                aria-label={label}
                aria-describedby={description ? descId : undefined}
                aria-keyshortcuts="ArrowLeft ArrowRight Alt+ArrowLeft Alt+ArrowRight Delete"
                onClick={() => onSelect(frame.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index, frame.id)}
              >
                <FrameTypeIcon mode={frame.mode} />
                <span className={styles.frameName} data-uppercase={frame.mode !== "svg" || undefined} title={name}>
                  {name}
                </span>
                {isInvalid && <span className={styles.warning} aria-hidden="true">!</span>}
              </button>
              {description && <VisuallyHidden id={descId}>{description}</VisuallyHidden>}
              {canRemove ? (
                <button
                  type="button"
                  className={styles.remove}
                  tabIndex={isActiveStop ? 0 : -1}
                  aria-label={`Remove frame ${index + 1}: ${name}`}
                  title={`Remove frame ${index + 1}`}
                  onClick={() => onRemove(frame.id)}
                >
                  <span className={styles.number} aria-hidden="true">{numberText}</span>
                  <svg className={styles.removeIcon} aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none"
                    stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                    <path d="m4 4 8 8M12 4l-8 8" />
                  </svg>
                </button>
              ) : (
                <span className={styles.numberSlot} aria-hidden="true">
                  <span className={styles.number}>{numberText}</span>
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <div className={styles.addSlot} ref={addSlot}>
        <AddFrameMenu
          canAdd={canAdd}
          onLimitReached={onLimitReached}
          onAdd={(mode) => {
            priorAddLeft.current = addSlot.current?.getBoundingClientRect().left;
            addAnimation.current?.cancel();
            onAdd(mode);
          }}
        />
      </div>
    </div>
  );
}

function AddFrameMenu({
  canAdd,
  onAdd,
  onLimitReached,
}: Pick<PlaygroundFramesProps, "canAdd" | "onAdd" | "onLimitReached">) {
  // Keep Escape's focus return, while additions move focus to the new frame's inspector.
  const [added, setAdded] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const firstItem = useRef<HTMLButtonElement>(null);

  if (!canAdd) {
    return (
      <button
        type="button"
        className={styles.add}
        aria-label="Add frame"
        aria-disabled="true"
        title={`Maximum of ${MAX_FRAMES} frames reached`}
        onClick={onLimitReached}
      >
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor"
          strokeWidth="1.5" strokeLinecap="round">
          <path d="M8 4v8M4 8h8" />
        </svg>
      </button>
    );
  }

  return (
    <Menu
      width={176}
      id="playground-add-frame"
      position="bottom-start"
      offset={8}
      classNames={menuClassNames}
      onOpen={() => setAdded(false)}
      returnFocus={!added}
      withInitialFocusPlaceholder={false}
      transitionProps={{
        onEntered: () => {
          if (document.activeElement === trigger.current) firstItem.current?.focus({ preventScroll: true });
        },
      }}
    >
      <Menu.Target>
        <button ref={trigger} type="button" className={styles.add} aria-label="Add frame" title="Add frame">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor"
            strokeWidth="1.5" strokeLinecap="round">
            <path d="M8 4v8M4 8h8" />
          </svg>
        </button>
      </Menu.Target>
      <Menu.Dropdown>
        {frameModes.map(({ value, label }, index) => (
          <Menu.Item key={value} leftSection={<FrameTypeIcon mode={value} />} ref={index === 0 ? firstItem : undefined} data-autofocus={index === 0 ? "" : undefined}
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
