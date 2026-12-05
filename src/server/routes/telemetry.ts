// The journey telemetry routes (DAY-9.1) in front of Reddit's router: only the game's own events go
// through (DAY-9.7), and every error comes back as short JSON with no stack (DAY-9.8).
import express, {
  type ErrorRequestHandler,
  type Express,
  type RequestHandler,
} from 'express';
import { JOURNEY_ACTIONS } from '../../shared/journey.ts';

export const TELEMETRY_BASE = '/api/telemetry';
/** The game's bodies are under 200 bytes; anything near this is not from the game. */
export const TELEMETRY_MAX_BODY = 2048;
/** Journey ids are Reddit's own short tokens: 1 to 128 printable ASCII characters, no spaces (DAY-9.10). */
const JOURNEY_ID = /^[!-~]{1,128}$/;

/** What the SDK router answers for an event it didn't record. */
export const NOT_RECORDED = {
  receipt: {
    status: 'JOURNEY_RECEIPT_INVALID',
    message: 'Invalid: Event payload was not recorded.',
  },
};

type Endpoint = 'start' | 'progress' | 'interaction' | 'end' | 'appReady';

const ENDPOINTS: Record<string, Endpoint> = {
  [`${TELEMETRY_BASE}/journey/start`]: 'start',
  [`${TELEMETRY_BASE}/journey/progress`]: 'progress',
  [`${TELEMETRY_BASE}/journey/interaction`]: 'interaction',
  [`${TELEMETRY_BASE}/journey/end`]: 'end',
  [`${TELEMETRY_BASE}/journey/app-ready`]: 'appReady',
};

type Body = Record<string, unknown>;
export type Cleaned = { ok: true; body: Body } | { ok: false };

const isRecord = (v: unknown): v is Body =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isId = (v: unknown): v is string =>
  typeof v === 'string' && JOURNEY_ID.test(v);
const isAction = (v: unknown): v is string =>
  JOURNEY_ACTIONS.some((a) => a === v);
const isNum = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v);

const DROP: Cleaned = { ok: false };

/**
 * The body Reddit's router may see for this endpoint, rebuilt from the known fields only, or DROP.
 * It checks everything the router checks, so the router never answers 400 or logs a warning, and
 * it never passes `actionDetails` (free text) or an action name the game doesn't send (DAY-9.4).
 */
export const cleanTelemetry = (endpoint: Endpoint, body: unknown): Cleaned => {
  if (endpoint === 'start' || endpoint === 'appReady')
    return { ok: true, body: {} };
  if (!isRecord(body)) return DROP;
  if (endpoint === 'progress') {
    const { journeyId, progress, action } = body;
    if (!isId(journeyId) || !isNum(progress) || progress < 0 || progress > 1)
      return DROP;
    if (action !== undefined && !isAction(action)) return DROP;
    return {
      ok: true,
      body: {
        journeyId,
        progress,
        ...(action === undefined ? {} : { action }),
      },
    };
  }
  if (endpoint === 'interaction') {
    const { journeyId, action } = body;
    if (!isAction(action)) return DROP;
    if (journeyId !== undefined && journeyId !== '' && !isId(journeyId))
      return DROP;
    return {
      ok: true,
      body: { action, ...(isId(journeyId) ? { journeyId } : {}) },
    };
  }
  const { journeyId, complete, game } = body;
  if (!isId(journeyId)) return DROP;
  if (complete !== undefined && typeof complete !== 'boolean') return DROP;
  if (game === undefined)
    return {
      ok: true,
      body: { journeyId, ...(complete === undefined ? {} : { complete }) },
    };
  if (!isRecord(game)) return DROP;
  const { win, score } = game;
  if (win !== undefined && typeof win !== 'boolean') return DROP;
  if (score !== undefined && !isNum(score)) return DROP;
  return {
    ok: true,
    body: {
      journeyId,
      ...(complete === undefined ? {} : { complete }),
      game: { win: win ?? false, score: score ?? 0 },
    },
  };
};

/** Lets through only clean events; the rest get the router's "not recorded" answer, unlogged. */
const filter: RequestHandler = (req, res, next) => {
  const endpoint = req.method === 'POST' ? ENDPOINTS[req.path] : undefined;
  if (endpoint === undefined) {
    res.status(404).json({ error: 'not_found', ...NOT_RECORDED });
    return;
  }
  const cleaned = cleanTelemetry(endpoint, req.body);
  if (!cleaned.ok) {
    res.status(200).json(NOT_RECORDED);
    return;
  }
  req.body = cleaned.body;
  next();
};

const clientStatus = (err: unknown): number | null =>
  isRecord(err) && isNum(err.status) && err.status >= 400 && err.status < 500
    ? err.status
    : null;

/**
 * Bad JSON, a body over the cap, or a crash: short JSON, never Express's HTML page with a stack.
 * A bad request is the sender's problem and logs nothing; anything else logs one short line.
 */
const errors: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
  const status = clientStatus(err);
  if (status === null)
    console.error(`telemetry: ${err instanceof Error ? err.name : 'error'}`);
  if (res.headersSent) {
    res.end();
    return;
  }
  res.status(status ?? 500).json({
    error: status === null ? 'server_error' : 'bad_request',
    ...NOT_RECORDED,
  });
};

/** The telemetry app: body cap, filter, Reddit's router (passed in), then the error answer. */
export const telemetryApp = (router: RequestHandler): Express => {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: TELEMETRY_MAX_BODY }));
  app.use(filter);
  app.use(router);
  app.use(errors);
  return app;
};
