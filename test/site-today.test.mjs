// The website's live today card and Atlas (SHIP-9.6, SHIP-9.7): right day, coastline only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { atlasDays, dayFacts, todayCardSvg, todayFacts, todayJson } from '../tools/site/island-facts.ts';
import { islandForDay } from '../src/shared/island.ts';
import { modifierFor } from '../src/shared/day.ts';

const at = (iso) => Date.parse(iso);

test('SHIP-9.7 the live card shows the right day and never a landmark', () => {
  const f = todayFacts(at('2026-12-08T12:00:00Z'));
  assert.equal(f.number, 4);
  assert.equal(f.prelaunch, false);
  assert.equal(f.nextInSeconds, 12 * 3600);
  const svg = todayCardSvg(f, { display: 'AA==', body: 'AA==' });
  assert.match(svg, /Day 4/);
  // Only the coastline and the dock: no landmark position appears in the card.
  const isl = islandForDay('2026-12-08', modifierFor('2026-12-08'));
  for (const l of isl.landmarks) assert.doesNotMatch(svg, new RegExp(`cx="${(l.at.x + 0.5) * 10}" cy="${(l.at.y + 0.5) * 10}"`));
  assert.equal(todayJson(f).dayNumber, 4);
  assert.doesNotMatch(JSON.stringify(todayJson(f)), /landmark|chest/i);
});

test('SHIP-9.7 before launch the card shows Day 1', () => {
  const f = todayFacts(at('2026-12-01T10:00:00Z'));
  assert.equal(f.prelaunch, true);
  assert.equal(f.day, '2026-12-05');
  assert.equal(todayJson(f).dayNumber, 1);
});

test('SHIP-9.6 the Atlas lists Day 1 to today, newest first', () => {
  assert.deepEqual(atlasDays(at('2026-12-01T00:00:00Z')), []);
  assert.deepEqual(atlasDays(at('2026-12-07T23:59:00Z')), ['2026-12-07', '2026-12-06', '2026-12-05']);
  assert.equal(dayFacts('2026-12-06').number, 2);
});
