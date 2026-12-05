# 05 · Community — requirements

Scope: safety, moderation, boards, sharing, live activity and flair. Source: PRD §5.7, §5.9, §9; red team C-1, C-2, C-4; Devvit rules (`docs/11-AGENT-KNOWLEDGE.md` §F, §H).

## COM-1 Reports and moderation
- **COM-1.1** THE client SHALL show "Charted by u/{name}" on every player chart and a Report button wherever a chart is shown.
- **COM-1.2** WHEN a player reports a chart, THE server SHALL accept it only from a logged-in player who has started a hunt on that chart, and record one report per player per chart; WHEN a chart reaches 3 reports, THE server SHALL hide it and add it to the review queue.
- **COM-1.3** WHERE a moderator opens "Review reported charts", THE moderator tools SHALL list hidden charts (author, day, report count) and let the moderator restore or delete each.
- **COM-1.4** WHEN a day's post is deleted, THE server SHALL delete that day's charts, stats and indexes.
- **COM-1.5** THE server SHALL expire all player-created data within 30 days. An island's community name stays with its day, so old posts still open, but who named it is cleared after 30 days (COM-1.10).
  This includes the all-time Cartographers board (COM-3.1): THE server SHALL keep each member's last-find time beside the board and, whenever the board is written, remove from both every member whose last find is more than 30 days old, so a player who stops being found is forgotten (issue #321).
- **COM-1.6** WHEN the author of a chart chooses "Delete my chart" and confirms on a sheet, THE server SHALL delete that chart and its stats, votes, reports and indexes, and remove it from the author's day record. This works only for the author's own chart. The chest is not buried again that day. THE client SHALL offer it on the result card and on the author's Dispatch entries (Devvit Rules: users can remove their own content).
- **COM-1.7** WHERE a moderator picks "Isle of Maybe: Reset my progress" on one of the app's island posts (a post menu item, moderators only, app posts only), THE server SHALL clear only that moderator's own record for that post's day: hunts and finds counted, an unfinished hunt (ended so it can't be resumed or dug), revealed tiles, the "already hunted" marks for that day's charts, and their chart for that day (deleted as in COM-1.6, so they can bury again). Gold, streak, leaderboards and the day's community counts SHALL stay. It SHALL answer a post that isn't an island with a toast and change nothing. This exists for testing and recording on Reddit.
- **COM-1.8** WHEN a moderator has reset a day (COM-1.7), THE server SHALL treat that moderator's later hunts on that day as a replay for the next 30 days (as long as that day's charts can be hunted): each hunt SHALL still return its normal result (the reveal and the gold it earned, so a recording looks the same) and update the moderator's own day record, but SHALL add nothing shared or lasting: no gold to the wallet, no Today's gold, This week's gold or Cartographers entry, no day counts (hunts, found, buried) or players list, no chart attempts, finds or trust, no gold, finds or flair for the chart's author, no worn path and no live ticker message. Their streak still counts that day, as any hunt does. A chest buried in a replay SHALL still make a real chart that others can hunt, without adding to the day's buried count. (Red team R1: three replays of one find tripled the moderator's gold, the crew's found count and the author's finds; issue #321.)
- **COM-1.9** WHEN a reply names an island (DAY-6.2), THE server SHALL store that reply's comment id with an index from the comment to the day. WHEN that comment is deleted, THE server SHALL clear the day's name, "named by" credit and comment id, and THE client SHALL then show the generated name and no credit line. A post title already made from the name can't be edited and stays. (Devvit rules: content from a deleted comment is removed; issues #320, #337.)
- **COM-1.10** WHEN the daily job runs, THE server SHALL clear the "named by" credit, the naming comment id and its index for the days 30 to 33 days ago, so a namer's username is never kept past 30 days (COM-1.5; issue #337).

