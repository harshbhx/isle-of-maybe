// Honouring deletions (COM-1.4, COM-2.5, COM-1.9): a deleted island post takes its day's charts,
// stats and indexes with it; a deleted share comment clears the chart's link so it can be shared
// again; a deleted naming reply clears the island's "named by" credit.
import { K } from '../store/keys.ts';
import { TTL, hSetTtl, type Kv } from '../store/kv.ts';
import { POST_DELETED } from './island.ts';
import { deleteChart } from './reports.ts';

/** Returns how many charts were removed; 0 when the post wasn't an island. */
export const onPostDeleted = async (
  kv: Kv,
  postId: string
): Promise<number> => {
  const day = await kv.get(K.postDay(postId));
  if (day === undefined) return 0;
  if ((await kv.hGet(K.day(day), 'postId')) !== postId) {
    await kv.del(K.postDay(postId));
    return 0;
  }
  const ids = new Set<string>();
  for (const key of [
    K.chartsTrust(day),
    K.chartsAttempts(day),
    K.chartsCaptain(day),
  ]) {
    for (const m of await kv.zRange(key, 0, -1)) ids.add(m.member);
  }
  for (const id of ids) await deleteChart(kv, id);
  await kv.del(
    K.chartsTrust(day),
    K.chartsAttempts(day),
    K.chartsCaptain(day),
    K.dayCounts(day),
    K.trustedCache(day),
    K.postDay(postId)
  );
  // Keep the frozen day as a tombstone (rule 9), so the hourly job doesn't post it again and the
  // moderator menu can repost the same island (DAY-1.10). Its sticky went with the post.
  await hSetTtl(kv, K.day(day), { postId: POST_DELETED }, TTL.day);
  await kv.hDel(K.day(day), ['shareCommentId']);
  return ids.size;
};

/**
 * A deleted reply that named an island takes its name and its "named by" credit with it (COM-1.9);
 * the game then shows the generated name. A post title already made from it can't be edited.
 */
const forgetNamer = async (kv: Kv, commentId: string): Promise<boolean> => {
  const day = await kv.get(K.nameComment(commentId));
  if (day === undefined) return false;
  if ((await kv.hGet(K.day(day), 'nameCommentId')) === commentId) {
    await kv.hDel(K.day(day), ['name', 'namedBy', 'nameCommentId']);
  }
  await kv.del(K.nameComment(commentId));
  return true;
};

/** Returns true when the comment was a chart share or a naming reply. */
export const onCommentDeleted = async (
  kv: Kv,
  commentId: string
): Promise<boolean> => {
  const named = await forgetNamer(kv, commentId);
  const chartId = await kv.get(K.shareComment(commentId));
  if (chartId === undefined) return named;
  if ((await kv.hGet(K.chart(chartId), 'shareCommentId')) === commentId) {
    await kv.hDel(K.chart(chartId), ['shareCommentId']);
  }
  await kv.del(K.shareComment(commentId));
  return true;
};
