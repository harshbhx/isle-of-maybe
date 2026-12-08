// W4 · Hunt (HUNT-2 – HUNT-4 client side): walk with a route preview, open the chart any time, dig
// where you stand. Steps go to the server in batches; the server decides every dig.
import { journeys } from '../journeys.ts';
import { Sparks } from '../components/motion.tsx';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ChartPublic,
  DigResponse,
  HuntStartResponse,
  PickSlot,
  Reveal,
  SeenResponse,
  StepsResponse,
  WearResponse,
} from '../../shared/api.ts';
import { biomeFor } from '../../shared/biome.ts';
import { revealRadius } from '../../shared/day.ts';
import {
  PACE_SLACK_SECONDS,
  hazardsFor,
  stepSeconds,
} from '../../shared/hazards.ts';
import { walkable } from '../../shared/path.ts';
import {
  HUNT_SECONDS,
  TIDE_WAVES,
  coastDistance,
  flooded,
  tideLevel,
} from '../../shared/tide.ts';
import { W as GRID_W } from '../../shared/types.ts';
import type { Tile } from '../../shared/types.ts';
import { Joystick } from '../components/Joystick.tsx';
import type { Drive, Island3D } from '../island/three/island3d.ts';
import { useApp } from '../app-context.ts';
import { ChartView } from '../components/ChartView.tsx';
import { Hint } from '../components/Hint.tsx';
import { Button, Sheet, ShovelIcon, SrTitle } from '../components/ui.tsx';
import { copy, fmt } from '../copy.ts';
import { IslandCanvas } from '../island/IslandCanvas.tsx';
import type { Footprint } from '../island/draw.ts';
import { useDriveKeys, useKeys, useRoute } from '../island/input.ts';
import { reducedMotion, useWalker } from '../island/walker.ts';
import { ApiFailure, get, post } from '../lib/api.ts';
import { decodeWear } from '../../shared/wear.ts';
import { GHOST_EVERY_MS, ghostChannel } from '../../shared/ghost.ts';
import { emptyMask, reveal } from '../lib/fog.ts';
import { seenFromHex } from '../../shared/seen.ts';
import { markHintSeen } from '../lib/hints.ts';
import { missWords } from '../lib/miss-copy.ts';
import { listenGhosts, toast } from '../lib/platform.ts';
import { play } from '../lib/sound.ts';

type Props = { start: HuntStartResponse; chart: ChartPublic; slot: PickSlot };

/** Fonts are bundled, so the canvas plaque can use them without loading anything (rule 4). */
const PLAQUE_FONT = "'Fraunces', 'IM Fell English SC', Georgia, serif";

/** Per-device flags; storage can be unavailable in some webviews, which just means defaults. */
const readFlag = (k: string): string | null => {
  try {
    return window.localStorage.getItem(k);
  } catch {
    return null;
  }
};
const writeFlag = (k: string, v: string): void => {
  try {
    window.localStorage.setItem(k, v);
  } catch {
    // Not remembered; the toggle still works for this hunt.
  }
};

