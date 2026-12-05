# 17 — Judge red team (28 Nov 2026)

We played the built game cold, the way a judge would, at 390 × 844 (phone) and 1440 × 900 (desktop), plus the inline splash at feed sizes (390 × 320, 390 × 512, 640 × 512, 740 × 320). Then we scored it against the published criteria and the organisers' own advice. This doc lists what a judge would mark down and what we changed.

## 1. Who judges and what they asked for

- **Judges:** a "Reddit Panel". No names are published, the same as in the earlier Devvit hackathons. In practice that means the Devvit / Developer Platform team. They know the platform rules well, open the demo post themselves, and have played many entries. Earlier contests were reviewed on desktop web, so desktop has to be as good as phone.
- **Stage one:** pass/fail. Does it fit the theme, and does it use Devvit?
- **Stage two:** four criteria, weighted equally:
  - **Delightful UX:** exciting layout and theme, easy and fun to explore.
  - **Polish:** close to publishable quality, compliant with Devvit Rules.
  - **Reddity:** community-minded, with its own identity, brings something fresh to Reddit.
  - **Daily Content:** recurring content, challenges and fresh material.
- **Their advice for daily games** (hackathon page), used below as a checklist:

| Advice | Isle of Maybe before this pass |
|---|---|
| Intuitive onboarding: into play fast, contextual hints, no long instructions | ✅ Practice Cove (45 s) + one-line hints. ⚠️ On the hunt, two hints stack and cover a third of the island on a phone |
| Visual craft: contrast, legible text, uncluttered controls, responsive feedback; no generic components | ✅ Ink-on-parchment kit, axe 0 violations. ⚠️ The first hunt view is about 75% fog because the camera stops at the island's edge, so the sailor sits at the bottom of the screen |
| Calibrated daily content: fresh, bite-sized, varied, fair | ✅ New seeded island daily, six weekday twists, 3 hunts, Dispatch next day |
| Focused start screen: name, description, date, attribution, stats | ❌ The splash has a name, day number and stats, but **no description** (the tagline only shows while loading), no calendar date, and a large empty area with a tiny blank coastline |
| Clear end state: one result card with a next step (stats, streak, comments, subscribe) | ✅ Result card with streak, gold, crew goal, tomorrow's teaser, share as a comment. ❌ **No subscribe prompt**, although the PRD (W9) has "Join the crew" and the copy key already exists |
| Avoid AI-looking output; fit the viewport; own identity | ✅ Original glyphs, fonts, copy. ⚠️ On desktop the chart is a 128 px thumbnail beside a 720 px island, so comparing them means opening an overlay that hides the island |
| Avoid surface-level Reddit theming | ✅ No Snoo, karma or "Reddit" theming. The Reddit part is strangers' maps, comments, flair, community naming |
| Avoid common concepts | ✅ Not a shooter, clone, trivia or story game. The closest example, hot-and-cold maps, is a guessing game; ours is memory → map → trust |
| Use flair, comments, streaks | ✅ All three |
| Self-explanatory demo post | ⚠️ Depends on the splash (above) and on the demo sub having real charts during judging (§4) |

## 2. Scorecard (judge's view)

Scores out of 10, before → after this pass.

| Criterion | Before | After | Why |
|---|---|---|---|
| Delightful UX | 7 | 8.5 | Tap-to-walk with route preview, charting from memory, the CURSED stamp and the X-vs-chest reveal are fun. Lost points: the splash doesn't sell the game, the first hunt view is mostly black, and the chart is too small to read on desktop. |
| Polish | 8 | 8.5 | Zero console errors, axe clean, reduced motion, 137 tests, server-checked hunts. Risk: nothing has run on real Reddit yet (Gate 0). The pixel island is plainer than the ink charts; that contrast is on purpose (the real island vs a drawn map), so we keep it. |
| Reddity | 7 | 8 | Strangers' maps, share as a comment from your account, flair tiers, community-named islands, crew goal, moderator review and stats. Lost points: no subscribe prompt; a demo sub with no real players would show only Old Captain charts. |
| Daily Content | 8 | 8 | One island for everyone, named by yesterday's players, a weekday twist, Lantern night when the crew goal is met, next-day Dispatch, streaks. |

