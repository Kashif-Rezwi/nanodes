import { dissolveModes, fullInk, inkLevels, prepareDissolve, prepareHandoff } from './dissolve.js';
import { createHandoff } from './handoff.js';

export const transitionModes = ['shimmer', ...dissolveModes, 'none'] as const;
export type Transition = typeof transitionModes[number];

const surrogateCodeUnit = /[\uD800-\uDFFF]/;

/** Animate from the visible grid and settle to the exact requested frame. */
export function createMorph(display: HTMLElement, columns: number, rows: number, reducedMotionQuery: MediaQueryList, duration = 320) {
  const win = display.ownerDocument.defaultView!;
  let thresholds: number[][] | undefined;
  const morphRunes = ['█', '▓', '▒', '░', '▄', '▀', '▌', '▐', '■', '#', '*', '+', '='];
  const morphRunesLen = morphRunes.length;
  let animFrameId: number | null = null;
  let overlay: ReturnType<typeof createHandoff> | undefined;
  let visible: { ascii: string; ink: Uint8Array } | undefined;

  function stopClock() {
    if (animFrameId !== null) win.cancelAnimationFrame(animFrameId);
    animFrameId = null;
  }

  function paintArt(ascii: string) {
    if (display.textContent !== ascii) display.textContent = ascii;
  }

  function paintHandoff(ascii: string, ink: Uint8Array) {
    visible = { ascii, ink };
    (overlay ??= createHandoff(display)).paint(ascii, ink);
  }

  function removeHandoff() {
    overlay?.remove();
    overlay = undefined;
    visible = undefined;
  }

  function cancel() {
    stopClock();
    removeHandoff();
  }

  function morphTo(targetAscii: string, mode: Exclude<Transition, 'none'>) {
    stopClock();
    const currentAscii = visible?.ascii ?? (display.textContent || targetAscii);

    // The grid renderers index individual UTF-16 units. Settle intact when a frame contains a surrogate.
    if (reducedMotionQuery.matches || surrogateCodeUnit.test(currentAscii) || surrogateCodeUnit.test(targetAscii)
      || (mode !== 'shimmer' && currentAscii === targetAscii && !visible)) {
      removeHandoff();
      paintArt(targetAscii);
      return;
    }

    let render: (progress: number) => void;
    // Bound layer work on unusually large grids and keep very short transitions responsive.
    if (mode !== 'shimmer' && columns * rows <= 4096 && duration >= 80) {
      const blend = prepareHandoff(mode, currentAscii, targetAscii, columns, duration, visible?.ink);
      render = progress => {
        const { ascii, ink } = blend(progress);
        paintHandoff(ascii, ink);
      };
    } else if (mode === 'shimmer') {
      const shimmer = prepareShimmer(currentAscii, targetAscii);
      const startingInk = visible?.ink;
      if (startingInk) {
        const ink = new Uint8Array(startingInk.length);
        render = progress => {
          // Hold the last visible paint at t=0, then recover the inherited ink in two steps.
          if (progress === 0) return;
          const recovered = Math.floor(progress * duration / 20);
          const ascii = shimmer(progress);
          if (recovered < fullInk - inkLevels[0]) {
            for (let i = 0; i < ink.length; i++) ink[i] = Math.min(fullInk, startingInk[i] + recovered);
            paintHandoff(ascii, ink);
          } else {
            paintArt(ascii);
            removeHandoff();
            render = progress => paintArt(shimmer(progress));
          }
        };
      } else {
        render = progress => paintArt(shimmer(progress));
      }
    } else {
      const dissolve = prepareDissolve(mode, currentAscii, targetAscii, columns, duration);
      render = progress => paintArt(dissolve(progress));
    }
    let startTime: number | null = null;

    function frame(timestamp: number) {
      if (startTime === null) startTime = timestamp;
      const progress = (timestamp - startTime) / duration;
      if (progress >= 1) {
        paintArt(targetAscii);
        removeHandoff();
        animFrameId = null;
        return;
      }
      render(progress);
      animFrameId = win.requestAnimationFrame(frame);
    }

    animFrameId = win.requestAnimationFrame(frame);
  }

  function prepareShimmer(currentAscii: string, targetAscii: string) {
    const wave = thresholds ??= Array.from({ length: rows }, (_, r) =>
      Array.from({ length: columns }, (_, c) => (c / columns) * 0.65 + (r / rows) * 0.35));
    const outputLines = new Array<string>(rows);
    const currentLines = currentAscii.split('\n');
    const targetLines = targetAscii.split('\n');

    return (progress: number) => {
      for (let r = 0; r < rows; r++) {
        const curLine = currentLines[r] || '';
        const tgtLine = targetLines[r] || '';
        const threshRow = wave[r];
        let newLine = '';

        for (let c = 0; c < columns; c++) {
          const curChar = curLine[c] || ' ';
          const tgtChar = tgtLine[c] || ' ';
          const threshold = threshRow[c];

          // Distinct wave with full-width particle shimmer band
          if (progress > threshold + 0.22) {
            newLine += tgtChar;
          } else if (progress > threshold - 0.16) {
            if (tgtChar !== ' ' || curChar !== ' ') {
              newLine += morphRunes[(Math.random() * morphRunesLen) | 0];
            } else {
              newLine += ' ';
            }
          } else {
            newLine += curChar;
          }
        }
        outputLines[r] = newLine;
      }

      return outputLines.join('\n');
    };
  }

  return { morphTo, cancel };
}
