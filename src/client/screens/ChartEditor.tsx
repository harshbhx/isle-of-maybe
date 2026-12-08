// W7 · Chart editor (CHART-2): the island disappears; only the coastline and dock are printed.
// Stamps from the fixed set, one snapped path, one X. Touch, mouse and keyboard (CHART-2.4).
// First time: a 4-step coach strip; on touch, labelled stamps, a loupe and a tap of vibration (ADV-9).
import { journeys } from '../journeys.ts';
import { useReducer, useRef, useState, type PointerEvent } from 'react';
import type { ChartSubmitResponse } from '../../shared/api.ts';
import { MAX_SEGMENTS, MAX_STAMPS } from '../../shared/chart.ts';
import { LANDMARK_GLYPHS, X_GLYPH } from '../../shared/glyphs.ts';
import {
  LANDMARK_TYPES,
  type Depth,
  type LandmarkType,
  type Tile,
} from '../../shared/types.ts';
import { useApp } from '../app-context.ts';
import { ChartView } from '../components/ChartView.tsx';
import { Glyph } from '../components/Glyph.tsx';
import { Banner, Button, Sheet, Title } from '../components/ui.tsx';
import { copy, fmt } from '../copy.ts';
import { useKeys } from '../island/input.ts';
import { useHint } from '../lib/hints.ts';
import { NOTE_IDS, type NoteId } from '../../shared/notes.ts';
import { ApiFailure, post } from '../lib/api.ts';
import * as ed from '../lib/editor.ts';
import { px } from '../lib/geom.ts';
import { play } from '../lib/sound.ts';
import { InkCheck } from './InkCheck.tsx';

/** How much the touch loupe magnifies the chart under the finger (ADV-9.4). */
const LOUPE_ZOOM = 2.4;

type Action =
  | { k: 'place'; tool: ed.Tool; at: Tile }
  | { k: 'select'; sel: ed.Sel }
  | { k: 'move'; to: Tile; record: boolean }
  | { k: 'remove' }
  | { k: 'undo' }
  | { k: 'clear' }
  | { k: 'cycle'; dir: 1 | -1 };

const reduce = (s: ed.EditorState, a: Action): ed.EditorState => {
  switch (a.k) {
    case 'place':
      return ed.place(s, a.tool, a.at);
    case 'select':
      return { ...s, sel: a.sel };
    case 'move':
      return ed.moveSel(s, a.to, a.record);
    case 'remove':
      return ed.removeSel(s);
    case 'undo':
      return ed.undo(s);
    case 'clear':
      return ed.clear(s);
    case 'cycle':
      return ed.cycle(s, a.dir);
  }
};

const selTile = (s: ed.EditorState): Tile | null => {
  if (s.sel === null) return null;
  const p = s.pieces[s.sel.piece];
  if (p === undefined) return null;
  if (p.k === 'path') return p.pts[s.sel.point ?? 0] ?? null;
  return { x: p.x, y: p.y };
};

