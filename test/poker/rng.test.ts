import { describe, expect, it } from 'vitest';
import { newDeck } from '../../src/poker/cards.ts';
import { Rng } from '../../src/poker/rng.ts';

describe('Rng', () => {
  it('the same seed gives the same shuffle', () => {
    expect(new Rng(42).shuffle(newDeck())).toEqual(new Rng(42).shuffle(newDeck()));
    expect(new Rng(42).shuffle(newDeck())).not.toEqual(new Rng(43).shuffle(newDeck()));
  });

  it('a shuffle keeps all 52 cards', () => {
    const d = new Rng(7).shuffle(newDeck());
    expect([...d].sort((a, b) => a - b)).toEqual(newDeck());
  });

  it('nextInt stays in range', () => {
    const r = new Rng(1);
    for (let i = 0; i < 10_000; i++) {
      const v = r.nextInt(52);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(52);
    }
  });

  it('every card lands in every position about equally often', () => {
    // 52 x 52 table over 104,000 shuffles: each cell expects 2,000.
    const n = 104_000;
    const table = new Int32Array(52 * 52);
    const r = new Rng(2026);
    const deck = newDeck();
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 52; k++) deck[k] = k;
      r.shuffle(deck);
      for (let pos = 0; pos < 52; pos++) table[deck[pos]! * 52 + pos]!++;
    }
    const expected = n / 52;
    let chi = 0;
    for (const v of table) chi += (v - expected) ** 2 / expected;
    // 2,601 degrees of freedom: mean 2,601, sd about 72. Allow 5 sd.
    expect(chi).toBeLessThan(2601 + 5 * 72);
    expect(chi).toBeGreaterThan(2601 - 5 * 72);
  }, 60_000);
});
