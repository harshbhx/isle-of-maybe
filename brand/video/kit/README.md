# Isle of Maybe: video kit

Everything needed to cut the launch video without signing in to Reddit: real Reddit footage of the whole loop, stills, the game's own sounds, cards in the brand fonts, captions, the edit as data, and two rough cuts made from all of that by a script. It's for SHIP-6.1: a public video under 60 seconds (YouTube Shorts first, Devpost too).

## Start here

1. Watch `rough-cut/isle-of-maybe-rough-9x16.webm` with `rough-cut/isle-of-maybe-rough-9x16.wav` playing next to it, or mux them (below). It's 57.5 s and follows `shots.json`.
2. Make it better. Keep the beats, the order and the honesty rules. Change the timing, the zooms and the music as you like.
3. Export to the specs below, upload with the `.srt` captions, and keep the files you exported.

For the tighter cut that opens on the hook, shows Days 1 to 4 and puts a find in the middle, follow [Edit plan v2](#edit-plan-v2-51-s-916) instead. **Start from its rendered rough cut:** `rough-cut/isle-of-maybe-rough-9x16-v2.webm`, with its `.wav` and `.srt` (49.3 s). The other rough cuts follow the first story.

Mux a rough cut with any full ffmpeg:

```
ffmpeg -i rough-cut/isle-of-maybe-rough-9x16.webm -i rough-cut/isle-of-maybe-rough-9x16.wav \
  -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest isle-of-maybe-9x16.mp4
```

Rebuild everything from the repo root (needs Python 3 with numpy, opencv-python and playwright, plus `npm ci` for the fonts):

```
python3 tools/video/sfx.py                    # audio/ from the game's sound recipes
python3 tools/video/cards.py                  # cards/ in the brand fonts and logo
python3 tools/video/rough_cut.py              # rough-cut/ (both layouts; add --audio-only or --srt-only)
```

With `ffmpeg` on PATH (libx264 and aac), `rough_cut.py` also writes the `.mp4` with sound.

## The story (57 s)

One hunt, start to finish, then the hook for tomorrow. The captions carry it, so it works with the sound off.

| Time | Shot | On screen | Caption |
|---|---|---|---|
| 0.0 | Title card | Logo, "A daily treasure hunt on Reddit" | |
| 2.2 | `p01-feed-splash` | Today's island in a subreddit feed, tap Set sail | A new island lands every day. |
| 7.2 | `p02-pick` (×1.6) | Old Captain charts in a carousel, swipe, Follow this chart | Pick a stranger’s map. |
| 11.9 | `p03-title-card` | The game's own island title, "Saffronrock" | |
| 14.3 | `p04-walk` (×1.3) | Joystick walk from the dock into the palms, tide clock running, first dig | Follow it before the tide comes in. |
| 21.2 | `p05-dig-just-sand` | The dig: "Just sand." | Three shovels. Dig where the X says. |
| 24.4 | `p06-walk-dig-smug` (×1.2) | Along the shore, second dig: "More sand. The map looks smug." | Is the map honest? |
| 29.9 | `p08-reveal-so-close` | The island from above, "So close. 2 paces.", rate True map | So close. Rate it: true or cursed. |
| 35.2 | `p09-bury` | Tap a walked tile, "Deep ×3", Bury it here | Now bury your own chest. |
| 39.2 | `p10-chart` (×1.35) | Stamps, a path and the X on blank parchment, Submit chart | Draw the map from memory. |
| 45.2 | `p11-ink-check` | The chart laid over the island, stamped STEADY | The Ink check grades it. |
| 50.2 | `p12-result` | The day card: chest, streak, crew goal, tomorrow's island | Tomorrow: did strangers find it? |
| 53.5 | End card | "Play today’s island", r/IsleOfMaybe | |

The 16:9 cut swaps the first two shots for desktop Reddit (`d01-desktop-feed`, `d02-desktop-modal`), then runs the same phone shots in a frame on the left with the captions on the right.

Optional voice-over, one line per beat if you want a voice (about 120 words a minute fits): "Every day, a new island washes up on Reddit. Pick a stranger’s map. Follow it before the tide comes in. Three shovels. Dig where the X says. Was the map honest? So close: two paces. Now it’s your turn. Bury your chest where you walked, and draw the map from memory. Stamps, a path, one X. The Ink check grades it. Tomorrow you find out if strangers found it. Isle of Maybe: play today’s island in r/IsleOfMaybe."

## Edit plan v2 (51 s, 9:16)

Rendered as `rough-cut/isle-of-maybe-rough-9x16-v2.*` by `python3 tools/video/rough_cut.py 9x16-v2`, from the `9x16-v2` cut list in `shots.json` (49.3 s with cross-fades). Two differences from the list below:

- Shot 1 is the real moment the X is stamped (`p10` 9.9 to 11.0 s, with the quill sound), not a push-in on the still.
- The find (`g01`) plays at ×1.3, with its dig and coin sounds, under the "Captured from the game" label.

Polish it from there.

Hook first, then proof that a new island lands every day (Days 1 to 4 in the real feed), then one hunt with the find in the middle. In and out points are in each clip's own clock; the caption ids are in `shots.json` (`captions`). The `9x16-v2` cut list in `shots.json` renders it.

**Reddit** below means the usual label, "Filmed on Reddit’s mobile website · private test community" (r/isle_of_maybe_dev). **Game** means "Captured from the game".

| # | Time (s) | Shot | Label | Caption |
|---|---|---|---|---|
| 1 | 0.0–1.0 | `stills/s10-chart-drawn`, push in | Reddit | X marks the spot. (`hook`) |
| 2 | 1.0–2.2 | `p08-reveal-so-close` 0.3–1.5 | Reddit | Maybe. (`maybe`) |
| 3 | 2.2–3.4 | `p04-walk` 8.7–9.2, then `p05-dig-just-sand` 0.0–0.7 | Reddit | |
| 4 | 3.4–8.6 | `f01-feed-days-1-4`: Day 4 down to Day 1 (1.0–9.4 at ×1.6 fits) | Reddit | A new island lands every day. Same one for everyone. (`days`) |
| 5 | 8.6–11.4 | `p02-pick` 1.0–8.6 at ×2.7 | Reddit | Pick a map to follow. (`pick-map`) |
| 6 | 11.4–15.0 | `p04-walk` 0.6–5.3 at ×1.3 | Reddit | 150 seconds before the tide. (`tide`) |
| 7 | 15.0–18.2 | `p06-walk-dig-smug` 2.4–6.2 at ×1.2 | Reddit | Three shovels. (`shovels`) |
| 8 | 18.2–22.0 | `p08-reveal-so-close` 1.8–5.6 | Reddit | So close. Rate it: true or cursed. (`rate`) |
| 9 | 22.0–28.5 | `g01-find-9x16`, the find (1.6–8.1 fits) | **Game** | Find it, and it bursts out in gold. (`found`) |
| 10 | 28.5–31.5 | `p09-bury` 0.2–4.2 | Reddit | Now bury yours. Deep pays ×3. (`bury-yours`) |
| 11 | 31.5–36.3 | `p10-chart` 3.4–11.4 at ×1.67 | Reddit | Draw the way from memory. (`chart-way`) |
| 12 | 36.3–39.1 | `p11-ink-check` 1.6–4.4 | Reddit | Graded on the spot. (`graded`) |
| 13 | 39.1–43.1 | `p12-result` 0.0–3.6 | Reddit | Tomorrow: did strangers find yours? (`tomorrow-yours`) |
| 14 | 43.1–45.7 | `p13-share-sheet` 0.6–3.2 | Reddit | Share it in the day’s thread. (`share`) |
| 15 | 45.7–51.0 | End card: "Today you trust a stranger’s map. Tomorrow they trust yours." / Play today’s island · r/IsleOfMaybe | | |

Notes for the editor:

- Shot 4 shows Reddit's own top bar: soften it as in the first cut (`blurTop` about 150 source pixels, like `p01`).
- Shot 9 is the only game capture. Swap the footage label to "Captured from the game" (`cards/label-game-9x16.png`) for exactly its length, and back after.
- Caption plates for the new ids are in `cards/captions/` (`hook-9x16.png` and so on); shot 8 reuses `rate`.
- Two slots don't match their source length: shot 10 is 4.0 s of `p09` in 3.0 s (play it at ×1.33, so the Bury it here tap at 3.6 s stays in), and shot 13 is 3.6 s of `p12` in 4.0 s (hold its last frame 0.4 s).
- The end card keeps "An independent game. Not made or endorsed by Reddit." (`cards/end-9x16.png`); the new line sits above it.

## Devpost cut (52 s, 16:9)

This is the file for the Devpost video field (SHIP-6.6): the rule is "less than one minute", and judges may stop at 60 s. Render it with `python3 tools/video/rough_cut.py 16x9-short --final`; the cut list is `16x9-short` in `shots.json`. The find lands at about 25 s, and the whole loop is in: the feed, pick, hunt, tide, ghosts, the find, bury, chart, Ink check, tomorrow, five seconds of the proof chapter, the end card.

Shots join in four named ways, set with `xf` (and `xfd` seconds) on the shot that comes after: `fade`, `dip` (through the sea colour), `wipe` and `push`. They are used by role, not on every cut: a dip opens and closes a chapter (title, feed, proof, end card), the wipe leaves Reddit for the game, a push starts each act, a short fade joins two shots of the same footage, and the hits (the dig, the find, the chart, the Ink check) are plain cuts. Cards can drift in 3% with `"drift": true`. Cut lists that name none of this render exactly as before.

## Long cut (about 1:50, 16:9)

For YouTube and the app page, where the one-minute walkthrough on the Devpost form is not the limit (SHIP-6.4). Render it with `python3 tools/video/rough_cut.py 16x9-long`; the cut list is `16x9-long` in `shots.json`, with `isle-of-maybe-rough-16x9-long.webm`, `.wav`, `.srt` and `.mp4` written next to the other rough cuts.

| Chapter | Shots | Caption |
|---|---|---|
| Hook | `p10` the X, `p08` "Maybe." | X marks the spot. Maybe. |
| A new island a day | `d01` desktop feed, `f01` Days 1 to 4 | A new island lands on Reddit every day. |
| Pick | `d02` desktop modal, `p02` the carousel | Pick a stranger’s map. |
| The hunt | `p04` walk, `g03` the tide, `p05` and `p06` the digs, `g05` ghosts, `p08` the reveal | Follow it before the tide comes in. |
| The find | `g02` the chest bursts out in gold, with the dig and coin sounds | Find it, and it bursts out in gold. |
| Your turn | `p09` bury, `p10` chart, `p11` Ink check, `p12` result, `p13` share, `g04` tomorrow's island | Now bury yours. |
| Proof | `chapters/c01-proof.mp4` | 58 attacks, 272 requirements, 263 tests |
| End | the end card | Play today’s island |

The proof chapter is a getdesign.md video template ("SaaS Tech Stack Launch", `website-kit-85`) restyled from `docs/03-DESIGN.md`: the game's colours and Fraunces, our own glyphs in place of logos, and our own words in the template's slots. Only the rendered film is in the repo (the template's source and score are licensed for the maker's own use, so they stay out). Its numbers were checked against the repo on 8 December: 58 attacks (`tools/qa/attack_api.py`), 272 requirements (`specs/`), 263 tests (`npm run test:unit`). To change them, edit the template's CONTENT block and render it again at 1080p (`npm run render`), then replace `chapters/c01-proof.mp4`.

The cut stays under the same honesty rules: Reddit footage keeps its label, game captures say "Captured from the game", the ghost names in `g05` are made-up test names, and the music is only the kit's own. `thumbnail-1280x720.png` (made by `python3 tools/assets/thumbnails.py` from a frame of `g02`) is the YouTube thumbnail; the same script writes the 3:2 Devpost project thumbnail, `docs/assets/devpost/thumbnail-1500x1000.png`.

## YouTube text (paste as is)

Set both videos to **Public**. Audience: not made for kids. Altered or synthetic content: **No** (real footage and game captures; the music was made in code). Nothing in the text mentions AI; keep it that way.

### The 52 s Devpost cut

Title:

> Isle of Maybe: a daily treasure hunt on Reddit. X marks the spot. Maybe.

Description:

> A new treasure island lands in a Reddit post every day, the same one for everyone. Pick a map a stranger drew from memory, follow it before the tide comes in, and dig: you get three shovels. Then bury your own chest and draw the way to it from memory. Tomorrow you find out whether strangers found it.
>
> Play today's island: https://www.reddit.com/r/IsleOfMaybe/
> Website: https://isle-of-maybe.dualmindlab.tech
> Source: https://github.com/harshbhx/isle-of-maybe
>
> Made for Reddit's Game of the Day Hackathon 2026.
>
> Shots marked "Filmed on Reddit's mobile website" were captured in a private test community. Shots marked "Captured from the game" come from the game build. The music and sounds were made for this video, in code. An independent game, not made or endorsed by Reddit.

Tags: isle of maybe, reddit game, devvit, daily game, treasure hunt, browser game, three.js, game of the day hackathon, indie game

Thumbnail: `thumbnail-1280x720.png`. Captions: upload `rough-cut/isle-of-maybe-rough-16x9-short.srt`.

### The 1:49 full tour

Title:

> Isle of Maybe, the full tour: pick, hunt, find, bury, chart

Description: the same paragraphs as above, with these chapters added (each is at least 10 s, as YouTube needs):

> 0:00 X marks the spot
> 0:04 A new island every day
> 0:20 Pick a stranger's map
> 0:31 Beat the tide
> 0:45 Ghosts, then the find
> 1:04 Bury yours and chart it
> 1:25 Tomorrow, a new island
> 1:30 We tried to break it
> 1:44 Play today's island

Thumbnail: `thumbnail-1280x720.png`. Captions: upload `rough-cut/isle-of-maybe-rough-16x9-long.srt`.

## Specs

| | Main | Alternate |
|---|---|---|
| Frame | 9:16, 1080×1920 | 16:9, 1920×1080 |
| Length | under 60 s (SHIP-6.1) | same |
| Rate | 30 fps | 30 fps |
| Export | H.264 High, yuv420p, CRF 18 or 12 Mbps; AAC 48 kHz 192 kb/s | same |
| Loudness | about −14 LUFS integrated, peaks under −1 dBTP | same |
| Captions | burned in (plates in `cards/captions`) and uploaded as `.srt` | same |
| Safe area | keep captions clear of the bottom 350 px and the right 140 px on 9:16 (Shorts puts the title and buttons there) | 5 % margins |

## Honesty rules

These are not optional.

- **Say where the footage is from.** It's Reddit's mobile website, filmed in a phone-sized browser on a laptop, in the private test community r/isle_of_maybe_dev (desktop shots: r/IsleOfMaybe_dev). The label "Filmed on Reddit’s mobile website · private test community" stays on screen over footage. Don't call it a phone recording. SHIP-6.1 asks for a video recorded on a phone. If Harsh records his phone's screen playing the same beats, swap his clips in (same names in `shots.json`); until then this is a screen capture.
- **Real numbers only.** The counts in the footage are real test-community numbers ("1 chest buried", "0 of 50 chests found today"). Don't add player counts, ratings, download numbers or quotes nobody said.
- **No find shot from Reddit.** Every filmed hunt missed (the best was 2 paces off), and the video says so. The chest-found moment comes from the game build: `g01` and `g02` were filmed with the film harness (below). Label them, and every other `g` clip, "Captured from the game", not Reddit.
- **Only real days.** The test community also holds pre-launch "Day -N" test posts. Never show one: `f01` and `s17` to `s20` stop at Day 1.
- **No Reddit logos or Snoo** in anything we make. Shots that show Reddit's own top bar have it softened (`blurTop` in `shots.json`). Keep it that way, and never put our mark next to Reddit's. The end card says "An independent game. Not made or endorsed by Reddit."
- **No AI credits** anywhere: not in the video, the description, the captions or the file names.
- **Music:** only the files in `audio/`. The game itself has no music. The sea bed, the theme and the sting were made for this video by `tools/video/sfx.py`, from code, so there's nothing to license. Don't add stock or third-party music.

## Files

### `clips/`: real Reddit footage (VP9 WebM, no audio)

Phone clips are 1080×2400 at 30 fps, captured with Chrome's own screencast at device resolution (Pixel 7 size, 412×915 CSS px at 2.625×). Desktop clips are 1600×900 at 25 fps. All from Saturday 5 December 2026, Day 1, "Saffronrock", except `f01` (Tuesday 8 December 2026, the feed with Days 1 to 4). Label: "Filmed on Reddit’s mobile website · private test community".

| File | Length | What it shows |
|---|---|---|
| `p01-feed-splash` | 5.5 s | The island post in the r/isle_of_maybe_dev feed; tap Set sail |
| `p02-pick` | 8.8 s | Pick a chart to follow: Old Captain charts, swipe the carousel, Follow this chart |
| `p03-title-card` | 3.0 s | The island's title card fades in over the dock |
| `p04-walk` | 11.1 s | Walking with the floating joystick, the tide clock, the minimap chart; first dig at 8.9 s |
| `p05-dig-just-sand` | 5.6 s | The dig lands: "Just sand." |
| `p06-walk-dig-smug` | 9.4 s | Along the beach; second dig at 2.8 s; "More sand. The map looks smug." |
| `p07-third-dig` | 5.4 s | The third dig (spare) |
| `p08-reveal-so-close` | 7.6 s | The reveal from above with the chart's X, your path and the chest; "So close. 2 paces."; rated True map |
| `p09-bury` | 4.2 s | Bury your chest: tap a tile you walked near, "Deep ×3", Bury it here at 3.6 s |
| `p10-chart` | 12.0 s | Chart it: coach card, palm and boulder stamps (5.1 s, 6.6 s), path (7.3 s, 8.0 s), the X (10.2 s), Submit |
| `p11-ink-check` | 6.0 s | The chart laid over the true island, then the STEADY stamp at 3.4 s |
| `p12-result` | 4.2 s | The day card |
| `p13-share-sheet` | 5.4 s | Share your chart? The exact comment and image, then Cancel (nothing was posted) |
| `d01-desktop-feed` | 14.1 s | Desktop Reddit: the island post in the r/IsleOfMaybe_dev feed, scrolling |
| `d02-desktop-modal` | 15.4 s | Desktop: the game opens over the feed, Dispatch, Pick, the hunt starts |
| `f01-feed-days-1-4` | 10.7 s | The r/isle_of_maybe_dev feed, newest first: Day 4 "Monsoonrock", Day 3 "Tamarindmouth", Day 2 "Ternwick", Day 1 "Saffronrock", each a different island. Holds on Day 4 (1.2 s), scrolls down (1.2 s to 9.2 s), holds on Day 1 and stops there; nothing below Day 1 is in frame. The page can't paint at device resolution in real time, so the scroll was set for each frame (30 a second) and each frame is the page as Chrome painted it at that point. Reddit's top bar is in frame (soften it). 3.9 MB |

### `clips/`: captured from the game (VP9 WebM, no audio)

Filmed from the game build with the film harness (`tools/assets/film`): the real 3D island, explorer, cinematic and tide code, driven by a script, not played on Reddit. Label every one "Captured from the game". All at 30 fps, on the real island for each UTC day; 9:16 is 1080×1920, 16:9 is 1920×1080.

| File | Length | Size | What it shows |
|---|---|---|---|
| `g01-find-9x16` | 8.6 s | 1.7 MB | Day 1, Saffronrock: the explorer walks up to the hut (arrives 2.5 s), digs (2.7 s), and the found cinematic plays (4.3 s): the chest bursts out with coins and a light, plaque "The Old Captain", the explorer celebrates |
| `g02-find-16x9` | 8.6 s | 3.1 MB | The same find in 16:9 (arrives 2.5 s, digs 2.8 s, chest at 4.3 s) |
| `g03-tide-16x9` | 6.0 s | 1.7 MB | Saffronrock's dock and beach while the tide rises from 0 to 2.5 (of 3): the beach goes under and pools fill inland |
| `g04-islands-9x16` | 8.0 s | 3.8 MB | Days 1 to 4 from above, 2 s each with a slow push: Saffronrock (5 Dec), Ternwick (6 Dec), Tamarindmouth (7 Dec), Monsoonrock (8 Dec) |
| `g05-ghosts-16x9` | 7.0 s | 2.7 MB | The explorer walks while three ghosts with made-up names (u/deckhand_1 to 3) walk nearby |

### `stills/`: crisp frames (JPEG)

`s01` to `s13` are 1080×2400 frames from the same take as the phone clips. `s14-leaderboards` is from an earlier take. `s15-desktop-feed` and `s16-desktop-hunt` are 1600×900. `s17-day1-card` to `s20-day4-card` are each day's post in the r/isle_of_maybe_dev feed (8 December 2026), cropped to the post at device resolution (1082×1712): the app line, the title and the splash card with that day's island, Day 1 "Saffronrock" to Day 4 "Monsoonrock". Label them like the Reddit clips. Use them for thumbnails, holds and push-ins.

### `audio/` (48 kHz, 16-bit, mono)

| File | What |
|---|---|
| `game-dig.wav` | The game's dig: a 0.25 s sand crunch (played on every dig) |
| `game-quill.wav` | The game's quill scratch (played on every chart stamp) |
| `game-coin.wav` | The game's coin chime (played when you find a chest) |
| `video-sea-bed-loop-16s.wav` | Waves, loops cleanly. Made for the video |
| `video-theme-loop-9.6s.wav` | A light plucked tune in D major pentatonic, 100 bpm, loops cleanly. Made for the video |
| `video-end-sting.wav` | An arpeggio and a coin for the end card. Made for the video |

The game sounds are ported recipe for recipe from `src/client/lib/sound.ts`, so they're quiet at their real level; `shots.json` raises them (`sfxGain`).

### `cards/`

`title-*.png`, `end-*.png` and `bg-*.png` for both layouts, `label-*.png` (the footage label), `label-game-*.png` ("Captured from the game", for the `g` clips), and `captions/<id>-<layout>.png`: transparent caption plates in the game's hint style (parchment, ink, the red ✦), one per caption in `shots.json`. Fonts are the game's own (Fraunces and Bricolage Grotesque, SIL OFL), from npm `@fontsource`.

### `shots.json` and `rough-cut/`

`shots.json` is the edit as data: captions, the audio mix, and both cut lists with in and out points, speed, captions and sound cues. `rough-cut/` holds what `rough_cut.py` makes from it: a silent VP9 WebM per layout, its sound as a WAV (a 24 kHz reference mix, to keep the repo small; set `MIX_RATE` to 48000 for a final mix), and the captions as `.srt`.

## More material in the repo

- `brand/`: logo, palette, key art, banners, the onboarding, tide and biome GIFs, and the 1500×1000 trailer.
- `tools/assets/film/`: the real 3D island on a page of its own, driven from Playwright (`window.F`). Use it for cinematic shots Reddit footage can't give: the tide rising, a chest found with coins flying, the six biomes, the crowd of ghosts. See its README. Label these "Captured from the game".
- `tools/assets/gifs/make.py`: how the Devpost GIFs were cut from film footage.
- `docs/03-DESIGN.md` and `brand/palette/palette.json`: colours and type.
