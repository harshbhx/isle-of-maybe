// The path a player walked, ready to draw on the reveal map (HUNT-4.6): repeats dropped, and long
// walks thinned evenly to at most `max` dots, always keeping where they started and stopped.
import type { Tile } from './types.ts';

export const walkedTrail = (steps: readonly Tile[], max = 200): Tile[] => {
  const path: Tile[] = [];
  for (const s of steps) {
    const last = path[path.length - 1];
    if (last === undefined || last.x !== s.x || last.y !== s.y) path.push(s);
  }
  if (path.length <= max) return path;
  const out: Tile[] = [];
  for (let i = 0; i < max; i++) {
    const t = path[Math.round((i * (path.length - 1)) / (max - 1))];
    if (t !== undefined) out.push(t);
  }
  return out;
};
