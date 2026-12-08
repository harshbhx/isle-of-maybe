# 06 · Client shell — requirements

Scope: look, feel, structure and quality of every screen. Source: `docs/03-DESIGN.md`, `docs/04-WIREFRAMES.md`, `docs/06-COPY.md`, Featuring guide.

## UI-1 Entry points
- **UI-1.1** THE app SHALL have three entrypoints: `default` (inline splash), `game` (expanded), `_direct_launch` (→ game).
- **UI-1.2** WHILE inline, THE client SHALL NOT capture wheel, touch or pointer scrolling, SHALL NOT set `touch-action: none` or `overscroll-behavior: none` on html/body/root, and SHALL fit without internal scrolling at 320 px wide.
- **UI-1.3** WHEN the player taps Set sail, THE client SHALL call `requestExpandedMode` to open the game.

## UI-2 Design system
- **UI-2.1** THE client SHALL use only the colour tokens (Tropical day), fonts and spacing in `docs/03-DESIGN.md` §3–5, with every text pair at ≥ 4.5:1 contrast.
- **UI-2.2** THE client SHALL bundle IM Fell English SC and Atkinson Hyperlegible locally and make no external requests.
- **UI-2.3** THE client SHALL use one set of 10 landmark glyphs for stamps, island and legend; each glyph SHALL be recognisable at 24 px (8 of 10 named correctly by 3 people).
- **UI-2.4** THE client SHALL contain no Reddit or third-party IP (no Snoo; remove the template's `snoo.png`).
- **UI-2.5** THE app SHALL use one logo (an island with a dotted path curled into a question mark whose dot is the X) for the app icon, the subreddit icon and the splash mark.

## UI-3 Island view
- **UI-3.1** THE client SHALL render the island in 3D with three.js (WebGL): chunky low-poly terrain with a height per tile type, animated water, the ten landmarks as 3D models with the same silhouettes as their glyphs, the sailor, footprints, holes, and low cloud over unseen tiles, at 60 fps while walking on a mid phone (30 fps floor). Hunt, reveal, bury and Practice Cove SHALL use it.
- **UI-3.5** IF WebGL is unavailable or the 3D renderer fails, THEN THE client SHALL fall back to the Canvas 2D renderer with the same scene, input and behaviour, without an error shown to the player.
- **UI-3.6** THE 3D renderer SHALL map a tap to a tile by casting a ray from the camera to the island, and SHALL never reveal unseen tiles' landmarks except as Lantern night allows.
- **UI-3.2** THE client SHALL support tap-to-move with route preview, keyboard arrows, Space to dig, M to toggle the chart, and zoom buttons (1×–2×).
- **UI-3.3** WHILE zoomed in, THE camera SHALL be able to pan up to a quarter of the view past the island's edge (drawn as open sea), so the sailor stays near the middle of the screen at the dock and on the coast.
- **UI-3.4** WHERE the game is at least 1024 px wide, THE hunt screen SHALL show the followed chart at full size beside the island, always open, instead of a thumbnail and overlay.

## UI-4 Screens and states
- **UI-4.1** THE client SHALL implement W1–W12 from `docs/04-WIREFRAMES.md`, including empty, error, logged-out and old-day states.
- **UI-4.5** WHEN a hunt ends after the player's chest is buried and hunts remain, THE reveal SHALL offer [Hunt another chart] as the primary action and a quiet [See results] beside it (W5).
- **UI-4.2** THE client SHALL take every user-facing string from `copy.ts`.
- **UI-4.3** THE client SHALL show each hint from `06-COPY.md` once, at the moment it applies.
- **UI-4.4** THE client SHALL show at most one hint at a time on the hunt screen; WHEN the player first walks, THE walk hint SHALL retire (counted as seen) and the shovel hint SHALL take its place.

## UI-5 Motion and sound
- **UI-5.1** THE client SHALL animate only `transform` and `opacity` in the DOM and SHALL replace movement with fades when `prefers-reduced-motion` is set; under reduced motion the 3D water and clouds SHALL hold still and the camera SHALL cut instead of easing.
- **UI-5.2** (P2) WHERE sound is enabled by the player, THE client SHALL play generated dig, coin and quill sounds; sound SHALL be off by default.
- **UI-5.3** WHILE the page is hidden (`document.hidden`), THE client SHALL play no sound. (Devvit view modes guide: mute on visibility change; issue #337.)

## UI-6 Accessibility
- **UI-6.1** THE client SHALL make the whole loop playable by keyboard on desktop with visible focus.
- **UI-6.2** THE client SHALL announce finds and misses in a live region and label every button.
- **UI-6.3** THE client SHALL never rely on colour alone (landmarks by shape, depth by dots, ratings by icon + word).
- **UI-6.4** THE hunt screen SHALL keep every control on screen from 280 px wide and with system text up to 200 %: its bars wrap instead of pushing Dig off the edge, the island keeps at least half the screen height (the bars scroll below it if they must), and the movement stick is sized in pixels so large text doesn't grow it.
- **UI-6.5** A horizontal carousel (the narrow-screen chart pick) SHALL hide the native scrollbar, which Windows browsers draw wide inside the Reddit modal; its dots show the position and it still scrolls by swipe, wheel and keys.
- **UI-6.6** Every control on the hunt screen SHALL take a tap at least 48 px tall (docs/03-DESIGN.md §2, Thumb-first); a control drawn smaller (the ghosts toggle) SHALL extend its hit area to 48 px. A control that appears after the screen opens SHALL NOT move the rest of the layout: the bar that holds the ghosts toggle keeps the same height with or without it.
- **UI-6.7** THE chart editor's Submit SHALL stay reachable without scrolling: it sticks to the bottom of the scroll area, and on screens 640 px wide or more the chart is capped by the viewport height so the tools and Submit fit. ON screens under 700 px tall, Pick SHALL keep "Follow this chart" above the fold by leaving out the modifier banner (shown on the splash and in the hunt), and below 380 px wide the header title SHALL step down a size so the island name fits. (Issue #347.)

## UI-7 Performance
- **UI-7.1** THE splash entry SHALL stay ≤ 120 KB gzip (about 90 KB on 28 Nov, mostly React) and first-paint in ≤ 1.5 s on a throttled mid phone; THE game entry SHALL be ≤ 400 KB gzip including three.js, which SHALL load only in the game entry (never in the splash).

## UI-8 Errors
- **UI-8.1** IF a request fails, THEN THE client SHALL show `err.network` with retry and resume from the server's state.
- **UI-8.2** IF a write hits the storage quota, THEN THE client SHALL show `err.quota` and let the hunt continue.
- **UI-8.3** THE client SHALL produce zero console errors or warnings.

## UI-9 First-time experience (from `docs/14-INSPIRATION.md` I3)
- **UI-9.1** WHEN a player opens the game for the first time, THE client SHALL offer Practice Cove: a fixed tiny island with a perfect Old Captain chart. It is skippable. In 3D it is the coached run in ADV-9.1 (under 60 seconds).
- **UI-9.2** THE client SHALL remember completion server-side so it isn't shown again.

## UI-10 Chart room: wide screens and drawn states (P1)
At 1440 px the paper screens were a 520 px strip at the top of an empty sea (red team pass 12, 3 Dec). Harsh asked for every screen to be "deeply designed, with graphics everywhere".
- **UI-10.1** WHERE the game is at least 1024 px wide, THE frame SHALL show a faint, original engraved sea chart behind the content: compass roses with rhumb lines, a graduated neat-line border, shoal contours and rock marks. It SHALL be drawn in code as SVG, in foam at no more than 10 % opacity, decorative only (hidden from assistive tech, no pointer events, no motion), and it SHALL carry no words. Below 1024 px the frame stays the plain wave texture.
- **UI-10.2** WHERE the game is at least 1024 px wide, Dispatch, Result and Leaderboards SHALL lay out as a two-column spread: a picture on the left and the paper card on the right, centred in the view.
  - Dispatch and Result: a framed painting of the island (that day's biome key art) with a plaque reading "Day N · Name".
  - Leaderboards: an original drawing of three flagged posts on a sandbar.
  - Below 1024 px they stay one column, with no picture, so phone players still get the primary action in the bottom third.
- **UI-10.3** THE empty states of Leaderboards and Hall of Charts SHALL show a small original ink drawing of an empty chest, the error state a bottle at sea, and loading a compass whose needle swings. All of them SHALL be decorative (hidden from assistive tech) above their existing text. The needle SHALL stay still under reduced motion.
- **UI-10.4** Pictures SHALL be bundled files fetched only on screens that show them; drawings SHALL be inline SVG. The game entry SHALL stay within the UI-7.1 budget, and every text pair SHALL keep its contrast from `docs/03-DESIGN.md`.

