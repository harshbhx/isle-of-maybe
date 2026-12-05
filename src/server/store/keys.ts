// Redis key builders, one place for every key name (docs/05-ARCHITECTURE.md §5).
// d = day 'YYYY-MM-DD', u = user id (t2_…), c = chart id, h = hunt id.

export const K = {
  day: (d: string) => `day:${d}`,
  dayCounts: (d: string) => `day:${d}:counts`,
  /** Hunts that crossed each tile today (ADV-6.4); aggregate only. */
  wear: (d: string) => `day:${d}:wear`,
  wearCache: (d: string) => `day:${d}:wearlv`,
  /** Who finished a hunt that day, for return rates (SHIP-3.1). */
  dayPlayers: (d: string) => `players:${d}`,
  postDay: (postId: string) => `postday:${postId}`,
  chart: (c: string) => `chart:${c}`,
  chartStats: (c: string) => `chart:${c}:stats`,
  chartVotes: (c: string) => `chart:${c}:votes`,
  chartReporters: (c: string) => `chart:${c}:reporters`,
  chartsTrust: (d: string) => `charts:${d}:trust`,
  chartsAttempts: (d: string) => `charts:${d}:attempts`,
  chartsCaptain: (d: string) => `charts:${d}:captain`,
  user: (u: string) => `user:${u}`,
  userDay: (u: string, d: string) => `user:${u}:day:${d}`,
  userHunted: (u: string) => `user:${u}:hunted`,
  seen: (u: string, d: string) => `user:${u}:seen:${d}`,
  /** Set by a moderator's reset (COM-1.7): their hunts that day are replays (COM-1.8). */
  userReplay: (u: string, d: string) => `user:${u}:replay:${d}`,
  streak: (u: string, yyyy: number) => `user:${u}:streak:${yyyy}`,
  hunt: (h: string) => `hunt:${h}`,
  /** When a player last sent a ghost ping (ADV-6.6); expires after a minute. */
  ghostRate: (u: string) => `ghost:${u}`,
  boardGoldDay: (d: string) => `board:gold:${d}`,
  boardGoldWeek: (w: string) => `board:gold:${w}`,
  boardCartographers: () => 'board:cartographers',
  /** Each cartographer's last find (ms), so idle ones leave the board after 30 days (COM-1.5). */
  boardCartographersAt: () => 'board:cartographers:at',
  reportsQueue: () => 'reports:queue',
  flairPending: () => 'flair:pending',
  /** Daily runs in a row whose flair batch failed (COM-6.2). */
  flairFails: () => 'flair:fails',
  hallCache: (d: string) => `cache:hall:${d}`,
  trustedCache: (d: string) => `cache:trusted:${d}`,
  shareComment: (commentId: string) => `sharecomment:${commentId}`,
  /** The reply that named an island → that day, so its deletion clears the credit (COM-1.9). */
  nameComment: (commentId: string) => `namecomment:${commentId}`,
  rate: (u: string, sec: number) => `rl:${u}:${sec}`,
} as const;
