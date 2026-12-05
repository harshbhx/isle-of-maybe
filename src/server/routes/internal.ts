// /internal routes: the daily scheduler task, the install trigger and moderator menu items (DAY-1).
import { Hono } from 'hono';
import { context, redis, type TaskResponse } from '@devvit/web/server';
import type { TriggerResponse, UiResponse } from '@devvit/web/shared';
import { serverCopy } from '../copy.ts';
import { redditPort } from '../jobs/reddit-port.ts';
import { dailySummary, runDaily, runScheduled } from '../services/daily.ts';
import { LAUNCH_DAY, utcDay } from '../../shared/day.ts';
import { onCommentDeleted, onPostDeleted } from '../services/cleanup.ts';
import { applyReview, reviewQueue } from '../services/reports.ts';
import { isRecord } from '../store/guards.ts';
import { parseReview, reviewFormFor, statsFormFor } from './review-form.ts';
import { recentStats, statsLines } from '../services/stats.ts';
import { resetMyDay } from '../services/reset.ts';

export const internal = new Hono();

const postUrl = (postId: string): string =>
  `https://reddit.com/r/${context.subredditName}/comments/${postId.replace(/^t3_/, '')}`;

internal.post('/jobs/daily', async (c) => {
  try {
    const r = await runScheduled(redis, redditPort, Date.now());
    if (r === null) {
      console.log(`daily: before launch, Day 1 posts on ${LAUNCH_DAY}`);
      return c.json<TaskResponse>({}, 200);
    }
    console.log(`daily: ${dailySummary(r)}`);
    return c.json<TaskResponse>({}, 200);
  } catch (e) {
    console.error(`daily job failed: ${String(e)}`);
    return c.json<TaskResponse>({}, 500);
  }
});

internal.post('/triggers/install', async (c) => {
  try {
    const r = await runScheduled(redis, redditPort, Date.now());
    const message =
      r === null
        ? `before launch: Day 1 posts at 00:00 UTC on ${LAUNCH_DAY}`
        : r.skipped === null
          ? `day ${r.dayNumber}: ${r.postId}`
          : dailySummary(r);
    return c.json<TriggerResponse>({ status: 'success', message }, 200);
  } catch (e) {
    console.error(`install: daily job failed: ${String(e)}`);
    return c.json<TriggerResponse>(
      { status: 'error', message: 'daily job failed' },
      400
    );
  }
});

const menuRun = async (): Promise<UiResponse> => {
  try {
    // The menu posts a deleted day again (DAY-1.10), so only a busy day is skipped here.
    const r = await runDaily(redis, redditPort, Date.now(), {
      repostDeleted: true,
    });
    if (r.skipped !== null) {
      console.log(`menu: ${dailySummary(r)}`);
      return { showToast: serverCopy.toastBusy(r.dayNumber) };
    }
    return {
      showToast: r.created
        ? serverCopy.toastPosted(r.dayNumber)
        : serverCopy.toastAlready(r.dayNumber),
      navigateTo: postUrl(r.postId),
    };
  } catch (e) {
    console.error(`menu: daily job failed: ${String(e)}`);
    return { showToast: serverCopy.toastFailed };
  }
};

internal.post('/menu/post-today', async (c) =>
  c.json<UiResponse>(await menuRun(), 200)
);
internal.post('/menu/rerun', async (c) =>
  c.json<UiResponse>(await menuRun(), 200)
);

/** Moderator menu: list hidden charts for review (COM-1.3). */
internal.post('/menu/review', async (c) => {
  try {
    return c.json<UiResponse>(reviewFormFor(await reviewQueue(redis)), 200);
  } catch (e) {
    console.error(`review menu failed: ${String(e)}`);
    return c.json<UiResponse>({ showToast: serverCopy.toastFailed }, 200);
  }
});

/** COM-1.7: a moderator clears their own progress on this island post, to test or record again. */
internal.post('/menu/reset', async (c) => {
  const b: unknown = await c.req.json().catch(() => null);
  const postId =
    isRecord(b) && typeof b.targetId === 'string' ? b.targetId : '';
  const userId = context.userId;
  if (userId === undefined || !postId.startsWith('t3_'))
    return c.json<UiResponse>({ showToast: serverCopy.resetNotIsland }, 200);
  try {
    const r = await resetMyDay(redis, userId, postId);
    return c.json<UiResponse>(
      {
        showToast:
          r.k === 'reset'
            ? serverCopy.resetDone(r.chartDeleted)
            : serverCopy.resetNotIsland,
      },
      200
    );
  } catch (e) {
    console.error(`reset menu failed: ${String(e)}`);
    return c.json<UiResponse>({ showToast: serverCopy.resetFailed }, 200);
  }
});

internal.post('/forms/review', async (c) => {
  const picked = parseReview(await c.req.json().catch(() => null));
  if (picked === null)
    return c.json<UiResponse>({ showToast: serverCopy.reviewNone }, 200);
  try {
    const n = await applyReview(redis, picked.chartIds, picked.action);
    return c.json<UiResponse>(
      {
        showToast:
          picked.action === 'restore'
            ? serverCopy.reviewRestored(n)
            : serverCopy.reviewDeleted(n),
      },
      200
    );
  } catch (e) {
    console.error(`review form failed: ${String(e)}`);
    return c.json<UiResponse>({ showToast: serverCopy.toastFailed }, 200);
  }
});

const idField = async (
  body: Promise<unknown>,
  field: 'postId' | 'commentId'
): Promise<string | null> => {
  const b = await body.catch(() => null);
  const v = isRecord(b) ? b[field] : undefined;
  return typeof v === 'string' && v !== '' ? v : null;
};

/**
 * COM-1.4: a deleted island post removes that day's charts, stats and indexes.
 * DAY-1.10: the day record stays as a tombstone, so the scheduler doesn't post it again.
 */
internal.post('/triggers/post-delete', async (c) => {
  const postId = await idField(c.req.json(), 'postId');
  try {
    const n = postId === null ? 0 : await onPostDeleted(redis, postId);
    return c.json<TriggerResponse>(
      { status: 'success', message: `removed ${n}` },
      200
    );
  } catch (e) {
    console.error(`post-delete: ${String(e)}`);
    return c.json<TriggerResponse>(
      { status: 'error', message: 'cleanup failed' },
      400
    );
  }
});

/**
 * COM-2.5: a deleted share comment clears the chart's link to it.
 * COM-1.9: a deleted naming reply clears the island's "named by" credit.
 */
internal.post('/triggers/comment-delete', async (c) => {
  const commentId = await idField(c.req.json(), 'commentId');
  try {
    if (commentId !== null) await onCommentDeleted(redis, commentId);
    return c.json<TriggerResponse>({ status: 'success' }, 200);
  } catch (e) {
    console.error(`comment-delete: ${String(e)}`);
    return c.json<TriggerResponse>(
      { status: 'error', message: 'cleanup failed' },
      400
    );
  }
});

/** Moderator menu: daily players, charts, hunts, find rate and return rates (SHIP-3.1). */
internal.post('/menu/stats', async (c) => {
  try {
    const lines = statsLines(await recentStats(redis, utcDay(Date.now())));
    return c.json<UiResponse>(statsFormFor(lines), 200);
  } catch (e) {
    console.error(`stats menu failed: ${String(e)}`);
    return c.json<UiResponse>({ showToast: serverCopy.toastFailed }, 200);
  }
});

internal.post('/forms/stats', (c) => c.json<UiResponse>({}, 200));
