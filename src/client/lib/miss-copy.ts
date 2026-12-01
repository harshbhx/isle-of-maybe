// The words for a miss (HUNT-4.7): the player's story as the headline, the map's as a second line.
import type { Reveal } from '../../shared/api.ts';
import { mapStory, missStory } from '../../shared/miss.ts';
import type { Tile } from '../../shared/types.ts';
import { copy, fmt } from '../copy.ts';

export const missWords = (
  reveal: Reveal,
  holes: readonly Tile[]
): { headline: string; map: string | null } => {
  const you = missStory(holes, reveal.chest, reveal.reason);
  let headline: string;
  if (you.k === 'tide') headline = copy.reveal.missedTide;
  else if (you.k === 'gaveUp') headline = copy.reveal.missedGaveUp;
  else
    headline = fmt(
      you.k === 'close' ? copy.reveal.missedClose : copy.reveal.missedBy,
      { d: you.d }
    );
  const m = mapStory(reveal.chartX === null ? null : reveal.distance);
  let map: string | null = null;
  if (m !== null && m.k === 'spotOn') map = copy.reveal.mapSpotOn;
  else if (m !== null)
    map = fmt(m.k === 'far' ? copy.reveal.mapFar : copy.reveal.mapOff, {
      d: m.d,
    });
  return { headline, map };
};
