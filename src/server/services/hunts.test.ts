import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aStar, leanTo, revealAround, walkable } from '../../shared/path.ts';
import { HUNT_SECONDS, coastDistance } from '../../shared/tide.ts';
import { idx, type Tile } from '../../shared/types.ts';
import { rateLimit } from '../routes/http-limits.ts';
import { ApiError } from '../store/errors.ts';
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
import { requireDay } from './island.ts';
import { applySteps, dig, giveUp, openHuntFor, startHunt } from './hunts.ts';
import { deleteChart } from './reports.ts';
import { hasSeen, readSeen } from './seen.ts';
import { readStreak } from './streak.ts';

/** A walkable chest tile a few steps from the dock, and the route there. */
const setup = async (): Promise<{ kv: FakeKv; chest: Tile; route: Tile[] }> => {
  const kv = new FakeKv();
  await postDay(kv);
  const { island } = await requireDay(kv, DAY);
  let chest: Tile | null = null;
  let route: Tile[] | null = null;
  for (let y = island.dock.y - 8; y < island.dock.y && chest === null; y++) {
    for (let x = island.dock.x - 6; x <= island.dock.x + 6; x++) {
      if (!walkable(island.terrain, x, y)) continue;
      const r = aStar(island.terrain, island.dock, { x, y });
      if (r !== null && r.length > 4) {
        chest = { x, y };
        route = r;
        break;
      }
    }
  }
  assert.ok(chest !== null && route !== null);
  await addChart(kv, {
    id: 'bobs',
    author: bob,
    chest,
    depth: 'deep',
    pieces: [{ k: 'x', x: chest.x + 1, y: chest.y }],
  });
  return { kv, chest, route };
};

const has = (o: unknown, chest: Tile): boolean =>
  JSON.stringify(o).includes(`"chest":{"x":${chest.x},"y":${chest.y}}`);

test('HUNT-2.1 a hunt starts at the dock with 3 shovels', async () => {
  const { kv } = await setup();
  const { island } = await requireDay(kv, DAY);
  const r = await startHunt(kv, alice, DAY, 'bobs', 'h1');
  assert.deepEqual(r, {
    huntId: 'h1',
    at: island.dock,
    shovels: 3,
    clock: null,
  });
});

test('HUNT-2.2 a fourth hunt in a day is refused', async () => {
  const { kv } = await setup();
  for (const id of ['bobs', `cap-${DAY}-0`, `cap-${DAY}-1`])
    await startHunt(kv, alice, DAY, id, `h-${id}`);
  await assert.rejects(
    startHunt(kv, alice, DAY, `cap-${DAY}-2`, 'h4'),
    (e: unknown) => e instanceof ApiError && e.code === 'conflict'
  );
});

test('HUNT-1.2 / HUNT-2.3 own, repeated and (logged out) player charts are refused', async () => {
  const { kv } = await setup();
  await assert.rejects(startHunt(kv, bob, DAY, 'bobs', 'x1'), ApiError);
  await startHunt(kv, alice, DAY, 'bobs', 'x2');
  await assert.rejects(startHunt(kv, alice, DAY, 'bobs', 'x3'), ApiError);
  await assert.rejects(startHunt(kv, anon, DAY, 'bobs', 'x4'), ApiError);
  const r = await startHunt(kv, anon, DAY, `cap-${DAY}-0`, 'x5');
  assert.equal(r.shovels, 3);
});

test('HUNT-3.1 illegal steps are rejected and change nothing', async () => {
  const { kv, route } = await setup();
  const { island } = await requireDay(kv, DAY);
  await startHunt(kv, alice, DAY, 'bobs', 'h');
  const jump = { x: island.dock.x, y: island.dock.y - 2 };
  await assert.rejects(applySteps(kv, alice, 'h', 0, [jump]), ApiError);
  const water = { x: island.dock.x, y: island.dock.y + 1 };
  await assert.rejects(applySteps(kv, alice, 'h', 0, [water]), ApiError);
  const ok = route.slice(1, 3);
  await assert.rejects(applySteps(kv, alice, 'h', 0, [...ok, jump]), ApiError);
  assert.equal(await kv.hGet(K.hunt('h'), 'index'), '0');
  await assert.rejects(applySteps(kv, bob, 'h', 0, ok), ApiError);
});

