import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createJourneys, type JourneyClient } from './journey.ts';

type Call = { k: string; body?: Record<string, unknown> };

/** Progress values sent, in order. */
const progressOf = (calls: readonly Call[]): unknown[] =>
  calls.filter((c) => c.k === 'progress').map((c) => c.body?.progress);

/** A fake SDK client that records every call, in order. */
const fake = (opts: { failAll?: boolean; refuseStart?: boolean } = {}) => {
  const calls: Call[] = [];
  let id: string | undefined;
  const ok = async <T>(
    k: string,
    body: Record<string, unknown> | undefined,
    r: T
  ): Promise<T> => {
    calls.push(body === undefined ? { k } : { k, body });
    if (opts.failAll === true) throw new Error('offline');
    return r;
  };
  const client: JourneyClient = {
    getActiveJourneyId: () => id,
    appReady: () => ok('appReady', undefined, {}),
    startJourney: async () => {
      // A refused start comes back without an id, as the SDK returns it (DAY-9.9).
      const journeyId = opts.refuseStart === true ? '' : 'j1';
      const r = await ok('start', undefined, { journeyId });
      if (journeyId !== '') id = journeyId;
      return r;
    },
    progress: (b) => ok('progress', b, {}),
    interaction: (b) => ok('interaction', b, {}),
    endJourney: async (b) => {
      const r = await ok('end', b, {});
      id = undefined;
      return r;
    },
  };
  return { client, calls };
};

const settle = () => new Promise((r) => setTimeout(r, 0));

test('DAY-9.2 app ready is sent once per open', async () => {
  const { client, calls } = fake();
  const j = createJourneys(() => client);
  j.appReady();
  j.appReady();
  await settle();
  assert.deepEqual(calls, [{ k: 'appReady' }]);
});

test('DAY-9.3 / DAY-9.4 / DAY-9.5 a full sitting: start, digs, bury, chart, then a complete end', async () => {
  const { client, calls } = fake();
  const j = createJourneys(() => client);
  j.huntStarted();
  j.huntStarted(); // a second mount (StrictMode, resume) starts nothing new
  j.dug(1);
  j.dug(2);
  j.huntEnded({ found: true, gold: 140, gaveUp: false }, false);
  j.buried();
  j.chartSubmitted();
  await settle();
  assert.deepEqual(
    calls.map((c) => c.k),
    ['start', 'progress', 'progress', 'progress', 'progress', 'progress', 'end']
  );
  const progress = progressOf(calls);
  assert.deepEqual(progress, [1 / 6, 1 / 3, 0.5, 0.75, 0.95]);
  assert.ok(progress.every((p) => typeof p === 'number' && p < 1));
  assert.deepEqual(calls.at(-1)?.body, {
    complete: true,
    game: { win: true, score: 140 },
  });
});

test('DAY-9.5 with the chart already in, the reveal ends the sitting; a new hunt starts a new journey', async () => {
  const { client, calls } = fake();
  const j = createJourneys(() => client);
  j.huntStarted();
  j.huntEnded({ found: false, gold: 0, gaveUp: true }, true);
  j.huntStarted();
  await settle();
  assert.deepEqual(
    calls.map((c) => c.k),
    ['start', 'progress', 'end', 'start']
  );
  assert.equal(calls[1]?.body?.action, 'give_up');
  assert.deepEqual(calls[2]?.body, {
    complete: true,
    game: { win: false, score: 0 },
  });
});

test('DAY-9.3 a journey kept from before a reload is reused, not restarted', async () => {
  const { client, calls } = fake();
  await client.startJourney();
  calls.length = 0;
  const j = createJourneys(() => client);
  j.huntStarted();
  await settle();
  assert.deepEqual(calls, []);
});

test('DAY-9.4 progress never goes backwards and nothing is sent outside a sitting', async () => {
  const { client, calls } = fake();
  const j = createJourneys(() => client);
  j.dug(2);
  j.buried();
  j.chartSubmitted();
  await settle();
  assert.equal(calls.length, 0);
  j.huntStarted();
  j.buried();
  j.dug(1);
  await settle();
  const p = progressOf(calls);
  assert.deepEqual(p, [0.75, 0.75]);
});

test('DAY-9.6 only fixed action names and numbers leave the app; failures never throw', async () => {
  const { client, calls } = fake({ failAll: true });
  const j = createJourneys(() => client);
  assert.doesNotThrow(() => {
    j.appReady();
    j.huntStarted();
    j.dug(3);
    j.huntEnded({ found: true, gold: 90, gaveUp: false }, false);
    j.did('share');
    j.did('boards');
  });
  await settle();
  const allowed = new Set([
    'dig',
    'hunt_end',
    'give_up',
    'bury',
    'chart_submitted',
    'share',
    'challenge',
    'boards',
  ]);
  for (const c of calls) {
    for (const [key, v] of Object.entries(c.body ?? {})) {
      if (key === 'action') assert.ok(allowed.has(String(v)));
      else if (key === 'game')
        assert.deepEqual(
          Object.keys(typeof v === 'object' && v !== null ? v : {}).sort(),
          ['score', 'win']
        );
      else assert.ok(['progress', 'complete'].includes(key), key);
    }
  }
  // Even with every call failing, the queue carried on to the end.
  assert.ok(calls.some((c) => c.k === 'interaction'));
});

test('DAY-9.9 after a start that brings back no journey, nothing more is sent this open', async () => {
  const { client, calls } = fake({ refuseStart: true });
  const j = createJourneys(() => client);
  j.appReady();
  j.huntStarted();
  j.dug(1);
  j.huntEnded({ found: true, gold: 90, gaveUp: false }, true);
  j.did('boards');
  j.huntStarted();
  j.buried();
  j.chartSubmitted();
  await settle();
  assert.deepEqual(
    calls.map((c) => c.k),
    ['appReady', 'start']
  );
});
