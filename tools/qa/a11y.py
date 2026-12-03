"""axe-core on all twelve screens of the loop, at phone size (UI-6, docs/17 pass 5).

    npm i --no-save axe-core                 # once; not a project dependency
    npm run build && PREVIEW_DAY=2026-12-06 node --experimental-strip-types tools/preview/server.ts &
    python3 tools/qa/a11y.py

Prints "scanned <screen>: N violations" for splash, open, Practice, Dispatch, Pick, hunt, reveal,
bury, chart, Ink check, result and boards, then each violation with up to four offending nodes.
Exits 1 if any screen has a violation. Restart the preview server before each run.
"""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
from chrome_path import chrome  # noqa: E402
from playwright.sync_api import sync_playwright

AXE = open(os.path.join(HERE, '..', '..', 'node_modules', 'axe-core', 'axe.min.js')).read()
BASE = f"http://localhost:{os.environ.get('PORT', '5180')}"
total = [0]
seen = {}

def scan(pg, where):
    pg.add_script_tag(content=AXE)
    r = pg.evaluate("""async () => { const r = await axe.run(document, {resultTypes: ['violations'],
        rules: {'region': {enabled: false}}}); return r.violations.map(v => ({id: v.id, impact: v.impact, help: v.help,
        nodes: v.nodes.slice(0, 4).map(n => (n.target.join(' ') + ' :: ' + (n.failureSummary || '').split('\\n').slice(1, 3).join(' ')).slice(0, 220))})) }""")
    total[0] += len(r)
    print(f'scanned {where}: {len(r)} violations', flush=True)
    for v in r:
        key = (v['id'], where)
        print(f"[{where}] {v['impact']} {v['id']}: {v['help']}")
        for n in v['nodes']:
            print('     ', n)

with sync_playwright() as p:
    b = p.chromium.launch(**chrome(), args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1, has_touch=True, is_mobile=True)
    pg = ctx.new_page()
    btn = lambda t: pg.get_by_role("button", name=t).first
    pg.goto(f"{BASE}/splash.html"); pg.wait_for_timeout(1500); scan(pg, 'splash')
    pg.goto(f"{BASE}/game.html"); pg.wait_for_timeout(2500); scan(pg, 'open')
    btn('Try it').click(); pg.wait_for_timeout(3000); scan(pg, 'practice')
    btn('Skip').click(); pg.wait_for_timeout(1200); scan(pg, 'dispatch')
    btn("Today’s island →").click(); pg.wait_for_timeout(1500); scan(pg, 'pick')
    btn('Follow this chart').click(); pg.wait_for_timeout(3500); scan(pg, 'hunt')
    # One shovel per hole (HUNT-4.8): keep stepping to a fresh tile and digging until the reveal shows.
    for k in ['w', 'd', 'w', 'a', 's', 'd', 'w', 'a']:
        if pg.get_by_role("button", name="Skip").count(): break
        pg.keyboard.down(k); pg.wait_for_timeout(1000); pg.keyboard.up(k); pg.wait_for_timeout(500)
        pg.keyboard.press('Space'); pg.wait_for_timeout(3500)
    pg.wait_for_timeout(2000); scan(pg, 'reveal')
    btn('Skip').click(); pg.wait_for_timeout(1000)
    btn('Bury your chest').click(); pg.wait_for_timeout(2500); scan(pg, 'bury')
    for k in ['ArrowUp'] * 6:
        pg.keyboard.press(k); pg.wait_for_timeout(120)
    btn('Bury it here').click(); pg.wait_for_timeout(2500); scan(pg, 'chart')
    import urllib.request
    ch = json.loads(urllib.request.urlopen(f"{BASE}/api/init").read())["user"]["chest"]["at"]
    if btn("Got it, hide this").count(): btn("Got it, hide this").click(); pg.wait_for_timeout(400)
    box = next(bb for c in pg.locator("main svg").all() if (bb := c.bounding_box()) and bb["width"] > 250 and abs(bb["width"] - bb["height"]) < 4)
    pg.get_by_role("button", name="X", exact=True).click(); pg.wait_for_timeout(200)
    pg.mouse.click(box["x"] + (ch["x"] + .5) * box["width"] / 40, box["y"] + (ch["y"] + .5) * box["height"] / 40); pg.wait_for_timeout(300)
    btn('Submit chart').click(); pg.wait_for_timeout(4000); scan(pg, 'ink')
    btn('Continue').click(); pg.wait_for_timeout(2000); scan(pg, 'result')
    btn('Leaderboards').click(); pg.wait_for_timeout(2000); scan(pg, 'boards')
    b.close()
sys.exit(1 if total[0] else 0)
