export const dissolveModes = ['scatter', 'dither', 'cluster'] as const;
export type DissolveMode = typeof dissolveModes[number];

const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const runes = '░▒+*#=:';
// Consecutive levels let interrupted paints recover their opacity one step at a time.
export const inkLevels = [2, 3, 4] as const;
const halfInk = inkLevels[0];
export const fullInk = inkLevels[inkLevels.length - 1];

function shuffleKey(index: number) {
  let key = Math.imul((index + 1) ^ 0x1f2e3d4c, 0x45d9f3b);
  key = Math.imul(key ^ (key >>> 16), 0x45d9f3b);
  return (key ^ (key >>> 16)) >>> 0;
}

function scrambleGlyph(index: number, from: string, to: string, after?: string) {
  let pick = after === undefined ? shuffleKey(index) % runes.length : (runes.indexOf(after) + 1) % runes.length;
  while (runes[pick] === from[index] || runes[pick] === to[index]) pick = (pick + 1) % runes.length;
  return runes[pick];
}

function schedule(mode: DissolveMode, from: string, to: string, columns: number) {
  const stride = columns + 1;
  const tileColumns = Math.ceil(columns / 3);
  const ditherColumns = Math.ceil(columns / 4);
  const length = from.length;
  const keys = new Float64Array(length);
  let count = 0;
  for (let index = 0; index < length; index++) {
    if (from[index] === to[index]) continue;
    const column = index % stride;
    const row = Math.floor(index / stride);
    const tile = Math.floor(row / 2) * tileColumns + Math.floor(column / 3);
    const ditherTile = Math.floor(row / 4) * ditherColumns + Math.floor(column / 4);
    const order = mode === 'dither' ? bayer[(row % 4) * 4 + column % 4] * 8 + shuffleKey(ditherTile) % 8
      : mode === 'cluster' ? (shuffleKey(tile) >>> 3) * 8 + (row % 2) * 3 + column % 3
      : shuffleKey(index);
    // Sort by order, then cell index. The packed key stays below 2^53 on a 512 × 512 grid.
    keys[count++] = order * length + index;
  }
  const cells = keys.subarray(0, count);
  cells.sort();
  return { cells, length };
}

function threshold(mode: DissolveMode, order: number, rank: number, count: number) {
  return mode === 'dither' ? (order + 0.5) / (bayer.length * 8) : (rank + 0.5) / count;
}

/** Prepare the changed cells once. Each later frame applies only newly due changes. */
export function prepareDissolve(mode: DissolveMode, from: string, to: string, columns: number, duration: number) {
  const { cells, length } = schedule(mode, from, to, columns);
  const count = cells.length;

  const output = from.split('');
  let current = from;
  // Allow a normal 60 Hz paint to land inside a short scramble window.
  const half = Math.min(0.4, 17 / duration, Math.max(0.14, 9 / duration));
  let entered = 0;
  let settled = 0;

  function applyUntil(next: number, progress: number, scrambling: boolean) {
    while (next < count) {
      const order = Math.floor(cells[next] / length);
      const center = half + (1 - 2 * half) * threshold(mode, order, next, count);
      if (progress < center) break;
      const group = order * length;
      const groupEnd = group + length;
      do {
        const index = cells[next++] - group;
        output[index] = scrambling ? scrambleGlyph(index, from, to) : to[index];
      } while (next < count && cells[next] < groupEnd);
    }
    return next;
  }

  return (progress: number) => {
    const nextEntered = applyUntil(entered, progress + half, true);
    const nextSettled = applyUntil(settled, progress - half, false);
    if (nextEntered !== entered || nextSettled !== settled) current = output.join('');
    entered = nextEntered;
    settled = nextSettled;
    return current;
  };
}

/** Fade each cell through its swap without changing the shape of either glyph. */
export function prepareHandoff(mode: DissolveMode, from: string, to: string, columns: number, duration: number, startingInk?: Uint8Array) {
  const { cells, length } = schedule(mode, from, to, columns);
  const half = Math.min(37 / duration, Math.max(0.16, 18 / duration));
  const centers = new Float64Array(length);
  centers.fill(-1);
  const scrambling = from.split('');
  const resolving = from.split('');
  let groupStart = 0;
  let previousOrder = -1;
  for (let i = 0; i < cells.length; i++) {
    const order = Math.floor(cells[i] / length);
    if (order !== previousOrder) {
      groupStart = i;
      previousOrder = order;
    }
    const index = cells[i] % length;
    centers[index] = half + (1 - 2 * half) * threshold(mode, order, groupStart, cells.length);
    scrambling[index] = scrambleGlyph(index, from, to);
    resolving[index] = scrambleGlyph(index, from, to, scrambling[index]);
  }

  const output = from.split('');
  const ink = new Uint8Array(length);
  return (progress: number) => {
    const recovered = Math.round(fullInk * Math.min(1, progress / half));
    for (let i = 0; i < length; i++) {
      const center = centers[i];
      const distance = Math.abs(progress - center);
      const changingGlyph = center >= 0 && distance < half * 0.5;
      const fade = center < 0 ? fullInk : changingGlyph ? halfInk : Math.min(fullInk, Math.round(fullInk * distance / half));
      ink[i] = Math.min(fade, (startingInk?.[i] ?? fullInk) + recovered);
      if (changingGlyph) output[i] = progress < center ? scrambling[i] : resolving[i];
      else output[i] = center >= 0 && progress >= center ? to[i] : from[i];
    }
    return { ascii: output.join(''), ink };
  };
}
