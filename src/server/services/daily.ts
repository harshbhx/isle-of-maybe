// The daily job: post today's island once, sticky the share thread, bury the Old Captain's
// chests (DAY-1). Idempotent: running it again only fills in whatever is missing.
import { captainChart, captainChests } from '../../shared/captain.ts';
import {
  addDays,
  clampGoal,
  CREW_GOAL_DEFAULT,
  dayNumber,
  modifierFor,
  nextModifier,
  utcDay,
  type Modifier,
} from '../../shared/day.ts';
import { generateIsland, seedFor } from '../../shared/island.ts';
import { rngFor } from '../../shared/rng.ts';
import { serverCopy } from '../copy.ts';
import { K } from '../store/keys.ts';
import { TTL, hSetOnce, hSetTtl, type Kv } from '../store/kv.ts';
import {
  pickName,
  type NameReply,
  type PickedName,
} from '../../shared/naming.ts';
import { applyFlairs, type SetFlairs } from './flair.ts';
import {
  POST_CLAIM,
  POST_DELETED,
  asModifier,
  islandOf,
  readDay,
} from './island.ts';

/** The Reddit calls and settings the job needs, so tests can fake them. */
export type DailyPort = {
  createPost: (
    title: string,
    postData: { day: string; seed: string; modifier: string }
  ) => Promise<string>;
  /**
   * Posts an app comment and hands back its id with `pin`, which distinguishes and stickies it.
   * Two steps so the id is stored before the sticky call can fail (DAY-1.2, DAY-1.11).
   */
  postComment: (
    postId: string,
    text: string
  ) => Promise<{ id: string; pin: () => Promise<void> }>;
  setFlairs: SetFlairs;
  /** The subreddit's crew goal setting (DAY-8.1). */
  crewGoal: () => Promise<number>;
  /** Direct replies to a comment (DAY-6.2). */
  replies: (commentId: string) => Promise<NameReply[]>;
  /** A fresh random secret, made on the server (DAY-1.12). */
  newSecret: () => string;
};

export type DailyResult = {
  day: string;
  dayNumber: number;
  /** '' when the run was skipped. */
  postId: string;
  created: boolean;
  /**
   * Why nothing was posted: 'busy' when another run holds a fresh claim (DAY-1.9), 'deleted'
   * when the day's post was deleted and only the moderator menu posts it again (DAY-1.10).
   */
  skipped: 'busy' | 'deleted' | null;
};

export type DailyOptions = {
  /** Post a day whose post was deleted again (DAY-1.10). Only the moderator menu sets it. */
  repostDeleted?: boolean;
};

/** A claim younger than this belongs to a run that is still posting (DAY-1.9). */
export const CLAIM_LEASE_MS = 10 * 60_000;

export const captainChartId = (day: string, i: number): string =>
  `cap-${day}-${i}`;

/** captainChests buries one chest per depth class (ENG-6.2). */
const CAPTAIN_CHARTS = 3;

/**
 * The day's secret for the captain's randomness: the seed is public and so is the code, so
 * without it anyone could work out every captain chest (DAY-1.12). Made once, kept in day:{d}
 * (never in DayRecord), so reruns bury the same chests.
 */
const captainSalt = async (
  kv: Kv,
  day: string,
  newSecret: () => string
): Promise<string> => {
  const fresh = newSecret();
  await hSetOnce(kv, K.day(day), 'captainSalt', fresh, TTL.day);
  return (await kv.hGet(K.day(day), 'captainSalt')) ?? fresh;
};

/** Store today's three Old Captain chests and charts (ENG-6, DAY-1.3). Skips any that exist. */
export const storeCaptainCharts = async (
  kv: Kv,
  day: string,
  seed: string,
  modifier: Modifier,
  newSecret: () => string
): Promise<void> => {
  const missing: number[] = [];
  for (let i = 0; i < CAPTAIN_CHARTS; i++) {
    if ((await kv.hGet(K.chart(captainChartId(day, i)), 'day')) === undefined)
      missing.push(i);
  }
  // Days whose charts all exist (the hourly reruns, days before DAY-1.12) are left alone.
  if (missing.length === 0) return;
  const salt = await captainSalt(kv, day, newSecret);
  const island = islandOf({ seed, modifier });
  const chests = captainChests(island, rngFor(`${seed}|captain|${salt}`));
  for (const [i, chest] of chests.entries()) {
    if (!missing.includes(i)) continue;
    const id = captainChartId(day, i);
    const pieces = captainChart(
      island,
      chest.at,
      rngFor(`${seed}|captain|${salt}|${i}`)
    );
    await hSetTtl(
      kv,
      K.chart(id),
      {
        day,
        authorId: 'captain',
        authorName: serverCopy.captainName,
        pieces: JSON.stringify(pieces),
        chestX: String(chest.at.x),
        chestY: String(chest.at.y),
        depth: chest.depth,
        createdAt: day,
        hidden: '0',
        captain: '1',
      },
      TTL.chart
    );
    await hSetTtl(
      kv,
      K.chartStats(id),
      {
        attempts: '0',
        finds: '0',
        trueVotes: '0',
        cursedVotes: '0',
        reports: '0',
      },
      TTL.chart
    );
    await kv.zAdd(K.chartsCaptain(day), { member: id, score: i });
    await kv.expire(K.chartsCaptain(day), TTL.chart);
  }
};

