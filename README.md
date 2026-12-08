![Isle of Maybe: a parchment chart drawn from memory lies over the real 3D island, with a dashed arrow from the chart's X to the sand and the words 'X marks the spot. Maybe.'](https://raw.githubusercontent.com/harshbhx/isle-of-maybe/main/docs/assets/readme/hero.jpg)

**[Play today's island](https://www.reddit.com/r/IsleOfMaybe/)** · [Watch the film](https://youtu.be/sLRKAzt3_8g) · [Website](https://isle-of-maybe.dualmindlab.tech) · [How it plays](#how-a-day-goes) · [How it's built](#the-server-decides) · [Press kit](https://github.com/harshbhx/isle-of-maybe/blob/main/brand/README.md)

[![CI status](https://github.com/harshbhx/isle-of-maybe/actions/workflows/ci.yaml/badge.svg)](https://github.com/harshbhx/isle-of-maybe/actions/workflows/ci.yaml) ![Licence: BSD-3-Clause](https://img.shields.io/badge/license-BSD--3--Clause-0A6468?labelColor=2B1D12) ![Devvit Web 0.15](https://img.shields.io/badge/Devvit%20Web-0.15-FF4500?labelColor=2B1D12)

[![Watch the Isle of Maybe film on YouTube: the chest bursts out of the sand in gold, with the words X marks the spot. Maybe.](https://raw.githubusercontent.com/harshbhx/isle-of-maybe/main/brand/video/kit/thumbnail-1280x720.png)](https://youtu.be/sLRKAzt3_8g)

A treasure map is only as good as the memory of whoever drew it. **Isle of Maybe** is a daily game built on that gap. Every day, every player gets the same new 3D island. You follow a map a stranger drew from memory, walk the real island before the tide comes in, and dig for their chest. Then you bury your own chest and draw the way to it. Tomorrow, you find out how many sailors your map led to gold.

It runs inside a Reddit post, and it was made for Reddit's Game of the Day Hackathon 2026.

| Walk the real island                                                                                                                                                     | Dig where the X means                                                                                                                                                | Draw yours from memory                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![The explorer runs through grass and rocks while the mist lifts around them](https://raw.githubusercontent.com/harshbhx/isle-of-maybe/main/docs/assets/readme/walk.gif) | ![A chest bursts out of the sand in a shaft of light and coins rain down](https://raw.githubusercontent.com/harshbhx/isle-of-maybe/main/docs/assets/readme/find.gif) | ![Landmark stamps, a dotted path from the dock and a red X are drawn on a parchment chart](https://raw.githubusercontent.com/harshbhx/isle-of-maybe/main/docs/assets/readme/chart.gif) |
| The mist lifts where you go                                                                                                                                              | Three shovels, one chest                                                                                                                                             | Stamps, a path and one X                                                                                                                                                               |

The real thing on Reddit's mobile website, from picking a map to tomorrow's island:

![Six phone screens from the game inside a Reddit post: pick a chart, hunt on the island, the reveal, bury your chest, chart it from memory, tomorrow's island. Filmed on Reddit's mobile website in a private test community.](https://raw.githubusercontent.com/harshbhx/isle-of-maybe/main/docs/assets/readme/reddit-screens.jpg)

## Today's island, live

[![Today's Isle of Maybe island: its coastline as an inked chart, with the day number and biome](https://isle-of-maybe.dualmindlab.tech/today.svg)](https://isle-of-maybe.dualmindlab.tech/atlas)

This card isn't a screenshot. The website's Worker draws it from the date with the game's own generator, so it changes by itself at 00:00 UTC. It shows the coastline only, never landmarks. Every island so far is in the [Atlas](https://isle-of-maybe.dualmindlab.tech/atlas), and the same facts are at [`/today.json`](https://isle-of-maybe.dualmindlab.tech/today.json).

**Spin an island right here on GitHub.** The [`islands/`](https://github.com/harshbhx/isle-of-maybe/tree/main/islands/) folder holds six showcase islands, one per biome. Each is a 3D model you can rotate ([tropical](https://github.com/harshbhx/isle-of-maybe/blob/main/islands/tropical.stl), [volcanic](https://github.com/harshbhx/isle-of-maybe/blob/main/islands/volcanic.stl), [frost](https://github.com/harshbhx/isle-of-maybe/blob/main/islands/frost.stl)) and a map charted at Null Island ([autumn](https://github.com/harshbhx/isle-of-maybe/blob/main/islands/autumn.geojson), [coral](https://github.com/harshbhx/isle-of-maybe/blob/main/islands/coral.geojson), [mangrove](https://github.com/harshbhx/isle-of-maybe/blob/main/islands/mangrove.geojson)). Their seeds are never a real day's, so they can't help a hunt.

## How a day goes

![A dotted treasure path through seven stops: a new island at 00:00 UTC, pick a map, hunt for 150 seconds with 3 shovels, the reveal, bury yours, chart it, and tomorrow's Dispatch](https://raw.githubusercontent.com/harshbhx/isle-of-maybe/main/docs/assets/readme/day.png)

1. **A new island.** At 00:00 UTC a post appears (the job re-checks hourly) with today's island: one seed, one of six biomes and a weekday twist, the same for everyone.
2. **Pick a map.** Three charts: a **Trusted** one that other sailors rated well, a **Fresh** one nobody has tried, and the **Old Captain's**.
3. **Hunt.** Walk and run freely (a thumbstick on phones, WASD on a computer). You have **150 seconds** before the sea climbs the beach in three waves, and **3 shovels**. Quicksand traps you, thicket slows you, and cliffs send you the long way round.
4. **The reveal.** The chest bursts open, or you see where it really was against the map's X, and why you missed. Rate the chart **True map** or **Cursed map**.
5. **Bury yours.** Only where you've walked. The farther from landmarks, the deeper, and deep chests pay three times as much, to you and to whoever finds them.
6. **Chart it.** From memory: up to 6 landmark stamps, a dotted path of up to 8 steps, one X. An **Ink check** grades the map on the spot.
7. **Tomorrow.** Your **Dispatch** says how many sailors tried your chart, how many found your chest, and the salvage gold that earned you.

You get 3 hunts a day and one chest. New here? **Practice Cove** teaches the whole thing in under a minute.

| The tide                                                                                                                                                            | Ghosts                                                                                                                                                                                     | The Ink check                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| ![The sea climbing a beach in the 3D island as the hunt clock runs down](https://raw.githubusercontent.com/harshbhx/isle-of-maybe/main/docs/assets/readme/tide.gif) | ![Other hunters glowing past as lanterns with test names while the explorer walks the island](https://raw.githubusercontent.com/harshbhx/isle-of-maybe/main/docs/assets/readme/ghosts.gif) | ![The Ink check grading a drawn chart on a phone](https://raw.githubusercontent.com/harshbhx/isle-of-maybe/main/docs/assets/readme/ink.gif) |
| 150 seconds, then the sea climbs                                                                                                                                    | Other hunters glow past (made-up test names)                                                                                                                                               | Your map is graded on the spot                                                                                                              |

_Tide and ghosts are captured from the game build; the Ink check is filmed on Reddit's mobile website._

## An island full of people

Most daily games are you against a puzzle. This one is you against a stranger's memory, and tomorrow your memory is somebody else's puzzle. Reddit has enough strangers, every day, to make that work.

| You see                | Because                                                                                                                                 |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **Lantern-lit ghosts** | Other redditors hunting right now walk past with their u/name. Tap "Ghosts: on" to hide you both ways.                                  |
| **Worn paths**         | Today's footsteps wear trails into the grass, once three or more hunts have crossed a spot. By evening you can see where everyone went. |
| **Your hat**           | It shows your flair rank. Cartographer tiers run from Deckhand to Legend of the Isles, earned by maps that lead people to gold.         |
| **A named island**     | The top reply under each day's sticky names tomorrow's island, and the dock sign carries the name.                                      |
| **The crew goal**      | When the community finds enough chests in a day, tomorrow becomes Lantern night.                                                        |
| **The Hall of Charts** | The best maps of past days, kept.                                                                                                       |

![The six biomes: tropical, volcanic, autumn, mangrove, frost and coral islands](https://raw.githubusercontent.com/harshbhx/isle-of-maybe/main/brand/biomes/isle-of-maybe-six-biomes.webp)

Every island is one of six biomes, and every weekday has its own weather: **Twins** on Tuesday (some landmarks have a double), **Low tide** on Wednesday (a bigger island), **Thick jungle** on Thursday, **Sea fog** on Friday and **Lantern night** on Saturday.

## The server decides

![Three cards. Your phone: the explorer moves freely and every move becomes a four-way tile step. The wire: only steps and digs, never the chest. The server: it re-walks every step with its minimum time, checks the tide, and keeps the chest until the hunt ends.](https://raw.githubusercontent.com/harshbhx/isle-of-maybe/main/docs/assets/readme/server.png)

A treasure game is only fun if nobody can read the answer off the network. So:

- **One seed, two places.** The island comes from the day's seed through pure TypeScript in [`src/shared`](https://github.com/harshbhx/isle-of-maybe/tree/main/src/shared). The server and every phone build the same island, and a posted day is never regenerated.
- **Replayed, not trusted.** The client sends steps, in order, as four-way tiles. The server re-walks each one, enforces the time it takes (running, quicksand, thicket), and checks the tide at the earliest moment you could have been there.
- **The chest stays home.** No response carries a chest's position or an author's id until your hunt ends. The attack battery in this repo scans every response for them.
- **Nothing to type.** Charts are structured data (fixed stamps, a snapped path, one X), so they're safe to show strangers and the game can grade them. There's no free text or drawing anywhere. Even the share image is drawn on the server.

![Architecture: a splash and an expanded game in the Reddit post talk to a Hono server on Devvit, which keeps state in Redis, posts through the Reddit API, sends ghosts over Realtime and runs the daily job from the scheduler. The src/shared rules run on both sides, and the website Worker uses the same island generator.](https://raw.githubusercontent.com/harshbhx/isle-of-maybe/main/docs/assets/readme/architecture.png)

### Built with

| Piece        | What                                                                                                                                                     |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Platform** | Devvit Web 0.15: a tiny inline splash in the feed, an expanded game, a Hono server, Redis (every key has a TTL), a scheduler and a mod menu              |
| **World**    | three.js, built entirely in code: a sculpted height field, a wave shader that reads the real water depth, instanced swaying plants, an animated explorer |
| **Fallback** | A Canvas 2D island for phones without WebGL; adaptive quality steps the 3D world down below 40 fps                                                       |
| **Client**   | React 19, TypeScript (strict), Tailwind 4, Vite; an SVG chart editor                                                                                     |

### How it was tested

![Four cards: 58 attacks on our own server, 13 red-team passes with 72 findings, 263 tests all passing, 272 requirements](https://raw.githubusercontent.com/harshbhx/isle-of-maybe/main/docs/assets/readme/proof.png)

| Check                                                                                                                            | Result                                                                                      |
| -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Unit tests, each named by its requirement ID                                                                                     | 263 passing                                                                                 |
| [`tools/preview/qa.py`](https://github.com/harshbhx/isle-of-maybe/blob/main/tools/preview/qa.py): the QA matrix in a browser     | 23 of 23 checks pass                                                                        |
| [`tools/qa/attack_api.py`](https://github.com/harshbhx/isle-of-maybe/blob/main/tools/qa/attack_api.py): 58 attacks on the server | All refused: teleports, replays, races, parallel digs, oversized and malformed input, leaks |
| [`tools/qa/walkthrough.py`](https://github.com/harshbhx/isle-of-maybe/blob/main/tools/qa/walkthrough.py): the whole loop         | Phone and desktop, no console errors                                                        |
| [`tools/qa/a11y.py`](https://github.com/harshbhx/isle-of-maybe/blob/main/tools/qa/a11y.py): axe-core on every screen             | 0 violations; the whole loop plays by keyboard                                              |
| [`tools/qa/splash_contrast.py`](https://github.com/harshbhx/isle-of-maybe/blob/main/tools/qa/splash_contrast.py)                 | Every line of the feed splash at 4.5:1 or better over the island art                        |
| [Judge red team](https://github.com/harshbhx/isle-of-maybe/blob/main/docs/17-JUDGE-REDTEAM.md)                                   | 13 passes, 72 findings, fixed with a spec, a test and a pull request (one kept on purpose)  |

Everything is spec-driven: 274 numbered requirements in [`specs/`](https://github.com/harshbhx/isle-of-maybe/blob/main/specs/README.md). Every change is a spec, then an issue, then a pull request that names its requirement IDs.

## For moderators

- Install the app in your subreddit. A new island post appears every day at 00:00 UTC (the job re-checks hourly), with a sticky comment for chart shares and island names. If you delete a day's post, the app doesn't post it again on its own; use **Post today's island**.
- Mod menu: **Post today's island** (if a post is missing), **Review reported charts** (restore or delete), **Stats** (players, charts, find rate and return rates for the last 7 days), **Re-run daily job**, **Reset my progress** (on an island post: clears your own day there so you can play it again; a replay adds nothing to boards or totals).
- App setting: **Crew goal** (finds per day that earn the next day a Lantern night; default 50).
- The app sets each player's user flair to their cartographer tier when they reach a new one.
- A chart with 3 reports is hidden until a moderator reviews it. Restoring it stops the same people hiding it again.
- Island names from replies must be 3 to 24 letters, pass a banned-word list and must not have been removed. Remove a reply to stop it from winning.

## Safety and privacy

- Charts are fixed stamps, a snapped path, one X and an optional phrase from a fixed list. Every chart shows its author.
- Sharing a chart as a comment, challenging a friend and joining the crew are optional and always ask first. The game never posts as you on its own.
- All player content expires after 30 days. You can delete your own chart at any time, from the result card or your Dispatch.
- Ghosts show your username and tile to others on the same island while you hunt; tapping "Ghosts: on" turns them off both ways. Worn paths are counts only.
- No ads, trackers or third-party analytics, and no outside requests. The game tells Reddit's own Games tab when a sitting starts and how it ends (no names or positions). Full details: [Privacy Policy](https://github.com/harshbhx/isle-of-maybe/blob/main/PRIVACY.md) · [Terms of Use](https://github.com/harshbhx/isle-of-maybe/blob/main/TERMS.md).

## Run it yourself

```bash
nvm use                                # Node 24 (see .nvmrc)
npm install
npm run build && npm run preview:local # the real API on an in-memory store at localhost:5180
npm run test:unit                      # unit tests
npm run qa                             # QA matrix and break tests against the preview
npm run atlas                          # the next 30 islands, for reviewing seeds
npm run dev                            # devvit playtest (needs a Devvit login and a dev subreddit)
npm run deploy                         # type check + lint + upload
```

| Folder   | What's there                                                                                                                                    |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/`   | `client/` (React and three.js), `server/` (Hono on Devvit), `shared/` (pure, deterministic rules used by both)                                  |
| `specs/` | Requirements, design and tasks for every feature                                                                                                |
| `docs/`  | Product, design, architecture, QA, decisions and the [Devpost story](https://github.com/harshbhx/isle-of-maybe/blob/main/docs/devpost/STORY.md) |
| `brand/` | Logos, icons, glyphs, banners, GIFs and clips ([guide](https://github.com/harshbhx/isle-of-maybe/blob/main/brand/README.md))                    |
| `site/`  | The website, plain files served by Cloudflare                                                                                                   |
| `tools/` | The preview server, QA tools, and the generators for every asset in this README (`tools/assets/readme`)                                         |

How the work is done: [`AGENTS.md`](https://github.com/harshbhx/isle-of-maybe/blob/main/AGENTS.md) and [`specs/README.md`](https://github.com/harshbhx/isle-of-maybe/blob/main/specs/README.md).

## Support

Questions, bugs or a data request: send modmail to **r/IsleOfMaybe**, or [open an issue](https://github.com/harshbhx/isle-of-maybe/issues).

## Credits

Fonts: Fraunces, Bricolage Grotesque and IM Fell English SC (SIL Open Font License), bundled with the app. Inspired by small map-drawing games such as _Captain Peggles: That Man's Chest_. Built from Reddit's Devvit React template (BSD-3-Clause). Game code, art and writing made for this hackathon by Harsh Bhanushali.
