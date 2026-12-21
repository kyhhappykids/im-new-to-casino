/**
 * Cards are integers 0..51.
 *   rank = card >> 2   (0 = deuce ... 12 = ace)
 *   suit = card & 3    (0 = spades, 1 = hearts, 2 = diamonds, 3 = clubs)
 */
export type Card = number;

export const RANK_CHARS = '23456789TJQKA';
export const SUIT_CHARS = 'shdc';
export const RANK_COUNT = 13;
export const DECK_SIZE = 52;

export const ACE = 12;
export const KING = 11;
export const QUEEN = 10;
export const JACK = 9;
export const TEN = 8;

export function makeCard(rank: number, suit: number): Card {
  if (!Number.isInteger(rank) || rank < 0 || rank > 12) throw new RangeError(`bad rank ${rank}`);
  if (!Number.isInteger(suit) || suit < 0 || suit > 3) throw new RangeError(`bad suit ${suit}`);
  return (rank << 2) | suit;
}

export function rankOf(card: Card): number {
  return card >> 2;
}

export function suitOf(card: Card): number {
  return card & 3;
}

/** Parses "As", "Td", "10h" (case-insensitive rank, lowercase or uppercase suit). */
export function parseCard(text: string): Card {
  const t = text.trim();
  const m = /^(10|[2-9TJQKA])([shdc])$/i.exec(t);
  if (!m) throw new SyntaxError(`bad card "${text}"`);
  const r = m[1]!.toUpperCase() === '10' ? 'T' : m[1]!.toUpperCase();
  return makeCard(RANK_CHARS.indexOf(r), SUIT_CHARS.indexOf(m[2]!.toLowerCase()));
}

/** Parses a space- or comma-separated list such as "As Kd 7c". */
export function parseCards(text: string): Card[] {
  const parts = text.split(/[\s,]+/).filter(Boolean);
  const cards = parts.map(parseCard);
  if (new Set(cards).size !== cards.length) throw new Error(`duplicate card in "${text}"`);
  return cards;
}

export function cardToString(card: Card): string {
  return RANK_CHARS[rankOf(card)]! + SUIT_CHARS[suitOf(card)]!;
}

export function cardsToString(cards: readonly Card[]): string {
  return cards.map(cardToString).join(' ');
}

/** A fresh, ordered 52-card deck. */
export function newDeck(): Card[] {
  return Array.from({ length: DECK_SIZE }, (_, i) => i);
}
