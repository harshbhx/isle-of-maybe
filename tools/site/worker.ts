// The website's Worker (SHIP-9.7). Static files in site/ are served by Cloudflare as they are; this
// script only answers /today.svg and /today.json (run_worker_first in wrangler.jsonc), computed
// from the date with the game's shared generator. No storage, no outside requests.
import display from '../../site/assets/fonts/fraunces-900.woff2';
import body from '../../site/assets/fonts/bricolage-600.woff2';
import { todayCardSvg, todayFacts, todayJson } from './island-facts.ts';

type Env = { ASSETS: { fetch: (req: Request) => Promise<Response> } };

const b64 = (buf: ArrayBuffer): string => {
  let s = '';
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 0x8000)
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};
let fonts: { display: string; body: string } | null = null;

// Ten minutes, and never past midnight UTC, so a new island shows up on time (GitHub's image
// proxy honours this).
const cacheFor = (nextInSeconds: number): string =>
  `public, max-age=${Math.max(30, Math.min(600, nextInSeconds))}`;

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const path = new URL(req.url).pathname;
    if (path === '/today.svg' || path === '/today.json') {
      const f = todayFacts(Date.now());
      const headers = {
        'cache-control': cacheFor(f.nextInSeconds),
        'access-control-allow-origin': '*',
        'x-content-type-options': 'nosniff',
      };
      if (path === '/today.json')
        return new Response(JSON.stringify(todayJson(f), null, 2), {
          headers: { ...headers, 'content-type': 'application/json; charset=utf-8' },
        });
      fonts ??= { display: b64(display), body: b64(body) };
      return new Response(todayCardSvg(f, fonts), {
        headers: {
          ...headers,
          'content-type': 'image/svg+xml; charset=utf-8',
          // An image, not a page: nothing in it may run or load.
          'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; font-src data:",
        },
      });
    }
    return env.ASSETS.fetch(req);
  },
};
