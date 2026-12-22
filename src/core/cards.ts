import { Rng, shuffle } from './rng';

/** 카드 = 0..51. rank 2..14(14=A), suit 0..3 (♠♥♦♣) */
export type Card = number;
export const rankOf = (c: Card) => (c % 13) + 2;
export const suitOf = (c: Card) => Math.floor(c / 13);
export const makeCard = (rank: number, suit: number): Card => suit * 13 + (rank - 2);
const RANKS = '23456789TJQKA';
const SUITS = 'shdc';
export const cardStr = (c: Card) => RANKS[c % 13] + SUITS[suitOf(c)];
export function parseCard(s: string): Card {
  const r = RANKS.indexOf(s[0].toUpperCase());
  const su = SUITS.indexOf(s[1].toLowerCase());
  if (r < 0 || su < 0) throw new Error('bad card ' + s);
  return su * 13 + r;
}
/** 블랙잭·바카라용 점수 */
export const bjValue = (c: Card) => { const r = rankOf(c); return r === 14 ? 11 : Math.min(r, 10); };
export const baccaratValue = (c: Card) => { const r = rankOf(c); return r === 14 ? 1 : r >= 10 ? 0 : r; };

/** 여러 덱 슈. 컷 카드 위치(침투율)에 닿으면 다음 판 전에 섞는다. */
export class Shoe {
  private cards: Card[] = [];
  private pos = 0;
  private cutAt = 0;
  /** spanish: 스패니시 21 덱(10을 뺀 48장) */
  constructor(public readonly decks: number, public readonly penetration: number, private rng: Rng, public readonly spanish = false) {
    this.reshuffle();
  }
  get size() { return this.decks * (this.spanish ? 48 : 52); }
  reshuffle() {
    this.cards = [];
    for (let d = 0; d < this.decks; d++) for (let c = 0; c < 52; c++) if (!this.spanish || rankOf(c) !== 10) this.cards.push(c);
    shuffle(this.cards, this.rng);
    this.pos = 0;
    this.cutAt = Math.floor(this.cards.length * this.penetration);
  }
  get needsShuffle() { return this.pos >= this.cutAt; }
  get remaining() { return this.cards.length - this.pos; }
  /** 다음에 나올 카드를 정해 둔다 (연습용 훈련 슈). 기존 순서는 그 뒤로 밀린다 */
  preset(cards: Card[]) { this.cards.splice(this.pos, 0, ...cards); }
  draw(): Card {
    if (this.pos >= this.cards.length) this.reshuffle(); // 비상: 슈를 다 쓴 경우
    return this.cards[this.pos++];
  }
}
