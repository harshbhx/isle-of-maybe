// Showcase islands for GitHub (SHIP-10.1): one per biome, as a binary STL (GitHub shows a 3D model)
// and a GeoJSON map at Null Island (GitHub shows an interactive map).
// The seeds can never be a day's seed, so nothing here helps anyone on a real island.
//   npm run islands
import { mkdirSync, writeFileSync } from 'node:fs';
import { BIOMES, biomeFor, type Biome } from '../../src/shared/biome.ts';
import { generateIsland } from '../../src/shared/island.ts';
import { OVERRIDES } from '../../src/shared/overrides.ts';
import {
  GRASS,
  H,
  LANDMARK,
  ROCK,
  SAND,
  W,
  WATER,
  type Island,
  type LandmarkType,
} from '../../src/shared/types.ts';

/** Day seeds look like `maybe-YYYY-MM-DD` (or a curated override); showcase seeds never do. */
export const SHOWCASE_PREFIX = 'showcase-';

/** The first `showcase-<biome>-<n>` seed whose biome is that biome. */
export const showcaseSeed = (biome: Biome): string => {
  for (let n = 1; n < 1000; n++) {
    const seed = `${SHOWCASE_PREFIX}${biome}-${n}`;
    if (biomeFor(seed) === biome) return seed;
  }
  throw new Error(`no showcase seed for ${biome}`);
};

/** True if a seed could ever be a day's island seed (or one of its re-rolls, `seed#n`). */
export const couldBeDaySeed = (seed: string): boolean => {
  const base = seed.replace(/#\d+$/, '');
  return base.startsWith('maybe-') || Object.values(OVERRIDES).includes(base);
};

// Heights per terrain, in tile widths: chunky, like the game's low-poly island.
const HEIGHT: Record<number, number> = {
  [WATER]: 0,
  [SAND]: 0.5,
  [GRASS]: 1.1,
  [ROCK]: 2.6,
  [LANDMARK]: 1.9,
};
const at = (isl: Island, x: number, y: number): number =>
  x < 0 || y < 0 || x >= W || y >= H
    ? WATER
    : (isl.terrain[y * W + x] ?? WATER);

/** A binary STL: a column per land tile, with walls wherever the ground steps down. */
export const islandStl = (isl: Island, biome: Biome): Buffer => {
  type V = [number, number, number];
  const tris: { n: V; v: V[]; c: number }[] = [];
  // Per-face colour (the "COLOR=" STL extension, read by three.js-based viewers): 5 bits a channel,
  // red low, bit 15 clear. Viewers without it show plain grey, which still reads as an island.
  const rgb15 = (hex: string): number => {
    const v = parseInt(hex.slice(1), 16);
    const ch = (shift: number): number =>
      Math.round((((v >> shift) & 255) / 255) * 31);
    return ch(16) | (ch(8) << 5) | (ch(0) << 10);
  };
  const colourOf = (t: number): number =>
    rgb15(
      t === SAND
        ? PALETTE[biome].sand
        : t === ROCK
          ? '#8a8178'
          : t === LANDMARK
            ? '#6a513a'
            : PALETTE[biome].grass
    );
  let face = 0;
  // Every face is wound to point along `out`, so viewers that hide back faces still show it.
  const quad = (out: V, a: V, b: V, c: V, d: V): void => {
    const u: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const w: V = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const cr: V = [
      u[1] * w[2] - u[2] * w[1],
      u[2] * w[0] - u[0] * w[2],
      u[0] * w[1] - u[1] * w[0],
    ];
    const flip = cr[0] * out[0] + cr[1] * out[1] + cr[2] * out[2] < 0;
    const [p, q, r, t] = flip ? [a, d, c, b] : [a, b, c, d];
    tris.push(
      { n: out, v: [p, q, r], c: face },
      { n: out, v: [p, r, t], c: face }
    );
  };
  // y flipped so north is up in the viewer. No sea plate: in a one-colour viewer the island's
  // silhouette is its coastline, so it floats as a closed solid with a flat bottom at z = 0.
  const Y = (y: number): number => H - y;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const h = HEIGHT[at(isl, x, y)] ?? 0;
      if (h === 0) continue;
      face = colourOf(at(isl, x, y));
      quad(
        [0, 0, 1],
        [x, Y(y), h],
        [x, Y(y + 1), h],
        [x + 1, Y(y + 1), h],
        [x + 1, Y(y), h]
      );
      quad(
        [0, 0, -1],
        [x, Y(y), 0],
        [x, Y(y + 1), 0],
        [x + 1, Y(y + 1), 0],
        [x + 1, Y(y), 0]
      );
      const wall = (
        nx: number,
        ny: number,
        out: V,
        a: [number, number],
        b: [number, number]
      ): void => {
        const n = HEIGHT[at(isl, nx, ny)] ?? 0;
        if (n >= h) return;
        quad(
          out,
          [a[0], a[1], n],
          [b[0], b[1], n],
          [b[0], b[1], h],
          [a[0], a[1], h]
        );
      };
      wall(x, y - 1, [0, 1, 0], [x, Y(y)], [x + 1, Y(y)]);
      wall(x, y + 1, [0, -1, 0], [x, Y(y + 1)], [x + 1, Y(y + 1)]);
      wall(x - 1, y, [-1, 0, 0], [x, Y(y)], [x, Y(y + 1)]);
      wall(x + 1, y, [1, 0, 0], [x + 1, Y(y)], [x + 1, Y(y + 1)]);
    }
  const buf = Buffer.alloc(84 + tris.length * 50);
  // Header: the default colour after COLOR= (ink), then the island's name.
  buf.write('COLOR=', 0, 'ascii');
  buf.writeUInt8(0x2b, 6);
  buf.writeUInt8(0x1d, 7);
  buf.writeUInt8(0x12, 8);
  buf.writeUInt8(255, 9);
  buf.write(
    ` Isle of Maybe showcase island ${isl.seed}`.slice(0, 69),
    10,
    'ascii'
  );
  buf.writeUInt32LE(tris.length, 80);
  tris.forEach((t, i) => {
    const o = 84 + i * 50;
    t.n.forEach((c, j) => buf.writeFloatLE(c, o + j * 4));
    t.v.forEach((v, k) =>
      v.forEach((c, j) => buf.writeFloatLE(c * 2, o + 12 + k * 12 + j * 4))
    );
    buf.writeUInt16LE(t.c, o + 48);
  });
  return buf;
};

