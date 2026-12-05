// Website checks (SHIP-9.2, SHIP-9.3): the committed site matches its sources and loads nothing
// from anywhere else.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { renderPages } from '../tools/site/build.mjs';
import { STATS } from '../tools/site/doc.mjs';

// fileURLToPath, not URL.pathname: on Windows the latter gives "/C:/..." and breaks every read.
const SITE = fileURLToPath(new URL('../site/', import.meta.url));
// A Windows checkout may hold CRLF files; compare and match on LF.
const readText = (path) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

test('SHIP-9.3 the site pages, including Privacy and Terms, match their sources', () => {
  for (const [file, html] of Object.entries(renderPages()))
    assert.equal(
      readText(join(SITE, file)),
      html,
      `site/${file} is stale: run node tools/site/build.mjs`
    );
});

test('SHIP-9.6 every sitemap page and every menu link has a committed page', () => {
  // A checkout holds only committed files, so this fails in CI if a page is git-ignored (#304).
  const paths = [
    ...readText(join(SITE, 'sitemap.xml')).matchAll(/<loc>https?:\/\/[^/<]+(\/[^<]*)<\/loc>/g),
  ].map((m) => m[1]);
  assert.ok(paths.includes('/atlas'), 'the sitemap lists the Atlas');
  const layout = readText(
    fileURLToPath(new URL('../tools/site/pages/_layout.html', import.meta.url))
  );
  for (const m of layout.matchAll(/href="(\/[a-z-]*)"/g)) paths.push(m[1]);
  for (const p of new Set(paths)) {
    const file = p === '/' ? 'index.html' : `${p.slice(1)}.html`;
    assert.ok(existsSync(join(SITE, file)), `${p} has no page: site/${file} is missing`);
  }
  assert.match(readText(join(SITE, 'atlas.html')), /data-atlas/);
});

test('SHIP-9.3 Privacy and Terms carry the policies word for word', () => {
  const privacy = readText(join(SITE, 'privacy.html'));
  const terms = readText(join(SITE, 'terms.html'));
  assert.match(privacy, /<h1>Isle of Maybe: Privacy Policy<\/h1>/);
  assert.match(privacy, /Nothing is sold, and nothing is used to train AI/);
  assert.match(terms, /<h1>Isle of Maybe: Terms of Use<\/h1>/);
  assert.doesNotMatch(terms, /href="PRIVACY\.md"/);
});

test('SHIP-9.2 pages and styles load only the site’s own files', () => {
  const files = readdirSync(SITE).filter((f) => f.endsWith('.html'));
  for (const f of files) {
    const html = readText(join(SITE, f));
    // Links out are fine; anything the browser fetches by itself must be local.
    for (const tag of html.match(/<(script|img|source|video|link)\b[^>]*>/g) ??
      [])
      if (!tag.includes('rel="canonical"'))
        assert.doesNotMatch(
          tag,
          /(src|href|poster)="(https?:)?\/\//,
          `${f}: ${tag}`
        );
    assert.doesNotMatch(
      html,
      /style="/,
      `${f} has an inline style (blocked by the CSP)`
    );
    assert.doesNotMatch(
      html,
      /<script>(?!<\/script>)/,
      `${f} has an inline script`
    );
  }
  const css = readText(join(SITE, 'assets/site.css'));
  assert.doesNotMatch(css, /url\(['"]?(https?:)?\/\//);
  assert.match(readText(join(SITE, '_headers')), /default-src 'self'/);
});

test('SHIP-9.5 the policy pages have a header, facts card, contents list and summary', () => {
  for (const file of ['privacy.html', 'terms.html']) {
    const html = readText(join(SITE, file));
    assert.match(html, /class="doc-hero"/, `${file}: header`);
    assert.match(
      html,
      /Effective \d{1,2} \w+ \d{4}/,
      `${file}: effective date`
    );
    assert.match(html, /\d+ min read/, `${file}: reading time`);
    assert.match(html, /<dl class="facts">/, `${file}: facts card`);
    assert.match(
      html,
      /<nav class="toc" aria-label="On this page">/,
      `${file}: contents`
    );
    const sections = [...html.matchAll(/<section[^>]* id="([^"]+)">/g)].map(
      (m) => m[1]
    );
    assert.ok(sections.length >= 8, `${file}: sections`);
    for (const id of sections)
      assert.ok(
        html.includes(`href="#${id}"`),
        `${file}: contents links #${id}`
      );
  }
  assert.match(
    readText(join(SITE, 'privacy.html')),
    /<section class="tldr" id="the-short-version">/
  );
});

test('SHIP-9.5 every table cell carries its column name for the phone layout', () => {
  const html = readText(join(SITE, 'privacy.html'));
  const cells = html.match(/<td\b[^>]*>/g) ?? [];
  assert.ok(cells.length > 20);
  for (const c of cells) assert.match(c, /data-label="[^"]+"/, c);
});

test('SHIP-9.5 every policy section has an icon, and the short version is tiles', () => {
  for (const file of ['privacy.html', 'terms.html']) {
    const html = readText(join(SITE, file));
    const sections = html.split('<section').length - 1;
    assert.ok(sections >= 8, file);
    assert.equal(
      html.split('class="h-icon"').length - 1,
      sections,
      `${file}: an icon per section`
    );
    assert.ok(html.includes('class="stats"'), `${file}: at-a-glance strip`);
  }
  const privacy = readText(join(SITE, 'privacy.html'));
  assert.ok(
    privacy.split('class="tile-icon"').length - 1 >= 4,
    'short version tiles'
  );
  assert.ok(privacy.includes('class="pill k-short"'), 'a retention pill');
});

test('SHIP-9.5 the at-a-glance numbers are stated in the policy text itself', () => {
  const privacy = readText(join(SITE, '..', 'PRIVACY.md')).toLowerCase();
  for (const needle of [
    '30 days',
    '2 days',
    'no ads, trackers or third-party analytics',
    'not stored',
  ])
    assert.ok(privacy.includes(needle), `PRIVACY.md says: ${needle}`);
  const terms = readText(join(SITE, '..', 'TERMS.md')).toLowerCase();
  for (const needle of [
    'is free',
    '13 or older',
    'one account per player',
    'win',
  ])
    assert.ok(terms.includes(needle), `TERMS.md says: ${needle}`);
  assert.equal(STATS.privacy.length, 4);
  assert.equal(STATS.terms.length, 4);
});

test('SHIP-9.8 the site describes the game to machines', () => {
  const home = readFileSync(join(SITE, 'index.html'), 'utf8');
  const ld = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(home);
  assert.ok(ld, 'home page has JSON-LD');
  const data = JSON.parse(ld[1]);
  assert.equal(data['@type'], 'VideoGame');
  assert.equal(data.name, 'Isle of Maybe');
  const llms = readFileSync(join(SITE, 'llms.txt'), 'utf8');
  assert.match(llms, /^# Isle of Maybe/);
  assert.match(readFileSync(join(SITE, 'sitemap.xml'), 'utf8'), /\/atlas</);
});
