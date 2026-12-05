# 04 · Daily cycle — design

See `docs/05-ARCHITECTURE.md` §9 for the job steps.

- `services/daily.ts` exports `runDaily(kv, port, nowMs, opts)` and `runScheduled(kv, port, nowMs)`. The hourly scheduler task and the install trigger call `runScheduled`, which posts nothing before Day 1 (DAY-1.7); both moderator menu items call `runDaily` directly.
- Idempotency: `hSetNX day:{d} postId "pending:{ms}"` before creating; if it returns false, read the existing post id and only fill missing steps (sticky, captain charts). A claim younger than 10 minutes means another run is posting (post nothing); an older claim or a bare `pending` is overwritten with a fresh claim and taken over (DAY-1.9).
- Deleted post: `onPostDelete` sets `day:{d}.postId = "deleted"` and drops `shareCommentId`, keeping seed, modifier, name, namedBy and goal. `runDaily(kv, port, now, { repostDeleted: true })` from the menu posts it again from those frozen fields; the scheduler and install trigger leave it (DAY-1.10).
- Share sticky: the port posts the comment and returns its id with a `pin()` call; the job stores the id first, then pins. A failed pin logs one line (DAY-1.11).
- Old Captain secret: `hSetNX day:{d} captainSalt <randomUUID>` the first time captain charts are missing; chests use `rngFor(seed|captain|salt)` and each chart `rngFor(seed|captain|salt|i)`. The salt never leaves the server (not in `DayRecord`) (DAY-1.12).
- Island name for day d: `day:{d-1}.nameCommentId` → `reddit.getComments({ postId, … })` filtered to direct replies, sorted by score; validate with `/^[A-Za-z][A-Za-z ]{2,23}$/` and `banned.ts`; else `islandName(rng)`.
- Tomorrow teaser: client calls `generateIsland(seedFor(tomorrow))` locally and draws only the coastline (seeds are public by design; landmarks are hidden in the UI, and charts for tomorrow can't exist yet, so nothing leaks that matters).
- Streak: one bit per day of the UTC year in `user:{u}:streak:{yyyy}`, stored as a 46-byte hex string (`src/shared/bits.ts`, the same codec as the seen mask; Syllo pattern, `docs/11-AGENT-KNOWLEDGE.md` #43). The day is the UTC day the hunt finishes. The current streak reads this year's and last year's keys.
- Dispatch: `user:{u}:day:{d}.chartId` for the last 3 days → `chart:{c}:stats`.
- Crew goal: `day:{d}:counts.found` vs `day:{d}.goal`.
