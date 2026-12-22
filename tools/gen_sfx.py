#!/usr/bin/env python3
"""대본에는 있는데 파일이 없던 효과음 11개를 코드로 합성한다 (직접 만든 소리라 라이선스 문제 없음, CC0로 공개).
python3 tools/gen_sfx.py  →  assets/sfx/<이름>.ogg (+ SFX_SOURCES.csv에 줄 추가)
"""
import csv, os, subprocess, sys, tempfile, wave
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets/sfx')
SR = 44100
rng = np.random.default_rng(20261221)

def t(sec): return np.arange(int(SR * sec)) / SR
def env(n, a=0.005, r=0.2):
    e = np.ones(n); ai = max(1, int(SR * a)); ri = max(1, int(SR * r))
    e[:ai] = np.linspace(0, 1, ai); e[-ri:] *= np.linspace(1, 0, ri); return e
def lowpass(x, cut):
    # 1차 IIR을 두 번 (부드러운 저역 통과)
    a = np.exp(-2 * np.pi * cut / SR); y = np.zeros_like(x); s = 0.0
    for _ in range(2):
        out = np.empty_like(x); s = 0.0
        for i, v in enumerate(x): s = (1 - a) * v + a * s; out[i] = s
        x = out
    return x
def highpass(x, cut): return x - lowpass(x, cut)
def bandpass(x, lo, hi): return highpass(lowpass(x, hi), lo)
def noise(sec): return rng.standard_normal(int(SR * sec))
def norm(x, peak=0.8): m = np.max(np.abs(x)) or 1; return x / m * peak

def bingo_ball():
    x = t(0.35); pop = np.sin(2 * np.pi * (900 - 400 * x) * x) * np.exp(-x * 30)
    click = np.zeros_like(x); n = int(SR * 0.02); click[:n] = highpass(noise(0.02), 2000) * np.linspace(1, 0, n)
    return norm(pop + 0.6 * click)
def slot_spin():
    d = 1.1; x = np.zeros(int(SR * d)); pos = 0.0; i = 0
    while pos < d - 0.02:
        k = int(pos * SR); n = int(SR * 0.012); c = highpass(noise(0.012), 1500) * np.exp(-np.arange(n) / SR * 400)
        x[k:k + n] += c[: len(x[k:k + n])]
        gap = 0.03 + 0.05 * abs((pos / d) - 0.5) * 2; pos += gap; i += 1
    whir = bandpass(noise(d), 200, 900) * 0.25 * env(len(x), 0.1, 0.3)
    return norm(x + whir)
def slot_win():
    out = np.zeros(int(SR * 1.3))
    for j, f in enumerate([523.25, 659.25, 783.99, 1046.5]):
        x = t(0.7); tone = (np.sin(2 * np.pi * f * x) + 0.4 * np.sin(2 * np.pi * 2 * f * x) + 0.2 * np.sin(2 * np.pi * 3.01 * f * x)) * np.exp(-x * 5)
        k = int(SR * 0.13 * j); out[k:k + len(tone)] += tone[: len(out) - k]
    return norm(out)
def crowd_cheer():
    d = 1.9; base = np.zeros(int(SR * d))
    for _ in range(24):  # 목소리 여럿: 띠 잡음에 제각각 떨림
        f0 = rng.uniform(300, 1400); v = bandpass(noise(d), f0 * 0.8, f0 * 1.25)
        mod = 0.6 + 0.4 * np.sin(2 * np.pi * rng.uniform(3, 7) * t(d) + rng.uniform(0, 6))
        base += v * mod
    shape = np.minimum(1, t(d) / 0.35) * np.minimum(1, (d - t(d)) / 0.8)
    return norm(base * shape, 0.7)
def water():
    d = 2.2; b = np.cumsum(noise(d)); b = highpass(b - b.mean(), 60); b = lowpass(b, 700)
    lap = b * (0.6 + 0.4 * np.sin(2 * np.pi * 0.7 * t(d)))
    for _ in range(14):
        k = rng.integers(0, int(SR * (d - 0.1))); x = t(0.06); f = rng.uniform(900, 1800)
        lap[k:k + len(x)] += 0.15 * np.max(np.abs(lap)) * np.sin(2 * np.pi * (f + 3000 * x) * x) * np.exp(-x * 60)
    return norm(lap * env(len(lap), 0.2, 0.5), 0.6)
def car_pass():
    d = 2.4; x = t(d); c = (x - d / 2) / 0.45; amp = 1 / (1 + c * c)
    v = noise(d); lo = lowpass(v, 500) * 3; hi = bandpass(v, 600, 2500)
    pitch = 1 + 0.15 * np.tanh(-c)
    eng = np.sin(2 * np.pi * np.cumsum(90 * pitch) / SR) * 0.4
    return norm((lo + 0.4 * hi + eng) * amp, 0.7)
def door_open():
    d = 1.0; x = t(d); f = 140 + 120 * np.sin(np.pi * x / d) + 25 * rng.standard_normal(len(x)).cumsum() / 400
    creak = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (0.3 + 0.7 * (rng.random(len(x)) > 0.6))
    creak = bandpass(creak, 300, 2500) * env(len(x), 0.05, 0.3)
    thump = np.zeros_like(x); k = int(SR * 0.85); tt = t(0.15); thump[k:k + len(tt)] = np.sin(2 * np.pi * 70 * tt) * np.exp(-tt * 30)
    return norm(creak * 0.7 + thump)
