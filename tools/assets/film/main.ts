// The real 3D island and explorer for the launch film, driven from Playwright through window.F.
import { createIsland3D } from '../../../src/client/island/three/island3d.ts';
import { islandForDay } from '../../../src/shared/island.ts';
import { modifierFor } from '../../../src/shared/day.ts';
import { walkable } from '../../../src/shared/path.ts';
import { hazardsFor } from '../../../src/shared/hazards.ts';
import { coastDistance } from '../../../src/shared/tide.ts';
import type { Tile } from '../../../src/shared/types.ts';

const q = new URLSearchParams(location.search);
const day = q.get('day') ?? '2026-12-06';
const island = islandForDay(day, (q.get('mod') as never) ?? modifierFor(day));
const hz = hazardsFor(island);
const canvas = document.getElementById('c') as HTMLCanvasElement;
const h = createIsland3D(canvas, { reducedMotion: false, adaptive: false, onFail: () => console.error('fail') });
const hazards = { tide: 0, coast: coastDistance(island), quicksand: hz.quicksand };
const base = { island, hazards, seen: null, footprints: [], holes: [], route: [], markers: [], link: false, highlight: null };
let sailor: Tile = island.dock;
const view = (zoom: number, focus: Tile | null) => h.update({ ...base, sailor }, zoom, focus);
view(Number(q.get('zoom') ?? '1'), island.dock);
h.setHat((q.get('hat') as never) ?? 'legend');
h.setSign(island.name, q.get('by'), "'Fraunces', Georgia, serif");
const w = window as unknown as Record<string, unknown>;
w.F = {
  island, h, view,
  drive(start: Tile) {
    sailor = start;
    h.drive({
      start,
      blocked: (x: number, y: number) => !walkable(island.terrain, x, y),
      ground: (x: number, y: number) => {
        const i = y * 40 + x;
        return hz.quicksand.has(i) ? 'quicksand' : hz.thicket.has(i) ? 'thicket' : 'open';
      },
      onStep: () => {},
    });
  },
  near(dx: number, dy: number): Tile {
    const d = island.dock;
    let best = d;
    let bd = 1e9;
    for (let y = 0; y < 40; y++)
      for (let x = 0; x < 40; x++)
        if (walkable(island.terrain, x, y)) {
          const s = (x - d.x - dx) ** 2 + (y - d.y - dy) ** 2;
          if (s < bd) { bd = s; best = { x, y }; }
        }
    return best;
  },
  landmarks: island.landmarks.map((l) => ({ t: l.type, x: l.at.x, y: l.at.y })),
  dock: island.dock,
  quick: [...hz.quicksand].map((i) => ({ x: i % 40, y: Math.floor(i / 40) })),
  thick: [...hz.thicket].map((i) => ({ x: i % 40, y: Math.floor(i / 40) })),
  // Fog of war, as in the game: reveal a radius around wherever the explorer has been.
  mask: null as Uint8Array | null,
  reveal(r: number, zoom: number) {
    const f = w.F as { mask: Uint8Array | null };
    const p = h.position() ?? sailor;
    const m = new Uint8Array(f.mask ?? new Uint8Array(200));
    for (let y = 0; y < 40; y++)
      for (let x = 0; x < 40; x++)
        if ((x - p.x) ** 2 + (y - p.y) ** 2 <= r * r) {
          const i = y * 40 + x;
          m[i >> 3] = (m[i >> 3] ?? 0) | (1 << (i & 7));
        }
    f.mask = m;
    base.seen = m as never;
    view(zoom, null);
  },
  sign(title: string, by: string | null) {
    h.setSign(title, by, "'Fraunces', Georgia, serif");
  },
};
