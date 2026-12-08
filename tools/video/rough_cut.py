"""Assemble the rough cuts from brand/video/kit (clips, cards, captions, audio), following shots.json.

    python3 tools/video/rough_cut.py [9x16] [9x16-v2] [16x9] [16x9-long] [--srt-only | --audio-only | --final]

A shot may name how it joins the one before it ("xf": "fade", "dip", "wipe", "push" or "cut", with "xfd" seconds);
a card may drift slowly ("drift": true). Shots that name nothing join exactly as before.
A shot is a raw clip, a card, or a chapter ("clip": "c01-proof.mp4", "label": "none", "fade": true): a finished film
from chapters/ that cross-fades with its neighbours and keeps no sound of its own, so only the kit's own sounds play.

Writes brand/video/kit/rough-cut/isle-of-maybe-rough-<layout>.webm (VP9, silent), .wav (the mix, lined
up with the picture) and .srt (the captions). If the ffmpeg on PATH has libx264 and aac, it also writes an .mp4 with the
sound in. Without one it uses the VP9-only ffmpeg that Playwright installs. Needs numpy and opencv-python.
"""
import glob, json, math, os, shutil, subprocess, sys, wave
from pathlib import Path
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
KIT = ROOT / "brand/video/kit"
OUT = KIT / "rough-cut"
SR = 48000
MIX_RATE = 24000  # the reference mix is halved to stay small in the repo; set 48000 for a final mix
XF = 0.25  # cross-fade into and out of the cards
SIZES = {"9x16": (1080, 1920), "16x9": (1920, 1080)}
FINAL = "--final" in sys.argv  # python3 tools/video/rough_cut.py 16x9-long --final: H.264 crf 16 and a 48 kHz mix
if FINAL:
    MIX_RATE = 48000


def ffmpeg():
    path = shutil.which("ffmpeg")
    if path:
        return path, True
    pw = glob.glob(os.path.expanduser("~/AppData/Local/ms-playwright/ffmpeg-*/ffmpeg-win64.exe")) + \
        glob.glob(os.path.expanduser("~/.cache/ms-playwright/ffmpeg-*/ffmpeg-linux"))
    if not pw:
        sys.exit("No ffmpeg found: install one, or run `npx playwright install ffmpeg`.")
    return pw[0], False


def full_ffmpeg(ff):
    try:
        enc = subprocess.run([ff, "-hide_banner", "-encoders"], capture_output=True, text=True).stdout
    except OSError:
        return False
    return "libx264" in enc and " aac " in enc


def png(path):
    """BGR plus alpha in 0..1 (alpha 1 for opaque images)."""
    im = cv2.imread(str(path), cv2.IMREAD_UNCHANGED)
    if im is None:
        sys.exit(f"missing {path}")
    if im.shape[2] == 4:
        return im[:, :, :3].astype(np.float32), im[:, :, 3:4].astype(np.float32) / 255
    return im.astype(np.float32), np.ones(im.shape[:2] + (1,), np.float32)


def paste(dst, img, alpha, x, y, k=1.0):
    h, w = img.shape[:2]
    a = alpha * k
    reg = dst[y:y + h, x:x + w]
    dst[y:y + h, x:x + w] = img * a + reg * (1 - a)


def rounded(w, h, r):
    m = np.zeros((h, w), np.uint8)
    cv2.rectangle(m, (r, 0), (w - r, h), 255, -1)
    cv2.rectangle(m, (0, r), (w, h - r), 255, -1)
    for cx, cy in [(r, r), (w - r - 1, r), (r, h - r - 1), (w - r - 1, h - r - 1)]:
        cv2.circle(m, (cx, cy), r, 255, -1, lineType=cv2.LINE_AA)
    return m.astype(np.float32)[:, :, None] / 255


class Clip:
    """Reads a clip forward and hands back the frame showing at a given source time."""

    def __init__(self, name):
        # A chapter is a finished film made elsewhere (chapters/*.mp4); everything else is a raw clip.
        path = KIT / "chapters" / name if name.endswith(".mp4") else KIT / "clips" / f"{name}.webm"
        self.cap = cv2.VideoCapture(str(path))
        self.fps = self.cap.get(cv2.CAP_PROP_FPS) or 30
        self.i, self.frame = -1, None

    def at(self, t):
        want = max(0, int(t * self.fps + 1e-6))
        while self.i < want:
            ok, f = self.cap.read()
            if not ok:
                break
            self.i, self.frame = self.i + 1, f
        return self.frame


