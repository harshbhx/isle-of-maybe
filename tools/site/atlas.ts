// The Atlas page (SHIP-9.6): every island from Day 1 to today, coastline only, drawn in the browser
// from the shared generator, so the page grows by itself and makes no requests.
import { atlasDays, dayFacts, K, todayFacts } from './island-facts.ts';
import { H, W } from '../../src/shared/types.ts';

const DATE = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const NS = 'http://www.w3.org/2000/svg';

const card = (day: string, label: string): HTMLElement => {
  const f = dayFacts(day);
  const fig = document.createElement('figure');
  fig.className = 'atlas-card';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W * K} ${H * K}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `The coastline of Day ${f.number}, ${f.words}`);
  const coast = document.createElementNS(NS, 'path');
  coast.setAttribute('class', 'coast');
  coast.setAttribute('d', f.coast);
  const dock = document.createElementNS(NS, 'circle');
  dock.setAttribute('class', 'dock');
  dock.setAttribute('r', '7');
  dock.setAttribute('cx', String((f.dock.x + 0.5) * K));
  dock.setAttribute('cy', String((f.dock.y + 0.5) * K));
  svg.append(coast, dock);
  const cap = document.createElement('figcaption');
  const title = document.createElement('strong');
  title.textContent = `Day ${f.number}`;
  const meta = document.createElement('span');
  meta.textContent = `${label} · ${f.words}`;
  cap.append(title, meta);
  fig.append(svg, cap);
  return fig;
};

const root = document.querySelector<HTMLElement>('[data-atlas]');
if (root !== null) {
  const now = Date.now();
  const days = atlasDays(now);
  root.replaceChildren();
  if (days.length === 0) {
    const t = todayFacts(now);
    root.append(card(t.day, 'Sets sail 5 Dec'));
  } else
    days.forEach((d, i) =>
      root.append(card(d, i === 0 ? 'Today' : DATE.format(new Date(`${d}T00:00:00Z`))))
    );
  root.dataset.ready = 'true';
}
