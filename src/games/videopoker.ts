import { Card, rankOf, suitOf } from '../core/cards';

export type VpHand = 'royal' | 'straightFlush' | 'quads' | 'fullHouse' | 'flush' | 'straight' | 'trips' | 'twoPair' | 'jacksOrBetter' | 'nothing';
/** 1코인당 배당. 로열은 5코인(최대 베팅) 기준 4000 → 코인당 800 */
export type Paytable = Record<VpHand, number>;
export const JOB_96: Paytable = { royal: 800, straightFlush: 50, quads: 25, fullHouse: 9, flush: 6, straight: 4, trips: 3, twoPair: 2, jacksOrBetter: 1, nothing: 0 };
export const JOB_85: Paytable = { ...JOB_96, fullHouse: 8, flush: 5 };

/** 잭스 오어 베터 판정 */
export function evalJob(cards: Card[]): VpHand {
  const r = cards.map(rankOf).sort((a, b) => a - b);
  const flush = cards.every(c => suitOf(c) === suitOf(cards[0]));
  const uniq = new Set(r).size;
  const wheel = r.join(',') === '2,3,4,5,14';
  const straight = uniq === 5 && (r[4] - r[0] === 4 || wheel);
  if (straight && flush) return r[0] === 10 ? 'royal' : 'straightFlush';
  const cnt = new Map<number, number>(); for (const x of r) cnt.set(x, (cnt.get(x) ?? 0) + 1);
  const groups = [...cnt.values()].sort((a, b) => b - a);
  if (groups[0] === 4) return 'quads';
  if (groups[0] === 3 && groups[1] === 2) return 'fullHouse';
  if (flush) return 'flush';
  if (straight) return 'straight';
  if (groups[0] === 3) return 'trips';
  if (groups[0] === 2 && groups[1] === 2) return 'twoPair';
  if (groups[0] === 2) { for (const [k, v] of cnt) if (v === 2 && k >= 11) return 'jacksOrBetter'; }
  return 'nothing';
}

/** 5장 중 어떤 카드를 잡을지(비트마스크 0..31)별 기대값. 남은 47장에서 모든 경우를 센다 (코치용, 정확) */
export function holdEvs(hand: Card[], pt: Paytable): number[] {
  const deck: Card[] = []; for (let c = 0; c < 52; c++) if (!hand.includes(c)) deck.push(c);
  const evs = new Array(32).fill(0);
  for (let mask = 0; mask < 32; mask++) {
    const held = hand.filter((_, i) => mask & (1 << i));
    const need = 5 - held.length;
    let sum = 0, n = 0;
    const cur = held.slice();
    const rec = (start: number, k: number) => {
      if (k === 0) { sum += pt[evalJob(cur)]; n++; return; }
      for (let i = start; i <= deck.length - k; i++) { cur.push(deck[i]); rec(i + 1, k - 1); cur.pop(); }
    };
    rec(0, need);
    evs[mask] = sum / n;
  }
  return evs;
}
export function bestHold(hand: Card[], pt: Paytable): { mask: number; ev: number } {
  const evs = holdEvs(hand, pt); let mask = 0;
  for (let m = 1; m < 32; m++) if (evs[m] > evs[mask]) mask = m;
  return { mask, ev: evs[mask] };
}

/**
 * 빠른 최적 전략: 모든 최종 패의 배당을 부분집합별로 미리 더해 두고(한 번, 약 2~3초),
 * 이후 어떤 패든 포함-배제로 32가지 잡기를 즉시 계산한다. tools/vp_exact.c와 같은 방법.
 * 게임에서는 웹 워커에서 한 번 만들어 둔다 (메모리 약 23MB).
 */
export class VpOptimizer {
  private T: Float64Array[] = [];
  private C: number[][] = [];
  constructor(private pt: Paytable) {
    for (let n = 0; n <= 52; n++) { this.C[n] = []; for (let k = 0; k <= 5; k++) this.C[n][k] = k === 0 ? 1 : n === 0 ? 0 : this.C[n - 1][k - 1] + this.C[n - 1][k]; }
    for (let k = 0; k <= 5; k++) this.T[k] = new Float64Array(this.C[52][k] + 1);
    const h = [0, 0, 0, 0, 0];
    for (h[0] = 0; h[0] < 52; h[0]++) for (h[1] = h[0] + 1; h[1] < 52; h[1]++) for (h[2] = h[1] + 1; h[2] < 52; h[2]++)
    for (h[3] = h[2] + 1; h[3] < 52; h[3]++) for (h[4] = h[3] + 1; h[4] < 52; h[4]++) {
      const p = pt[evalJob(h)]; if (!p) continue;
      for (let m = 0; m < 32; m++) { let idx = 0, k = 0; for (let i = 0; i < 5; i++) if (m >> i & 1) { k++; idx += this.C[h[i]][k]; } this.T[k][idx] += p; }
    }
  }
  holdEvs(hand: Card[]): number[] {
    const order = hand.map((c, i) => [c, i] as const).sort((a, b) => a[0] - b[0]);
    const val = new Array(32).fill(0), pc = new Array(32).fill(0);
    for (let m = 0; m < 32; m++) { let idx = 0, k = 0; for (let i = 0; i < 5; i++) if (m >> i & 1) { k++; idx += this.C[order[i][0]][k]; } val[m] = this.T[k][idx]; pc[m] = k; }
    const evSorted = new Array(32).fill(0);
    for (let m = 0; m < 32; m++) {
      const D = 31 & ~m; let s = 0;
      for (let e = D; ; e = (e - 1) & D) { s += (pc[e] & 1 ? -1 : 1) * val[m | e]; if (e === 0) break; }
      evSorted[m] = s / this.C[47][5 - pc[m]];
    }
    // 정렬 순서 마스크 → 원래 손 순서 마스크
    const out = new Array(32).fill(0);
    for (let m = 0; m < 32; m++) { let orig = 0; for (let i = 0; i < 5; i++) if (m >> i & 1) orig |= 1 << order[i][1]; out[orig] = evSorted[m]; }
    return out;
  }
  best(hand: Card[]) { const e = this.holdEvs(hand); let mask = 0; for (let m = 1; m < 32; m++) if (e[m] > e[mask]) mask = m; return { mask, ev: e[mask] }; }
}
