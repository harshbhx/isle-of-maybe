# 09 — Submission

**Deadline: Wed 9 Dec 07:30 IST.** Our target: submitted by **9 Dec 05:30 IST** (2 h buffer). Devpost lets you edit until the deadline.

## 1. Checklist (all required unless marked)

- [ ] App uploaded with the final version (`npm run deploy`)
- [x] App listing link: `https://developers.reddit.com/apps/isle-of-maybe` (the app is registered and uploaded, not published; an earlier upload with the typo `sle-of-maybe` was renamed to `sle-of-maybe-old` and is unused)
- [ ] Demo post link: today's island post in r/IsleOfMaybe
- [x] Website live: https://isle-of-maybe.dualmindlab.tech, with Privacy at `/privacy` and Terms at `/terms` (these go in the app page's Website, Privacy policy and Terms fields, and in Devpost's "Try it out" links)
- [ ] Subreddit is **public** and has **fewer than 200 members** (check the count on 8 Dec)
- [ ] The judging subreddit is the **public r/IsleOfMaybe** (Harsh, 3 Dec). Put the exact app version (`npx devvit list installs`) and r/IsleOfMaybe in the Devpost form. Keep r/IsleOfMaybe_dev for testing only
- [ ] Journeys allowlisted (DAY-9): ask in r/devvit or the Devpost Discord for `isle-of-maybe` to be allowlisted. Playtest builds are always refused, so check the app page's analytics only after an `upload` and `install`
- [ ] Demo post opens and plays **logged out** in a private window, on phone and desktop
- [ ] `README.md` in the app root (§3)
- [ ] Text description on Devpost (§2)
- [ ] (optional) Public GitHub repo link
- [ ] (optional) Video under 60 s on YouTube, public (§5)
- [ ] (optional) Developer satisfaction survey (for the $200 Feedback award)
- [ ] (optional) Nominate a helpful person for the Devvit Helper award if someone helped on Discord/r/Devvit
- [ ] Note in the submission: built during the hackathon (new project)
- [ ] Do **not** publish the app. It's installed in r/IsleOfMaybe (the public judging sub, live since 4 Dec) and the two private test subs

## 2. Devpost text

**Current story: [`docs/devpost/STORY.md`](devpost/STORY.md)**, paste-ready, written around the GIF series in [`docs/assets/devpost/`](assets/devpost/) (gallery order and captions are in that file). The draft below is the earlier version, kept for reference.

### Earlier draft

**Devpost draft:** project 1323868, https://devpost.com/software/isle-of-maybe (DRAFT, 28 Nov). Filled: name, elevator pitch, the story below, built-with tags, the repo link, the cover as thumbnail, and all 8 gallery images with captions. Still empty, because they need Reddit: **Reddit username**, **developers.reddit.com app page**, **link to test post**. The ported-game answer is "No" (with N/A for the original-game link), but this page only saves once the three required fields are filled. Then tick the terms and press **Submit project** (Harsh).

**Tagline (≤ 200 chars, as entered):** A new 3D island every day. Follow a map a stranger drew from memory to their buried chest, then bury yours and chart it. Tomorrow, see how many sailors your map led to gold.

**Inspiration**
Treasure maps are the oldest user-generated content: one person draws, another trusts. Most daily games are you against a puzzle. We wanted a daily game where you play _for_ strangers: your map is somebody else's puzzle tomorrow. Reddit is the only place with enough strangers, every day, to make that work. (Small map-drawing jam games like Captain Peggles showed the loop is fun; we rebuilt it around a shared daily island and a whole community.)

**What it does**

