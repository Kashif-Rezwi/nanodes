import { useEffect, useRef, useState, type RefObject } from "react";

const interactiveControl = "[data-playback-control]";
const pendingControl = "[data-playback-pending], [data-playback-control='popup'][aria-expanded='true']";
const activationKeys = new Set(["Enter", " ", "Escape", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
  "Home", "End", "PageUp", "PageDown"]);
const shortcutModifiers = new Set(["Meta", "Control", "Alt"]);

export function frameControl(panel: HTMLElement | null, target: EventTarget | null) {
  return panel && target instanceof Element && panel.contains(target)
    ? target.closest<HTMLElement>("[data-frame-control]") : null;
}

export function useFrameInteraction(root: RefObject<HTMLDivElement | null>) {
  const active = useRef(false);
  const revision = useRef(0);
  const [interaction, setInteraction] = useState({ active: false, revision: 0 });

  useEffect(() => {
    if (!root.current) return;
    const element = root.current;
    const scopes = Array.from(element.querySelectorAll("[data-playback-scope]"));
    const pointers = new Set<number>();
    const keys = new Set<string>();
    let composing = false;
    let tabbing = false;
    let editor: Element | null = null;
    let paint: number | undefined;
    const listeners = new AbortController();
    const opts = { signal: listeners.signal, capture: true };
    function controlFor(target: EventTarget | null) {
      if (!(target instanceof Element) || !element.contains(target)) return;
      const marker = target.closest<HTMLElement>(interactiveControl) ?? target.closest("label")?.control;
      const control = marker instanceof HTMLLabelElement ? marker.control : marker;
      if (!control || !element.contains(control) || control.matches(":disabled, [aria-disabled='true']")) return;
      return marker?.dataset.playbackControl;
    }

    function invalidateInterval() {
      revision.current += 1;
      // Native form events must finish before the playback feedback changes the DOM.
      if (paint === undefined) paint = window.requestAnimationFrame(() => {
        paint = undefined;
        setInteraction({ active: active.current, revision: revision.current });
      });
    }

    function update() {
      const pending = element.hasAttribute("data-playback-pending")
        || scopes.some(scope => Array.from(scope.querySelectorAll(pendingControl)).some(control => !control.closest("[hidden]")));
      const editing = editor && editor === document.activeElement && element.contains(editor) && !editor.closest("[hidden]");
      const next = Boolean(pointers.size || keys.size || composing || editing || pending);
      if (active.current === next) return;
      active.current = next;
      invalidateInterval();
    }

    function pointerDown(event: PointerEvent) {
      tabbing = false;
      const kind = controlFor(event.target);
      if (!kind || event.button !== 0) return;
      if (kind === "number" && event.target instanceof Element) editor = event.target;
      pointers.add(event.pointerId);
      update();
    }
    function pointerEnd(event: PointerEvent) {
      if (pointers.delete(event.pointerId)) update();
    }
    function pointerMove(event: PointerEvent) {
      if (event.pointerType !== "touch" && event.buttons === 0) pointerEnd(event);
    }
    function click(event: MouseEvent) {
      // A virtual click may have no corresponding pointer or keyboard press.
      if (controlFor(event.target) && !active.current) invalidateInterval();
    }
    function keyDown(event: KeyboardEvent) {
      if (event.key === "Tab") {
        tabbing = true;
        releaseKeys();
        return;
      }
      const kind = controlFor(event.target);
      if (!kind || event.isComposing) return;
      // A numeric readout can be a multi-step entry or an immediate arrow step.
      const numberStep = kind === "number" && (event.key === "ArrowUp" || event.key === "ArrowDown");
      if (kind === "number" && event.target instanceof Element) {
        if (numberStep) editor = null;
        else if ((/^[\d.eE+-]$/.test(event.key) || ["Backspace", "Delete"].includes(event.key)) && !event.ctrlKey && !event.metaKey) {
          editor = event.target;
        }
      }
      // Text editing and popup state already track multi-step sessions. Only hold actual activation keys.
      if (!event.ctrlKey && !event.metaKey && !event.altKey &&
        (numberStep || ((kind === "press" || kind === "popup") && activationKeys.has(event.key)))) {
        keys.add(event.code || event.key);
      }
      update();
    }
    function releaseKeys() {
      if (!keys.size) return;
      keys.clear();
      update();
    }
    function keyUp(event: KeyboardEvent) {
      if (event.key === "Tab") tabbing = false;
      // Native shortcuts can consume the corresponding non-modifier keyup.
      if (shortcutModifiers.has(event.key)) releaseKeys();
      else if (keys.delete(event.code || event.key)) update();
    }
    function resetPresses() {
      pointers.clear(); keys.clear(); composing = false; tabbing = false; update();
    }
    function compositionStart(event: CompositionEvent) {
      if (controlFor(event.target)) { composing = true; update(); }
    }
    function compositionEnd() {
      if (composing) { composing = false; update(); }
    }
    function focusIn(event: FocusEvent) {
      const kind = controlFor(event.target);
      if (event.target instanceof Element && (kind === "entry" || (tabbing && kind === "number"))) {
        editor = event.target;
        update();
      }
    }
    function focusOut(event: FocusEvent) {
      if (editor === event.target) editor = null;
      composing = false;
      update();
    }
    function input(event: Event) {
      const kind = controlFor(event.target);
      if (!(event.target instanceof Element) || event.target !== document.activeElement) return;
      if (kind !== "entry" && !(kind === "number" && !pointers.size)) return;
      editor = event.target;
      update();
    }

    document.addEventListener("pointerdown", pointerDown, opts);
    document.addEventListener("pointerup", pointerEnd, opts);
    document.addEventListener("pointercancel", pointerEnd, opts);
    document.addEventListener("pointermove", pointerMove, opts);
    element.addEventListener("click", click, opts);
    document.addEventListener("keydown", keyDown, opts);
    document.addEventListener("keyup", keyUp, opts);
    element.addEventListener("compositionstart", compositionStart, opts);
    element.addEventListener("compositionend", compositionEnd, opts);
    element.addEventListener("focusin", focusIn, opts);
    element.addEventListener("focusout", focusOut, opts);
    element.addEventListener("input", input, opts);
    window.addEventListener("blur", resetPresses, { signal: listeners.signal });
    const observer = new MutationObserver(update);
    observer.observe(element, { attributes: true, attributeFilter: ["data-playback-pending"] });
    // Inspect control lifecycles without observing the animated glyph subtree.
    for (const scope of scopes) observer.observe(scope, { subtree: true, childList: true, attributes: true,
      attributeFilter: ["aria-expanded", "data-playback-pending", "hidden"] });
    if (controlFor(document.activeElement) === "entry") editor = document.activeElement;
    update();
    return () => {
      listeners.abort();
      observer.disconnect();
      if (paint !== undefined) window.cancelAnimationFrame(paint);
      active.current = false;
    };
  }, [root]);

  return { ...interaction, activeNow: active, revisionNow: revision };
}
