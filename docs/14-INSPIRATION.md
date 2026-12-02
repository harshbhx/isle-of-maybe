# 14 — What past winners teach us (and what we took)

Reviewed 28 Nov 2026: the hackathon Resources page and every gallery it links to, the Featuring guide and in-app catalog docs in Reddit's docs repo, and three games outside Reddit whose async, stranger-to-stranger and sharing designs are closest to ours (Dark Souls/Elden Ring messages, Death Stranding, Wordle).

## What we looked at
| Source | Winners / examples | Pattern |
|---|---|---|
| Games and Puzzles 2024 (redditgamesandpuzzles.devpost.com) | Emoji Charades, Pixel Together, Laddergram, **Daily Dungeon** (top comment picks the character's next action), Suspicious Skyscraper, Story Stitch, 575 (daily haiku from the day's words) | Comments and votes *are* the game; tiny daily ritual |
| Community Games 2025 (communitygames2025.devpost.com) | Tower Race (steal a tower's core), PixelSandbox, HexIsles, Don't Kill The Fish | Massively shared state, ownership, stealing |
| Daily Games Feb 2026 (redditdailygames2026.devpost.com) | BridgeDit (3D bridges + shared levels), Sneakle, SerpenTiles, Fully Packed, Quipit, Spectrum 6, Just Golf It | One clean original mechanic, polished, daily |
| Games with a Hook Jul 2026 (redditgameswithahook.devpost.com) | **Reddictionary** ("Reddit writes the dictionary": comment submissions + upvotes → permanent entries; won Best Use of Retention Mechanics), **Delta-V Racing** (race other players' ghosts on player-made tracks; tracks for future days are visible but locked), Sketchy Solutions, Guess By, Gradient Descent, Hearthvale, Cattack! | Players make the content; a visible reason to return tomorrow |
| Dark Souls / Elden Ring messages (outside Reddit) | Strangers leave notes built only from fixed templates and a word list; readers rate them and good notes reward their author. Trolling ("amazing chest ahead") became part of the fun | Limited vocabulary is safe *and* expressive; rating the helper rewards them |
| Death Stranding "Likes" (outside Reddit) | You never meet other players, but you use what they built, and you log in to a pile of Likes your structures earned while you were away | The next-day payoff is the emotional hook |
| Wordle (outside Reddit) | The spoiler-free emoji grid turned every player into a sharer; the share showed the *story* of a game without the answer | Share the journey, never the solution |
| Featuring guide (`guides/launch/feature-guide.mdx`) | Requirements: custom first screen, clean on mobile + desktop, self-explanatory, no inline scrolling, in-app catalog assets. Reddit watches CTR, **day-1 and day-3 retention**, dwell time | Judges are the same team that features games |
| In-app catalog (`guides/launch/in-app-assets.md`) | App icon, featuring asset, tile image, short description, tile tagline, category | We need these for featuring later and they double as presentation art |

## What we took (now in the specs)
| # | Idea | From | Where | Priority |
|---|---|---|---|---|
| I1 | **Comments shape tomorrow:** the top-voted reply under the day's "Name tomorrow's island" sticky becomes tomorrow's island name, credited "named by u/…" (filtered and length-limited; falls back to the generated name) | Daily Dungeon, Reddictionary | `specs/04-daily-cycle` DAY-6 | P1 |
| I2 | **Tomorrow's coastline teaser** on the result card (shape only, locked) | Delta-V daily unlocks | DAY-7 | P1 |
| I3 | **Practice Cove** tutorial island on first visit: a short scripted hunt with a perfect Old Captain chart, so the first real hunt isn't the tutorial | Delta-V tutorial tracks; Featuring "self-explanatory" | `specs/06-client-shell` UI-9 | P0 |
| I4 | **Cursed Map of the Day** in the Hall of Charts: the most-missed chart with ≥ 5 attempts (funny, an inside joke) | "Create inside jokes" brief | COM-4.4 | P1 |
| I5 | **Crew goal:** a daily community target ("Find 50 chests today"). If met, tomorrow is Lantern night | Pixel Together, Hearthvale | DAY-8 | P2 |
| I6 | **Featuring readiness:** in-app catalog assets (icon, featuring asset, tile, tagline, category = Puzzle) and a custom first screen | Featuring guide | `specs/07-launch` SHIP-5 | P1 |
| I7 | Measure **day-1 and day-3 return** of testers and report it on Devpost | Featuring metrics | SHIP-3 | P1 |
| I8 | **Margin note:** one optional phrase on a chart from a fixed list ("Trust the palms", "Not the skull rock", "Count your steps", "Dig twice", "Mind the twin"…). Expressive, funny, trollable, and still limited expression | Dark Souls / Elden Ring messages | CHART-2.7 | P1 |
| I9 | **Spoiler-free result line** for sharing, Wordle-style: `Isle of Maybe · Day 12 · ⛏️⛏️💰 · Deep ●●● · Ink: Steady` (never coordinates) | Wordle share grid | COM-2.6 | P1 |
| I10 | The Dispatch opens with what strangers gave you while you were away (finds, 🧭 votes, salvage) before anything else | Death Stranding Likes | DAY-5.1 (already) | P0 |

## What we did not take
- AI-generated content (Never Ending Reddit style): Reddit warns against AI slop; our content is people.
- Real-time multiplayer (JetOni, Tower Race live): our demo sub is small; async is safer.
- Collaborative stories: on Reddit's overdone list.

## Round 3 (29 Nov): past Reddit winners and the realism pass
The Reddit × Phaser "Games with a Hook" hackathon (summer 2026) drew 700+ games. Its write-up of the winners gives these lessons, and what we did about each:

| Lesson from the winners | Who | What we did |
|---|---|---|
| Something new every day is what brings people back, and also what puts the game in front of new players | Cattack! (daily packs), Delta-V (track unlocks), Hearthvale (weather changes overnight) | Six seeded **biomes** on top of the weekday weather, so every island looks new from the feed (ADV-10) |
| Each place should look different | Hearthvale ("each village looks different") | Biome palettes, plants, sea and ambient touches (ADV-10.2) |
| Players share a map, and anyone nearby joins in | Myndrot (world boss on a shared map) | Live **ghosts** of other hunters, and worn paths (ADV-6), already shipped |
| Racing other players' recordings, with a loop that shows builders whether anyone beat their circuit | Delta-V | The **Dispatch** tells mapmakers who found their chest; the Hall of Charts (already shipped) |
| Rich, living art (about 470,000 animated grass blades) | Myndrot | Swaying flora, smoke, snow, leaves, mist, a reef, footfall puffs (ADV-10, ADV-11) |
| Design for a 30-second session on a phone, with no prior knowledge | All | Practice Cove coach, one hint at a time, the isle title card |
| Retention hooks work better shown than explained | Hearthvale | Crew goal bar, streaks and the Dispatch are shown, not described |

### Realism and smoothness red team (ADV-11)
| Finding | Why it matters | Fix |
|---|---|---|
| The explorer turned instantly to any new direction | Feels robotic, especially on a keyboard (W then D snaps 90°) | Turns along the shortest arc (ADV-11.1) |
| Full speed on the first frame, a dead stop on release | No sense of weight | About 0.12 s of easing in and out (ADV-11.1) |
| Camera smoothing was a fixed amount per frame | Stiffer on 120 Hz phones, laggier on slow ones | Smoothing by elapsed time (ADV-11.2) |
| Feet made no mark on the world | Running over sand or wading looked weightless | Sand and dust puffs and splash rings from a pooled set (ADV-11.3) |
| The dig puff built new meshes every frame | Garbage collection hitches on low-end phones | Left as is: it lasts 300 ms per dig. Noted for later |


## Round 4 (1 Dec): more references, and what we took

| Source | What it says | What we did |
|---|---|---|
| Reddit's community-games guide (docs, best practices) | Subscribers see new posts in their feed, which brings them back; design for the feed with an eye-catching first screen and one clear call to action; align rewards with quality | Already: "Join the crew" line, the splash with one Set sail button. New: the splash background changes with the day's biome (DAY-3.6), so each day's post looks new in the feed |
| Reddit's push-notification beta | Opt-in only, every message pre-approved, and aimed at established games with traction | Not for us yet; streaks, the Dispatch and the subscribe line carry the daily return |
| Facebook Instant Games best practices | Players should do something meaningful within 3–5 seconds; teach through play, not text | Already: Practice Cove is one tap away and teaches by doing |
| Cascade, Trapline, Delta-V (Reddit hackathon entries with ghosts) | Every run becomes something the next player sees; when someone beats you, they become the ghost | Already: live ghosts and worn paths. New: your own walked trail on the reveal (HUNT-4.6), so a miss tells its story |
| Cattack! interview (Games with a Hook winner) | "Every retention hook worked better shown than explained" | The leaderboards now say in one line what each board ranks, under a visible title, with a podium |

## Round 5 (1 Dec): every past Reddit hackathon, checked against Isle of Maybe

We went back through each Reddit developer hackathon we could find (Hack Reddit 2025, Fun & Games with Devvit Web, the Kiro Community Games Challenge, the Daily Games Hackathon 2026 and Games with a Hook 2026) and their winners' write-ups. Our judging criteria (Delightful UX, Polish, Reddit-y, Daily Content) are the same family as theirs.

| What the briefs and winners show | Where it comes from | Isle of Maybe |
|---|---|---|
| "The best games get people talking and sharing in the comments" | Daily Games Hackathon brief | **New:** a shared chart's comment opens with your result for the day (COM-2.9), so the replies under the sticky read as a scoreboard as well as a map gallery. The island-naming replies and the crew goal already live in the comments |
| Judges should understand everything by playing one example post; the app should be as close to publishable as possible | Daily Games rules; Kiro challenge ("custom splash, responsive design") | Practice Cove, a custom splash per biome, 360 px to desktop. The checklist in `09-SUBMISSION.md` links one example post from the public subreddit |
| A level builder for players drove the biggest winner's growth after the event, alongside mobile-first design, launching early and cosmetics | Chook, then Honk (Hack Reddit 2025) | Charts are the level builder; the hat shows your flair rank; the community is seeded from 5 Dec |
| Player-made content wins categories: one person makes, many play | Oneline (UGC prize), Tile Slide, Grudgeball | Every chart is a puzzle for strangers; the Dispatch and salvage gold give mapmakers a reason to come back |
| Daily freshness, by content and not just by date | Hexaword (daily prize), Hearthvale, Cattack! | A new seeded island, biome and weekday twist every day; the feed never repeats an island |
| What Reddit said it doesn't want: obvious AI slop, games about Reddit itself (karma, Snoo), a fishing game for "hook" | Games with a Hook brief | No AI anywhere at runtime, no Snoo or karma, original glyphs |
| The splash in Devvit Web is a light page, and the game proper opens expanded | r/Devvit discussion of OneLineGame's splash | Hard rule 2: inline is a splash only; it shows live numbers and one button |

**Still open, and for Harsh to decide** (they change what a judge sees first, so they are not ours to change alone):
- The post title is "Isle of Maybe · Day N — Island". A title that says what to do (for example "Day N: find a stranger's chest on Island") could do more in the feed.
- Seeding: winners that grew had real players on day one. Testers posting 5 or more charts a day from 7 Dec matters more than any feature left.


## Round 6 (3 Dec): Reddit's "build a daily game" session (Devpost, 1 Dec)

Notes in our own words from the 47-minute session with Reddit's developer relations team, and what each point changed.

| What they said | What we did |
|---|---|
| Judged on the playtest build in the subreddit named on Devpost; CLI-made `_dev` subreddits are reachable by admins, public subreddits are fine too | Judging subreddit is the public r/IsleOfMaybe; the version and subreddit go in the Devpost form (`09-SUBMISSION.md`) |
| Journeys feed the Games tab ("completed", streaks) and the app's analytics; `appReady` lets Reddit spot slow loads | DAY-9: journey telemetry through Reddit's own router, with a clean console and no personal data (#305). Needs Reddit to allowlist the app |
| Score shares belong under one pinned app comment; automated top-level comments block publishing | Already so (COM-2.2), and the share now opens with the day's result (COM-2.9) |
| Asynchronous first; let people leave a mark; players building levels is what they want | The core loop; now said plainly in the Devpost story (#309) |
| A daily puzzle should take 1 to 5 minutes | A hunt is 150 s; a whole day takes 3 to 5 minutes |
| Heavy animation is fine, slow loading is not | 267 KB gzip, the 3D island preloads, and phones without WebGL no longer download it (#308) |
| A moderator reset on a post makes testing easier | COM-1.7 "Reset my progress" (#303) |
| Use the scheduler, not hand-made posts | `daily-island` at 00:00 UTC since T1 |
| Post flair, a subscribe button and push notifications can help retention | Parked: only app posts exist in our subreddit; "Join the crew" stays a link until the app is approved; push is a beta you apply for |
