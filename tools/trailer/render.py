"""Trailer renderer. python3 render.py preview  -> contact sheet; python3 render.py render [seg...] -> seg mp4s; python3 render.py join"""
import json, sys, os, subprocess, glob
import numpy as np, cv2

FPS = 30
W, H = 1920, 1080
ROOT = '/home/claude/trailer'
CG = '/home/claude/im-new-to-casino/art/cg/'
ASSET = '/home/claude/k12/store/assets/'
SEG = f'{ROOT}/seg'
os.makedirs(SEG, exist_ok=True)


def cg(n):
    return glob.glob(f'{CG}cg_{n}_*.webp')[0]


# ---------------------------------------------------------------- timeline
TL = [
    dict(id='01_logo', kind='logo', dur=3.6, fade_in=0.5),
    dict(id='02_story_a', kind='still', img=f'{ROOT}/raw/story/000002.jpg', dur=3.2, z=(1.0, 1.04), c=(0.42, 0.45)),
    dict(id='03_story_b', kind='still', img=f'{ROOT}/raw/story/000005.jpg', dur=3.4, z=(1.04, 1.08), c=(0.42, 0.45)),
    dict(id='04_gone', kind='still', img=cg('003'), dur=2.7, z=(1.12, 1.02), c=(0.45, 0.4), ovl='cap_gone', ovl_t=(0.25, 99)),
    dict(id='05_call', kind='still', img=cg('006'), dur=3.1, z=(1.0, 1.07), c=(0.5, 0.45), ovl='cap_call', ovl_t=(0.2, 99)),
    dict(id='06_learn', kind='card', ovl='card_learn', dur=2.3, z=(1.0, 1.04)),
    dict(id='07_bj', kind='rec', dir='bj', ranges=[(0.4, 7.9)], ovl='tag_bj', ovl_t=(0.0, 2.0)),
    dict(id='08_rou', kind='rec', dir='rou', ranges=[(0.8, 3.4), (5.4, 10.2)], ovl='tag_rou', ovl_t=(0.0, 1.9)),
    dict(id='09_craps', kind='rec', dir='craps', ranges=[(0.3, 5.9)], ovl='tag_craps', ovl_t=(0.0, 1.9)),
    dict(id='10_bac', kind='rec', dir='bac', ranges=[(0.6, 5.8)], ovl='tag_bac', ovl_t=(0.0, 1.9)),
    dict(id='11_slot', kind='rec', dir='slot', ranges=[(0.2, 2.2), (8.2, 10.3)], ovl='tag_slot', ovl_t=(0.0, 1.8)),
    dict(id='12_lesson', kind='still', img=f'{ROOT}/still_lesson.jpg', dur=3.0, z=(1.45, 1.52), c=(0.5, 0.31), ovl='cap_lesson', ovl_t=(0.2, 99)),
    dict(id='13_s1', kind='still', img=cg('018'), dur=1.6, z=(1.0, 1.06), c=(0.55, 0.45), ovl='cap_story', ovl_t=(0.15, 99)),
    dict(id='14_s2', kind='still', img=cg('010'), dur=1.6, z=(1.06, 1.0), c=(0.6, 0.45), ovl='cap_story', ovl_t=(-1, 99)),
    dict(id='15_s3', kind='still', img=cg('045'), dur=1.8, z=(1.0, 1.06), c=(0.5, 0.45), ovl='cap_story', ovl_t=(-1, 99)),
    dict(id='16_queen', kind='still', img=cg('064'), dur=3.4, z=(1.0, 1.08), c=(0.35, 0.4), ovl='cap_queen', ovl_t=(0.3, 99)),
    dict(id='17_end', kind='end', dur=5.5, fade_out=1.2),
]


# ---------------------------------------------------------------- helpers
def load_rgba(path):
    im = cv2.imread(path, cv2.IMREAD_UNCHANGED)
    if im.shape[2] == 3:
        im = np.dstack([im, np.full(im.shape[:2], 255, np.uint8)])
    return im


_ov = {}


def overlay(name):
    if name not in _ov:
        im = load_rgba(f'{ROOT}/ovl/{name}.png')
        a = im[:, :, 3:4].astype(np.float32) / 255
        _ov[name] = (im[:, :, :3].astype(np.float32) * a, a)
    return _ov[name]


