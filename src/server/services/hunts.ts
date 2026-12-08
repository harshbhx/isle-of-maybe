// Server-authoritative hunts (HUNT-2 – HUNT-4). The client only proposes steps and digs; the
// server replays them with the shared rules, and the chest stays here until the hunt ends.
import type {
  DigResponse,
  EndReason,
  HuntStartResponse,
  OpenHunt,
  Reveal,
  StepsResponse,
} from '../../shared/api.ts';
import {
  PACE_SLACK_SECONDS,
  hazardsFor,
  stepSeconds,
} from '../../shared/hazards.ts';
import {
  HUNT_SECONDS,
  coastDistance,
  flooded,
  tideLevel,
} from '../../shared/tide.ts';
import { chartX } from '../../shared/chart.ts';
import { revealRadius, utcDay } from '../../shared/day.ts';
import {
  digFinds,
  leanTo,
  euclid,
  isAdjacent4,
  revealAround,
  shortestSteps,
  walkable,
} from '../../shared/path.ts';
import {
  finderGold,
  salvage,
  tierFor,
  trustScore,
} from '../../shared/scoring.ts';
import type { Island, Tile } from '../../shared/types.ts';
import { ApiError } from '../store/errors.ts';
import { K } from '../store/keys.ts';
import {
  TTL,
  hIncrTtl,
  hSetOnce,
  hSetTtl,
  zIncrTtl,
  type Kv,
} from '../store/kv.ts';
import { ownsHunt, type Actor } from './actor.ts';
import {
  MAX_HUNTS_PER_DAY,
  eligible,
  readChart,
  readStats,
  toPublic,
  usedCharts,
  usedField,
  type StoredChart,
} from './charts.ts';
import { requireDay } from './island.ts';
import { addSeen } from './seen.ts';
import { addCartographerFind } from './boards.ts';
import { queueFlair } from './flair.ts';
import { isReplay } from './reset.ts';
import { markStreak } from './streak.ts';
import { weekKey } from './weeks.ts';
import { recordTrail } from './wear.ts';
import { markSeen, seenFromHex, seenToHex } from '../../shared/seen.ts';
import { idx } from '../../shared/types.ts';

export const SHOVELS = 3;
export const MAX_STEPS_PER_CALL = 200;

type Hunt = {
  id: string;
  actorId: string;
  chartId: string;
  day: string;
  at: Tile;
  steps: number;
  shovels: number;
  index: number;
  done: boolean;
  /** Server ms when the hunt started; null for clockless hunts made by tests. */
  start: number | null;
  /** Summed minimum seconds of the accepted steps (ADV-2.3). */
  minT: number;
  /** Tiles this hunt stepped on, as a seen-style hex mask (ADV-6.4). */
  trail: string | undefined;
  /** Holes dug so far, oldest first (HUNT-2.4, HUNT-4.8). */
  holes: Tile[];
  /** The chart as it was at the start, for when it is removed mid-hunt (HUNT-4.9). */
  snap: string | undefined;
};

/**
 * The hunt's chart: the live one, or the snapshot taken at the start if it was deleted or removed
 * since (HUNT-4.9). `live` is false then, so nothing writes the removed chart's stats back.
 */
const huntChart = async (
  kv: Kv,
  hunt: Hunt
): Promise<{ chart: StoredChart; live: boolean }> => {
  const chart = await readChart(kv, hunt.chartId);
  if (chart !== null) return { chart, live: true };
  if (hunt.snap === undefined) throw new ApiError('not_found', 'chart expired');
  // Written by startHunt from a StoredChart, so it parses back to one.
  const snap: StoredChart = JSON.parse(hunt.snap);
  return { chart: snap, live: false };
};

/** Holes are stored as "x,y;x,y": a handful of tiles at most (3 shovels). */
const parseHoles = (raw: string | undefined): Tile[] =>
  (raw ?? '')
    .split(';')
    .filter((p) => p !== '')
    .map((p) => {
      const [x, y] = p.split(',');
      return { x: Number(x) || 0, y: Number(y) || 0 };
    });
const holesText = (holes: Tile[]): string =>
  holes.map((t) => `${t.x},${t.y}`).join(';');

const num = (v: string | undefined): number =>
  v === undefined ? 0 : Number(v) || 0;

