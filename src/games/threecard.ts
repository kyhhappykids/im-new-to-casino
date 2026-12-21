import { Card, rankOf, suitOf } from '../core/cards';

/**
 * 쓰리 카드 포커. 한 덱, 플레이어와 딜러가 세 장씩.
 * 족보(세 장): 스트레이트 플러시 > 트리플 > 스트레이트 > 플러시 > 페어 > 하이카드.
 * 세 장에서는 스트레이트가 플러시보다 드물어서 순서가 다섯 장 포커와 다르다. A-2-3은 가장 낮은 스트레이트.
 * 딜러는 퀸 하이 이상이어야 자격. 자격이 없으면 앤티 1:1, 플레이는 푸시.
 * 플레이어 전략(최적): Q-6-4 이상이면 플레이, 아니면 폴드.
 */
export type TcCat = 0 | 1 | 2 | 3 | 4 | 5; // 하이, 페어, 플러시, 스트레이트, 트리플, 스트레이트 플러시
export const TC_NAMES = ['high card', 'pair', 'flush', 'straight', 'three of a kind', 'straight flush'] as const;

/** 점수: 높을수록 강하다. category*2^12 + 랭크 3개(각 4비트) */
export function score3(cards: readonly Card[]): number {
  const r = cards.map(rankOf).sort((a, b) => b - a);
  const flush = suitOf(cards[0]) === suitOf(cards[1]) && suitOf(cards[1]) === suitOf(cards[2]);
  let straightTop = 0;
  if (r[0] - r[1] === 1 && r[1] - r[2] === 1) straightTop = r[0];
  else if (r[0] === 14 && r[1] === 3 && r[2] === 2) straightTop = 3; // A-2-3
  let cat: TcCat; let k = r;
  if (straightTop && flush) { cat = 5; k = [straightTop, 0, 0]; }
  else if (r[0] === r[2]) cat = 4;
  else if (straightTop) { cat = 3; k = [straightTop, 0, 0]; }
  else if (flush) cat = 2;
  else if (r[0] === r[1] || r[1] === r[2]) { cat = 1; const p = r[1]; const kick = r[0] === r[1] ? r[2] : r[0]; k = [p, kick, 0]; }
  else cat = 0;
  return (cat << 12) | (k[0] << 8) | (k[1] << 4) | k[2];
}
export const cat3 = (s: number) => (s >> 12) as TcCat;
/** 딜러 자격: 퀸 하이 이상 */
export const dealerQualifies = (s: number) => s >= ((0 << 12) | (12 << 8));
/** 최적 전략: Q-6-4 이상이면 플레이 */
export const shouldPlay = (s: number) => s >= ((0 << 12) | (12 << 8) | (6 << 4) | 4);

/** 앤티 보너스 (딜러 결과와 상관없이, 플레이했을 때). 흔한 표 1-4-5 */
export const ANTE_BONUS: Record<TcCat, number> = { 0: 0, 1: 0, 2: 0, 3: 1, 4: 4, 5: 5 };
/** 페어 플러스: 1-4-6-30-40이 좋은 표(엣지 약 2.3%), 1-3-6-30-40이 흔한 표(약 7.3%) */
export type PairPlusTable = Record<TcCat, number>;
export const PP_GOOD: PairPlusTable = { 0: -1, 1: 1, 2: 4, 3: 6, 4: 30, 5: 40 };
export const PP_COMMON: PairPlusTable = { 0: -1, 1: 1, 2: 3, 3: 6, 4: 30, 5: 40 };

export interface TcResult { ante: number; play: number; bonus: number; pairPlus: number; folded: boolean; dealerQualified: boolean; }

/** 한 판 정산. 단위는 앤티 1. play는 앤티와 같은 금액. */
export function settle3(player: readonly Card[], dealer: readonly Card[], play: boolean, pp = 0, table: PairPlusTable = PP_COMMON): TcResult {
  const ps = score3(player), ds = score3(dealer);
  const pairPlus = pp ? pp * table[cat3(ps)] : 0;
  if (!play) return { ante: -1, play: 0, bonus: 0, pairPlus, folded: true, dealerQualified: dealerQualifies(ds) };
  const bonus = ANTE_BONUS[cat3(ps)];
  const q = dealerQualifies(ds);
  if (!q) return { ante: 1, play: 0, bonus, pairPlus, folded: false, dealerQualified: false };
  const c = Math.sign(ps - ds);
  return { ante: c, play: c, bonus, pairPlus, folded: false, dealerQualified: true };
}

/** 세 장 조합 22,100개 */
export function allHands3(): Card[][] {
  const out: Card[][] = [];
  for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) for (let c = b + 1; c < 52; c++) out.push([a, b, c]);
  return out;
}

/** 페어 플러스 엣지 (정확). 플레이어 손만 본다 */
export function pairPlusEdge(table: PairPlusTable): number {
  let sum = 0; const H = allHands3();
  for (const h of H) sum += table[cat3(score3(h))];
  return -sum / H.length;
}

/**
 * 앤티·플레이 정확 계산: 플레이어 22,100 × 겹치지 않는 딜러 18,424.
 * 돌려주는 값: 앤티 1당 기대 손실(하우스 엣지)과 평균 총 베팅 대비 손실(element of risk).
 */
export function anteEdgeExact(strategy: (s: number) => boolean = shouldPlay): { edge: number; risk: number } {
  const H = allHands3(); const n = H.length;
  const sc = new Int32Array(n); const lo = new Int32Array(n); const hi = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    sc[i] = score3(H[i]);
    for (const c of H[i]) { if (c < 32) lo[i] |= 1 << c; else hi[i] |= 1 << (c - 32); }
  }
  const qual = new Uint8Array(n); for (let i = 0; i < n; i++) qual[i] = dealerQualifies(sc[i]) ? 1 : 0;
  let total = 0; let wagered = 0; let pairs = 0;
  for (let i = 0; i < n; i++) {
    const s = sc[i]; const L = lo[i], Hh = hi[i];
    const bonus = ANTE_BONUS[cat3(s)];
    let sum = 0, cnt = 0;
    if (!strategy(s)) { total += -1 * 18424; wagered += 18424; pairs += 18424; continue; }
    for (let j = 0; j < n; j++) {
      if ((lo[j] & L) | (hi[j] & Hh)) continue;
      cnt++;
      if (!qual[j]) { sum += 1; continue; }
      const d = sc[j];
      sum += s > d ? 2 : s < d ? -2 : 0;
    }
    total += sum + bonus * cnt; wagered += 2 * cnt; pairs += cnt;
  }
  return { edge: -total / pairs, risk: -total / wagered };
}
