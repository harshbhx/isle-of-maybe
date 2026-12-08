# Devpost story: Isle of Maybe

Paste-ready text for the Devpost project page (project 1323868). It is written around the GIF series in [`docs/assets/devpost/`](../assets/devpost/), "the ship's log": an opener, seven entries and an end card. The README tells the same game for developers, with different art; keep the two apart.

**How to use this file**

1. **Gallery:** upload the ten files in [`docs/assets/devpost/`](../assets/devpost/) in the order below. The find (04) goes second, because many judges only click through two images. Use the captions in the table. Each GIF is 900 × 600 and under 5 MB; the desktop still is 1440 × 960.
2. **Story:** paste everything under "Story" into the "About the project" field. Devpost reads Markdown. It follows Devpost's standard headings, with a bold main point per section and the extras as sub-points, and uses only three inline images (the gallery carries the rest). The images load from the repo on GitHub, so the repo must be public and these files must be on `main`.
3. **Tagline** and **Built with** go in their own fields.

| Order | Gallery file      | Caption                                                                                                                                            |
| ----- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | `00-open.gif`     | A new island every day, the same for everyone, in one of six biomes.                                                                               |
| 2     | `04-dig.gif`      | Three shovels. Find it, and the chest bursts out in gold, engraved with who buried it.                                                             |
| 3     | `01-pick.gif`     | Entry I: pick one of three maps drawn by strangers from memory.                                                                                    |
| 4     | `02-follow.gif`   | Entry II: follow it into the mist on the real 3D island.                                                                                           |
| 5     | `03-tide.gif`     | Entry III: beat the tide. Every hunt has 150 seconds.                                                                                              |
| 6     | `05-chart.gif`    | Entry V: bury your chest where you've been, then draw the way from memory. The Ink check grades it at once.                                        |
| 7     | `06-tomorrow.gif` | Entry VI: tomorrow's Dispatch says how many sailors your map led to gold.                                                                          |
| 8     | `07-living.gif`   | Entry VII: other redditors hunt beside you as lantern-lit ghosts.                                                                                  |
| 9     | `08-desktop.png`  | On a desktop the game becomes a chart room: the day's island framed beside your paper, over an engraved sea chart (preview build, sample sailors). |
| 10    | `10-proof.png`    | We tried to break it: 58 attacks on the server, 13 red-team passes, 263 tests, 272 requirements.                                                   |
| 11    | `09-outro.png`    | Trust a stranger's map. Play today's island on r/IsleOfMaybe.                                                                                      |

**Project thumbnail (3:2):** [`docs/assets/devpost/thumbnail-1500x1000.png`](../assets/devpost/thumbnail-1500x1000.png), made by `python3 tools/assets/thumbnails.py`.

**Tagline (200 characters max):** A new 3D island every day. Follow a map a stranger drew from memory to their buried chest, then bury yours and chart it. Tomorrow, see how many sailors your map led to gold.

**Built with:** devvit, devvit-web, react, typescript, three.js, webgl, hono, redis, canvas, svg, vite, tailwindcss

**Video (YouTube, public):** https://youtu.be/sLRKAzt3_8g. Put it in the Devpost "Video demo link" field. It must be the cut under one minute; the long tour can go in the story as a second link.

**Try it out links** (Devpost shows these as buttons): r/IsleOfMaybe (`https://www.reddit.com/r/IsleOfMaybe/`), the website (`https://isle-of-maybe.dualmindlab.tech`), the Atlas (`https://isle-of-maybe.dualmindlab.tech/atlas`) and the source (`https://github.com/harshbhx/isle-of-maybe`).

