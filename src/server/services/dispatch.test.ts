import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays } from '../../shared/day.ts';
import { tierProgress } from '../../shared/scoring.ts';
import { K } from '../store/keys.ts';
import { FakeKv } from '../testing/fake-kv.ts';
import {
  DAY,
  NOW,
  addChart,
  alice,
  anon,
  bob,
  postDay,
} from '../testing/fixtures.ts';
import { dispatchFor } from './dispatch.ts';
import { initFor } from './init.ts';
import { markStreak, readStreak } from './streak.ts';

const DAY_MS = 86_400_000;

test('DAY-4.1 finishing hunts sets one bit per UTC day, in a key that expires', async () => {
  const kv = new FakeKv();
  for (const i of [3, 2, 1]) await markStreak(kv, alice.id, NOW - i * DAY_MS);
  await markStreak(kv, alice.id, NOW - DAY_MS);
  assert.equal(await readStreak(kv, alice.id, NOW), 3);
  await markStreak(kv, alice.id, NOW);
  assert.equal(await readStreak(kv, alice.id, NOW), 4);
  assert.deepEqual(kv.keysWithoutTtl(), []);
  assert.ok(kv.data.has(K.streak(alice.id, 2026)));
});

test('DAY-4.1 a hunt the tide ended while the game was closed counts for the day it ended', async () => {
  const kv = new FakeKv();
  const d1 = DAY;
  const d2 = addDays(DAY, 1);
  const d3 = addDays(DAY, 2);
  for (const d of [d1, d2, d3]) await postDay(kv, Date.parse(`${d}T00:00:11Z`));
  const { startHunt, giveUp } = await import('./hunts.ts');
  await startHunt(
    kv,
    alice,
    d1,
    `cap-${d1}-0`,
    'h1',
    Date.parse(`${d1}T12:00:00Z`)
  );
  await giveUp(kv, alice, 'h1', Date.parse(`${d1}T12:01:00Z`));
  // Day 2: a hunt started and left; the tide ends it at 12:02:30 that day.
  await startHunt(
    kv,
    alice,
    d2,
    `cap-${d2}-0`,
    'h2',
    Date.parse(`${d2}T12:00:00Z`)
  );
  // Day 3: reopening day 2's post ends that hunt now (HUNT-2.5), but it counts for day 2.
  await initFor(kv, alice, d2, Date.parse(`${d3}T09:00:00Z`));
  assert.equal(
    await readStreak(kv, alice.id, Date.parse(`${d3}T09:00:01Z`)),
    2
  );
});

test('DAY-4.2 the streak reads last year’s key on 1 January', async () => {
  const kv = new FakeKv();
  const jan2 = Date.parse('2027-01-02T09:00:00Z');
  for (const i of [3, 2, 1, 0])
    await markStreak(kv, alice.id, jan2 - i * DAY_MS);
  assert.equal(await readStreak(kv, alice.id, jan2), 4);
});

/** Bob charted on each of the last few days; days with no chart are skipped. */
const charted = async (
  kv: FakeKv,
  daysAgo: number,
  id: string,
  finds: number,
  depth = 'deep'
): Promise<void> => {
  const day = addDays(DAY, -daysAgo);
  await addChart(kv, { id, author: bob, day, depth });
  await kv.hSet(K.userDay(bob.id, day), { chartId: id });
  await kv.hSet(K.chartStats(id), {
    attempts: String(finds * 2),
    finds: String(finds),
    trueVotes: '2',
    cursedVotes: '1',
  });
};

test('DAY-5.1 the Dispatch lists your charts from the last 3 days with live counts', async () => {
  const kv = new FakeKv();
  for (const d of [1, 3, 4]) await postDay(kv, NOW - d * DAY_MS);
  await charted(kv, 1, 'b1', 4);
  await charted(kv, 3, 'b3', 1, 'shallow');
  await charted(kv, 4, 'b4', 9);
  const d = await dispatchFor(kv, bob, DAY, 6);
  assert.deepEqual(
    d.charts.map((c) => c.chartId),
    ['b1', 'b3']
  );
  const [b1] = d.charts;
  assert.ok(b1 !== undefined);
  assert.equal(b1.attempts, 8);
  assert.equal(b1.finds, 4);
  assert.equal(b1.trueVotes, 2);
  assert.equal(b1.cursedVotes, 1);
  assert.equal(b1.salvage, 4 * 30);
  assert.equal(d.charts[1]?.salvage, 10);
  assert.deepEqual(d.tier, {
    tier: 'mapmaker',
    finds: 6,
    next: { tier: 'navigator', at: 25 },
  });
  assert.equal(JSON.stringify(d).includes('chest'), false);
  assert.ok(b1.island.seed.length > 0 && b1.pieces.length > 0);
  assert.deepEqual((await dispatchFor(kv, anon, DAY, 0)).charts, []);
});

test('DAY-5.1 init carries the streak and the Dispatch', async () => {
  const kv = new FakeKv();
  await postDay(kv, NOW - DAY_MS);
  await postDay(kv);
  await charted(kv, 1, 'b1', 2);
  await markStreak(kv, bob.id, NOW - DAY_MS);
  const r = await initFor(kv, bob, DAY, NOW);
  assert.equal(r.user.streak, 1);
  assert.equal(r.dispatch.charts.length, 1);
  assert.equal((await initFor(kv, anon, DAY, NOW)).user.streak, 0);
});

test('DAY-5.1 tier progress names the next tier and its threshold', () => {
  assert.deepEqual(tierProgress(0), {
    tier: 'deckhand',
    finds: 0,
    next: { tier: 'mapmaker', at: 5 },
  });
  assert.deepEqual(tierProgress(30), {
    tier: 'navigator',
    finds: 30,
    next: { tier: 'cartographer', at: 75 },
  });
  assert.equal(tierProgress(500).next, null);
});

test('CHART-4.1 init gives your own chest, grade and chart stats to you and nobody else', async () => {
  const kv = new FakeKv();
  await postDay(kv);
  await kv.hSet(K.userDay(bob.id, DAY), {
    buried: '1',
    chestX: '20',
    chestY: '21',
    chartId: 'bobs',
    grade: 'steady',
  });
  await addChart(kv, { id: 'bobs', author: bob });
  await kv.hSet(K.chartStats('bobs'), { attempts: '4', finds: '1' });
  const mine = await initFor(kv, bob, DAY, NOW);
  assert.deepEqual(mine.user.chest?.at, { x: 20, y: 21 });
  assert.equal(mine.user.chest?.grade, 'steady');
  assert.equal(mine.user.chest?.attempts, 4);
  assert.equal((await initFor(kv, anon, DAY, NOW)).user.chest, null);
  assert.equal(
    JSON.stringify(
      await initFor(kv, { id: 't2_eve', name: 'eve', loggedIn: true }, DAY, NOW)
    ).includes('"x":20,"y":21'),
    false
  );
});
