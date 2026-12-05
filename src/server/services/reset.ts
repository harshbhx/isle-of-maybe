// A moderator's "Reset my progress" on an island post (COM-1.7): clears only their own record for
// that post's day, so the loop can be played and recorded again on Reddit. Earnings stay, and the
// replay that follows earns nothing shared (COM-1.8).
import { K } from '../store/keys.ts';
import { TTL, type Kv } from '../store/kv.ts';
import { readChart } from './charts.ts';
import { deleteChart } from './reports.ts';

export type ResetResult =
  { k: 'reset'; day: string; chartDeleted: boolean } | { k: 'notIsland' };

export const resetMyDay = async (
  kv: Kv,
  userId: string,
  postId: string
): Promise<ResetResult> => {
  const day = await kv.get(K.postDay(postId));
  if (day === undefined || day === null || day === '')
    return { k: 'notIsland' };

  const udKey = K.userDay(userId, day);
  const ud = await kv.hGetAll(udKey);

  // An unfinished hunt goes with its key, so an old tab can't step, dig or end it afterwards.
  if (ud.open !== undefined && ud.open !== '') await kv.del(K.hunt(ud.open));

  // Their chart for the day, removed everywhere as "Delete my chart" does (COM-1.6).
  let chartDeleted = false;
  if (ud.chartId !== undefined && ud.chartId !== '') {
    const chart = await readChart(kv, ud.chartId);
    if (chart !== null && chart.authorId === userId && !chart.captain) {
      await deleteChart(kv, ud.chartId);
      chartDeleted = true;
    }
  }

  // "Already hunted" marks, only for this day's charts (or charts that no longer exist).
  const hunted = await kv.hGetAll(K.userHunted(userId));
  const drop: string[] = [];
  for (const chartId of Object.keys(hunted)) {
    const chart = await readChart(kv, chartId);
    if (chart === null || chart.day === day) drop.push(chartId);
  }
  if (drop.length > 0) await kv.hDel(K.userHunted(userId), drop);

  await kv.del(udKey, K.seen(userId, day));

  // From now on this day is a replay for them: the same reveals, nothing added for anyone else.
  await kv.set(K.userReplay(userId, day), '1');
  await kv.expire(K.userReplay(userId, day), TTL.replay);
  return { k: 'reset', day, chartDeleted };
};

/** Is this player's day a replay after a reset (COM-1.8)? Then hunts and burials add nothing shared. */
export const isReplay = async (
  kv: Kv,
  userId: string,
  day: string
): Promise<boolean> => (await kv.get(K.userReplay(userId, day))) === '1';
