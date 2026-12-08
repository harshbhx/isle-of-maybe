# 07 · Launch — requirements

Scope: everything needed to submit, be judged and be featurable. Source: Devpost rules (`docs/11-AGENT-KNOWLEDGE.md` §A), `docs/09-SUBMISSION.md`, `docs/13-PLAYTEST.md`, Featuring guide.

## SHIP-1 Required submission items

- **SHIP-1.1** THE repo SHALL have a root `README.md` explaining the game and how to play in plain language (≤ 1,000-word overview) and how moderators set it up.
- **SHIP-1.2** THE submission SHALL include a text description, the app listing link and a demo post link before Wed 9 Dec 07:30 IST (target 05:30).
- **SHIP-1.3** THE demo subreddit SHALL be public with fewer than 200 members, and the demo post SHALL play logged out on phone and desktop.
- **SHIP-1.4** THE game SHALL remain free, installed and posting daily until Thu 17 Dec 07:30 IST.
- **SHIP-1.5** (P1) THE README SHALL show, besides its prose: an architecture diagram that matches the code layout (the inline splash, the expanded game, the shared rules, the server and its services, Redis with TTLs, the scheduler, realtime for ghosts, and the website Worker); three explainer GIFs of the tide, the ghosts and the Ink check, each under 2 MB and captioned; and a strip of real screenshots taken on Reddit, carrying the line "Filmed on Reddit’s mobile website · private test community". Once the launch film is public on YouTube, the README SHALL link to it with its thumbnail. The pictures SHALL NOT show Reddit logos, Snoo or real usernames.

## SHIP-2 Playtest community

- **SHIP-2.1** THE team SHALL run two subreddits: a private dev sub for playtest mode and the public demo sub for uploaded versions only.
- **SHIP-2.2** THE team SHALL have ≥ 15 real players playing daily from 5 Dec through judging, with ≤ 150 members.
- **SHIP-2.3** THE team SHALL not create fake accounts or scripted player content.

## SHIP-3 Evidence

- **SHIP-3.1** THE team SHALL record daily players, charts, hunts per chart, find rate, and day-1/day-3 return of testers for the Devpost write-up.

## SHIP-4 Quality gates

- **SHIP-4.1** BEFORE each upload to the demo sub, the scroll-trap checks and break tests 1–7 in `docs/08-TESTING.md` SHALL pass.
- **SHIP-4.2** THE judge simulation in `docs/08-TESTING.md` §5 SHALL pass twice (7 and 8 Dec).

## SHIP-5 Featuring readiness (P1)

- **SHIP-5.1** THE team SHALL prepare in-app catalog assets: app icon, featuring image, tile image, featuring description, tile tagline, category (Puzzle).
- **SHIP-5.2** THE same art SHALL be exported for the Devpost gallery and Harsh's presentation.

## SHIP-7 Policies and support (Devvit Rules)

- **SHIP-7.1** THE repo SHALL publish a privacy policy (`PRIVACY.md`) that completely and accurately describes what the app stores, why, for how long, who can see it (including ghost names and positions, worn-path counts and shares), how to remove your content, and how to get help. It SHALL NOT point to Reddit's own policies in its place.
- **SHIP-7.2** THE repo SHALL publish terms of use (`TERMS.md`): who may play (13+), fair play, user content and reports, the moderators' role, no warranty, changes, and contact.
- **SHIP-7.3** THE README and the app page SHALL link both documents and say how to get support: modmail to r/IsleOfMaybe or a GitHub issue. Neither is linked from inside the game, so players aren't sent off Reddit.

## SHIP-8 Brand kit (Harsh, 29 Nov: "one folder called brand, all graphics with their own folders and names")

- **SHIP-8.1** THE repo SHALL keep every graphic in `brand/`, in named folders: logo (mark, wordmark, lockups as SVG and PNG), icons and favicons, glyphs, palette, type, key art, banners, social cards, GIFs, screens, biomes, video and patterns. Each file is named `isle-of-maybe-<what>-<size>`.
- **SHIP-8.2** THE kit SHALL be generated from the game's own shapes and renders by `tools/brand/build.py`. The wordmark is outlined, so no font is needed. `brand/README.md` says what each folder is for and how to use the mark.

## SHIP-9 Website (Harsh, 29 Nov: hosted on Cloudflare, not GitHub Pages)