def blend(base, name, k):
    if k <= 0:
        return base
    pm, a = overlay(name)
    out = base.astype(np.float32) * (1 - a * k) + pm * k
    return out.astype(np.uint8)


def kb(img, z, cx, cy):
    """scale img about (cx,cy) fraction, output W x H"""
    h, w = img.shape[:2]
    s = z * max(W / w, H / h)
    px, py = cx * w, cy * h
    # keep the crop inside the image
    hw, hh = W / (2 * s), H / (2 * s)
    px = min(max(px, hw), w - hw); py = min(max(py, hh), h - hh)
    M = np.float32([[s, 0, W / 2 - s * px], [0, s, H / 2 - s * py]])
    return cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def ease(t):
    return t * t * (3 - 2 * t)


def ovl_k(seg, t, dur):
    if 'ovl' not in seg:
        return 0
    a, b = seg.get('ovl_t', (0, 99))
    if a < 0:
        k = 1.0
    else:
        k = min(1, max(0, (t - a) / 0.22))
    if b < 99:
        k = min(k, max(0, (b - t) / 0.25))
    return k


_rec = {}


def rec_frames(d):
    if d not in _rec:
        m = json.load(open(f'{ROOT}/raw/{d}/meta.json'))['frames']
        R = float(open(f'{ROOT}/raw/{d}/rate.txt').read())
        t0 = m[0]['t']
        _rec[d] = ([(f['t'] - t0) * R for f in m], [f'{ROOT}/raw/{d}/{f["name"]}' for f in m])
    return _rec[d]


_img = {}


def img(path):
    if path not in _img:
        _img[path] = cv2.imread(path, cv2.IMREAD_COLOR)
    return _img[path]


def seg_dur(seg):
    if seg['kind'] == 'rec':
        return sum(b - a for a, b in seg['ranges'])
    return seg['dur']


def frame(seg, t):
    dur = seg_dur(seg)
    u = t / dur
    k = seg['kind']
    if k == 'still':
        z0, z1 = seg['z']; z = z0 + (z1 - z0) * ease(u)
        f = kb(img(seg['img']), z, *seg['c'])
    elif k == 'card':
        pm, a = overlay(seg['ovl'])
        z0, z1 = seg['z']; z = z0 + (z1 - z0) * u
        f = kb(pm.astype(np.uint8), z, 0.5, 0.5)
    elif k == 'rec':
        vs, names = rec_frames(seg['dir'])
        acc = 0
        for a, b in seg['ranges']:
            if t < acc + (b - a) or (a, b) == seg['ranges'][-1]:
                v = a + (t - acc); break
            acc += b - a
        i = int(np.searchsorted(vs, v, side='right')) - 1
        f = img(names[max(0, i)]).copy()
        if f.shape[1] != W:
            f = cv2.resize(f, (W, H), interpolation=cv2.INTER_AREA)
    elif k in ('logo', 'end'):
        hero = img(ASSET + 'library_hero.jpg')
        s = H / hero.shape[0]
        span = hero.shape[1] * s - W
        x0 = (0.30 + 0.12 * u) * span if k == 'logo' else 0.5 * span
        M = np.float32([[s, 0, -x0], [0, s, 0]])
        f = cv2.warpAffine(hero, M, (W, H), flags=cv2.INTER_AREA)
        dark = 0.35 if k == 'logo' else 0.55
        f = (f.astype(np.float32) * (1 - dark)).astype(np.uint8)
        lg = load_logo()
        lk = min(1, max(0, (t - 0.5) / 0.6)) if k == 'logo' else min(1, t / 0.5)
        sc = (0.92 + 0.06 * ease(min(1, t / 1.6))) if k == 'logo' else 0.8
        yc = 0.5 if k == 'logo' else 0.40
        f = paste_logo(f, lg, sc, yc, lk)
        if k == 'end':
            f = blend(f, 'end_text', min(1, max(0, (t - 0.6) / 0.4)))
    else:
        raise ValueError(k)
    f = blend(f, seg['ovl'], ovl_k(seg, t, dur)) if seg.get('ovl') and k != 'card' else f
    # fades
    fi, fo = seg.get('fade_in', 0), seg.get('fade_out', 0)
    g = 1.0
    if fi and t < fi: g = t / fi
    if fo and t > dur - fo: g = min(g, (dur - t) / fo)
    if g < 1: f = (f.astype(np.float32) * g).astype(np.uint8)
    return f


