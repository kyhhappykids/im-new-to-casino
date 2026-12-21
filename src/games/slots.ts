import { Rng } from '../core/rng';

// ------------------------------------------------------------
// 공통: 가중치 릴 → 실제 릴 스트립(가상 스톱). 화면 각 칸의 분포 = 가중치 비율
// ------------------------------------------------------------
export function buildStrip<S extends string>(weights: Record<S, number>, spaced: S[] = []): S[] {
  const strip: S[] = [];
  const entries = Object.entries(weights) as [S, number][];
  const normal = entries.filter(([s]) => !spaced.includes(s));
  const pool: S[] = []; for (const [s, w] of normal) for (let i = 0; i < w; i++) pool.push(s);
  // 결정적 섞기 (릴 그림이 매번 같도록)
  let x = 12345; for (let i = pool.length - 1; i > 0; i--) { x = (Math.imul(x, 1103515245) + 12345) >>> 0; const j = x % (i + 1); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const sp: S[] = []; for (const s of spaced) for (let i = 0; i < weights[s]; i++) sp.push(s);
  // 간격을 둬서 끼워 넣는다 (같은 화면에 두 개가 보이지 않게)
  const gap = Math.floor((pool.length + sp.length) / Math.max(1, sp.length));
  let k = 0; for (let i = 0; i < pool.length + sp.length; i++) strip.push(sp.length > 0 && i % gap === Math.floor(gap / 2) && k < sp.length ? sp[k++] : pool.shift()!);
  while (k < sp.length) strip.push(sp[k++]);
  return strip;
}

// ------------------------------------------------------------
// 클래식 3릴 $1 (1라인)
// ------------------------------------------------------------
export type ClassicSym = 'R7' | 'B7' | 'BAR3' | 'BAR2' | 'BAR1' | 'CHERRY' | 'BLANK';
export interface ClassicMachine { reels: Record<ClassicSym, number>[]; denom: number; }
export function classicPay(s: ClassicSym[]): number {
  const all = (x: ClassicSym) => s.every(v => v === x);
  if (all('R7')) return 200;
  if (all('B7')) return 100;
  if (s.every(v => v === 'R7' || v === 'B7')) return 25;
  if (all('BAR3')) return 40;
  if (all('BAR2')) return 20;
  if (all('BAR1')) return 10;
  if (s.every(v => v.startsWith('BAR'))) return 5;
  const ch = s.filter(v => v === 'CHERRY').length;
  return ch === 3 ? 20 : ch === 2 ? 5 : ch === 1 ? 2 : 0;
}
export function classicRtp(m: ClassicMachine): number {
  const syms = Object.keys(m.reels[0]) as ClassicSym[];
  const tot = m.reels.map(r => syms.reduce((a, s) => a + r[s], 0));
  let ev = 0;
  for (const a of syms) for (const b of syms) for (const c of syms) {
    const p = (m.reels[0][a] / tot[0]) * (m.reels[1][b] / tot[1]) * (m.reels[2][c] / tot[2]);
    if (p > 0) ev += p * classicPay([a, b, c]);
  }
  return ev;
}
export const CLASSIC_BARS: ClassicMachine = {
  denom: 1,
  reels: [
    // 목표 환수율 92.5% (2025년 스트립 $1 슬롯 승률 7.48%에서 역산). tools/verify로 확인
    { R7: 1, B7: 2, BAR3: 3, BAR2: 5, BAR1: 7, CHERRY: 8, BLANK: 36 },
    { R7: 1, B7: 2, BAR3: 3, BAR2: 5, BAR1: 7, CHERRY: 8, BLANK: 37 },
    { R7: 1, B7: 2, BAR3: 3, BAR2: 5, BAR1: 7, CHERRY: 8, BLANK: 38 },
  ],
};

// ------------------------------------------------------------
// 럭키 랜턴: 페니 비디오 5릴 3행 20라인
// ------------------------------------------------------------
export type LanternSym = 'LANTERN' | 'WILD' | 'CAT' | 'COIN' | 'CLOVER' | 'HORSESHOE' | 'BELL' | 'DICE' | 'RUBY' | 'EMERALD' | 'SAPPHIRE' | 'SCATTER';
export const LANTERN_PAYS: Partial<Record<LanternSym, [number, number, number]>> = {
  WILD: [100, 500, 2000], LANTERN: [50, 250, 1000], CAT: [30, 150, 500], COIN: [25, 100, 400], CLOVER: [20, 80, 300],
  HORSESHOE: [15, 60, 200], BELL: [10, 40, 150], DICE: [10, 30, 120], RUBY: [5, 20, 100], EMERALD: [5, 15, 80], SAPPHIRE: [5, 15, 80],
};
export const SCATTER_PAYS: Record<number, number> = { 3: 2, 4: 10, 5: 50 }; // 총 베팅의 배수
/** 20개 라인: 각 릴에서 몇 번째 행(0~2)인지 */
export const LINES: number[][] = [
  [1,1,1,1,1],[0,0,0,0,0],[2,2,2,2,2],[0,1,2,1,0],[2,1,0,1,2],[0,0,1,2,2],[2,2,1,0,0],[1,0,0,0,1],[1,2,2,2,1],[0,1,1,1,0],
  [2,1,1,1,2],[1,0,1,2,1],[1,2,1,0,1],[0,1,0,1,0],[2,1,2,1,2],[1,1,0,1,1],[1,1,2,1,1],[0,2,0,2,0],[2,0,2,0,2],[0,2,2,2,0],
];
export interface VideoMachine { reels: Record<LanternSym, number>[]; linesCount: number; }

/** 한 라인 판정 (왼쪽부터, 와일드 대체, 스캐터는 제외) */
export function linePay(s: LanternSym[]): number {
  // 와일드만으로 된 줄
  let w = 0; while (w < 5 && s[w] === 'WILD') w++;
  const wildPay = w >= 3 ? LANTERN_PAYS.WILD![w - 3] : 0;
  const base = s.find(x => x !== 'WILD');
  if (!base || base === 'SCATTER') return wildPay;
  let n = 0; while (n < 5 && (s[n] === base || s[n] === 'WILD')) n++;
  const p = n >= 3 ? LANTERN_PAYS[base]![n - 3] : 0;
  return Math.max(p, wildPay);
}
export function videoRtp(m: VideoMachine): { rtp: number; lineHit: number } {
  const syms = Object.keys(m.reels[0]) as LanternSym[];
  const tot = m.reels.map(r => syms.reduce((a, s) => a + r[s], 0));
  const prob = m.reels.map((r, i) => syms.map(s => r[s] / tot[i]));
  let lineEv = 0, hit = 0;
  const cur: LanternSym[] = [];
  const rec = (i: number, p: number) => {
    if (p === 0) return;
    if (i === 5) { const v = linePay(cur); lineEv += p * v; if (v > 0) hit += p; return; }
    for (let k = 0; k < syms.length; k++) { cur.push(syms[k]); rec(i + 1, p * prob[i][k]); cur.pop(); }
  };
  rec(0, 1);
  // 스캐터: 릴마다 화면에 보일 확률 = 3 × 비율 (스트립에서 간격을 둠)
  let dist = [1];
  for (let i = 0; i < 5; i++) {
    const q = Math.min(1, 3 * m.reels[i].SCATTER / tot[i]);
    const nd = new Array(dist.length + 1).fill(0);
    dist.forEach((v, k) => { nd[k] += v * (1 - q); nd[k + 1] += v * q; }); dist = nd;
  }
  const scatterEv = [3, 4, 5].reduce((a, k) => a + (dist[k] ?? 0) * SCATTER_PAYS[k], 0);
  return { rtp: lineEv + scatterEv, lineHit: hit };
}
const R = (filler: number, wild: number): Record<LanternSym, number> => ({
  LANTERN: 2, WILD: wild, CAT: 3, COIN: 4, CLOVER: 5, HORSESHOE: 6, BELL: 6, DICE: 6, RUBY: filler, EMERALD: filler, SAPPHIRE: filler, SCATTER: 2,
});
/** 목표 환수율 89.2% (2025년 스트립 페니 슬롯 승률 10.79%에서 역산). 첫 릴에는 와일드 없음 */
export const LUCKY_LANTERN: VideoMachine = { linesCount: 20, reels: [R(6, 0), R(6, 6), R(6, 6), R(6, 6), R(7, 5)] };

// ------------------------------------------------------------
// 실제 돌리기
// ------------------------------------------------------------
export function spinVideo(m: VideoMachine, rng: Rng, betPerLine: number) {
  const strips = m.reels.map(r => buildStrip(r, ['SCATTER']));
  const window = strips.map(st => { const i = rng.int(st.length); return [0, 1, 2].map(k => st[(i + k) % st.length]); });
  let win = 0; const lineWins: { line: number; pay: number }[] = [];
  LINES.slice(0, m.linesCount).forEach((ln, li) => { const p = linePay(ln.map((row, reel) => window[reel][row])); if (p > 0) { win += p * betPerLine; lineWins.push({ line: li, pay: p * betPerLine }); } });
  const sc = window.flat().filter(s => s === 'SCATTER').length;
  if (sc >= 3) win += SCATTER_PAYS[Math.min(5, sc)] * betPerLine * m.linesCount;
  return { window, win, lineWins, scatters: sc };
}
export function spinClassic(m: ClassicMachine, rng: Rng) {
  const strips = m.reels.map(r => buildStrip(r));
  const syms = strips.map(st => st[rng.int(st.length)]);
  return { symbols: syms, win: classicPay(syms) * m.denom };
}