/**
 * The daily job: post today's island, then catch up on tier flair (COM-6.1). A run that finds
 * another run posting leaves the flair to that run too.
 */
/** Days 30 to 33 back: a few spare days in case the scheduler missed a run (COM-1.10). */
const NAMER_KEEP_DAYS = [30, 31, 32, 33];

/**
 * Who named an island is kept 30 days, not the day record's 400 (COM-1.5, COM-1.10). The name stays
 * with the day so old posts still open.
 */
export const forgetOldNamers = async (kv: Kv, nowMs: number): Promise<void> => {
  for (const back of NAMER_KEEP_DAYS) {
    const day = addDays(utcDay(nowMs), -back);
    const commentId = await kv.hGet(K.day(day), 'nameCommentId');
    if (commentId !== undefined && commentId !== '')
      await kv.del(K.nameComment(commentId));
    await kv.hDel(K.day(day), ['namedBy', 'nameCommentId']);
  }
};

export const runDaily = async (
  kv: Kv,
  port: DailyPort,
  nowMs: number,
  opts: DailyOptions = {}
): Promise<DailyResult> => {
  const r = await postIsland(kv, port, nowMs, opts.repostDeleted === true);
  if (r.skipped !== 'busy') {
    await applyFlairs(kv, port.setFlairs);
    await forgetOldNamers(kv, nowMs);
  }
  return r;
};

/**
 * The scheduler and the install trigger (DAY-1.7). Before LAUNCH_DAY they post nothing and
 * return null, so installing early in the public sub never shows a "Day -1"; Day 1 posts on
 * its own. The moderator menu calls runDaily directly and still posts, for the test subs.
 * They never post a deleted day again (DAY-1.10).
 */
export const runScheduled = async (
  kv: Kv,
  port: DailyPort,
  nowMs: number
): Promise<DailyResult | null> =>
  dayNumber(utcDay(nowMs)) < 1 ? null : runDaily(kv, port, nowMs);

/** The short log line for a run (DAY-1.9, DAY-1.10). */
export const dailySummary = (r: DailyResult): string => {
  if (r.skipped === 'busy')
    return `day ${r.dayNumber} is being posted by another run`;
  if (r.skipped === 'deleted')
    return `day ${r.dayNumber} was deleted; post it again from the menu`;
  return `day ${r.dayNumber} ${r.created ? 'posted' : 'already posted'} ${r.postId}`;
};

/** True for a `pending:{ms}` claim younger than the lease (DAY-1.9). */
const freshClaim = (postId: string, nowMs: number): boolean => {
  if (!postId.startsWith(`${POST_CLAIM}:`)) return false;
  const at = Number(postId.slice(POST_CLAIM.length + 1));
  // Either way round, so a little clock skew between instances still counts as fresh.
  return Number.isFinite(at) && Math.abs(nowMs - at) < CLAIM_LEASE_MS;
};

const todaysModifier = async (kv: Kv, day: string): Promise<Modifier> => {
  const yesterday = addDays(day, -1);
  const prev = await readDay(kv, yesterday);
  if (prev === null) return modifierFor(day);
  const found =
    Number((await kv.hGet(K.dayCounts(yesterday), 'found')) ?? 0) || 0;
  return nextModifier(day, found, prev.goal);
};

/** Yesterday's top usable reply under the sticky names today's island (DAY-6.2). Best effort. */
const communityName = async (
  kv: Kv,
  port: DailyPort,
  yesterday: string
): Promise<PickedName | null> => {
  const prev = await readDay(kv, yesterday);
  if (prev === null || prev.shareCommentId === '') return null;
  try {
    return pickName(await port.replies(prev.shareCommentId));
  } catch (e) {
    console.error(`naming replies: ${String(e)}`);
    return null;
  }
};

/**
 * Name today's island once: yesterday's top reply, else the generated name (DAY-6.2). The naming
 * reply's id is kept with an index back to the day, so deleting it clears the credit (COM-1.9).
 */
