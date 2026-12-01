// The story of a miss (HUNT-4.7): how close the player came, then how far the map was off.
// Pure, so the reveal and its tests agree on every case.
import type { Tile } from './types.ts';

export type MissStory =
  | { k: 'close'; d: number }
  | { k: 'missedBy'; d: number }
  | { k: 'tide' }
  | { k: 'gaveUp' };
export type MapStory =
  { k: 'spotOn' } | { k: 'off'; d: number } | { k: 'far'; d: number };

/** Paces between two tiles: the larger of the two axis gaps, the way digging counts "beside". */
const paces = (a: Tile, b: Tile): number =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

export const missStory = (
  holes: readonly Tile[],
  chest: Tile,
  reason: 'found' | 'shovels' | 'gaveUp' | 'tide'
): MissStory => {
  if (holes.length === 0)
    return reason === 'tide' ? { k: 'tide' } : { k: 'gaveUp' };
  const d = Math.min(...holes.map((h) => paces(h, chest)));
  return d <= 3 ? { k: 'close', d } : { k: 'missedBy', d };
};

/** `distance` is the server's X-to-chest distance in paces (HUNT-4.2), or null with no X. */
export const mapStory = (distance: number | null): MapStory | null =>
  distance === null
    ? null
    : distance === 0
      ? { k: 'spotOn' }
      : distance >= 10
        ? { k: 'far', d: distance }
        : { k: 'off', d: distance };
