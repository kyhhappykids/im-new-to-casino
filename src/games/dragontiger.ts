// 드래곤 타이거: 8덱, 드래곤과 타이거에 한 장씩. K가 가장 높고 A가 가장 낮다. 무늬는 순위가 없다.
// 같은 숫자면 드래곤·타이거 베팅은 절반을 잃는다. 타이 11 대 1, 같은 무늬 타이 50 대 1 (팔라초 루멘 표지판).
import { Card, Shoe } from '../core/cards';

export type DtSide = 'dragon' | 'tiger' | 'tie';
export type DtBet = DtSide | 'suitedTie';
export interface DtRound { dragon: Card; tiger: Card; result: DtSide; suited: boolean; }
/** A=1 … K=13 */
export const dtRank = (c: Card) => { const r = (c % 13) + 2; return r === 14 ? 1 : r; };

export function dealDT(shoe: Shoe): DtRound {
  const dragon = shoe.draw(), tiger = shoe.draw();
  const a = dtRank(dragon), b = dtRank(tiger);
  return { dragon, tiger, result: a > b ? 'dragon' : b > a ? 'tiger' : 'tie', suited: a === b && dragon === tiger };
}
export interface DtPays { tie: number; suitedTie: number; }
export const LUMEN_DT: DtPays = { tie: 11, suitedTie: 50 };

/** 순손익 */
export function settleDT(r: DtRound, bet: DtBet, amount: number, P: DtPays = LUMEN_DT): number {
  if (bet === 'suitedTie') return r.suited ? amount * P.suitedTie : -amount;
  if (bet === 'tie') return r.result === 'tie' ? amount * P.tie : -amount;
  if (r.result === 'tie') return -amount / 2;
  return r.result === bet ? amount : -amount;
}

/** 첫 두 장의 정확한 확률 (decks 덱) */
export function dtExact(decks = 8, P: DtPays = LUMEN_DT) {
  const n = 52 * decks;
  // 첫 장이 무엇이든, 남은 n-1장 중 같은 숫자는 4d-1장, 같은 카드(숫자와 무늬)는 d-1장
  const pTie = (4 * decks - 1) / (n - 1);
  const pSuited = (decks - 1) / (n - 1);
  const pWin = (1 - pTie) / 2;
  return {
    pTie, pSuited, pWin,
    main: -(pWin - pWin - pTie / 2),
    tie: -(pTie * P.tie - (1 - pTie)),
    suitedTie: -(pSuited * P.suitedTie - (1 - pSuited)),
  };
}