def lightbulb():
    d = 1.2; x = t(d); hum = np.sin(2 * np.pi * 120 * x) + 0.5 * np.sin(2 * np.pi * 240 * x) + 0.3 * np.sign(np.sin(2 * np.pi * 120 * x))
    flick = np.ones_like(x); flick[: int(SR * 0.25)] = (rng.random(int(SR * 0.25)) > 0.5)
    click = np.zeros_like(x); n = int(SR * 0.01); click[:n] = noise(0.01)
    return norm(lowpass(hum, 1500) * flick * env(len(x), 0.01, 0.3) * 0.5 + click)
def paper_rustle():
    d = 0.8; x = np.zeros(int(SR * d))
    for _ in range(9):
        k = rng.integers(0, int(SR * 0.7)); n = int(SR * rng.uniform(0.02, 0.08)); s = highpass(rng.standard_normal(n), 2500) * np.hanning(n)
        x[k:k + n] += s[: len(x[k:k + n])]
    return norm(x, 0.6)
def phone_buzz():
    out = np.zeros(int(SR * 1.0))
    for k0 in (0.0, 0.5):
        x = t(0.35); b = np.sign(np.sin(2 * np.pi * 170 * x)) * (0.6 + 0.4 * np.sin(2 * np.pi * 30 * x)); b = lowpass(b, 900) * env(len(x), 0.01, 0.05)
        k = int(SR * k0); out[k:k + len(x)] += b
    return norm(out, 0.6)
def text_ping():
    out = np.zeros(int(SR * 0.6))
    for j, f in enumerate([1318.5, 1760.0]):
        x = t(0.4); tone = np.sin(2 * np.pi * f * x) * np.exp(-x * 9); k = int(SR * 0.11 * j); out[k:k + len(x)] += tone[: len(out) - k]
    return norm(out, 0.6)

def dice_rattle():
    # 컵 속 주사위 세 개: 짧은 딱딱 소리 여러 개 + 마지막에 유리 덮개에 부딪히는 소리
    d = 0.9; x = np.zeros(int(SR * d)); pos = 0.02
    while pos < 0.62:
        k = int(pos * SR); n = int(SR * 0.008); c = bandpass(noise(0.008), 1800, 6000) * np.exp(-np.arange(n) / SR * 600) * (0.5 + rng.random())
        x[k:k + n] += c[: len(x[k:k + n])]; pos += 0.018 + 0.03 * rng.random()
    for j in range(3):
        k = int((0.68 + 0.05 * j) * SR); n = int(SR * 0.05); c = bandpass(noise(0.05), 900, 4000) * np.exp(-np.arange(n) / SR * 90)
        x[k:k + n] += 1.6 * c[: len(x[k:k + n])]
    return norm(x, 0.7)

SOUNDS = {
    'bingo_ball': (bingo_ball, '빙고 공이 튀어나오는 팝 소리'), 'slot_spin': (slot_spin, '릴이 도는 기계음과 딸깍거림'),
    'slot_win': (slot_win, '당첨 차임 4음'), 'crowd_cheer': (crowd_cheer, '여러 사람 환호를 띠 잡음으로 흉내'),
    'water': (water, '강물 찰랑임과 물방울'), 'car_pass': (car_pass, '차가 지나가는 소리(도플러)'),
    'door_open': (door_open, '문 삐걱임과 닫히는 쿵'), 'lightbulb': (lightbulb, '형광등이 깜빡이며 켜지는 웅웅거림'),
    'paper_rustle': (paper_rustle, '종이 바스락'), 'phone_buzz': (phone_buzz, '휴대폰 진동 두 번'), 'text_ping': (text_ping, '문자 알림 두 음'),
    'dice_rattle': (dice_rattle, '시크보 컵 속 주사위 셋이 구르는 소리'),
}

def main():
    rows = list(csv.reader(open(os.path.join(OUT, '_docs/SFX_SOURCES.csv'), encoding='utf-8-sig')))
    have = {r[0] for r in rows}
    only = set(sys.argv[1:])
    for name, (fn, ko) in SOUNDS.items():
        if only and name not in only: continue
        x = fn(); x = np.clip(x, -1, 1)
        with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tmp:
            w = wave.open(tmp.name, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes()); w.close()
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', tmp.name, '-c:a', 'libvorbis', '-q:a', '4', os.path.join(OUT, f'{name}.ogg')], check=True)
            os.unlink(tmp.name)
        if f'{name}.ogg' not in have:
            rows.append([f'{name}.ogg', f'synth: {name}', 'im-new-to-casino (tools/gen_sfx.py)', '-', 'CC0 1.0 (자체 합성)', ko])
    with open(os.path.join(OUT, '_docs/SFX_SOURCES.csv'), 'w', encoding='utf-8-sig', newline='') as f:
        csv.writer(f).writerows(rows)
    print(len(SOUNDS), 'sounds')

if __name__ == '__main__':
    main()