**Honest read:** a solid honorable-mention entry today. To compete for the grand prize, the first 30 seconds must sell the game by themselves, and the demo sub must have real people's charts every day of judging.

## 3. Findings and fixes

| # | Finding | Severity | Fix | Requirement |
|---|---|---|---|---|
| J1 | Splash doesn't say what the game is: no description, no date, tiny blank coastline, empty space | P0 (first thing a judge sees) | Always show a one-line pitch and today's date; make today's coastline the hero; add a three-step "how it works" strip when the post is tall enough | DAY-3.4, DAY-3.5 |
| J2 | Two hints stack on the hunt and cover the island on a phone | P1 | One hint at a time: the walk hint retires when you first walk, then the shovel hint shows | UI-4.4 |
| J3 | Camera stops at the island's edge, so at the dock the sailor is at the bottom and ~75% of the screen is fog | P1 | While zoomed in, the camera may pan up to a quarter of the view past the edge (open sea), so the sailor sits nearer the middle | UI-3.3 |
| J4 | On wide screens the chart is a thumbnail and comparing means covering the island | P1 | From 1024 px wide, the hunt shows the chart full size beside the island, always open | UI-3.4 |
| J5 | No subscribe prompt on the result card | P1 | "Join the crew" line under the result card that opens the subreddit, where the player taps Join themselves. We don't call a subscribe API: until the app is approved, `runAs: 'USER'` acts as the app account, so the button would silently subscribe the app instead of the judge | COM-2.8 |
| J6 | During judging (9–16 Dec) the demo sub may have only Old Captain charts | P0 for Reddity | Not code. Testers bury and chart every day of judging, at least 5 player charts per day (T71); the judge simulations on 7 and 8 Dec check that Pick shows Trusted and Fresh charts | SHIP-2.2 |
| J7 | Tapping water or fog in Practice gives no feedback | P2 | Left as is: the route preview only draws on walkable tiles, which already teaches it | — |
| J8 | Snoovatars on chart cards would feel native | Rejected | Avatar images load from Reddit's media servers, which breaks hard rule 4 (no external requests from the client). Names stay as text |
| J9 | Subscribing with one tap inside the game | Rejected | See J5: before approval it subscribes the wrong account |

## 4. Judge-day checklist (for Harsh and the laptop agent)

1. The Devpost "demo post" link points at **today's** daily post. Older posts show a banner to today, but the first impression should be today.
2. Every day from 7 to 16 Dec, by 12:00 IST: at least 5 tester charts on today's island (Trusted + Fresh slots filled). Check Pick from a fresh account.
3. Open the post on desktop web **and** in the phone app. Splash: pitch, date and coastline visible; Set sail opens the game.
4. Do the whole loop once from a brand-new account (practice → hunt → bury → chart → Ink check → result) in under 4 minutes, with zero console errors.
5. Members under 200; the game is free and needs no join or subscribe to play.

## 5. What we changed

| PR | Change |
|---|---|
| #133 | Spec change: this doc; DAY-3.4, DAY-3.5, UI-3.3, UI-3.4, UI-4.4, COM-2.8; tasks T80–T83; wireframes W1, W4, W9; copy |
| #134 (T80) | Splash: pitch line, today's date, coastline hero (square at every post size), how-it-works strip on tall posts; short posts drop lines instead of clipping |
| #135 (T81) | Hunt: one hint at a time; camera pans a quarter-screen past the coast; fog fades into open sea |
| #136 (T82) | Hunt from 1024 px wide: chart full size beside the island, always open |
| #137 (T83) | Result: "A new island lands every day. Join the crew →" opens the subreddit |
| #139 | Bug found in the same pass: "1 steps", "1 shovels left", "1 paces". Templates now pick the word by count |
| this PR | `npm run qa` adds J1, J2, J4 (17/17); axe re-run on the new splash and wide hunt (0 violations); screenshots, QA report, laptop prompt and Devpost draft updated |

Before → after, as a judge first sees it (390 × 512 splash, 390 × 844 hunt, 1280 × 800 hunt): `docs/img/screens/01-splash.png`, `05-hunt.png`, `12-hunt-wide.png`.

