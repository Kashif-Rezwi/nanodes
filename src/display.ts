import { createMorph, transitionModes } from './transition.js';
import type { GlyphFrame, DisplayOptions, DisplayController } from './types.js';
import { validateDisplay } from './display-options.js';
import { choice } from './validation.js';

function createBranding(doc: Document): HTMLAnchorElement {
  const link = doc.createElement('a');
  link.className = 'nanodes-branding';
  link.href = 'https://nanodes.vercel.app/';
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.setAttribute('aria-label', 'Explore Nanodes');
  link.setAttribute('aria-description', 'Opens in a new tab');

  const svgNamespace = 'http://www.w3.org/2000/svg';
  const mark = doc.createElementNS(svgNamespace, 'svg');
  mark.classList.add('nanodes-branding-mark');
  mark.setAttribute('width', '20');
  mark.setAttribute('height', '20');
  mark.setAttribute('viewBox', '0 0 32 32');
  mark.setAttribute('fill', 'currentColor');
  mark.setAttribute('aria-hidden', 'true');
  const path = doc.createElementNS(svgNamespace, 'path');
  // The official block-letter N from site/app/icon.svg.
  path.setAttribute('d', 'M4 4h6v12h-6zM10 10h6v6h-6zM22 4h6v12h-6zM4 16h6v12h-6zM16 16h6v6h-6zM22 16h6v12h-6z');
  mark.append(path);

  const label = doc.createElement('span');
  label.className = 'nanodes-branding-label';
  label.textContent = 'Explore';
  label.setAttribute('aria-hidden', 'true');

  const arrow = doc.createElementNS(svgNamespace, 'svg');
  arrow.setAttribute('width', '13');
  arrow.setAttribute('height', '13');
  arrow.setAttribute('viewBox', '0 0 16 16');
  arrow.setAttribute('fill', 'none');
  arrow.setAttribute('stroke', 'currentColor');
  arrow.setAttribute('stroke-width', '1.5');
  arrow.setAttribute('stroke-linecap', 'round');
  arrow.setAttribute('stroke-linejoin', 'round');
  const arrowPath = doc.createElementNS(svgNamespace, 'path');
  arrowPath.setAttribute('d', 'M4 12l8-8M5 4h7v7');
  arrow.append(arrowPath);
  label.append(arrow);

  link.append(mark, label);
  return link;
}

