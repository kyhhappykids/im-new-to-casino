import type { Score } from './evaluator.ts';

/** What one seat put into the pot during the whole hand. */
export interface Contribution {
  seat: number;
  amount: number;
  folded: boolean;
}

/** A main pot or side pot, and the live seats that can win it. */
export interface Pot {
  amount: number;
  eligible: number[];
}

/**
 * The part of the largest contribution that nobody matched. It goes straight
 * back to that seat and never enters a pot.
 */
export function uncalledBet(contribs: readonly Contribution[]): { seat: number; amount: number } | null {
  if (contribs.length < 2) return null;
  const sorted = [...contribs].sort((a, b) => b.amount - a.amount);
  const top = sorted[0]!;
  const second = sorted[1]!;
  const excess = top.amount - second.amount;
  return excess > 0 ? { seat: top.seat, amount: excess } : null;
}

/**
 * Splits contributions into a main pot and side pots.
 * Each level is set by what a live (not folded) seat put in, so an all-in
 * player can win only up to what they risked. Folded chips stay in the pots
 * they reached. Pots with the same eligible seats are merged.
 * Call after taking out the uncalled bet.
 */
export function buildPots(contribs: readonly Contribution[]): Pot[] {
  const live = contribs.filter((c) => !c.folded && c.amount > 0);
  const levels = [...new Set(live.map((c) => c.amount))].sort((a, b) => a - b);
  const pots: Pot[] = [];
  let prev = 0;
  for (const level of levels) {
    let amount = 0;
    for (const c of contribs) amount += Math.min(c.amount, level) - Math.min(c.amount, prev);
    const eligible = live.filter((c) => c.amount >= level).map((c) => c.seat).sort((a, b) => a - b);
    const last = pots[pots.length - 1];
    if (last && sameSeats(last.eligible, eligible)) last.amount += amount;
    else if (amount > 0) pots.push({ amount, eligible });
    prev = level;
  }
  return pots;
}

/**
 * Chips that no live seat can win: what folded seats put in above the largest
 * live contribution. This happens when everyone still in is all-in for less,
 * for example two players all-in on a short ante while the rest fold.
 * Like an uncalled bet, these chips go back to whoever put them in.
 * Call after taking out the uncalled bet; buildPots ignores these chips.
 */
export function uncontestedExcess(contribs: readonly Contribution[]): { seat: number; amount: number }[] {
  const liveMax = Math.max(0, ...contribs.filter((c) => !c.folded).map((c) => c.amount));
  return contribs
    .filter((c) => c.amount > liveMax)
    .map((c) => ({ seat: c.seat, amount: c.amount - liveMax }));
}

function sameSeats(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((s, i) => s === b[i]);
}

/**
 * Pays each pot to its best eligible hand. Ties split evenly; odd chips go one
 * at a time to the tied winners in `oddChipOrder` (seats clockwise starting
 * left of the button).
 * Returns chips won per seat.
 */
export function awardPots(
  pots: readonly Pot[],
  scores: ReadonlyMap<number, Score>,
  oddChipOrder: readonly number[],
): Map<number, number> {
  const won = new Map<number, number>();
  for (const pot of pots) {
    let best = -1;
    let winners: number[] = [];
    for (const seat of pot.eligible) {
      const s = scores.get(seat);
      if (s === undefined) continue;
      if (s > best) { best = s; winners = [seat]; }
      else if (s === best) winners.push(seat);
    }
    if (winners.length === 0) throw new Error('pot has no scored eligible seat');
    const share = Math.floor(pot.amount / winners.length);
    let odd = pot.amount - share * winners.length;
    for (const w of winners) won.set(w, (won.get(w) ?? 0) + share);
    for (const seat of oddChipOrder) {
      if (odd === 0) break;
      if (winners.includes(seat)) { won.set(seat, won.get(seat)! + 1); odd--; }
    }
    if (odd > 0) throw new Error('odd chip order does not cover the winners');
  }
  return won;
}