// Ground colours per biome, close to the game's palette.
const PALETTE: Record<Biome, { sand: string; grass: string }> = {
  tropical: { sand: '#f2d99b', grass: '#6dbe5a' },
  volcanic: { sand: '#4a4440', grass: '#5f7f3a' },
  autumn: { sand: '#efd29a', grass: '#d98c3a' },
  mangrove: { sand: '#a8956a', grass: '#4f7a3d' },
  frost: { sand: '#d9e2e6', grass: '#f4f7f8' },
  coral: { sand: '#f7e3b0', grass: '#7ccf6a' },
};
const MAKI: Record<LandmarkType, string> = {
  palm: 'park',
  twinPalms: 'park',
  boulder: 'mountain',
  skullRock: 'danger',
  hut: 'lodging',
  wreck: 'ferry',
  well: 'water',
  statue: 'monument',
  campfire: 'campsite',
  cave: 'triangle-stroked',
};
const WORDS: Record<LandmarkType, string> = {
  palm: 'Palm',
  twinPalms: 'Twin palms',
  boulder: 'Boulder',
  skullRock: 'Skull rock',
  hut: 'Hut',
  wreck: 'Wreck',
  well: 'Well',
  statue: 'Statue',
  campfire: 'Campfire',
  cave: 'Cave',
};

/** About 55 m a tile, centred on Null Island (0°, 0°): an island where no island is. */
const STEP = 0.0005;
const lon = (x: number): number => +((x - W / 2) * STEP).toFixed(6);
const lat = (y: number): number => +((H / 2 - y) * STEP).toFixed(6);

/** A GeoJSON map: land as runs of same-terrain tiles, coloured with simplestyle; landmarks as pins. */
export const islandGeoJson = (isl: Island, biome: Biome): object => {
  const colour = (t: number): string =>
    t === SAND
      ? PALETTE[biome].sand
      : t === ROCK
        ? '#8a8178'
        : PALETTE[biome].grass;
  const name = (t: number): string =>
    t === SAND ? 'Sand' : t === ROCK ? 'Rock' : 'Grass';
  const features: object[] = [];
  for (let y = 0; y < H; y++) {
    let x = 0;
    while (x < W) {
      const t = at(isl, x, y) === LANDMARK ? GRASS : at(isl, x, y);
      let end = x + 1;
      while (
        end < W &&
        (at(isl, end, y) === LANDMARK ? GRASS : at(isl, end, y)) === t
      )
        end++;
      if (t !== WATER)
        features.push({
          type: 'Feature',
          properties: {
            title: name(t),
            fill: colour(t),
            'fill-opacity': 0.95,
            'stroke-width': 0,
          },
          geometry: {
            type: 'Polygon',
            coordinates: [
              [
                [lon(x), lat(y)],
                [lon(end), lat(y)],
                [lon(end), lat(y + 1)],
                [lon(x), lat(y + 1)],
                [lon(x), lat(y)],
              ],
            ],
          },
        });
      x = end;
    }
  }
  const pin = (
    x: number,
    y: number,
    title: string,
    symbol: string,
    color: string
  ): object => ({
    type: 'Feature',
    properties: {
      title,
      'marker-symbol': symbol,
      'marker-color': color,
      'marker-size': 'small',
    },
    geometry: { type: 'Point', coordinates: [lon(x + 0.5), lat(y + 0.5)] },
  });
  for (const l of isl.landmarks)
    features.push(pin(l.at.x, l.at.y, WORDS[l.type], MAKI[l.type], '#2b1d12'));
  features.push(
    pin(isl.dock.x, isl.dock.y, `The dock of ${isl.name}`, 'harbor', '#b8233f')
  );
  return { type: 'FeatureCollection', features };
};

if (import.meta.url === `file://${process.argv[1]}`) {
  const out = new URL('../../islands/', import.meta.url).pathname;
  mkdirSync(out, { recursive: true });
  for (const biome of BIOMES) {
    const seed = showcaseSeed(biome);
    const isl = generateIsland(seed, 'clear');
    writeFileSync(`${out}${biome}.stl`, islandStl(isl, biome));
    writeFileSync(
      `${out}${biome}.geojson`,
      JSON.stringify(islandGeoJson(isl, biome))
    );
    console.log(
      `${biome}: ${seed} -> ${isl.name}, ${isl.landmarks.length} landmarks`
    );
  }
}