test('HUNT-3.2 / HUNT-3.3 steps reveal tiles and resent batches are no-ops', async () => {
  const { kv, route } = await setup();
  await startHunt(kv, alice, DAY, 'bobs', 'h');
  const batch = route.slice(1, 4);
  const a = await applySteps(kv, alice, 'h', 0, batch);
  const b = await applySteps(kv, alice, 'h', 0, batch);
  assert.deepEqual(a, b);
  assert.equal(a.index, 3);
  const mask = await readSeen(kv, alice.id, DAY);
  for (const t of batch)
    for (const i of revealAround(t, 3)) assert.ok(hasSeen(mask, i));
  await assert.rejects(
    applySteps(kv, alice, 'h', 5, route.slice(4, 5)),
    ApiError
  );
});

test('HUNT-4.1 you can only dig where you stand, and a near dig finds the chest', async () => {
  const { kv, chest, route } = await setup();
  await startHunt(kv, alice, DAY, 'bobs', 'h');
  await assert.rejects(dig(kv, alice, 'h', chest, NOW), ApiError);
  await applySteps(kv, alice, 'h', 0, route.slice(1));
  const r = await dig(kv, alice, 'h', chest, NOW);
  assert.equal(r.found, true);
  assert.equal(r.done, true);
});

test('HUNT-4.3 the chest is in no response before the hunt ends', async () => {
  const { kv, chest, route } = await setup();
  const responses: unknown[] = [];
  responses.push(await startHunt(kv, alice, DAY, 'bobs', 'h'));
  responses.push(await applySteps(kv, alice, 'h', 0, route.slice(1, -1)));
  const far = route[route.length - 2];
  assert.ok(far !== undefined);
  const miss = await dig(kv, alice, 'h', far, NOW);
  if (!miss.done) {
    responses.push(miss);
    for (const r of responses) assert.equal(has(r, chest), false);
    const last = route[route.length - 1];
    assert.ok(last !== undefined);
    responses.push(await applySteps(kv, alice, 'h', route.length - 2, [last]));
    assert.equal(has(responses[responses.length - 1], chest), false);
    const end = await dig(kv, alice, 'h', last, NOW);
    assert.equal(has(end, chest), true);
  }
});

/** Two more tiles near the dock, each at least 2 paces from the chest, with the walk to each. */
const twoMissSpots = async (
  kv: FakeKv,
  chest: Tile
): Promise<{ spot: Tile; path: Tile[] }[]> => {
  const { island } = await requireDay(kv, DAY);
  const far = (t: Tile): boolean =>
    Math.max(Math.abs(t.x - chest.x), Math.abs(t.y - chest.y)) >= 2;
  const out: { spot: Tile; path: Tile[] }[] = [];
  let from = island.dock;
  for (let r = 1; r <= 4 && out.length < 2; r++)
    for (
      let y = island.dock.y - r;
      y <= island.dock.y + r && out.length < 2;
      y++
    )
      for (
        let x = island.dock.x - r;
        x <= island.dock.x + r && out.length < 2;
        x++
      ) {
        const t = { x, y };
        if (!walkable(island.terrain, x, y) || !far(t)) continue;
        if (
          (t.x === from.x && t.y === from.y) ||
          out.some((o) => o.spot.x === x && o.spot.y === y)
        )
          continue;
        const path = aStar(island.terrain, from, t);
        if (path === null) continue;
        out.push({ spot: t, path: path.slice(1) });
        from = t;
      }
  assert.equal(out.length, 2);
  return out;
};

test('HUNT-4.2 three misses end the hunt with a reveal of the chart error', async () => {
  const { kv, chest } = await setup();
  const { island } = await requireDay(kv, DAY);
  await startHunt(kv, alice, DAY, 'bobs', 'h');
  // Three different holes: one shovel per hole (HUNT-4.8).
  await dig(kv, alice, 'h', island.dock, NOW);
  let index = 0;
  let last: Awaited<ReturnType<typeof dig>> | null = null;
  for (const { spot, path } of await twoMissSpots(kv, chest)) {
    index = (await applySteps(kv, alice, 'h', index, path)).index;
    last = await dig(kv, alice, 'h', spot, NOW);
  }
  assert.ok(last !== null);
  assert.equal(last.done, true);
  assert.equal(last.reveal?.found, false);
  assert.deepEqual(last.reveal?.chest, chest);
  assert.deepEqual(last.reveal?.chartX, { x: chest.x + 1, y: chest.y });
  assert.equal(last.reveal?.distance, 1);
  assert.equal(last.reveal?.gold, 0);
  await assert.rejects(dig(kv, alice, 'h', island.dock, NOW), ApiError);
});

