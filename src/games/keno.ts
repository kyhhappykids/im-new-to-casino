import { Rng } from '../core/rng';

/**
 * 키노: 1~80 중 20개를 뽑는다. 손님은 1~10개(“스팟”)를 고른다.
 * 배당은 “for 1”: 베팅을 포함한 총 지급액(키노 배당표의 관례).
 * 라이브 키노 하우스 엣지는 대체로 25~30%, 비디오 키노는 대체로 6~15% (Las Vegas Advisor, Wizard of Odds).
 * 아래 두 배당표는 가상의 카지노 것이며, 엣지는 kenoEdge()로 정확히 계산한다 (test/keno.test.ts).
 */
export type KenoTable = Record<number, Record<number, number>>;

/** 러키 버로 라이브 키노 $1 티켓. 1스팟 25%, 나머지 약 28~29% */
export const LIVE_KENO: KenoTable = {
  1: { 1: 3 }, 2: { 2: 12 }, 3: { 2: 1, 3: 41 }, 4: { 2: 1, 3: 4, 4: 110 },
  5: { 3: 1, 4: 14, 5: 710 }, 6: { 3: 1, 4: 4, 5: 88, 6: 1500 },
  7: { 4: 1, 5: 20, 6: 410, 7: 7600 }, 8: { 5: 9, 6: 83, 7: 1500, 8: 25000 },
  9: { 5: 4, 6: 44, 7: 300, 8: 4100, 9: 25000 }, 10: { 5: 2, 6: 20, 7: 130, 8: 980, 9: 4900, 10: 25000 },
};
/** 데저트 스타 비디오 키노 (25센트 기계, 1코인 기준). 약 7~12% */
export const VIDEO_KENO: KenoTable = {
  1: { 1: 3.5 }, 2: { 2: 15 }, 3: { 2: 1, 3: 56 }, 4: { 2: 1, 3: 4, 4: 170 },
  5: { 3: 1, 4: 19, 5: 940 }, 6: { 3: 1, 4: 4, 5: 130, 6: 2200 },
  7: { 4: 1, 5: 26, 6: 550, 7: 10000 }, 8: { 5: 13, 6: 120, 7: 2200, 8: 10000 },
  9: { 5: 4, 6: 61, 7: 420, 8: 5700, 9: 10000 }, 10: { 5: 2, 6: 27, 7: 180, 8: 1300, 9: 6500, 10: 10000 },
};
/** 라이브 키노 한 게임에 걸리는 시간(분). 한 시간에 약 10게임. 비디오 키노는 한 시간에 수백 게임 */
export const LIVE_GAMES_PER_HOUR = 10;
export const VIDEO_GAMES_PER_HOUR = 400;

function comb(n: number, k: number): number { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; }
/** spots개를 골랐을 때 정확히 c개 맞을 확률 (초기하 분포) */
export function catchProb(spots: number, c: number): number { return comb(20, c) * comb(60, spots - c) / comb(80, spots); }
export function kenoReturn(t: KenoTable, spots: number): number {
  let r = 0; for (const [c, pay] of Object.entries(t[spots] ?? {})) r += catchProb(spots, Number(c)) * pay; return r;
}
export function kenoEdge(t: KenoTable, spots: number): number { return 1 - kenoReturn(t, spots); }

/** 20개 추첨 (1~80) */
export function kenoDraw(rng: Rng): number[] {
  const pool = Array.from({ length: 80 }, (_, i) => i + 1);
  for (let i = 0; i < 20; i++) { const j = i + rng.int(80 - i); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, 20).sort((a, b) => a - b);
}
export function kenoPay(t: KenoTable, picks: number[], drawn: number[]): { caught: number; pay: number } {
  const set = new Set(drawn); const caught = picks.filter(p => set.has(p)).length;
  return { caught, pay: t[picks.length]?.[caught] ?? 0 };
}