## 6. Second pass: 3D island and the new identity (28 Nov, later)

Harsh asked for a real 3D game, non-generic colours and better banners. He picked true 3D (three.js) and the Tropical day palette (D12 amended, D24, D25).

| Criterion | After pass 1 | After pass 2 | What moved it |
|---|---|---|---|
| Delightful UX | 8.5 | 9 | A chunky 3D island with cloud that lifts where you walk, next to a flat paper map: the game's idea becomes visible in the first screen. Trees and boulders show what blocks the way. |
| Polish | 8.5 | 8.5 | Silent 2D fallback, reduced-motion stills, QA covers both renderers (J7, J9). Not higher until the 3D runs smoothly on real phones in the Reddit app (J8). |
| Reddity | 8 | 8 | Unchanged: depends on tester maps during judging (J6). |
| Daily Content | 8 | 8.5 | Each day's island now looks different at a glance (jungle days fill with trees, low tide spreads sand), and the subreddit banner is a chart of the real first week. |

New risks and how they're covered:
- **WebGL in the Reddit webview or on a weak phone:** IslandCanvas falls back to 2D on any failure or context loss (UI-3.5). The laptop agent checks J8 on real phones.
- **Load:** three.js is one lazy chunk (~140 KB gzip) loaded only when the game opens. The feed post doesn't load it.
- **Slop check (design):**
  - No gradients or glow: the frame is a flat lagoon colour with a faint wave line.
  - Cards are sun-bleached paper with a hard offset shadow.
  - Headlines are one colour.
  - The banner is a sea chart of the game's own islands, not a stock illustration.

| PR | Change |
|---|---|
| #151 | Spec: three.js island, Tropical day, logo |
| #152 | Palette across client, charts and share image; logo; icon, tile, banners, featuring image and cover as a sea chart of the launch-week islands |
| #153 | The 3D island with the 2D fallback; QA J7, J9 |
| T87 | Devpost GIFs and slides in 3D, refreshed screenshots, this scorecard, laptop prompt and the Chrome runbook |

## Pass 3: after the adventure rebuild (28 Nov, evening)
Harsh played pass 2 and found it "too simple, robotic". The rebuild answers him directly: free movement as an explorer, a rising tide, hazards, a cinematic find, Reddit-only layers, and coached onboarding.

| Criterion | Pass 2 | Pass 3 | Why |
|---|---|---|---|
| Delightful UX | 9 | 9.5 | Moving feels like a game (floating stick, run, follow camera); the find is a real moment; Practice Cove coaches by doing; the chart editor coaches the first map and has a loupe on phones |
| Polish | 8.5 | 9 | Sculpted world, wave-shader sea, new type, key art on the splash, adaptive quality; still to prove on real phones (J8) |
| Reddity | 8 | 9 | Flair hats, the named-by dock sign, crowd-worn paths and live ghosts make the island visibly the subreddit's |
| Daily Content | 8.5 | 9 | Every day's island now also carries the crowd's trails, and the tide puts real tension into a 2-minute daily session |

Remaining risks: frame rate on low-end phones in the Reddit app (mitigated by adaptive quality, which must be checked on a real phone); realtime ghosts need a live check; worn paths only appear once 3+ hunts cross a tile, so testers matter during judging (J6).


## Pass 4: cold play-through on 1 Dec (phone and desktop)

We pulled main (after the Golden Map, the explorer cut-away and the live website) and played it cold on the preview server at 390 × 844 with touch and 1440 × 900 with the keyboard, from the splash to the leaderboards, with screenshots of every step and the console open. A script does this now (an audit script outside the repo): splash, Practice Cove, Pick, hunt, three digs, the reveal, bury, chart, Ink check, result and boards.

