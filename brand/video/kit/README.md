# Isle of Maybe: video kit

Everything needed to cut the launch video without signing in to Reddit: real Reddit footage of the whole loop, stills, the game's own sounds, cards in the brand fonts, captions, the edit as data, and two rough cuts made from all of that by a script. It's for SHIP-6.1: a public video under 60 seconds (YouTube Shorts first, Devpost too).

## Start here

1. Watch `rough-cut/isle-of-maybe-rough-9x16.webm` with `rough-cut/isle-of-maybe-rough-9x16.wav` playing next to it, or mux them (below). It's 57.5 s and follows `shots.json`.
2. Make it better. Keep the beats, the order and the honesty rules. Change the timing, the zooms and the music as you like.
3. Export to the specs below, upload with the `.srt` captions, and keep the files you exported.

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
- **No find shot from Reddit.** Every filmed hunt missed (the best was 2 paces off), and the video says so. If you want a chest-found moment, film it from the game build with the film harness (below), and label it "Captured from the game", not Reddit.
- **No Reddit logos or Snoo** in anything we make. Shots that show Reddit's own top bar have it softened (`blurTop` in `shots.json`). Keep it that way, and never put our mark next to Reddit's. The end card says "An independent game. Not made or endorsed by Reddit."
- **No AI credits** anywhere: not in the video, the description, the captions or the file names.
- **Music:** only the files in `audio/`. The game itself has no music. The sea bed, the theme and the sting were made for this video by `tools/video/sfx.py`, from code, so there's nothing to license. Don't add stock or third-party music.

## Files

### `clips/`: real Reddit footage (VP9 WebM, no audio)

Phone clips are 1080×2400 at 30 fps, captured with Chrome's own screencast at device resolution (Pixel 7 size, 412×915 CSS px at 2.625×). Desktop clips are 1600×900 at 25 fps. All from Saturday 5 December 2026, Day 1, "Saffronrock".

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

### `stills/`: crisp frames (JPEG)

`s01` to `s13` are 1080×2400 frames from the same take as the phone clips. `s14-leaderboards` is from an earlier take. `s15-desktop-feed` and `s16-desktop-hunt` are 1600×900. Use them for thumbnails, holds and push-ins.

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

`title-*.png`, `end-*.png` and `bg-*.png` for both layouts, `label-*.png` (the footage label), and `captions/<id>-<layout>.png`: transparent caption plates in the game's hint style (parchment, ink, the red ✦), one per caption in `shots.json`. Fonts are the game's own (Fraunces and Bricolage Grotesque, SIL OFL), from npm `@fontsource`.

### `shots.json` and `rough-cut/`

`shots.json` is the edit as data: captions, the audio mix, and both cut lists with in and out points, speed, captions and sound cues. `rough-cut/` holds what `rough_cut.py` makes from it: a silent VP9 WebM per layout, its sound as a WAV (a 24 kHz reference mix, to keep the repo small; set `MIX_RATE` to 48000 for a final mix), and the captions as `.srt`.

## More material in the repo

- `brand/`: logo, palette, key art, banners, the onboarding, tide and biome GIFs, and the 1500×1000 trailer.
- `tools/assets/film/`: the real 3D island on a page of its own, driven from Playwright (`window.F`). Use it for cinematic shots Reddit footage can't give: the tide rising, a chest found with coins flying, the six biomes, the crowd of ghosts. See its README. Label these "Captured from the game".
- `tools/assets/gifs/make.py`: how the Devpost GIFs were cut from film footage.
- `docs/03-DESIGN.md` and `brand/palette/palette.json`: colours and type.
