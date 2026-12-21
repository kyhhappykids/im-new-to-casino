import { type Card, RANK_CHARS, rankOf, suitOf } from '../cards.ts';
import { evaluate } from '../evaluator.ts';
import { Rng } from '../rng.ts';

/**
 * "Card counting" for Hold'em: the AI counts the cards it can see (its own two
 * and the board) and estimates how often it wins against the hands opponents
 * could hold. The deck is reshuffled every hand, so nothing carries over
 * between hands except what showdowns revealed about how a player plays.
 */

/** The 169 starting-hand classes: pairs, suited and offsuit combinations. */
export function startingClass(hole: readonly Card[]): string {
  const [a, b] = hole as [Card, Card];
  const ra = rankOf(a), rb = rankOf(b);
  const hi = Math.max(ra, rb), lo = Math.min(ra, rb);
  if (hi === lo) return RANK_CHARS[hi]! + RANK_CHARS[lo]!;
  return RANK_CHARS[hi]! + RANK_CHARS[lo]! + (suitOf(a) === suitOf(b) ? 's' : 'o');
}

let preflopTable: Map<string, number> | null = null;
let preflopPercentile: Map<string, number> | null = null;

/** Equity of each starting class against one random hand, computed once (deterministic). */
export function preflopEquity(cls: string): number {
  if (!preflopTable) buildPreflopTable();
  return preflopTable!.get(cls)!;
}

/**
 * Where a starting class ranks among all 1,326 starting hands, as the share of
 * hands at least as strong (0.005 = top half percent, 1 = the very worst).
 */
export function preflopTop(cls: string): number {
  if (!preflopPercentile) buildPreflopTable();
  return preflopPercentile!.get(cls)!;
}

function buildPreflopTable(): void {
  const rng = new Rng(169);
  const table = new Map<string, number>();
  const combos = new Map<string, number>();
  for (let hi = 12; hi >= 0; hi--)
    for (let lo = hi; lo >= 0; lo--) {
      const variants: [Card, Card, string, number][] = hi === lo
        ? [[hi * 4, lo * 4 + 1, '', 6]]
        : [[hi * 4, lo * 4, 's', 4], [hi * 4, lo * 4 + 1, 'o', 12]];
      for (const [a, b, suf, n] of variants) {
        const cls = RANK_CHARS[hi]! + RANK_CHARS[lo]! + suf;
        table.set(cls, equity([a, b], [], 1, 6000, rng));
        combos.set(cls, n);
      }
    }
  const sorted = [...table.entries()].sort((x, y) => y[1] - x[1]);
  const pct = new Map<string, number>();
  let acc = 0;
  for (const [cls] of sorted) {
    acc += combos.get(cls)!;
    pct.set(cls, acc / 1326);
  }
  preflopTable = table;
  preflopPercentile = pct;
}

/**
 * Monte Carlo equity: share of the pot won on average (ties split) against
 * `opponents` hands, completing the board at random.
 * `accept` filters opponent hands to model a range (return false to redraw).
 */
export function equity(
  hole: readonly Card[],
  board: readonly Card[],
  opponents: number,
  iterations: number,
  rng: Rng,
  accept?: (opp: number, a: Card, b: Card) => boolean,
): number {
  const used = new Uint8Array(52);
  for (const c of hole) used[c] = 1;
  for (const c of board) used[c] = 1;
  const free: Card[] = [];
  for (let c = 0; c < 52; c++) if (!used[c]) free.push(c);
  const need = 5 - board.length;
  const mine = new Array<Card>(7);
  const theirs = new Array<Card>(7);
  const full = new Array<Card>(5);
  for (let i = 0; i < board.length; i++) full[i] = board[i]!;
  let won = 0;
  const deck = free.slice();
  for (let it = 0; it < iterations; it++) {
    // Partial Fisher-Yates: draw what we need from the front.
    let top = 0;
    const draw = (): Card => {
      const j = top + rng.nextInt(deck.length - top);
      const t = deck[top]!; deck[top] = deck[j]!; deck[j] = t;
      return deck[top++]!;
    };
    const oppCards: Card[] = [];
    for (let o = 0; o < opponents; o++) {
      let a = draw(), b = draw();
      if (accept) {
        let tries = 0;
        while (!accept(o, a, b) && tries++ < 30) {
          // Put them back and redraw.
          top -= 2;
          a = draw(); b = draw();
        }
      }
      oppCards.push(a, b);
    }
    for (let i = board.length; i < 5; i++) full[i] = draw();
    void need;
    mine[0] = hole[0]!; mine[1] = hole[1]!;
    for (let i = 0; i < 5; i++) mine[i + 2] = full[i]!;
    const my = evaluate(mine);
    let best = my, tie = 1, beaten = false;
    for (let o = 0; o < opponents; o++) {
      theirs[0] = oppCards[2 * o]!; theirs[1] = oppCards[2 * o + 1]!;
      for (let i = 0; i < 5; i++) theirs[i + 2] = full[i]!;
      const s = evaluate(theirs);
      if (s > best) { beaten = true; break; }
      if (s === best) tie++;
    }
    if (!beaten) won += 1 / tie;
  }
  return won / iterations;
}

/**
 * Cards still in the deck that would improve the hand to a better category,
 * counted exactly (the "outs" taught in the lessons). Flop and turn only.
 */
export function countOuts(hole: readonly Card[], board: readonly Card[]): Card[] {
  if (board.length < 3 || board.length > 4) return [];
  const now = evaluate([...hole, ...board]) >>> 20;
  const seen = new Set([...hole, ...board]);
  const outs: Card[] = [];
  for (let c = 0; c < 52; c++) {
    if (seen.has(c)) continue;
    const cat = evaluate([...hole, ...board, c]) >>> 20;
    // Only count improvements that use a hole card (not ones the board makes for everyone).
    const boardOnly = board.length + 1 >= 5 ? evaluate([...board, c]) >>> 20 : -1;
    if (cat > now && cat > boardOnly) outs.push(c);
  }
  return outs;
}
