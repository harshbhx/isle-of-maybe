import { test } from 'node:test';
import assert from 'node:assert/strict';
import { walkedTrail } from './trail.ts';

const line = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ x: i % 40, y: Math.floor(i / 40) }));

test('HUNT-4.6 the trail keeps every step of a short walk and drops repeats', () => {
  const t = walkedTrail([
    { x: 1, y: 1 },
    { x: 1, y: 1 },
    { x: 2, y: 1 },
    { x: 2, y: 2 },
    { x: 2, y: 2 },
  ]);
  assert.deepEqual(t, [
    { x: 1, y: 1 },
    { x: 2, y: 1 },
    { x: 2, y: 2 },
  ]);
});

test('HUNT-4.6 a long walk is thinned to 200 dots that keep the start and the end', () => {
  const steps = line(900);
  const t = walkedTrail(steps);
  assert.equal(t.length, 200);
  assert.deepEqual(t[0], steps[0]);
  assert.deepEqual(t[199], steps[899]);
});

test('HUNT-4.6 an empty walk draws nothing', () => {
  assert.deepEqual(walkedTrail([]), []);
});
