"""Brand GIFs from the real game (SHIP-8): onboarding, the rising tide and a tour of the six biomes.

    npm run build && python tools/brand/gifs.py [onboarding] [tide] [biomes]

With no argument it makes the tide time-lapse and the biomes tour, in brand/gifs/. It starts its own preview on PORT (default 5191, so it
never collides with a preview someone is playing on 5180), plays the shipped client in Chrome and lays the
frames out as 900 x 600 GIFs: the caption on the lagoon and the phone playing beside it, like the other
brand GIFs. The biomes GIF is built from the stills in brand/biomes. Nothing is mocked except the
preview's in-memory store.
"""
import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
from chrome_path import chrome  # noqa: E402
import base64, json, os, subprocess, sys, tempfile, time, urllib.request
from io import BytesIO
from playwright.sync_api import sync_playwright
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PORT = os.environ.get("PORT", "5191")
BASE = f"http://localhost:{PORT}"
OUT = os.path.join(ROOT, "brand", "gifs")
TMP = tempfile.mkdtemp(prefix="iom-gifs-")
# "onboarding" is available by name but not in the default set: the explorer is visible now (ADV-3.6), but the
# scripted keys don't steer him around Practice Cove's rocks, so the coach never gets past step 2 and the frames
# are muddy. It needs a route (like tools/assets/captain-route.ts) before it is worth publishing.
WANT = [a for a in sys.argv[1:] if not a.startswith("--")] or ["tide", "biomes"]
DAY = os.environ.get("PREVIEW_DAY", "2026-12-10")  # judging day 2: a real day number and a Tropical island


def font(path):
    return base64.b64encode(open(os.path.join(ROOT, "node_modules/@fontsource", path), "rb").read()).decode()


WAVES = "data:image/svg+xml;base64," + base64.b64encode(open(os.path.join(ROOT, "src/client/assets/waves.svg"), "rb").read()).decode()
CSS = f"""
@font-face{{font-family:Atk;font-weight:400;src:url(data:font/woff2;base64,{font('bricolage-grotesque/files/bricolage-grotesque-latin-400-normal.woff2')})}}
@font-face{{font-family:Fra;font-weight:700;src:url(data:font/woff2;base64,{font('fraunces/files/fraunces-latin-700-normal.woff2')})}}
html,body{{margin:0;width:900px;height:600px;overflow:hidden;background:#0A6468 url({WAVES});background-size:150px 75px;color:#FFF7E8;font-family:Atk}}
h1{{font-family:Fra;font-weight:700;letter-spacing:-0.01em;font-size:46px;line-height:1.08;margin:0;max-width:32ch}}
.lead{{color:#C8EEE7;font-size:22px;line-height:1.4;margin:16px 0 34px;max-width:52ch}}
.phone{{border-radius:26px;border:8px solid #08575C;box-shadow:0 10px 0 rgba(4,52,56,.45);overflow:hidden;background:#0A6468;position:absolute;left:570px;top:24px;width:262px;height:550px}}
.brand{{font-family:Fra;font-weight:700;font-size:30px}}
"""


def start_preview():
    env = dict(os.environ, PORT=PORT, PREVIEW_DAY=DAY, PREVIEW_ANON="0")
    p = subprocess.Popen(["node", "--experimental-strip-types", "--no-warnings", "tools/preview/server.ts"], cwd=ROOT, env=env,
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(60):
        try:
            urllib.request.urlopen(BASE + "/api/init", timeout=1)
            return p
        except Exception:
            time.sleep(0.25)
    p.terminate()
    raise RuntimeError("preview did not start")


def backdrop(browser, name, title, lead, extra=""):
    """The lagoon card with the caption on the left, rendered once and reused for every frame."""
    html = (f"<!doctype html><meta charset='utf-8'><style>{CSS}</style><div style='width:900px;height:600px;position:relative'>"
            f"<div style='position:absolute;left:46px;top:70px;width:480px'><h1>{title}</h1><p class=lead>{lead}</p>"
            f"<div class=brand>Isle of Maybe</div></div>{extra}</div>")
    f = os.path.join(TMP, f"{name}.html")
    open(f, "w", encoding="utf-8").write(html)
    pg = browser.new_page(viewport={"width": 900, "height": 600})
    pg.goto("file:///" + f.replace("\\", "/")); pg.wait_for_timeout(300)
    png = os.path.join(TMP, f"{name}-bg.png")
    pg.screenshot(path=png); pg.close()
    return Image.open(png).convert("RGB")


def save_gif(name, frames, duration, hold=6):
    frames = frames + [frames[-1]] * hold  # rest on the last frame before the loop restarts
    pal = frames[len(frames) // 2].quantize(colors=128, method=Image.Quantize.MEDIANCUT)
    q = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in frames]
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, f"isle-of-maybe-{name}.gif")
    q[0].save(path, save_all=True, append_images=q[1:], duration=duration, loop=0, optimize=True)
    kb = os.path.getsize(path) // 1024
    print(f"brand/gifs/isle-of-maybe-{name}.gif", len(q), "frames", kb, "KB")
    if kb > 4800:
        raise RuntimeError(f"{name}.gif is {kb} KB; keep it under 5 MB for Devpost and Reddit")


def with_phone(base, shots):
    out = []
    for fr in shots:
        im = base.copy()
        im.paste(fr.resize((262, 568)).crop((0, 9, 262, 559)), (578, 32))
        out.append(im)
    return out


def phone_page(browser):
    pg = browser.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
    pg.add_init_script("localStorage.setItem('iom:quality', 'fixed')")
    logs = []
    pg.on("console", lambda m: logs.append(m.text) if m.type in ("error", "warning") and "GL Driver Message" not in m.text else None)
    pg.logs = logs
    return pg


