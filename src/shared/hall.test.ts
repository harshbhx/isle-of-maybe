import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ChartPublic } from './api.ts';
import { goldenOf } from './hall.ts';

const chart = (attempts: number, finds: number): ChartPublic =>
  ({ id: `c${attempts}-${finds}`, attempts, finds }) as unknown as ChartPublic;

test('COM-4.5 the Golden Map needs 3 tries and 1 find', () => {
  assert.equal(goldenOf([]), null);
  assert.equal(goldenOf([chart(2, 2)]), null);
  assert.equal(goldenOf([chart(9, 0)]), null);
  assert.equal(goldenOf([chart(3, 1)])?.id, 'c3-1');
});

test('COM-4.5 only the top chart can be crowned', () => {
  assert.equal(goldenOf([chart(1, 0), chart(9, 9)]), null);
});
