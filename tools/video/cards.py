"""Render the video kit's cards and text plates to PNG with the brand fonts and logo (Playwright).

    python3 tools/video/cards.py      # → brand/video/kit/cards

Writes, for 9x16 (1080x1920) and 16x9 (1920x1080): the lagoon background, the title card, the end card,
the footage label, and one transparent caption plate per caption in brand/video/kit/shots.json.
"""
import base64, json, os
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
KIT = ROOT / "brand/video/kit"
OUT = KIT / "cards"
LOGO = ROOT / "brand/logo/lockup"
WAVES = (ROOT / "brand/patterns/waves.svg").as_uri()
SIZES = {"9x16": (1080, 1920), "16x9": (1920, 1080)}

def font(family, weight, file):
    """The game's own fonts (npm @fontsource, SIL OFL), as data URIs: Chromium applies CORS to fonts, so a
    file:// page can't load them by path."""
    pkg = "fraunces" if file.startswith("fraunces") else "bricolage-grotesque"
    data = base64.b64encode((ROOT / "node_modules/@fontsource" / pkg / "files" / file).read_bytes()).decode()
    return (f"@font-face {{ font-family: {family}; font-weight: {weight}; "
            f"src: url(data:font/woff2;base64,{data}) format('woff2'); }} ")


FONTS = (font("Fraunces", 700, "fraunces-latin-700-normal.woff2") + font("Fraunces", 900, "fraunces-latin-900-normal.woff2")
         + font("Bricolage", 600, "bricolage-grotesque-latin-600-normal.woff2")
         + font("Bricolage", 700, "bricolage-grotesque-latin-700-normal.woff2")
         + font("Bricolage", 800, "bricolage-grotesque-latin-800-normal.woff2"))
CSS = FONTS + f"""
* {{ box-sizing: border-box; margin: 0; }}
html, body {{ background: transparent; font-family: Bricolage, sans-serif; }}
.frame {{ position: relative; overflow: hidden; background: #0A6468 url({WAVES}) repeat; background-size: 192px 96px;
  color: #FFF7E8; font-family: Bricolage, sans-serif; display: flex; flex-direction: column;
  align-items: center; justify-content: center; text-align: center; }}
.frame::after {{ content: ""; position: absolute; inset: 0;
  background: radial-gradient(ellipse at 50% 42%, rgba(76,195,185,0.22), rgba(0,0,0,0) 60%),
              linear-gradient(rgba(0,0,0,0) 70%, rgba(0,40,44,0.35)); pointer-events: none; }}
.frame > * {{ position: relative; z-index: 1; }}
.tag {{ font-family: Fraunces; font-weight: 700; color: #FFCF6B; letter-spacing: -0.01em; }}
.pitch {{ font-weight: 600; color: #FFF7E8; opacity: 0.92; }}
.pill {{ background: #FFB21E; color: #2B1D12; font-weight: 800; border-radius: 999px;
  box-shadow: 0 8px 0 #B97A0C; display: inline-block; }}
.sub {{ font-family: Fraunces; font-weight: 900; color: #FFCF6B; }}
.small {{ font-weight: 600; opacity: 0.75; }}
.fine {{ font-weight: 600; opacity: 0.55; }}
.plate {{ display: inline-flex; align-items: baseline; gap: 0.45em; background: #FFF4DC; color: #2B1D12;
  font-weight: 700; border-radius: 18px; box-shadow: 0 6px 0 rgba(0,0,0,0.18); text-align: left; }}
.plate .spark {{ color: #B8233F; font-size: 0.8em; }}
.label {{ font-weight: 600; color: #FFF7E8; opacity: 0.7; white-space: nowrap; }}
"""


def page_html(body, w, h, cls="frame"):
    return (f"<!doctype html><html><head><meta charset='utf-8'><style>{CSS}</style></head>"
            f"<body><div id='c' class='{cls}' style='width:{w}px;height:{h}px'>{body}</div></body></html>")


def logo(kind, width):
    return f"<img src='{(LOGO / f'isle-of-maybe-lockup-{kind}-on-dark.svg').as_uri()}' style='width:{width}px'>"


