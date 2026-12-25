"""mix.py timeline.json out.wav  -- timeline: {dur, music:[{file, src_start, at, len, gain, fade_in, fade_out}], sfx:[{file, at, gain}]}"""
import json, sys, subprocess, numpy as np, functools
SR = 48000
@functools.lru_cache(None)
def load(f):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2)
tl = json.load(open(sys.argv[1]))
N = int(tl['dur'] * SR)
mus = np.zeros((N, 2), np.float32); fx = np.zeros((N, 2), np.float32)
def place(buf, x, at, gain):
    s = int(round(at * SR))
    if s < 0: x = x[-s:]; s = 0
    e = min(N, s + len(x))
    if e > s: buf[s:e] += x[:e - s] * gain
for m in tl['music']:
    x = load(m['file'])
    a = int(m.get('src_start', 0) * SR); L = int(m['len'] * SR) if 'len' in m else len(x) - a
    seg = x[a:a + L].copy()
    fi = int(m.get('fade_in', 0) * SR); fo = int(m.get('fade_out', 0) * SR)
    if fi: seg[:fi] *= np.linspace(0, 1, fi)[:, None]
    if fo: seg[-fo:] *= (np.linspace(1, 0, fo) ** 2)[:, None]
    place(mus, seg, m['at'], m.get('gain', 1.0))
def rated(f, r):
    x = load(f)
    if abs(r - 1) < 1e-3: return x
    n = int(len(x) / r); idx = np.arange(n) * r
    return np.stack([np.interp(idx, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1).astype(np.float32)
for s in tl['sfx']:
    place(fx, rated(s['file'], round(s.get('rate', 1.0), 3)), s['at'], s.get('gain', 1.0))
# gentle ducking of music under sfx hits is skipped; plain sum
mix = mus * tl.get('music_gain', 1.0) + fx * tl.get('sfx_gain', 1.0)
# final fade
fo = int(tl.get('end_fade', 0) * SR)
if fo: mix[-fo:] *= np.linspace(1, 0, fo)[:, None]
print('peak', float(np.abs(mix).max()))
import wave
pcm = np.clip(mix, -1, 1)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_f32le', sys.argv[2]], input=pcm.astype(np.float32).tobytes(), check=True)
