# Devpost story: Isle of Maybe

Paste-ready text for the Devpost project page (project 1323868). It is written around the GIF series in [`docs/assets/devpost/`](../assets/devpost/), "the ship's log": an opener, seven entries and an end card. The README tells the same game for developers, with different art; keep the two apart.

**How to use this file**

1. **Gallery:** upload the ten files in [`docs/assets/devpost/`](../assets/devpost/) in the order below. The find (04) goes second, because many judges only click through two images. Use the captions in the table. Each GIF is 900 × 600 and under 5 MB; the desktop still is 1440 × 960.
2. **Story:** paste everything under "Story" into the "About the project" field. Devpost reads Markdown. The GIFs load from the repo on GitHub, so the repo must be public and these files must be on `main`.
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

**A new 3D island lands on Reddit every day. Players bury the chests and draw the treasure maps, from memory.**

Follow a stranger's map before the tide comes in, then bury your own chest and chart the way. Tomorrow you find out how many people your map led to gold.

![Isle of Maybe: a new island every day](https://raw.githubusercontent.com/harshbhx/isle-of-maybe/main/docs/assets/devpost/00-open.gif)

## What it does

Every day there's a new 3D island, the same for everyone. The map you follow and the map you draw are flat ink on paper, and the gap between the real island and a remembered map is the game. Here is one day, in seven entries from the ship's log.

### I. Pick a stranger's map

![Entry I: pick a stranger's map](https://raw.githubusercontent.com/harshbhx/isle-of-maybe/main/docs/assets/devpost/01-pick.gif)

Three charts, each drawn from memory by another player:

- a **Trusted** one that other sailors rated well;
- a **Fresh** one nobody has tried yet;
- the **Old Captain's**, so there's always something to follow even on a quiet day.

### II. Follow it into the mist

![Entry II: follow it into the mist](https://raw.githubusercontent.com/harshbhx/isle-of-maybe/main/docs/assets/devpost/02-follow.gif)

You're the explorer. Walk and run freely, with a floating thumbstick on phones and WASD on a computer. A low mist lifts where you walk. The map in the corner is all you have.

### III. Beat the tide

![Entry III: beat the tide](https://raw.githubusercontent.com/harshbhx/isle-of-maybe/main/docs/assets/devpost/03-tide.gif)

Every hunt has 150 seconds. The sea climbs the beach in three waves and swallows the low sand. Quicksand traps the careless, thicket slows you down and cliffs block the way, so a stranger's map can send you the long way round.

### IV. Three shovels. Dig.

![Entry IV: three shovels, dig](https://raw.githubusercontent.com/harshbhx/isle-of-maybe/main/docs/assets/devpost/04-dig.gif)

Dig where you think their X means.

- **Find it:** the chest bursts out of the sand on a fountain of gold, with "Buried by u/name" engraved on the lid.
- **Miss twice:** the damp sand tells you which way the chest lies, so the last shovel is a real chance.
- **Miss three times:** the reveal shows their X against the real chest, and whether the map or the walk was off.

Then you rate the map **True** or **Cursed**.

### V. Bury yours, chart it

![Entry V: bury yours, chart it](https://raw.githubusercontent.com/harshbhx/isle-of-maybe/main/docs/assets/devpost/05-chart.gif)

Now it's your turn. You can only bury where you've been. Chests far from landmarks are buried deeper and pay three times as much, to you and to whoever finds them, so the best players hide boldly and chart carefully.

You draw the map from memory with a small ink kit: landmark stamps, a dotted path and one X. An **Ink check** grades it on the spot.

### VI. Tomorrow, find out

![Entry VI: tomorrow, find out](https://raw.githubusercontent.com/harshbhx/isle-of-maybe/main/docs/assets/devpost/06-tomorrow.gif)

The next day, your **Dispatch** tells you how many sailors tried your map, how many found your chest, and the salvage gold they earned you. Good maps rise, and their makers climb Cartographer tiers from Deckhand to Legend of the Isles.

### VII. An island full of people

![Entry VII: an island full of people](https://raw.githubusercontent.com/harshbhx/isle-of-maybe/main/docs/assets/devpost/07-living.gif)

This only works on Reddit:

- Other redditors hunting right now walk past as lantern-lit ghosts with their u/name.
- Today's footsteps wear paths into the grass, so by evening you can see where the whole subreddit walked.
- Your explorer's hat shows your flair rank, and the same rank is your flair in the community.
- Sharing your chart is a comment under the day's sticky (from the app's account until Reddit approves posting as you). Its first line is your result ("Day 4 · found 2 of 3 chests · Ink: Sharp"), so the thread is both a scoreboard and a gallery of maps, and nothing in it gives a chest away.

## Every day is different

- **Six biomes:** each island is Tropical, Volcanic, Autumn, Mangrove, Frost or Coral, and the feed never shows the same island twice in a row.
- **A twist for each weekday:** Twins, Low tide, Thick jungle, Sea fog and Lantern night.
- **The community names tomorrow:** the top reply under each day's sticky becomes tomorrow's island name, carved on the dock sign.
- **Lantern night:** a daily crew goal turns tomorrow into Lantern night when the community finds enough chests.
- **The website keeps up:** it draws today's island live and keeps an [Atlas](https://isle-of-maybe.dualmindlab.tech/atlas) of every island so far.

![Today's island, drawn live by the website](https://isle-of-maybe.dualmindlab.tech/today.svg)

On a desktop, the game becomes a chart room: the day's island hangs framed beside your paper, over an engraved sea chart.

![The chart room on a desktop](https://raw.githubusercontent.com/harshbhx/isle-of-maybe/main/docs/assets/devpost/08-desktop.png)

## Accomplishments that we're proud of

- A daily loop where every player makes content for every other player, with no text box anywhere.
- The island has posted itself every day since launch on 5 December, with no one touching it.
- A server nobody has talked into revealing a chest early: 58 of 58 attacks refused.
- The whole loop plays by keyboard and passes an accessibility scan with 0 violations on every screen.

<!-- Before submitting: add one bullet with the real numbers from the mod menu's Stats (days posted, players, charts drawn, chests found, find rate), or leave this out. -->

## Inspiration

A treasure map is the oldest user-generated content there is: one person draws, another trusts. We wanted a daily game you play _for_ strangers: **today you trust a stranger's memory; tomorrow a stranger trusts yours.**

## Decisions that shaped it

- **Asynchronous first.** You never need anyone else online. A stranger's map is waiting whenever you open the post, and live ghosts are a bonus, never a requirement.
- **Players make the level.** There's no level designer. Every chest is buried by a player and every map is drawn by one, so tomorrow's puzzles are today's players.
- **Honest cold start.** On a quiet day you follow the Old Captain's maps, clearly labelled, never bots posing as players.

## How we built it

- **Devvit Web:** a tiny inline splash in the feed opens the expanded game. The server is Hono, with Redis for everything; every key has a TTL. A scheduler posts the new island at 00:00 UTC with a sticky comment, and checks again every hour, so a run the platform drops is made up within the hour.
- **One seed, two places:** the island is generated from the day's seed by shared TypeScript that runs on both the phone and the server.
- **The server decides:** it re-walks every step on its own clock, enforcing how fast you could really have moved and whether the tide had already covered that sand. The chest's location never reaches your device until the hunt ends.
- **A world built in code:** three.js, with no downloaded models.
  - A sculpted height field, and a wave shader that reads the real water depth for foam and colour.
  - Instanced, swaying plants and an animated explorer.
  - It loads only in the game, with a Canvas 2D fallback for phones without WebGL and quality that steps itself down below 40 fps.
- **Charts are data, not drawings:** fixed stamps, a snapped path and one X. That keeps them safe to show strangers and lets the game grade them. There's no free text anywhere, and even the share image is drawn on the server.
- **Open island:** on GitHub you can [spin six showcase islands in 3D and see them on a map](https://github.com/harshbhx/isle-of-maybe/tree/main/islands), made from seeds that are never a real day's.

## Challenges we ran into

- **Making free movement fair on a server that decides everything.** The explorer moves smoothly, but every move becomes four-way tile steps with minimum times, and the tide is checked at the earliest moment each step could have happened.
- **Making 3D smooth inside the Reddit app:** no downloaded assets, one draw call per plant type, and quality that adapts to the phone.
- **Breaking our own game.** We ran 58 attacks on the server: teleports, replays, parallel digs and response scraping. All were refused. We also tested tiny phones, 200% text and dropped networks.
  - Best catch: a phone that closed mid-hunt lost the hunt. Now you reopen straight into it, with the clock still running.
- **Making the find happen.** A simulation of thousands of first hunts showed most players missed by a tile or two. So the last shovel now hints which way the chest lies, and the Old Captain now marks his X one step from his chest.

## What we learned

The gap between a real place and a remembered map is a better puzzle than anything we could design by hand. People draw confidently wrong maps, and following one is funny, tense and social all at once. We also learned that a game is only as fair as its server: everything a player can do has to be something the server can replay.

## What's next

- **Chart posts:** post your map as its own challenge in the feed, so a good map can travel beyond the day's post.
- **Messages in a bottle** that wash up on tomorrow's island.
- **Seasonal islands.**
- **Letting subreddits run their own archipelago.**

**Credits:** small map-drawing jam games like _Captain Peggles_ showed the loop is fun; we rebuilt it around one shared island a day and a whole community.

**Today you trust a stranger's map. Tomorrow they trust yours.**

![Trust a stranger's map. Play today's island on r/IsleOfMaybe](https://raw.githubusercontent.com/harshbhx/isle-of-maybe/main/docs/assets/devpost/09-outro.png)
