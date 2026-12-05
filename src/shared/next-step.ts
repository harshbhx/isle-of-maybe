// What the splash button opens for this player today (DAY-3.7): first sail, an unfinished hunt, an
// unfinished chart, another hunt, or the day's result. It names the screen the game will actually open on.
import type { MyChestState, UserState } from './api.ts';

export type NextStep =
  | { k: 'sail' }
  | { k: 'resume' }
  | { k: 'ended' }
  | { k: 'chart' }
  | { k: 'again'; left: number }
  | { k: 'day' };

/**
 * The chest you buried today but never charted (CHART-3.5): the game reopens its editor, or nobody could
 * ever hunt it. Only today's post takes a chart, and an old post's day record lasts 30 days, so an old
 * post never asks.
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
