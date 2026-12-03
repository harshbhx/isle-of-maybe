"""A judge's cold play-through of the preview build, with a screenshot of every step (docs/17 pass 4).

    npm run build && PREVIEW_DAY=2026-12-06 node --experimental-strip-types tools/preview/server.ts &
    python3 tools/qa/walkthrough.py phone out/phone      # 390 x 844, touch
    python3 tools/qa/walkthrough.py desk out/desk        # 1440 x 900, keyboard

Splash, Practice Cove, Pick, a hunt with three digs, the reveal, bury, chart, Ink check, result and
the leaderboards. Console errors and warnings, missing buttons and tap timings go to OUTDIR/log.txt.
Restart the preview server between runs: its state is in memory. Adaptive quality is pinned so the
screenshots show what a real phone shows, not the slow software renderer's lowest level.
"""
import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
from chrome_path import chrome  # noqa: E402
import sys, time, json, os
from playwright.sync_api import sync_playwright

mode, out = sys.argv[1], sys.argv[2]
BASE = f"http://localhost:{os.environ.get('PORT', '5180')}"
os.makedirs(out, exist_ok=True)
ARGS = ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
log = []
def note(*a):
    s = ' '.join(str(x) for x in a); log.append(s); print(s, flush=True)

with sync_playwright() as p:
    b = p.chromium.launch(**chrome(), args=ARGS)
    if mode == 'desk':
        ctx = b.new_context(viewport={"width": 1440, "height": 900})
    else:
        ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    ctx.add_init_script("try { localStorage.setItem('iom:quality', 'fixed') } catch (e) {}")
    pg = ctx.new_page()
    pg.on("console", lambda m: note('console', m.type, m.text[:160]) if m.type in ('error', 'warning') else None)
    pg.on("pageerror", lambda e: note('pageerror', str(e)[:200]))
    n = [0]
    def shot(name):
        n[0] += 1
        pg.screenshot(path=f"{out}/{n[0]:02d}-{name}.png")
    names = lambda: [x.inner_text()[:30].replace('\n', ' ') for x in pg.get_by_role("button").all()][:14]
    btn = lambda t: pg.get_by_role("button", name=t).first
    def tap(t, wait=900):
        loc = btn(t)
        if loc.count():
            t0 = time.time(); loc.click(); pg.wait_for_timeout(wait); note('tap', t, f'{time.time()-t0:.2f}s'); return True
        note('MISSING button', t, names()); return False

    # The inline splash at feed size first.
    sp = b.new_page(viewport={"width": 390, "height": 512} if mode != 'desk' else {"width": 740, "height": 512})
    sp.goto(f"{BASE}/splash.html"); sp.wait_for_timeout(1500); sp.screenshot(path=f"{out}/00-splash.png"); sp.close()

    t0 = time.time()
    pg.goto(f"{BASE}/game.html")
    pg.wait_for_selector("button", timeout=20000)
    note('first button', f'{time.time()-t0:.2f}s')
    pg.wait_for_timeout(2500); shot('open'); note('open', names())
    tap('Try it', 2500); shot('practice')
    note('practice', names())
    # walk a little in practice with the keyboard
    for k in ['w', 'd', 'w']:
        pg.keyboard.down(k); pg.wait_for_timeout(500); pg.keyboard.up(k)
    pg.wait_for_timeout(800); shot('practice-walk'); note('practice after walk', names())
    tap('Skip', 1500); shot('after-practice'); note('after practice', names())
    for t in ["Today’s island →", "Today's island", "Today’s island"]:
        if btn(t).count(): tap(t, 1500); break
    shot('pick'); note('pick', names())
    tap('Follow this chart', 3500); shot('hunt'); note('hunt', names())
    pg.keyboard.down('w'); pg.wait_for_timeout(1200); pg.keyboard.up('w'); pg.wait_for_timeout(600); shot('hunt-walk')
    for k, ms in [('w', 2500), ('a', 1500), ('w', 1500)]:
        pg.keyboard.down(k); pg.wait_for_timeout(ms); pg.keyboard.up(k)
    pg.wait_for_timeout(500)
    pg.keyboard.press('Space'); pg.wait_for_timeout(3500); shot('dig1'); note('dig1', names())
    # One shovel per hole (HUNT-4.8): step onto a new tile before each of the next two digs.
    def step_count():
        t = pg.locator('text=/^\\d+ steps?$/').first
        return int(t.inner_text().split()[0]) if t.count() else -1
    # Keep stepping to a fresh tile and digging until the reveal shows: a slow first 3D frame or a
    # blocked direction can leave the explorer on a tile already dug, which the server refuses.
    def revealed():
        return pg.get_by_role('button', name='Skip').count() > 0 or btn('Bury your chest').count() > 0
    dirs = ['d', 'a', 's', 'w', 'd', 's', 'a', 'w']
    for i in range(8):
        if revealed(): break
        before = step_count()
        for k in dirs[i:] + dirs[:i]:
            pg.keyboard.down(k); pg.wait_for_timeout(1000); pg.keyboard.up(k); pg.wait_for_timeout(500)
            if step_count() != before: break
        pg.keyboard.press('Space'); pg.wait_for_timeout(3500)
    pg.wait_for_timeout(5000); shot('miss-reveal'); note('miss', names())
    tap('Skip', 1200); shot('after-rate'); note('after rate', names())
    tap('Bury your chest', 2000); shot('bury'); note('bury', names())
    for k in ['ArrowUp'] * 6:
        pg.keyboard.press(k); pg.wait_for_timeout(120)
    pg.wait_for_timeout(400); shot('bury-pick')
    tap('Bury it here', 2500); shot('chart'); note('chart', names())
    import urllib.request
    me = json.loads(urllib.request.urlopen(f"{BASE}/api/init").read())
    ch = me["user"]["chest"]["at"]
    if btn("Got it, hide this").count(): tap("Got it, hide this", 400)
    box = None
    for c in pg.locator("main svg").all():
        bb = c.bounding_box()
        if bb and bb["width"] > 250 and abs(bb["width"] - bb["height"]) < 4: box = bb; break
    if box:
        T = lambda x, y: (box["x"] + (x + 0.5) * box["width"] / 40, box["y"] + (y + 0.5) * box["height"] / 40)
        pg.get_by_role("button", name="X", exact=True).click(); pg.wait_for_timeout(200)
        pg.mouse.click(*T(ch["x"], ch["y"])); pg.wait_for_timeout(400)
        shot('chart-x')
    tap('Submit chart', 4000); shot('ink'); note('ink', names())
    tap('Continue', 2000); shot('result'); note('result', names())
    pg.mouse.wheel(0, 600); pg.wait_for_timeout(600); shot('result-scrolled')
    # The share confirm sheet: preview and exact text, then cancel (COM-2.1, COM-2.9).
    if tap('Share my chart', 2500):
        shot('share'); note('share', pg.locator('figcaption').all_inner_texts()); tap('Cancel', 600)
    tap('Leaderboards', 2000); shot('boards'); note('boards', names())
    open(f"{out}/log.txt", 'w').write('\n'.join(log))
    b.close()