_logo = None


def load_logo():
    global _logo
    if _logo is None:
        _logo = load_rgba(ASSET + 'library_logo.png')
    return _logo


def paste_logo(f, lg, sc, yc, k):
    if k <= 0: return f
    w = int(1280 * sc); h = int(lg.shape[0] * w / lg.shape[1])
    l = cv2.resize(lg, (w, h), interpolation=cv2.INTER_AREA)
    x = (W - w) // 2; y = int(H * yc - h / 2)
    roi = f[y:y + h, x:x + w].astype(np.float32)
    a = l[:, :, 3:4].astype(np.float32) / 255 * k
    f = f.copy(); f[y:y + h, x:x + w] = (roi * (1 - a) + l[:, :, :3] * a).astype(np.uint8)
    return f


# ---------------------------------------------------------------- commands
def preview():
    tiles = []
    for seg in TL:
        d = seg_dur(seg)
        for t in np.linspace(0.05, d - 0.05, 4):
            tiles.append((cv2.resize(frame(seg, t), (320, 180), interpolation=cv2.INTER_AREA), f"{seg['id']} {t:.1f}"))
    cols = 8; rows = (len(tiles) + cols - 1) // cols
    sheet = np.zeros((rows * 180, cols * 320, 3), np.uint8)
    for i, (tl, lab) in enumerate(tiles):
        y, x = (i // cols) * 180, (i % cols) * 320
        sheet[y:y + 180, x:x + 320] = tl
        cv2.putText(sheet, lab, (x + 4, y + 14), cv2.FONT_HERSHEY_SIMPLEX, 0.42, (0, 255, 255), 1)
    cv2.imwrite(f'{ROOT}/preview.jpg', sheet, [cv2.IMWRITE_JPEG_QUALITY, 80])
    print('total', sum(seg_dur(s) for s in TL))


def render(ids):
    for seg in TL:
        if ids and seg['id'] not in ids: continue
        d = seg_dur(seg); n = int(round(d * FPS))
        out = f'{SEG}/{seg["id"]}.mp4'
        p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                              '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-pix_fmt', 'yuv420p', '-g', '60', out], stdin=subprocess.PIPE)
        for i in range(n):
            f = frame(seg, i / FPS)
            p.stdin.write(cv2.cvtColor(f, cv2.COLOR_BGR2RGB).tobytes())
        p.stdin.close(); p.wait()
        print(seg['id'], n, 'frames')


def join():
    with open(f'{SEG}/list.txt', 'w') as fh:
        for seg in TL:
            fh.write(f"file '{seg['id']}.mp4'\n")
    total = sum(round(seg_dur(s) * FPS) for s in TL) / FPS
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{SEG}/list.txt', '-c', 'copy', f'{ROOT}/video_only.mp4'], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{ROOT}/video_only.mp4', '-i', f'{ROOT}/mix.wav', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k',
                    '-shortest', '-movflags', '+faststart', f'{ROOT}/trailer_1080p.mp4'], check=True)
    # Steam: one continuous encode (the stream-copied concat of separately encoded segments failed Steam's
    # transcoder) at a high bitrate (Steam asks for 5000+ kbps; CRF 14 gives about 9.5 Mbps here).
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{ROOT}/video_only.mp4', '-i', f'{ROOT}/mix.wav', '-map', '0:v', '-map', '1:a',
                    '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-profile:v', 'high', '-level', '4.1', '-pix_fmt', 'yuv420p',
                    '-r', str(FPS), '-g', '60', '-bf', '2', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-ac', '2',
                    '-shortest', '-movflags', '+faststart', f'{ROOT}/trailer_steam_1080p.mp4'], check=True)
    print('joined', total)


def starts():
    acc = 0; out = {}
    for seg in TL:
        out[seg['id']] = acc; acc += round(seg_dur(seg) * FPS) / FPS
    return out, acc


if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'preview': preview()
    elif cmd == 'render': render(sys.argv[2:])
    elif cmd == 'join': join()
    elif cmd == 'starts': print(json.dumps(starts()))
