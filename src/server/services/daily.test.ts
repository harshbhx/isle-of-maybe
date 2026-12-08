import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { captainChests } from '../../shared/captain.ts';
import { validateChart } from '../../shared/chart.ts';
import { generateIsland } from '../../shared/island.ts';
import { rngFor } from '../../shared/rng.ts';
import { ApiError } from '../store/errors.ts';
import { K } from '../store/keys.ts';
import { FakeKv } from '../testing/fake-kv.ts';
import { DAY, alice } from '../testing/fixtures.ts';
import { TTL } from '../store/kv.ts';
import { onCommentDeleted, onPostDeleted } from './cleanup.ts';
import { initFor } from './init.ts';
import {
  CLAIM_LEASE_MS,
  captainChartId,
  dailySummary,
  forgetOldNamers,
  runDaily,
  runScheduled,
  type DailyPort,
} from './daily.ts';
import { readDay } from './island.ts';

const NOW = Date.parse('2026-12-07T00:00:05Z'); // Monday, day 3

const fakePort = (): DailyPort & {
  posts: string[];
  stickies: string[];
  pinned: string[];
  failSticky: boolean;
  failPin: boolean;
} => {
  const posts: string[] = [];
  const stickies: string[] = [];
  const pinned: string[] = [];
  const port = {
    posts,
    stickies,
    pinned,
    failSticky: false,
    failPin: false,
    createPost: async (title: string) => {
      posts.push(title);
      return `t3_post${posts.length}`;
    },
    postComment: async (postId: string) => {
      if (port.failSticky) throw new Error('reddit down');
      stickies.push(postId);
      const id = `t1_c${stickies.length}`;
      return {
        id,
        pin: async () => {
          if (port.failPin) throw new Error('distinguish failed');
          pinned.push(id);
        },
      };
    },
    setFlairs: async () => {},
    replies: async () => [],
    crewGoal: async () => 50,
    newSecret: () => 'secret-a',
  };
  return port;
};

/** Where the day's Old Captain chests are buried, in chart order. */
const captainSpots = async (kv: FakeKv, day: string): Promise<string[]> => {
  const out: string[] = [];
  for (let i = 0; i < 3; i++) {
    const h = await kv.hGetAll(K.chart(captainChartId(day, i)));
    out.push(`${h.chestX},${h.chestY}`);
  }
  return out;
};

test('DAY-1.1 creates one post for today with title and post data', async () => {
  const kv = new FakeKv();
  const port = fakePort();
  const r = await runDaily(kv, port, NOW);
  assert.equal(r.created, true);
  assert.equal(r.day, '2026-12-07');
  assert.equal(r.dayNumber, 3);
  assert.equal(port.posts.length, 1);
  assert.match(port.posts[0] ?? '', /^Isle of Maybe · Day 3 — /);
  const rec = await readDay(kv, '2026-12-07');
  assert.ok(rec !== null);
  assert.equal(rec.postId, 't3_post1');
  assert.equal(rec.modifier, 'clear');
  assert.equal(await kv.get(K.postDay('t3_post1')), '2026-12-07');
});

test('DAY-1.5 running again is idempotent: no second post', async () => {
  const kv = new FakeKv();
  const port = fakePort();
  await runDaily(kv, port, NOW);
  const again = await runDaily(kv, port, NOW + 60_000);
  assert.equal(again.created, false);
  assert.equal(again.postId, 't3_post1');
  assert.equal(port.posts.length, 1);
  assert.equal(port.stickies.length, 1);
});

test('DAY-1.2 the share thread is stickied, and filled in later if the first try failed', async () => {
  const kv = new FakeKv();
  const port = fakePort();
  port.failSticky = true;
  await assert.rejects(runDaily(kv, port, NOW));
  port.failSticky = false;
  const r = await runDaily(kv, port, NOW);
  assert.equal(r.created, false);
  assert.equal(port.posts.length, 1);
  assert.equal((await readDay(kv, '2026-12-07'))?.shareCommentId, 't1_c1');
});

