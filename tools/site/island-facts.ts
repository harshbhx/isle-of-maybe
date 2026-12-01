// A day's island as the website shows it (SHIP-9.6, SHIP-9.7): day number, biome and coastline.
// Shape only, never landmarks, so nothing here helps anyone chart or hunt. Pure: used by the
// browser (Atlas), the Worker (/today.svg, /today.json) and the tests.
import { biomeFor, type Biome } from '../../src/shared/biome.ts';
import { coastLoops, smoothLoop } from '../../src/shared/coast.ts';
import {
  addDays,
  dayNumber,
  LAUNCH_DAY,
  modifierFor,
  msUntilNextDay,
  utcDay,
} from '../../src/shared/day.ts';
import { islandForDay } from '../../src/shared/island.ts';
import { H, W, type Tile } from '../../src/shared/types.ts';

export const BIOME_WORDS: Record<Biome, string> = {
  tropical: 'a tropical isle',
  volcanic: 'a volcanic isle',
  autumn: 'an autumn isle',
  mangrove: 'a mangrove isle',
  frost: 'a frost isle',
  coral: 'a coral isle',
};

/** Pixels per tile in the coastline paths: a 400 × 400 view box. */
export const K = 10;

export type DayFacts = {
  day: string;
  number: number;
  biome: Biome;
  words: string;
  /** SVG path data for the smoothed coastline, at K px a tile. */
  coast: string;
  dock: Tile;
};

/** Facts for one day. Days before launch are drawn as Day 1. */
export const dayFacts = (day: string): DayFacts => {
  const d = dayNumber(day) < 1 ? LAUNCH_DAY : day;
  const island = islandForDay(d, modifierFor(d));
  const coast = coastLoops(island.terrain)
    .map(
      (loop) =>
        smoothLoop(loop)
          .map((p, i) => `${i === 0 ? 'M' : 'L'}${(p.x * K).toFixed(1)} ${(p.y * K).toFixed(1)}`)
          .join('') + 'Z'
    )
    .join('');
  const biome = biomeFor(island.seed);
  return { day: d, number: dayNumber(d), biome, words: BIOME_WORDS[biome], coast, dock: island.dock };
};

export type TodayFacts = DayFacts & { prelaunch: boolean; nextInSeconds: number };

export const todayFacts = (ms: number): TodayFacts => {
  const today = utcDay(ms);
  return {
    ...dayFacts(today),
    prelaunch: dayNumber(today) < 1,
    nextInSeconds: Math.round(msUntilNextDay(ms) / 1000),
  };
};

/** Every day from Day 1 to today, newest first (empty before launch). */
export const atlasDays = (ms: number): string[] => {
  const n = dayNumber(utcDay(ms));
  return Array.from({ length: Math.max(0, n) }, (_, i) => addDays(LAUNCH_DAY, n - 1 - i));
};

const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Today's island as a self-contained SVG card (SHIP-9.7), 1200 × 630 so it also works as a link
 * preview. Fonts arrive as base64 WOFF2 so it renders the same inside an <img> on GitHub.
 */
export const todayCardSvg = (f: TodayFacts, fonts: { display: string; body: string }): string => {
  const title = `Day ${f.prelaunch ? 1 : f.number}`;
  const kicker = f.prelaunch ? 'Isle of Maybe sets sail 5 Dec' : 'Today on Isle of Maybe';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-label="${esc(`Isle of Maybe, ${title}: today's island is ${f.words}`)}">
<defs><style>
@font-face{font-family:F;font-weight:900;src:url(data:font/woff2;base64,${fonts.display}) format('woff2')}
@font-face{font-family:B;font-weight:600;src:url(data:font/woff2;base64,${fonts.body}) format('woff2')}
.f{font-family:F,Georgia,serif;font-weight:900}.b{font-family:B,system-ui,sans-serif;font-weight:600}
</style>
<pattern id="w" width="28" height="14" patternUnits="userSpaceOnUse"><path d="M2 8q5-5 10 0t10 0" fill="none" stroke="#4cc3b9" stroke-width="1.6" opacity=".55"/></pattern></defs>
<rect width="1200" height="630" fill="#0a6468"/>
<g transform="translate(64 64) rotate(-2 251 251)">
<rect width="502" height="502" rx="14" fill="#fff4dc"/>
<rect x="12" y="12" width="478" height="478" rx="8" fill="url(#w)" stroke="#2b1d12" stroke-opacity=".25" stroke-width="2"/>
<g transform="translate(51 51)">
<path d="${f.coast}" fill="#f2e2b6" stroke="#2b1d12" stroke-width="3.2" stroke-linejoin="round"/>
<circle cx="${(f.dock.x + 0.5) * K}" cy="${(f.dock.y + 0.5) * K}" r="7" fill="#b8233f"/>
</g></g>
<g transform="translate(640 0)">
<text x="0" y="168" class="b" font-size="28" fill="#c8eee7">${kicker}</text>
<text x="0" y="262" class="f" font-size="96" fill="#fff7e8">${esc(title)}</text>
<text x="0" y="330" class="b" font-size="36" fill="#fff7e8">${esc(f.words.replace(/^./, (c) => c.toUpperCase()))}</text>
<text x="0" y="420" class="b" font-size="26" fill="#c8eee7">Follow a stranger's map to</text>
<text x="0" y="456" class="b" font-size="26" fill="#c8eee7">their buried chest. A new island</text>
<text x="0" y="492" class="b" font-size="26" fill="#c8eee7">lands every day at 00:00 UTC.</text>
<text x="0" y="566" class="f" font-size="30" fill="#ffcf6b">r/IsleOfMaybe</text>
</g>
</svg>`;
};

/** The same facts as JSON (SHIP-9.7). */
export const todayJson = (f: TodayFacts): object => ({
  game: 'Isle of Maybe',
  day: f.day,
  dayNumber: f.prelaunch ? 1 : f.number,
  prelaunch: f.prelaunch,
  biome: f.biome,
  nextIslandInSeconds: f.nextInSeconds,
  grid: { width: W, height: H },
  play: 'https://www.reddit.com/r/IsleOfMaybe/',
  card: 'https://isle-of-maybe.dualmindlab.tech/today.svg',
});