## COM-2 Sharing
- **COM-2.1** WHEN a player taps "Share my chart", THE client SHALL show a confirm sheet stating that a comment will be posted, and that until Reddit approves the app it appears as the app's comment rather than from their account, with a preview image and the exact text.
- **COM-2.2** WHEN the player confirms, THE server SHALL render the chart image itself from the stored chart (never from client-supplied pixels or text), upload it and post it as the user (`runAs: 'USER'`) as a reply to the day's share sticky, at most once per chart unless the earlier comment was deleted.
- **COM-2.7** THE server SHALL provide the exact image and comment text for the confirm sheet, so the preview always matches what gets posted.
- **COM-2.9** THE shared chart comment SHALL open with the sharer's spoiler-free result for that day, built by the server from its own records (the day number, chests found out of hunts finished, and the Ink grade; never coordinates or landmark positions), so the replies under the day's sticky read as a scoreboard as well as a gallery of maps.
- **COM-2.3** THE client SHALL never require sharing, commenting or subscribing to continue, and SHALL keep each as a separate button.
- **COM-2.4** WHEN a player taps "Challenge a friend", THE client SHALL open Reddit's share sheet with share data `{ type: 'challenge', chartId }` (≤ 1,024 characters).
- **COM-2.5** WHEN a shared comment is deleted, THE server SHALL clear the stored link to it.
- **COM-2.8** THE result card SHALL offer "Join the crew" as a separate, optional link that opens the subreddit (`navigateTo`), where the player subscribes with Reddit's own Join button. THE app SHALL NOT call a subscribe API: until the app version is approved, `runAs: 'USER'` acts as the app account.
- **COM-2.6** (P1) THE client SHALL build a spoiler-free result line (day, shovels used, found or missed, depth, Ink grade; never coordinates or landmark positions) used in shares and challenges.

## COM-3 Leaderboards
- **COM-3.1** THE server SHALL provide boards: Today's most trusted charts (≥ 3 attempts), Today's gold, This week's gold (Mon–Sun UTC), Cartographers (all-time finds).
- **COM-3.2** THE server SHALL return the top 10 and the requesting player's rank and value even outside the top 10.
- **COM-3.3** THE server SHALL exclude Old Captain charts from chart boards.

## COM-4 Hall of Charts
- **COM-4.1** THE client SHALL show, for each past day, the top 3 trusted charts as read-only parchments with author and stats.
- **COM-4.2** THE server SHALL never reveal chest positions in the Hall.
- **COM-4.3** THE Hall SHALL respect hidden charts.
- **COM-4.4** (P1) THE Hall SHALL show a "Cursed Map of the Day": the chart with the lowest find rate among charts with ≥ 5 attempts, never one of that day's top 3 (a chart can't be golden and cursed at once). With no other candidate the day has no Cursed Map.
- **COM-4.5** (P1) THE Hall SHALL crown the day's top trusted chart as the "Golden Map of the Day" with a gold frame, but only when at least 3 sailors tried it and at least 1 found the chest, so an untested chart is never crowned.

## COM-5 Live activity (P1)
- **COM-5.1** WHEN a chest is found or buried, THE server SHALL send a realtime message on channel `day-{YYYYMMDD}`.
- **COM-5.2** WHILE connected, THE client SHALL show a ticker and update counters within 2 seconds; WHERE realtime fails, THE client SHALL refresh counters on open.

## COM-6 Flair (P2)
- **COM-6.1** WHEN the daily job runs, THE server SHALL set user flair to the tier text for players whose tier changed, in batches of ≤ 100.
- **COM-6.3** WHERE the client shows a player's tier (Dispatch), THE client SHALL say that the tier is also their user flair in the community. (Devvit rules: tell redditors before changing their account; issue #337.)
- **COM-6.2** IF setting flair for a batch fails on 3 runs in a row, THEN THE server SHALL drop that batch from the queue with one short log line and go on with the next batch, so one failing batch never blocks the queue. A successful batch resets the count.
