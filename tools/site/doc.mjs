// The policy pages (SHIP-9.3, SHIP-9.5): the Markdown's words, laid out as components. Nothing here changes what
// a policy says. It adds structure around it: a header, a facts card, a stat strip, summary tiles, icons, pills for
// "kept for" and "who can see it", anchored sections and a contents list. All plain HTML and CSS, no inline
// scripts or styles (SHIP-9.2).

/** Stroke icons on a 24 px grid, drawn for this site. */
const ICONS = {
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>',
  users:
    '<circle cx="9" cy="9" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 5.5a3.5 3.5 0 010 7M18 14.5c2 .8 3.5 2.6 3.5 5.5"/>',
  database:
    '<ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6M4 11.5v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  shield:
    '<path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  sliders:
    '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  phone:
    '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  smile:
    '<circle cx="12" cy="12" r="9"/><path d="M8.5 14c1 1.4 2.2 2 3.5 2s2.5-.6 3.5-2M9 9.5h.01M15 9.5h.01"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  refresh:
    '<path d="M20 11a8 8 0 00-14-4M4 4v4h4M4 13a8 8 0 0014 4M20 20v-4h-4"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  ghost:
    '<path d="M6 21V11a6 6 0 0112 0v10l-3-2-3 2-3-2z"/><path d="M10 11h.01M14 11h.01"/>',
  scale:
    '<path d="M12 4v16M6 20h12M5 7h14M5 7l-3 7a3 3 0 006 0zM19 7l-3 7a3 3 0 006 0z"/>',
  map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  flag: '<path d="M5 21V4M5 5h12l-2 4 2 4H5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  copyright:
    '<circle cx="12" cy="12" r="9"/><path d="M14.5 9.5a3.5 3.5 0 100 5"/>',
};

const icon = (name) =>
  `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name] ?? ICONS.shield}</svg>`;

/** Which icon heads which section, by what its title says. */
const SECTION_ICONS = [
  [/short version/i, 'shield'],
  [/stores/i, 'database'],
  [/other players/i, 'eye'],
  [/choices/i, 'sliders'],
  [/device/i, 'phone'],
  [/children/i, 'smile'],
  [/security/i, 'lock'],
  [/changes/i, 'refresh'],
  [/who can play/i, 'users'],
  [/fair/i, 'scale'],
  [/charts and shares/i, 'map'],
  [/reports/i, 'flag'],
  [/ghosts/i, 'ghost'],
  [/availability/i, 'clock'],
  [/warranty/i, 'shield'],
  [/intellectual/i, 'copyright'],
  [/contact/i, 'mail'],
];
const sectionIcon = (title) =>
  SECTION_ICONS.find(([re]) => re.test(title))?.[1] ?? 'shield';

/** The summary tiles take these in order. */
const TILE_ICONS = ['user', 'database', 'eye', 'shield', 'trash'];

/** The numbers worth seeing at a glance, each one stated in the policy text itself (a test checks they still are). */
export const STATS = {
  privacy: [
    ['30 days', 'Nearly all game data expires on its own'],
    ['2 days', 'Hunt and seen-tile records'],
    ['0', 'Ads, trackers or third-party analytics'],
    ['Not stored', 'Ghost positions: sent live, then gone'],
  ],
  terms: [
    ['Free', 'No purchases, real-money rewards or gambling'],
    ['13+', 'Old enough to use Reddit'],
    ['1 account', 'Per player: no farming finds or votes'],
    ["Reddit's rules", 'Win if the two ever conflict'],
  ],
};

