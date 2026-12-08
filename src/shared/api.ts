// Request and response types shared by the client and the /api routes (docs/05-ARCHITECTURE.md §4).
import type { Modifier } from './day.ts';
import type { Grade, InkCheck } from './chart.ts';
import type { NoteId } from './notes.ts';
import type { Tier, TierProgress } from './scoring.ts';
import type { Lean } from './path.ts';
import type { ChartPiece, Depth, Tile } from './types.ts';

export type ApiErrorBody = { error: string; message: string };

/** A chart as any player may see it. Never carries the chest position (HUNT-1.5). */
export type ChartPublic = {
  id: string;
  day: string;
  author: string;
  captain: boolean;
  pieces: ChartPiece[];
  depth: Depth;
  attempts: number;
  finds: number;
  trueVotes: number;
  cursedVotes: number;
  /** One phrase from the fixed list, or none (CHART-2.7). */
  note: NoteId | null;
};

export type PickSlot = 'challenge' | 'trusted' | 'fresh' | 'captain';

export type PickResponse = { charts: { slot: PickSlot; chart: ChartPublic }[] };

export type UserState = {
  loggedIn: boolean;
  name: string | null;
  huntsToday: number;
  huntsLeft: number;
  buried: boolean;
  chartId: string | null;
  gold: number;
  finds: number;
  tier: Tier;
  /** Consecutive days with a finished hunt, ending today or yesterday (DAY-4.2). */
  streak: number;
  /** Finished or skipped Practice Cove (UI-9.2). */
  practiced: boolean;
  /** Your own chest on this island. Only its author ever gets its position (CHART-4.1). */
  chest: MyChestState | null;
  /** A hunt you left before it ended, while its clock still runs (HUNT-2.4). */
  openHunt: OpenHunt | null;
};

export type MyChestState = {
  at: Tile;
  depth: Depth;
  /** Null until the chart is submitted. */
  grade: Grade | null;
  /** How your chart is doing today (W9: "n sailors picked up your chart"). */
  attempts: number;
  finds: number;
};

export type InitResponse = {
  /** The day of the post being viewed. */
  day: string;
  dayNumber: number;
  /** Today's UTC day; differs from `day` on an old post. */
  today: string;
  isToday: boolean;
  /** Today's island post, when this post is an older day (DAY-3.3). */
  todayPost: { postId: string; dayNumber: number } | null;
  /** `namedBy`: the redditor whose reply named this island, if any (DAY-6.2). */
  island: {
    seed: string;
    modifier: Modifier;
    name: string;
    namedBy: string | null;
  };
  counts: { buried: number; found: number; hunts: number };
  /** Today's crew goal in finds (DAY-8.1). */
  goal: number;
  /** Tomorrow's seed and modifier, for the teaser (DAY-7.1, DAY-8.2). */
  tomorrow: { seed: string; modifier: Modifier };
  user: UserState;
  dispatch: Dispatch;
};

/** How one of your charts from the last 3 days did (DAY-5.1). */
export type DispatchChart = {
  day: string;
  dayNumber: number;
  chartId: string;
  depth: Depth;
  attempts: number;
  finds: number;
  trueVotes: number;
  cursedVotes: number;
  /** Gold you earned from finders of this chart. */
  salvage: number;
  /** That day's island and your chart, for the thumbnail (W2). */
  island: { seed: string; modifier: Modifier; name: string };
  pieces: ChartPiece[];
};

/** Newest first. Empty when you have no chart from the last 3 days. */
export type Dispatch = { charts: DispatchChart[]; tier: TierProgress };

export type HuntStartRequest = { chartId: string };
/** The hunt's clock in server milliseconds (ADV-1.7); null only for clockless test hunts. */
export type HuntClock = { startedAt: number; endsAt: number; now: number };
export type HuntStartResponse = {
  huntId: string;
  at: Tile;
  shovels: number;
  clock: HuntClock | null;
  /** Set when reopening an unfinished hunt (HUNT-2.4): where its steps and holes stand. */
  resume?: { index: number; steps: number; holes: Tile[] };
};