def grab(pg, shots):
    shots.append(Image.open(BytesIO(pg.screenshot())).convert("RGB").resize((300, 650)))


def onboarding(browser):
    """Practice Cove from the offer to the dig hint: walk, run, read the chart, meet the tide."""
    pg = phone_page(browser)
    shots = []
    btn = lambda n, exact=False: pg.get_by_role("button", name=n, exact=exact)
    pg.goto(BASE + "/game.html"); pg.wait_for_timeout(1200)
    grab(pg, shots)
    for n in ["Try it", "Start"]:
        if btn(n).count():
            btn(n).first.click(); break
    pg.wait_for_timeout(1500)
    for _ in range(3):
        grab(pg, shots); pg.wait_for_timeout(250)
    # 1: walk with the keys
    pg.keyboard.down("ArrowUp")
    for _ in range(3):
        pg.wait_for_timeout(250); grab(pg, shots)
    pg.keyboard.up("ArrowUp")
    # 2: run (Shift held), along the beach so the explorer stays in view
    pg.keyboard.down("Shift"); pg.keyboard.down("ArrowRight")
    for _ in range(5):
        pg.wait_for_timeout(250); grab(pg, shots)
    pg.keyboard.up("ArrowRight"); pg.keyboard.up("Shift")
    for _ in range(2):
        pg.wait_for_timeout(250); grab(pg, shots)
    # 3: read the chart (tap the thumbnail, look, close)
    thumb = pg.get_by_role("button", name="Chart", exact=False)
    if thumb.count():
        thumb.first.click()
        for _ in range(5):
            pg.wait_for_timeout(300); grab(pg, shots)
        if btn("Close").count():
            btn("Close").first.click()
    for _ in range(3):
        pg.wait_for_timeout(300); grab(pg, shots)
    # 4: the tide step has a Next button; then the last step points at Dig
    for n in ["Next", "Got it", "OK"]:
        if btn(n).count():
            btn(n).first.click(); break
    for _ in range(6):
        pg.wait_for_timeout(300); grab(pg, shots)
    if pg.logs:
        raise RuntimeError(f"console messages during capture: {pg.logs[:3]}")
    pg.close()
    base = backdrop(browser, "onboarding", "Learn it in 60 seconds",
                    "Practice Cove walks you through it one line at a time: walk, run, read the chart, beat the tide and dig on the X. Skip it any time.")
    save_gif("onboarding", with_phone(base, shots), 170)


def tide(browser):
    """A time-lapse of one hunt: the beach floods in waves while the clock counts down."""
    pg = phone_page(browser)
    shots = []
    btn = lambda n, exact=False: pg.get_by_role("button", name=n, exact=exact)
    pg.goto(BASE + "/game.html"); pg.wait_for_timeout(1000)
    for n in ["Skip", "Today’s island →"]:
        if btn(n).count():
            btn(n).first.click(); pg.wait_for_timeout(800)
    btn("Follow this chart").first.click(); pg.wait_for_timeout(4000)
    start = time.time()
    # Keep the explorer on higher ground, so the flooding is what moves on screen, not the camera.
    while time.time() - start < 128:
        grab(pg, shots)
        pg.wait_for_timeout(2300)
    if pg.logs:
        raise RuntimeError(f"console messages during capture: {pg.logs[:3]}")
    pg.close()
    base = backdrop(browser, "tide", "The tide is coming in",
                    "Every hunt is a race. The water rises in three waves and takes the beach first, so read the chart, then move.")
    save_gif("tide-timelapse", with_phone(base, shots), 130)


BIOMES = [
    ("tropical", "Tropical", "Palms and warm shallows."),
    ("volcanic", "Volcanic", "Black sand under a smoking peak."),
    ("autumn", "Autumn", "Golden meadows and falling leaves."),
    ("mangrove", "Mangrove", "Mud flats and mist on the water."),
    ("frost", "Frost", "Snow on the meadows, ice in the ponds."),
    ("coral", "Coral", "White sand and a reef offshore."),
]


def biomes(browser):
    """One still per daily biome, crossfaded, each with its name and a line."""
    frames = []
    prev = None
    W = 440  # the stills are landscape, so they get a wide card instead of the phone
    for key, name, line in BIOMES:
        still = Image.open(os.path.join(ROOT, "brand", "biomes", f"isle-of-maybe-biome-{key}.webp")).convert("RGB")
        still = still.resize((W, round(W * still.height / still.width)))
        top = (600 - still.height) // 2
        frame = (f"<div style='position:absolute;left:{432}px;top:{top - 8}px;width:{W}px;height:{still.height}px;"
                 f"border:8px solid #FFF4DC;border-radius:10px;box-shadow:0 10px 0 rgba(4,52,56,.45)'></div>")
        base = backdrop(browser, f"biome-{key}", name, line, frame)
        cur = base.copy()
        cur.paste(still, (440, top))
        if prev is not None:
            for t in (0.25, 0.5, 0.75):
                frames.append(Image.blend(prev, cur, t))
        frames += [cur] * 9
        prev = cur
    frames += [Image.blend(prev, frames[0], t) for t in (0.25, 0.5, 0.75)]  # fade back to the first for a clean loop
    save_gif("biomes-tour", frames, 110, hold=0)


if __name__ == "__main__":
    srv = start_preview()
    try:
        with sync_playwright() as pw:
            # The browser's normal GPU path (not forced software rendering) so the frames look like a real phone's.
            b = pw.chromium.launch(**chrome(), args=["--no-sandbox"])
            for step in WANT:
                {"onboarding": onboarding, "tide": tide, "biomes": biomes}[step](b)
            b.close()
    finally:
        srv.terminate()
