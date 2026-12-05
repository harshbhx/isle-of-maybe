import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { MyChestState } from './api.ts';
import { nextStep, unfinishedChart } from './next-step.ts';

/** Nothing buried yet. */
const none = { buried: false, chartId: null, chest: null };
const chest: MyChestState = {
  at: { x: 7, y: 9 },
  depth: 'deep',
  grade: null,
  attempts: 0,
  finds: 0,
};
/** Buried today, chart never sent (CHART-3.5). */
const unsent = { buried: true, chartId: null, chest };

test('DAY-3.7 a new or logged-out player is invited to set sail', () => {
  assert.deepEqual(
    nextStep({ loggedIn: true, huntsToday: 0, huntsLeft: 3, ...none }, true),
    { k: 'sail' }
  );
  assert.deepEqual(
    nextStep({ loggedIn: false, huntsToday: 0, huntsLeft: 0, ...none }, true),
    { k: 'sail' }
  );
});

test('DAY-3.7 after a hunt the button offers another, with hunts left', () => {
  assert.deepEqual(
    nextStep({ loggedIn: true, huntsToday: 1, huntsLeft: 2, ...none }, true),
    { k: 'again', left: 2 }
  );
});

test('DAY-3.7 with no hunts left the button opens the day', () => {
  assert.deepEqual(
    nextStep({ loggedIn: true, huntsToday: 3, huntsLeft: 0, ...none }, true),
    { k: 'day' }
  );
});

test('DAY-3.7 an unfinished hunt makes the button say Resume, before hunts left', () => {
  assert.deepEqual(
    nextStep(
      {
        loggedIn: true,
        huntsToday: 1,
        huntsLeft: 2,
        ...none,
        openHunt: { k: 'live' },
      },
      true
    ),
    { k: 'resume' }
  );
});

test('DAY-3.7 a hunt the tide ended while away makes the button show how it ended', () => {
  assert.deepEqual(
    nextStep(
      {
        loggedIn: true,
        huntsToday: 3,
        huntsLeft: 0,
        ...none,
        openHunt: { k: 'ended' },
      },
      true
    ),
    { k: 'ended' }
  );
});

test('DAY-3.7 a chest buried with no chart makes the button say Finish your chart, before hunts left or the day', () => {
  for (const huntsLeft of [2, 0])
    assert.deepEqual(
      nextStep(
        { loggedIn: true, huntsToday: 3 - huntsLeft, huntsLeft, ...unsent },
        true
      ),
      { k: 'chart' }
    );
});

test('DAY-3.7 an open hunt still comes before the unfinished chart', () => {
  assert.deepEqual(
    nextStep(
      {
        loggedIn: true,
        huntsToday: 2,
        huntsLeft: 1,
        ...unsent,
        openHunt: { k: 'live' },
      },
      true
    ),
    { k: 'resume' }
  );
  assert.deepEqual(
    nextStep(
      {
        loggedIn: true,
        huntsToday: 2,
        huntsLeft: 1,
        ...unsent,
        openHunt: { k: 'ended' },
      },
      true
    ),
    { k: 'ended' }
  );
});

test('CHART-3.5 a chest buried today with no chart reopens its editor at that chest', () => {
  assert.equal(unfinishedChart(unsent, true), chest);
});

test('CHART-3.5 a sent chart, or nothing buried, opens no editor', () => {
  assert.equal(unfinishedChart({ ...unsent, chartId: 'c1' }, true), null);
  assert.equal(unfinishedChart(none, true), null);
  // Logged out: the server never returns a chest, so there is nothing to chart.
  assert.equal(unfinishedChart({ ...unsent, chest: null }, true), null);
});

test('CHART-3.5 an old post never reopens the editor: only today takes a chart', () => {
  assert.equal(unfinishedChart(unsent, false), null);
  assert.deepEqual(
    nextStep({ loggedIn: true, huntsToday: 1, huntsLeft: 2, ...unsent }, false),
    { k: 'again', left: 2 }
  );
});
