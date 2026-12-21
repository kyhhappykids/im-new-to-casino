import type { Card } from './cards.ts';
import { categoryOf, Category, evaluate } from './evaluator.ts';

const rank = (c: Card) => c >> 2;

/** Hand category from rank counts alone (pairs, trips, quads): for 3 or 4 board cards, where evaluate() needs five. */
function pairCategory(cards: readonly Card[]): number {
  const n = new Map<number, number>();
  for (const c of cards) n.set(rank(c), (n.get(rank(c)) ?? 0) + 1);
  const counts = [...n.values()].sort((a, b) => b - a);
  if (counts[0]! >= 4) return Category.FourOfAKind;
  if (counts[0] === 3 && (counts[1] ?? 0) >= 2) return Category.FullHouse;
  if (counts[0] === 3) return Category.ThreeOfAKind;
  if (counts[0] === 2 && counts[1] === 2) return Category.TwoPair;
  if (counts[0] === 2) return Category.OnePair;
  return Category.HighCard;
}

/** What the board alone makes (with the extra card), so a card that only pairs the board is never counted. */
function boardCategory(cards: readonly Card[]): number {
  return cards.length >= 5 ? categoryOf(evaluate(cards)) : pairCategory(cards);
}

/**
 * Outs the way the lessons teach them (L07): cards that complete a flush or straight with a hole card, make a set or
 * trips with a hole card, give two pair with both hole cards, or fill up a set. Never a card that only pairs the board.
 * Cards that pair an overcard in your hand (a hole card above the whole board) are counted apart.
 */
export function classicOuts(hole: readonly Card[], board: readonly Card[]): { outs: number; overcards: number } {
  if (board.length < 3 || board.length > 4) return { outs: 0, overcards: 0 };
  const seen = new Set([...hole, ...board]);
  const cur = categoryOf(evaluate([...hole, ...board]));
  const topBoard = Math.max(...board.map(rank));
  let outs = 0, overcards = 0;
  for (let c = 0; c < 52; c++) {
    if (seen.has(c)) continue;
    const all = [...hole, ...board, c];
    const next = categoryOf(evaluate(all));
    if (next <= cur) continue;
    if (boardCategory([...board, c]) >= next) continue;
    if (next === Category.OnePair) {
      // From nothing to a pair: an overcard out only if it pairs a hole card above the board.
      if (hole.some((h) => rank(h) === rank(c) && rank(h) > topBoard)) overcards++;
      continue;
    }
    if (next === Category.TwoPair) {
      // Two pair counts only when both pairs use a hole card.
      const both = hole.every((h) => all.filter((x) => rank(x) === rank(h)).length >= 2) && rank(hole[0]!) !== rank(hole[1]!);
      if (!both) continue;
    }
    if (next === Category.ThreeOfAKind && !hole.some((h) => rank(h) === rank(c))) continue;
    outs++;
  }
  return { outs, overcards };
}