- Every day there's a new 3D island, the same for everyone, under low mist that lifts where you walk. The map you follow, and the one you draw, are flat ink on paper: the gap between the real island and a remembered map is the game.
- You pick one of three maps drawn by other players (or the Old Captain's), then play as an explorer: walk and run freely (a floating stick on phones, WASD on desktop) and dig with three shovels.
- **Beat the tide:** every hunt has 150 seconds. The sea rises in three waves and swallows the low beach, quicksand traps the careless, thicket slows you and cliffs block the way. A stranger's map can send you the long way round.
- **The find is a moment:** the chest bursts out of the sand on a fountain of gold under a shaft of light, with "Buried by u/name" engraved on the lid.
- Then you bury your own chest, but only where you've been, and draw a map to it from memory with a small ink kit: landmark stamps, a dotted path and one X.
- An instant Ink check grades your map. Tomorrow's Dispatch tells you how many sailors found your chest.
- Chests far from landmarks pay more, to you and to whoever finds them, so the best players hide boldly and chart carefully.
- Good maps rise (players rate them True or Cursed) and their makers earn Cartographer tiers. You can share your chart as a comment and challenge friends with a link.
- **Only on Reddit:** your explorer's hat shows your flair rank; the dock sign says which redditor named the island; today's footsteps wear trodden paths into the grass, so by evening you can see where the whole subreddit walked; and other redditors hunting right now appear as lantern-lit ghosts with their u/name.
- **Every island looks new:** each day is one of six biomes (Tropical, Volcanic with black sand under a smoking peak, Autumn with falling leaves, Mangrove with mist on the water, Frost with snow and pines, Coral with a reef breaking the surface), all from the day's seed, so the feed never shows the same island twice in a row. The explorer has weight: it eases into a stride, swings round to turn, and kicks up sand, dust and splashes.
- Each weekday has a twist (Twins, Low tide, Thick jungle, Sea fog, Lantern night). A daily **crew goal** turns tomorrow into Lantern night when the community finds enough chests, and the top reply under the day's sticky **names tomorrow's island**.
- A coached Practice Cove (five steps, under a minute) teaches moving, running, the chart, the tide and digging; the chart editor coaches your first map, with a magnifier under your finger on phones. The Hall of Charts keeps the best maps of past days.
- The post itself says what the game is ("Follow a stranger's map to buried gold. Then bury yours.") over today's coastline. On a wide screen the map sits beside the island, so you read and walk at the same time. The result card ends with one optional invitation to join the crew.

**How we built it**
Devvit Web: React client, a three.js world built entirely in code (a sculpted height field, a wave shader that reads the real water depth for foam and colour, instanced swaying plants, an animated explorer, all lazy-loaded only in the game, with a Canvas 2D fallback for phones without WebGL and quality that steps itself down below 40 fps), SVG chart editor; Hono server; Redis for everything; the scheduler posts a new island at 00:00 UTC with a sticky comment for chart shares. The island is generated from a daily seed by shared TypeScript that runs on both client and server, so the server re-checks every step and dig on its own clock (how fast you could have run, whether the tide had already covered that sand): the chest's location never reaches your device until the hunt ends. Worn paths are aggregate counts shown only after three hunts; ghost positions are broadcast over realtime and never stored. Charts are structured data, not freehand images, which keeps them safe to show to strangers and lets the game grade them. Even the share image is drawn on the server (a small PNG encoder in plain TypeScript), so nobody can post an arbitrary picture through the app. We red-teamed our own server with break tests (parallel requests, crafted steps, scraping) and fixed five bugs before launch; an automated QA run and an accessibility scan (0 violations, fully keyboard-playable) gate every upload.

**Challenges**
Making free movement fair on a server that decides everything: the explorer moves smoothly, but every move becomes four-way tile steps with minimum times, and the tide is checked at the earliest moment each step could have happened. Making 3D smooth inside the Reddit app: no downloaded assets, one draw call per plant type, and adaptive quality. Making a two-part loop easy: we made you _use_ a stranger's map before you draw one, so you learn by doing. Making it fair: bury-where-you've-been, depth multipliers and the Ink check. Making it work with few players: Old Captain charts and a "fresh chart" slot that gives every new map exposure.

**Accomplishments**
(fill from real numbers: players, charts, finds, find rate, best chart)

**What we learned**
(fill)

**What's next**
Messages in a bottle that wash up on tomorrow's island, seasonal islands, and letting subreddits run their own archipelago.

**Built with:** devvit, devvit-web, react, typescript, three.js, webgl, hono, redis, canvas, svg, vite, tailwindcss, cloudflare-workers

## 3. App README.md (in the repo root, required)

The README is `README.md` in the repo root. It is the file judges open from GitHub, so it is kept there and not copied here (an older copy in this section had gone stale). It covers, in this order: the pitch and a hero GIF, an at-a-glance table, the game loop, GIFs and screens, how to play, the six biomes and the weekday weather, why it works on Reddit, how it is built, moderator notes, safety and privacy, an FAQ, support, development and credits.

Before submitting, check that it still says what the game does today: the free-moving 3D explorer, the 150-second tide, three shovels, six biomes, and the links to the live site (https://isle-of-maybe.dualmindlab.tech), the privacy policy and the terms.

## 4. Demo post set-up (8 Dec)

1. Make sure today's island post exists and has activity (charts, finds) from testers: at least 5 player charts every day from 7 to 16 Dec, so Pick shows Trusted and Fresh charts, not only the Old Captain (`docs/17-JUDGE-REDTEAM.md` J6). Link judges to **today's** post.
2. Set up r/IsleOfMaybe from `docs/18-SUBREDDIT-KIT.md` §3: description, banner and icon, rules, flair, welcome message and the pinned "How to play" post.
3. Upload the Devpost images in the order in [`docs/devpost/STORY.md`](devpost/STORY.md) (00 to 10, with its captions). The older gallery list in `docs/18-SUBREDDIT-KIT.md` §4 is retired.
4. Check member count < 200.

## 5. Optional video (≤ 60 s, phone screen recording)

| Time    | Shot                                                                                       | Voice-over / caption                                        |
| ------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| 0–5 s   | Feed scroll → stop on the Isle of Maybe post (pitch line and coastline visible) → Set sail | "Every day, a new island."                                  |
| 5–15 s  | Pick a stranger's chart → walk in fog                                                      | "Follow a map a stranger drew from memory."                 |
| 15–22 s | Dig → chest opens, gold                                                                    | "Three shovels. Find their chest."                          |
| 22–28 s | A miss reveal with the ink line                                                            | "…or find out how wrong their map was."                     |
| 28–40 s | Bury on a far tile (Deep ×3) → fade → place stamps, path, X                                | "Then bury yours and draw the way, from memory."            |
| 40–47 s | Ink check "Steady"                                                                         | "Get graded now…"                                           |
| 47–55 s | Next-day Dispatch: 14 tried, 9 found                                                       | "…and tomorrow, see how many sailors your map saved."       |
| 55–60 s | Title card                                                                                 | "Isle of Maybe. Bury it. Chart it. Trust a stranger's map." |

Record on a phone (the intended device). Lowest resolution for drafts, full quality for the final.

Film link (public on YouTube, 8 Dec): https://youtu.be/sLRKAzt3_8g. The kit holds two 16:9 cuts. The Devpost video field gets the 52 s short cut (SHIP-6.6, `python3 tools/video/rough_cut.py 16x9-short --final`), because the rule is under one minute and the find lands at about 25 s. The long cut (about 1:50, SHIP-6.4, `16x9-long`) goes on YouTube as "the full tour", and its link goes in the story and on the app page. The 9:16 49 s cut stays for social posts.

Rules for the video: under one minute (judges may stop at 60 s), showing the game running on the device it was built for (the Reddit app on a phone), public on YouTube or Vimeo. Record in r/IsleOfMaybe on 7–8 Dec with tester charts on the island, so Pick shows real players' maps. Skip the miss shot if time is tight; the find and the Dispatch matter more.

## 6. Form answers at a glance

| Field                      | Value                                                                                                                                                                         |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Project name               | Isle of Maybe                                                                                                                                                                 |
| Tagline                    | A new 3D island every day. Follow a map a stranger drew from memory to their buried chest, then bury yours and chart it. Tomorrow, see how many sailors your map led to gold. |
| App listing                | https://developers.reddit.com/apps/isle-of-maybe                                                                                                                              |
| Test subreddit             | r/IsleOfMaybe (public, under 200 members)                                                                                                                                     |
| Demo post                  | Today's island post in r/IsleOfMaybe (link judges to **today's**)                                                                                                             |
| Website                    | https://isle-of-maybe.dualmindlab.tech                                                                                                                                        |
| Privacy policy             | https://isle-of-maybe.dualmindlab.tech/privacy                                                                                                                                |
| Terms                      | https://isle-of-maybe.dualmindlab.tech/terms                                                                                                                                  |
| Repo                       | https://github.com/harshbhx/isle-of-maybe                                                                                                                                     |
| Category                   | Puzzle                                                                                                                                                                        |
| Ported game?               | No (N/A for the original-game link)                                                                                                                                           |
| Built during the hackathon | Yes, a new project                                                                                                                                                            |
| Video                      | Optional, under 60 s, public on YouTube (§5)                                                                                                                                  |
