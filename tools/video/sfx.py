"""Render the video kit's audio to WAV (48 kHz, 16-bit, mono).

The three game sounds are ported from src/client/lib/sound.ts, recipe for recipe (same noise generator,
Web Audio's biquad formulas, same envelopes), so the video sounds like the game. The game has no music;
the sea bed and the plucked theme below are made here for the video only, from code, so there is no
licence to clear.

    python3 tools/video/sfx.py [OUT_DIR]      # default brand/video/kit/audio
"""
import math, os, sys, wave
import numpy as np

SR = 48000
OUT = sys.argv[1] if len(sys.argv) > 1 else "brand/video/kit/audio"


def noise(seconds):
    """sound.ts noise(): the same LCG, with JavaScript's double maths and ToInt32 before the mask."""
    n = math.ceil(SR * seconds)
    out = np.empty(n)
    x = 12345
    for i in range(n):
        v = int(float(x) * 1103515245.0 + 12345.0)  # the product is a double in JS, then ToInt32
        x = (v % 2**32) & 0x7FFFFFFF
        out[i] = x / 0x7FFFFFFF * 2 - 1
    return out


def biquad(x, kind, f0, q):
    """Web Audio BiquadFilterNode (lowpass: Q in dB; bandpass: constant 0 dB peak)."""
    w0 = 2 * math.pi * f0 / SR
    c = math.cos(w0)
    if kind == "lowpass":
        alpha = math.sin(w0) / (2 * 10 ** (q / 20))
        b = [(1 - c) / 2, 1 - c, (1 - c) / 2]
    else:
        alpha = math.sin(w0) / (2 * q)
        b = [alpha, 0.0, -alpha]
    a = [1 + alpha, -2 * c, 1 - alpha]
    b = [v / a[0] for v in b]
    a = [1.0, a[1] / a[0], a[2] / a[0]]
    y = np.zeros_like(x)
    x1 = x2 = y1 = y2 = 0.0
    for i, v in enumerate(x):
        o = b[0] * v + b[1] * x1 + b[2] * x2 - a[1] * y1 - a[2] * y2
        x2, x1, y2, y1 = x1, v, y1, o
        y[i] = o
    return y


def env(n, peak, attack, release, start=0.0):
    """setValueAtTime(0) → linearRamp(peak, attack) → exponentialRamp(0.0001, attack + release), then hold."""
    t = np.arange(n) / SR - start
    g = np.zeros(n)
    up = (t >= 0) & (t < attack)
    g[up] = peak * t[up] / attack
    dn = (t >= attack) & (t < attack + release)
    g[dn] = peak * (0.0001 / peak) ** ((t[dn] - attack) / release)
    g[t >= attack + release] = 0.0001
    return g