test('HUNT-4.10 the miss that leaves one shovel says which way the chest lies, and nothing else does', async () => {
  const { kv, chest } = await setup();
  const { island } = await requireDay(kv, DAY);
  await startHunt(kv, alice, DAY, 'bobs', 'h');
  const first = await dig(kv, alice, 'h', island.dock, NOW);
  assert.equal(first.shovelsLeft, 2);
  assert.equal(first.lean, undefined);
  let index = 0;
  const results: Awaited<ReturnType<typeof dig>>[] = [];
  const spots: Tile[] = [];
  for (const { spot, path } of await twoMissSpots(kv, chest)) {
    index = (await applySteps(kv, alice, 'h', index, path)).index;
    results.push(await dig(kv, alice, 'h', spot, NOW));
    spots.push(spot);
  }
  const [second, third] = results;
  assert.ok(
    second !== undefined && third !== undefined && spots[0] !== undefined
  );
  assert.equal(second.shovelsLeft, 1);
  assert.equal(second.done, false);
  assert.equal(second.lean, leanTo(spots[0], chest));
  assert.equal(third.done, true);
  assert.equal(third.lean, undefined);
});

test('HUNT-4.10 leanTo names the 8 map directions, up being up the map', () => {
  const o = { x: 10, y: 10 };
  assert.equal(leanTo(o, { x: 10, y: 4 }), 'n');
  assert.equal(leanTo(o, { x: 15, y: 5 }), 'ne');
  assert.equal(leanTo(o, { x: 16, y: 11 }), 'e');
  assert.equal(leanTo(o, { x: 14, y: 14 }), 'se');
  assert.equal(leanTo(o, { x: 10, y: 17 }), 's');
  assert.equal(leanTo(o, { x: 6, y: 14 }), 'sw');
  assert.equal(leanTo(o, { x: 3, y: 10 }), 'w');
  assert.equal(leanTo(o, { x: 5, y: 5 }), 'nw');
});

test('HUNT-4.8 digging the same hole twice is refused and keeps the shovel', async () => {
  const { kv } = await setup();
  const { island } = await requireDay(kv, DAY);
  await startHunt(kv, alice, DAY, 'bobs', 'h');
  const first = await dig(kv, alice, 'h', island.dock, NOW);
  assert.equal(first.shovelsLeft, 2);
  await assert.rejects(
    dig(kv, alice, 'h', island.dock, NOW),
    (e: unknown) => e instanceof ApiError && e.code === 'conflict'
  );
  assert.equal(await kv.hGet(K.hunt('h'), 'shovels'), '2');
});

test('HUNT-2.4 an unfinished hunt comes back with its place, steps, shovels, holes and clock', async () => {
  const { kv, chest, route } = await setup();
  await startHunt(kv, alice, DAY, 'bobs', 'h', NOW);
  const walk = route.slice(1, 3);
  await applySteps(kv, alice, 'h', 0, walk, NOW + 10_000);
  const here = walk[walk.length - 1];
  assert.ok(here !== undefined);
  await dig(kv, alice, 'h', here, NOW + 11_000);
  const open = await openHuntFor(kv, alice, DAY, NOW + 20_000);
  assert.ok(open !== null && open.k === 'live');
  assert.equal(open.start.huntId, 'h');
  assert.deepEqual(open.start.at, here);
  assert.equal(open.start.shovels, 2);
  assert.deepEqual(open.start.resume, { index: 2, steps: 2, holes: [here] });
  assert.deepEqual(open.start.clock, {
    startedAt: NOW,
    endsAt: NOW + HUNT_SECONDS * 1000,
    now: NOW + 20_000,
  });
  assert.equal(open.chart.id, 'bobs');
  assert.equal(has(open, chest), false);
  // Someone else never sees it, and a hunt that ends normally is never offered again.
  assert.equal(await openHuntFor(kv, bob, DAY, NOW + 20_000), null);
  await giveUp(kv, alice, 'h', NOW + 30_000);
  assert.equal(await openHuntFor(kv, alice, DAY, NOW + 31_000), null);
});

