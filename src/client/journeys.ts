// Devvit Journeys (DAY-9): tells Reddit's Games tab when a sitting starts, how far it got and how
// it ended, so the tab can show "completed" and a streak. Fire-and-forget, never a name or a position.
import {
  createTelemetryClient,
  type TelemetryClient,
} from '@devvit/analytics/client/reddit';
import { createJourneys } from '../shared/journey.ts';

// The SDK warns in the console when a request fails; the game keeps a clean console (hard rule 10),
// so a failed or refused call comes back as an empty, successful answer instead.
const quietFetch: typeof fetch = async (input, init) => {
  try {
    const res = await fetch(input, init);
    if (res.ok) return res;
  } catch {
    // Offline or blocked: fall through to the empty answer.
  }
  return new Response(
    JSON.stringify({
      receipt: { status: 'JOURNEY_RECEIPT_UNSPECIFIED', message: '' },
    }),
    { status: 200, headers: { 'content-type': 'application/json' } }
  );
};

// Made on first use, so nothing runs at import time.
let client: TelemetryClient | null = null;
const tel = (): TelemetryClient => {
  client ??= createTelemetryClient({ fetch: quietFetch });
  return client;
};

export const journeys = createJourneys(tel);