def triangle(hz, n):
    """A band-limited triangle, like Web Audio's oscillator (odd harmonics up to Nyquist)."""
    t = np.arange(n) / SR
    y = np.zeros(n)
    k = 1
    while k * hz < SR / 2:
        y += ((-1) ** ((k - 1) // 2)) * np.sin(2 * math.pi * k * hz * t) / k**2
        k += 2
    return y * 8 / math.pi**2


def dig():
    return biquad(noise(0.25), "lowpass", 900, 1) * env(math.ceil(SR * 0.25), 0.5, 0.005, 0.22)


def coin():
    n = int(SR * 0.42)
    out = np.zeros(n)
    for i, hz in enumerate([988, 1319]):
        s = i * 0.08
        g = env(n, 0.25, 0.01, 0.29, start=s)
        t = np.arange(n) / SR
        g[(t < s) | (t >= s + 0.32)] = 0
        out += triangle(hz, n) * g
    return out


def quill():
    return biquad(noise(0.12), "bandpass", 3200, 2) * env(math.ceil(SR * 0.12), 0.18, 0.01, 0.1)


def sea(seconds=16.0, seed=7):
    """Waves: brown-ish noise through a slow swell, with a little foam on the crests. Loops cleanly."""
    rng = np.random.default_rng(seed)
    n = int(SR * seconds)
    w = rng.standard_normal(n)
    low = np.convolve(w, np.ones(400) / 400, mode="same")
    foam = biquad(w * 0.3, "bandpass", 2500, 0.7)
    t = np.arange(n) / SR
    swell = 0.55 + 0.45 * np.sin(2 * math.pi * t / 8.0) ** 2  # an 8 s wave; 16 s holds two, so it loops
    crest = np.clip(np.sin(2 * math.pi * t / 8.0 - 0.6), 0, 1) ** 3
    y = low * 6 * swell + foam * crest * 0.6
    fade = int(SR * 0.5)
    y[:fade] *= np.linspace(0, 1, fade)
    y[-fade:] *= np.linspace(1, 0, fade)
    return y / np.max(np.abs(y)) * 0.35


def pluck(hz, seconds, decay=0.996, seed=1):
    """Karplus-Strong: a plucked string, for the theme."""
    rng = np.random.default_rng(seed)
    p = max(2, int(SR / hz))
    buf = rng.uniform(-1, 1, p)
    n = int(SR * seconds)
    out = np.empty(n)
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = decay * 0.5 * (buf[i % p] + buf[(i + 1) % p])
    return out


def theme():
    """Four bars at 100 bpm in D major pentatonic: a light island tune, 9.6 s, loops cleanly."""
    beat = 60 / 100
    notes = {"D4": 293.66, "E4": 329.63, "F#4": 369.99, "A4": 440.0, "B4": 493.88, "D5": 587.33,
             "A3": 220.0, "B3": 246.94, "D3": 146.83, "G3": 196.0}
    # (beat, note, length in beats)
    tune = [(0, "D5", 1), (1, "B4", 0.5), (1.5, "A4", 0.5), (2, "F#4", 1), (3, "A4", 1),
            (4, "B4", 1), (5, "A4", 0.5), (5.5, "F#4", 0.5), (6, "E4", 2),
            (8, "D5", 1), (9, "B4", 0.5), (9.5, "D5", 0.5), (10, "E4", 1), (11, "F#4", 1),
            (12, "A4", 1.5), (13.5, "F#4", 0.5), (14, "D4", 2)]
    bass = [(0, "D3", 4), (4, "G3", 4), (8, "B3", 4), (12, "A3", 4)]
    n = int(SR * beat * 16)
    out = np.zeros(n + SR * 2)
    for k, (b, name, ln) in enumerate(tune):
        s = int(SR * b * beat)
        y = pluck(notes[name], ln * beat + 0.6, 0.997, seed=k + 1) * 0.5
        out[s:s + len(y)] += y
    for k, (b, name, ln) in enumerate(bass):
        s = int(SR * b * beat)
        y = pluck(notes[name], ln * beat + 0.4, 0.9985, seed=50 + k) * 0.35
        out[s:s + len(y)] += y
    tail = out[n:].copy()
    out = out[:n]
    out[:len(tail)] += tail  # fold the ringing tail into the start so the loop is seamless
    return out / np.max(np.abs(out)) * 0.5


def sting():
    """End-card sting: an arpeggio up to the high D, then a coin."""
    beat = 0.14
    out = np.zeros(int(SR * 2.4))
    for k, hz in enumerate([293.66, 369.99, 440.0, 587.33]):
        s = int(SR * k * beat)
        y = pluck(hz, 1.8, 0.998, seed=90 + k) * 0.45
        out[s:s + len(y)] += y[: len(out) - s]
    c = coin()
    s = int(SR * 4 * beat + SR * 0.05)
    out[s:s + len(c)] += c
    return out / np.max(np.abs(out)) * 0.6


def save(name, y):
    os.makedirs(OUT, exist_ok=True)
    pcm = (np.clip(y, -1, 1) * 32767).astype("<i2")
    with wave.open(os.path.join(OUT, name), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(f"{name}: {len(y) / SR:.2f} s")


if __name__ == "__main__":
    save("game-dig.wav", dig())
    save("game-coin.wav", coin())
    save("game-quill.wav", quill())
    save("video-sea-bed-loop-16s.wav", sea())
    save("video-theme-loop-9.6s.wav", theme())
    save("video-end-sting.wav", sting())