test('DAY-1.3 three valid Old Captain charts are stored with chests, one per depth', async () => {
  const kv = new FakeKv();
  await runDaily(kv, fakePort(), NOW);
  const ids = (await kv.zRange(K.chartsCaptain('2026-12-07'), 0, -1)).map(
    (m) => m.member
  );
  assert.deepEqual(
    ids,
    [0, 1, 2].map((i) => captainChartId('2026-12-07', i))
  );
  const depths: string[] = [];
  for (const id of ids) {
    const h = await kv.hGetAll(K.chart(id));
    assert.equal(h.captain, '1');
    assert.deepEqual(validateChart(JSON.parse(h.pieces ?? '[]')), { ok: true });
    depths.push(h.depth ?? '');
  }
  assert.deepEqual(depths, ['shallow', 'buried', 'deep']);
});

test('DAY-1.6 the seed is frozen once stored', async () => {
  const kv = new FakeKv();
  await kv.hSet(K.day('2026-12-07'), { seed: 'frozen-seed' });
  await runDaily(kv, fakePort(), NOW);
  const rec = await readDay(kv, '2026-12-07');
  assert.equal(rec?.seed, generateIsland('frozen-seed', 'clear').seed);
});

test('DAY-1.7 before launch the scheduler and install post nothing; the menu path still posts', async () => {
  const kv = new FakeKv();
  const port = fakePort();
  for (const at of ['2026-12-03T18:00:00Z', '2026-12-04T23:59:59Z']) {
    assert.equal(await runScheduled(kv, port, Date.parse(at)), null, at);
  }
  assert.equal(port.posts.length, 0);
  assert.equal(port.stickies.length, 0);
  assert.equal(await readDay(kv, '2026-12-03'), null);
  // A moderator's "Post today's island" calls runDaily and still posts (test subs).
  const menu = await runDaily(kv, port, Date.parse('2026-12-03T18:00:00Z'));
  assert.equal(menu.created, true);
  assert.match(port.posts[0] ?? '', /^Isle of Maybe · Day -1 — /);
});

test('DAY-1.7 the scheduler posts Day 1 at 00:00 UTC on launch day', async () => {
  const kv = new FakeKv();
  const port = fakePort();
  const r = await runScheduled(kv, port, Date.parse('2026-12-05T00:00:03Z'));
  assert.ok(r !== null);
  assert.equal(r.created, true);
  assert.equal(r.day, '2026-12-05');
  assert.equal(r.dayNumber, 1);
  assert.match(port.posts[0] ?? '', /^Isle of Maybe · Day 1 — /);
});

test('DAY-1.8 hourly runs on one day make one post; a dropped midnight is made up at 01:00', async () => {
  const kv = new FakeKv();
  const port = fakePort();
  const runs = [
    '2026-12-05T00:00:03Z',
    '2026-12-05T01:00:02Z',
    '2026-12-05T23:00:04Z',
  ];
  const results = [];
  for (const at of runs)
    results.push(await runScheduled(kv, port, Date.parse(at)));
  assert.deepEqual(
    results.map((r) => r?.created),
    [true, false, false]
  );
  assert.equal(port.posts.length, 1);
  assert.equal(port.stickies.length, 1);
  // 6 Dec: the 00:00 run never came; the 01:00 run posts Day 2.
  const late = await runScheduled(kv, port, Date.parse('2026-12-06T01:00:02Z'));
  assert.equal(late?.created, true);
  assert.equal(late?.day, '2026-12-06');
  assert.match(port.posts[1] ?? '', /^Isle of Maybe · Day 2 — /);
});

test('DAY-1.8 devvit.json runs the daily job every hour', () => {
  const config: unknown = JSON.parse(
    readFileSync(new URL('../../../devvit.json', import.meta.url), 'utf8')
  );
  const task = (
    config as {
      scheduler: { tasks: Record<string, { endpoint: string; cron: string }> };
    }
  ).scheduler.tasks['daily-island'];
  assert.equal(task?.endpoint, '/internal/jobs/daily');
  assert.equal(task?.cron, '0 * * * *');
});

test('CHART-4.1 the daily job leaves no player-data key without a TTL', async () => {
  const kv = new FakeKv();
  await runDaily(kv, fakePort(), NOW);
  // day:{d} is the tiny frozen day record and is kept on purpose (Architecture §5).
  assert.deepEqual(
    kv.keysWithoutTtl((k) => /^day:\d{4}-\d{2}-\d{2}$/.test(k)),
    []
  );
});

