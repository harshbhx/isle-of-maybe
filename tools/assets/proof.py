"""Render the proof poster (README + Devpost) and the YouTube thumbnail with the brand fonts (Playwright).

    python3 tools/assets/proof.py

Writes docs/assets/readme/proof.png, docs/assets/devpost/10-proof.png and brand/video/kit/thumbnail-1280x720.png.
Every number on the poster is checked against the repo by hand before a release: tests (npm run test:unit),
requirements (specs/), attacks (tools/qa/attack_api.py), passes and findings (docs/17-JUDGE-REDTEAM.md).
"""
import base64, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "video"))
from cards import CSS, ROOT, page_html, show  # noqa: E402

FELL = base64.b64encode((ROOT / "node_modules/@fontsource/im-fell-english-sc/files/im-fell-english-sc-latin-400-normal.woff2").read_bytes()).decode()
EXTRA = (f"@font-face {{ font-family: Fell; font-weight: 400; src: url(data:font/woff2;base64,{FELL}) format('woff2'); }}"
         """
.card { background:#FFF4DC; color:#2B1D12; border:2px solid #F3E1B8; border-radius:18px; box-shadow:0 10px 0 rgba(0,0,0,.2);
  padding:34px 36px; text-align:left; display:flex; flex-direction:column; gap:10px; }
.card .k { font-family:Fell; font-size:26px; color:#B8233F; letter-spacing:.02em; }
.card .n { font-family:Fraunces; font-weight:900; font-size:120px; line-height:1; color:#2B1D12; }
.card .t { font-family:Fraunces; font-weight:700; font-size:34px; line-height:1.15; }
.card .d { font-weight:600; font-size:24px; line-height:1.3; color:#6A513A; }
h1 { font-family:Fraunces; font-weight:900; color:#FFF7E8; letter-spacing:-.02em; }
.sub2 { font-weight:600; color:#C8EEE7; }
"""
)
CARDS = [
    ("Attacks", "58", "on our own server", "Teleports, replays, parallel digs, scraping. All refused."),
    ("Red team", "13", "passes, 72 findings", "Fixed with a spec, a test and a pull request. One kept on purpose."),
    ("Tests", "263", "all passing", "Every test is named by the requirement it proves."),
    ("Spec first", "272", "requirements", "Each change went spec, then issue, then pull request."),
]


def card(k, n, t, d, n_size=120):
    return (f"<div class='card'><div class='k'>{k}</div><div class='n' style='font-size:{n_size}px'>{n}</div>"
            f"<div class='t'>{t}</div><div class='d'>{d}</div></div>")


def page(body, w, h):
    return page_html(body, w, h).replace("</style>", EXTRA + "</style>")


def main():
    shot = lambda pg, path: pg.locator("#c").screenshot(path=str(path))
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        # README: a wide strip
        pg = b.new_page(viewport={"width": 2560, "height": 900})
        body = ("<div style='width:100%;padding:70px 90px;display:flex;flex-direction:column;align-items:flex-start;gap:12px;text-align:left'>"
                "<h1 style='font-size:92px'>We tried to break it</h1>"
                "<div class='sub2' style='font-size:34px;margin-bottom:34px'>The server decides, so the server is what we attacked.</div>"
                "<div style='display:grid;grid-template-columns:repeat(4,1fr);gap:34px;width:100%'>"
                + "".join(card(*c) for c in CARDS) + "</div></div>")
        show(pg, page(body, 2560, 900)); shot(pg, ROOT / "docs/assets/readme/proof.png"); pg.close()
        # Devpost gallery: 3:2, two by two
        pg = b.new_page(viewport={"width": 1500, "height": 1000})
        body = ("<div style='width:100%;padding:56px 60px;display:flex;flex-direction:column;align-items:flex-start;gap:8px;text-align:left'>"
                "<h1 style='font-size:76px'>We tried to break it</h1>"
                "<div class='sub2' style='font-size:28px;margin-bottom:26px'>The server decides, so the server is what we attacked.</div>"
                "<div style='display:grid;grid-template-columns:repeat(2,1fr);gap:26px;width:100%'>"
                + "".join(card(k, n, t, d, 92) for k, n, t, d in CARDS) + "</div></div>")
        show(pg, page(body, 1500, 1000)); shot(pg, ROOT / "docs/assets/devpost/10-proof.png"); pg.close()
        # YouTube thumbnail: the find, with the hook
        pg = b.new_page(viewport={"width": 1280, "height": 720})
        img = base64.b64encode(Path("/tmp/find-frame.jpg").read_bytes()).decode()
        body = (f"<div style='position:absolute;inset:0;background:url(data:image/jpeg;base64,{img}) center/cover'></div>"
                "<div style='position:absolute;inset:0;background:linear-gradient(90deg,#0A6468 0%,#0A6468 38%,rgba(10,100,104,.0) 70%)'></div>"
                "<div style='position:absolute;left:56px;top:0;bottom:0;width:560px;display:flex;flex-direction:column;justify-content:center;text-align:left;gap:18px'>"
                "<h1 style='font-size:118px;line-height:.95'>X marks<br>the spot.</h1>"
                "<div class='tag' style='font-size:76px;line-height:1'>Maybe.</div>"
                "<div class='pitch' style='font-size:30px;margin-top:10px'>Isle of Maybe<br>A daily treasure hunt on Reddit</div></div>"
                "<div style='position:absolute;right:30px;bottom:24px;font-weight:600;font-size:20px;color:#FFF7E8;opacity:.85'>Captured from the game</div>")
        show(pg, page(body, 1280, 720).replace("align-items:center;justify-content:center", "")); shot(pg, ROOT / "brand/video/kit/thumbnail-1280x720.png"); pg.close()
        b.close()
    for p in ("docs/assets/readme/proof.png", "docs/assets/devpost/10-proof.png", "brand/video/kit/thumbnail-1280x720.png"):
        print(p, (ROOT / p).stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
