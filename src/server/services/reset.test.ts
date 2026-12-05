import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Reveal } from '../../shared/api.ts';
import { aStar, walkable } from '../../shared/path.ts';
import type { Tile } from '../../shared/types.ts';
import { createApi } from '../routes/app.ts';
import { K } from '../store/keys.ts';
import { TTL } from '../store/kv.ts';
import { FakeKv } from '../testing/fake-kv.ts';
import {
  DAY,
  NOW,
  addChart,
  alice,
  bob,
  carol,
  postDay,
} from '../testing/fixtures.ts';
import type { Actor } from './actor.ts';
import { readChart } from './charts.ts';
import { applySteps, dig, startHunt } from './hunts.ts';
import { requireDay } from './island.ts';
import { resetMyDay } from './reset.ts';
import { readStreak } from './streak.ts';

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

// --- Replays after a reset add nothing shared (COM-1.8) ---

/** Bob's chart with its chest a few walkable steps from the dock, and the route there. */
const findable = async (): Promise<{
  kv: FakeKv;
  chest: Tile;
  route: Tile[];
}> => {
  const kv = new FakeKv();
  await postDay(kv);
  const { island } = await requireDay(kv, DAY);
  for (let y = island.dock.y - 8; y < island.dock.y; y++) {
    for (let x = island.dock.x - 6; x <= island.dock.x + 6; x++) {
      if (!walkable(island.terrain, x, y)) continue;
      const route = aStar(island.terrain, island.dock, { x, y });
      if (route === null || route.length <= 4) continue;
      const chest = { x, y };
      await addChart(kv, { id: 'bobs', author: bob, chest, depth: 'deep' });
      return { kv, chest, route };
    }
  }
  throw new Error('no findable chest near the dock');
};

/** Walk to the chest and dig it up. */
const findIt = async (
  kv: FakeKv,
  huntId: string,
  chest: Tile,
  route: Tile[]
): Promise<Reveal> => {
  await startHunt(kv, alice, DAY, 'bobs', huntId);
  await applySteps(kv, alice, huntId, 0, route.slice(1));
  const r = await dig(kv, alice, huntId, chest, NOW);
  assert.ok(r.found && r.reveal !== undefined);
  return r.reveal;
};

/** Everything except the moderator's own records: wallet, boards, counts, stats, author, wear. */
const sharedState = (kv: FakeKv): Record<string, unknown> => {
  const own = [
    /^user:t2_alice:(day|seen|hunted|replay|streak)/,
    /^hunt:/,
    /^rl:/,
  ];
  const out: Record<string, unknown> = {};
  for (const [key, e] of kv.data) {
    if (own.some((r) => r.test(key))) continue;
    out[key] = e.kind === 'str' ? e.v : Object.fromEntries(e.v);
  }
  return out;
};

test('COM-1.8 a replayed find returns its gold but adds nothing shared, however often it is replayed', async () => {
  const { kv, chest, route } = await findable();
  const first = await findIt(kv, 'h0', chest, route);
  assert.ok(first.gold > 0);
  const before = sharedState(kv);
  // What the first, real find paid; the replays must leave every one of these alone.
  assert.equal(await kv.hGet(K.user(alice.id), 'gold'), String(first.gold));
  assert.equal(await kv.zScore(K.boardGoldDay(DAY), alice.id), first.gold);
  assert.equal(await kv.hGet(K.dayCounts(DAY), 'found'), '1');
  assert.equal(await kv.hGet(K.user(bob.id), 'finds'), '1');
  assert.equal(await kv.zScore(K.boardCartographers(), bob.id), 1);

  for (const id of ['r1', 'r2']) {
    await resetMyDay(kv, alice.id, 't3_day');
    const again = await findIt(kv, id, chest, route);
    // The player still sees the same reveal and gold, and their own day record moves.
    assert.deepEqual(again, first);
    assert.equal(await kv.hGet(K.userDay(alice.id, DAY), 'finished'), '1');
    assert.equal(await kv.hGet(K.userDay(alice.id, DAY), 'found'), '1');
    assert.equal(await kv.hGet(K.userHunted(alice.id), 'bobs'), 'found');
    assert.deepEqual(sharedState(kv), before, `after replay ${id}`);
  }
  // The streak still counts the day; the replay mark expires like the day's charts.
  assert.equal(await readStreak(kv, alice.id, NOW), 1);
  assert.equal(kv.ttl.get(K.userReplay(alice.id, DAY)), TTL.replay);
});

test('COM-1.8 a replay’s chest is a real chart without a second buried count, and no live message goes out', async () => {
  const { kv, chest, route } = await findable();
  const announced: string[] = [];
  let who: Actor = alice;
  const api = createApi({
    kv,
    actor: () => who,
    postDay: async () => DAY,
    now: () => NOW,
    newId: () => 'alices2',
    announce: async (_day, kind) => {
      announced.push(`${who.id} ${kind}`);
    },
    ghost: async () => {},
    sharePort: { upload: async () => 'u', comment: async () => 't1_c' },
  });
  const call = (path: string, body: unknown) =>
    api.request(path, { method: 'POST', body: JSON.stringify(body) });

  await resetMyDay(kv, alice.id, 't3_day');
  await startHunt(kv, alice, DAY, 'bobs', 'r1');
  await applySteps(kv, alice, 'r1', 0, route.slice(1));
  assert.equal(
    (await call('/hunt/dig', { huntId: 'r1', at: chest })).status,
    200
  );
  const spot = route[1];
  assert.ok(spot !== undefined);
  assert.equal((await call('/bury', { at: spot })).status, 200);
  const piece = { k: 'x', x: spot.x, y: spot.y };
  assert.equal((await call('/chart', { pieces: [piece] })).status, 200);
  assert.deepEqual(announced, []);
  assert.equal(await kv.hGet(K.dayCounts(DAY), 'buried'), undefined);
  assert.equal(await kv.hGet(K.dayCounts(DAY), 'found'), undefined);
  // The chart is real: another player can hunt it, and their find is announced as usual.
  assert.equal((await readChart(kv, 'alices2'))?.authorId, alice.id);
  who = carol;
  await startHunt(kv, carol, DAY, 'alices2', 'c1');
  await startHunt(kv, carol, DAY, 'bobs', 'c2');
  await applySteps(kv, carol, 'c2', 0, route.slice(1));
  assert.equal(
    (await call('/hunt/dig', { huntId: 'c2', at: chest })).status,
    200
  );
  assert.deepEqual(announced, [`${carol.id} found`]);
  assert.equal(await kv.hGet(K.dayCounts(DAY), 'found'), '1');
});