test("DAY-6.2 yesterday's top usable reply names today's island, with credit", async () => {
  const kv = new FakeKv();
  const day1 = fakePort();
  await runDaily(kv, day1, NOW - 86_400_000);
  const asked: string[] = [];
  const day2 = {
    ...fakePort(),
    replies: async (id: string) => {
      asked.push(id);
      return [
        {
          id: 't1_troll',
          author: 'troll',
          body: 'Shit Rock',
          score: 90,
          removed: false,
        },
        {
          id: 't1_gull',
          author: 'gull',
          body: 'gull  hollow',
          score: 30,
          removed: false,
        },
      ];
    },
  };
  await runDaily(kv, day2, NOW);
  assert.deepEqual(asked, ['t1_c1']);
  assert.equal(day2.posts[0], 'Isle of Maybe · Day 3 — Gull Hollow');
  const init = await initFor(kv, alice, DAY, NOW);
  assert.equal(init.island.name, 'Gull Hollow');
  assert.equal(init.island.namedBy, 'gull');
});

test('DAY-6.2 with no usable reply (or a failing call) the generated name stays', async () => {
  const kv = new FakeKv();
  await runDaily(kv, fakePort(), NOW - 86_400_000);
  const port = {
    ...fakePort(),
    replies: async () => {
      throw new Error('reddit down');
    },
  };
  await runDaily(kv, port, NOW);
  const init = await initFor(kv, alice, DAY, NOW);
  assert.equal(init.island.namedBy, null);
  assert.ok(init.island.name.length > 0);
});

test('DAY-8.2 meeting the crew goal makes the next island Lantern night, and it stays frozen', async () => {
  const kv = new FakeKv();
  await runDaily(
    kv,
    { ...fakePort(), crewGoal: async () => 12 },
    NOW - 86_400_000
  );
  await kv.hSet(K.dayCounts('2026-12-06'), { found: '12' });
  const before = await initFor(
    kv,
    alice,
    '2026-12-06',
    NOW - 86_400_000 + 1000
  );
  assert.equal(before.goal, 12);
  assert.equal(before.tomorrow.modifier, 'lanterns');
  await runDaily(kv, fakePort(), NOW); // Monday: normally Clear skies
  assert.equal((await readDay(kv, DAY))?.modifier, 'lanterns');
  await kv.hSet(K.dayCounts('2026-12-06'), { found: '0' });
  await runDaily(kv, fakePort(), NOW + 1000);
  assert.equal((await readDay(kv, DAY))?.modifier, 'lanterns');
});

test('DAY-7.2 once tomorrow is posted, an older post shows that island, not a live estimate', async () => {
  const kv = new FakeKv();
  await runDaily(
    kv,
    { ...fakePort(), crewGoal: async () => 5 },
    NOW - 86_400_000
  );
  await kv.hSet(K.dayCounts('2026-12-06'), { found: '4' });
  await runDaily(kv, fakePort(), NOW); // the next day posts without Lantern night
  const posted = await readDay(kv, DAY);
  assert.notEqual(posted?.modifier, 'lanterns');
  // A fifth find on the old post after midnight would flip a live estimate to Lantern night.
  await kv.hSet(K.dayCounts('2026-12-06'), { found: '5' });
  const old = await initFor(kv, alice, '2026-12-06', NOW + 60_000);
  assert.equal(old.tomorrow.modifier, posted?.modifier);
  assert.equal(old.tomorrow.seed, posted?.seed);
});

test('DAY-8.1 the crew goal comes from the setting, clamped, with 50 by default', async () => {
  const kv = new FakeKv();
  await runDaily(kv, { ...fakePort(), crewGoal: async () => 1 }, NOW);
  assert.equal((await readDay(kv, DAY))?.goal, 5);
  const kv2 = new FakeKv();
  await runDaily(
    kv2,
    {
      ...fakePort(),
      crewGoal: async () => {
        throw new Error('no settings');
      },
    },
    NOW
  );
  assert.equal((await readDay(kv2, DAY))?.goal, 50);
  const init = await initFor(kv2, alice, DAY, NOW);
  assert.equal(init.tomorrow.modifier, 'twins');
});

