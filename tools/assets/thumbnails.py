"""Render the YouTube thumbnail (16:9) and the Devpost project thumbnail (3:2) from a frame of the find (Playwright).

    python3 tools/assets/thumbnails.py

The frame is cut from brand/video/kit/clips/g02-find-16x9.webm at 5.4 s (game footage, so both images carry the
label "Captured from the game"). Writes brand/video/kit/thumbnail-1280x720.png and docs/assets/devpost/thumbnail-1500x1000.png.
"""
import base64, subprocess, sys, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "video"))
from cards import ROOT, page_html, show  # noqa: E402

LOGO = (ROOT / "brand/logo/lockup/isle-of-maybe-lockup-horizontal-on-dark.svg").as_uri()
EXTRA = """
.t1 { font-family:Fraunces; font-weight:900; color:#FFF7E8; letter-spacing:-.025em; text-shadow:0 7px 0 rgba(0,40,44,.55), 0 0 40px rgba(0,40,44,.45); }
.maybe { display:inline-block; font-family:Fraunces; font-weight:900; color:#2B1D12; background:#FFB21E; border-radius:999px;
  box-shadow:0 8px 0 #B97A0C; transform:rotate(-3deg); }
.chip { display:inline-block; font-weight:800; color:#2B1D12; background:#FFF4DC; border-radius:14px; box-shadow:0 5px 0 rgba(0,0,0,.25); }
.lab { position:absolute; font-weight:700; color:#FFF7E8; opacity:.9; text-shadow:0 2px 6px rgba(0,0,0,.6); }
"""


def frame():
    out = Path(tempfile.mkdtemp()) / "find.jpg"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", "5.4", "-i", str(ROOT / "brand/video/kit/clips/g02-find-16x9.webm"),
                    "-frames:v", "1", "-update", "1", "-q:v", "2", str(out)], check=True)
    return base64.b64encode(out.read_bytes()).decode()


def page(body, w, h):
    return page_html(body, w, h).replace("</style>", EXTRA + "</style>").replace("align-items: center; justify-content: center", "")


def main():
    img = frame()
    photo = lambda pos: (f"<div style='position:absolute;inset:0;background:url(data:image/jpeg;base64,{img}) {pos}/cover;"
                         "filter:saturate(1.18) contrast(1.06)'></div>")
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        # YouTube: big words that still read at 160 px wide
        pg = b.new_page(viewport={"width": 1280, "height": 720})
        body = (photo("62% 40%")
                + "<div style='position:absolute;inset:0;background:linear-gradient(90deg,rgba(5,70,74,.96) 0%,rgba(5,70,74,.9) 34%,rgba(5,70,74,0) 68%),"
                  "linear-gradient(rgba(0,0,0,0) 62%,rgba(0,30,34,.55))'></div>"
                + f"<img src='{LOGO}' style='position:absolute;left:56px;top:44px;height:60px'>"
                + "<div style='position:absolute;left:56px;top:150px;text-align:left'>"
                  "<div class='t1' style='font-size:150px;line-height:.92'>X marks<br>the spot.</div>"
                  "<div class='maybe' style='font-size:92px;line-height:1;padding:6px 40px 14px;margin-top:34px;margin-left:6px'>Maybe.</div></div>"
                + "<div class='chip' style='position:absolute;left:56px;bottom:44px;font-size:32px;padding:10px 22px'>A daily treasure hunt on Reddit</div>"
                + "<div class='lab' style='right:30px;bottom:22px;font-size:20px'>Captured from the game</div>")
        show(pg, page(body, 1280, 720))
        pg.locator("#c").screenshot(path=str(ROOT / "brand/video/kit/thumbnail-1280x720.png")); pg.close()
        # Devpost: 3:2, the find on top and the name under it
        pg = b.new_page(viewport={"width": 1500, "height": 1000})
        body = (photo("55% 35%")
                + "<div style='position:absolute;inset:0;background:linear-gradient(rgba(0,0,0,0) 38%,rgba(5,70,74,.92) 72%,rgba(5,70,74,.98))'></div>"
                + "<div class='chip' style='position:absolute;left:60px;top:56px;font-size:34px;padding:12px 26px'>A new island every day</div>"
                + "<div style='position:absolute;left:60px;right:60px;bottom:64px;text-align:left'>"
                  "<div class='t1' style='font-size:176px;line-height:.95'>Isle of Maybe</div>"
                  "<div style='display:flex;align-items:center;justify-content:space-between;margin-top:26px'>"
                  "<div style='font-weight:700;font-size:46px;color:#FFF7E8;max-width:820px;line-height:1.15'>Follow a stranger's map. Bury yours. Tomorrow, see who found it.</div>"
                  "<div class='pill' style='font-size:40px;padding:20px 40px;white-space:nowrap'>Play on Reddit</div></div></div>"
                + "<div class='lab' style='right:30px;top:24px;font-size:22px'>Captured from the game</div>")
        show(pg, page(body, 1500, 1000))
        pg.locator("#c").screenshot(path=str(ROOT / "docs/assets/devpost/thumbnail-1500x1000.png")); pg.close()
        b.close()
    tmp = ROOT / "brand/video/kit/cards/_card.html"
    if tmp.exists():
        tmp.unlink()


if __name__ == "__main__":
    main()