def layout(lay, phone, aspect=1080 / 2400):
    """Where footage goes: (x, y, w, h) of the box, caption anchor, label anchor."""
    W, H = SIZES[lay]
    if lay == "9x16":
        h = 1580
        w = round(h * aspect)
        return dict(box=((W - w) // 2, 262, w, h), cap=("center", 150), label=("center", 262 + h + 22), radius=34)
    if phone:
        h = 960
        w = round(h * aspect)
        return dict(box=(230, 60, w, h), cap=("left", 790, H // 2), label=("left", 790, H - 70), radius=26)
    return dict(box=(0, 0, W, H), cap=("bottom", 60, H - 60), label=("right", W - 40, H - 46), radius=0)


def size_of(cut):
    """A cut list's frame: "9x16", "16x9", or a named version such as "9x16-v2"."""
    return cut.split("-")[0]


def ease(a):
    """Smoothstep: a transition leaves and arrives gently, never with a snap."""
    return a * a * (3 - 2 * a)


def overlap(cuts, i):
    """Seconds shot i overlaps the one before it. Cards and chapters cross-fade; `xf` picks another way to join."""
    if i == 0:
        return 0.0
    c = cuts[i]
    if c.get("xf") == "cut":
        return 0.0
    soft = lambda x: "card" in x or x.get("fade")
    if c.get("xf") or soft(c) or soft(cuts[i - 1]):
        return c.get("xfd", XF)
    return 0.0


def blend(kind, out_f, in_f, a, dip):
    """The picture part-way (0..1) through a transition from out_f to in_f."""
    if kind == "dip":  # through the sea colour: out, then in
        return out_f * (1 - 2 * a) + dip * 2 * a if a < 0.5 else dip * (2 - 2 * a) + in_f * (2 * a - 1)
    if kind == "wipe":  # a soft edge travels left to right
        w = in_f.shape[1]
        feather = 160
        m = np.clip((a * (w + feather) - np.arange(w)) / feather, 0, 1)[None, :, None].astype(np.float32)
        return out_f * (1 - m) + in_f * m
    if kind == "push":  # the new shot slides in and the old one leaves, a little darker
        w = in_f.shape[1]
        s = int(round(a * w))
        if s <= 0:
            return out_f
        out = np.empty_like(in_f)
        out[:, : w - s] = out_f[:, s:] * (1 - 0.3 * a)
        out[:, w - s:] = in_f[:, :s]
        return out
    return out_f * (1 - a) + in_f * a


def drifted(img, k):
    """A still pushed in by up to 3% so a held card never looks frozen."""
    h, w = img.shape[:2]
    m = cv2.getRotationMatrix2D((w / 2, h / 2), 0, 1 + 0.03 * k)
    return cv2.warpAffine(img, m, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def render(cut, shots, ff):
    lay = size_of(cut)
    W, H = SIZES[lay]
    fps = shots["fps"]
    cuts = shots["cuts"][cut]
    bg, _ = png(KIT / "cards" / f"bg-{lay}.png")
    # Reddit footage carries the Reddit label; game-build footage ("label": "game") says so instead.
    labels = {"reddit": png(KIT / "cards" / f"label-{lay}.png"),
              "game": png(KIT / "cards" / f"label-game-{lay}.png")}
    cards = {n: png(KIT / "cards" / f"{n}-{lay}.png")[0] for n in ("title", "end")}

    starts, lens, total = timeline(cuts)
    n = int(math.ceil(total * fps))
    dip = bg[5, 5]

    def shot_frame(i, c, local, cache):
        if "card" in c:
            return drifted(cards[c["card"]], min(1.0, local / c["dur"])) if c.get("drift") else cards[c["card"]]
        if i not in cache:
            # Phone takes (p..) and the phone feed (f..) go in the phone frame; so do 9:16 game captures on a 16:9 canvas.
            phone = c["clip"][0] in "pf" or (lay == "16x9" and c["clip"].endswith("-9x16"))
            label, label_a = labels.get(c.get("label", "reddit")) or (None, None)
            L = layout(lay, phone, 1080 / 1920 if c["clip"].endswith("-9x16") else 1080 / 2400)
            x, y, w, h = L["box"]
            base = bg.copy()
            if L["radius"]:
                sh = cv2.GaussianBlur(rounded(w, h, L["radius"])[:, :, 0], (0, 0), 14)[:, :, None]
                paste(base, np.zeros((h, w, 3), np.float32), sh, x + 6, min(H - h, y + 14), 0.45)
            base_label = None
            if label is not None:
                lh, lw = label.shape[:2]
                a = L["label"]
                lx = (W - lw) // 2 if a[0] == "center" else (a[1] if a[0] == "left" else a[1] - lw)
                ly = a[1] if a[0] == "center" else a[2]
                if not phone:  # full-frame footage: the label sits on the picture
                    base_label = (lx, min(H - lh, ly))
                else:
                    paste(base, label, label_a, lx, min(H - lh, ly))
            cap = png(KIT / "cards" / "captions" / f"{c['caption']}-{lay}.png") if c.get("caption") else None
            cache.clear()
            cache[i] = (Clip(c["clip"]), base, L, rounded(w, h, L["radius"]) if L["radius"] else None, cap,
                        base_label)
        clip, base, L, mask, cap, base_label = cache[i]
        x, y, w, h = L["box"]
        src = clip.at(c["in"] + local * c.get("speed", 1.0))
        frame = base.copy()
        if src is not None:
            f = src
            if c.get("blurTop"):
                f = f.copy()
                k = c["blurTop"]
                f[:k] = cv2.GaussianBlur(f[:k], (0, 0), 18)
            f = cv2.resize(f, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32)
            if mask is None:
                frame[y:y + h, x:x + w] = f
            else:
                paste(frame, f, mask, x, y)
        if base_label is not None:  # full-frame footage: the label goes over the picture
            label, label_a = labels[c.get("label", "reddit")]
            paste(frame, label, label_a, *base_label)
        if cap is not None:
            ci, ca = cap
            k = min(1.0, local / 0.25)
            ch, cw = ci.shape[:2]
            a = L["cap"]
            if a[0] == "center":
                paste(frame, ci, ca, (W - cw) // 2, a[1] - ch // 2, k)
            elif a[0] == "left":
                paste(frame, ci, ca, a[1], a[2] - ch // 2, k)
            else:
                paste(frame, ci, ca, a[1], a[2] - ch, k)
        return frame

    OUT.mkdir(parents=True, exist_ok=True)
    if FINAL:  # straight to H.264, no VP9 step in between: this is the file to upload
        webm = OUT / f"isle-of-maybe-{cut}-silent.mp4"
        enc = ["-c:v", "libx264", "-crf", "16", "-preset", "veryfast", "-pix_fmt", "yuv420p"]
    else:
        webm = OUT / f"isle-of-maybe-rough-{cut}.webm"
        enc = ["-c:v", "libvpx-vp9", "-crf", "34", "-b:v", "0", "-row-mt", "1", "-deadline", "good", "-cpu-used", "4"]
    p = subprocess.Popen([ff, "-v", "error", "-y", "-f", "image2pipe", "-framerate", str(fps), "-c:v", "mjpeg",
                          "-i", "pipe:0", "-vf", "format=yuv420p", *enc, "-g", str(fps * 2), "-an",
                          str(webm)], stdin=subprocess.PIPE)
    caches = [dict() for _ in cuts]
    for k in range(n):
        t = k / fps
        live = [i for i, s in enumerate(starts) if s <= t < s + lens[i]]
        if not live:
            live = [len(cuts) - 1]
        i = live[-1]
        frame = shot_frame(i, cuts[i], t - starts[i], caches[i])
        if len(live) > 1:
            j = live[0]
            a = min(1.0, (t - starts[i]) / overlap(cuts, i))
            kind = cuts[i].get("xf")
            back = shot_frame(j, cuts[j], t - starts[j], caches[j])
            frame = blend(kind or "fade", back, frame, ease(a) if kind else a, dip)
        ok, jpg = cv2.imencode(".jpg", np.clip(frame, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 92])
        p.stdin.write(jpg.tobytes())
    p.stdin.close()
    p.wait()

    wav = OUT / (f"isle-of-maybe-{cut}-final.wav" if FINAL else f"isle-of-maybe-rough-{cut}.wav")
    mix(shots, cuts, starts, total, wav)
    print(f"{cut}: {total:.1f} s, {n} frames -> {webm.name} ({webm.stat().st_size / 1e6:.1f} MB), {wav.name}")
    return webm, wav, total


def timeline(cuts):
    """Each shot's start and length; cards overlap their neighbours by XF."""
    starts, lens, t = [], [], 0.0
    for i, c in enumerate(cuts):
        t -= overlap(cuts, i)  # cards, chapters and shots with an `xf` overlap the one before
        ln = c["dur"] if "card" in c else (c["out"] - c["in"]) / c.get("speed", 1.0)
        starts.append(t)
        lens.append(ln)
        t += ln
    return starts, lens, t


def write_srt(lay, shots):
    """Captions for the cut as SubRip, timed from the same list as the picture. `lay` is a cut name."""
    starts, lens, _ = timeline(shots["cuts"][lay])
    stamp = lambda t: f"{int(t // 3600):02d}:{int(t % 3600 // 60):02d}:{int(t % 60):02d},{int(round(t % 1 * 1000)) % 1000:03d}"
    rows, k = [], 0
    for c, a, ln in zip(shots["cuts"][lay], starts, lens):
        if c.get("caption"):
            k += 1
            rows.append("\n".join([str(k), f"{stamp(a)} --> {stamp(a + ln)}", shots["captions"][c["caption"]], ""]))
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / f"isle-of-maybe-rough-{lay}.srt"
    path.write_text("\n".join(rows), encoding="utf-8", newline="\n")
    print(f"{lay}: {path.name}, {k} captions")


def read_wav(name):
    with wave.open(str(KIT / "audio" / name)) as w:
        return np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(np.float32) / 32767


def mix(shots, cuts, starts, total, path):
    A = shots["audio"]
    n = int(total * SR) + SR
    out = np.zeros(n, np.float32)

    def add(y, at, gain=1.0):
        s = int(at * SR)
        if s >= n:
            return
        y = y[: n - s]
        out[s:s + len(y)] += y * gain

    def loop(y, length):
        reps = int(math.ceil(length / len(y)))
        return np.tile(y, reps)[:length]

    bed = loop(read_wav(A["bed"]["file"]), n) * A["bed"]["gain"]
    bed[:SR] *= np.linspace(0, 1, SR)
    out += bed
    end_at = next((starts[i] for i, c in enumerate(cuts) if c.get("card") == "end"), total)
    tl = int((end_at + 0.4) * SR)
    theme = loop(read_wav(A["theme"]["file"]), tl) * A["theme"]["gain"]
    fo = int(A["theme"]["fadeOut"] * SR)
    theme[-fo:] *= np.linspace(1, 0, fo)
    theme[: SR // 2] *= np.linspace(0, 1, SR // 2)
    out[:tl] += theme
    for i, c in enumerate(cuts):
        if "sting" in c:
            add(read_wav(A["sting"]["file"]), starts[i] + c["sting"], A["sting"]["gain"])
        for s in c.get("sfx", []):
            at = starts[i] + (s["at"] - c["in"]) / c.get("speed", 1.0)
            add(read_wav(f"{s['sound']}.wav"), at, A["sfxGain"])
    out = out[: int(total * SR)]
    fade = int(1.2 * SR)
    out[-fade:] *= np.linspace(1, 0, fade)
    out *= 0.89 / max(1e-6, float(np.abs(out).max()))
    if MIX_RATE == SR // 2:
        out = out[: len(out) // 2 * 2].reshape(-1, 2).mean(axis=1)  # a gentle low-pass, then every other sample
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(MIX_RATE if MIX_RATE == SR // 2 else SR)
        w.writeframes((out * 32767).astype("<i2").tobytes())


def main():
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    shots = json.loads((KIT / "shots.json").read_text(encoding="utf-8"))
    ff, on_path = ffmpeg()
    lays = [a for a in sys.argv[1:] if a in shots["cuts"]] or list(SIZES)
    for lay in lays:
        write_srt(lay, shots)
        if "--srt-only" in sys.argv:
            continue
        if "--audio-only" in sys.argv:
            cuts = shots["cuts"][lay]
            starts, _, total = timeline(cuts)
            mix(shots, cuts, starts, total, OUT / f"isle-of-maybe-rough-{lay}.wav")
            print(f"{lay}: isle-of-maybe-rough-{lay}.wav ({total:.1f} s)")
            continue
        webm, wav, _ = render(lay, shots, ff)
        if FINAL:
            mp4 = OUT / f"isle-of-maybe-{lay}.mp4"
            subprocess.run([ff, "-v", "error", "-y", "-i", str(webm), "-i", str(wav), "-c:v", "copy", "-c:a", "aac",
                            "-b:a", "192k", "-ar", "48000", "-shortest", "-movflags", "+faststart", str(mp4)], check=True)
            webm.unlink()
            print(f"{lay}: {mp4.name} ({mp4.stat().st_size / 1e6:.1f} MB) with sound")
            continue
        if on_path and full_ffmpeg(ff):
            mp4 = OUT / f"isle-of-maybe-rough-{lay}.mp4"
            subprocess.run([ff, "-v", "error", "-y", "-i", str(webm), "-i", str(wav), "-c:v", "libx264", "-crf", "18",
                            "-preset", "slow", "-pix_fmt", "yuv420p", "-r", str(shots["fps"]), "-c:a", "aac",
                            "-b:a", "192k", "-shortest", "-movflags", "+faststart", str(mp4)], check=True)
            print(f"{lay}: {mp4.name} with sound")


if __name__ == "__main__":
    main()
