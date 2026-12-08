// W9 · Result card (DAY-3, COM-2, COM-5.2): today's hunt, your chest and grade, streak and gold,
// how your chart is doing, live counts, and separate buttons to hunt again, share, challenge or
// see the boards. Nothing here is required to continue (COM-2.3).
import { Painting } from '../components/art.tsx';
import { Spread } from '../components/Spread.tsx';
import { KEY_ART } from '../key-art.ts';
import { biomeFor } from '../../shared/biome.ts';
import { journeys } from '../journeys.ts';
import { DeleteChart } from '../components/DeleteChart.tsx';
import { useEffect, useState } from 'react';
import { msUntilNextDay } from '../../shared/day.ts';
import { liveChannel } from '../../shared/live.ts';
import { resultLine } from '../../shared/result-line.ts';
import { chartDay, unfinishedChart } from '../../shared/next-step.ts';
import { useApp } from '../app-context.ts';
import {
  Button,
  Card,
  CoinIcon,
  DepthDots,
  FlameIcon,
  Title,
} from '../components/ui.tsx';
import { copy, fmt } from '../copy.ts';
import { go, listen, share, subredditName } from '../lib/platform.ts';
import { CrewGoal } from '../components/CrewGoal.tsx';
import { Teaser } from '../components/Teaser.tsx';
import { ShareSheet } from './ShareSheet.tsx';

const newIslandTime = (): string => {
  const at = new Date(Date.now() + msUntilNextDay(Date.now()));
  return at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
};

