import assert from 'node:assert/strict';
import { test } from 'node:test';
import { K } from '../store/keys.ts';
import { FakeKv } from '../testing/fake-kv.ts';
import {
  DAY,
  NOW,
  addChart,
  alice,
  bob,
  postDay,
} from '../testing/fixtures.ts';
import { readChart } from './charts.ts';
import { startHunt } from './hunts.ts';
import { resetMyDay } from './reset.ts';

const setup = async (): Promise<FakeKv> => {
  const kv = new FakeKv();
  await postDay(kv);
  await addChart(kv, { id: 'bobs', author: bob });
  await addChart(kv, { id: 'old', author: bob, day: '2026-12-01' });
  await addChart(kv, { id: 'alices', author: alice });
  await kv.hSet(K.userDay(alice.id, DAY), {
    chartId: 'alices',
    hunts: '2',
    finished: '1',
    found: '1',
    grade: 'sharp',
  });
  await kv.hSet(K.userHunted(alice.id), { bobs: 'found', old: 'missed' });
  await kv.hSet(K.seen(alice.id, DAY), { a: '1' });
  await kv.hSet(K.user(alice.id), { gold: '120' });
  return kv;
};

test('COM-1.7 reset clears only the caller’s own day on that post, chart included', async () => {
  const kv = await setup();
  await kv.hSet(K.userDay(bob.id, DAY), { hunts: '1', finished: '1' });
  const r = await resetMyDay(kv, alice.id, 't3_day');
  assert.deepEqual(r, { k: 'reset', day: DAY, chartDeleted: true });
  assert.deepEqual(await kv.hGetAll(K.userDay(alice.id, DAY)), {});
  assert.deepEqual(await kv.hGetAll(K.seen(alice.id, DAY)), {});
  assert.equal(await readChart(kv, 'alices'), null);
  // Another day's mark and other players stay; earnings stay.
  assert.deepEqual(await kv.hGetAll(K.userHunted(alice.id)), { old: 'missed' });
  assert.equal(await kv.hGet(K.userDay(bob.id, DAY), 'hunts'), '1');
  assert.ok((await readChart(kv, 'bobs')) !== null);
  assert.equal(await kv.hGet(K.user(alice.id), 'gold'), '120');
});

test('COM-1.7 after a reset the moderator can hunt the same chart again; the old hunt is gone', async () => {
  const kv = new FakeKv();
  await postDay(kv);
  await addChart(kv, { id: 'bobs', author: bob });
  await startHunt(kv, alice, DAY, 'bobs', 'h1', NOW);
  await kv.hSet(K.userHunted(alice.id), { bobs: 'missed' });
  await resetMyDay(kv, alice.id, 't3_day');
  assert.deepEqual(await kv.hGetAll(K.hunt('h1')), {});
  assert.equal(
    (await startHunt(kv, alice, DAY, 'bobs', 'h2', NOW)).huntId,
    'h2'
  );
});

test('COM-1.7 a post that is not an island changes nothing', async () => {
  const kv = await setup();
  assert.deepEqual(await resetMyDay(kv, alice.id, 't3_other'), {
    k: 'notIsland',
  });
  assert.equal(await kv.hGet(K.userDay(alice.id, DAY), 'hunts'), '2');
  assert.ok((await readChart(kv, 'alices')) !== null);
});