/**
 * A hunt left open: still running, to reopen where it was (HUNT-2.4, never the chest), or ended by
 * the tide while the game was closed, to show its reveal once (HUNT-2.5).
 */
export type OpenHunt =
  | { k: 'live'; start: HuntStartResponse; chart: ChartPublic }
  | {
      k: 'ended';
      huntId: string;
      reveal: Reveal;
      holes: Tile[];
      chart: ChartPublic;
    };

/** Steps from index `from` onward; resending an already-applied batch is a no-op. */
export type StepsRequest = { huntId: string; from: number; steps: Tile[] };
/** `reveal` is set when the tide ran out during this call (ADV-1.6). */
export type StepsResponse = { at: Tile; index: number; reveal?: Reveal };

export type DigRequest = { huntId: string; at: Tile };

/** Sent only when a hunt ends: the one moment the chest position leaves the server. */
export type EndReason = 'found' | 'shovels' | 'gaveUp' | 'tide';

export type Reveal = {
  found: boolean;
  /** Why the hunt ended (HUNT-4.2, ADV-1.6). */
  reason: EndReason;
  chest: Tile;
  chartX: Tile | null;
  /** Paces between the chart's X and the chest. */
  distance: number | null;
  gold: number;
  steps: number;
  shovelsLeft: number;
};

export type DigResponse = {
  found: boolean;
  shovelsLeft: number;
  done: boolean;
  /** Only after a miss that leaves one shovel: which way the chest lies, never how far (HUNT-4.10). */
  lean?: Lean;
  reveal?: Reveal;
};
export type GiveUpRequest = { huntId: string };

/** Today's seen-tiles mask as hex (see `src/shared/seen.ts`); the bury screen fogs everything else. */
export type SeenResponse = { mask: string };

/** Today's crowd wear, one digit 0–3 per tile (ADV-6.4). */
export type WearResponse = { levels: string };

export type BuryRequest = { at: Tile };
export type BuryResponse = { at: Tile; depth: Depth };

export type ChartSubmitRequest = { pieces: ChartPiece[]; note?: NoteId };
export type ChartSubmitResponse = { chartId: string; ink: InkCheck };

export type Vote = 'true' | 'cursed';
export const VOTES: readonly Vote[] = ['true', 'cursed'];
export type RateRequest = { chartId: string; vote: Vote };
export type RateResponse = { trueVotes: number; cursedVotes: number };

export type ReportRequest = { chartId: string };
/** Always the same answer, so reporting reveals nothing about other reports. */
export type ReportResponse = { reported: true };

export type BoardKind = 'trusted' | 'goldDay' | 'goldWeek' | 'cartographers';
export const BOARD_KINDS: readonly BoardKind[] = [
  'trusted',
  'goldDay',
  'goldWeek',
  'cartographers',
];

/** One line of a board. Chart boards also carry the chart's id and counts. */
export type BoardRow = {
  rank: number;
  name: string;
  value: number;
  chart?: { id: string; attempts: number; finds: number };
};

/** Top 10 plus the requesting player's own line, even outside the top 10 (COM-3.2). */
export type BoardResponse = {
  kind: BoardKind;
  rows: BoardRow[];
  me: BoardRow | null;
};

export type HallDay = {
  day: string;
  dayNumber: number;
  island: string;
  /** That day's frozen seed and modifier, so the client can draw its coastline. */
  seed: string;
  modifier: Modifier;
  top: ChartPublic[];
  /** Lowest find rate among charts with at least 5 attempts (COM-4.4). */
  cursed: ChartPublic | null;
};
export type HallResponse = { days: HallDay[] };

/** Exactly what "Share my chart" will post (COM-2.7). `image` is a PNG data URL. */
export type SharePreview = { image: string; text: string; shared: boolean };
export type ShareResponse = { commentId: string };