test('HUNT-2.5 a hunt the tide ended while the game was closed counts, and its reveal shows once', async () => {
  const { kv, chest, route } = await setup();
  await startHunt(kv, alice, DAY, 'bobs', 'h', NOW);
  await applySteps(kv, alice, 'h', 0, route.slice(1, 2), NOW + 5_000);
  const late = NOW + HUNT_SECONDS * 1000 + 60_000;
  // The splash opens first: the hunt ends with the tide and counts as an attempt.
  const seen = await openHuntFor(kv, alice, DAY, late);
  assert.ok(seen !== null && seen.k === 'ended');
  assert.equal(seen.reveal.reason, 'tide');
  assert.deepEqual(seen.reveal.chest, chest);
  assert.equal(await kv.hGet(K.chartStats('bobs'), 'attempts'), '1');
  // Then the game opens: the same reveal, not counted twice.
  const again = await openHuntFor(kv, alice, DAY, late + 1_000);
  assert.ok(again !== null && again.k === 'ended');
  assert.deepEqual(again.reveal, seen.reveal);
  assert.equal(await kv.hGet(K.chartStats('bobs'), 'attempts'), '1');
  // The game says it showed it (asks for the reveal again); then it's gone.
  await giveUp(kv, alice, 'h', late + 2_000);
  assert.equal(await openHuntFor(kv, alice, DAY, late + 3_000), null);
});

test('HUNT-4.4 / HUNT-4.5 / COM-2.9 a find pays the finder and the author once, and updates stats', async () => {
  const { kv, chest, route } = await setup();
  await startHunt(kv, alice, DAY, 'bobs', 'h');
  await applySteps(kv, alice, 'h', 0, route.slice(1));
  const r = await dig(kv, alice, 'h', chest, NOW);
  assert.ok(r.reveal !== undefined && r.reveal.gold > 0);
  assert.equal(r.reveal.gold, 3 * (40 + 20 * 2) + 20);
  assert.equal(await kv.hGet(K.user(alice.id), 'gold'), String(r.reveal.gold));
  assert.equal(await kv.hGet(K.user(bob.id), 'finds'), '1');
  assert.equal(await kv.hGet(K.user(bob.id), 'gold'), '30');
  assert.equal(await kv.hGet(K.chartStats('bobs'), 'attempts'), '1');
  assert.equal(await kv.hGet(K.chartStats('bobs'), 'finds'), '1');
  assert.equal(await kv.zScore(K.chartsTrust(DAY), 'bobs'), 2 / 3);
  assert.equal(await readStreak(kv, alice.id, NOW), 1);
  assert.equal(await kv.hGet(K.dayCounts(DAY), 'found'), '1');
  // The player's own tally for the share line (COM-2.9).
  assert.equal(await kv.hGet(K.userDay(alice.id, DAY), 'found'), '1');
  // A second end (double tap / give up after) pays nothing more.
  const again = await giveUp(kv, alice, 'h', NOW);
  assert.deepEqual(again, r.reveal);
  assert.equal(await kv.hGet(K.user(alice.id), 'gold'), String(r.reveal.gold));
  assert.equal(await kv.hGet(K.userDay(alice.id, DAY), 'found'), '1');
});

test('HUNT-2.3 logged-out hunts touch no boards and write no seen tiles', async () => {
  const { kv } = await setup();
  await startHunt(kv, anon, DAY, `cap-${DAY}-0`, 'h');
  await giveUp(kv, anon, 'h', NOW);
  assert.equal(await kv.get(K.seen(anon.id, DAY)), undefined);
  assert.equal(await kv.zCard(K.boardGoldDay(DAY)), 0);
  assert.equal(await readStreak(kv, anon.id, NOW), 0);
});

test('HUNT-6.1 more than 10 calls a second are rate limited', async () => {
  const kv = new FakeKv();
  for (let i = 0; i < 10; i++) await rateLimit(kv, alice, 5_000);
  await assert.rejects(
    rateLimit(kv, alice, 5_999),
    (e: unknown) => e instanceof ApiError && e.status === 429
  );
  await rateLimit(kv, alice, 6_000);
});

