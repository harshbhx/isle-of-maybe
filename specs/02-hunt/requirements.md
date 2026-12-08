# 02 · Hunt — requirements

Scope: choosing a chart and hunting a stranger's chest. Source: PRD §5.2–5.4, Architecture §4, §13.

## HUNT-1 Chart picker
- **HUNT-1.1** WHEN a player opens the picker, THE server SHALL return 3 charts: Trusted (highest trust today), Fresh (fewest attempts today), Old Captain.
- **HUNT-1.2** THE server SHALL never offer a player their own chart, a hidden chart, or a chart they already hunted.
- **HUNT-1.3** IF fewer than 2 player charts qualify, THEN THE server SHALL fill the empty slots with Old Captain charts.
- **HUNT-1.4** WHERE the player arrived from a share link with a chart id, THE client SHALL offer that chart first with the challenger's name, after the server validates it under HUNT-1.2.
- **HUNT-1.5** THE server SHALL never include chest coordinates in a picker response.

## HUNT-2 Starting a hunt
- **HUNT-2.1** WHEN a player starts a hunt, THE server SHALL create a hunt at the island's dock with 3 shovels and 0 steps.
- **HUNT-2.2** IF the player already started 3 hunts today, THEN THE server SHALL refuse with a clear reason.
- **HUNT-2.3** WHILE a player is logged out, THE server SHALL allow hunts of Old Captain charts only, not counted toward any board.
- **HUNT-2.4** WHEN a player reopens the game during an unfinished hunt whose clock hasn't run out, THE server SHALL return that hunt with the player's state, and THE client SHALL open straight back into it with the same position, step count, shovels, holes and clock. Closing or reloading the game never costs a hunt by itself.
- **HUNT-2.5** IF a hunt's clock runs out while the game is closed, THEN THE server SHALL end it with the tide the next time the player opens the game or the splash (counting the attempt, trust and streak like any ended hunt, HUNT-4.5), and THE client SHALL show that hunt's reveal once when the game opens.
- **HUNT-2.6** THE server SHALL keep each player's record for a day (hunts started, charts already hunted, the chest buried) for as long as that day's charts can be hunted (30 days), so reopening an old post never grants fresh hunts on charts already hunted or a second chest.

## HUNT-3 Moving
- **HUNT-3.1** WHEN the client sends steps, THE server SHALL accept them only if each is 4-directionally adjacent to the previous and walkable, starting from the server's last position.
- **HUNT-3.2** THE server SHALL reveal tiles within the day's radius after every accepted step and record them in the player's seen-tiles mask for that day.
- **HUNT-3.3** THE server SHALL treat a repeated step batch (same step index) as a no-op.
- **HUNT-3.4** IN the 2D fallback, THE client SHALL preview the A* route before walking and SHALL let the player skip the walking animation. (In 3D the explorer moves freely: ADV-3.)
- **HUNT-3.5** IF the server refuses a batch of steps, THE client SHALL drop the unsent steps, put the explorer back on the last tile the server confirmed, say so in one line, and carry on; one refused batch SHALL never stop later steps from being sent.
- **HUNT-3.6** WHEN 3D free movement takes over from the 2D walker (the 3D island loads after the hunt opens), THE client SHALL start it from the explorer's live tile once the walker has stopped, so both never report steps from different tiles.

## HUNT-4 Digging and the end of a hunt
- **HUNT-4.1** WHEN a player digs, THE server SHALL dig at the server's position, use one shovel, and report found if Chebyshev distance to the chest ≤ 1.
- **HUNT-4.2** WHEN a dig finds the chest or the last shovel is used or the player gives up or the tide runs out (ADV-1.6), THE server SHALL end the hunt and return the reveal: chest tile, the chart's X, distance in paces, gold earned, and the reason.
- **HUNT-4.3** THE server SHALL never include the chest position in any response before the hunt ends; the only hint is HUNT-4.10's direction word.
- **HUNT-4.4** WHEN a hunt ends with a find, THE server SHALL add finder gold (ENG-4.2) to the player and salvage (ENG-4.3) to the chart's author, and increment the chart's finds.
- **HUNT-4.5** WHEN any hunt ends, THE server SHALL increment the chart's attempts and update its trust score, and mark the player's streak for the day.
- **HUNT-4.6** WHEN a hunt ends, THE client SHALL draw the path the player walked on the reveal map, from the dock to where they stopped, beside the chart's X, the chest and the holes, so a miss shows where the player went wrong. The trail is the player's own steps, held only on the client; at most 200 dots, thinned evenly on long walks. (Found on 1 Dec: a miss said "1 pace" but the reveal map didn't show where you had been.)
- **HUNT-4.7** WHEN a hunt ends without a find, THE reveal SHALL tell the player's story first and the map's second: the headline says how close the player's nearest hole came to the chest ("So close. 2 paces." up to 3 paces, "Missed by 6 paces." beyond), or "The tide got there first." or "The chest stays buried." when they dug nowhere; a second line says how far the chart's X was from the chest ("The map was spot on." at 0). (Found on 1 Dec: giving up at the dock said "So close. 2 paces." because the headline was the map's error.)
- **HUNT-4.8** IF a player digs a tile they already dug in this hunt, THEN THE server SHALL refuse without using a shovel, and THE client SHALL say so instead of digging, so a double tap on Dig spends one shovel.
- **HUNT-4.9** IF a chart is deleted by its author or removed by a moderator while someone is hunting it, THEN THAT hunt SHALL carry on and end normally against the chart as it was when the hunt began (digs, give up, the tide, resume and the reveal all work), and the removed chart's stats, ranking and its author's salvage SHALL NOT come back.
- **HUNT-4.10** WHEN a dig misses and exactly one shovel remains, THE server SHALL return the direction from that hole to the chest as one of 8 map directions (up = up the map, which is also up the screen), with no distance or position, and THE client SHALL show it as the miss line ("Damp sand. The chest lies up and to the right.") and announce it. (Issue #345.)

## HUNT-5 Rating
- **HUNT-5.1** WHEN a player who finished hunting a chart rates it True or Cursed, THE server SHALL record one vote per player per chart and update trust.
- **HUNT-5.2** THE client SHALL make rating optional and never block continuing.

## HUNT-6 Abuse
- **HUNT-6.1** IF a client sends more than 10 API calls per second, THEN THE server SHALL reject the excess with 429.
- **HUNT-6.2** IF a request body fails validation, THEN THE server SHALL respond 400 without changing state.