const loadHunt = async (kv: Kv, actor: Actor, id: string): Promise<Hunt> => {
  const h = await kv.hGetAll(K.hunt(id));
  if (h.actorId === undefined) throw new ApiError('not_found', 'no such hunt');
  if (!ownsHunt(actor, h.actorId))
    throw new ApiError('forbidden', 'not your hunt');
  return {
    id,
    actorId: h.actorId,
    chartId: h.chartId ?? '',
    day: h.day ?? '',
    at: { x: num(h.x), y: num(h.y) },
    steps: num(h.steps),
    shovels: num(h.shovels),
    index: num(h.index),
    done: h.done === '1',
    start: h.start === undefined ? null : num(h.start),
    minT: num(h.minT),
    trail: h.trail,
    holes: parseHoles(h.holes),
    snap: h.snap,
  };
};

const reveal = async (
  kv: Kv,
  actor: Actor,
  day: string,
  island: Island,
  tiles: readonly Tile[]
): Promise<void> => {
  if (!actor.loggedIn) return; // Seen tiles only matter for burying, which needs an account.
  const r = revealRadius(island.modifier);
  const set = new Set<number>();
  for (const t of tiles) for (const i of revealAround(t, r)) set.add(i);
  await addSeen(kv, actor.id, day, set);
};

const elapsedS = (hunt: Hunt, nowMs: number): number =>
  hunt.start === null ? 0 : (nowMs - hunt.start) / 1000;

const expired = (hunt: Hunt, nowMs: number | undefined): boolean =>
  hunt.start !== null &&
  nowMs !== undefined &&
  elapsedS(hunt, nowMs) >= HUNT_SECONDS;

/**
 * Start a hunt at the dock with 3 shovels (HUNT-2.1 – HUNT-2.3). With `nowMs` the hunt runs on
 * the server's clock: tide, pace and time limit apply (ADV-1, ADV-2). Routes always pass it.
 */
export const startHunt = async (
  kv: Kv,
  actor: Actor,
  day: string,
  chartId: string,
  huntId: string,
  nowMs?: number
): Promise<HuntStartResponse> => {
  const { island } = await requireDay(kv, day);
  const chart = await readChart(kv, chartId);
  if (chart === null) throw new ApiError('not_found', 'no such chart');
  const used = await usedCharts(kv, actor, day);
  if (!eligible(chart, actor, day, used))
    throw new ApiError('forbidden', 'you cannot hunt this chart');
  const udKey = K.userDay(actor.id, day);
  if (num(await kv.hGet(udKey, 'hunts')) >= MAX_HUNTS_PER_DAY)
    throw new ApiError('conflict', 'no hunts left today');

  // Claim the chart and the hunt slot atomically: parallel starts must not slip past either.
  if (!(await hSetOnce(kv, udKey, usedField(chartId), '1', TTL.userDay))) {
    throw new ApiError('conflict', 'you already hunted this chart');
  }
  const n = await hIncrTtl(kv, udKey, 'hunts', 1, TTL.userDay);
  if (n > MAX_HUNTS_PER_DAY) {
    await kv.hIncrBy(udKey, 'hunts', -1);
    await kv.hDel(udKey, [usedField(chartId)]);
    throw new ApiError('conflict', 'no hunts left today');
  }
  await hSetTtl(
    kv,
    K.hunt(huntId),
    {
      actorId: actor.id,
      chartId,
      day,
      x: String(island.dock.x),
      y: String(island.dock.y),
      steps: '0',
      shovels: String(SHOVELS),
      index: '0',
      done: '0',
      minT: '0',
      // The chart as it is now: the hunt can still end if it is removed meanwhile (HUNT-4.9).
      snap: JSON.stringify(chart),
      ...(nowMs === undefined ? {} : { start: String(nowMs) }),
    },
    TTL.hunt
  );
  // Remember the open hunt, so closing the game doesn't lose it (HUNT-2.4).
  await hSetTtl(kv, udKey, { open: huntId }, TTL.userDay);
  await reveal(kv, actor, day, island, [island.dock]);
  return {
    huntId,
    at: island.dock,
    shovels: SHOVELS,
    clock:
      nowMs === undefined
        ? null
        : { startedAt: nowMs, endsAt: nowMs + HUNT_SECONDS * 1000, now: nowMs },
  };
};

/**
 * Apply a batch of steps. Idempotent by step index; all-or-nothing on bad steps (HUNT-3.1 – HUNT-3.3).
 * On the server clock, each step also has to be possible in time and above the tide (ADV-1.4, ADV-2.3).
 */
