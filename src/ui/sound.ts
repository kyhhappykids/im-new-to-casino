// 효과음. 전작의 CC0 녹음 + 직접 합성한 소리 (assets/sfx/_docs/SFX_SOURCES.csv).
// Web Audio로 재생해 같은 소리도 매번 높이와 크기가 조금씩 달라진다(손맛). Web Audio가 없으면 <audio>로 낸다.
import { AUDIO } from '../platform/target';

const VARIANTS: Record<string, number> = {
  card_deal: 5, card_flip: 4, card_shuffle: 2, chip_bet: 4, chip_pot: 3, chip_riffle: 2, ui_click: 2, bill_count: 2, cash_register: 0,
  // tools/gen_sfx.py로 합성한 것
  bingo_ball: 0, slot_spin: 0, slot_win: 0, crowd_cheer: 0, water: 0, car_pass: 0, door_open: 0, lightbulb: 0, paper_rustle: 0, phone_buzz: 0, text_ping: 0, dice_rattle: 0,
  // tools/gen_sfx_juice.py: 손맛 묶음
  ui_tick: 0, chip_stack: 3, coin_shower: 0, win_small: 0, win_big: 0, lose_soft: 0, push_soft: 0, mission_pass: 0, mission_fail: 0,
  roulette_spin: 0, dice_throw: 0, reel_stop: 3, card_snap: 0,
};
export type Sfx = keyof typeof VARIANTS;

/** 높이를 흔들지 않을 소리 (음악적인 신호) */
const STEADY = new Set(['win_small', 'win_big', 'mission_pass', 'mission_fail', 'lose_soft', 'push_soft', 'text_ping', 'roulette_spin', 'slot_win']);

let muted = false;
let master = 1;
export function setMuted(m: boolean) { muted = m; }
export function setVolume(v: number) { master = Math.max(0, Math.min(1, v)); if (gain) gain.gain.value = master; }

let ctx: AudioContext | null = null;
let gain: GainNode | null = null;
const buffers = new Map<string, Promise<AudioBuffer | null>>();
const lastAt = new Map<string, number>();

function audioCtx(): AudioContext | null {
  if (ctx) return ctx;
  const C = (globalThis as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext
    ?? (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!C) return null;
  try { ctx = new C(); gain = ctx.createGain(); gain.gain.value = master; gain.connect(ctx.destination); } catch { ctx = null; }
  return ctx;
}
// 첫 손짓에서 오디오를 깨운다 (브라우저 정책)
if (typeof window !== 'undefined') {
  const wake = () => { const c = audioCtx(); if (c && c.state === 'suspended') void c.resume(); };
  window.addEventListener('pointerdown', wake, { capture: true });
  window.addEventListener('keydown', wake, { capture: true });
}

function fileOf(name: string): string {
  const n = VARIANTS[name];
  return n ? `assets/sfx/${name}_${1 + Math.floor(Math.random() * n)}.${AUDIO}` : `assets/sfx/${name}.${AUDIO}`;
}
function load(c: AudioContext, file: string): Promise<AudioBuffer | null> {
  let p = buffers.get(file);
  if (!p) {
    p = fetch(file).then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then(b => new Promise<AudioBuffer>((res, rej) => c.decodeAudioData(b, res, rej))).catch(() => null);
    buffers.set(file, p);
  }
  return p;
}
/** 자주 쓰는 소리를 미리 받아 둔다 */
export function preloadSfx(names: Sfx[]) {
  const c = audioCtx(); if (!c) return;
  for (const name of names) { const n = VARIANTS[name]; if (n) for (let i = 1; i <= n; i++) void load(c, `assets/sfx/${name}_${i}.${AUDIO}`); else void load(c, fileOf(name)); }
}

export interface SfxOpts { delay?: number; rate?: number; pan?: number; }
const htmlCache = new Map<string, HTMLAudioElement>();

/**
 * 효과음 재생. volume 0~1. opts.delay(초)로 늦게, opts.rate로 높이를 정할 수 있다.
 * 같은 소리가 25ms 안에 겹치면 한 번만 낸다 (칩 더미가 한꺼번에 그려질 때).
 */
export function sfx(name: Sfx, volume = 0.7, opts: SfxOpts = {}) {
  if (muted || !(name in VARIANTS)) return;
  const now = performance.now() + (opts.delay ?? 0) * 1000;
  const prev = lastAt.get(name) ?? -1e9;
  if (Math.abs(now - prev) < 25) return;
  lastAt.set(name, now);
  const file = fileOf(name);
  const c = audioCtx();
  if (!c) { htmlPlay(file, volume, opts.delay); return; }
  const rate = opts.rate ?? (STEADY.has(name) ? 1 : 0.95 + Math.random() * 0.1);
  const vol = volume * (STEADY.has(name) ? 1 : 0.88 + Math.random() * 0.24);
  void load(c, file).then(buf => {
    if (!buf || !gain) return;
    const src = c.createBufferSource(); src.buffer = buf; src.playbackRate.value = rate;
    const g = c.createGain(); g.gain.value = vol;
    let node: AudioNode = g;
    if (opts.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = opts.pan; g.connect(p); node = p; }
    src.connect(g); node.connect(gain);
    src.start(c.currentTime + Math.max(0, opts.delay ?? 0));
  });
}
function htmlPlay(file: string, volume: number, delay = 0) {
  if (typeof Audio === 'undefined') return;
  let base = htmlCache.get(file);
  if (!base) { base = new Audio(file); base.preload = 'auto'; htmlCache.set(file, base); }
  const a = base.cloneNode() as HTMLAudioElement; a.volume = Math.min(1, volume * master);
  const go = () => a.play().catch(() => { /* 첫 클릭 전에는 브라우저가 막는다 */ });
  if (delay > 0) setTimeout(go, delay * 1000); else go();
}
