import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cleanName, pickName } from './naming.ts';

test('DAY-6.2 names are 3–24 letters and spaces, tidied and title-cased', () => {
  assert.equal(cleanName('  gull   rock '), 'Gull Rock');
  assert.equal(cleanName('MAYBE KEY'), 'Maybe Key');
  assert.equal(cleanName('ab'), null);
  assert.equal(cleanName('a'.repeat(25)), null);
  assert.equal(cleanName('Isle 2'), null);
  assert.equal(
    cleanName('Buried a deep chest on Gullrock. Can you read my map?'),
    null
  );
});

test('DAY-6.2 banned words, removed and deleted replies never win', () => {
  assert.equal(cleanName('Shit Island'), null);
  assert.equal(cleanName('Reddit Rock'), null);
  const r = pickName([
    {
      id: 't1_a',
      author: 'a',
      body: 'Bad Word Fuck',
      score: 99,
      removed: false,
    },
    { id: 't1_b', author: 'b', body: 'Hidden Cove', score: 50, removed: true },
    {
      id: 't1_g',
      author: '[deleted]',
      body: 'Ghost Bay',
      score: 40,
      removed: false,
    },
    { id: 't1_c', author: 'c', body: 'Salt Tooth', score: 12, removed: false },
    { id: 't1_d', author: 'd', body: 'Crab Hollow', score: 12, removed: false },
  ]);
  // COM-1.9: the winner's comment id comes along, so deleting it can clear the credit.
  assert.deepEqual(r, { name: 'Salt Tooth', by: 'c', commentId: 't1_c' });
  assert.equal(pickName([]), null);
});
