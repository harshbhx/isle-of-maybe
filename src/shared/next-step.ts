// What the splash button opens for this player today (DAY-3.7): first sail, an unfinished hunt, an
// unfinished chart, another hunt, or the day's result. It names the screen the game will actually open on.
import type { MyChestState, UserState } from './api.ts';
import { addDays } from './day.ts';

/** A post can still take its chart today, or the day after it ended (CHART-3.7). */
export const chartDay = (day: string, today: string): boolean =>
  day === today || addDays(day, 1) === today;

export type NextStep =
  | { k: 'sail' }
  | { k: 'resume' }
  | { k: 'ended' }
  | { k: 'chart' }
  | { k: 'again'; left: number }
  | { k: 'day' };

/**
 * The chest you buried but never charted (CHART-3.5): the game reopens its editor, or nobody could ever
 * hunt it. Pass chartDay(): today's post takes a chart, and so does yesterday's (CHART-3.7); older posts
 * never ask.
 */
export const unfinishedChart = (
  user: Pick<UserState, 'buried' | 'chartId' | 'chest'>,
  isToday: boolean
): MyChestState | null =>
  isToday && user.buried && user.chartId === null ? user.chest : null;

export const nextStep = (
  user: Pick<
    UserState,
    'loggedIn' | 'huntsToday' | 'huntsLeft' | 'buried' | 'chartId' | 'chest'
  > & {
    /** Only the kind matters here: UserState.openHunt fits as it is. */
    openHunt?: { k: 'live' | 'ended' } | null;
  },
  isToday: boolean
): NextStep => {
  // Logged out, or nothing played yet: the plain invitation.
  if (!user.loggedIn || user.huntsToday === 0) return { k: 'sail' };
  // A hunt left mid-way opens first (HUNT-2.4, HUNT-2.5), so the button says so.
  if (user.openHunt?.k === 'live') return { k: 'resume' };
  if (user.openHunt?.k === 'ended') return { k: 'ended' };
  // Then a buried chest still waiting for its chart (CHART-3.5).
  if (unfinishedChart(user, isToday) !== null) return { k: 'chart' };
  return user.huntsLeft > 0
    ? { k: 'again', left: user.huntsLeft }
    : { k: 'day' };
};
