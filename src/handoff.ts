import { fullInk, inkLevels } from './dissolve.js';

/** Paint shared-opacity glyphs in a fixed number of aligned text layers. */
export function createHandoff(display: HTMLElement) {
  const doc = display.ownerDocument;
  const overlay = doc.createElement('div');
  overlay.className = 'nanodes-handoff';
  overlay.setAttribute('aria-hidden', 'true');
  const layers = inkLevels.map(level => {
    const layer = doc.createElement('div');
    layer.className = display.className + ' nanodes-handoff-layer';
    layer.style.cssText = display.style.cssText;
    layer.style.opacity = String(level / fullInk);
    overlay.append(layer);
    return layer;
  });
  display.after(overlay);
  display.setAttribute('data-nanodes-handoff', '');

  return {
    paint(ascii: string, ink: Uint8Array) {
      const text = inkLevels.map(() => '');
      const painted = inkLevels.map(() => false);
      for (let i = 0; i < ascii.length; i++) {
        const glyph = ascii[i];
        const lineBreak = glyph === '\n';
        const level = ink[i];
        for (let layer = 0; layer < inkLevels.length; layer++) {
          const matches = level === inkLevels[layer];
          text[layer] += lineBreak || matches ? glyph : ' ';
          if (matches && !lineBreak && glyph !== ' ') painted[layer] = true;
        }
      }
      for (const [i, layer] of layers.entries()) {
        const hidden = !painted[i];
        if (!hidden && layer.textContent !== text[i]) layer.textContent = text[i];
        if (layer.hidden !== hidden) layer.hidden = hidden;
      }
    },
    remove() {
      overlay.remove();
      display.removeAttribute('data-nanodes-handoff');
    },
  };
}