export const ChartEditor = ({ at, depth }: { at: Tile; depth: Depth }) => {
  const app = useApp();
  const { island } = app;
  const [s, dispatch] = useReducer(reduce, undefined, ed.emptyEditor);
  const [tool, setTool] = useState<ed.Tool>({ k: 'stamp', t: 'palm' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [result, setResult] = useState<ChartSubmitResponse | null>(null);
  const [note, setNote] = useState<NoteId | null>(null);
  const [picking, setPicking] = useState(false);
  const svg = useRef<SVGSVGElement | null>(null);
  const drag = useRef<{ moved: boolean } | null>(null);
  const c = ed.counts(s.pieces);
  // Touch helpers (ADV-9.4): a loupe above the finger, and a light buzz on each snap.
  const touch = useRef(false);
  const [loupe, setLoupe] = useState<{
    x: number;
    y: number;
    u: number;
    v: number;
    w: number;
  } | null>(null);
  const coachHint = useHint('chart');
  const buzz = (): void => {
    if (touch.current) navigator.vibrate?.(8);
  };
  const lens = (e: PointerEvent<SVGSVGElement>): void => {
    if (e.pointerType !== 'touch') return;
    const r = e.currentTarget.getBoundingClientRect();
    setLoupe({
      x: e.clientX - r.left,
      y: e.clientY - r.top,
      u: (e.clientX - r.left) / r.width,
      v: (e.clientY - r.top) / r.height,
      w: r.width,
    });
  };

  const toTile = (e: PointerEvent<SVGSVGElement>): Tile => {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(
        39,
        Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * 40))
      ),
      y: Math.min(
        39,
        Math.max(0, Math.floor(((e.clientY - r.top) / r.height) * 40))
      ),
    };
  };
  const onDown = (e: PointerEvent<SVGSVGElement>): void => {
    touch.current = e.pointerType === 'touch';
    lens(e);
    const t = toTile(e);
    const hitSel = ed.hit(s.pieces, t);
    if (hitSel !== null) {
      dispatch({ k: 'select', sel: hitSel });
      drag.current = { moved: false };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    dispatch({ k: 'place', tool, at: t });
    play('quill');
    buzz();
  };
  const onMove = (e: PointerEvent<SVGSVGElement>): void => {
    if (e.buttons !== 0 || e.pointerType === 'touch') lens(e);
    if (drag.current === null) return;
    const t = toTile(e);
    const cur = selTile(s);
    if (cur !== null && cur.x === t.x && cur.y === t.y) return;
    dispatch({ k: 'move', to: t, record: !drag.current.moved });
    drag.current.moved = true;
    buzz();
  };
  const onUp = (): void => {
    drag.current = null;
    setLoupe(null);
  };

  // One submit per tap, even for taps in the same frame.
  const sending = useRef(false);
  const submit = async (): Promise<void> => {
    if (!c.hasX || busy || sending.current) return;
    sending.current = true;
    setBusy(true);
    setErr(null);
    try {
      const r = await post<ChartSubmitResponse>('/chart', {
        pieces: ed.submittable(s.pieces),
      });
      app.setMyChest({ depth, grade: r.ink.grade });
      journeys.chartSubmitted();
      void app.refresh();
      setResult(r);
    } catch (e) {
      sending.current = false;
      setBusy(false);
      setErr(
        e instanceof ApiFailure && e.code === 'quota'
          ? copy.err.quota
          : e instanceof ApiFailure && e.code === 'network'
            ? copy.err.network
            : copy.err.generic
      );
    }
  };

  const nudge = (dx: number, dy: number): void => {
    const cur = selTile(s);
    if (cur !== null)
      dispatch({
        k: 'move',
        to: { x: cur.x + dx, y: cur.y + dy },
        record: true,
      });
  };
  useKeys(
    {
      // N, not Tab: Tab must keep moving between the controls, or keyboard players are trapped
      // on the map and can never reach Submit (UI-6.1).
      n: () => dispatch({ k: 'cycle', dir: 1 }),
      ArrowUp: () => nudge(0, -1),
      ArrowDown: () => nudge(0, 1),
      ArrowLeft: () => nudge(-1, 0),
      ArrowRight: () => nudge(1, 0),
      Delete: () => dispatch({ k: 'remove' }),
      Backspace: () => dispatch({ k: 'remove' }),
      u: () => dispatch({ k: 'undo' }),
      z: () => dispatch({ k: 'undo' }),
      s: () =>
        setTool((t) => (t.k === 'stamp' ? t : { k: 'stamp', t: 'palm' })),
      p: () => setTool({ k: 'path' }),
      x: () => setTool({ k: 'x' }),
      Enter: () => {
        // Place the current tool at the selection, or the island centre, for keyboard-only charting.
        dispatch({ k: 'place', tool, at: selTile(s) ?? { x: 20, y: 20 } });
      },
    },
    result === null
  );

  if (result !== null)
    return <InkCheck pieces={s.pieces} chest={at} result={result} />;

  const sel = selTile(s);
  const stampFull = c.stamps >= MAX_STAMPS;
  // The coach moves on as each part of the chart exists (ADV-9.3).
  const coachStep = c.stamps === 0 ? 0 : c.steps === 0 ? 1 : !c.hasX ? 2 : 3;
  const coachOn = coachHint.show;
  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-2 p-3 anim-fade">
      <div className="flex items-center gap-2">
        <Title className="text-foam">{copy.chart.title}</Title>
        <div className="ml-auto flex gap-1">
          <Button
            kind="light"
            className="px-3"
            onClick={() => dispatch({ k: 'undo' })}
            disabled={s.history.length === 0}
          >
            {copy.chart.undo}
          </Button>
          <Button
            kind="light"
            className="px-3"
            onClick={() => dispatch({ k: 'clear' })}
            disabled={s.pieces.length === 0}
          >
            {copy.chart.clear}
          </Button>
        </div>
      </div>
      {coachHint.show && (
        <ol
          className="parchment anim-rise grid grid-cols-4 gap-1 rounded-[8px] p-1.5 text-center text-[12px] leading-tight text-ink"
          aria-label={copy.chart.coachTitle}
        >
          {copy.chart.coach.map((line, i) => (
            <li
              key={line}
              aria-current={i === coachStep ? 'step' : undefined}
              className={`rounded-[6px] px-1 py-1.5 ${i < coachStep ? 'bg-palm/15 text-ink-soft line-through' : i === coachStep ? 'bg-mango/45 font-semibold' : ''}`}
            >
              <span className="block font-display text-[15px]">{i + 1}</span>
              {line}
            </li>
          ))}
          <li className="col-span-4">
            <button
              type="button"
              onClick={coachHint.done}
              className="min-h-8 text-ink-soft underline relative before:absolute before:-inset-2 before:content-['']"
            >
              {copy.chart.coachDone}
            </button>
          </li>
        </ol>
      )}
      {/* A focus stop for keyboard charting: Enter places, arrows move (CHART-2.4, UI-6.1). */}
      {/* On wider screens the chart is capped by the viewport height, so the tools and Submit fit
          below it (UI-6.7). Phones keep the full width for drawing. */}
      <div
        className="parchment relative p-1.5 sm:mx-auto sm:w-full sm:max-w-[max(340px,calc(100dvh-420px))]"
        tabIndex={0}
        role="group"
        aria-label={copy.chart.mapLabel}
      >
        <ChartView
          island={island}
          pieces={s.pieces}
          depth={depth}
          label={copy.chart.title}
          svgProps={{
            ref: svg,
            onPointerDown: onDown,
            onPointerMove: onMove,
            onPointerUp: onUp,
            onPointerCancel: onUp,
            style: { touchAction: 'none', cursor: 'crosshair' },
          }}
        >
          {sel !== null && (
            <circle
              cx={px(sel.x)}
              cy={px(sel.y)}
              r={15}
              fill="none"
              stroke="#FFB21E"
              strokeWidth={3}
              strokeDasharray="5 3"
            />
          )}
        </ChartView>
        {loupe !== null && (
          <div
            aria-hidden
            className="pointer-events-none absolute z-10 h-28 w-28 overflow-hidden rounded-full border-4 border-ink/70 bg-paper shadow-[0_6px_0_rgba(43,29,18,0.3)]"
            style={{ left: loupe.x - 56, top: Math.max(-40, loupe.y - 150) }}
          >
            <div
              className="absolute"
              style={{
                width: loupe.w * LOUPE_ZOOM,
                left: 56 - loupe.u * loupe.w * LOUPE_ZOOM,
                top: 56 - loupe.v * loupe.w * LOUPE_ZOOM,
              }}
            >
              <ChartView
                island={island}
                pieces={s.pieces}
                depth={depth}
                label=""
              />
            </div>
            <span className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-hibiscus" />
          </div>
        )}
      </div>
      <p
        className="tabular text-center text-sm text-seafoam"
        aria-live="polite"
      >
        {fmt(copy.chart.budget, { s: c.stamps, p: c.steps })}
      </p>
      {/* Only where a keyboard is likely: phones don't need it. */}
      <p className="hidden text-center text-xs text-foam/80 pointer-fine:block">
        {copy.chart.keys}
      </p>
      <div
        role="toolbar"
        aria-label={copy.chart.stamps}
        className={`grid grid-cols-5 gap-1.5 sm:grid-cols-10 ${coachOn && coachStep === 0 ? 'coach-target' : ''}`}
      >
        {LANDMARK_TYPES.map((t: LandmarkType) => (
          <button
            key={t}
            type="button"
            aria-label={copy.landmark[t]}
            aria-pressed={tool.k === 'stamp' && tool.t === t}
            disabled={stampFull}
            onClick={() => setTool({ k: 'stamp', t })}
            className={`parchment flex min-h-16 flex-col items-center justify-center gap-0.5 px-0.5 py-1 disabled:opacity-40 ${tool.k === 'stamp' && tool.t === t ? 'outline outline-3 outline-mango' : ''}`}
          >
            <Glyph glyph={LANDMARK_GLYPHS[t]} size={26} color="#2B1D12" />
            <span className="text-[11px] leading-none text-ink-soft">
              {copy.landmark[t]}
            </span>
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <Button
          kind="light"
          className={coachOn && coachStep === 1 ? 'coach-target' : ''}
          pressed={tool.k === 'path'}
          onClick={() => setTool({ k: 'path' })}
          disabled={c.steps >= MAX_SEGMENTS && tool.k !== 'path'}
        >
          <svg width="22" height="12" aria-hidden>
            <path
              d="M2 6h18"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeDasharray="3 3"
              strokeLinecap="round"
            />
          </svg>
          {copy.chart.path}
        </Button>
        <Button
          kind="light"
          className={coachOn && coachStep === 2 ? 'coach-target' : ''}
          pressed={tool.k === 'x'}
          onClick={() => setTool({ k: 'x' })}
        >
          <Glyph glyph={X_GLYPH} size={20} color="#FF9DB0" /> {copy.chart.x}
        </Button>
        {s.sel !== null && (
          <Button
            kind="quiet"
            className="text-foam"
            onClick={() => dispatch({ k: 'remove' })}
          >
            {copy.chart.remove}
          </Button>
        )}
      </div>
      <button
        type="button"
        onClick={() => setPicking(true)}
        className="min-h-11 rounded-[6px] border border-dashed border-seafoam/60 px-3 text-left text-sm text-seafoam"
      >
        {copy.chart.note}:{' '}
        <em className="text-foam">
          {note === null ? copy.chart.noNote : copy.notes[note]}
        </em>
      </button>
      <Sheet
        open={picking}
        onClose={() => setPicking(false)}
        title={copy.chart.note}
      >
        <div className="grid max-h-[50vh] grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
          {[null, ...NOTE_IDS].map((n) => (
            <Button
              key={n ?? 'none'}
              kind="ink"
              pressed={note === n}
              className={`justify-start text-left ${note === n ? 'bg-mango/30' : ''}`}
              onClick={() => {
                setNote(n);
                setPicking(false);
              }}
            >
              {n === null ? copy.chart.noNote : copy.notes[n]}
            </Button>
          ))}
        </div>
      </Sheet>
      {/* Once there is an X, Submit sticks to the bottom of the scroll area, so it is never below the
          fold; before that it stays in place and covers nothing (UI-6.7). */}
      <div
        className={`flex flex-col gap-1 ${c.hasX ? 'sticky bottom-0 z-10 -mx-3 bg-lagoon px-3 pt-2 pb-3 shadow-[0_-8px_16px_rgba(0,0,0,0.18)]' : ''}`}
      >
        <Button
          kind="gold"
          className={`w-full ${coachOn && coachStep === 3 ? 'coach-target' : ''}`}
          disabled={!c.hasX || busy}
          onClick={() => void submit()}
        >
          {copy.chart.submit}
        </Button>
        {!c.hasX && (
          <p className="text-center text-sm text-seafoam">{copy.chart.needX}</p>
        )}
      </div>
      {err !== null && <Banner>{err}</Banner>}
    </div>
  );
};