export const slug = (s) =>
  s
    .replace(/<[^>]+>/g, '')
    .replace(/&[#a-z0-9]+;/gi, ' ')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const plain = (h) => h.replace(/<[^>]+>/g, '');

/** "Kept for" and "Who can see it" cells get a pill, so a long table can be scanned. */
const pillCells = (html) =>
  html.replace(
    /<td data-label="(Kept for|Who can see it)">(.*?)<\/td>/g,
    (_, label, inner) => {
      if (label === 'Kept for') {
        if (/^<b>Not stored/.test(inner))
          return `<td data-label="${label}"><span class="pill k-live">Not stored</span><span class="pill-note">${inner.replace(/^<b>Not stored\.?<\/b>\s*/, '')}</span></td>`;
        const m = /^(\d+) days?\b(.*)$/s.exec(inner);
        if (m) {
          const n = Number(m[1]);
          const cls = n <= 2 ? 'k-short' : n <= 30 ? 'k-mid' : 'k-long';
          return `<td data-label="${label}"><span class="pill ${cls}">${m[1]} day${n === 1 ? '' : 's'}</span><span class="pill-note">${m[2].replace(/^[,\s]+/, '')}</span></td>`;
        }
        return `<td data-label="${label}">${inner}</td>`;
      }
      const w = /^(Only you|Only the server|Everyone)\b(.*)$/s.exec(inner);
      if (w) {
        const cls = w[1] === 'Everyone' ? 'w-public' : 'w-private';
        return `<td data-label="${label}"><span class="pill ${cls}">${w[1]}</span><span class="pill-note">${w[2].replace(/^[,\s]+/, '')}</span></td>`;
      }
      return `<td data-label="${label}">${inner}</td>`;
    }
  );

/** The short version's bullets become tiles, each with an icon. */
const tiles = (blocks) =>
  blocks.map((b) => {
    if (!b.startsWith('<ul>')) return b;
    const items = [...b.matchAll(/<li>(.*?)<\/li>/gs)].map((m) => m[1]);
    return `<ul class="tiles">${items
      .map(
        (t, i) =>
          `<li><span class="tile-icon">${icon(TILE_ICONS[i % TILE_ICONS.length])}</span><p>${t}</p></li>`
      )
      .join('')}</ul>`;
  });

/**
 * @param {string} description what the page is, for the header
 * @param {string} html the Markdown rendered to HTML, one block per line
 * @param {(s: string) => string} esc HTML escaping
 */
export const docPage = (description, html, esc) => {
  const [h1 = '', ...rest] = html.split('\n');
  const kind = /terms/i.test(h1) ? 'terms' : 'privacy';
  const facts = [];
  let date = '';
  const body = [];
  for (const b of rest) {
    if (facts.length === 0 && b.startsWith('<p><b>Effective date:</b>')) {
      for (const part of b.slice(3, -4).split('<br>')) {
        const m = /^<b>([^<]+):<\/b>\s*(.*)$/.exec(part);
        if (!m) continue;
        if (m[1] === 'Effective date') date = m[2] ?? '';
        else facts.push([m[1], m[2]]);
      }
      continue;
    }
    body.push(b);
  }
  const intro = [];
  const sections = [];
  for (const b of body) {
    const h = /^<h2>(.*)<\/h2>$/.exec(b);
    if (h) sections.push({ title: h[1] ?? '', blocks: [] });
    else (sections.at(-1)?.blocks ?? intro).push(b);
  }
  const words = html
    .replace(/<[^>]+>/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 200));

  const toc = sections
    .map((x) => `<li><a href="#${slug(x.title)}">${plain(x.title)}</a></li>`)
    .join('');

  const sec = (x) => {
    const tldr = /short version/i.test(x.title);
    const cls = tldr
      ? ' class="tldr"'
      : /contact/i.test(x.title)
        ? ' class="contact"'
        : '';
    const num = /^(\d+)\.\s+(.*)$/.exec(x.title);
    const heading = `<h2><span class="h-icon">${icon(sectionIcon(x.title))}</span>${
      num ? `<span class="num">${num[1]}.</span>${num[2]}` : x.title
    }</h2>`;
    const blocks = (tldr ? tiles(x.blocks) : x.blocks).map(pillCells);
    return `<section${cls} id="${slug(x.title)}">\n${heading}\n${blocks.join('\n')}\n</section>`;
  };

  const stats = STATS[kind]
    .map(([n, t]) => `<li><b>${n}</b><span>${t}</span></li>`)
    .join('');

  return [
    '<div class="progress" aria-hidden="true"></div>',
    '<header class="doc-hero"><div class="wrap">',
    `<p class="eyebrow">${kind === 'terms' ? 'The rules of the game' : 'Your data'}</p>`,
    h1,
    `<p class="doc-lede">${esc(description)}</p>`,
    `<ul class="chips"><li>Effective ${date}</li><li>${minutes} min read</li><li>An independent app, not made or endorsed by Reddit</li></ul>`,
    '</div></header>',
    '<div class="edge" aria-hidden="true"></div>',
    '<div class="paper doc legal"><div class="doc-grid">',
    `<nav class="toc" aria-label="On this page"><p class="toc-title">On this page</p><ol>${toc}</ol></nav>`,
    '<article class="doc-body">',
    `<ul class="stats" aria-label="At a glance">${stats}</ul>`,
    facts.length
      ? `<dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`
      : '',
    ...intro,
    ...sections.map(sec),
    '<p class="to-top"><a href="#main">Back to top</a></p>',
    '</article>',
    '</div></div>',
  ]
    .filter(Boolean)
    .join('\n');
};
