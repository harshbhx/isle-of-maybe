import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mapStory, missStory } from './miss.ts';

const chest = { x: 20, y: 20 };

test('HUNT-4.7 the headline is the nearest hole, not the map: 2 paces is close', () => {
  assert.deepEqual(
    missStory(
      [
        { x: 10, y: 30 },
        { x: 22, y: 21 },
      ],
      chest,
      'shovels'
    ),
    { k: 'close', d: 2 }
  );
});

test('HUNT-4.7 beyond 3 paces the player missed by that many', () => {
  assert.deepEqual(missStory([{ x: 26, y: 20 }], chest, 'gaveUp'), {
    k: 'missedBy',
    d: 6,
  });
});

test('HUNT-4.7 no holes: the tide got there first, or the chest stays buried', () => {
  assert.deepEqual(missStory([], chest, 'tide'), { k: 'tide' });
  assert.deepEqual(missStory([], chest, 'gaveUp'), { k: 'gaveUp' });
});

test('HUNT-4.7 the second line is the map: spot on, off, or far off', () => {
  assert.deepEqual(mapStory(0), { k: 'spotOn' });
  assert.deepEqual(mapStory(4), { k: 'off', d: 4 });
  assert.deepEqual(mapStory(12), { k: 'far', d: 12 });
  assert.equal(mapStory(null), null);
});
