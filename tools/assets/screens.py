"""Render the strip of real screenshots for the README (Playwright, brand fonts).

    python3 tools/assets/screens.py

Writes docs/assets/readme/reddit-screens.jpg from six stills in brand/video/kit/stills, which were taken on
Reddit's mobile website in a private test community. The label on the image says so.
"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "video"))
from cards import ROOT, page_html, show  # noqa: E402

STILLS = ROOT / "brand/video/kit/stills"
SHOTS = [("s02-pick", "Pick a stranger's map"), ("s05-hunt-palms", "Hunt before the tide"),
         ("s08-reveal-so-close", "See how close you got"), ("s09-bury-deep", "Bury your chest"),
         ("s10-chart-drawn", "Draw it from memory"), ("s12-result", "Tomorrow's island")]
W, H = 2400, 960
EXTRA = """
.shot { display:flex; flex-direction:column; align-items:center; gap:16px; }
.shot img { width:340px; height:756px; object-fit:cover; object-position:top; border-radius:22px; box-shadow:0 10px 0 rgba(0,0,0,.25); }
.shot span { font-family:Fraunces; font-weight:700; font-size:26px; color:#FFF7E8; }
.lab { font-weight:600; font-size:24px; color:#C8EEE7; }
"""


def main():
    cells = "".join(f"<div class='shot'><img src='{(STILLS / (n + '.jpg')).as_uri()}'><span>{t}</span></div>" for n, t in SHOTS)
    body = (f"<div style='width:{W}px;height:{H}px;padding:50px 60px 0;display:flex;flex-direction:column;align-items:center;gap:26px'>"
            f"<div style='display:grid;grid-template-columns:repeat(6,1fr);gap:28px'>{cells}</div>"
            "<div class='lab'>Filmed on Reddit's mobile website · private test community</div></div>")
    html = page_html(body, W, H).replace("</style>", EXTRA + "</style>")
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        pg = b.new_page(viewport={"width": W, "height": H})
        show(pg, html)
        pg.locator("#c").screenshot(path=str(ROOT / "docs/assets/readme/reddit-screens.jpg"), type="jpeg", quality=88)
        b.close()
    tmp = ROOT / "brand/video/kit/cards/_card.html"
    if tmp.exists():
        tmp.unlink()


if __name__ == "__main__":
    main()
