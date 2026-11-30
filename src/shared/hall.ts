// The Golden Map of the Day (COM-4.5): the Hall's top chart, crowned only once it has been proven.
import type { ChartPublic } from './api.ts';

export const GOLDEN_MIN_ATTEMPTS = 3;

/** The top chart if at least 3 sailors tried it and at least one found the chest, else null. */
export const goldenOf = (top: readonly ChartPublic[]): ChartPublic | null => {
  const c = top[0];
  return c !== undefined && c.attempts >= GOLDEN_MIN_ATTEMPTS && c.finds >= 1
    ? c
    : null;
};
