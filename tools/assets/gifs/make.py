"""Builds the Devpost GIF series from the film footage and the pages from pages.py.

Phone entries put portrait footage (584 x 1266) into the page's rounded phone; wide entries crop
1920 x 1080 footage to 3:2 under a pinned label. GIFs are 900 x 600 at 15 fps, one palette each,
then squeezed with gifsicle so every file stays under Devpost's 5 MB gallery limit.

    python3 tools/assets/gifs/make.py FOOTAGE_DIR PAGES_DIR OUT_DIR [entry ...]
"""
import os, subprocess, sys

FOOT, PAGES, OUT = sys.argv[1:4]
ONLY = sys.argv[4:]
FPS = 15
LIMIT = 4.8 * 1024 * 1024

# (clip, start s, end s, speed): pieces played one after another.
PLAN = {
    '01-pick': ('phone', [('u-pick', 0.3, 7.6, 1.3)]),
    '02-follow': ('phone', [('u-hunt', 0.4, 10.0, 1.6)]),
    '03-tide': ('wide', [('cine-tide', 0.6, 6.4, 1.2)]),
    '04-dig': ('wide', [('cine-find', 0.8, 7.4, 1.1)]),
    '05-chart': ('phone', [('u-reveal', 3.6, 8.5, 1.3), ('u-chart', 2.2, 17.0, 2.4)]),
    '06-tomorrow': ('phone', [('u-open', 1.6, 4.1, 1.0), ('u-result', 0.0, 3.6, 1.0)]),
    '07-living': ('wide', [('cine-crowd', 0.6, 6.0, 1.0)]),
    '00-open': ('open', [('b-coral', 0.5, 1.4, 1.0), ('b-volcanic', 0.5, 1.4, 1.0), ('b-autumn', 0.5, 1.4, 1.0),
                         ('b-mangrove', 0.5, 1.4, 1.0), ('b-frost', 0.5, 1.4, 1.0), ('b-night', 0.5, 1.4, 1.0)]),
}

run = lambda cmd: subprocess.run(cmd, check=True)


def pieces(parts, vf):
    """ffmpeg inputs and a filter that trims, speeds, shapes and joins the pieces."""
    args, chains = [], []
    for i, (clip, a, b, sp) in enumerate(parts):
        args += ['-ss', str(a), '-t', str(b - a), '-i', f'{FOOT}/{clip}.mp4']
        chains.append(f'[{i}:v]setpts=(PTS-STARTPTS)/{sp},fps={FPS},{vf},setsar=1[p{i}]')
    joined = ''.join(f'[p{i}]' for i in range(len(parts)))
    chains.append(f'{joined}concat=n={len(parts)}:v=1:a=0[v]')
    return args, ';'.join(chains)


def build(name):
    kind, parts = PLAN[name]
    tmp = f'{OUT}/_{name}.mp4'
    if kind == 'phone':
        args, fc = pieces(parts, 'scale=240:520:flags=lanczos,format=rgba')
        n = len(parts)
        fc += (f';[{n + 1}:v]format=gray,crop=240:520:590:40[m];[v][m]alphamerge[s]'
               f';[{n}:v][s]overlay=590:40:shortest=1[o]')
        args += ['-loop', '1', '-i', f'{PAGES}/{name}.png', '-loop', '1', '-i', f'{PAGES}/phone-mask.png']
    else:
        args, fc = pieces(parts, 'crop=1620:1080,scale=900:600:flags=lanczos')
        n = len(parts)
        page = '00-open' if kind == 'open' else name
        fc += f';[v][{n}:v]overlay=0:0:shortest=1[o]'
        args += ['-loop', '1', '-i', f'{PAGES}/{page}.png']
    # The page and mask are looped stills: stop at the footage's own length.
    dur = sum((b - a) / sp for _, a, b, sp in parts)
    run(['ffmpeg', '-v', 'error', '-y', *args, '-filter_complex', fc, '-map', '[o]', '-t', f'{dur:.3f}',
         '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '14', '-pix_fmt', 'yuv420p', tmp + '.part.mp4'])
    os.replace(tmp + '.part.mp4', tmp)
    gif = f'{OUT}/{name}.gif'
    # One palette per GIF; the page doesn't move, so diff mode spends colours on the footage.
    # 3D footage is heavy: step down frame rate, colours and dither until it fits.
    tries = [(15, 192, 'sierra2_4a', 30), (12, 160, 'sierra2_4a', 60), (12, 128, 'bayer:bayer_scale=4', 80),
             (10, 128, 'bayer:bayer_scale=4', 100), (10, 96, 'bayer:bayer_scale=3', 140), (8, 96, 'bayer:bayer_scale=3', 160)]
    for fps, colors, dither, lossy in tries:
        run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-filter_complex',
             f'[0:v]fps={fps},split[a][b];[a]palettegen=max_colors={colors}:stats_mode=diff[p];'
             f'[b][p]paletteuse=dither={dither}:diff_mode=rectangle', gif])
        run(['gifsicle', '-O3', f'--lossy={lossy}', '-b', gif])
        if os.path.getsize(gif) <= LIMIT:
            break
    os.remove(tmp)
    print(f'{name}.gif  {os.path.getsize(gif) / 1e6:.2f} MB')


os.makedirs(OUT, exist_ok=True)
for name in PLAN:
    if not ONLY or name in ONLY:
        build(name)
