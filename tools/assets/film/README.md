# Film harness

The real 3D island, explorer, ghosts, tide and cinematics on a page of their own, driven from
Playwright through `window.F`, for the launch trailer and key art (DAY-3.6). Nothing here ships.

    npx vite build --config tools/assets/film/vite.config.mjs   # → /tmp/iom-film
    # serve /tmp/iom-film, open index.html?day=2026-12-06&zoom=1&mod=clear

`F.drive(tile)`, `F.view(zoom, focus)`, `F.near(dx, dy)`, `F.reveal(radius, zoom)` (fog of war around
the explorer), `F.sign(title, by)`, plus the island handle as `F.h` (`input`, `setTide`, `ghost`,
`setWear`, `setHat`, `cinematic`). Call `void F.h.cinematic(...)` from Playwright: awaiting it
deadlocks under a stepped clock.
