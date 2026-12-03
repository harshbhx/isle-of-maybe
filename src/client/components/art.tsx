// The chart room's drawings (UI-10): an engraved sea chart for wide frames, a sandbar of flagged
// posts for the boards, and small ink pictures for empty, error and loading states. All original,
// drawn in code, decorative only, and in the palette of docs/03-DESIGN.md.
import type { ReactNode } from 'react';

const TAU = Math.PI * 2;
const r2 = (n: number): number => Math.round(n * 10) / 10;
const polar = (cx: number, cy: number, r: number, a: number): string =>
  `${r2(cx + r * Math.cos(a))} ${r2(cy + r * Math.sin(a))}`;

/** A compass rose: rings, degree ticks and eight points, with its rhumb lines running off the sheet. */
const Rose = ({ cx, cy, r }: { cx: number; cy: number; r: number }) => {
  const ticks: string[] = [];
  for (let d = 0; d < 360; d += 5) {
    const a = (d * TAU) / 360;
    const long = d % 30 === 0;
    ticks.push(
      `M${polar(cx, cy, r, a)}L${polar(cx, cy, r - (long ? 12 : 6), a)}`
    );
  }
  const rhumbs: string[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16;
    rhumbs.push(`M${polar(cx, cy, r + 6, a)}L${polar(cx, cy, 2600, a)}`);
  }
  // Eight points: long cardinals, shorter intercardinals; each a slim diamond, half filled like an engraving.
  const points = Array.from({ length: 8 }, (_, i) => {
    const a = (i * TAU) / 8 - TAU / 4;
    const len = i % 2 === 0 ? r * 0.92 : r * 0.58;
    const w = i % 2 === 0 ? r * 0.11 : r * 0.08;
    const tip = polar(cx, cy, len, a);
    const left = polar(cx, cy, w, a - TAU / 4);
    const right = polar(cx, cy, w, a + TAU / 4);
    return {
      full: `M${cx} ${cy}L${left}L${tip}L${right}Z`,
      half: `M${cx} ${cy}L${left}L${tip}Z`,
    };
  });
  return (
    <g>
      <path d={rhumbs.join('')} strokeWidth={1} strokeOpacity={0.6} />
      <circle cx={cx} cy={cy} r={r} />
      <circle cx={cx} cy={cy} r={r - 18} strokeWidth={1} />
      <path d={ticks.join('')} strokeWidth={1} />
      {points.map((p, i) => (
        <g key={i}>
          <path d={p.full} />
          <path
            d={p.half}
            fill="currentColor"
            fillOpacity={0.7}
            stroke="none"
          />
        </g>
      ))}
      <circle cx={cx} cy={cy} r={4} fill="currentColor" stroke="none" />
    </g>
  );
};

// Rock marks and shoals placed once by hand, so the sheet never changes between visits.
const ROCKS: readonly (readonly [number, number])[] = [
  [880, 640],
  [930, 610],
  [968, 676],
  [1182, 790],
  [1224, 828],
  [1250, 770],
  [560, 230],
  [604, 258],
  [1460, 560],
  [1418, 610],
  [180, 300],
  [220, 340],
];
const SHOALS = [
  'M840 650c30-60 120-80 170-40s40 110-20 130-180-20-150-90z',
  'M1150 800c20-40 100-60 140-20s10 90-40 100-120-40-100-80z',
  'M520 240c30-30 90-30 110 0s-10 60-50 60-80-30-60-60z',
] as const;

/** A small ship under sail, in outline. */
const Ship = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-46 0c20 14 72 14 92 0l-8 14h-76z" />
    <path d="M-6 0v-70M22 0v-54" />
    <path d="M-4-66c22 10 22 40 0 54zM24-50c16 8 16 30 0 40z" />
    <path d="M-6-70l-14 6 14 4" />
    <path
      d="M-70 18c10-6 20-6 30 0s20 6 30 0M30 20c10-6 20-6 30 0"
      strokeWidth={1.5}
    />
  </g>
);

/**
 * The frame's engraved sea chart for screens 1024 px and wider (UI-10.1): compass roses, rhumb lines,
 * a graduated neat-line border, shoals and rocks, in foam at a whisper. No words, no motion.
 */
