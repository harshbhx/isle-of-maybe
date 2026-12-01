"""Draws the README art ("the chart room"): a hero where the inked chart meets the real island,
a day drawn as a dotted treasure path, and how the server decides.

Rendered from HTML with the game's own fonts and colours (src/client/index.css), at 2x for
sharp text on GitHub.

    python3 tools/assets/readme/art.py CHART_PNG ISLAND_PNG OUTDIR
"""
import os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
FS = f"file://{ROOT}/node_modules/@fontsource"
CHART, ISLAND, OUT = sys.argv[1:4]

CSS = f"""
@font-face {{ font-family: Fell; src: url('{FS}/im-fell-english-sc/files/im-fell-english-sc-latin-400-normal.woff2'); }}
@font-face {{ font-family: Fraunces; font-weight: 900; src: url('{FS}/fraunces/files/fraunces-latin-900-normal.woff2'); }}
@font-face {{ font-family: Fraunces; font-weight: 700; src: url('{FS}/fraunces/files/fraunces-latin-700-normal.woff2'); }}
@font-face {{ font-family: Brico; font-weight: 600; src: url('{FS}/bricolage-grotesque/files/bricolage-grotesque-latin-600-normal.woff2'); }}
@font-face {{ font-family: Brico; font-weight: 800; src: url('{FS}/bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff2'); }}
* {{ box-sizing: border-box; margin: 0; }}
body {{ font-family: Brico, sans-serif; color: #2b1d12; overflow: hidden; }}
.fell {{ font-family: Fell; }}
h1, h2 {{ font-family: Fraunces; font-weight: 900; letter-spacing: -.01em; line-height: 1; }}
.paper {{ background: #fff4dc; border-radius: 12px; box-shadow: 0 10px 0 rgba(43,29,18,.25); position: relative; }}
.paper::after {{ content: ''; position: absolute; inset: 9px; border: 1.5px solid rgba(43,29,18,.2); border-radius: 7px; pointer-events: none; }}
"""

HERO = f"""<div style="position:relative; width:1280px; height:600px; background:#0a6468; overflow:hidden;">
  <img src="file://{ISLAND}" style="position:absolute; right:-60px; top:-20px; width:900px; height:640px; object-fit:cover; object-position:40% 70%;">
  <div style="position:absolute; inset:0; background:linear-gradient(90deg, #0a6468 0%, #0a6468 30%, rgba(10,100,104,.65) 44%, rgba(10,100,104,0) 62%);"></div>
  <div style="position:absolute; left:64px; top:84px; width:380px; color:#fff7e8;">
    <div class="fell" style="font-size:26px; color:#c8eee7;">A daily game inside Reddit posts</div>
    <h1 style="font-size:92px; margin-top:12px; color:#fff7e8;">Isle of Maybe</h1>
    <p style="font-size:21px; line-height:1.42; margin-top:22px; font-weight:600;">Every day, one new island for everyone. Follow a map a stranger drew from memory to their buried chest. Then bury yours, and draw the way.</p>
  </div>
  <div class="paper" style="position:absolute; left:492px; top:150px; width:330px; height:330px; padding:12px; transform:rotate(-5deg);">
    <img src="file://{CHART}" style="width:306px; height:306px; display:block; border-radius:4px;">
  </div>
  <svg style="position:absolute; left:0; top:0" width="1280" height="600" viewBox="0 0 1280 600">
    <path d="M690 300 C 780 250, 870 250, 940 330" fill="none" stroke="#fff7e8" stroke-width="4" stroke-dasharray="10 9" stroke-linecap="round"/>
    <path d="M926 312 L942 333 L916 336" fill="none" stroke="#fff7e8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>
  <div class="fell" style="position:absolute; left:860px; top:196px; font-size:30px; color:#fff7e8; text-shadow:0 2px 6px rgba(0,0,0,.55);">X marks the spot. Maybe.</div>
</div>"""

STOPS = [
    ('00:00 UTC', 'A new island', 'Posted for everyone, in one of six biomes'),
    ('', 'Pick a map', 'Three charts drawn by strangers from memory'),
    ('150 s', 'Hunt', 'Beat the tide with 3 shovels'),
    ('', 'The reveal', 'Their X against the real chest'),
    ('', 'Bury yours', 'Only where you’ve been; deeper pays more'),
    ('', 'Chart it', 'Stamps, a path and one X, from memory'),
    ('Tomorrow', 'The Dispatch', 'How many sailors your map led to gold'),
]


