# 04 · Daily cycle — requirements

Scope: one island a day, posting, modifiers, streaks, Dispatch, and the community-shaped next day. Source: PRD §5.1, §5.8, §6, §7.4; Architecture §9; `docs/14-INSPIRATION.md`.

## DAY-1 Daily post
- **DAY-1.1** WHEN the scheduler fires at 00:00 UTC, THE daily job SHALL create today's island post titled `Isle of Maybe · Day {n} — {island}` with postData `{ day, seed }`, unless one already exists for that day.
- **DAY-1.2** THE daily job SHALL post and sticky an app comment for chart shares, and store its id.
- **DAY-1.3** THE daily job SHALL bury today's 3 Old Captain chests and store their charts (ENG-6).
- **DAY-1.4** WHEN the app is installed, THE server SHALL run the daily job for the current day.
- **DAY-1.5** WHERE a moderator uses "Post today's island" or "Re-run daily job", THE server SHALL run the same idempotent job.
- **DAY-1.6** THE server SHALL freeze a day's seed once its post exists and never regenerate it.
- **DAY-1.7** WHILE today is before `LAUNCH_DAY` (Day 1, 5 Dec), THE scheduler run (DAY-1.1) and the install trigger (DAY-1.4) SHALL post nothing and say that Day 1 comes on `LAUNCH_DAY`. The moderator menu (DAY-1.5) SHALL still post, so private test subreddits can play the days before launch. This lets the app be installed in the public demo subreddit early without a "Day -1" post; the scheduler posts Day 1 on its own. (Issue #314.)
- **DAY-1.8** THE scheduler SHALL run the same idempotent job every hour (cron `0 * * * *`), not only at 00:00 UTC, so a run that Reddit drops is made up within the hour. A run whose post already exists SHALL create no second post (DAY-1.5); it only fills a missing sticky, the captain charts and pending flair. (Reddit skipped the 00:00 UTC run on 3 Dec on both test subs; issue #316.)
- **DAY-1.9** WHEN the daily job claims a day, THE server SHALL store the claim as `pending:{ms}` (the claim time). WHEN a run finds a claim younger than 10 minutes, it SHALL post nothing and report that another run is posting the day (the scheduler logs one short line, the moderator menu shows a toast). WHEN a run finds an older claim or a legacy bare `pending`, it SHALL first write its own fresh claim, then post. A day whose `postId` is any claim SHALL read as not posted. (The hourly scheduler and the menu can both post Day N; issue #320.)
- **DAY-1.10** WHEN a day's island post is deleted, THE server SHALL keep that day's record as a tombstone: `postId` becomes `deleted` and the share sticky id is cleared, while seed, modifier, name and goal stay (DAY-1.6). The day's charts, stats and indexes are still removed (COM-1.4). WHILE a day is a tombstone, THE scheduler and the install trigger SHALL post nothing and log that the day was deleted and can be posted again from the menu; THE moderator menu (DAY-1.5) SHALL post it again with the frozen seed and name. A tombstoned day SHALL read as not posted.
- **DAY-1.11** IF stickying the share comment fails after the comment was posted, THEN THE daily job SHALL keep the comment's id, log one short line, and never post a second share comment for that day.
- **DAY-1.12** THE daily job SHALL bury the Old Captain's chests (DAY-1.3) with a per-day server secret mixed into their randomness: a random value created once per day, kept in `day:{d}` and never sent to a client, so the chests can't be worked out from the public seed and repo. Captain charts that already exist SHALL stay as they are.

## DAY-2 Modifiers
- **DAY-2.1** THE engine SHALL map UTC weekdays to modifiers: Mon Clear skies, Tue Twins, Wed Low tide, Thu Thick jungle, Fri Sea fog, Sat Lantern night, Sun Clear skies. (The Sunday Storm idea, one landmark moved at noon, was dropped: it would change the true island mid-day and break charts drawn that morning. Issue #117.)
- **DAY-2.2** WHERE a modifier isn't implemented yet, THE engine SHALL treat it as Clear skies and THE client SHALL show no label for it.

## DAY-3 Splash
- **DAY-3.1** THE client SHALL show on the inline splash: day number, island name, modifier line, today's buried/found counts, the player's streak, and one "Set sail" button.
- **DAY-3.8** WHEN no chest has been found yet today, THE splash and the day card SHALL say "none found yet" instead of "0 found", and THE day card SHALL hide the gold total while it is 0, so an empty count never reads as an empty game. (Issue #340.)
- **DAY-3.2** WHERE the player has a chart from an earlier day, THE splash SHALL show its finds so far.
- **DAY-3.3** WHEN the post isn't today's island, THE splash SHALL show a link to today's post.
- **DAY-3.4** THE splash SHALL always show a one-line description of the game (`splash.pitch`) and the day's calendar date, and SHALL make today's coastline (shape only, no landmarks) its largest element, at every inline size from 320 px tall without scrolling.
- **DAY-3.5** WHERE the inline post is at least 440 px tall, THE splash SHALL show a three-step strip (follow a stranger's map · dig for their chest · bury yours and chart it) using the landmark glyph set.
- **DAY-3.6** THE splash background SHALL be the whole of today's island in its biome (ADV-10): one wide key art still per biome rendered from the game itself, with no readable sign text, so each day's post looks different in the feed. It sits under an even lagoon wash strong enough that every line of splash text keeps 4.5:1 against the brightest pixel behind it. Only today's still is loaded; until the day is known the splash shows the lagoon colour alone.
- **DAY-3.7** WHERE a signed-in player has already hunted today, THE splash button SHALL name what opens next instead of "Set sail": "Hunt another chart ({n} left)" while hunts remain, otherwise "See your day". WHILE the player has an unfinished hunt whose clock still runs, the button SHALL say "Resume your hunt"; WHEN the tide ended it while the game was closed, "See how your hunt ended". Otherwise, WHILE the player's chest is buried today with no chart yet (CHART-3.5), the button SHALL say "Finish your chart". The game opens on that same screen.

## DAY-4 Streaks
- **DAY-4.1** WHEN a player finishes a hunt, THE server SHALL set the bit for the UTC day the hunt ended in the player's yearly streak bitfield; for a hunt the tide ended while the game was closed, that is the day the tide ran out, not the day it is reopened. (Issue #343.)
- **DAY-4.2** THE server SHALL compute the current streak as consecutive set days ending today or yesterday, across year boundaries.

## DAY-5 Dispatch
- **DAY-5.1** WHEN a player opens a new day with charts from the last 3 days, THE client SHALL show the Dispatch first: per chart attempts, finds, votes and salvage gold, plus tier progress.
- **DAY-5.2** WHERE a player has no earlier chart, THE client SHALL show a sample Dispatch card once, explaining what tomorrow shows.

## DAY-6 Community names tomorrow (P1)
- **DAY-6.1** THE daily job SHALL post a second app comment "Name tomorrow's island" and sticky it (or include it in the share sticky if only one sticky is allowed).
- **DAY-6.2** WHEN the next daily job runs, THE daily job SHALL take the highest-scoring direct reply to that comment whose text is 3–24 letters/spaces, passes the banned-word list, and isn't removed; use it as the island name with credit "named by u/{author}"; otherwise use the generated name.

## DAY-7 Tomorrow teaser (P1)
- **DAY-7.1** THE client SHALL show tomorrow's coastline silhouette (shape only, no landmarks) on the result card with a countdown to 00:00 UTC in the player's local time.
- **DAY-7.2** WHEN the next day's island has already been posted, THE teaser on an older post SHALL show that posted island and modifier, not an estimate from a live find count. (Issue #343.)

## DAY-8 Crew goal (P2)
- **DAY-8.1** THE server SHALL show a daily community target of finds (default 50, configurable), with a progress bar on splash and result card.
- **DAY-8.2** WHEN the target is met, THE daily job SHALL give tomorrow the Lantern night modifier regardless of weekday.

## DAY-9 Games tab and Journeys (P1)
Reddit's Games tab shows "completed" and a streak for daily games, and the app page charts starts, finishes and quits. Both come from Devvit journey telemetry. Harsh approved it on 3 Dec.
- **DAY-9.1** THE app SHALL turn on journey telemetry (`permissions.journeys`) and serve its routes at `/api/telemetry`, forwarding only bodies that pass validation to `@devvit/analytics`. These routes SHALL NOT count against the gameplay rate limit (HUNT-6.1). The local preview SHALL answer them with success and do nothing.
- **DAY-9.2** THE client SHALL report "app ready" once per open, when the first screen with the day's data has rendered.
- **DAY-9.3** WHEN a hunt starts or an unfinished hunt resumes, THE client SHALL start a journey unless one is already running. A journey covers one sitting.
- **DAY-9.4** WHILE a journey runs, THE client SHALL report progress below 1 (each shovel used up to 0.5, chest buried 0.75, chart submitted 0.95) and interactions named only from a fixed list: `dig`, `hunt_end`, `give_up`, `bury`, `chart_submitted`, `share`, `challenge`, `boards`.
- **DAY-9.5** WHEN the player submits the day's chart, THE client SHALL end the journey as complete with `win` = a chest was found in this sitting and `score` = gold earned in this sitting. WHEN the day's chart was already submitted, THE client SHALL instead end it as complete at that hunt's reveal. A player who leaves early is left to the platform's idle expiry.
- **DAY-9.6** Telemetry SHALL never carry user names or ids, coordinates, landmark or chest positions, or chart content. Every call SHALL be fire-and-forget: gameplay never waits for it, and its failure shows nothing to the player and logs nothing in the client.
- **DAY-9.7** THE server SHALL forward to `@devvit/analytics` only telemetry bodies of at most 2 KB that match the SDK's request shapes and whose action, if any, is one of the DAY-9.4 names, rebuilt with only the known fields (never a free-text `actionDetails`). IF a body fails any of these, THEN THE server SHALL answer 200 with the router's "not recorded" receipt, forward nothing and log nothing. (Red team R6: any action string, such as a user name or coordinates, reached Reddit's analytics; issue #321.)
- **DAY-9.8** IF a telemetry request can't be parsed or fails on the server, THEN THE server SHALL answer with short JSON (an error word and the "not recorded" receipt), never an HTML page or a stack, and log at most one short line. (Red team R7; issue #321.)
- **DAY-9.9** WHEN a journey start brings back no journey id (Reddit doesn't record journeys for this app version, for example a playtest or a version not yet allowlisted, and the SDK router answers HTTP 500), THE client SHALL send no more telemetry for the rest of that open, instead of asking for a new start before every event. (Red team R4; issue #321.)
- **DAY-9.10** THE server SHALL treat a journey id as valid only if it is 1 to 128 printable ASCII characters with no spaces (`!` to `~`); any other id fails DAY-9.7's check. (Red team pass 13 leftover; issue #328.)