/** Mount prepared text or image frames into a caller-owned host. */
export function mountDisplay(host: HTMLElement, input: readonly GlyphFrame[], options: DisplayOptions = {}): DisplayController {
  const config = validateDisplay(input, options);
  if (!host?.ownerDocument?.defaultView || typeof host.append !== 'function') {
    throw new TypeError('Mounting requires a browser element.');
  }
  const frames = input.map(frame => ({ ...frame }));
  const { columns, rows, variant } = config;
  let playing = config.autoplay;
  let transition = config.transition;
  const doc = host.ownerDocument;
  const win = doc.defaultView!;
  if (typeof win.matchMedia !== 'function' || typeof win.requestAnimationFrame !== 'function' || !win.CSS?.supports) {
    throw new Error('Display requires matchMedia, requestAnimationFrame, and CSS.supports.');
  }
  const reducedMotion = win.matchMedia('(prefers-reduced-motion: reduce)');
  if (frames.some(frame => !win.CSS.supports('color', frame.color))) throw new TypeError('Invalid frame color.');
  const container = doc.createElement('div');
  container.className = 'nanodes-display nanodes-' + variant;
  const glyph = doc.createElement('div');
  glyph.className = 'nanodes-glyph';
  const interactive = config.advanceOnClick && frames.length > 1;
  if (interactive) glyph.tabIndex = 0;
  glyph.setAttribute('role', interactive ? 'button' : 'img');
  const wrapper = doc.createElement('div');
  wrapper.className = variant === 'text' ? 'nanodes-text-wrapper' : 'nanodes-visual-wrapper';
  const display = doc.createElement('pre');
  display.className = variant === 'text' ? 'nanodes-text-art' : 'nanodes-art';
  display.style.setProperty('--nanodes-columns', String(columns));
  display.style.setProperty('--nanodes-rows', String(rows));
  display.setAttribute('aria-hidden', 'true');
  wrapper.append(display);
  if (variant === 'image') {
    const glow = doc.createElement('div');
    glow.className = 'nanodes-ambient-glow';
    // The glow uses the display's flex alignment for its absolute position.
    container.append(glow);
  }
  glyph.append(wrapper);
  container.append(glyph);
  if (config.branding) container.append(createBranding(doc));
  host.append(container);

  const morph = createMorph(display, columns, rows, reducedMotion, config.duration);
  let index = 0;
  let timer: number | null = null;
  let destroyed = false;
  let hovered = false;
  let spacePressed = false;
  let visible = true;

  function settle() {
    morph.cancel();
    if (display.textContent !== frames[index].ascii) display.textContent = frames[index].ascii;
  }
  function hasNext() {
    return frames.length > 1 && (config.loop || index < frames.length - 1);
  }
  function switchItem(nextIndex: number, immediate = false) {
    if (destroyed) return;
    index = (nextIndex + frames.length) % frames.length;
    if (!hasNext()) playing = false;
    const target = frames[index];
    container.style.setProperty('--nanodes-color', target.color);
    glyph.setAttribute('aria-label', interactive ? target.label + '. Show next item' : target.label);
    if (interactive && !hasNext()) glyph.setAttribute('aria-disabled', 'true');
    else glyph.removeAttribute('aria-disabled');
    if (immediate || doc.hidden || !visible || transition === 'none' || config.duration === 0) settle();
    else morph.morphTo(target.ascii, transition);
  }
  function stopCycle() {
    if (timer !== null) win.clearTimeout(timer);
    timer = null;
  }
  function syncPlayback() {
    stopCycle();
    if (destroyed || !playing || frames.length < 2 || reducedMotion.matches || doc.hidden || !visible || hovered) return;
    // Only an explicit play request can leave a completed one-shot armed at its final frame.
    if (!hasNext()) switchItem(0, true);
    timer = win.setTimeout(next, config.interval);
  }
  function next() {
    if (destroyed || !hasNext()) return;
    switchItem(index + 1);
    syncPlayback();
  }
  function onClick(event: MouseEvent) { event.preventDefault(); next(); }
  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!event.repeat) {
        if (event.key === ' ') spacePressed = true;
        else next();
      }
    }
  }
  function onKeyUp(event: KeyboardEvent) {
    if (event.key === ' ') {
      event.preventDefault();
      const activate = spacePressed && !event.repeat;
      spacePressed = false;
      if (activate) next();
    }
  }
  function onEnter(event: PointerEvent) {
    if (event.pointerType !== 'touch') { hovered = true; syncPlayback(); }
  }
  function onLeave(event: PointerEvent) {
    if (event.pointerType !== 'touch') { hovered = false; syncPlayback(); }
  }
  function onBlur(event: FocusEvent) {
    if (event.relatedTarget instanceof win.Node && glyph.contains(event.relatedTarget)) return;
    spacePressed = false;
  }
  function onMotionChange() {
    if (reducedMotion.matches) settle();
    syncPlayback();
  }
  function onVisibilityChange() {
    if (doc.hidden) { spacePressed = false; settle(); }
    syncPlayback();
  }
  const observer = config.pauseWhenOffscreen && typeof win.IntersectionObserver === 'function'
    ? new win.IntersectionObserver(([entry]) => {
        if (destroyed) return;
        visible = entry.isIntersecting;
        if (!visible) settle();
        syncPlayback();
      })
    : null;
  if (interactive) {
    glyph.addEventListener('click', onClick);
    glyph.addEventListener('keydown', onKeyDown);
    glyph.addEventListener('keyup', onKeyUp);
    glyph.addEventListener('focusout', onBlur);
  }
  if (config.pauseOnHover) {
    glyph.addEventListener('pointerenter', onEnter);
    glyph.addEventListener('pointerleave', onLeave);
  }
  reducedMotion.addEventListener('change', onMotionChange);
  doc.addEventListener('visibilitychange', onVisibilityChange);
  switchItem(0, !playing || frames.length < 2);
  syncPlayback();
  observer?.observe(container);

  return {
    next,
    play() {
      if (destroyed) return;
      playing = true;
      syncPlayback();
    },
    pause() { playing = false; stopCycle(); },
    setTransition(value) {
      if (destroyed) return;
      transition = choice(value, transitionModes, 'transition');
      if (transition === 'none') settle();
    },
    show(nextIndex: number) {
      if (destroyed) return;
      if (!Number.isInteger(nextIndex) || nextIndex < 0 || nextIndex >= frames.length) {
        throw new RangeError('Frame index is outside the sequence.');
      }
      switchItem(nextIndex);
      syncPlayback();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stopCycle();
      morph.cancel();
      observer?.disconnect();
      glyph.removeEventListener('click', onClick);
      glyph.removeEventListener('keydown', onKeyDown);
      glyph.removeEventListener('keyup', onKeyUp);
      glyph.removeEventListener('focusout', onBlur);
      glyph.removeEventListener('pointerenter', onEnter);
      glyph.removeEventListener('pointerleave', onLeave);
      reducedMotion.removeEventListener('change', onMotionChange);
      doc.removeEventListener('visibilitychange', onVisibilityChange);
      container.remove();
    },
  };
}
