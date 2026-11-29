// The follow camera's cut-away (ADV-3.6): things between the camera and the explorer shrink, nothing else does.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CUTAWAY, cutAway, cutScale, smoothstep } from './cutaway.ts';

const focus = { x: 0, z: 0 };
const south = { x: 0, z: 1 }; // the camera sits to the south of the explorer

test('ADV-3.6 a tree between the camera and the explorer is fully cut', () => {
  assert.equal(cutAway({ x: 0, z: 2 }, focus, south), 1);
  assert.equal(cutAway({ x: 0.5, z: 3 }, focus, south), 1);
});

test('ADV-3.6 a tree behind the explorer, or far to the side, is left alone', () => {
  assert.equal(cutAway({ x: 0, z: -3 }, focus, south), 0);
  assert.equal(cutAway({ x: 4, z: 2 }, focus, south), 0);
});

test('ADV-3.6 a tree past the point where the camera clears the treetops is left alone', () => {
  assert.equal(cutAway({ x: 0, z: 7 }, focus, south), 0);
});

test('ADV-3.6 the cut eases in as the explorer walks past, with no jumps', () => {
  let prev = cutAway({ x: 0, z: 2 }, focus, south);
  for (let side = 0.1; side <= 3; side += 0.1) {
    const now = cutAway({ x: side, z: 2 }, focus, south);
    assert.ok(now <= prev + 1e-12, `grows with distance at ${side}`);
    assert.ok(prev - now < 0.35, `no jump at ${side}`);
    prev = now;
  }
  assert.equal(prev, 0);
});

test('ADV-3.6 it follows the camera: turning the camera turns the cut-away', () => {
  const east = { x: 1, z: 0 };
  assert.equal(cutAway({ x: 2, z: 0 }, focus, east), 1);
  assert.equal(cutAway({ x: 0, z: 4 }, focus, east), 0);
});

test('ADV-3.6 a fully cut tree shrinks to the floor height, an untouched one keeps its size', () => {
  assert.equal(cutScale(0), 1);
  assert.ok(Math.abs(cutScale(1) - CUTAWAY.floor) < 1e-12);
  assert.ok(cutScale(0.5) > CUTAWAY.floor && cutScale(0.5) < 1);
});

test('ADV-3.6 smoothstep matches the shader (0 below, 1 above, 0.5 midway)', () => {
  assert.equal(smoothstep(1, 2, 0), 0);
  assert.equal(smoothstep(1, 2, 3), 1);
  assert.equal(smoothstep(1, 2, 1.5), 0.5);
});
