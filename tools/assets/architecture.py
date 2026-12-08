"""Render the architecture diagram for the README (Playwright, brand fonts, no external requests).

    python3 tools/assets/architecture.py

Writes docs/assets/readme/architecture.png. Everything in it is checked against docs/05-ARCHITECTURE.md and the
code: the entries in devvit.json, src/shared, src/server (routes, services, store, realtime) and tools/site/worker.ts.
"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "video"))
from cards import ROOT, page_html, show  # noqa: E402

W, H = 1280, 700
CREAM, INK, RED, GOLD, SEA, LIGHT = "#FFF4DC", "#2B1D12", "#B8233F", "#FFCF6B", "#07494D", "#C8EEE7"


def box(x, y, w, h, title, lines, fill=CREAM, accent=RED, size=17):
    out = [f"<rect x='{x}' y='{y}' width='{w}' height='{h}' rx='14' fill='{fill}' stroke='#F3E1B8' stroke-width='2'/>",
           f"<rect x='{x}' y='{y + h}' width='{w}' height='5' rx='2.5' fill='rgba(0,0,0,.22)' transform='translate(0,-1)'/>",
           f"<text x='{x + 18}' y='{y + 30}' font-family='Fraunces' font-weight='900' font-size='21' fill='{INK}'>{title}</text>"]
    for i, ln in enumerate(lines):
        out.append(f"<text x='{x + 18}' y='{y + 56 + i * (size + 7)}' font-family='Bricolage' font-weight='600' "
                   f"font-size='{size}' fill='#6A513A'>{ln}</text>")
    return "".join(out)


def group(x, y, w, h, label):
    return (f"<rect x='{x}' y='{y}' width='{w}' height='{h}' rx='20' fill='{SEA}' fill-opacity='.55' stroke='{LIGHT}' "
            f"stroke-opacity='.45' stroke-width='2' stroke-dasharray='3 9' stroke-linecap='round'/>"
            f"<text x='{x + 20}' y='{y + 30}' font-family='Fraunces' font-weight='700' font-size='20' fill='{GOLD}'>{label}</text>")


def arrow(x1, y1, x2, y2, label="", lx=None, ly=None, dashed=False, anchor="middle", color=GOLD):
    dash = " stroke-dasharray='2 9' stroke-linecap='round'" if dashed else ""
    out = [f"<line x1='{x1}' y1='{y1}' x2='{x2}' y2='{y2}' stroke='{color}' stroke-width='3.5'{dash} marker-end='url(#ah)'/>"]
    if label:
        out.append(f"<text x='{lx if lx is not None else (x1 + x2) / 2}' y='{ly if ly is not None else (y1 + y2) / 2 - 10}' "
                   f"text-anchor='{anchor}' font-family='Bricolage' font-weight='700' font-size='15' fill='#FFF7E8'>{label}</text>")
    return "".join(out)


def svg():
    top = []
    s = [f"<svg xmlns='http://www.w3.org/2000/svg' width='{W}' height='{H}' viewBox='0 0 {W} {H}'>",
         f"<defs><marker id='ah' viewBox='0 0 10 10' refX='7' refY='5' markerWidth='6' markerHeight='6' orient='auto-start-reverse'>"
         f"<path d='M0 0L10 5L0 10z' fill='{GOLD}'/></marker></defs>",
         f"<text x='40' y='56' font-family='Fraunces' font-weight='900' font-size='44' fill='#FFF7E8'>How it fits together</text>",
         f"<text x='40' y='88' font-family='Bricolage' font-weight='600' font-size='20' fill='{LIGHT}'>"
         f"The server is the only authority. The chest never leaves it until your hunt is done.</text>"]
    # the player
    s.append(group(30, 112, 340, 410, "In the Reddit post"))
    s.append(box(50, 154, 300, 108, "Splash (inline)", ["A Play button and today's island.", "No canvas, no dragging."]))
    top.append(arrow(200, 264, 200, 296, "expand", 214, 286, anchor="start"))
    s.append(box(50, 300, 300, 200, "Game (expanded)", ["three.js island, Canvas 2D fallback", "SVG chart editor: stamps, a path,", "one X. Nothing to type.", "Sends steps and digs, never", "where the chest is."], size=16))
    # the wire
    top.append(arrow(352, 360, 484, 360, "/api", 418, 346))
    top.append(arrow(484, 420, 352, 420, "answers", 418, 446))
    # the server
    s.append(group(472, 112, 370, 410, "Server (Hono on Devvit)"))
    s.append(box(492, 154, 330, 104, "/api/* routes", ["hunts, bury, charts, boards, ghosts.", "Every call is re-checked here."], size=16))
    s.append(box(492, 272, 330, 112, "Services", ["Replay every step with its time,", "check the tide, decide the dig,", "score it, set flair."], size=16))
    s.append(box(492, 398, 330, 114, "/internal/* jobs", ["Daily post, menu tools, triggers.", "An hourly check posts the island", "at 00:00 UTC."], size=16))
    # the stores
    s.append(box(920, 112, 330, 92, "Redis", ["All state. Every write has a TTL."]))
    s.append(box(920, 218, 330, 112, "Reddit", ["Posts the day, sets flair. Your", "chart is shared as a comment only", "after you confirm."], size=16))
    s.append(box(920, 344, 330, 98, "Realtime", ["Ghosts and live finds go to every", "open game. Best effort."], size=16))
    s.append(box(920, 456, 330, 66, "Scheduler", ["Cron, hourly, calls /internal."], size=16))
    top.append(arrow(824, 190, 912, 160))
    top.append(arrow(824, 330, 912, 274))
    top.append(arrow(824, 345, 912, 392))
    top.append(arrow(912, 489, 824, 470))
    # shared rules
    s.append(group(30, 548, 812, 130, "src/shared: pure TypeScript, run on both sides"))
    chips = ["Island generator", "Paths and tide", "Depth and scoring", "Chart and Ink check"]
    for i, c in enumerate(chips):
        x = 50 + i * 194
        s.append(f"<rect x='{x}' y='594' width='182' height='44' rx='12' fill='{CREAM}'/>"
                 f"<text x='{x + 91}' y='622' text-anchor='middle' font-family='Bricolage' font-weight='700' font-size='17' fill='{INK}'>{c}</text>")
    s.append(f"<text x='50' y='664' font-family='Bricolage' font-weight='600' font-size='15' fill='{LIGHT}'>No Math.random, no Date.now, no DOM: the same seed builds the same island everywhere.</text>")
    # website worker
    s.append(box(920, 548, 330, 130, "Website Worker", ["Draws today's coastline from the", "date with the same generator.", "No accounts, no player data."], size=16))
    top.append(arrow(846, 612, 914, 612))
    # shared rules feed the game and the server
    top.append(arrow(200, 546, 200, 504, "", color="#FFF7E8", dashed=True))
    top.append(arrow(656, 546, 656, 506, "", color="#FFF7E8", dashed=True))
    s.extend(top)
    s.append("</svg>")
    return "".join(s)


def main():
    body = f"<div style='width:{W}px;height:{H}px'>{svg()}</div>"
    html = page_html(body, W, H).replace("align-items: center", "align-items: flex-start")
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        pg = b.new_page(viewport={"width": W, "height": H}, device_scale_factor=2)
        show(pg, html)
        pg.locator("#c").screenshot(path=str(ROOT / "docs/assets/readme/architecture.png"))
        b.close()
    tmp = ROOT / "brand/video/kit/cards/_card.html"
    if tmp.exists():
        tmp.unlink()
    print("docs/assets/readme/architecture.png")


if __name__ == "__main__":
    main()
