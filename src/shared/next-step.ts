// What the splash button opens for this player today (DAY-3.7): first sail, another hunt, or the day's result.
import type { UserState } from './api.ts';

export type NextStep =
  { k: 'sail' } | { k: 'again'; left: number } | { k: 'day' };

export const nextStep = (
  user: Pick<UserState, 'loggedIn' | 'huntsToday' | 'huntsLeft'>
): NextStep => {
  // Logged out, or nothing played yet: the plain invitation.
  if (!user.loggedIn || user.huntsToday === 0) return { k: 'sail' };
  return user.huntsLeft > 0
    ? { k: 'again', left: user.huntsLeft }
    : { k: 'day' };
};
