#!/usr/bin/env python3
"""손맛 효과음 묶음: 승패 신호, 칩 쏟아짐, 동전, 룰렛 공, 주사위 던지기, 릴 멈춤, 버튼 틱, 미션 성공·실패.
칩 소리는 이미 있는 CC0 칩 녹음(chip_bet_*)을 잘라 겹쳐 만들고, 나머지는 합성한다. 모두 CC0로 공개.
python3 tools/gen_sfx_juice.py [이름...]  →  assets/sfx/<이름>.ogg (+ SFX_SOURCES.csv에 줄 추가)
"""
import csv, os, subprocess, sys, tempfile, wave
import numpy as np
from scipy.signal import butter, lfilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets/sfx')
SR = 44100
rng = np.random.default_rng(20261222)

def secs(s): return np.arange(int(SR * s)) / SR
def silence(s): return np.zeros(int(SR * s))
def bp(x, lo, hi, order=2):
    b, a = butter(order, [lo / (SR / 2), min(hi, SR / 2 - 100) / (SR / 2)], btype='band'); return lfilter(b, a, x)
def lp(x, cut, order=2): b, a = butter(order, cut / (SR / 2)); return lfilter(b, a, x)
def hp(x, cut, order=2): b, a = butter(order, cut / (SR / 2), btype='high'); return lfilter(b, a, x)
def noise(s): return rng.standard_normal(int(SR * s))
def norm(x, peak=0.8): m = np.max(np.abs(x)) or 1; return x / m * peak
def place(dst, src, at, gain=1.0):
    k = int(at * SR); n = min(len(src), len(dst) - k)
    if n > 0: dst[k:k + n] += gain * src[:n]
def fade(x, a=0.002, r=0.05):
    x = x.copy(); ai, ri = int(SR * a), int(SR * r)
    if ai: x[:ai] *= np.linspace(0, 1, ai)
    if ri: x[-ri:] *= np.linspace(1, 0, ri)
    return x

def load(name):
    """ogg 파일을 모노 float 배열로"""
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', os.path.join(OUT, name), '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float64) / 32768
def resample(x, rate):
    """rate > 1이면 높고 짧게"""
    idx = np.arange(0, len(x) - 1, rate); i0 = idx.astype(int); fr = idx - i0
    return x[i0] * (1 - fr) + x[np.minimum(i0 + 1, len(x) - 1)] * fr
def trim(x, thr=0.02):
    on = np.where(np.abs(x) > thr * np.max(np.abs(x)))[0]
    return x[on[0]:] if len(on) else x

CHIPS = None
def chips():
    global CHIPS
    if CHIPS is None: CHIPS = [trim(load(f'chip_bet_{i}.ogg')) for i in range(1, 5)]
    return CHIPS

def bell(f, dur, decay=6.0, partials=((1, 1.0), (2.0, 0.35), (3.01, 0.18), (4.2, 0.08)), attack=0.003):
    x = secs(dur); y = np.zeros_like(x)
    for m, g in partials: y += g * np.sin(2 * np.pi * f * m * x) * np.exp(-x * decay * (0.7 + 0.5 * m))
    a = int(SR * attack); y[:a] *= np.linspace(0, 1, a)
    return y
def tink(f):
    x = secs(0.25); return (np.sin(2 * np.pi * f * x) + 0.5 * np.sin(2 * np.pi * f * 2.76 * x) + 0.25 * np.sin(2 * np.pi * f * 5.4 * x)) * np.exp(-x * 28)
def thump(f=90, dur=0.18, decay=28):
    x = secs(dur); sweep = f * (1 + 1.5 * np.exp(-x * 60)); ph = 2 * np.pi * np.cumsum(sweep) / SR
    return np.sin(ph) * np.exp(-x * decay)
def click(dur=0.006, lo=2000, hi=9000):
    n = noise(dur); return bp(n, lo, hi) * np.exp(-secs(dur) * (3 / dur))

# ---------------------------------------------------------------- 소리들
def ui_tick():
    x = silence(0.05); place(x, click(0.004, 2500, 12000), 0.0, 1.0); place(x, np.sin(2 * np.pi * 2400 * secs(0.02)) * np.exp(-secs(0.02) * 260), 0.0, 0.35)
    return norm(x, 0.5)

def chip_stack(seed):
    r = np.random.default_rng(seed); x = silence(0.75); t = 0.0; gap = 0.055
    for k in range(9):
        c = resample(chips()[r.integers(4)], 0.94 + 0.14 * r.random())
        place(x, c, t, 0.95 - 0.05 * k); t += gap; gap *= 0.86
    place(x, lp(noise(0.25), 900) * np.exp(-secs(0.25) * 12), 0.02, 0.08)  # 펠트 위로 미는 마찰
    return norm(fade(x, 0.0, 0.08), 0.75)

