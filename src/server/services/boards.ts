// Leaderboards and the Hall of Charts (COM-3, COM-4). Chart boards skip Old Captain and hidden
// charts and never carry chest positions: every chart goes out through toPublic.
import type {
  BoardKind,
  BoardResponse,
  BoardRow,
  HallDay,
  HallResponse,
} from '../../shared/api.ts';
import { LAUNCH_DAY, addDays, dayNumber } from '../../shared/day.ts';
import { K } from '../store/keys.ts';
import { TTL, zIncrTtl, type Kv } from '../store/kv.ts';
import type { Actor } from './actor.ts';
import { readChart, readStats, toPublic, type StoredChart } from './charts.ts';
import { islandOf, readDay } from './island.ts';
import { weekKey } from './weeks.ts';

export const BOARD_SIZE = 10;
export const TRUSTED_MIN_ATTEMPTS = 3;
export const CURSED_MIN_ATTEMPTS = 5;
export const HALL_DAYS = 14;
/** How far down a chart index we look when filtering. */
const SCAN = 200;

/** Cartographers idle this long leave the all-time board (COM-1.5). */
export const CARTOGRAPHER_IDLE_MS = 30 * 86_400_000;

/**
 * Count a find for a chart's author on the all-time Cartographers board (COM-3.1). The board is
 * one key that every find keeps alive, so it also keeps each author's last find beside it and drops
 * anyone whose last find is more than 30 days old (COM-1.5, PRIVACY.md).
 */
export const addCartographerFind = async (
  kv: Kv,
  authorId: string,
  nowMs: number
): Promise<void> => {
  const board = K.boardCartographers();
  const at = K.boardCartographersAt();
  // Members from before the last-find times existed start their 30 days now.
  if ((await kv.zCard(at)) === 0) {
    const old = await kv.zRange(board, 0, -1);
    if (old.length > 0)
      await kv.zAdd(
        at,
        ...old.map((m) => ({ member: m.member, score: nowMs }))
      );
  }
  await zIncrTtl(kv, board, authorId, 1, TTL.board);
  await kv.zAdd(at, { member: authorId, score: nowMs });
  await kv.expire(at, TTL.board);
  const idle = (
    await kv.zRange(at, 0, nowMs - CARTOGRAPHER_IDLE_MS, { by: 'score' })
  ).map((m) => m.member);
  if (idle.length > 0) {
    await kv.zRem(board, idle);
    await kv.zRem(at, idle);
  }
};

const nameOf = async (kv: Kv, userId: string): Promise<string> =>
  (await kv.hGet(K.user(userId), 'name')) ?? '';

const playerChart = (c: StoredChart | null): c is StoredChart =>
  c !== null && !c.captain && !c.hidden;

/** A gold or finds board stored as a zset of user ids. */
const userBoard = async (
  kv: Kv,
  kind: BoardKind,
  key: string,
  actor: Actor
): Promise<BoardResponse> => {
  const top = await kv.zRange(key, 0, BOARD_SIZE - 1, {
    by: 'rank',
    reverse: true,
  });
  const rows: BoardRow[] = [];
  for (const [i, m] of top.entries()) {
    rows.push({
      rank: i + 1,
      name: await nameOf(kv, m.member),
      value: m.score,
    });
  }
  let me: BoardRow | null = null;
  if (actor.loggedIn) {
    const score = await kv.zScore(key, actor.id);
    const asc = await kv.zRank(key, actor.id);
    if (score !== undefined && asc !== undefined) {
      const rank = (await kv.zCard(key)) - asc;
      me = { rank, name: await nameOf(kv, actor.id), value: score };
    }
  }
  return { kind, rows, me };
};

type Ranked = { authorId: string; row: BoardRow };

