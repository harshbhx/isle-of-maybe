// Website checks (SHIP-9.2, SHIP-9.3): the committed site matches its sources and loads nothing
// from anywhere else.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { renderPages } from '../tools/site/build.mjs';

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