def coin_shower():
    x = silence(1.5); t = 0.0
    while t < 1.15:
        place(x, tink(2400 + 2600 * rng.random()), t, 0.35 + 0.5 * rng.random()); t += 0.012 + 0.05 * (t / 1.15) * rng.random()
    for k in range(6): place(x, thump(140 + 60 * rng.random(), 0.1, 40), 0.05 + 0.2 * k, 0.25)
    return norm(fade(x, 0.0, 0.2), 0.7)

def win_small():
    x = silence(0.9); place(x, bell(1318.5, 0.8, 5), 0.0, 0.8); place(x, bell(1975.5, 0.8, 4.5), 0.09, 0.9)
    place(x, hp(noise(0.5), 6000) * np.exp(-secs(0.5) * 8), 0.09, 0.05)
    return norm(fade(x, 0.0, 0.1), 0.6)

def win_big():
    x = silence(2.0); notes = [1046.5, 1318.5, 1568.0, 2093.0, 2637.0]
    for i, f in enumerate(notes): place(x, bell(f, 1.6, 3.2), 0.07 * i, 0.75)
    for f in (1046.5, 1318.5, 1568.0): place(x, bell(f, 1.6, 1.6, ((1, 1.0), (2.0, 0.2))), 0.36, 0.35)
    place(x, thump(70, 0.35, 10), 0.0, 0.9)
    shimmer = hp(noise(1.4), 7000) * np.exp(-secs(1.4) * 2.5) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * secs(1.4)))
    place(x, shimmer, 0.3, 0.06)
    return norm(fade(x, 0.0, 0.3), 0.7)

def lose_soft():
    x = silence(0.55); place(x, thump(110, 0.2, 22), 0.0, 0.7)
    for i, f in enumerate((440.0, 349.2)):
        tone = lp(np.sin(2 * np.pi * f * secs(0.32)) + 0.3 * np.sin(2 * np.pi * 2 * f * secs(0.32)), 1400) * np.exp(-secs(0.32) * 9)
        place(x, tone, 0.06 + 0.13 * i, 0.35)
    return norm(fade(x, 0.0, 0.08), 0.45)

def push_soft():
    x = silence(0.35); place(x, click(0.005, 1500, 6000), 0.0, 0.5); place(x, bell(659.3, 0.3, 9, ((1, 1.0), (2, 0.2))), 0.005, 0.6)
    return norm(x, 0.4)

def mission_pass():
    x = silence(1.9); seq = [(783.99, 0.0), (1046.5, 0.12), (1318.5, 0.24), (1568.0, 0.40)]
    for f, at in seq: place(x, bell(f, 1.4, 3.0 if at < 0.4 else 1.8), at, 0.8)
    place(x, chip_stack(7), 0.42, 0.5)
    return norm(fade(x, 0.0, 0.3), 0.7)

def mission_fail():
    x = silence(0.8)
    for i, f in enumerate((659.3, 523.3)):
        place(x, lp(bell(f, 0.6, 5, ((1, 1.0), (2.0, 0.25))), 2500), 0.16 * i, 0.6)
    return norm(fade(x, 0.0, 0.1), 0.45)

def roulette_spin():
    """공이 테두리를 돌다(점점 느려지는 회전음) 프렛에 부딪혀 튀고 칸에 들어간다. 4.3초: 화면의 휠 회전과 같은 길이"""
    d = 4.3; x = silence(d); tt = secs(3.25)
    rate = 7.5 * np.exp(-tt * 0.42) + 1.2                      # 공 회전 수(초당), 감속
    phase = 2 * np.pi * np.cumsum(rate) / SR
    roll = bp(noise(3.25), 900, 5200) * (0.55 + 0.45 * np.sin(phase) ** 2) * np.exp(-tt * 0.25)
    roll *= np.minimum(1, tt / 0.15)
    whoosh = bp(noise(3.25), 180, 700) * 0.6 * np.exp(-tt * 0.5)
    place(x, roll + whoosh, 0.0, 0.5)
    # 프렛에 부딪히는 딸깍: 3.2초부터, 간격이 줄며 튄다
    t = 3.22; gaps = [0.16, 0.12, 0.10, 0.075, 0.06, 0.05, 0.045]
    for i, g in enumerate(gaps):
        place(x, click(0.008, 1800, 8000), t, 1.0 - 0.1 * i); place(x, thump(500, 0.04, 80), t, 0.25); t += g
    # 칸 안에서 작게 구른다
    place(x, bp(noise(0.5), 600, 3000) * np.exp(-secs(0.5) * 9), t, 0.25)
    return norm(fade(x, 0.02, 0.15), 0.7)

