import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextStep } from './next-step.ts';

test('DAY-3.7 a new or logged-out player is invited to set sail', () => {
  assert.deepEqual(nextStep({ loggedIn: true, huntsToday: 0, huntsLeft: 3 }), {
    k: 'sail',
  });
  assert.deepEqual(nextStep({ loggedIn: false, huntsToday: 0, huntsLeft: 0 }), {
    k: 'sail',
  });
});

test('DAY-3.7 after a hunt the button offers another, with hunts left', () => {
  assert.deepEqual(nextStep({ loggedIn: true, huntsToday: 1, huntsLeft: 2 }), {
    k: 'again',
    left: 2,
  });
});

test('DAY-3.7 with no hunts left the button opens the day', () => {
  assert.deepEqual(nextStep({ loggedIn: true, huntsToday: 3, huntsLeft: 0 }), {
    k: 'day',
  });
});
