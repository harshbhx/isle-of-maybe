<p align="center">
  <img src="brand/logo/lockup/isle-of-maybe-lockup-horizontal-on-light.svg" width="420" alt="Isle of Maybe">
</p>

<h3 align="center">Bury it. Chart it. Trust a stranger's map.</h3>

<p align="center">
  A daily 3D treasure-map game that lives inside a Reddit post.<br>
  Built for Reddit's Game of the Day Hackathon 2026.
</p>

<p align="center">
  <a href="https://github.com/harshbhx/isle-of-maybe/actions/workflows/ci.yaml"><img src="https://github.com/harshbhx/isle-of-maybe/actions/workflows/ci.yaml/badge.svg" alt="CI status"></a>
  <img src="https://img.shields.io/badge/license-BSD--3--Clause-0A6468?labelColor=2B1D12" alt="Licence: BSD-3-Clause">
  <img src="https://img.shields.io/badge/Devvit%20Web-0.15-FF4500?labelColor=2B1D12" alt="Devvit Web 0.15">
</p>

<p align="center">
  <a href="https://www.reddit.com/r/IsleOfMaybe/"><b>Play on r/IsleOfMaybe</b></a> ·
  <a href="https://isle-of-maybe.dualmindlab.tech">Website</a> ·
  <a href="#how-to-play">How to play</a> ·
  <a href="#under-the-hood">Under the hood</a> ·
  <a href="brand/README.md">Press kit</a>
</p>

<p align="center">
  <img src="brand/gifs/isle-of-maybe-find-the-chest.gif" width="720" alt="The explorer cheers as a found chest bursts open, coins flying, the burier's name on its plaque">
</p>

Every day there's a new 3D island, the same for everyone. You follow a map another player drew **from memory** to find their buried chest before the tide comes in. Then you bury your own and draw a map for the next sailor. Tomorrow, you find out how many sailors your map led to gold.

## At a glance

|                      |                                                                                        |
| -------------------- | -------------------------------------------------------------------------------------- |
| **One island a day** | The same 3D island for everyone, in one of six biomes, posted at 00:00 UTC             |
| **150 seconds**      | Beat the tide before the sea floods the beach in three waves                           |
| **3 shovels**        | Dig where you think a stranger's X means                                               |
| **1 chest a day**    | Bury yours, draw the map from memory, and see tomorrow how many sailors it led to gold |
| **No typing**        | Charts are fixed stamps, a snapped path and one X. No free text, no ads, no trackers   |

## The loop

```mermaid
flowchart LR
  A["New island<br>00:00 UTC"] --> B["Pick a<br>stranger's chart"]
  B --> C["Hunt: walk,<br>beat the tide, dig"]
  C --> D["Reveal: the X<br>vs the real chest"]
  D --> E["Bury<br>your chest"]
  E --> F["Chart it<br>from memory"]
  F --> G["Ink check"]
  G --> H["Tomorrow's<br>Dispatch"]
  H --> A
```

Trust is the game. A chart is only as good as its author's memory and honesty, so every chart shows who drew it, players rate it **True map** or **Cursed map**, and the best charts rise to **Trusted**.

## See it in motion

<table align="center">
  <tr>
    <td align="center"><img src="brand/gifs/isle-of-maybe-onboarding.gif" width="330" alt="Practice Cove coaching a first-time player: walk, read the chart, meet the tide, then dig"><br><sub><b>Learn it in 60 seconds</b><br>Practice Cove coaches you step by step</sub></td>
    <td align="center"><img src="brand/gifs/isle-of-maybe-tide-timelapse.gif" width="330" alt="A time-lapse of one hunt: the water rises up the dock as the clock counts down"><br><sub><b>The tide is coming in</b><br>A whole hunt in a few seconds</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="brand/gifs/isle-of-maybe-draw-a-chart.gif" width="330" alt="Stamping landmarks, drawing a dotted path and marking the X"><br><sub><b>Draw a chart</b><br>Stamps, a path and one X</sub></td>
    <td align="center"><img src="brand/gifs/isle-of-maybe-biomes-tour.gif" width="330" alt="A tour of the six daily biomes"><br><sub><b>Six biomes</b><br>Every day looks a little different</sub></td>
  </tr>
</table>

<p align="center">
  <img src="docs/img/screens/04-pick.png" width="170" alt="Pick a chart drawn by a stranger">
  <img src="docs/img/screens/05-hunt.png" width="170" alt="Walk the 3D island as the explorer, before the tide comes in, and dig">
  <img src="docs/img/screens/06-reveal.png" width="170" alt="See the chart's X against the real chest">
  <img src="docs/img/screens/08-chart.png" width="170" alt="Draw your own chart from memory">
</p>

## How to play

