"""Splash text contrast over the key art (DAY-3.6, ADV-9.6): each line against the brightest pixel behind it.

    npm run build && PREVIEW_DAY=2026-12-10 node --experimental-strip-types tools/preview/server.ts &
    python3 tools/qa/splash_contrast.py

axe can't see through a background image, so this measures it: the splash is drawn with its text
hidden, and every text element's colour is checked against the brightest pixel in its own box, at
390 and 600 px wide. Run it on a snowy day (frost, 2026-12-10) and a bright one (tropical,
2026-12-05). Exits 1 if any line is under 4.5:1 (3:1 for large text).
"""
import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
from chrome_path import chrome  # noqa: E402
import os, sys
from PIL import Image
from playwright.sync_api import sync_playwright

BASE = f"http://localhost:{os.environ.get('PORT', '5180')}"
SHOT = '/tmp/splash-contrast.png'


def lum(c):
    def ch(v):
        v /= 255
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    return 0.2126 * ch(c[0]) + 0.7152 * ch(c[1]) + 0.0722 * ch(c[2])


TEXT = """[...document.querySelectorAll('main *')]
  .filter(e => !e.closest('button') && !e.closest('svg')
    && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()))
  .map(e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e);
    return { t: e.textContent.trim().slice(0, 32), c: c.color, fs: parseFloat(c.fontSize),
      fw: +c.fontWeight, b: [r.x, r.y, r.right, r.bottom] }; })
  .filter(e => e.b[2] > e.b[0])"""

failed = False
with sync_playwright() as p:
    b = p.chromium.launch(**chrome())
    for w in (390, 600):
        pg = b.new_page(viewport={'width': w, 'height': 512})
        pg.goto(f"{BASE}/splash.html")
        pg.wait_for_timeout(1800)
        els = pg.evaluate(TEXT)
        pg.add_style_tag(content='main *{visibility:hidden!important}')
        pg.wait_for_timeout(200)
        pg.screenshot(path=SHOT)
        pg.close()
        im = Image.open(SHOT).convert('RGB')
        lows = []
        for e in els:
            rgb = [int(float(v)) for v in e['c'][e['c'].index('(') + 1:-1].split(',')[:3]]
            x0, y0, x1, y1 = (int(v) for v in e['b'])
            bright = max((lum(im.getpixel((x, y))) for x in range(max(x0, 0), min(x1, w), 2)
                          for y in range(max(y0, 0), min(y1, 512), 2)), default=0)
            ratio = (lum(rgb) + 0.05) / (bright + 0.05)
            large = e['fs'] >= 24 or (e['fs'] >= 18.66 and e['fw'] >= 700)
            lows.append((ratio, 3.0 if large else 4.5, e['t']))
        bad = [x for x in lows if x[0] < x[1]]
        worst = min(lows)
        print(f"{w}px  worst {worst[0]:.2f} ({worst[2]})" + ''.join(f"\n  FAIL {r:.2f} < {need} {t}" for r, need, t in bad))
        failed = failed or bool(bad)
    b.close()
sys.exit(1 if failed else 0)
