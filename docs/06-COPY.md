# 06 — Copy

Voice: short, salty, kind. Tease the map, never the player. Every string lives in `src/client/copy.ts` under these keys. English only (the rules require English). Counts pick their word in the template: `{n} {n:shovel|shovels}` reads "1 shovel", "2 shovels" (`src/shared/template.ts`); the tables below show the plural.

## Splash
| Key | Text |
|---|---|
| splash.title | Isle of Maybe |
| splash.day | Day {n} · {island} |
| splash.pitch | Follow a stranger's map to buried gold. Then bury yours. |
| splash.how | Follow a stranger's map / Dig for their chest / Bury yours, chart it |
| splash.counts | {buried} chests buried · {found} finds (one chest can be found by many sailors, so finds can pass buried) |
| splash.countsNone | {buried} chests buried · no finds yet (before the day's first find, DAY-3.8) |
| splash.yourChart | Your chart from Day {n}: {finds} found |
| splash.first | Be the first to bury a chest today. |
| splash.cta | Set sail |
| splash.again / splash.seeDay | Hunt another chart ({n} left) / See your day (DAY-3.7: a player who has hunted today) |
| splash.resume / splash.ended | Resume your hunt / See how your hunt ended (DAY-3.7: a hunt left open, before the labels above) |
| splash.chart | Finish your chart (DAY-3.7, CHART-3.5: chest buried today, chart not sent yet; after an open hunt, before the others) |
| splash.oldDay | This is Day {n}. Today's island is Day {today} → |

## Modifiers
| Key | Text |
|---|---|
| mod.clear | Clear skies: you can see 4 tiles. |
| mod.twins | Twins: some landmarks have a double. Chart carefully. |
| mod.lowtide | Low tide: the island is bigger today. |
| mod.jungle | Thick jungle: more paths are blocked. |
| mod.fog | Sea fog: you can see 2 tiles. Trust the map. |
| mod.lanterns | Lantern night: landmarks glow through the fog. |

## Biomes (ADV-10.3)
| Key | Name (title card) | Line (splash) |
|---|---|---|
| biome.tropical | Tropical isle | A tropical isle: palms and warm shallows. |
| biome.volcanic | Volcanic isle | A volcanic isle: black sand under a smoking peak. |
| biome.autumn | Autumn isle | An autumn isle: golden meadows and falling leaves. |
| biome.mangrove | Mangrove isle | A mangrove isle: mud flats and mist on the water. |
| biome.frost | Frost isle | A frost isle: snow on the meadows, ice in the ponds. |
| biome.coral | Coral isle | A coral isle: white sand and a reef offshore. |

## Hints (each shown once)
| Key | Text |
|---|---|
| hint.pick | Strangers drew these from memory. Pick one. |
| hint.hunt | Tap the island to walk. Open the chart any time. |
| hint.roam | Walk with W A S D or the arrow keys. Hold Shift to run. The tide is coming in. (keyboards) |
| hint.roamTouch | Drag on the left to walk. Push to the edge to run. The tide is coming in. (touch screens) |
| hint.dig | You have 3 shovels. Dig where the X says. Retires after the first dig. |
| hint.bury | You can only bury where you've been. Deeper pays more. |
| hint.chart | Now draw the way. From memory. |

## Pick
| Key | Text |
|---|---|
| pick.title | Pick a chart to follow |
| pick.trusted | Trusted |
| pick.fresh | Fresh |
| pick.captain | Old Captain |
| pick.captainNote | The island's own chart. Old, but honest-ish. |
| pick.challenged | u/{name} challenged you to find their chest |
| pick.follow | Follow this chart |
| pick.attempts | {n} sailors tried · {f} found |

## Hunt
| Key | Text |
|---|---|
| hunt.dig | Dig |
| hunt.giveup | Give up |
| hunt.shovels | {n} shovels left |
| hunt.steps | {n} steps |
| hunt.miss1 | Just sand. |
| hunt.lean | Damp sand. The chest lies {way}. (the miss that leaves one shovel, HUNT-4.10) |
| hunt.way | up the map / up and to the right / to the right / down and to the right / down the map / down and to the left / to the left / up and to the left |
| hunt.miss2 | More sand. The map looks smug. |
| hunt.dugHere | You already dug here. Try another spot. (HUNT-4.8: no shovel used) |
| hunt.resynced | Lost your footing. Back on the last firm sand. (HUNT-3.5: the server refused a step) |
| hunt.chartOpen | Chart |
| hunt.report | Report chart |

## Reveal
| Key | Text |
|---|---|
| reveal.found | You found u/{name}'s chest! |
| reveal.foundCaptain | You found the Old Captain's chest! |
| reveal.gold | +{gold} gold |
| reveal.missedClose | So close. {d} paces. (your nearest hole, up to 3 paces; HUNT-4.7) |
| reveal.missedBy | Missed by {d} paces. (your nearest hole, beyond 3) |
| reveal.missedTide / reveal.missedGaveUp | The tide got there first. / The chest stays buried. (no holes dug) |
| reveal.mapSpotOn | The map was spot on. (second line) |
| reveal.mapOff / reveal.mapFar | The map was {d} paces off. / The map was {d} paces off. Was it drawn upside down? (10+) |
| reveal.rate | Rate this chart |
| reveal.true | True map |
| reveal.cursed | Cursed map |
| reveal.skip | Skip |

## Bury and chart
| Key | Text |
|---|---|
| bury.title | Bury your chest |
| bury.depth.shallow | Shallow · ×1 |
| bury.depth.buried | Buried · ×2 |
| bury.depth.deep | Deep · ×3 |
| bury.depthNote | Pays {m}× to you and to whoever finds it. |
| bury.cta | Bury it here |
| bury.login | Log in to bury a chest and see who finds it tomorrow. |
| chart.title | Chart it |
| chart.mapLabel | Your chart. Arrow keys move the selection, Enter places the tool, N picks the next piece. (screen readers) |
| chart.keys | Keys: S stamp · P path · X mark · Enter place · arrows move · N next piece · Delete remove · U undo (fine pointer only) |
| chart.budget | {s} of 6 stamps · {p} of 8 path steps |
| chart.needX | Every chart needs an X. |
| chart.submit | Submit chart |
| chart.path | Path |
| chart.x | X |
| ink.sharp | Sharp |
| ink.steady | Steady |
| ink.wobbly | Wobbly |
| ink.cursed | Cursed |
| ink.line | Your X is {d} paces off. Tomorrow you'll see how real sailors did. |
| ink.lineSharp | Right on the money. Tomorrow you'll see how real sailors did. |
| ink.lineX | Your X is spot on. Your landmarks wandered about {s} paces. Tomorrow you'll see how real sailors did. (not Sharp but the X within 1 pace, CHART-3.6) |

## Result
| Key | Text |
|---|---|
| result.found | Found u/{name}'s chest · {steps} steps |
| result.missed | Missed u/{name}'s chest |
| result.foundCaptain / result.missedCaptain | Found the Old Captain's chest · {steps} steps / Missed the Old Captain's chest |
| result.yourChest | Your chest: {depth} · Ink: {grade} |
| result.live | {n} sailors picked up your chart |
| result.again | Hunt another chart ({n} left) |
| result.share | Share my chart |
| result.challenge | Challenge a friend |
| result.boards | Leaderboards |
| result.join | Join the crew → |
| result.joinLine | A new island lands every day. |
| result.done | That's today's sailing. New island at {time} your time. |

## Share
| Key | Text |
|---|---|
| share.title | Share your chart? |
| share.body | This posts a comment with this image under today's chart thread. Until Reddit approves the app, it shows as the app's comment, not as u/{name}. |
| share.comment | Hid a {depth} chest on {island}. Can you read my map? ({depth} = shallow / well-buried / deep; built on the server, COM-2.7) |
| share.score | Day {n} · found {found} of {hunts} {hunts:chest\|chests} · Ink: {grade} (first line of the shared comment; the Ink part is left out before grading; COM-2.9) |
| share.post | Post comment |
| share.cancel | Cancel |
| share.done | Posted. Sailors can find it under today's chart thread. |
| challenge.text | I buried a chest on {island}. Here's my map. Bet you can't find it. |

## Dispatch and boards
| Key | Text |
|---|---|
| dispatch.title | Dispatch |
| dispatch.line | {tried} tried · {found} found |
| dispatch.salvage | +{gold} gold from sailors who found it |
| dispatch.sample | Tomorrow, this is where you'll learn how your chart did. |
| tier.deckhand | Deckhand |
| tier.mapmaker | Mapmaker |
| tier.navigator | Navigator |
| tier.cartographer | Cartographer |
| tier.legend | Legend of the Isles |
| boards.today | Today |
| boards.week | This week |
| boards.carto | Cartographers |
| boards.hall | Hall of Charts |

## Errors
| Key | Text |
|---|---|
| err.network | Lost at sea. Try again. |
| err.lost | Lost at sea. (beside a Try again button) |
| err.quota | The ship's log is full. Your hunt still counts. |
| err.generic | Something snapped a rope. Try again. |
| err.reported | Thanks. We'll take a look at that chart. |

## Daily post and sticky comment (server)
- Post title: `Isle of Maybe · Day {n} — {island}`
- Sticky comment: `🗺️ Chart shares for Day {n} go here. Share yours from inside the game and it lands here as a reply.`

## Moderator review (server)
| Key | Text |
|---|---|
| Menu item | Isle of Maybe: Review reported charts |
| reviewEmpty | No reported charts to review. |
| reviewTitle | Review reported charts |
| reviewDescription | These charts were hidden after 3 player reports. Restore puts a chart back; Delete removes it for good. |
| reviewCharts / reviewAction | Charts / Action |
| reviewRestore / reviewDelete | Restore / Delete |
| reviewOption | `u/{author} · {day} · {n} reports` |
| reviewRestored / reviewDeleted | Restored {n} chart(s). / Deleted {n} chart(s). |
| reviewNone | Pick at least one chart. |


## Client extras (labels the wireframes imply; same voice)
| Key | Text |
|---|---|
| splash.namedBy | named by u/{name} (DAY-6.2 credit) |
| splash.tagline | Bury it. Chart it. Trust a stranger's map. |
| splash.streak / splash.gold | {n}-day streak / {n} gold (screen-reader labels) |
| pick.fresh0 | New · nobody has tried it yet |
| pick.none | You've hunted every chart you can today. |
| pick.prev / pick.next | Previous chart / Next chart |
| hunt.chartClose | Hide chart |
| hunt.zoomIn / hunt.zoomOut | Zoom in / Zoom out |
| hunt.walking | Walking… |
| hunt.confirmGiveup | Give up and see where the chest was? |
| reveal.rated | Thanks for rating. |
| reveal.buryCta / reveal.again / reveal.results | Bury your chest / Hunt another chart / See results |
| reveal.buryToday | Bury yours on today's island → (after a hunt on an older post; opens today's post, CHART-1.5) |
| reveal.chartX / reveal.chest | Chart's X / Chest (map legend) |
| boards.title | Leaderboards |
| boards.about.* | One line under the tabs saying what each board ranks (Gold found today; Gold found since Monday; Finds on your charts, all time; Today’s charts with 3 or more hunts, by trust; The best charts of past days) |
| reveal.yourPath | Your path (map legend, HUNT-4.6) |
| bury.loginCta / bury.browse / bury.pickTile | Log in / Just browse / Tap a tile you've walked near. |
| bury.notToday | Chests are buried on today's island. Open it from the banner at the top. (a bury refused as not today, CHART-1.5) |
| chart.note / chart.noNote | Margin note / No note (phrases: `src/shared/notes.ts`, CHART-2.7) |
| chart.undo / chart.clear / chart.remove / chart.stamps | Undo / Clear / Remove / Stamps |
| ink.continue | Continue |
| result.tomorrow / result.countdown | Tomorrow's island / Lands in {t} (DAY-7.1) |
| result.streak / result.total / result.noChest | Streak {n} / {n} gold total / No chest buried yet. |
| share.already | Already shared under today's chart thread. |
| dispatch.sampleTitle / dispatch.tier / dispatch.tierTop / dispatch.cta | Sample / {tier} · {finds} / {next} finds / {tier} · {finds} finds / Today's island → |
| dispatch.flair | Your tier is also your flair in this community. (under the tier bar; the app sets your user flair to the tier, COM-6.3) |
| boards.trusted / boards.empty / boards.you / boards.cursed / boards.back | Most trusted charts / Nobody here yet. Be the first. / You / Cursed Map of the Day / Back |
| crew.label / crew.goal / crew.met | Crew goal / Crew goal: {found} of {target} chests found today / Crew goal met! Tomorrow is Lantern night. (DAY-8) |
| practice.* | Practice Cove / A tiny island and a perfect map. 45 seconds. / Try it / Skip / You can read a map. Now the real island. |
| common.* | Reading the charts… / Back / Close / Sound / Charted by u/{name} / Charted by u/{name} · Day {n} / Charted by the Old Captain |
| landmark.* | Palm, Twin palms, Boulder, Skull rock, Hut, Wreck, Well, Statue, Campfire, Cave |
| err.retry | Try again |
| resultLine.* | Isle of Maybe · Day {n} / Found a chest with {n} shovels / Missed after {n} shovels / Hid a {depth} chest / Ink: {grade} (COM-2.6, joined with ·; {depth} = shallow / well-buried / deep) |