const nameIsland = async (
  kv: Kv,
  port: DailyPort,
  day: string,
  generated: string
): Promise<string> => {
  const named = await communityName(kv, port, addDays(day, -1));
  if (named === null) {
    await hSetTtl(kv, K.day(day), { name: generated, namedBy: '' }, TTL.day);
    return generated;
  }
  await hSetTtl(
    kv,
    K.day(day),
    { name: named.name, namedBy: named.by, nameCommentId: named.commentId },
    TTL.day
  );
  await kv.set(K.nameComment(named.commentId), day);
  await kv.expire(K.nameComment(named.commentId), TTL.day);
  return named.name;
};

/**
 * Post the day's share thread and store its id at once, then sticky it. A failed sticky only
 * logs: the id is kept, so no later run posts a second share comment (DAY-1.2, DAY-1.11).
 */
const postShareSticky = async (
  kv: Kv,
  port: DailyPort,
  day: string,
  postId: string
): Promise<void> => {
  const n = dayNumber(day);
  const comment = await port.postComment(postId, serverCopy.shareSticky(n));
  await hSetTtl(kv, K.day(day), { shareCommentId: comment.id }, TTL.day);
  try {
    await comment.pin();
  } catch (e) {
    console.error(`daily: sticky failed for day ${n}: ${String(e)}`);
  }
};

const filled = (v: string | null | undefined): v is string =>
  v !== null && v !== undefined && v !== '';

const postIsland = async (
  kv: Kv,
  port: DailyPort,
  nowMs: number,
  repostDeleted: boolean
): Promise<DailyResult> => {
  const day = utcDay(nowMs);
  const n = dayNumber(day);
  const skip = (skipped: 'busy' | 'deleted'): DailyResult => ({
    day,
    dayNumber: n,
    postId: '',
    created: false,
    skipped,
  });

  // Claim the day with the claim time. Only the claimant creates a post (DAY-1.1, DAY-1.5).
  const claim = `${POST_CLAIM}:${nowMs}`;
  if (!(await hSetOnce(kv, K.day(day), 'postId', claim, TTL.day))) {
    const held = (await kv.hGet(K.day(day), 'postId')) ?? '';
    if (held === POST_DELETED) {
      if (!repostDeleted) return skip('deleted');
    } else if (freshClaim(held, nowMs)) {
      return skip('busy');
    } else if (!held.startsWith(POST_CLAIM)) {
      const rec = await readDay(kv, day);
      if (rec !== null) {
        if (rec.shareCommentId === '')
          await postShareSticky(kv, port, day, rec.postId);
        await storeCaptainCharts(
          kv,
          day,
          rec.seed,
          rec.modifier,
          port.newSecret
        );
        return {
          day,
          dayNumber: n,
          postId: rec.postId,
          created: false,
          skipped: null,
        };
      }
    }
    // The menu posting a deleted day again, or a stale claim whose run died: take over, and
    // claim it first so a run starting now sees a fresh claim (DAY-1.9, DAY-1.10).
    await hSetTtl(kv, K.day(day), { postId: claim }, TTL.day);
  }

  // Freeze seed, modifier, name and goal the first time a day is generated (DAY-1.6), so a
  // takeover or a repost after a deletion makes the same island. Yesterday's crew goal decides
  // whether today is Lantern night (DAY-8.2).
  const [frozenSeed, frozenModifier, frozenName, frozenGoal] = await kv.hMGet(
    K.day(day),
    ['seed', 'modifier', 'name', 'goal']
  );
  const modifier = filled(frozenModifier)
    ? asModifier(frozenModifier)
    : await todaysModifier(kv, day);
  const goal = filled(frozenGoal)
    ? clampGoal(Number(frozenGoal))
    : clampGoal(await port.crewGoal().catch(() => CREW_GOAL_DEFAULT));
  const island = generateIsland(
    filled(frozenSeed) ? frozenSeed : seedFor(day),
    modifier
  );
  const name = filled(frozenName)
    ? frozenName
    : await nameIsland(kv, port, day, island.name);
  await hSetTtl(
    kv,
    K.day(day),
    { seed: island.seed, modifier, goal: String(goal) },
    TTL.day
  );

  const postId = await port.createPost(serverCopy.postTitle(n, name), {
    day,
    seed: island.seed,
    modifier,
  });
  await hSetTtl(kv, K.day(day), { postId }, TTL.day);
  await kv.set(K.postDay(postId), day);
  await kv.expire(K.postDay(postId), TTL.dayCounts);

  await postShareSticky(kv, port, day, postId);
  await storeCaptainCharts(kv, day, island.seed, modifier, port.newSecret);
  return { day, dayNumber: n, postId, created: true, skipped: null };
};