const clock = (s: number): string =>
  `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export const Hunt = ({ start, chart }: Props) => {
  const app = useApp();
  const { island } = app;
  const r = revealRadius(island.modifier);
  const [at, setAt] = useState<Tile>(start.at);
  // The live position: a dig reads this after flushing, because the explorer can ease one more
  // tile after the key is released, after the render that built the dig handler (HUNT-4.1).
  const atRef = useRef<Tile>(start.at);
  // Every tile walked, for the trail on the reveal map (HUNT-4.6).
  const trail = useRef<Tile[]>([start.at]);
  const [seen, setSeen] = useState(() => reveal(emptyMask(), [start.at], r));
  // A started or reopened hunt begins this sitting's journey (DAY-9.3).
  useEffect(() => journeys.huntStarted(), []);
  // A reopened hunt (HUNT-2.4) gets back the land it had already uncovered today.
  useEffect(() => {
    if (start.resume === undefined) return;
    let live = true;
    get<SeenResponse>('/seen').then(
      (res) => {
        if (!live) return;
        const day = seenFromHex(res.mask);
        setSeen((m) => m.map((b, i) => b | (day[i] ?? 0)));
      },
      () => undefined
    );
    return () => {
      live = false;
    };
  }, [start.resume]);
  const [prints, setPrints] = useState<Footprint[]>([]);
  const [holes, setHoles] = useState<Tile[]>(start.resume?.holes ?? []);
  const [shovels, setShovels] = useState(start.shovels);
  const [steps, setSteps] = useState(start.resume?.steps ?? 0);
  const [zoom, setZoom] = useState(1);
  const [chartOpen, setChartOpen] = useState(false);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [walked, setWalked] = useState(start.resume !== undefined);
  const [puffs, setPuffs] = useState<{ at: Tile; t: number }[]>([]);
  const walker = useWalker(start.at);
  // The 3D renderer, once running: the explorer then moves freely (ADV-3).
  const [h3d, setH3d] = useState<Island3D | null>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const coast = useMemo(() => coastDistance(island), [island]);
  const tideRef = useRef(0);
  const [tideLv, setTideLv] = useState(0);
  const [left, setLeft] = useState(HUNT_SECONDS);
  const coarse = useMemo(
    () => window.matchMedia?.('(pointer: coarse)').matches ?? false,
    []
  );

  // Steps the server hasn't confirmed yet, flushed in order.
  const pending = useRef<Tile[]>([]);
  const index = useRef(start.resume?.index ?? 0);
  // The last tile the server accepted: where a refused batch puts the explorer back (HUNT-3.5).
  const confirmed = useRef<Tile>(start.at);
  // One dig at a time, even for two taps in the same frame (HUNT-4.8).
  const digging = useRef(false);
  const flushing = useRef<Promise<void>>(Promise.resolve());
  const hz = useMemo(() => hazardsFor(island), [island]);
  // The client's clock starts a moment after the server's, so pacing by it never runs ahead of
  // the server's check (ADV-2.3). `sentT` is the summed minimum time of the confirmed steps.
  const born = useRef(0);
  useEffect(() => {
    // A reopened hunt (HUNT-2.4) keeps its clock: the tide and timer pick up where they were.
    const ran =
      start.resume !== undefined && start.clock !== null
        ? Math.max(0, start.clock.now - start.clock.startedAt)
        : 0;
    born.current = performance.now() - ran;
    // Mount only: the start never changes for this screen (keyed by hunt id).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const sentT = useRef(0);
  const ended = useRef<((rev: Reveal) => void) | null>(null);
  // Put the explorer back on the last tile the server accepted (HUNT-3.5). Set below, once the
  // renderer and walker exist; the queue calls it when the server refuses a batch.
  const resync = useRef<() => void>(() => undefined);
  const flush = useCallback((): Promise<void> => {
    const run = flushing.current.then(async () => {
      if (pending.current.length === 0) return;
      const elapsed = (performance.now() - born.current) / 1000;
      let t = sentT.current;
      let n = 0;
      for (const s of pending.current.slice(0, 200)) {
        const c = stepSeconds(hz, s);
        if (t + c > elapsed + PACE_SLACK_SECONDS / 2) break;
        t += c;
        n++;
      }
      if (n === 0) return;
      const batch = pending.current.slice(0, n);
      let res: StepsResponse;
      try {
        res = await post<StepsResponse>('/hunt/steps', {
          huntId: start.huntId,
          from: index.current,
          steps: batch,
        });
      } catch (e) {
        // Refused, not lost: these steps will never be accepted, so start again from the
        // server's tile instead of resending them forever (HUNT-3.5).
        if (
          e instanceof ApiFailure &&
          (e.code === 'bad_request' || e.code === 'conflict')
        ) {
          pending.current = [];
          resync.current();
          return;
        }
        throw e;
      }
      if (res.reveal !== undefined) {
        pending.current = [];
        ended.current?.(res.reveal);
        return;
      }
      index.current = res.index;
      confirmed.current = res.at;
      // Back in touch: a stale "Lost at sea" would say the steps are still stuck.
      setError((e) => (e === copy.err.lost ? null : e));
      sentT.current = t;
      pending.current = pending.current.slice(batch.length);
    });
    // A failed batch must not poison the queue: later flushes still run (HUNT-3.5).
    flushing.current = run.catch(() => undefined);
    return run;
  }, [start.huntId, hz]);
  /** Flush everything, waiting for the pace to allow it (before a dig or giving up). */
  const flushAll = useCallback(async (): Promise<void> => {
    for (let i = 0; i < 40 && pending.current.length > 0; i++) {
      await flush();
      if (pending.current.length > 0)
        await new Promise((ok) => window.setTimeout(ok, 250));
    }
  }, [flush]);
  useEffect(() => {
    const id = window.setInterval(() => {
      if (pending.current.length > 0)
        flush().catch(() => setError(copy.err.lost));
    }, 800);
    return () => window.clearInterval(id);
  }, [flush]);

  const onStep = useCallback(
    (t: Tile) => {
      pending.current.push(t);
      setSteps((n) => n + 1);
      setSeen((m) => reveal(m, [t], r));
      setPrints((p) => [...p.slice(-120), { ...t, t: performance.now() }]);
      atRef.current = t;
      trail.current.push(t);
      setAt(t);
    },
    [r]
  );
  const onStepRef = useRef(onStep);
  useEffect(() => {
    onStepRef.current = onStep;
  });
  const go = useCallback(
    (route: Tile[]) => {
      if (!walked) markHintSeen('hunt');
      setWalked(true);
      void walker.walk(route, at, onStep);
    },
    [walker, at, walked, onStep]
  );
  const input = useRoute(island.terrain, at, walker.busy || busy, go);

  // Free movement in 3D: the renderer walks the explorer and hands us each tile step.
  const walkedRef = useRef(walked);
  const driveFrom = useCallback(
    (from: Tile): Drive => ({
      start: from,
      blocked: (x: number, y: number) =>
        !walkable(island.terrain, x, y) ||
        flooded(coast, { x, y }, tideRef.current),
      ground: (x: number, y: number) => {
        const i = y * GRID_W + x;
        return hz.quicksand.has(i)
          ? 'quicksand'
          : hz.thicket.has(i)
            ? 'thicket'
            : 'open';
      },
      onStep: (t: Tile) => {
        if (!walkedRef.current) {
          walkedRef.current = true;
          markHintSeen('roam');
          setWalked(true);
        }
        onStepRef.current(t);
      },
    }),
    [island.terrain, coast, hz]
  );
  // The 3D island loads after the hunt opens, so the 2D walker may already be moving: hand over
  // once it has stopped, from the live tile, so the two never report steps from different tiles
  // (HUNT-3.6).
  const driving = useRef(false);
  useEffect(() => {
    if (h3d === null || walker.busy || driving.current) return;
    driving.current = true;
    h3d.drive(driveFrom(atRef.current));
  }, [h3d, walker.busy, driveFrom]);
  useEffect(
    () => () => {
      driving.current = false;
      h3d?.drive(null);
    },
    [h3d]
  );
  useEffect(() => {
    resync.current = () => {
      const t = confirmed.current;
      atRef.current = t;
      trail.current.push(t);
      setAt(t);
      walker.reset(t);
      if (h3d !== null && driving.current) h3d.drive(driveFrom(t));
      toast(copy.hunt.resynced);
      app.announce(copy.hunt.resynced);
    };
  });

  // Ghosts (ADV-6.6, ADV-6.7): others on this island now, and our own ping while we move.
  // Two ways (ADV-6.8): off means you see no ghosts and nobody sees yours. Remembered per device.
  const [ghostsOn, setGhostsOn] = useState(
    () => readFlag('iom:ghosts') !== 'off'
  );
  useEffect(() => {
    h3d?.showGhosts(ghostsOn);
    writeFlag('iom:ghosts', ghostsOn ? 'on' : 'off');
  }, [h3d, ghostsOn]);
  useEffect(() => {
    if (h3d === null || !app.init.user.loggedIn) return;
    if (readFlag('iom:ghostNote') === 'seen') return;
    writeFlag('iom:ghostNote', 'seen');
    toast(copy.hunt.ghostNote);
    app.announce(copy.hunt.ghostNote);
  }, [h3d, app]);
  useEffect(() => {
    if (h3d === null || !app.init.user.loggedIn || !ghostsOn) return;
    const me = app.init.user.name;
    return listenGhosts(ghostChannel(app.init.day), (m) => {
      if (m.name !== me) h3d.ghost(m);
    });
  }, [h3d, app.init, ghostsOn]);
  const lastPing = useRef('');
  useEffect(() => {
    if (h3d === null || !app.init.user.loggedIn || !ghostsOn) return;
    const id = window.setInterval(() => {
      const key = `${at.x},${at.y}`;
      if (key === lastPing.current) return;
      lastPing.current = key;
      void post('/hunt/ghost', { huntId: start.huntId }).catch(() => undefined);
    }, GHOST_EVERY_MS);
    return () => window.clearInterval(id);
  }, [h3d, app.init, at, start.huntId, ghostsOn]);

  // The crowd's paths (ADV-6.5): where today's hunters walked, worn into the island.
  useEffect(() => {
    if (h3d === null) return;
    let live = true;
    get<WearResponse>('/wear').then(
      (w) => live && h3d.setWear(decodeWear(w.levels)),
      () => undefined
    );
    return () => {
      live = false;
    };
  }, [h3d]);

  // Reddit on the island (ADV-6.1, ADV-6.3): your flair hat, and the sign for whoever named it.
  useEffect(() => {
    if (h3d === null) return;
    h3d.setHat(app.init.user.tier);
    const by = app.init.island.namedBy;
    h3d.setSign(
      island.name,
      by === null ? null : fmt(copy.hunt.namedBy, { name: by }),
      PLAQUE_FONT
    );
  }, [h3d, app.init, island.name]);

  // Keys in 3D: hold to move, Shift to run.
  useDriveKeys(h3d);

  // The tide (ADV-1, ADV-4.2): each wave takes 3 s to roll in; the server ends the hunt at 150 s.
  const outOfTime = useRef(false);
  const endByTide = useRef<() => Promise<void>>(async () => undefined);
  useEffect(() => {
    const id = window.setInterval(() => {
      if (born.current === 0) return;
      const el = (performance.now() - born.current) / 1000;
      const lv = tideLevel(el);
      if (lv > tideRef.current && el < HUNT_SECONDS) {
        toast(copy.hunt.tideRising);
        app.announce(copy.hunt.tideRising);
        setTideLv(lv);
      }
      tideRef.current = lv;
      let smooth = 0;
      for (const [f] of TIDE_WAVES)
        smooth += Math.max(0, Math.min(1, (el - f * HUNT_SECONDS) / 3));
      h3d?.setTide(smooth);
      setLeft(Math.max(0, HUNT_SECONDS - el));
      if (el >= HUNT_SECONDS && !outOfTime.current) {
        outOfTime.current = true;
        void endByTide.current();
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [h3d, app]);

  /** The end of the hunt on the island first (ADV-5), then the result screen. */
  const end = async (rev: Reveal, finalHoles: Tile[]): Promise<void> => {
    if (h3d !== null) {
      const votes = chart.trueVotes + chart.cursedVotes;
      await h3d.cinematic({
        kind: rev.found ? 'found' : rev.reason === 'tide' ? 'tide' : 'missed',
        chest: rev.chest,
        label: chart.captain
          ? copy.hunt.plaqueCaptain
          : fmt(copy.hunt.plaque, { name: chart.author }),
        stamp:
          votes >= 3
            ? chart.trueVotes >= chart.cursedVotes
              ? 'true'
              : 'cursed'
            : null,
        font: PLAQUE_FONT,
      });
    }
    finish(rev, finalHoles);
  };

  const finish = (rev: Reveal, finalHoles: Tile[]): void => {
    app.setLastHunt({ chart, reveal: rev });
    // The day's chart already in? Then this reveal ends the sitting (DAY-9.5).
    journeys.huntEnded(
      { found: rev.found, gold: rev.gold, gaveUp: rev.reason === 'gaveUp' },
      app.init.user.chest?.grade != null
    );
    app.announce(
      rev.found
        ? fmt(chart.captain ? copy.reveal.foundCaptain : copy.reveal.found, {
            name: chart.author,
          })
        : missWords(rev, finalHoles).headline
    );
    void app.refresh();
    app.go({
      k: 'reveal',
      chart,
      reveal: rev,
      holes: finalHoles,
      trail: trail.current,
    });
  };
  useEffect(() => {
    ended.current = (rev) => void end(rev, holes);
  });

  const dig = async (): Promise<void> => {
    if (digging.current || busy || walker.busy || shovels <= 0) return;
    digging.current = true;
    setBusy(true);
    setError(null);
    try {
      await flushAll();
      if (
        tideRef.current > 0 &&
        flooded(coast, atRef.current, tideRef.current)
      ) {
        digging.current = false;
        setBusy(false);
        toast(copy.hunt.tideCovered);
        return;
      }
      play('dig');
      h3d?.pose('dig');
      await new Promise((ok) =>
        window.setTimeout(ok, reducedMotion() ? 0 : 1100)
      );
      h3d?.pose(null);
      // Any step taken while the shovel swung must reach the server before the dig does.
      await flushAll();
      const spot = atRef.current;
      // A hole you already dug can't hide the chest: keep the shovel (HUNT-4.8).
      if (holes.some((h) => h.x === spot.x && h.y === spot.y)) {
        digging.current = false;
        setBusy(false);
        toast(copy.hunt.dugHere);
        app.announce(copy.hunt.dugHere);
        return;
      }
      if (!reducedMotion())
        setPuffs((p) => [...p.slice(-3), { at: spot, t: performance.now() }]);
      const res = await post<DigResponse>('/hunt/dig', {
        huntId: start.huntId,
        at: spot,
      });
      const nextHoles = [...holes, spot];
      setHoles(nextHoles);
      setShovels(res.shovelsLeft);
      journeys.dug(3 - res.shovelsLeft);
      if (res.done && res.reveal !== undefined)
        return void end(res.reveal, nextHoles);
      // The last shovel's hint says which way the chest lies (HUNT-4.10).
      const line =
        res.lean !== undefined
          ? fmt(copy.hunt.lean, { way: copy.hunt.way[res.lean] })
          : holes.length === 0
            ? copy.hunt.miss1
            : copy.hunt.miss2;
      toast(line);
      app.announce(`${line} ${fmt(copy.hunt.shovels, { n: res.shovelsLeft })}`);
      digging.current = false;
      setBusy(false);
    } catch (e) {
      digging.current = false;
      setBusy(false);
      if (e instanceof ApiFailure && e.message === 'you already dug here') {
        toast(copy.hunt.dugHere);
        return;
      }
      setError(
        e instanceof ApiFailure && e.code === 'quota'
          ? copy.err.quota
          : copy.err.lost
      );
    }
  };

  const giveUp = async (): Promise<void> => {
    setConfirmQuit(false);
    setBusy(true);
    try {
      await flushAll().catch(() => undefined);
      const res = await post<{ reveal: Reveal }>('/hunt/giveup', {
        huntId: start.huntId,
      });
      await end(res.reveal, holes);
    } catch {
      setBusy(false);
      setError(copy.err.lost);
    }
  };

  useEffect(() => {
    endByTide.current = giveUp;
  });

  const report = async (): Promise<void> => {
    try {
      await post('/chart/report', { chartId: chart.id });
    } catch {
      // Reporting answers the same either way; nothing to retry.
    }
    toast(copy.err.reported);
    app.announce(copy.err.reported);
  };

  useKeys({
    ArrowUp: () => h3d === null && input.step(0, -1),
    ArrowDown: () => h3d === null && input.step(0, 1),
    ArrowLeft: () => h3d === null && input.step(-1, 0),
    ArrowRight: () => h3d === null && input.step(1, 0),
    w: () => h3d === null && input.step(0, -1),
    s: () => h3d === null && input.step(0, 1),
    a: () => h3d === null && input.step(-1, 0),
    d: () => h3d === null && input.step(1, 0),
    Enter: () => void input.confirm(),
    ' ': () => void dig(),
    m: () => setChartOpen((o) => !o),
    Escape: () => setChartOpen(false),
    '+': () => setZoom((z) => Math.min(2, z + 0.5)),
    '-': () => setZoom((z) => Math.max(0, z - 0.5)),
  });

  const scene = useMemo(
    () => ({
      island,
      seen,
      sailor: walker.pos,
      footprints: prints,
      holes,
      route: input.route,
      markers: [],
      link: false,
      highlight: null,
      puffs,
      hazards: { tide: tideLv, coast, quicksand: hz.quicksand },
    }),
    [
      island,
      seen,
      walker.pos,
      prints,
      holes,
      input.route,
      puffs,
      tideLv,
      coast,
      hz,
    ]
  );
  const by = chart.captain
    ? copy.common.captainBy
    : fmt(copy.common.by, { name: chart.author });

  const chartInfo = (
    <div className="flex items-center justify-between gap-2 px-1 pt-2">
      <span className="text-sm text-ink-soft">
        {by}
        {chart.note !== null && (
          <em className="block font-chart text-[16px] text-ink">
            “{copy.notes[chart.note]}”
          </em>
        )}
      </span>
      {!chart.captain && (
        // Still a button on every chart (COM-1.1), but quiet: in red it was the loudest thing
        // beside the map a player is trying to read.
        <Button kind="quiet" className="text-sm" onClick={() => void report()}>
          {copy.hunt.report}
        </Button>
      )}
    </div>
  );

  return (
    <div className="flex h-full">
      {/* Scrolls only when very large text makes the bars taller than the screen allows. */}
      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <SrTitle>{island.name}</SrTitle>
        {/* As tall as the ghosts toggle, so the island does not jump when it appears; the toggle's tap
            area reaches up to the bar's edge (above it would be clipped) and down into the island, 48 px in all;
            its offsets start inside the 1 px border (UI-6.6). */}
        <div className="flex min-h-10 flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1 text-sm">
          <span
            className="inline-flex gap-0.5"
            role="img"
            aria-label={fmt(copy.hunt.shovels, { n: shovels })}
          >
            {Array.from({ length: start.shovels }, (_, i) => (
              <ShovelIcon key={i} used={i >= shovels} />
            ))}
          </span>
          <span className="tabular text-seafoam">
            {fmt(copy.hunt.steps, { n: steps })}
          </span>
          {h3d !== null && app.init.user.loggedIn && (
            <button
              type="button"
              aria-pressed={ghostsOn}
              onClick={() => setGhostsOn((v) => !v)}
              className="relative z-10 ml-auto min-h-8 rounded-full border border-seafoam/50 px-2.5 text-xs text-seafoam before:absolute before:inset-x-0 before:-top-[5px] before:-bottom-[13px] before:content-['']"
            >
              {ghostsOn ? copy.hunt.ghostsOn : copy.hunt.ghostsOff}
            </button>
          )}
          <span
            className={`ml-auto tabular font-semibold ${left <= 30 ? 'rounded bg-hibiscus px-1.5 text-paper' : 'text-sun'}`}
            role="timer"
            aria-label={fmt(copy.hunt.timeLeft, { t: clock(left) })}
          >
            {clock(left)}
          </span>
          <span aria-live="polite" />
        </div>
        {/* The island never shrinks below about half the screen (UI-6.4). */}
        <div ref={viewRef} className="relative min-h-[50vh] flex-1">
          {/* Title card: which isle this is today (ADV-10.3). Decorative; the name is in SrTitle. */}
          <div
            aria-hidden
            className="isle-title pointer-events-none absolute inset-x-0 top-[22%] z-10 text-center text-paper [text-shadow:0_2px_12px_rgb(0_0_0/0.55)]"
          >
            <p className="font-title text-3xl sm:text-4xl">{island.name}</p>
            <p className="text-sm tracking-wide">
              {copy.biome[biomeFor(island.seed)].name}
            </p>
          </div>
          <IslandCanvas
            scene={scene}
            zoom={zoom}
            focus={walker.pos}
            onTap={(t) =>
              h3d !== null
                ? h3d.goTo(t)
                : walker.busy
                  ? walker.skip()
                  : input.onTap(t)
            }
            onHandle={setH3d}
            label={`${island.name}. ${fmt(copy.hunt.shovels, { n: shovels })}`}
          />
          {h3d !== null && coarse && (
            <Joystick
              label={copy.hunt.stick}
              showHint={!walked}
              onMove={(x, y) => h3d.input(x, y, false)}
              onTap={(cx, cy) => {
                const r = viewRef.current?.getBoundingClientRect();
                if (r === undefined) return;
                const t = h3d.tileAt(cx - r.left, cy - r.top);
                if (t !== null) h3d.goTo(t);
              }}
            />
          )}
          {/* The minimap is capped by screen width, not text size, so large text keeps room for hints. */}
          <button
            type="button"
            onClick={() => setChartOpen(true)}
            aria-label={copy.hunt.chartOpen}
            className="parchment absolute right-3 top-2 w-[min(6rem,26vw)] p-1 sm:w-[min(8rem,26vw)] lg:hidden"
          >
            <ChartView
              island={island}
              pieces={chart.pieces}
              depth={chart.depth}
              captain={chart.captain}
              label={by}
            />
          </button>
          <div className="absolute left-3 right-[calc(min(6rem,26vw)+1.25rem)] top-2 flex max-h-[calc(100%-1rem)] flex-col gap-2 overflow-y-auto sm:right-[calc(min(8rem,26vw)+1.25rem)] lg:right-3">
            {/* One hint at a time (UI-4.4): walking retires the walk hint, then digging is next. */}
            {walked ? (
              // "You have 3 shovels" is wrong after the first dig, so the hint retires then.
              holes.length === 0 && <Hint k="dig" />
            ) : (
              <Hint k={h3d !== null ? 'roam' : 'hunt'} />
            )}
            {error !== null && (
              <button
                type="button"
                onClick={() =>
                  void flush().then(
                    () => setError(null),
                    () => undefined
                  )
                }
                className="rounded-[6px] bg-lagoon-2 px-3 py-2 text-left text-sm"
                role="alert"
              >
                {error}{' '}
                <span className="text-sun underline">{copy.err.retry}</span>
              </button>
            )}
          </div>
          {chartOpen && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-lagoon/40 p-3 anim-fade lg:hidden">
              <div className="parchment w-full max-w-[460px] p-2 opacity-[0.92]">
                <ChartView
                  island={island}
                  pieces={chart.pieces}
                  depth={chart.depth}
                  captain={chart.captain}
                  label={by}
                />
                {chartInfo}
                <div className="flex justify-end px-1 pt-2">
                  <Button onClick={() => setChartOpen(false)}>
                    {copy.hunt.chartClose}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
        {/* Wraps instead of pushing Dig off a 280 px screen or under large text (UI-6.4). */}
        <div className="flex flex-wrap items-center gap-1.5 px-2 py-3 sm:gap-2 sm:px-3">
          <Button
            kind="quiet"
            className="text-foam"
            onClick={() => setConfirmQuit(true)}
            disabled={busy}
          >
            {copy.hunt.giveup}
          </Button>
          <div className="ml-auto flex gap-1">
            <Button
              kind="light"
              className="w-11 px-0 sm:w-12"
              label={copy.hunt.zoomOut}
              onClick={() => setZoom((z) => Math.max(0, z - 0.5))}
            >
              −
            </Button>
            <Button
              kind="light"
              className="w-11 px-0 sm:w-12"
              label={copy.hunt.zoomIn}
              onClick={() => setZoom((z) => Math.min(2, z + 0.5))}
            >
              +
            </Button>
          </div>
          <Sparks>
            <Button
              kind="gold"
              className="min-w-20 sm:min-w-28"
              onClick={() => void dig()}
              disabled={busy || walker.busy || shovels <= 0}
            >
              {copy.hunt.dig}
            </Button>
          </Sparks>
        </div>
      </div>
      {/* Wide screens (UI-3.4): the chart sits beside the island, full size and always open, so
          the player compares map and island at a glance instead of toggling an overlay. */}
      <aside className="hidden w-[min(420px,36vw)] shrink-0 flex-col justify-center p-3 lg:flex">
        <div className="parchment p-2">
          <ChartView
            island={island}
            pieces={chart.pieces}
            depth={chart.depth}
            captain={chart.captain}
            label={by}
          />
          {chartInfo}
        </div>
      </aside>
      <Sheet
        open={confirmQuit}
        onClose={() => setConfirmQuit(false)}
        title={copy.hunt.confirmGiveup}
      >
        <div className="flex justify-end gap-2">
          <Button onClick={() => setConfirmQuit(false)}>
            {copy.common.back}
          </Button>
          <Button kind="gold" onClick={() => void giveUp()}>
            {copy.hunt.giveup}
          </Button>
        </div>
      </Sheet>
    </div>
  );
};
