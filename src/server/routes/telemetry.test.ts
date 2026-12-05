import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { test, type TestContext } from 'node:test';
import express, { type RequestHandler } from 'express';
import { JOURNEY_ACTIONS } from '../../shared/journey.ts';
import {
  NOT_RECORDED,
  TELEMETRY_BASE,
  TELEMETRY_MAX_BODY,
  cleanTelemetry,
  telemetryApp,
} from './telemetry.ts';

/** Stands in for Reddit's router: parses JSON again as the real one does, and records what it got. */
const fakeRouter = () => {
  const seen: { path: string; body: unknown }[] = [];
  const router = express.Router();
  router.use(express.json());
  router.post(`${TELEMETRY_BASE}/journey/:kind`, (req, res) => {
    seen.push({ path: req.path, body: req.body });
    res.json({
      receipt: { status: 'JOURNEY_RECEIPT_VALID', message: 'ok' },
      ...(req.path.endsWith('/start') ? { journeyId: 'j1' } : {}),
    });
  });
  return { router, seen };
};

const serve = async (
  t: TestContext,
  router: RequestHandler
): Promise<string> => {
  const server: Server = createServer(telemetryApp(router));
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  t.after(() => server.close());
  const addr: AddressInfo | string | null = server.address();
  assert.ok(addr !== null && typeof addr === 'object');
  return `http://127.0.0.1:${addr.port}${TELEMETRY_BASE}`;
};

const post = (url: string, body: string): Promise<Response> =>
  fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
  });

/** Every console line a test writes. */
const quiet = (t: TestContext) => {
  const lines: string[] = [];
  const methods: ('log' | 'warn' | 'error')[] = ['log', 'warn', 'error'];
  for (const m of methods)
    t.mock.method(console, m, (...a: unknown[]) => {
      lines.push(a.map(String).join(' '));
    });
  return lines;
};

test('DAY-9.7 only the game’s own action names pass, rebuilt without free-text details', () => {
  for (const action of JOURNEY_ACTIONS) {
    assert.ok(
      cleanTelemetry('progress', { journeyId: 'j1', progress: 0.5, action }).ok
    );
    assert.ok(cleanTelemetry('interaction', { action }).ok);
  }
  assert.deepEqual(
    cleanTelemetry('progress', {
      journeyId: 'j1',
      progress: 0.75,
      action: 'bury',
      actionDetails: 'u/someone at 12,34',
      extra: 'x',
    }),
    { ok: true, body: { journeyId: 'j1', progress: 0.75, action: 'bury' } }
  );
  assert.deepEqual(
    cleanTelemetry('interaction', {
      action: 'share',
      journeyId: '',
      actionDetails: 'free text',
    }),
    { ok: true, body: { action: 'share' } }
  );
  assert.deepEqual(
    cleanTelemetry('end', {
      journeyId: 'j1',
      complete: true,
      game: { win: true, score: 140, name: 'u/someone' },
      note: 'x',
    }),
    {
      ok: true,
      body: {
        journeyId: 'j1',
        complete: true,
        game: { win: true, score: 140 },
      },
    }
  );
  assert.deepEqual(cleanTelemetry('start', { anything: 'x' }), {
    ok: true,
    body: {},
  });
  // A name, coordinates, a bad number or a missing id never pass.
  const bad: [Parameters<typeof cleanTelemetry>[0], unknown][] = [
    ['progress', { journeyId: 'j1', progress: 0.5, action: 'u/someone' }],
    ['progress', { journeyId: 'j1', progress: 0.5, action: '12,34' }],
    ['progress', { journeyId: 'j1', progress: 2 }],
    ['progress', { journeyId: '', progress: 0.5 }],
    ['progress', { journeyId: 'j'.repeat(129), progress: 0.5 }],
    ['interaction', { action: 'u/someone' }],
    ['interaction', { action: 'share', journeyId: 7 }],
    ['end', { journeyId: 'j1', game: { score: 'lots' } }],
    ['end', { journeyId: 'j1', complete: 'yes' }],
    ['end', { complete: true }],
    ['progress', ['j1', 0.5]],
    ['interaction', null],
  ];
  for (const [endpoint, body] of bad)
    assert.equal(
      cleanTelemetry(endpoint, body).ok,
      false,
      JSON.stringify(body)
    );
});

