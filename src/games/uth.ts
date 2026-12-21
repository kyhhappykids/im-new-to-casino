import { Card, rankOf, suitOf } from '../core/cards';
import { evaluate, categoryOf, scoreRanks, Category } from '../poker/evaluator';

/**
 * 얼티밋 텍사스 홀덤. 한 덱, 플레이어와 딜러가 두 장씩, 공용 카드 다섯 장.
 * 앤티 = 블라인드. 플레이(레이즈)는 한 번: 플랍 전 3~4배, 플랍 후 2배, 리버 후 1배, 아니면 폴드.
 * 딜러는 페어 이상이어야 자격. 자격이 없으면 앤티는 푸시, 나머지는 그대로.
 * 블라인드는 이기고 스트레이트 이상일 때만 표대로 받고, 그 밖의 승리는 푸시, 지면 잃는다.
 * 최적 전략 하우스 엣지: 앤티의 약 2.19% (Crown Sydney 게임 안내).
 */
export const toPoker = (c: Card) => ((rankOf(c) - 2) << 2) | suitOf(c);
export const score7 = (cards: readonly Card[]) => evaluate(cards.map(toPoker));

export type UthHand = 'royal' | 'straightFlush' | 'quads' | 'fullHouse' | 'flush' | 'straight' | 'trips' | 'twoPair' | 'pair' | 'high';
export function handName(score: number): UthHand {
  const c = categoryOf(score);
  if (c === Category.StraightFlush) return scoreRanks(score)[0] === 12 ? 'royal' : 'straightFlush';
  return (['high', 'pair', 'twoPair', 'trips', 'straight', 'flush', 'fullHouse', 'quads'] as const)[c];
}
/** 블라인드 표 (1단위당) */
export const BLIND_PAYS: Partial<Record<UthHand, number>> = { royal: 500, straightFlush: 50, quads: 10, fullHouse: 3, flush: 1.5, straight: 1 };
/** 트립스 사이드 베팅 (흔한 표 50-40-30-8-6-5-3) */
export const TRIPS_PAYS: Partial<Record<UthHand, number>> = { royal: 50, straightFlush: 40, quads: 30, fullHouse: 8, flush: 6, straight: 5, trips: 3 };

export interface UthResult { ante: number; blind: number; play: number; trips: number; net: number; dealerQualified: boolean; cmp: number; player: UthHand; dealer: UthHand; }

/** 정산. ante는 1단위 금액, play는 레이즈 금액(폴드면 0) */
export function settleUth(hole: Card[], dealerHole: Card[], board: Card[], ante: number, play: number, folded: boolean, trips = 0): UthResult {
  const ps = score7([...hole, ...board]), ds = score7([...dealerHole, ...board]);
  const ph = handName(ps), dh = handName(ds);
  const tr = trips ? (TRIPS_PAYS[ph] ? trips * TRIPS_PAYS[ph]! : -trips) : 0;
  const q = categoryOf(ds) >= Category.OnePair;
  if (folded) return { ante: -ante, blind: -ante, play: 0, trips: tr, net: -2 * ante + tr, dealerQualified: q, cmp: -1, player: ph, dealer: dh };
  const cmp = Math.sign(ps - ds);
  let a = 0, b = 0, p = 0;
  if (cmp > 0) { a = q ? ante : 0; p = play; b = ante * (BLIND_PAYS[ph] ?? 0); }
  else if (cmp < 0) { a = q ? -ante : 0; p = -play; b = -ante; }
  return { ante: a, blind: b, play: p, trips: tr, net: a + b + p + tr, dealerQualified: q, cmp, player: ph, dealer: dh };
}

// ------------------------------------------------------------ 전략
/** 플랍 전 4배 (위저드 오브 오즈의 간단 전략): 3 페어 이상, 에이스 전부, 킹 수티드 전부, K5 오프 이상, Q6 수티드·Q8 오프 이상, J8 수티드·JT 오프 이상 */
export function preflopRaise(hole: Card[]): boolean {
  const [a, b] = hole.map(rankOf).sort((x, y) => y - x);
  const suited = suitOf(hole[0]) === suitOf(hole[1]);
  if (a === b) return a >= 3;
  if (a === 14) return true;
  if (a === 13) return suited || b >= 5;
  if (a === 12) return suited ? b >= 6 : b >= 8;
  if (a === 11) return suited ? b >= 8 : b >= 10;
  return false;
}
/** 플랍 후 2배: 투 페어 이상, 손에 든 카드가 들어간 페어(포켓 2는 제외), 손의 10 이상이 들어간 플러시 드로(네 장) */
export function flopRaise(hole: Card[], flop: Card[]): boolean {
  const all = [...hole, ...flop];
  const cat = categoryOf(evaluate(all.map(toPoker)));
  const hr = hole.map(rankOf), fr = flop.map(rankOf);
  // 투 페어 이상 (플랍이 트리플이고 손 카드가 아무것도 보태지 않는 경우는 제외: 딜러도 같은 트리플을 쓴다)
  const flopTrips = fr[0] === fr[1] && fr[1] === fr[2];
  if (cat >= Category.TwoPair && !(flopTrips && cat === Category.ThreeOfAKind)) return true;
  const pocket = hr[0] === hr[1];
  if (pocket && hr[0] > 2) return true;
  if (hr.some(r => fr.includes(r))) return true;
  for (let s = 0; s < 4; s++) {
    const n = all.filter(c => suitOf(c) === s).length;
    if (n >= 4 && hole.some(c => suitOf(c) === s && rankOf(c) >= 10)) return true;
  }
  return false;
}
/** 리버 후: 딜러가 가질 수 있는 모든 두 장(990가지)을 따져 1배 콜과 폴드 중 기대값이 큰 쪽. 돌려주는 값은 콜할 때의 기대값(앤티 1당) */
export function riverEv(hole: Card[], board: Card[]): number {
  const used = new Set([...hole, ...board]);
  const rest: Card[] = []; for (let c = 0; c < 52; c++) if (!used.has(c)) rest.push(c);
  let sum = 0, n = 0;
  for (let i = 0; i < rest.length; i++) for (let j = i + 1; j < rest.length; j++) { sum += settleUth(hole, [rest[i], rest[j]], board, 1, 1, false).net; n++; }
  return sum / n;
}
export const riverCall = (hole: Card[], board: Card[]) => riverEv(hole, board) > -2;

/** 한 판을 처음부터 끝까지 (시뮬레이션·코치용): 전략대로 레이즈 시점과 크기를 정한다 */
export function playUth(deck: Card[], ante = 1): { r: UthResult; when: 'preflop' | 'flop' | 'river' | 'fold' } {
  const hole = [deck[0], deck[1]], dealer = [deck[2], deck[3]], board = deck.slice(4, 9);
  if (preflopRaise(hole)) return { r: settleUth(hole, dealer, board, ante, 4 * ante, false), when: 'preflop' };
  if (flopRaise(hole, board.slice(0, 3))) return { r: settleUth(hole, dealer, board, ante, 2 * ante, false), when: 'flop' };
  if (riverCall(hole, board)) return { r: settleUth(hole, dealer, board, ante, ante, false), when: 'river' };
  return { r: settleUth(hole, dealer, board, ante, 0, true), when: 'fold' };
}
