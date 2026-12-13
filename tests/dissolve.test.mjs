import assert from 'node:assert/strict';
import { test } from 'node:test';
import { prepareDissolve, prepareHandoff, dissolveModes, fullInk } from '../dist/dissolve.js';

const from = 'A ABCDE\n ABCDE \nA ABCDE\n ABCDE ';
const to = 'AABCDE \nA ABCDE\nAABCDE \nA ABCDE';
const columns = 7;

test('dissolves scramble only changed cells and reach the exact target in distinct orders', () => {
  const midpoints = new Set();
  for (const mode of dissolveModes) {
    const render = prepareDissolve(mode, from, to, columns, 320);
    const repeat = prepareDissolve(mode, from, to, columns, 320);
    assert.equal(render(0), from);
    let previous = from;
    let sawScramble = false;
    for (let step = 1; step <= 100; step++) {
      const progress = step / 100;
      const next = render(progress);
      assert.equal(next, repeat(progress));
      assert.equal(next.length, from.length);
      for (let cell = 0; cell < from.length; cell++) {
        if (from[cell] === to[cell]) assert.equal(next[cell], from[cell]);
        else if (next[cell] !== from[cell] && next[cell] !== to[cell]) sawScramble = true;
        if (previous[cell] === to[cell]) assert.equal(next[cell], to[cell]);
        if (previous[cell] !== from[cell]) assert.notEqual(next[cell], from[cell]);
      }
      if (step === 50) midpoints.add(next);
      previous = next;
    }
    assert.equal(previous, to);
    assert.ok(sawScramble, mode);
    assert.equal(prepareDissolve(mode, 'A', ' ', 1, 320)(1), ' ');
    assert.equal(prepareDissolve(mode, 'A', 'A', 1, 320)(0.5), 'A');
  }
  assert.equal(midpoints.size, 3);
});

test('a single changed cell can scramble at 60 Hz on both sides of the layer cutoff', () => {
  for (const mode of dissolveModes) {
    for (const duration of [40, 60, 79, 80, 81, 100]) {
      const prepare = duration < 80 ? prepareDissolve : prepareHandoff;
      const render = prepare(mode, 'A', 'B', 1, duration);
      const glyphAt = progress => {
        const frame = render(progress);
        return frame.ascii ?? frame;
      };
      let scrambled = false;
      for (let time = 1000 / 60; time < duration; time += 1000 / 60) {
        const glyph = glyphAt(time / duration);
        if (glyph !== 'A' && glyph !== 'B') scrambled = true;
      }
      assert.ok(scrambled, `${mode} at ${duration} ms`);
      assert.equal(glyphAt(1), 'B');
    }
  }
});

test('cluster uses a distinct, staggered order on a sparse grid', () => {
  const source = 'AAAA        \nAAAA        \nAAAA        ';
  const target = source.replaceAll('A', 'B');
  const scatter = prepareDissolve('scatter', source, target, 12, 320);
  const cluster = prepareDissolve('cluster', source, target, 12, 320);
  const samples = [0.2, 0.4, 0.6, 0.8];
  const clustered = samples.map(cluster);
  assert.notDeepEqual(clustered, samples.map(scatter));
  assert.ok(clustered.some(frame => frame.includes('A') && frame.includes('B')));
  assert.equal(cluster(1), target);
});

test('the soft handoff carries temporary glyphs and visible ink into a retarget', () => {
  for (const mode of dissolveModes) {
    const render = prepareHandoff(mode, from, to, columns, 320);
    assert.equal(render(0).ascii, from);
    for (const level of render(0).ink) assert.equal(level, fullInk);
    const { ascii, ink } = render(0.5);
    assert.ok(ink.some(level => level > 0 && level < fullInk), mode);
    let sawScramble = false;
    for (let i = 0; i < ascii.length; i++) {
      if (from[i] === to[i]) {
        assert.equal(ascii[i], from[i]);
        assert.equal(ink[i], fullInk);
      } else if (ascii[i] !== from[i] && ascii[i] !== to[i]) {
        sawScramble = true;
        assert.equal(ink[i], 2);
      }
    }
    assert.ok(sawScramble, mode);
    const retarget = prepareHandoff(mode, ascii, from, columns, 320, ink.slice());
    assert.equal(retarget(0).ascii, ascii);
    assert.deepEqual(retarget(0).ink, ink);
    assert.equal(retarget(1).ascii, from);
    for (const level of retarget(1).ink) assert.equal(level, fullInk);
  }
});