| # | Finding | Severity | Fix | Requirement | PR |
|---|---|---|---|---|---|
| J18 | Dig right after walking was lost with a 400 ("you can only dig where you stand"): the explorer eases one more tile after the key is released, but the dig posted the tile from an older render | P0 (a lost shovel press, a console error) | Dig at the live position after flushing steps, and flush again after the swing | HUNT-4.1 | #258 |
| J19 | The dock sign read "opper Reac": the posts stood in front of the board and hid the first and last letters of longer names | P1 (first thing on screen in every hunt) | Posts behind the board | ADV-6.3 | #260 |
| J20 | The fog over unseen land faded over several tiles and three layers, so land in sight looked hazy and the edge looked out of focus | P1 | Noise moves the edge instead of fading it; the ground gets a faint grain | ADV-4.1 | #262 |
| J21 | A miss said "1 pace" but the reveal map didn't show where you had walked | P2 (delight) | Your walked trail on the reveal map, with a "Your path" legend | HUNT-4.6 (new) | #265 |
| J22 | Every day's post had the same background in the feed | P2 (daily content) | The splash shows the find in today's biome: six stills rendered by the game | DAY-3.6 (new) | #268 |
| J23 | Share my chart, Challenge a friend, Leaderboards, the zoom buttons and the chart tools rendered dark ink on the lagoon and looked disabled (the kind's colour beat the override) | P1 (contrast, UI-2.1) | A `light` button kind for the lagoon | UI-2.1 | #270 |
| J24 | On desktop the three charts on Pick were about 220 px wide; the leaderboards had no title, no line saying what each board ranks and no podium | P2 | Pick widens to 1040 px from 1024 px; boards get a title, a one-line caption per tab and gold, paper and sand discs for the top three | COM-3.1 | #272 |

Notes:
- In a headless browser the adaptive quality steps the 3D down to its lowest level (no shadows, half the plants, pixel ratio 1), which looks blurry. That is the slow software renderer, not the game; the audit now sets `iom:quality=fixed` so screenshots show what a real phone shows.
- "Day -2" in preview screenshots is expected: days before the 5 Dec launch count down to 0 (`dayNumber`).
- Checked and left alone: the Ink check stays a flat 2D map on purpose (your paper chart must line up tile for tile); sound stays off by default (UI-5.2).

## Pass 5: UX red team by persona (1 Dec, later)

Red team played the preview build cold as: a first-time phone Redditor (390 × 844 and 360 × 640, touch), a landscape phone (844 × 390), a desktop judge (1280 and 1440), a keyboard-only player, a player with reduced motion, a successful find under a virtual clock, a dropped network mid-hunt, and axe-core on all twelve screens. Blue team fixed what they found in #275. Tools: `tools/qa/walkthrough.py` (screenshots of the whole loop) and `tools/qa/a11y.py` (axe-core; now 0 violations on every screen).

| # | Persona | Finding | Fix | Requirement |
|---|---|---|---|---|
| J25 | Keyboard | The sun focus outline vanished on gold buttons on parchment (Pick, Practice) | Ink outline with a sun halo: shows on parchment, gold and the lagoon | UI-6.1 |
| J26 | Phone | "You have 3 shovels" stayed on screen with two or one left | The dig hint retires after the first dig | UI-4.4 |
| J27 | Screen reader | Practice's minimap was an image with an empty name; Practice had no level-one heading | Unlabelled charts are hidden from the accessibility tree; Practice's title is an h1 | UI-6.2 |
| J28 | Phone | The walk hint told touch players about WASD and Shift | One instruction per device: the stick on touch, the keys on keyboards | UI-4.3 |
| J29 | Desktop | A red Report button was the loudest thing beside the chart | Report stays a button, quiet | COM-1.1 |
| J30 | Phone | Delete my chart sat in the middle of the results; Challenge a friend wrapped onto two lines; tomorrow's island was a brown blob | Delete moves to the end of the card; the button fits; the teaser is inked like an unmapped chart with a "?" | DAY-7.1, COM-1.6 |

Checked and fine: the find (Trusted on 6 Dec) plays through to "You found u/brine_owl's chest! +260 gold" with your path on the reveal; with the hunt API down, a dig shows "Lost at sea. Try again." and keeps all three shovels; Practice Cove's coach advances by walking 3 tiles, then running 8; the hunt opens with no blank frame. Landscape phones work but the hint and minimap cover much of a short view; left as is because the Reddit app plays these posts in portrait.

## Pass 6: edge cases and the words after a miss (1 Dec, night)

Red team pushed the edges: a 20-character username, 360 px everywhere, a lost connection between dig and reveal, a slow first hunt, and what a miss actually tells you. Blue team fixed what they found in #277–#280.

| # | Finding | Fix | Requirement |
|---|---|---|---|
| J31 | A miss said "Missed by 28 paces" and nothing about why, so a bad map and a bad walk read the same | The reveal tells the miss story (close, missed by, tide, gave up) and separately how far the map's X was from the chest | HUNT-4.7 (new) |
| J32 | The first hunt waited on the 3D chunk on a slow connection | The game entry starts fetching the 3D island 1.2 s after it opens | UI-7.1 |
| J33 | "+270 salvage" on the Dispatch meant nothing to a new player | "+270 gold from sailors who found it" | DAY-5.1 |

Checked and fine: a 20-character username wraps; nothing overflows at 360 px; with the hunt API down a dig keeps its shovels.

## Pass 7: the feed splash, measured (1 Dec, night)

The splash is the only thing most Redditors ever see. Red team screenshotted it at 390 × 512 and 600 × 512 on six biome days and measured every line of text against the brightest pixel behind it (axe can't see through a background image). Blue team fixed it in the ux-pass7 PR.

| # | Finding | Fix | Requirement |
|---|---|---|---|
| J34 | The biome key arts were close-ups of the find, and showed a sign name from the render harness that didn't match the day's island | One wide still per biome of the whole island, sign text too small to read | DAY-3.6 |
| J35 | White, sun and sand text over bright meadow and snow measured about 2:1 (the wash faded to 25% on the right, where the stats sit) | An even 92% wash of the deeper lagoon: worst line 4.77:1 on the frost day. `tools/qa/splash_contrast.py` checks it | DAY-3.6, ADV-9.6 |
| J36 | A player who had hunted today still saw "Set sail", even when the game was about to open on their result | The button says "Hunt another chart (2 left)" or "See your day" | DAY-3.7 (new) |
| J37 | ESLint warned on every run: a component file also exported `preload3D` | It moved to its own module | — |

Checked and left alone: the Dispatch shows once per day per browser, so a second device shows it again. Each key art is under 40 KB, and only today's is loaded.

## Pass 8: final pass before the freeze (1 Dec)

Red team ran the desktop play-through at 1440 × 900 on the keyboard, axe-core on all twelve screens (0 violations), and used up all three hunts to follow a returning player to the end of the day. Blue team fixed it in the ux-pass8 PR.

| # | Finding | Fix | Requirement |
|---|---|---|---|
| J38 | The fifth leaderboard tab read "Hall c…", cut off even at 1440 px, with nothing saying the strip scrolls | Tabs wrap onto a second row at every width | COM-3.2 |
| J39 | On a day with one well-tried chart (14 tried, 9 found), the Hall crowned it the Golden Map and also named it the Cursed Map, in the same card | The Cursed Map is never one of the day's top 3; with no other candidate there is none | COM-4.4 |

Checked and fine: with no hunts left the splash says "See your day" and the game opens on the result, which offers "Bury your chest" if you haven't; the desktop console shows no errors or warnings apart from the software renderer's GPU notes.

## Pass 9: full attack (1 Dec)

Red team attacked the server and the client of the preview build. The server battery is now `tools/qa/attack_api.py`. It covers teleports, diagonal and sea steps, step replays and gaps, digs away from where you stand, someone else's hunt id, parallel digs and parallel starts, a fourth hunt, rating twice or without hunting, bad bury tiles, oversized and unknown chart pieces, free text, malformed and 2 MB bodies, prototype keys, logged-out writes, challenge links to your own chart, report and share spam, the tide clock, and the rate limit. It also scans every response before the reveal for the chest and author ids. The server held on all of it; the bugs were in the client. Blue team fixed them in the red-pass9 PR.

| # | Finding | Fix | Requirement |
|---|---|---|---|
| J40 | Closing or reloading the game mid-hunt cost the hunt, and that chart could not be picked again | The server remembers your open hunt; the game reopens straight into it with the same position, steps, shovels, holes, fog and clock | HUNT-2.4 (new) |
| J41 | Run while the 3D island was still loading, and the 2D walker and the 3D drive reported steps from different tiles: a diagonal step the server refused (2 of 3 runs) | 3D takes over once the walker stops, from the live tile | HUNT-3.6 (new) |
| J42 | After one refused step batch, the client never sent another step for the rest of the hunt (the queue's promise chain stayed rejected), so every later dig failed | A failed batch no longer blocks the queue; a refused one snaps you back to the last tile the server accepted, with "Lost your footing. Back on the last firm sand." | HUNT-3.5 (new) |
| J43 | Six taps on Dig in one frame spent all three shovels in one hole | One dig at a time, and a hole you already dug is refused on the client and the server without using a shovel | HUNT-4.8 (new) |
| J44 | Four taps on Follow this chart in one frame sent four starts (three 403s in the console) | One start per tap | UI-6 (zero console errors) |

Checked and fine: the chart's depth on Pick is public by design (the depth dots), not a position; a ghost ping with someone else's hunt id does nothing; an extra field on a chart piece is dropped because pieces are rebuilt field by field; logged-out players can try a hunt but can't bury, chart, rate, report or share. After the fixes: 58 of 58 attacks fail, the attack loop (mashing, 24 s of running ×3, reload, a forced refusal) runs clean, the phone walkthrough has no console errors, and axe finds 0 violations on all twelve screens.

## Pass 10: second attack (1 Dec)

Red team went after the new resume code and what pass 9 didn't reach:
- two tabs on one hunt, and a reload in the middle of a dig;
- a hunt left closed until the tide ran out;
- same-frame double submits on Bury, chart submit and rating;
- blocked browser storage, and a network dropping 30% of requests;
- screens from 280 px wide, and system text at 115–200%.

Blue team fixed what they found in the red-pass10 PR.

| # | Finding | Fix | Requirement |
|---|---|---|---|
| J45 | A hunt left closed until the tide ran out was never ended: no attempt, no streak, and the player never learned what happened | Opening the splash or the game ends it with the tide and counts it; the game shows "The tide got there first." once | HUNT-2.5 (new) |
| J46 | At 280 px the Dig button was cut off; at 200 % text the timer and Dig fell off screen and the island shrank to about 50 px | The bars wrap, the minimap is capped by screen width, the island keeps half the screen and the bars scroll below it, and the stick is sized in pixels | UI-6.4 (new) |
| J47 | Three same-frame taps on "Bury it here" sent three buries; the two "already buried" answers skipped the chart editor | One bury, one chart submit and one rating per tap | UI-6 (zero console errors) |
| J48 | "Lost at sea. Try again. Try again" (message plus button), and the banner stayed after the network came back | "Lost at sea." beside the button, and the banner clears as soon as steps get through | UI-4 |

Checked and fine:
- **Two tabs:** they share one hunt without errors.
- **Reload mid-swing:** keeps the shovel.
- **Blocked storage:** the game and splash still work.
- **Flaky network:** the hunt survives 30% of requests failing.
- **Sizes:** everything fits from 280 px to 1440 px, landscape included.

After the fixes, all checks are clean:
- the server battery (58 of 58);
- pass 9's client attacks (mashing, running, reload);
- both walkthroughs (no console errors);
- axe (0 violations on all twelve screens);
- 203 unit tests.

## Pass 11: third attack (1 Dec, afternoon)

Red team went after the places that hadn't been attacked yet:
- a chart deleted by its author mid-hunt;
- a hunt tab left in the background until the tide;
- the chart editor's limits, 100 undos, and keyboard-only charting;
- challenge links to your own, missing, captain, doubled, junk and 5 000-character chart ids;
- a 45 s walk, watching memory and page size.

Blue team fixed what they found in the red-pass11 PR.

| # | Finding | Fix | Requirement |
|---|---|---|---|
| J49 | If the author deleted a chart (or a moderator removed it) while someone hunted it, that hunter's dig and give up failed with "chart expired", the tide couldn't end the hunt, and it vanished uncounted | The hunt keeps a snapshot of its chart from the start and ends normally against it; the removed chart's stats, ranking and salvage stay removed | HUNT-4.9 (new) |
| J50 | In the chart editor Tab was bound to "select the next piece" on the whole window, so keyboard players could never reach the tools or Submit: a keyboard trap | Tab moves between controls; the map is its own focus stop (Enter places, arrows move), N picks the next piece, and a keys line shows on mouse and keyboard devices | UI-6.1, CHART-2.4 |

Checked and fine:
- **Background tab:** coming back after the tide shows "The tide got there first." with no errors.
- **Editor limits:** 30 stamp taps stop at 6 of 6, and 40 path taps stop at 8 of 8. 100 undos never go below empty.
- **Challenge links:** every odd link falls back to the normal Pick with no errors.
- **Long walk:** the heap held at 19 MB and the page at 152 elements across a 45 s walk.

Known limit: drawing a path by keyboard isn't supported (the arrows move the selected point rather than extend it). Paths are optional, so keyboard players can still stamp, mark the X and submit.

After the fixes, all checks are clean:
- the server battery (58 of 58);
- the client attacks from passes 9 and 10;
- both walkthroughs (no console errors);
- axe (0 violations on all twelve screens);
- 204 unit tests.

## Pass 12: every screen at phone and desktop size, every state (3 Dec)

Red team photographed every screen at 390 × 844 and 1440 × 900, forced the empty, error and loading states on the boards, and replayed a day as a player who had already buried. They also re-ran QA (21 of 21 before, 22 of 22 after), axe, the server battery and the walkthroughs. Blue team fixed what they found in the chart-room PR.

| # | Finding | Fix | Requirement |
|---|---|---|---|
| J51 | At 1440 px, Dispatch, Result and Leaderboards were a 520 px strip at the top of an empty sea, so a judge on a desktop saw mostly blank teal | A chart room from 1024 px: a faint engraved sea chart behind the frame, and spreads with a framed biome painting (Dispatch, Result) or a drawing of flagged posts (Leaderboards) beside the card, centred | UI-10.1, UI-10.2 |
| J52 | Empty, error and loading states were a line of text on the sea | An empty chest, a bottle at sea and a compass whose needle swings (still under reduced motion), each drawn in code and hidden from assistive tech | UI-10.3 |
| J53 | After burying, a later hunt's reveal only offered "Hunt another chart", so with hunts left there was no way back to your day, Share or the boards | A quiet "See results" sits under the primary button while hunts remain | UI-4.5 |
| J54 | The boards and the bury screen said "Lost at sea. Try again." with nothing to tap | Both now have a retry that fetches again | UI-8.1 |
| J55 | The walkthrough and a11y runs dug three times on whatever tile they reached; on a slow first 3D frame that was the same tile, which one shovel per hole refuses, so the runs failed on their first go after a restart | Both keep stepping to a fresh tile and digging until the reveal shows | (tooling) |

After the fixes:
- QA: 22 of 22, including the new J11 chart room check at 1440 and 390 px.
- axe: 0 violations on all twelve screens.
- The server battery: 58 of 58.
- Both walkthroughs: no console errors apart from the headless GPU driver notes.
- Game JavaScript: 267 KB gzip against the 450 KB budget at the time (about 269 KB by 5 Dec). The paintings are separate files and are only fetched on wide screens.

## Pass 13: launch day, live on Reddit (5 Dec)

Day 1 posted itself on r/IsleOfMaybe at 00:00:11 UTC. Red team then attacked it from three sides:

- **Live:** Day 1 played inside Reddit's expanded modal on the test sub (Windows Chrome, 1280 × 900), by mouse, tap and keyboard.
- **Server:** a review of everything since pass 11 (the reset, Journeys, the hourly scheduler), with probe scripts.
- **Claims:** every claim, policy and compliance line read against the code (README, Privacy, Terms, the Devpost story, the website).

Blue team fixed what was real:

| # | Finding | Fix | Requirement |
|---|---|---|---|
| J56 | A deleted island post wiped its day record, so the next hourly run posted the same day again, every hour | A deleted day keeps a tombstone with its frozen seed. The scheduler leaves it alone and only the moderator menu posts it again | DAY-1.10 |
| J57 | The day claim had no lease: the hourly run and a moderator's "Post today's island" could both post Day N | The claim carries its time. A claim younger than 10 minutes is left to its owner, and an older one is taken over | DAY-1.9 |
| J58 | If the sticky was posted but couldn't be distinguished, no id was saved, so every hour added another "chart shares" comment | The comment id is kept even when distinguishing fails | DAY-1.11 |
| J59 | The Old Captain's chests came from the public seed, so anyone with the repo could compute them offline | Each day mixes in a random server-side secret that never leaves the server (from Day 2; Day 1 was already buried) | DAY-1.12 |
| J60 | "Named by u/…" stayed after the naming reply was deleted | Deleting the reply clears the namer | COM-1.9 |
| J61 | A flair batch that kept failing was retried every hour and blocked everyone behind it | After 3 failures in a row the batch is dropped with one log line | COM-6.2 |
| J62 | A moderator's "Reset my progress" replay paid out again: their gold and board place, the crew goal, the chart author's gold, finds and trust, chart stats and worn paths | A replay shows the same result screen but adds nothing shared or lasting | COM-1.8 |
| J63 | The cartographers board kept user ids forever, because its TTL was refreshed on every find | Members are pruned 30 days after their last credit | COM-1.5 |
| J64 | The telemetry routes forwarded any action text to Reddit's analytics, and a malformed body got an HTML stack trace | Only the game's fixed event names pass, bodies are capped, and errors return a short JSON reply | DAY-9.7, DAY-9.8 |
| J65 | With a hunt still running, the splash said "Hunt another chart (2 left)", then opened the old hunt | The button reads "Resume your hunt", or "See how your hunt ended" when the tide ended it while the game was closed | DAY-3.7 |
| J66 | The share sheet said the comment would come from your account. Until Reddit approves the app, it comes from the app's account | The sheet, the sticky, the Terms and the copy deck say so | COM-2.1 |
| J67 | Windows Chrome drew a wide scrollbar under the chart carousel in the Reddit modal | Hidden; the dots show position and swipe, wheel and keys still scroll | UI-6.5 |
| J68 | Privacy, README, the site and llms.txt said "no analytics", but the app sends Games tab (Journeys) events to Reddit. The policy also left out flair, the day record, the flair queue and the Journeys session id | Rewritten as "no ads, trackers or third-party analytics", with a Journeys row, a flair line, the missing rows and a new effective date | SHIP (docs) |
| J69 | Claims had drifted: test and requirement counts, "eleven passes, 50 findings", the Games tab "shows today as completed" (Reddit hasn't turned Journeys on), the 00:00 UTC post (now re-checked hourly), the moderator menu without Reset, "Ghosts: off", and a submission checklist still pointing at the test sub | Each line corrected | SHIP (docs) |
| J70 | AI-tool names in public docs and a tool footer on PR and issue bodies | Removed (22 PR and issue bodies edited) | (process) |
| J71 | Old posts stay playable for 30 days, but the per-day player record lasted 8, so from day 9 an old post gave fresh hunts on charts already hunted (paid again) and a second chest | The day record lasts as long as the day's charts | HUNT-2.6 |
| J72 | Reddit's router answers 500 when a Journeys start brings back no journey id, and the SDK asks for a new start before every event, so each dig could log a failed request in the browser | After one empty start the game sends nothing more for that sitting | DAY-9.9 |

Checked and left as is:
- **The share comment's two lines:** Reddit's rich-text builder turns the blank line into two line breaks, so it shows as two lines.
- **Keyboard after reopening a hunt:** keys reach the game once its frame has focus. Any tap or click inside the game gives it focus; one live run looked frozen only because its tap had landed on a blocked tile.
- **The desktop gallery still** comes from the preview build with sample sailors. Its caption now says so.
- **Cloudflare's bot-check script** on the website is security, not tracking. It can be turned off in Cloudflare (Security, Bots, JavaScript detections).

After the fixes:
- Unit tests: 251 passing.
- QA: 22 of 22 automated browser checks; game JavaScript 269 KB gzip.
- Day 1 posted on its own on the public sub. The hourly job logged `day 1 already posted` every hour with no errors.
- Pull requests: https://github.com/harshbhx/isle-of-maybe/pull/319, https://github.com/harshbhx/isle-of-maybe/pull/322, https://github.com/harshbhx/isle-of-maybe/pull/323, https://github.com/harshbhx/isle-of-maybe/pull/325 and the docs pull request that adds this section.