def dice_throw():
    """손에서 놓는 바람 소리 → 주사위 둘이 펠트에 떨어져 구르고 → 뒤 벽(고무 피라미드)에 맞고 → 몇 번 굴러 멈춘다"""
    x = silence(1.0); place(x, bp(noise(0.12), 300, 1800) * np.sin(np.linspace(0, np.pi, int(SR * 0.12))), 0.0, 0.25)
    for die in range(2):
        t = 0.16 + 0.03 * die
        for i in range(9):
            g = 1.0 if i in (0, 4) else 0.55 * (0.9 ** i)
            place(x, click(0.01, 1200, 7000), t, g); place(x, thump(260 + 40 * die, 0.05, 70), t, 0.35 * g)
            t += (0.07 if i < 3 else 0.05) * (1.05 ** i) + 0.01 * rng.random()
            if i == 3: place(x, thump(180, 0.12, 30), t, 0.6); t += 0.03     # 벽
    return norm(fade(x, 0.0, 0.08), 0.7)

def reel_stop(seed):
    r = np.random.default_rng(seed); x = silence(0.2)
    place(x, thump(85 + 20 * r.random(), 0.16, 30), 0.0, 0.9); place(x, click(0.006, 1500, 6000), 0.0, 0.6)
    place(x, click(0.004, 3000, 9000), 0.035, 0.3)
    return norm(x, 0.65)

def card_snap():
    """카드를 뒤집어 펠트에 탁 놓는 짧은 소리 (기존 flip 보강용 대체)"""
    x = silence(0.12); place(x, bp(noise(0.03), 800, 6000) * np.exp(-secs(0.03) * 120), 0.0, 0.8); place(x, thump(220, 0.05, 90), 0.01, 0.4)
    return norm(x, 0.6)

SOUNDS = {
    'ui_tick': (ui_tick, '버튼을 누를 때 짧은 틱'),
    'chip_stack_1': (lambda: chip_stack(1), '지급 칩이 와르르 쌓이는 소리 (chip_bet 녹음 9개를 가속 간격으로 겹침)'),
    'chip_stack_2': (lambda: chip_stack(2), '지급 칩이 와르르 쌓이는 소리 2'),
    'chip_stack_3': (lambda: chip_stack(3), '지급 칩이 와르르 쌓이는 소리 3'),
    'coin_shower': (coin_shower, '큰 승리: 동전이 쏟아지는 금속음'),
    'win_small': (win_small, '이겼을 때 밝은 두 음 차임'),
    'win_big': (win_big, '크게 이겼을 때 다섯 음 아르페지오와 반짝임'),
    'lose_soft': (lose_soft, '졌을 때 낮고 짧은 두 음 (과하지 않게)'),
    'push_soft': (push_soft, '비겼을 때 중립 한 음'),
    'mission_pass': (mission_pass, '미션 성공 팡파르'),
    'mission_fail': (mission_fail, '미션 실패 두 음'),
    'roulette_spin': (roulette_spin, '룰렛 공이 돌다 프렛에 튀고 칸에 들어가는 4.3초'),
    'dice_throw': (dice_throw, '크랩스 주사위 던지기: 펠트, 벽, 구름'),
    'reel_stop_1': (lambda: reel_stop(1), '릴 멈춤 쿵 1'), 'reel_stop_2': (lambda: reel_stop(2), '릴 멈춤 쿵 2'), 'reel_stop_3': (lambda: reel_stop(3), '릴 멈춤 쿵 3'),
    'card_snap': (card_snap, '카드를 탁 놓는 소리'),
}

def main():
    rows = list(csv.reader(open(os.path.join(OUT, '_docs/SFX_SOURCES.csv'), encoding='utf-8-sig')))
    have = {r[0] for r in rows}
    only = set(sys.argv[1:])
    for name, (fn, ko) in SOUNDS.items():
        if only and name not in only: continue
        x = np.clip(fn(), -1, 1)
        with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tmp:
            w = wave.open(tmp.name, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes()); w.close()
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', tmp.name, '-c:a', 'libvorbis', '-q:a', '5', os.path.join(OUT, f'{name}.ogg')], check=True)
            os.unlink(tmp.name)
        if f'{name}.ogg' not in have:
            src = 'chip_bet_1~4.ogg (CC0) 가공 + 합성' if name.startswith('chip_stack') or name == 'mission_pass' else f'synth: {name}'
            rows.append([f'{name}.ogg', src, 'im-new-to-casino (tools/gen_sfx_juice.py)', '-', 'CC0 1.0 (자체 합성·가공)', ko])
    with open(os.path.join(OUT, '_docs/SFX_SOURCES.csv'), 'w', encoding='utf-8-sig', newline='') as f:
        csv.writer(f).writerows(rows)
    print(len(SOUNDS), 'sounds')

if __name__ == '__main__':
    main()