**Devpost Updates** (the project page's Updates tab; few entries use it, and judges see it): post one short update a day during judging, for example:

- _Day 1 is live._ "The first island, Saffronrock, set sail at 00:00 UTC on 5 December. Today's coastline, drawn live by the website: https://isle-of-maybe.dualmindlab.tech/today.svg"
- _Day N._ "Real numbers from yesterday: N sailors, N charts, N chests found. The Atlas now has N islands: https://isle-of-maybe.dualmindlab.tech/atlas"
- _Spin an island._ "Six showcase islands are on GitHub as 3D models you can rotate and maps charted at Null Island: https://github.com/harshbhx/isle-of-maybe/tree/main/islands"

Before submitting, put the real numbers from the mod menu's Stats in **Accomplishments** (days posted, players, charts, finds, find rate), or leave that line out. Check that every link below still opens.

---

## Story

**A new 3D island lands on Reddit every day. Follow a stranger's treasure map, bury your own chest, then draw the way to it from memory.** Tomorrow you find out whether anyone found it.

![Isle of Maybe: a new island every day](https://raw.githubusercontent.com/harshbhx/isle-of-maybe/main/docs/assets/devpost/00-open.gif)

**Play it:** [r/IsleOfMaybe](https://www.reddit.com/r/IsleOfMaybe/) (open today's post) · [Website and Atlas](https://isle-of-maybe.dualmindlab.tech) · [Source code](https://github.com/harshbhx/isle-of-maybe)

## Inspiration

**A treasure map is the oldest user-generated content there is: one person draws, another trusts.**

- Most daily games are you against a puzzle. We wanted one you play _for_ strangers, where your map is somebody else's puzzle tomorrow.
- Reddit is the place with enough strangers, every single day, to make that work.
- Our line for it: **today you trust a stranger's memory; tomorrow a stranger trusts yours.**
- Small map-drawing jam games like _Captain Peggles_ showed us the loop is fun. We rebuilt it around one shared island a day and a whole community.

## What it does

**One loop, played a little every day.**

1. **Pick a stranger's map.**
   - Three charts, each drawn from memory by another player: a **Trusted** one other sailors rated well, a **Fresh** one nobody has tried, and the **Old Captain's**, so there is always something to follow on a quiet day.
2. **Follow it across a real 3D island.**
   - Walk and run freely: a floating thumbstick on phones, WASD on a computer. A low mist lifts where you walk, and the map in the corner is all you have.
   - Every hunt has 150 seconds. The sea climbs the beach in three waves, quicksand traps the careless, thicket slows you down and cliffs block the way.
3. **Dig with three shovels.**
   - **Find it:** the chest bursts out of the sand on a fountain of gold, with "Buried by u/name" engraved on the lid.
   - **Miss twice:** the damp sand hints which way the chest lies.
   - **Miss three times:** the reveal shows their X against the real chest. Then you rate the map **True** or **Cursed**.

   ![Three shovels: the find](https://raw.githubusercontent.com/harshbhx/isle-of-maybe/main/docs/assets/devpost/04-dig.gif)

4. **Bury your own chest and chart it from memory.**
   - You can only bury where you have been. Chests far from landmarks are buried deeper and pay three times as much, to you and to whoever finds them, so the best players hide boldly.
   - The ink kit is small on purpose: landmark stamps, a dotted path and one X. No text box and no freehand drawing anywhere.
   - The **Ink check** lays your paper map over the real island and grades it on the spot: Sharp, Steady, Wobbly or Cursed.
5. **Come back tomorrow.**
   - Your **Dispatch** says how many sailors tried your map, how many found your chest, and the salvage gold they earned you.
   - Good maps rise, and their makers climb Cartographer tiers from Deckhand to Legend of the Isles.

**Made for Reddit**

- Other redditors hunting right now walk past as lantern-lit ghosts with their u/name.
- Today's footsteps wear paths into the grass, so by evening you can see where the whole subreddit walked.
- Your explorer's hat shows your flair rank, and the same rank is your flair in the community.
- Sharing your chart is a comment under the day's sticky, only after a confirm sheet. Its first line is your result, and nothing in it gives a chest away.
- The top reply under each day's sticky names tomorrow's island, carved on the dock sign.
- A daily crew goal turns tomorrow into Lantern night when the community finds enough chests.

**Every day is different**

- Six biomes: Tropical, Volcanic, Autumn, Mangrove, Frost and Coral. The feed never shows the same island twice in a row.
- A twist for each weekday: Twins, Low tide, Thick jungle, Sea fog and Lantern night.
- On a desktop the game becomes a chart room, with the day's island hanging framed beside your paper.
- The website draws today's island live and keeps an [Atlas](https://isle-of-maybe.dualmindlab.tech/atlas) of every island so far.

![The chart room on a desktop](https://raw.githubusercontent.com/harshbhx/isle-of-maybe/main/docs/assets/devpost/08-desktop.png)

## How we built it

**Devvit Web end to end: a React client, a Hono server and Redis.**

- **The Reddit side**
  - A tiny inline splash in the feed opens the expanded game.
  - Redis holds all state, and every key has a TTL. Player content expires after 30 days.
  - A scheduler posts the new island at 00:00 UTC with a sticky comment, and checks again every hour, so a run the platform drops is made up within the hour.
- **One seed, two places**
  - The island is generated from the day's seed by shared TypeScript that runs on both the phone and the server.
- **The server decides everything**
  - It re-walks every step on its own clock, enforcing how fast you could really have moved and whether the tide had already covered that sand.
  - The chest's position never reaches your device until the hunt ends.
- **A world built in code**
  - three.js with no downloaded models: a sculpted height field, a wave shader that reads the real water depth for foam and colour, instanced swaying plants and an animated explorer.
  - It loads only when the game opens, with a Canvas 2D fallback for phones without WebGL and quality that steps itself down below 40 fps.
- **Charts are data, not drawings**
  - Fixed stamps, a snapped path and one X keep charts safe to show strangers and let the game grade them.
  - Even the share image is drawn on the server, so nobody can post an arbitrary picture through the app.
- **Open island**
  - On GitHub you can [spin six showcase islands in 3D](https://github.com/harshbhx/isle-of-maybe/tree/main/islands), made from seeds that are never a real day's.

## Challenges we ran into

**Four problems, and what each one taught us.**

- **Free movement had to be fair on a server that decides everything.**
  - The explorer moves smoothly, but every move becomes four-way tile steps with minimum times.
  - The tide is checked at the earliest moment each step could have happened.
- **3D had to stay smooth inside the Reddit app.**
  - No downloaded assets, one draw call per plant type, and quality that adapts to the phone.
- **We broke our own game before anyone else could.**
  - 58 attacks on the server: teleports, replays, parallel digs and response scraping. All were refused.
  - We also tested tiny phones, 200% text and dropped networks. Best catch: a phone that closed mid-hunt lost the hunt. Now you reopen straight into it, with the clock still running.
- **The find had to actually happen.**
  - A simulation of thousands of first hunts showed most players missed by a tile or two.
  - So the last shovel now hints which way the chest lies, and the Old Captain marks his X one step from his chest.

## Accomplishments that we're proud of

**A daily loop where every player makes content for every other player.**

- No text box anywhere, so there is nothing to moderate and nothing to abuse.
- The island has posted itself every day since launch on 5 December, with no one touching it.
- A server nobody has talked into revealing a chest early: 58 of 58 attacks refused.
- 13 red-team passes, 263 automated tests and 272 written requirements behind it.
- The whole loop plays by keyboard and passes an accessibility scan with 0 violations on every screen.

## What we learned

**The gap between a real place and a remembered map is a better puzzle than anything we could design by hand.**

- People draw confidently wrong maps, and following one is funny, tense and social all at once.
- A game is only as fair as its server: everything a player can do has to be something the server can replay.
- Honest labels beat tricks. On a quiet day the Old Captain's maps are clearly marked, never bots posing as players.

## What's next for Isle of Maybe

- **Chart posts:** post your map as its own challenge in the feed, so a good map can travel beyond the day's post.
- **Messages in a bottle** that wash up on tomorrow's island.
- **Seasonal islands.**
- **Letting subreddits run their own archipelago.**

**Today you trust a stranger's map. Tomorrow they trust yours.**