- **SHIP-9.1** THE repo SHALL hold a static website in `site/` with four pages: home (what the game is, key art, GIFs, the six biomes, how a day works, a "Play on r/IsleOfMaybe" link), How to play, Privacy, and Terms. It also links the press kit (`brand/`).
- **SHIP-9.2** THE site SHALL make no external requests: fonts and images are bundled, with no CDN, analytics or trackers. It SHALL work at 360 px and 1440 px, by keyboard, with visible focus, and respect reduced motion.
- **SHIP-9.3** THE Privacy and Terms pages SHALL be generated from `PRIVACY.md` and `TERMS.md` by `tools/site/build.mjs`, and a test SHALL fail if they drift.
- **SHIP-9.4** THE site SHALL deploy on Cloudflare with no build step: the output folder is `site/`. `docs/SITE.md` gives the steps to connect it from a phone.
- **SHIP-9.5** THE Privacy and Terms pages SHALL show the effective date and reading time in a header, the App, Developer and Contact lines as a facts card, a contents list linking every section, and the short version as a highlighted summary. Tables SHALL become labelled cards at phone width so nothing scrolls sideways. None of this SHALL change the policy words, which still come from `PRIVACY.md` and `TERMS.md`.
- **SHIP-9.6** THE site SHALL have an Atlas page listing every island from Day 1 to today, newest first: its coastline only (never landmarks, like the splash), day number and biome, computed in the browser from the shared generator, so it grows by itself every day. Weekday weather is left off on purpose: a crew goal can turn a day into Lantern night, which only the game's server knows.
- **SHIP-9.7** THE site's Worker SHALL serve `/today.svg`, an inked card of today's island (coastline only, day number and biome; fonts embedded so it renders as an image anywhere), and `/today.json` with the same facts, both cached for at most 10 minutes, so the README can show today's island live.
- **SHIP-9.8** THE site SHALL describe the game to machines: schema.org `VideoGame` JSON-LD on the home page and an `/llms.txt` summary.

## SHIP-10 Open island (GitHub)

- **SHIP-10.1** THE repo SHALL hold `islands/`: one showcase island per biome, from seeds that can never be a day's seed (so nothing in it helps a hunt), each as a binary STL (GitHub shows it as a 3D model) and a GeoJSON map placed at Null Island with terrain colours and landmark markers (GitHub shows it as a map). `npm run islands` regenerates them, and a test SHALL fail if a showcase seed could be a day's seed.
- **SHIP-10.2** THE repo SHALL have a description, homepage, topics, a `CITATION.cff` and a 1280 × 640 social preview image.

## SHIP-6 Optional extras

- **SHIP-6.1** (P1) A public video under 60 seconds recorded on a phone.
- **SHIP-6.2** (P1) The developer satisfaction survey completed.
- **SHIP-6.3** (P1) THE repository SHALL hold a video kit in `brand/video/kit/` that lets someone without Reddit access cut the launch video: real Reddit footage of the whole loop (phone-sized and desktop), stills, the game's own sounds as WAV, title and end cards, captions, the shot list as data, a rough cut built by a script, and a brief with the honesty rules (where the footage came from, real numbers only, no Reddit logos, no AI credits).
- **SHIP-6.4** (P1) THE repository SHALL hold a long cut of the launch video, 90 to 120 seconds, 16:9, built by `tools/video/rough_cut.py` from the `16x9-long` cut list in `brand/video/kit/shots.json`. It SHALL open on the hook, show the loop in order (the feed, Days 1 to 4, pick, hunt, tide, ghosts, the find, bury, chart, Ink check, result, share), and close on a proof chapter and the end card. Game-build footage SHALL carry the "Captured from the game" label and Reddit footage the Reddit label. The picture SHALL use only the kit's own sounds and no third-party music, and the cut SHALL come with an `.srt`. The 60 second cut stays the one to upload where a form asks for a one-minute walkthrough.
- **SHIP-6.5** (P1) THE proof chapter SHALL be a film made from a getdesign.md video template restyled from `docs/03-DESIGN.md` (its colours and Fraunces), with the game's own glyphs in place of logos and only numbers checked against the repo: 58 attacks on the server, 272 requirements, 263 tests. It SHALL be stored as `brand/video/kit/chapters/c01-proof.mp4` without the template's own source or score. A script, `tools/assets/proof.py`, SHALL also draw the same numbers as a README poster and a Devpost gallery image, and a 1280 × 720 YouTube thumbnail from a frame of the game with the label "Captured from the game".
- **SHIP-6.6** (P1) THE repository SHALL hold a short cut for the Devpost video field, 16:9, under 60 seconds, built by `tools/video/rough_cut.py` from the `16x9-short` cut list. It SHALL show the whole loop with the find before 30 seconds (the feed, pick, hunt, tide, the find, bury, chart, Ink check, tomorrow), a few seconds of the proof chapter, and the end card. Shots SHALL join with a named transition set in the cut list (`xf`: fade, dip, wipe or push), chosen by role rather than on every cut, and cuts that do not name one SHALL render exactly as before. The labels "Filmed on Reddit’s mobile website · private test community" and "Captured from the game" SHALL stay on screen, the sound SHALL be the kit’s own, and the long cut stays the YouTube tour.