/** All ranked player charts for a day; cached for 30 s because every open of the board needs it. */
const rankedCharts = async (kv: Kv, day: string): Promise<Ranked[]> => {
  const cached = await kv.get(K.trustedCache(day));
  if (cached !== undefined) {
    const list: Ranked[] = JSON.parse(cached);
    return list;
  }
  const ids = await kv.zRange(K.chartsTrust(day), 0, SCAN - 1, {
    by: 'rank',
    reverse: true,
  });
  const list: Ranked[] = [];
  for (const m of ids) {
    const c = await readChart(kv, m.member);
    if (!playerChart(c)) continue;
    const s = await readStats(kv, c.id);
    if (s.attempts < TRUSTED_MIN_ATTEMPTS) continue;
    list.push({
      authorId: c.authorId,
      row: {
        rank: list.length + 1,
        name: c.authorName,
        value: Math.round((100 * s.finds) / s.attempts),
        chart: { id: c.id, attempts: s.attempts, finds: s.finds },
      },
    });
  }
  await kv.set(K.trustedCache(day), JSON.stringify(list));
  await kv.expire(K.trustedCache(day), TTL.trustedCache);
  return list;
};

/** Today's most trusted player charts with at least 3 attempts (COM-3.1, COM-3.3). */
const trustedBoard = async (
  kv: Kv,
  day: string,
  actor: Actor
): Promise<BoardResponse> => {
  const list = await rankedCharts(kv, day);
  const mine = actor.loggedIn
    ? list.find((r) => r.authorId === actor.id)
    : undefined;
  return {
    kind: 'trusted',
    rows: list.slice(0, BOARD_SIZE).map((r) => r.row),
    me: mine?.row ?? null,
  };
};

export const board = async (
  kv: Kv,
  kind: BoardKind,
  day: string,
  actor: Actor
): Promise<BoardResponse> => {
  switch (kind) {
    case 'trusted':
      return trustedBoard(kv, day, actor);
    case 'goldDay':
      return userBoard(kv, kind, K.boardGoldDay(day), actor);
    case 'goldWeek':
      return userBoard(kv, kind, K.boardGoldWeek(weekKey(day)), actor);
    case 'cartographers':
      return userBoard(kv, kind, K.boardCartographers(), actor);
  }
};

const hallDay = async (kv: Kv, day: string): Promise<HallDay | null> => {
  const rec = await readDay(kv, day);
  if (rec === null) return null;
  const top: StoredChart[] = [];
  for (const m of await kv.zRange(K.chartsTrust(day), 0, SCAN - 1, {
    by: 'rank',
    reverse: true,
  })) {
    const c = await readChart(kv, m.member);
    if (!playerChart(c) || (await readStats(kv, c.id)).attempts === 0) continue;
    top.push(c);
    if (top.length >= 3) break;
  }
  // A chart can't be golden and cursed at once (COM-4.4): the top 3 never compete for cursed.
  const topIds = new Set(top.map((c) => c.id));
  let cursed: StoredChart | null = null;
  let worst = Infinity;
  for (const m of await kv.zRange(K.chartsAttempts(day), 0, SCAN - 1, {
    by: 'rank',
    reverse: true,
  })) {
    if (m.score < CURSED_MIN_ATTEMPTS) break;
    const c = await readChart(kv, m.member);
    if (!playerChart(c) || topIds.has(c.id)) continue;
    const s = await readStats(kv, c.id);
    const rate = s.finds / Math.max(1, s.attempts);
    if (rate < worst) {
      worst = rate;
      cursed = c;
    }
  }
  return {
    day,
    dayNumber: dayNumber(day),
    island: rec.name !== '' ? rec.name : islandOf(rec).name,
    seed: rec.seed,
    modifier: rec.modifier,
    top: await Promise.all(top.map((c) => toPublic(kv, c))),
    cursed: cursed === null ? null : await toPublic(kv, cursed),
  };
};

/** Past days, newest first, up to 14, never before launch (COM-4). Cached for 10 minutes. */
export const hall = async (kv: Kv, today: string): Promise<HallResponse> => {
  const cached = await kv.get(K.hallCache(today));
  if (cached !== undefined) {
    const r: HallResponse = JSON.parse(cached);
    return r;
  }
  const days: HallDay[] = [];
  for (let i = 1; i <= HALL_DAYS; i++) {
    const day = addDays(today, -i);
    if (day < LAUNCH_DAY) break;
    const d = await hallDay(kv, day);
    if (d !== null) days.push(d);
  }
  await kv.set(K.hallCache(today), JSON.stringify({ days }));
  await kv.expire(K.hallCache(today), TTL.hallCache);
  return { days };
};