test('DAY-9.10 a journey id passes only as 1 to 128 printable ASCII characters without spaces', () => {
  const progress = (journeyId: unknown) =>
    cleanTelemetry('progress', { journeyId, progress: 0.5 }).ok;
  for (const id of ['j1', 'a1B2-c3_d4.e5:f6', 'x'.repeat(128), '!~'])
    assert.equal(progress(id), true, id);
  const nl = String.fromCharCode(10),
    nul = String.fromCharCode(0);
  for (const id of [
    '',
    ' ',
    'two words',
    'j1' + nl,
    'j' + nul,
    'café',
    'x'.repeat(129),
    7,
    null,
  ])
    assert.equal(progress(id), false, JSON.stringify(id));
  assert.equal(
    cleanTelemetry('end', { journeyId: 'u/a b', complete: true }).ok,
    false
  );
});

test('DAY-9.7 a crafted event gets the quiet "not recorded" answer, never reaches the router, logs nothing', async (t) => {
  const lines = quiet(t);
  const { router, seen } = fakeRouter();
  const url = await serve(t, router);
  const crafted = await post(
    `${url}/journey/interaction`,
    JSON.stringify({ action: 'u/someone at 12,34' })
  );
  assert.equal(crafted.status, 200);
  assert.deepEqual(await crafted.json(), NOT_RECORDED);
  const big = await post(
    `${url}/journey/progress`,
    JSON.stringify({
      journeyId: 'j1',
      progress: 0.5,
      action: 'dig',
      pad: 'x'.repeat(TELEMETRY_MAX_BODY),
    })
  );
  assert.equal(big.status, 413);
  assert.equal(seen.length, 0);
  // The game's own event goes through, cleaned, and the router reads the already parsed body.
  const ok = await post(
    `${url}/journey/progress`,
    JSON.stringify({
      journeyId: 'j1',
      progress: 0.5,
      action: 'dig',
      actionDetails: 'u/someone',
    })
  );
  assert.equal(ok.status, 200);
  assert.deepEqual(seen, [
    {
      path: `${TELEMETRY_BASE}/journey/progress`,
      body: { journeyId: 'j1', progress: 0.5, action: 'dig' },
    },
  ]);
  const start = await fetch(`${url}/journey/start`, { method: 'POST' });
  assert.equal((await start.json()).journeyId, 'j1');
  assert.deepEqual(lines, []);
});

test('DAY-9.8 a malformed or oversized body gets short JSON with no HTML or stack, and logs nothing', async (t) => {
  const lines = quiet(t);
  const { router } = fakeRouter();
  const url = await serve(t, router);
  const cases: [string, number][] = [
    ['{"journeyId":', 400],
    [JSON.stringify({ pad: 'x'.repeat(TELEMETRY_MAX_BODY) }), 413],
  ];
  for (const [body, status] of cases) {
    const r = await post(`${url}/journey/progress`, body);
    assert.equal(r.status, status);
    assert.match(r.headers.get('content-type') ?? '', /application\/json/);
    assert.equal(r.headers.get('x-powered-by'), null);
    const text = await r.text();
    assert.ok(text.length < 200, text);
    assert.doesNotMatch(text, /<|\bat |node_modules|[\\/]src[\\/]/);
    assert.deepEqual(JSON.parse(text), {
      error: 'bad_request',
      ...NOT_RECORDED,
    });
  }
  const unknown = await post(`${url}/journey/anything`, '{}');
  assert.equal(unknown.status, 404);
  assert.deepEqual(await unknown.json(), {
    error: 'not_found',
    ...NOT_RECORDED,
  });
  assert.deepEqual(lines, []);
});

test('DAY-9.8 a server error answers short JSON and logs one short line', async (t) => {
  const lines = quiet(t);
  const url = await serve(t, () => {
    throw new TypeError('boom at /srv/app/index.cjs:1:2');
  });
  const r = await post(
    `${url}/journey/progress`,
    JSON.stringify({ journeyId: 'j1', progress: 0.5, action: 'dig' })
  );
  assert.equal(r.status, 500);
  assert.deepEqual(await r.json(), { error: 'server_error', ...NOT_RECORDED });
  assert.deepEqual(lines, ['telemetry: TypeError']);
});
