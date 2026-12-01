"""Draws the overlay pages for the Devpost GIF series ("the ship's log") as PNGs.

Each entry is one page of a captain's log at 900 x 600: a parchment page with the entry number,
title and one sentence, plus either a phone-shaped hole for portrait footage or a pinned label over
full-bleed footage. Text stays on screen for the whole loop, so a GIF explains itself from any frame.
Uses the game's own fonts and colours (src/client/index.css).

    python3 tools/assets/gifs/pages.py OUTDIR
"""
import os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
FS = f"file://{ROOT}/node_modules/@fontsource"
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/gif/pages'
W, H = 900, 600
# The phone hole: 584 x 1266 footage scaled to 240 x 520.
PHONE = {'x': 590, 'y': 40, 'w': 240, 'h': 520}

STEPS = ['Pick', 'Follow', 'Beat the tide', 'Dig', 'Chart', 'Tomorrow']

ENTRIES = [
    # id, layout, roman, title, sentence, step index (or None)
    ('01-pick', 'phone', 'I', 'Pick a stranger’s map',
     'Three maps, drawn from memory by other players. Each one promises a chest.', 0),
    ('02-follow', 'phone', 'II', 'Follow it into the mist',
     'Walk the real island. The mist lifts where you go; the map is all you have.', 1),
    ('03-tide', 'wide', 'III', 'Beat the tide',
     'Every hunt has 150 seconds. The sea climbs the beach in three waves.', 2),
    ('04-dig', 'wide', 'IV', 'Three shovels. Dig.',
     'Dig where you think the X means. Find it, and the chest bursts out in gold.', 3),
    ('05-chart', 'phone', 'V', 'Bury yours, chart it',
     'Bury where you’ve been, then draw the way from memory. The map is graded at once.', 4),
    ('06-tomorrow', 'phone', 'VI', 'Tomorrow, find out',
     'How many sailors your map led to gold, and how many it lost at sea.', 5),
    ('07-living', 'wide', 'VII', 'An island full of people',
     'Other redditors hunt beside you as lantern-lit ghosts, and the day’s footsteps wear paths into the grass.', None),
]

FONTS = f"""
@font-face {{ font-family: Fell; src: url('{FS}/im-fell-english-sc/files/im-fell-english-sc-latin-400-normal.woff2'); }}
@font-face {{ font-family: Fraunces; font-weight: 900; src: url('{FS}/fraunces/files/fraunces-latin-900-normal.woff2'); }}
@font-face {{ font-family: Fraunces; font-weight: 700; src: url('{FS}/fraunces/files/fraunces-latin-700-normal.woff2'); }}
@font-face {{ font-family: Brico; font-weight: 600; src: url('{FS}/bricolage-grotesque/files/bricolage-grotesque-latin-600-normal.woff2'); }}
@font-face {{ font-family: Brico; font-weight: 800; src: url('{FS}/bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff2'); }}
"""

BASE = FONTS + """
* { box-sizing: border-box; margin: 0; }
html, body { width: 900px; height: 600px; background: transparent; overflow: hidden; }
body { font-family: Brico, sans-serif; color: #2b1d12; }
.sea { position: absolute; inset: 0; background: #0a6468;
  background-image: radial-gradient(ellipse at 80% 40%, rgba(76,195,185,.28), transparent 60%),
    repeating-linear-gradient(170deg, rgba(255,247,232,.05) 0 2px, transparent 2px 26px); }
.page { position: absolute; background: #fff4dc; border-radius: 10px;
  box-shadow: 0 8px 0 rgba(43,29,18,.28); }
.page::after { content: ''; position: absolute; inset: 8px; border: 1.5px solid rgba(43,29,18,.22); border-radius: 6px; pointer-events: none; }
.log { font-family: Fell; font-size: 22px; color: #6a513a; letter-spacing: .02em; }
.log b { font-weight: 400; color: #b8233f; }
h1 { font-family: Fraunces; font-weight: 900; line-height: 1.02; letter-spacing: -.01em; }
p { font-weight: 600; line-height: 1.38; color: #4a3626; }
.track { display: flex; gap: 6px; align-items: center; }
.track i { display: block; width: 10px; height: 10px; border-radius: 50%; border: 2px solid #2b1d12; }
.track i.done { background: #2b1d12; }
.track i.now { background: #ffb21e; width: 14px; height: 14px; }
.track span { font-family: Brico; font-weight: 800; font-size: 13px; color: #6a513a; margin-left: 8px; }
.brand { font-family: Fraunces; font-weight: 700; font-size: 16px; color: #fff7e8; opacity: .9; }
"""


def track(i):
    if i is None:
        return ''
    dots = ''.join(f'<i class="{"now" if j == i else "done" if j < i else ""}"></i>' for j in range(len(STEPS)))
    return f'<div class="track">{dots}<span>Step {i + 1} of {len(STEPS)}: {STEPS[i]}</span></div>'