test('DAY-1.9 a run that finds a fresh claim posts nothing and says another run is posting', async () => {
  const kv = new FakeKv();
  const port = fakePort();
  await kv.hSet(K.day(DAY), { postId: `pending:${NOW - 60_000}` });
  const sched = await runScheduled(kv, port, NOW);
  assert.ok(sched !== null);
  assert.equal(sched.skipped, 'busy');
  assert.equal(sched.created, false);
  assert.equal(sched.postId, '');
  assert.equal(dailySummary(sched), 'day 3 is being posted by another run');
  // The moderator menu is held off the same way.
  const menu = await runDaily(kv, port, NOW, { repostDeleted: true });
  assert.equal(menu.skipped, 'busy');
  assert.equal(port.posts.length, 0);
  assert.equal(port.stickies.length, 0);
  assert.equal(await readDay(kv, DAY), null);
});

test('DAY-1.9 the scheduler and the menu at the same moment make one post', async () => {
  const kv = new FakeKv();
  const port = fakePort();
  const [a, b] = await Promise.all([
    runScheduled(kv, port, NOW),
    runDaily(kv, port, NOW + 2, { repostDeleted: true }),
  ]);
  assert.deepEqual([a?.skipped, b?.skipped].sort(), ['busy', null].sort());
  assert.equal(port.posts.length, 1);
  assert.equal(port.stickies.length, 1);
});

test('DAY-1.9 a stale claim or a legacy bare "pending" is taken over with a fresh claim first', async () => {
  for (const held of [`pending:${NOW - CLAIM_LEASE_MS - 1}`, 'pending']) {
    const kv = new FakeKv();
    const port = fakePort();
    await kv.hSet(K.day(DAY), { postId: held });
    const claimAtPost: (string | undefined)[] = [];
    const r = await runDaily(
      kv,
      {
        ...port,
        createPost: async (title, data) => {
          claimAtPost.push(await kv.hGet(K.day(DAY), 'postId'));
          return port.createPost(title, data);
        },
      },
      NOW
    );
    assert.equal(r.created, true, held);
    assert.equal(r.skipped, null, held);
    assert.deepEqual(claimAtPost, [`pending:${NOW}`], held);
    assert.equal((await readDay(kv, DAY))?.postId, 't3_post1', held);
  }
});

test('DAY-1.10 a deleted post leaves a tombstone: the scheduler posts nothing, the menu reposts the same island', async () => {
  const kv = new FakeKv();
  const port = fakePort();
  await runDaily(kv, port, NOW);
  const before = await readDay(kv, DAY);
  assert.ok(before !== null);
  await onPostDeleted(kv, before.postId);

  const tomb = await kv.hGetAll(K.day(DAY));
  assert.equal(tomb.postId, 'deleted');
  assert.equal(tomb.shareCommentId, undefined);
  assert.equal(tomb.seed, before.seed);
  assert.equal(tomb.modifier, before.modifier);
  assert.equal(tomb.name, before.name);
  assert.equal(tomb.goal, String(before.goal));
  assert.equal(await readDay(kv, DAY), null);
  await assert.rejects(initFor(kv, alice, DAY, NOW), ApiError);

  for (const h of [1, 2, 23]) {
    const r = await runScheduled(kv, port, NOW + h * 3_600_000);
    assert.equal(r?.skipped, 'deleted');
    assert.equal(
      r === null ? '' : dailySummary(r),
      'day 3 was deleted; post it again from the menu'
    );
  }
  assert.equal(port.posts.length, 1);

  const menu = await runDaily(kv, port, NOW + 3_600_000, {
    repostDeleted: true,
  });
  assert.equal(menu.created, true);
  assert.equal(menu.postId, 't3_post2');
  assert.deepEqual(port.posts, [port.posts[0], port.posts[0]]);
  const after = await readDay(kv, DAY);
  assert.equal(after?.seed, before.seed);
  assert.equal(after?.name, before.name);
  assert.equal(after?.shareCommentId, 't1_c2');
  assert.equal(await kv.get(K.postDay('t3_post2')), DAY);
  assert.equal(await kv.zCard(K.chartsCaptain(DAY)), 3);
  const later = await runScheduled(kv, port, NOW + 2 * 3_600_000);
  assert.equal(later?.created, false);
  assert.equal(port.posts.length, 2);
});

