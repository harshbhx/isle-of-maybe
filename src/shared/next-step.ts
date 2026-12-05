// What the splash button opens for this player today (DAY-3.7): first sail, an unfinished hunt,
// another hunt, or the day's result. It names the screen the game will actually open on.
import type { UserState } from './api.ts';

export type NextStep =
  | { k: 'sail' }
  | { k: 'resume' }
  | { k: 'ended' }
  | { k: 'again'; left: number }
  | { k: 'day' };

export const nextStep = (
  user: Pick<UserState, 'loggedIn' | 'huntsToday' | 'huntsLeft'> & {
    /** Only the kind matters here: UserState.openHunt fits as it is. */
    openHunt?: { k: 'live' | 'ended' } | null;
  }
): NextStep => {
  // Logged out, or nothing played yet: the plain invitation.
  if (!user.loggedIn || user.huntsToday === 0) return { k: 'sail' };
  // A hunt left mid-way opens first (HUNT-2.4, HUNT-2.5), so the button says so.
  if (user.openHunt?.k === 'live') return { k: 'resume' };
  if (user.openHunt?.k === 'ended') return { k: 'ended' };
  return user.huntsLeft > 0
    ? { k: 'again', left: user.huntsLeft }
    : { k: 'day' };
};