test('CHART-4.1 hunts leave no key without a TTL', async () => {
  const { kv, chest, route } = await setup();
  kv.ttl.clear();
  for (const k of kv.data.keys()) kv.ttl.set(k, 1); // ignore fixture writes
  await startHunt(kv, alice, DAY, 'bobs', 'h');
  await applySteps(kv, alice, 'h', 0, route.slice(1));
  await dig(kv, alice, 'h', chest, NOW);
  assert.deepEqual(kv.keysWithoutTtl(), []);
  assert.ok(idx(chest.x, chest.y) >= 0);
});

// --- Rising tide and pace on the server clock (ADV-1, ADV-2) ---

const S = 1000;

test('ADV-1.7 a clocked hunt returns its start and end on the server clock', async () => {
  const { kv } = await setup();
  const r = await startHunt(kv, alice, DAY, 'bobs', 'c1', NOW);
  assert.deepEqual(r.clock, {
    startedAt: NOW,
    endsAt: NOW + HUNT_SECONDS * S,
    now: NOW,
  });
});

test('ADV-2.3 steps faster than a run are rejected; the same steps later are accepted', async () => {
  const { kv, route } = await setup();
  await startHunt(kv, alice, DAY, 'bobs', 'c', NOW);
  const steps = route.slice(1);
  assert.ok(steps.length >= 4);
  await assert.rejects(applySteps(kv, alice, 'c', 0, steps, NOW), ApiError);
  assert.equal(await kv.hGet(K.hunt('c'), 'index'), '0');
  const r = await applySteps(kv, alice, 'c', 0, steps, NOW + 60 * S);
  assert.equal(r.index, steps.length);
});

/** A beach tile (coast distance 1) the hunter can stand next to, for flooding tests. */
const beach = async (kv: FakeKv): Promise<{ to: Tile; from: Tile }> => {
  const { island } = await requireDay(kv, DAY);
  const d = coastDistance(island);
  for (let i = 0; i < d.length; i++) {
    if (d[i] !== 1) continue;
    const to = { x: i % 40, y: Math.floor(i / 40) };
    for (const from of [
      { x: to.x + 1, y: to.y },
      { x: to.x - 1, y: to.y },
      { x: to.x, y: to.y + 1 },
      { x: to.x, y: to.y - 1 },
    ])
      if (
        walkable(island.terrain, from.x, from.y) &&
        (d[idx(from.x, from.y)] ?? 0) !== 1
      )
        return { to, from };
  }
  throw new Error('no beach');
};

test('ADV-1.4 a step onto sand the tide had already covered is rejected', async () => {
  const { kv } = await setup();
  const { to, from } = await beach(kv);
  await startHunt(kv, alice, DAY, 'bobs', 'c', NOW);
  // Put the hunter beside the beach, 61 s of walking in (the tide reached level 1 at 60 s).
  await kv.hSet(K.hunt('c'), {
    x: String(from.x),
    y: String(from.y),
    minT: '61',
  });
  await assert.rejects(
    applySteps(kv, alice, 'c', 0, [to], NOW + 100 * S),
    (e: unknown) => e instanceof ApiError && /tide/.test(e.message)
  );
  await kv.hSet(K.hunt('c'), { minT: '1' });
  const ok = await applySteps(kv, alice, 'c', 0, [to], NOW + 100 * S);
  assert.deepEqual(ok.at, to);
});

test('ADV-1.5 digging on flooded sand is refused and keeps the shovel', async () => {
  const { kv } = await setup();
  const { to } = await beach(kv);
  await startHunt(kv, alice, DAY, 'bobs', 'c', NOW);
  await kv.hSet(K.hunt('c'), { x: String(to.x), y: String(to.y) });
  await assert.rejects(
    dig(kv, alice, 'c', to, NOW + 61 * S),
    (e: unknown) => e instanceof ApiError && e.code === 'conflict'
  );
  assert.equal(await kv.hGet(K.hunt('c'), 'shovels'), '3');
  const early = await dig(kv, alice, 'c', to, NOW + 10 * S);
  assert.equal(early.shovelsLeft, 2);
});