export const Result = () => {
  const app = useApp();
  const { init, lastHunt } = app;
  const u = init.user;
  const [counts, setCounts] = useState(init.counts);
  const [sharing, setSharing] = useState(false);
  const sub = subredditName();
  useEffect(
    () => listen(liveChannel(init.day), (m) => setCounts({ ...m.counts })),
    [init.day]
  );

  const chest = u.chest;
  // Today's chest, or yesterday's just after midnight, can still get its chart (CHART-3.5, CHART-3.7).
  const unsent = unfinishedChart(u, chartDay(init.day, init.today));
  const grade = chest?.grade ?? app.myChest?.grade ?? null;
  const line = resultLine(
    {
      dayNumber: init.dayNumber,
      hunt:
        lastHunt === null
          ? null
          : {
              found: lastHunt.reveal.found,
              shovelsUsed: 3 - lastHunt.reveal.shovelsLeft,
            },
      chest: chest === null ? null : { depth: chest.depth, grade },
    },
    { ...copy.resultLine, ink: copy.ink }
  );
  const challenge = (): void => {
    if (u.chartId === null) return;
    journeys.did('challenge');
    void share(
      copy.challenge.title,
      `${fmt(copy.challenge.text, { island: init.island.name })}\n${line}`,
      JSON.stringify({ type: 'challenge', chartId: u.chartId })
    );
  };

  return (
    <Spread
      art={
        <Painting
          src={KEY_ART[biomeFor(init.island.seed)]}
          plaque={fmt(copy.splash.day, {
            n: init.dayNumber,
            island: init.island.name,
          })}
        />
      }
    >
      <Card torn className="anim-rise flex flex-col gap-2">
        <Title>
          {fmt(copy.splash.day, {
            n: init.dayNumber,
            island: init.island.name,
          })}
        </Title>
        {init.island.namedBy !== null && (
          <p className="-mt-1 text-xs text-ink-soft">
            {fmt(copy.splash.namedBy, { name: init.island.namedBy })}
          </p>
        )}
        {lastHunt !== null && (
          <p>
            {/* The Old Captain isn't a redditor, so no "u/" (D09: game charts are clearly labelled). */}
            {fmt(
              lastHunt.chart.captain
                ? lastHunt.reveal.found
                  ? copy.result.foundCaptain
                  : copy.result.missedCaptain
                : lastHunt.reveal.found
                  ? copy.result.found
                  : copy.result.missed,
              {
                name: lastHunt.chart.author,
                steps: lastHunt.reveal.steps,
              }
            )}
          </p>
        )}
        {chest !== null ? (
          <p className="flex flex-wrap items-center gap-2">
            <DepthDots depth={chest.depth} />
            {fmt(copy.result.yourChest, {
              depth: copy.common.depth[chest.depth],
              grade: grade === null ? '—' : copy.ink[grade],
            })}
          </p>
        ) : (
          u.loggedIn && <p className="text-ink-soft">{copy.result.noChest}</p>
        )}
        <p className="flex flex-wrap gap-4">
          <span className="inline-flex items-center gap-1">
            <FlameIcon /> {fmt(copy.result.streak, { n: u.streak })}
          </span>
          {/* Hidden until there is gold to show (DAY-3.8). */}
          {u.gold > 0 && (
            <span className="inline-flex items-center gap-1 tabular">
              <CoinIcon />{' '}
              {fmt(copy.result.total, { n: u.gold.toLocaleString() })}
            </span>
          )}
        </p>
        {chest !== null && chest.attempts > 0 && (
          <p className="font-bold">
            {fmt(copy.result.live, { n: chest.attempts })}
          </p>
        )}
        <p className="tabular text-sm text-ink-soft" aria-live="polite">
          {fmt(
            counts.found > 0 ? copy.splash.counts : copy.splash.countsNone,
            counts
          )}
        </p>
        <CrewGoal found={counts.found} target={init.goal} />
        <Teaser seed={init.tomorrow.seed} modifier={init.tomorrow.modifier} />
        {/* Last and quiet: removing your chart is always there, never the first thing you see. */}
        {u.chartId !== null && (
          <DeleteChart chartId={u.chartId} className="self-end px-0!" />
        )}
      </Card>
      <div className="flex flex-col gap-2">
        {unsent !== null && (
          <Button
            kind="gold"
            onClick={() =>
              app.go({ k: 'chart', at: unsent.at, depth: unsent.depth })
            }
          >
            {copy.chart.title}
          </Button>
        )}
        {u.loggedIn && !u.buried && u.huntsToday > 0 && init.isToday && (
          <Button kind="gold" onClick={() => app.go({ k: 'bury' })}>
            {copy.reveal.buryCta}
          </Button>
        )}
        {u.huntsLeft > 0 ? (
          <Button
            kind={u.buried || !u.loggedIn ? 'gold' : 'light'}
            onClick={() => app.go({ k: 'pick' })}
          >
            {fmt(copy.result.again, { n: u.huntsLeft })}
          </Button>
        ) : (
          <p className="text-center text-seafoam">
            {fmt(copy.result.done, { time: newIslandTime() })}
          </p>
        )}
        <div className="grid grid-cols-2 gap-2">
          {u.chartId !== null && (
            <>
              <Button
                kind="light"
                className="px-3!"
                onClick={() => setSharing(true)}
              >
                {copy.result.share}
              </Button>
              <Button kind="light" className="px-3!" onClick={challenge}>
                {copy.result.challenge}
              </Button>
            </>
          )}
          <Button
            kind="light"
            className="col-span-2"
            onClick={() => {
              journeys.did('boards');
              app.go({ k: 'boards' });
            }}
          >
            {copy.result.boards}
          </Button>
        </div>
      </div>
      {sub !== undefined && (
        // Optional and separate (COM-2.3): opens the subreddit, where Reddit's own Join button
        // subscribes the player. No subscribe API: before approval it would act as the app (COM-2.8).
        <p className="text-center text-sm text-seafoam">
          {copy.result.joinLine}{' '}
          <button
            type="button"
            className="min-h-11 font-bold text-sun underline underline-offset-4"
            onClick={() => go(`https://www.reddit.com/r/${sub}`)}
          >
            {copy.result.join}
          </button>
        </p>
      )}
      <ShareSheet open={sharing} onClose={() => setSharing(false)} />
    </Spread>
  );
};
