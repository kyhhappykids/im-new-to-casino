import { Card, rankOf } from '../core/cards';

/**
 * 카지노 워. 6덱. 플레이어와 딜러가 한 장씩, 높은 쪽이 이긴다(에이스가 가장 높고 무늬는 상관없다).
 * 비기면: 항복(베팅 절반을 잃는다) 또는 전쟁(같은 금액을 더 건다). 딜러가 세 장을 버리고 한 장씩 더 준다.
 *   전쟁에서 이기면 더 건 돈만 1:1, 처음 돈은 푸시 → 순이익 +1
 *   전쟁에서 지면 둘 다 잃는다 → -2
 *   전쟁에서 또 비기면: 보너스 없는 규칙이면 이긴 것과 같다(+1), 보너스 규칙이면 처음 돈만큼 더(+2)
 * 타이 베팅: 첫 두 장이 비기면 10 대 1.
 */
export interface WarRules { decks: number; tieAfterTieBonus: boolean; tiePays: number; }
export const BIG_TOP_WAR: WarRules = { decks: 6, tieAfterTieBonus: false, tiePays: 10 };

const cmp = (a: Card, b: Card) => Math.sign(rankOf(a) - rankOf(b));

/** 정확 엣지 (처음 베팅 1당). 덱 구성에서 카드 제거 효과까지 계산한다. 버리는 3장은 보이지 않으므로 확률에 영향이 없다 */
export function warEdge(R: WarRules = BIG_TOP_WAR, choice: 'war' | 'surrender' = 'war'): number {
  const N = 52 * R.decks, per = 4 * R.decks;
  const pTie = (per - 1) / (N - 1);
  if (choice === 'surrender') return pTie * 0.5;
  // 전쟁 카드 두 장: 그 랭크는 2장 빠진 상태. 같은 랭크가 다시 나올 확률
  const M = N - 2;
  const pSameRank = (per - 2) / M; // 플레이어 전쟁 카드가 그 랭크일 확률
  const pTie2 = pSameRank * ((per - 3) / (M - 1)) + (1 - pSameRank) * ((per - 1) / (M - 1));
  const x = R.tieAfterTieBonus ? 2 : 1;
  const evWar = (1 - pTie2) / 2 * 1 + (1 - pTie2) / 2 * -2 + pTie2 * x;
  return -pTie * evWar;
}
export function tieBetEdge(R: WarRules = BIG_TOP_WAR): number {
  const N = 52 * R.decks, per = 4 * R.decks;
  const p = (per - 1) / (N - 1);
  return -(p * R.tiePays - (1 - p));
}

export interface WarRound { player: Card; dealer: Card; tie: boolean; war?: { player: Card; dealer: Card }; net: number; tieBet: number; }
/** 한 판. draw는 슈에서 한 장씩. bet 단위, tieBet은 따로 */
export function playWar(draw: () => Card, bet: number, onTie: 'war' | 'surrender', tieBet = 0, R: WarRules = BIG_TOP_WAR): WarRound {
  const player = draw(), dealer = draw();
  const c = cmp(player, dealer);
  const tb = tieBet ? (c === 0 ? tieBet * R.tiePays : -tieBet) : 0;
  if (c !== 0) return { player, dealer, tie: false, net: c * bet, tieBet: tb };
  if (onTie === 'surrender') return { player, dealer, tie: true, net: -bet / 2, tieBet: tb };
  draw(); draw(); draw(); // 세 장 버리기
  const wp = draw(), wd = draw(); const c2 = cmp(wp, wd);
  const net = c2 > 0 ? bet : c2 < 0 ? -2 * bet : (R.tieAfterTieBonus ? 2 : 1) * bet;
  return { player, dealer, tie: true, war: { player: wp, dealer: wd }, net, tieBet: tb };
}