export const SeaChartBackdrop = () => (
  <svg
    className="pointer-events-none fixed inset-0 -z-10 hidden h-full w-full text-foam lg:block"
    viewBox="0 0 1600 1000"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
    focusable="false"
  >
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={0.09}
    >
      {/* Neat line: two rules with a graduated band between, like the border of an old chart. */}
      <rect x={24} y={24} width={1552} height={952} />
      <rect x={40} y={40} width={1520} height={920} strokeWidth={1} />
      <rect
        x={32}
        y={32}
        width={1536}
        height={936}
        strokeWidth={8}
        strokeDasharray="40 40"
        strokeLinecap="butt"
      />
      <Rose cx={300} cy={730} r={150} />
      <Rose cx={1330} cy={250} r={104} />
      {SHOALS.map((d) => (
        <path key={d} d={d} strokeDasharray="2 7" strokeWidth={2} />
      ))}
      <path
        d={ROCKS.map(([x, y]) => `M${x - 6} ${y}h12M${x} ${y - 6}v12`).join('')}
        strokeWidth={1.5}
      />
      <Ship x={760} y={180} />
      {/* A scale bar, ticked like the border. */}
      <g transform="translate(1180 905)">
        <path d="M0 0h300M0-8v16M300-8v16" />
        <path
          d="M0 0h300"
          strokeWidth={6}
          strokeDasharray="30 30"
          strokeLinecap="butt"
        />
      </g>
    </g>
  </svg>
);

/** A framed painting with a brass plaque (UI-10.2). The image is fetched only when this renders. */
export const Painting = ({
  src,
  plaque,
  children,
}: {
  src?: string;
  plaque: string;
  children?: ReactNode;
}) => (
  <figure className="anim-rise m-0 flex flex-col items-center">
    <div className="w-full rounded-[4px] bg-ink p-[7px] shadow-[0_10px_24px_rgba(5,40,42,0.45)]">
      <div className="overflow-hidden rounded-[2px] border-2 border-paper-2 bg-paper">
        {src !== undefined ? (
          <img
            src={src}
            alt=""
            width={900}
            height={686}
            loading="lazy"
            decoding="async"
            className="block aspect-[900/686] h-auto w-full object-cover"
          />
        ) : (
          children
        )}
      </div>
    </div>
    <figcaption className="-mt-3 flex items-center gap-2 rounded-[3px] border border-ink/40 bg-sun px-4 py-1 font-display text-[18px] text-ink shadow-[0_2px_0_rgba(43,29,18,0.35)]">
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-ink/50" />
      {plaque}
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-ink/50" />
    </figcaption>
  </figure>
);

