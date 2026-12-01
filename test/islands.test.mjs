// The showcase islands on GitHub must never be a real day's island (SHIP-10.1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BIOMES, biomeFor } from '../src/shared/biome.ts';
import { generateIsland, seedFor } from '../src/shared/island.ts';
import { addDays, LAUNCH_DAY } from '../src/shared/day.ts';
import { couldBeDaySeed, islandGeoJson, islandStl, showcaseSeed } from '../tools/islands/islands.ts';

test('SHIP-10.1 every showcase seed has its biome and can never be a day seed', () => {
  for (const biome of BIOMES) {
    const seed = showcaseSeed(biome);
    assert.equal(biomeFor(seed), biome);
    assert.equal(couldBeDaySeed(seed), false, seed);
    assert.equal(couldBeDaySeed(generateIsland(seed, 'clear').seed), false);
  }
  // The guard itself: every day of the first year is caught.
  for (let n = 0; n < 366; n++) assert.equal(couldBeDaySeed(seedFor(addDays(LAUNCH_DAY, n))), true);
});

test('SHIP-10.1 the STL and GeoJSON are well formed', () => {
  const isl = generateIsland(showcaseSeed('coral'), 'clear');
  const stl = islandStl(isl, 'coral');
  assert.equal(stl.length, 84 + stl.readUInt32LE(80) * 50);
  const geo = islandGeoJson(isl, 'coral');
  assert.equal(geo.type, 'FeatureCollection');
  const pins = geo.features.filter((f) => f.geometry.type === 'Point');
  assert.equal(pins.length, isl.landmarks.length + 1);
});