test('ADV-1.6 when time runs out the hunt ends with reason tide and refuses more', async () => {
  const { kv, route } = await setup();
  await startHunt(kv, alice, DAY, 'bobs', 'c', NOW);
  const r = await applySteps(
    kv,
    alice,
    'c',
    0,
    route.slice(1, 3),
    NOW + (HUNT_SECONDS + 1) * S
  );
  assert.equal(r.reveal?.reason, 'tide');
  assert.equal(r.reveal?.found, false);
  await assert.rejects(
    applySteps(kv, alice, 'c', 0, route.slice(1, 3), NOW + 200 * S),
    ApiError
  );
  await assert.rejects(
    dig(kv, alice, 'c', route[0] ?? { x: 0, y: 0 }, NOW + 200 * S),
    ApiError
  );

  await startHunt(kv, alice, DAY, `cap-${DAY}-0`, 'd', NOW);
  const end = await dig(kv, alice, 'd', { x: 0, y: 0 }, NOW + 151 * S);
  assert.equal(end.reveal?.reason, 'tide');
  await startHunt(kv, alice, DAY, `cap-${DAY}-1`, 'g', NOW);
  assert.equal((await giveUp(kv, alice, 'g', NOW + 151 * S)).reason, 'tide');
});

test('HUNT-4.2 the reveal says why the hunt ended', async () => {
  const { kv, chest, route } = await setup();
  await startHunt(kv, alice, DAY, 'bobs', 'f', NOW);
  await applySteps(kv, alice, 'f', 0, route.slice(1), NOW + 60 * S);
  assert.equal(
    (await dig(kv, alice, 'f', chest, NOW + 61 * S)).reveal?.reason,
    'found'
  );
  await startHunt(kv, alice, DAY, `cap-${DAY}-0`, 'g', NOW);
  assert.equal((await giveUp(kv, alice, 'g', NOW + 5 * S)).reason, 'gaveUp');
});

test('ADV-6.4 worn paths count each hunt once per tile, show from 3 hunts, and say nothing about who', async () => {
  const { kv, route } = await setup();
  const { wearFor, WEAR_REBUILD_MS } = await import('./wear.ts');
  const walk = route.slice(1, 4);
  const cap = `cap-${DAY}-0`;
  const hunters = [alice, bob, anon];
  for (const [i, who] of hunters.entries()) {
    await startHunt(kv, who, DAY, cap, `w${i}`);
    // Walking back and forth over the same tiles still counts once per hunt.
    await applySteps(kv, who, `w${i}`, 0, [
      ...walk,
      ...walk.slice(0, -1).reverse(),
    ]);
    await giveUp(kv, who, `w${i}`, NOW);
    const lv = (await wearFor(kv, DAY, NOW + (i + 1) * WEAR_REBUILD_MS)).levels;
    const t = walk[1] ?? { x: 0, y: 0 };
    assert.equal(lv[idx(t.x, t.y)], i < 2 ? '0' : '1', `after ${i + 1} hunts`);
  }
  const counts = await kv.hGetAll(K.wear(DAY));
  const t = walk[1] ?? { x: 0, y: 0 };
  assert.equal(counts[String(idx(t.x, t.y))], '3');
  const body = JSON.stringify(
    await wearFor(kv, DAY, NOW + 9 * WEAR_REBUILD_MS)
  );
  for (const who of hunters) assert.equal(body.includes(who.id), false);
});

test('HUNT-4.9 a hunt carries on and ends when its chart is removed mid-hunt', async () => {
  const { kv, chest, route } = await setup();
  await startHunt(kv, alice, DAY, 'bobs', 'h', NOW);
  await applySteps(kv, alice, 'h', 0, route.slice(1, 2), NOW + 5_000);
  await deleteChart(kv, 'bobs');
  // Resume still works from the snapshot, without the chest.
  const open = await openHuntFor(kv, alice, DAY, NOW + 10_000);
  assert.ok(open !== null && open.k === 'live');
  assert.equal(has(open, chest), false);
  const here = route[1];
  assert.ok(here !== undefined);
  const d = await dig(kv, alice, 'h', here, NOW + 11_000);
  assert.equal(d.shovelsLeft, 2);
  const r = await giveUp(kv, alice, 'h', NOW + 12_000);
  assert.deepEqual(r.chest, chest);
  // The removed chart stays removed: no stats or ranking written back.
  assert.deepEqual(await kv.hGetAll(K.chartStats('bobs')), {});
  assert.equal(await kv.zScore(K.chartsTrust(DAY), 'bobs'), undefined);
});