test('DAY-1.10 the next day treats a deleted yesterday as missing: weekday modifier, no naming', async () => {
  const kv = new FakeKv();
  await runDaily(kv, fakePort(), NOW - 86_400_000);
  const y = await readDay(kv, '2026-12-06');
  assert.ok(y !== null);
  await kv.hSet(K.dayCounts('2026-12-06'), { found: '999' });
  await onPostDeleted(kv, y.postId);
  const asked: string[] = [];
  await runDaily(
    kv,
    {
      ...fakePort(),
      replies: async (id) => {
        asked.push(id);
        return [];
      },
    },
    NOW
  );
  assert.deepEqual(asked, []);
  assert.equal((await readDay(kv, DAY))?.modifier, 'clear');
});

test('DAY-1.11 a failed sticky keeps the comment id, logs one line and never posts a second share comment', async (t) => {
  const kv = new FakeKv();
  const port = fakePort();
  port.failPin = true;
  const errors = t.mock.method(console, 'error', () => {});
  const r = await runDaily(kv, port, NOW);
  assert.equal(r.created, true);
  assert.equal((await readDay(kv, DAY))?.shareCommentId, 't1_c1');
  assert.equal(errors.mock.callCount(), 1);
  assert.match(
    String(errors.mock.calls[0]?.arguments[0]),
    /^daily: sticky failed for day 3: /
  );
  for (const h of [1, 2, 3]) await runScheduled(kv, port, NOW + h * 3_600_000);
  assert.deepEqual(port.stickies, ['t3_post1']);
  assert.deepEqual(port.pinned, []);
  assert.equal(errors.mock.callCount(), 1);
});

test('DAY-1.11 a working sticky is pinned once', async () => {
  const kv = new FakeKv();
  const port = fakePort();
  await runDaily(kv, port, NOW);
  await runDaily(kv, port, NOW + 3_600_000);
  assert.deepEqual(port.pinned, ['t1_c1']);
});

test('DAY-1.12 the captain chests mix in a per-day server secret: same seed, other secret, other chests', async () => {
  const a = new FakeKv();
  const b = new FakeKv();
  await runDaily(a, fakePort(), NOW);
  await runDaily(b, { ...fakePort(), newSecret: () => 'secret-b' }, NOW);
  const recA = await readDay(a, DAY);
  assert.ok(recA !== null);
  assert.equal(recA.seed, (await readDay(b, DAY))?.seed);
  assert.equal(await a.hGet(K.day(DAY), 'captainSalt'), 'secret-a');
  assert.equal(await b.hGet(K.day(DAY), 'captainSalt'), 'secret-b');
  const spotsA = await captainSpots(a, DAY);
  assert.notDeepEqual(spotsA, await captainSpots(b, DAY));
  // The public seed alone (the old way) no longer gives the chests away.
  const island = generateIsland(recA.seed, recA.modifier);
  const fromSeed = captainChests(island, rngFor(`${recA.seed}|captain`)).map(
    (c) => `${c.at.x},${c.at.y}`
  );
  assert.notDeepEqual(spotsA, fromSeed);
});

test('DAY-1.12 the secret is made once: reruns and a lost chart bury the same chests', async () => {
  const kv = new FakeKv();
  await runDaily(kv, fakePort(), NOW);
  const first = await captainSpots(kv, DAY);
  await runDaily(
    kv,
    { ...fakePort(), newSecret: () => 'secret-b' },
    NOW + 3_600_000
  );
  assert.equal(await kv.hGet(K.day(DAY), 'captainSalt'), 'secret-a');
  await kv.del(K.chart(captainChartId(DAY, 1)));
  await runDaily(
    kv,
    { ...fakePort(), newSecret: () => 'secret-c' },
    NOW + 7_200_000
  );
  assert.deepEqual(await captainSpots(kv, DAY), first);
  assert.equal(await kv.hGet(K.day(DAY), 'captainSalt'), 'secret-a');
});

test('DAY-1.12 a day whose captain charts already exist gets no secret and keeps its chests', async () => {
  const kv = new FakeKv();
  await runDaily(kv, fakePort(), NOW);
  // A day posted before DAY-1.12: charts stored, no secret in the record.
  await kv.hDel(K.day(DAY), ['captainSalt']);
  const before = await captainSpots(kv, DAY);
  await runDaily(
    kv,
    { ...fakePort(), newSecret: () => 'secret-b' },
    NOW + 3_600_000
  );
  assert.equal(await kv.hGet(K.day(DAY), 'captainSalt'), undefined);
  assert.deepEqual(await captainSpots(kv, DAY), before);
});