def day():
    xs = [116 + i * 167 for i in range(len(STOPS))]
    ys = [250, 190, 260, 185, 255, 190, 250]
    path = ' '.join(('M' if i == 0 else 'L') + f'{x} {y}' for i, (x, y) in enumerate(zip(xs, ys)))
    stops = ''
    for i, ((when, title, line), x, y) in enumerate(zip(STOPS, xs, ys)):
        last = i == len(STOPS) - 1
        mark = (f'<path d="M{x - 13} {y - 13} L{x + 13} {y + 13} M{x + 13} {y - 13} L{x - 13} {y + 13}" stroke="#b8233f" stroke-width="7" stroke-linecap="round"/>'
                if last else f'<circle cx="{x}" cy="{y}" r="17" fill="#fff4dc" stroke="#2b1d12" stroke-width="3"/>'
                f'<text x="{x}" y="{y + 7}" text-anchor="middle" font-family="Fraunces" font-weight="900" font-size="19" fill="#2b1d12">{i + 1}</text>')
        stops += mark
        top = y + 34 if y > 220 else y - 112
        stops_html = f"""<div style="position:absolute; left:{x - 82}px; top:{top}px; width:164px; text-align:center;">
          <div class="fell" style="font-size:17px; color:#b8233f; height:20px;">{when}</div>
          <div style="font-family:Fraunces; font-weight:900; font-size:22px; margin-top:2px;">{title}</div>
          <div style="font-size:14px; font-weight:600; color:#6a513a; line-height:1.3; margin-top:4px;">{line}</div></div>"""
        globals().setdefault('_labels', []).append(stops_html)
    labels = ''.join(globals().pop('_labels'))
    return f"""<div style="width:1280px; height:470px; background:#0a6468; padding:24px;">
  <div class="paper" style="width:1232px; height:422px;">
    <div style="position:absolute; left:46px; top:30px;"><span class="fell" style="font-size:22px; color:#6a513a;">How a day goes</span></div>
    <svg style="position:absolute; left:0; top:20px" width="1232" height="400"><path d="{path}" fill="none" stroke="#2b1d12" stroke-width="3" stroke-dasharray="9 8"/>{stops}</svg>
    <div style="position:absolute; left:0; top:20px; width:1232px; height:400px;">{labels}</div>
  </div></div>"""


def server():
    col = lambda title, kicker, items, accent: f"""<div class="paper" style="width:370px; padding:30px 30px 28px;">
      <div class="fell" style="font-size:20px; color:{accent};">{kicker}</div>
      <h2 style="font-size:32px; margin-top:6px; color:#2b1d12;">{title}</h2>
      <ul style="margin-top:16px; padding-left:20px; font-size:16px; font-weight:600; line-height:1.5; color:#4a3626;">{''.join(f'<li style="margin-top:6px">{i}</li>' for i in items)}</ul></div>"""
    arrow = """<svg style="align-self:center; flex:none" width="56" height="40" viewBox="0 0 56 40"><path d="M4 20 H46 M34 8 L48 20 L34 32" fill="none" stroke="#fff7e8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>"""
    return f"""<div style="width:1280px; height:480px; background:#0a6468; padding:36px 44px; color:#fff7e8;">
  <h2 style="font-size:44px; color:#fff7e8;">The server decides</h2>
  <p style="font-size:19px; font-weight:600; margin-top:12px; max-width:900px; color:#c8eee7;">The island is generated from the day's seed by the same TypeScript on your phone and on the server. Your phone draws it; the server judges it.</p>
  <div style="display:flex; align-items:stretch; gap:14px; margin-top:30px;">
    {col('Your phone', 'You move', ['The explorer walks and runs freely in 3D', 'Every move becomes a four-way tile step', 'Draws the island from the seed, never the chest'], '#1e5b3a')}
    {arrow}
    {col('The wire', 'Only what you did', ['Steps, in order, with their index', 'A dig where you stand', 'No chest, no author id, until the hunt ends'], '#6a513a')}
    {arrow}
    {col('The server', 'It replays all of it', ['Re-walks every step with the minimum time it takes', 'Checks the tide at the earliest moment you could be there', 'Keeps the chest until your hunt ends'], '#b8233f')}
  </div></div>"""


def main():
    os.makedirs(OUT, exist_ok=True)
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        # GitHub's social preview is 1280 x 640 (SHIP-10.2): the hero with 40 px more sea.
        social = HERO.replace('height:640px; object-fit', 'height:700px; object-fit').replace('height:600px', 'height:640px').replace('top:84px', 'top:104px').replace('top:150px', 'top:170px')
        for name, body, w, h in [('hero', HERO, 1280, 600), ('social-preview', social, 1280, 640), ('day', day(), 1280, 470), ('server', server(), 1280, 480)]:
            pg = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=2)
            html = f'{OUT}/_{name}.html'
            with open(html, 'w') as f:
                f.write(f'<html><head><meta charset="utf-8"><style>{CSS}</style></head><body>{body}</body></html>')
            pg.goto(f'file://{html}')
            pg.evaluate('document.fonts.ready')
            pg.wait_for_timeout(300)
            pg.screenshot(path=f'{OUT}/{name}.png')
            pg.close()
            os.remove(html)
        b.close()
    print('art in', OUT)


if __name__ == '__main__':
    main()
