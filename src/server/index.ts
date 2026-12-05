// Server entry: public /api routes for the game client, /internal routes for Devvit, and the
// journey telemetry routes (DAY-9.1).
import { Hono } from 'hono';
import { getRequestListener } from '@hono/node-server';
import { createTelemetryRouter } from '@devvit/analytics/server/reddit';
import { createServer, getServerPort } from '@devvit/web/server';
import { api } from './routes/api';
import { internal } from './routes/internal';
import { TELEMETRY_BASE, telemetryApp } from './routes/telemetry';

const app = new Hono();

app.route('/api', api);
app.route('/internal', internal);

// Reddit's own router, so the Games tab hears "completed" the way the SDK expects, behind a filter
// that passes only the game's own events (DAY-9.7, DAY-9.8). Outside the gameplay rate limit (DAY-9.1).
const telemetry = telemetryApp(createTelemetryRouter());
const hono = getRequestListener(app.fetch);

const server = createServer((req, res) => {
  if ((req.url ?? '').startsWith(`${TELEMETRY_BASE}/`)) telemetry(req, res);
  else void hono(req, res);
});
server.listen(getServerPort());