export const applySteps = async (
  kv: Kv,
  actor: Actor,
  huntId: string,
  from: number,
  steps: readonly Tile[],
  nowMs?: number
): Promise<StepsResponse> => {
  const hunt = await loadHunt(kv, actor, huntId);
  if (hunt.done) throw new ApiError('conflict', 'hunt is over');
  if (expired(hunt, nowMs) && nowMs !== undefined) {
    const r = await endHunt(
      kv,
      actor,
      hunt,
      false,
      hunt.shovels,
      nowMs,
      'tide'
    );
    return { at: hunt.at, index: hunt.index, reveal: r };
  }
  if (from > hunt.index)
    throw new ApiError('conflict', `expected steps from index ${hunt.index}`);
  const fresh = steps.slice(hunt.index - from);
  if (fresh.length === 0) return { at: hunt.at, index: hunt.index };

  const { island } = await requireDay(kv, hunt.day);
  const clocked = hunt.start !== null && nowMs !== undefined;
  const hz = clocked ? hazardsFor(island) : null;
  const coast = clocked ? coastDistance(island) : null;
  let prev = hunt.at;
  let minT = hunt.minT;
  for (const s of fresh) {
    if (!isAdjacent4(prev, s) || !walkable(island.terrain, s.x, s.y)) {
      throw new ApiError('bad_request', `illegal step to ${s.x},${s.y}`);
    }
    if (hz !== null && coast !== null) {
      minT += stepSeconds(hz, s);
      // The earliest this step can have happened; the tide was at least this high then (ADV-1.4).
      if (flooded(coast, s, tideLevel(minT)))
        throw new ApiError('bad_request', `the tide covers ${s.x},${s.y}`);
    }
    prev = s;
  }
  const trail = seenFromHex(hunt.trail);
  markSeen(trail, idx(hunt.at.x, hunt.at.y));
  for (const st of fresh) markSeen(trail, idx(st.x, st.y));
  if (
    clocked &&
    nowMs !== undefined &&
    minT > elapsedS(hunt, nowMs) + PACE_SLACK_SECONDS
  )
    throw new ApiError(
      'bad_request',
      'steps arrived faster than anyone can run'
    );
  await hSetTtl(
    kv,
    K.hunt(huntId),
    {
      x: String(prev.x),
      y: String(prev.y),
      steps: String(hunt.steps + fresh.length),
      index: String(hunt.index + fresh.length),
      minT: String(minT),
      trail: seenToHex(trail),
    },
    TTL.hunt
  );
  await reveal(kv, actor, hunt.day, island, fresh);
  return { at: prev, index: hunt.index + fresh.length };
};