test('DAY-1.12 the secret never reaches a client', async () => {
  const kv = new FakeKv();
  await runDaily(kv, fakePort(), NOW);
  const rec = await readDay(kv, DAY);
  assert.ok(rec !== null);
  assert.equal(Object.keys(rec).includes('captainSalt'), false);
  const body = JSON.stringify(await initFor(kv, alice, DAY, NOW));
  assert.equal(body.includes('secret-a'), false);
  assert.equal(body.includes('captainSalt'), false);
});

test('COM-1.10 the daily job forgets who named an island 30 days on, keeps the name, and leaves younger days alone', async () => {
  const kv = new FakeKv();
  const at = (back: number) =>
    new Date(Date.parse(DAY) - back * 86_400_000).toISOString().slice(0, 10);
  const today = Date.parse(`${DAY}T00:00:05Z`);
  for (const back of [29, 30, 33]) {
    await kv.hSet(K.day(at(back)), {
      name: `Isle ${back}`,
      namedBy: `namer${back}`,
      nameCommentId: `t1_n${back}`,
    });
    await kv.set(K.nameComment(`t1_n${back}`), at(back));
  }
  await forgetOldNamers(kv, today);
  for (const back of [30, 33]) {
    const rec = await kv.hGetAll(K.day(at(back)));
    assert.equal(rec.namedBy, undefined, `day -${back}`);
    assert.equal(rec.nameCommentId, undefined, `day -${back}`);
    assert.equal(rec.name, `Isle ${back}`, `day -${back} keeps its name`);
    assert.equal(await kv.get(K.nameComment(`t1_n${back}`)), undefined);
  }
  const young = await kv.hGetAll(K.day(at(29)));
  assert.equal(young.namedBy, 'namer29');
  assert.equal(await kv.get(K.nameComment('t1_n29')), at(29));
  // Days with no record are fine, and a second pass changes nothing.
  await forgetOldNamers(kv, today);
  assert.equal((await kv.hGetAll(K.day(at(29)))).namedBy, 'namer29');
});

test('COM-1.9 deleting the naming reply clears the name and "named by", and the client shows the generated name with no credit', async () => {
  const kv = new FakeKv();
  await runDaily(kv, fakePort(), NOW - 86_400_000);
  const day2 = {
    ...fakePort(),
    replies: async () => [
      {
        id: 't1_gull',
        author: 'gull',
        body: 'Gull Hollow',
        score: 30,
        removed: false,
      },
    ],
  };
  await runDaily(kv, day2, NOW);
  assert.equal(await kv.hGet(K.day(DAY), 'nameCommentId'), 't1_gull');
  assert.equal(await kv.get(K.nameComment('t1_gull')), DAY);
  assert.equal(kv.ttl.get(K.nameComment('t1_gull')), TTL.day);

  assert.equal(await onCommentDeleted(kv, 't1_someone_else'), false);
  assert.equal((await readDay(kv, DAY))?.namedBy, 'gull');
  assert.equal(await onCommentDeleted(kv, 't1_gull'), true);

  const rec = await readDay(kv, DAY);
  assert.equal(rec?.namedBy, '');
  assert.equal(rec?.name, '');
  assert.equal(await kv.hGet(K.day(DAY), 'nameCommentId'), undefined);
  assert.equal(await kv.get(K.nameComment('t1_gull')), undefined);
  // initFor maps '' to null, which the splash, hunt and result screens read as "no credit line".
  const init = await initFor(kv, alice, DAY, NOW);
  assert.ok(rec);
  const generated = generateIsland(rec.seed, rec.modifier).name;
  assert.equal(init.island.name, generated);
  assert.notEqual(init.island.name, 'Gull Hollow');
  assert.equal(init.island.namedBy, null);
  // A later run doesn't bring the credit back.
  await runDaily(kv, day2, NOW + 3_600_000);
  assert.equal((await readDay(kv, DAY))?.namedBy, '');
});