1. Tap **Set sail** on today's island post. First time? **Practice Cove** coaches you in five quick steps (you can skip it).
2. Pick a chart: **Trusted** (rated well by other sailors), **Fresh** (nobody has tried it yet), or the **Old Captain's**.
3. You're the explorer. **Walk and run**: on a phone, put your thumb anywhere on the left and drag (push far to run); on a computer, WASD or the arrows, Shift to run, or click where you want to go. The mist lifts where you walk. Open the chart any time (M).
4. **Beat the tide**: you have 150 seconds before the sea floods the low beach in three waves. Watch for quicksand (it traps you for a moment) and thicket (it slows you down); cliffs and jungle block the way. You have **3 shovels**: dig (Space) where you think the X means.
5. See the chest burst open (or where it really was), engraved with who buried it, against the map's X, then rate the chart **True map** or **Cursed map**.
6. **Bury your chest** on a spot you've walked near. Far from landmarks is **Deep**, which pays three times as much to you and to whoever finds it.
7. **Draw your chart from memory**: up to 6 landmark stamps, a dotted path of up to 8 steps, one X, and if you like, one margin note from a fixed list ("Count your steps.").
8. Get your **Ink check** right away. Tomorrow your **Dispatch** tells you how many sailors tried your chart, how many found your chest, and the salvage gold you earned.

You can hunt up to 3 charts a day and bury one chest. Streaks, gold boards, the **Hall of Charts** and Cartographer tiers (Deckhand to Legend of the Isles) reward coming back and drawing honest maps.

### Six biomes

Each day's island is one of six biomes: Tropical, Volcanic (black sand, a smoking peak), Autumn, Mangrove, Frost or Coral (a reef offshore).

<p align="center"><img src="brand/biomes/isle-of-maybe-six-biomes.webp" width="720" alt="The six biomes: tropical, volcanic, autumn, mangrove, frost and coral islands"></p>

### Weekday weather

| Day | Modifier      | What changes                            |
| --- | ------------- | --------------------------------------- |
| Mon | Clear skies   | A plain day                             |
| Tue | Twins         | Some landmarks have a double            |
| Wed | Low tide      | A bigger island                         |
| Thu | Thick jungle  | Dense growth                            |
| Fri | Sea fog       | You see less                            |
| Sat | Lantern night | Landmarks near you glow through the fog |

When the community finds enough chests in a day (the **crew goal**), tomorrow becomes Lantern night as a reward. The top reply under each day's sticky comment **names tomorrow's island**.

## Made for Reddit

The game is built around strangers, not around you.

| Where                | What you see                                                                                                                                                              |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Strangers' maps**  | Every chart on today's island was drawn by a redditor. You trust one, you rate it, you see who made it.                                                                   |
| **Your flair**       | Your hat shows your flair rank. Cartographer tiers run from Deckhand to Legend of the Isles.                                                                              |
| **The crew**         | A shared crew goal turns tomorrow into Lantern night. The top reply under the sticky names tomorrow's island, and the dock sign carries that name.                        |
| **Ghosts and paths** | Other redditors hunting right now walk past as lantern-lit ghosts (you can hide them). Today's footsteps wear paths into the grass once three or more hunts cross a spot. |
| **Comments**         | Sharing a chart or challenging a friend is optional, always asks first, and posts as a comment under the sticky.                                                          |

## Under the hood

```mermaid
flowchart TB
  subgraph Client["Client, inside the Reddit post"]
    SPLASH["splash.html: inline, tiny, no canvas"]
    GAME["game.html: React + three.js, 2D fallback"]
  end
  subgraph Server["Server: Hono on Devvit"]
    API["/api routes: every step and dig is re-checked"]
    JOB["Daily job, menus and triggers"]
  end
  REDIS[("Redis, every key has a TTL")]
  SHARED[["shared/: pure, deterministic rules"]]
  SPLASH --> GAME
  GAME --> API
  API --> REDIS
  JOB --> REDIS
  GAME -.-> SHARED
  API -.-> SHARED
```

| Piece        | What it is                                                                                                                                                           |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Stack**    | Devvit Web 0.15, TypeScript (strict), React 19, three.js, Hono, Vite 8, Tailwind 4, Node 24                                                                          |
| **Platform** | An inline splash that opens an expanded game, a Hono server, Redis, a scheduler and a mod menu                                                                       |
| **Island**   | A seeded generator in `src/shared`. The same seed gives the same island on the server and on every device, and a posted day is never regenerated                     |
| **Renderer** | three.js for the 3D island, loaded only in the game, with a Canvas 2D fallback where there is no WebGL. Adaptive quality steps the world down on slow GPUs           |
| **Trust**    | The server decides everything. The chest's position never reaches a device before the hunt ends, and every step, dig and bury is replayed on the server              |
| **Charts**   | Fixed stamps, a snapped path and one X. No free text, no freehand drawing                                                                                            |
| **Quality**  | 182 unit tests named by requirement ID, 21 automated QA checks (a headless-Chrome playthrough, break tests and both renderers), and an axe-core scan of every screen |
| **Specs**    | 195 numbered requirements in `specs/`. Every change is a spec, then an issue, then a pull request that names its requirement IDs                                     |