const endHunt = async (
  kv: Kv,
  actor: Actor,
  hunt: Hunt,
  found: boolean,
  shovelsLeft: number,
  nowMs: number,
  reason: EndReason,
  /** Keep pointing at this hunt so the game can show its reveal later (HUNT-2.5). */
  keepOpen = false
): Promise<Reveal> => {
  // Exactly once, even if the client double-taps (no double pay).
  const first = (await kv.hSetNX(K.hunt(hunt.id), 'ended', '1')) === 1;
  if (!first) {
    const stored = await kv.hGet(K.hunt(hunt.id), 'reveal');
    if (stored !== undefined) return JSON.parse(stored);
    throw new ApiError('conflict', 'hunt is ending');
  }
  const { island } = await requireDay(kv, hunt.day);
  const { chart, live } = await huntChart(kv, hunt);
  const x = chartX(chart.pieces);
  const gold = found
    ? finderGold(
        chart.depth,
        shovelsLeft,
        hunt.steps,
        shortestSteps(island, chart.chest)
      )
    : 0;
  // A moderator replaying a reset day (COM-1.8) gets the same reveal and their own day record,
  // and nothing shared or lasting: no counts, boards, wallet, author reward or worn path.
  const shared = !(actor.loggedIn && (await isReplay(kv, actor.id, hunt.day)));

  // The crowd's paths (ADV-6.4): this hunt's tiles, counted once each.
  if (shared && hunt.trail !== undefined)
    await recordTrail(kv, hunt.day, seenFromHex(hunt.trail));

  // Chart stats and rankings (HUNT-4.4, HUNT-4.5). A removed chart stays removed (HUNT-4.9).
  if (shared && live) {
    await hIncrTtl(kv, K.chartStats(chart.id), 'attempts', 1, TTL.chart);
    if (found)
      await hIncrTtl(kv, K.chartStats(chart.id), 'finds', 1, TTL.chart);
  }
  if (shared && live && !chart.captain) {
    await kv.zAdd(K.chartsTrust(hunt.day), {
      member: chart.id,
      score: trustScore(await readStats(kv, chart.id)),
    });
    await kv.expire(K.chartsTrust(hunt.day), TTL.chart);
    await zIncrTtl(kv, K.chartsAttempts(hunt.day), chart.id, 1, TTL.chart);
  }
  if (shared) {
    await hIncrTtl(kv, K.dayCounts(hunt.day), 'hunts', 1, TTL.dayCounts);
    await kv.zAdd(K.dayPlayers(utcDay(nowMs)), {
      member: actor.id,
      score: nowMs,
    });
    await kv.expire(K.dayPlayers(utcDay(nowMs)), TTL.players);
    if (found)
      await hIncrTtl(kv, K.dayCounts(hunt.day), 'found', 1, TTL.dayCounts);
  }

  if (actor.loggedIn) {
    // Unlocks burying on this island (CHART-1.7).
    await hIncrTtl(
      kv,
      K.userDay(actor.id, hunt.day),
      'finished',
      1,
      TTL.userDay
    );
    // The day's tally for the shared chart's opening line (COM-2.9).
    if (found)
      await hIncrTtl(
        kv,
        K.userDay(actor.id, hunt.day),
        'found',
        1,
        TTL.userDay
      );
    await hSetTtl(
      kv,
      K.userHunted(actor.id),
      { [chart.id]: found ? 'found' : 'missed' },
      TTL.chart
    );
    // The day the hunt ended: a hunt the tide ended while the game was closed counts for that day,
    // not the day it is reopened (DAY-4.1).
    const endedMs =
      hunt.start === null
        ? nowMs
        : Math.min(nowMs, hunt.start + HUNT_SECONDS * 1000);
    await markStreak(kv, actor.id, endedMs);
    if (actor.name !== null)
      await hSetTtl(kv, K.user(actor.id), { name: actor.name }, TTL.user);
    if (shared && gold > 0) {
      await hIncrTtl(kv, K.user(actor.id), 'gold', gold, TTL.user);
      await zIncrTtl(kv, K.boardGoldDay(hunt.day), actor.id, gold, TTL.board);
      await zIncrTtl(
        kv,
        K.boardGoldWeek(weekKey(hunt.day)),
        actor.id,
        gold,
        TTL.board
      );
    }
  }
  if (shared && live && found && !chart.captain) {
    const pay = salvage(chart.depth);
    const finds = await hIncrTtl(
      kv,
      K.user(chart.authorId),
      'finds',
      1,
      TTL.user
    );
    if (tierFor(finds) !== tierFor(finds - 1))
      await queueFlair(kv, chart.authorId, nowMs);
    await hIncrTtl(kv, K.user(chart.authorId), 'gold', pay, TTL.user);
    await addCartographerFind(kv, chart.authorId, nowMs);
  }

  const result: Reveal = {
    found,
    reason,
    chest: chart.chest,
    chartX: x,
    distance: x === null ? null : Math.round(euclid(x, chart.chest)),
    gold,
    steps: hunt.steps,
    shovelsLeft,
  };
  await hSetTtl(
    kv,
    K.hunt(hunt.id),
    { done: '1', reveal: JSON.stringify(result) },
    TTL.hunt
  );
  if (!keepOpen) await closeOpen(kv, actor, hunt);
  return result;
};

/** Forget the player's open hunt, if it is this one (a newer hunt may have replaced it). */
const closeOpen = async (kv: Kv, actor: Actor, hunt: Hunt): Promise<void> => {
  const key = K.userDay(actor.id, hunt.day);
  if ((await kv.hGet(key, 'open')) === hunt.id) await kv.hDel(key, ['open']);
};