/** Three flagged posts on a sandbar, the tallest with a chest at its foot: the boards' picture. */
export const SandbarPosts = () => (
  <svg
    viewBox="0 0 360 274"
    className="block h-auto w-full"
    aria-hidden="true"
    focusable="false"
  >
    <rect width="360" height="274" fill="var(--color-paper)" />
    {/* sky lines and gulls */}
    <g
      fill="none"
      stroke="var(--color-ink-soft)"
      strokeWidth={1.5}
      strokeLinecap="round"
    >
      <path d="M60 52q8-8 16 0q8-8 16 0" />
      <path d="M262 40q6-6 12 0q6-6 12 0" />
      <path d="M292 66q5-5 10 0q5-5 10 0" />
    </g>
    {/* sea */}
    <rect y="196" width="360" height="78" fill="var(--color-shallows)" />
    <g
      fill="none"
      stroke="var(--color-foam)"
      strokeWidth={2}
      strokeLinecap="round"
      opacity={0.8}
    >
      <path d="M16 228c10-6 20-6 30 0s20 6 30 0M250 244c10-6 20-6 30 0s20 6 30 0M120 256c10-6 20-6 30 0" />
    </g>
    {/* sandbar */}
    <path
      d="M40 206c40-34 240-34 280 0z"
      fill="var(--color-sand)"
      stroke="var(--color-ink)"
      strokeWidth={2}
    />
    {/* a palm on the left end */}
    <g
      stroke="var(--color-ink)"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M70 198c4-30 0-52-8-70" fill="none" />
      <path
        d="M62 128c-20-6-34 2-40 14 14-6 26-6 40-14zM62 128c-4-18-20-26-34-24 12 6 22 12 34 24zM62 128c14-14 32-14 42-6-14 0-28 2-42 6zM62 128c18 0 30 10 32 22-10-10-20-16-32-22z"
        fill="var(--color-jungle)"
      />
    </g>
    {/* posts: second, first, third */}
    {(
      [
        { x: 140, h: 96, flag: 'var(--color-paper-2)' },
        { x: 190, h: 132, flag: 'var(--color-mango)' },
        { x: 240, h: 76, flag: 'var(--color-paper-2)' },
      ] as const
    ).map((p) => (
      <g
        key={p.x}
        stroke="var(--color-ink)"
        strokeWidth={2}
        strokeLinejoin="round"
      >
        <rect
          x={p.x - 5}
          y={196 - p.h}
          width={10}
          height={p.h}
          fill="#9c6b3f"
        />
        <path d={`M${p.x + 5} ${200 - p.h}l34 9-34 9z`} fill={p.flag} />
        <path d={`M${p.x - 9} ${196 - p.h}h18`} />
      </g>
    ))}
    {/* the chest at the foot of the tallest post, lid open, gold showing */}
    <g stroke="var(--color-ink)" strokeWidth={2} strokeLinejoin="round">
      <rect x={168} y={182} width={30} height={18} fill="#9c6b3f" />
      <path d="M168 182l4-12h22l4 12z" fill="#b98250" />
      <circle cx={178} cy={180} r={4} fill="var(--color-sun)" />
      <circle cx={187} cy={178} r={4} fill="var(--color-mango)" />
      <path d="M168 191h30" />
    </g>
  </svg>
);

const Spot = ({ children, label }: { children: ReactNode; label?: string }) => (
  <svg
    viewBox="0 0 96 72"
    width={96}
    height={72}
    className="text-seafoam"
    aria-hidden="true"
    focusable="false"
    data-art={label}
  >
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </g>
  </svg>
);

/** An open chest with nothing in it: empty boards (UI-10.3). */
export const EmptyChestArt = () => (
  <Spot label="empty-chest">
    <path d="M24 40h48v20H24z" />
    <path d="M24 40l6-20h36l6 20" />
    <path d="M30 20l-2-10h40l-2 10" />
    <path d="M46 46h4v6h-4z" />
    <path d="M14 64h68" strokeDasharray="2 6" />
    <path d="M34 30h28" strokeOpacity={0.5} />
  </Spot>
);

/** A corked bottle bobbing on the swell with a note inside: something went wrong (UI-10.3). */
export const BottleArt = () => (
  <Spot label="bottle">
    <g transform="rotate(-18 48 36)">
      <path d="M24 30h34c6 0 10 4 10 8s-4 8-10 8H24c-4 0-6-3-6-8s2-8 6-8z" />
      <path d="M68 34h8v8h-8" />
      <path d="M30 36h22M30 40h16" strokeOpacity={0.6} />
    </g>
    <path d="M6 58c8-6 16-6 24 0s16 6 24 0 16-6 24 0 10 4 12 2" />
    <path d="M18 66c6-4 12-4 18 0M56 66c6-4 12-4 18 0" strokeOpacity={0.6} />
  </Spot>
);

/** A compass whose needle swings while something loads; still under reduced motion (UI-10.3). */
export const CompassArt = () => (
  <svg
    viewBox="0 0 64 64"
    width={56}
    height={56}
    className="text-seafoam"
    aria-hidden="true"
    focusable="false"
  >
    <g fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
      <circle cx={32} cy={32} r={26} />
      <path d="M32 6v6M32 52v6M6 32h6M52 32h6" />
    </g>
    <g className="anim-needle" style={{ transformOrigin: '32px 32px' }}>
      <path d="M32 12l5 20h-10z" fill="var(--color-mango)" />
      <path d="M32 52l5-20h-10z" fill="currentColor" fillOpacity={0.55} />
      <circle cx={32} cy={32} r={3} fill="var(--color-foam)" />
    </g>
  </svg>
);