def phone_page(e):
    _, _, roman, title, sentence, step = e
    p = PHONE
    return f"""<div class="sea"></div>
<div class="page" style="left:44px; top:64px; width:480px; height:472px; padding:46px 44px 40px; display:flex; flex-direction:column;">
  <div class="log">Ship’s log · <b>entry {roman}</b></div>
  <h1 style="font-size:52px; margin-top:18px;">{title}</h1>
  <p style="font-size:21px; margin-top:20px;">{sentence}</p>
  <div style="flex:1"></div>
  {track(step)}
</div>
<div style="position:absolute; left:{p['x'] - 12}px; top:{p['y'] - 12}px; width:{p['w'] + 24}px; height:{p['h'] + 24}px;
  border-radius:34px; background:#2b1d12; box-shadow:0 10px 0 rgba(0,0,0,.25);"></div>
<div class="brand" style="position:absolute; left:46px; bottom:26px;">Isle of Maybe</div>
"""


def phone_mask():
    """The screen hole, white on black, so ffmpeg can cut the footage to rounded corners."""
    p = PHONE
    return f"""<div style="position:absolute; inset:0; background:#000"></div>
<div style="position:absolute; left:{p['x']}px; top:{p['y']}px; width:{p['w']}px; height:{p['h']}px; border-radius:24px; background:#fff"></div>"""


def wide_label(e):
    _, _, roman, title, sentence, step = e
    return f"""<div style="position:absolute; left:0; right:0; bottom:0; height:230px;
  background:linear-gradient(to top, rgba(8,40,42,.55), transparent);"></div>
<div class="page" style="left:32px; bottom:30px; width:560px; padding:22px 28px 22px;">
  <div class="log" style="font-size:19px;">Ship’s log · <b>entry {roman}</b></div>
  <h1 style="font-size:38px; margin-top:8px;">{title}</h1>
  <p style="font-size:17px; margin-top:8px;">{sentence}</p>
  {'<div style="margin-top:14px">' + track(step) + '</div>' if step is not None else ''}
</div>
<div class="brand" style="position:absolute; right:28px; top:22px; text-shadow:0 1px 3px rgba(0,0,0,.5);">Isle of Maybe</div>
"""


def opener():
    return """<div style="position:absolute; inset:0; background:linear-gradient(90deg, rgba(8,40,42,.82) 0%, rgba(8,40,42,.55) 48%, rgba(8,40,42,.05) 80%);"></div>
<div style="position:absolute; left:56px; top:120px; width:560px; color:#fff7e8;">
  <div class="log" style="color:#c8eee7; font-size:24px;">A new island every day</div>
  <h1 style="font-size:96px; margin-top:10px; color:#fff7e8;">Isle of<br>Maybe</h1>
  <p style="font-size:24px; margin-top:22px; color:#fff7e8; max-width:470px;">Follow a map a stranger drew from memory to their buried chest. Then bury yours, and draw the way.</p>
</div>
<div style="position:absolute; left:56px; bottom:44px; font-family:Brico; font-weight:800; font-size:16px; color:#ffcf6b;">A daily game inside Reddit posts</div>
"""


def outro():
    return """<div class="sea"></div>
<div class="page" style="left:120px; top:64px; width:660px; height:472px; padding:50px 60px 46px; text-align:center; display:flex; flex-direction:column; align-items:center;">
  <div class="log">Ship’s log · <b>tomorrow’s entry is yours</b></div>
  <h1 style="font-size:64px; margin-top:22px;">Trust a stranger’s map.</h1>
  <p style="font-size:22px; margin-top:18px; max-width:470px;">One island, one day, the whole subreddit. Your map becomes somebody else’s adventure tomorrow.</p>
  <div style="flex:1"></div>
  <div style="font-family:Brico; font-weight:800; font-size:22px; background:#ffb21e; color:#2b1d12; padding:14px 30px; border-radius:10px; box-shadow:0 5px 0 #b97c0a;">Play today’s island · r/IsleOfMaybe</div>
</div>
<svg style="position:absolute; left:384px; top:14px" width="132" height="60" viewBox="0 0 132 60"><path d="M40 12 L92 48 M92 12 L40 48" stroke="#b8233f" stroke-width="12" stroke-linecap="round"/></svg>
"""


def main():
    os.makedirs(OUT, exist_ok=True)
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        pg = b.new_page(viewport={'width': W, 'height': H})
        def shot(name, body):
            # A file page, not set_content: an about:blank page can't load the local fonts.
            html = f'{OUT}/_page.html'
            with open(html, 'w') as f:
                f.write(f'<html><head><meta charset="utf-8"><style>{BASE}</style></head><body>{body}</body></html>')
            pg.goto(f'file://{html}')
            pg.evaluate('document.fonts.ready')
            pg.wait_for_timeout(150)
            pg.screenshot(path=f'{OUT}/{name}.png', omit_background=True)
        for e in ENTRIES:
            shot(e[0], phone_page(e) if e[1] == 'phone' else wide_label(e))
        shot('phone-mask', phone_mask())
        shot('00-open', opener())
        shot('08-outro', outro())
        b.close()
    os.remove(f'{OUT}/_page.html')
    print('pages in', OUT)


if __name__ == '__main__':
    main()