<details>
<summary><b>For moderators</b></summary>

- Install the app in your subreddit. A new island post appears every day at 00:00 UTC with a sticky comment for chart shares and island names.
- Mod menu: **Post today's island** (if a post is missing), **Review reported charts** (restore or delete), **Stats** (players, charts, find rate and return rates for the last 7 days), **Re-run daily job**.
- App setting: **Crew goal** (finds per day that earn the next day a Lantern night; default 50).
- Players can report charts. A chart with 3 reports is hidden until a moderator reviews it; restoring it stops the same people hiding it again.
- Island names from replies must be 3 to 24 letters, pass a banned-word list and must not have been removed. Remove a reply to stop it from winning.

</details>

<details>
<summary><b>Safety and privacy</b></summary>

- Charts are made only of fixed stamps, a snapped path, one X and an optional phrase from a fixed list. There is no free text or drawing anywhere in the game, and every chart shows its author.
- The server decides everything: it replays every step and dig, and the chest's position never reaches a player's device before their hunt ends.
- Sharing a chart as a comment or challenging a friend is optional and always asks first. The share image is drawn by the server from the stored chart.
- All player content expires after 30 days. Deleting an island post removes its charts; deleting a shared comment unlinks it.
- You can delete your own chart at any time ("Delete my chart" on the result card or in your Dispatch).
- Ghosts show your username and tile to others on the same island while you hunt; "Ghosts: off" stops both seeing and being seen. Worn paths are counts only, shown after 3+ hunts.
- No analytics, ads, trackers or outside requests. Full details: **[Privacy Policy](PRIVACY.md)** · **[Terms of Use](TERMS.md)**.

</details>

<details>
<summary><b>FAQ</b></summary>

**Do I have to type anything?** No. Charts are made only of stamps, a snapped path and one X, plus an optional margin note picked from a fixed list. Nothing in the game takes free text.

**Can I cheat by looking at the network for the chest?** No. The server never sends the chest's position to your device before your hunt ends, and it replays every step and dig before it accepts them.

**What if my phone has no WebGL?** The 2D island takes over: the same game, tile by tile, with the timer, flooded tiles and quicksand drawn too.

**Does the game post anything as me?** Never on its own. Sharing a chart as a comment, challenging a friend and joining the crew all ask first.

**How long do charts last?** All player content expires after 30 days. You can delete your own chart at any time.

**How often can I play?** Up to 3 hunts a day and one buried chest. A new island arrives at 00:00 UTC.

</details>

## Support

Questions, bugs or a data request: send modmail to **r/IsleOfMaybe**, or open an issue at https://github.com/harshbhx/isle-of-maybe/issues.

## Development

```bash
nvm use            # Node 24 (see .nvmrc)
npm install
npm run login      # Devvit login (once)
npm run dev        # playtest in r/IsleOfMaybe_dev
npm run test:unit  # tests
npm run build && npm run preview:local   # the real API on an in-memory store at localhost:5180
npm run qa         # automated QA matrix and break tests against the preview (PORT=5190 npm run qa runs beside a preview)
npm run atlas      # the next 30 islands, for reviewing seeds
npm run deploy     # type check + lint + upload
```

| Folder   | What's there                                                                                                             |
| -------- | ------------------------------------------------------------------------------------------------------------------------ |
| `src/`   | The game: `client/` (React and three.js), `server/` (Hono on Devvit), `shared/` (pure, deterministic rules used by both) |
| `specs/` | Requirements, design and tasks for every feature. Every PR names its requirement IDs                                     |
| `docs/`  | Product, design, architecture, QA, decisions, the Devpost story                                                          |
| `brand/` | Every logo, icon, glyph, banner, GIF, screen and clip ([guide](brand/README.md))                                         |
| `site/`  | The website, plain files served by Cloudflare ([how to deploy](docs/SITE.md))                                            |
| `tools/` | Preview server and QA, asset, brand and site generators                                                                  |

How we work: [`AGENTS.md`](AGENTS.md) and [`specs/README.md`](specs/README.md) (spec → issue → PR → merge). Product, design, architecture and QA: [`docs/`](docs/README.md).

## Credits

Fonts: Fraunces, Bricolage Grotesque and IM Fell English SC (SIL Open Font License), bundled with the app. Inspired by small map-drawing games such as _Captain Peggles: That Man's Chest_. Built from Reddit's Devvit React template (BSD-3-Clause). Game code, art and writing made for this hackathon by Harsh Bhanushali.