/** Dig where you stand (HUNT-4.1, HUNT-4.2). */
export const dig = async (
  kv: Kv,
  actor: Actor,
  huntId: string,
  at: Tile,
  nowMs: number
): Promise<DigResponse> => {
  const hunt = await loadHunt(kv, actor, huntId);
  if (hunt.done) throw new ApiError('conflict', 'hunt is over');
  if (expired(hunt, nowMs))
    return {
      found: false,
      shovelsLeft: hunt.shovels,
      done: true,
      reveal: await endHunt(
        kv,
        actor,
        hunt,
        false,
        hunt.shovels,
        nowMs,
        'tide'
      ),
    };
  if (at.x !== hunt.at.x || at.y !== hunt.at.y)
    throw new ApiError('bad_request', 'you can only dig where you stand');
  if (hunt.shovels <= 0) throw new ApiError('conflict', 'no shovels left');
  // Digging the same hole twice can't change the answer: keep the shovel (HUNT-4.8).
  if (hunt.holes.some((h) => h.x === at.x && h.y === at.y))
    throw new ApiError('conflict', 'you already dug here');
  const { chart } = await huntChart(kv, hunt);
  if (hunt.start !== null) {
    const { island } = await requireDay(kv, hunt.day);
    // Keep the shovel: the player can step back up the beach and dig again (ADV-1.5).
    if (flooded(coastDistance(island), at, tideLevel(elapsedS(hunt, nowMs))))
      throw new ApiError('conflict', 'the tide has covered this spot');
  }

  const shovelsLeft = hunt.shovels - 1;
  await hSetTtl(
    kv,
    K.hunt(huntId),
    { shovels: String(shovelsLeft), holes: holesText([...hunt.holes, at]) },
    TTL.hunt
  );
  const found = digFinds(at, chart.chest);
  if (!found && shovelsLeft > 0)
    return {
      found: false,
      shovelsLeft,
      done: false,
      // The last shovel gets a direction, never a distance or a position (HUNT-4.10, HUNT-4.3).
      ...(shovelsLeft === 1 ? { lean: leanTo(at, chart.chest) } : {}),
    };
  return {
    found,
    shovelsLeft,
    done: true,
    reveal: await endHunt(
      kv,
      actor,
      hunt,
      found,
      shovelsLeft,
      nowMs,
      found ? 'found' : 'shovels'
    ),
  };
};

export const giveUp = async (
  kv: Kv,
  actor: Actor,
  huntId: string,
  nowMs: number
): Promise<Reveal> => {
  const hunt = await loadHunt(kv, actor, huntId);
  if (hunt.done) {
    const stored = await kv.hGet(K.hunt(huntId), 'reveal');
    // Asking again for an ended hunt is how the game says it showed the reveal (HUNT-2.5).
    await closeOpen(kv, actor, hunt);
    if (stored !== undefined) return JSON.parse(stored);
  }
  return endHunt(
    kv,
    actor,
    hunt,
    false,
    hunt.shovels,
    nowMs,
    expired(hunt, nowMs) ? 'tide' : 'gaveUp'
  );
};

/**
 * The player's open hunt on this island (HUNT-2.4, HUNT-2.5): still running, to reopen where it
 * was, or ended by the tide while the game was closed, to show its reveal once. Ending it here
 * counts the attempt and the streak even if the player never comes back to the game screen.
 * The chest only appears in an ended hunt's reveal (HUNT-4.3).
 */
export const openHuntFor = async (
  kv: Kv,
  actor: Actor,
  day: string,
  nowMs: number
): Promise<OpenHunt | null> => {
  const id = await kv.hGet(K.userDay(actor.id, day), 'open');
  if (id === undefined) return null;
  const h = await kv.hGetAll(K.hunt(id));
  if (h.actorId === undefined || !ownsHunt(actor, h.actorId)) return null;
  const hunt = await loadHunt(kv, actor, id);
  if (hunt.start === null) return null;
  const { chart } = await huntChart(kv, hunt).catch(() => ({ chart: null }));
  if (chart === null) return null;
  if (hunt.done || expired(hunt, nowMs)) {
    const stored = hunt.done ? await kv.hGet(K.hunt(id), 'reveal') : undefined;
    // Stored reveals are written by endHunt alone, so they parse back to a Reveal.
    const reveal: Reveal =
      stored !== undefined
        ? JSON.parse(stored)
        : await endHunt(
            kv,
            actor,
            hunt,
            false,
            hunt.shovels,
            nowMs,
            'tide',
            true
          );
    return {
      k: 'ended',
      huntId: id,
      reveal,
      holes: hunt.holes,
      chart: await toPublic(kv, chart),
    };
  }
  return {
    k: 'live',
    start: {
      huntId: id,
      at: hunt.at,
      shovels: hunt.shovels,
      clock: {
        startedAt: hunt.start,
        endsAt: hunt.start + HUNT_SECONDS * 1000,
        now: nowMs,
      },
      resume: { index: hunt.index, steps: hunt.steps, holes: hunt.holes },
    },
    chart: await toPublic(kv, chart),
  };
};