def cards(lay):
    w, h = SIZES[lay]
    tall = lay == "9x16"
    if tall:
        title = (logo("stacked", 820) +
                 "<div class='tag' style='font-size:64px;margin-top:70px'>A daily treasure hunt on Reddit</div>"
                 "<div class='pitch' style='font-size:42px;margin-top:28px;max-width:860px;line-height:1.3'>"
                 "Follow a stranger’s map to buried gold. Then bury yours.</div>")
        end = (logo("stacked", 640) +
               "<div class='tag' style='font-size:62px;margin-top:64px'>A new island every day.</div>"
               "<div class='pill' style='font-size:54px;padding:30px 64px;margin-top:64px'>Play today’s island</div>"
               "<div class='sub' style='font-size:84px;margin-top:56px'>r/IsleOfMaybe</div>"
               "<div class='small' style='font-size:32px;margin-top:22px'>isle-of-maybe.dualmindlab.tech</div>"
               "<div class='fine' style='font-size:24px;position:absolute;bottom:64px'>"
               "An independent game. Not made or endorsed by Reddit.</div>")
    else:
        title = (logo("horizontal", 1180) +
                 "<div class='tag' style='font-size:60px;margin-top:64px'>A daily treasure hunt on Reddit</div>"
                 "<div class='pitch' style='font-size:38px;margin-top:22px'>"
                 "Follow a stranger’s map to buried gold. Then bury yours.</div>")
        end = (logo("horizontal", 900) +
               "<div style='display:flex;align-items:center;gap:56px;margin-top:70px'>"
               "<div class='pill' style='font-size:50px;padding:26px 56px'>Play today’s island</div>"
               "<div class='sub' style='font-size:80px'>r/IsleOfMaybe</div></div>"
               "<div class='tag' style='font-size:46px;margin-top:56px'>A new island every day.</div>"
               "<div class='small' style='font-size:30px;margin-top:14px'>isle-of-maybe.dualmindlab.tech</div>"
               "<div class='fine' style='font-size:22px;position:absolute;bottom:40px'>"
               "An independent game. Not made or endorsed by Reddit.</div>")
    return {"bg": "", "title": title, "end": end}


def show(pg, html):
    """Load from a file next to the cards: a file:// page may read the fonts and logo; about:blank may not."""
    tmp = OUT / "_card.html"
    tmp.write_text(html, encoding="utf-8")
    pg.goto(tmp.as_uri())
    pg.evaluate("document.fonts.ready")
    pg.wait_for_timeout(150)


def main():
    shots = json.loads((KIT / "shots.json").read_text(encoding="utf-8"))
    (OUT / "captions").mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        for lay, (w, h) in SIZES.items():
            pg = b.new_page(viewport={"width": w, "height": h})
            for name, body in cards(lay).items():
                show(pg, page_html(body, w, h))
                pg.locator("#c").screenshot(path=str(OUT / f"{name}-{lay}.png"))
                print(f"{name}-{lay}.png")
            label = ("Filmed on Reddit’s mobile website · private test community" if lay == "9x16"
                     else "Filmed on Reddit · private test community")
            show(pg, page_html(f"<span class='label' style='font-size:{26 if lay == '9x16' else 24}px'>"
                                     f"{label}</span>", w, 60, cls=""))
            pg.locator(".label").screenshot(path=str(OUT / f"label-{lay}.png"), omit_background=True)
            fs, maxw = (50, 960) if lay == "9x16" else (60, 980)
            for cid, text in shots["captions"].items():
                show(pg, page_html(
                    f"<div class='plate' style='font-size:{fs}px;padding:{fs * 0.42:.0f}px {fs * 0.6:.0f}px;"
                    f"max-width:{maxw}px;line-height:1.2'><span class='spark'>✦</span><span>{text}</span></div>",
                    maxw + 40, 400, cls=""))
                pg.locator(".plate").screenshot(path=str(OUT / "captions" / f"{cid}-{lay}.png"),
                                                omit_background=True)
            print(f"captions-{lay}: {len(shots['captions'])}")
            pg.close()
        b.close()
    (OUT / "_card.html").unlink(missing_ok=True)


if __name__ == "__main__":
    main()
