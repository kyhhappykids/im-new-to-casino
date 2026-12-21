import { describe, expect, it } from 'vitest';
import { awardPots, buildPots, uncalledBet, uncontestedExcess, type Contribution } from '../../src/poker/pots.ts';

const c = (seat: number, amount: number, folded = false): Contribution => ({ seat, amount, folded });

describe('uncalledBet', () => {
  it('returns the unmatched part of the biggest bet', () => {
    expect(uncalledBet([c(0, 500), c(1, 200), c(2, 200, true)])).toEqual({ seat: 0, amount: 300 });
  });
  it('is null when the top bet was called', () => {
    expect(uncalledBet([c(0, 200), c(1, 200)])).toBeNull();
  });
});

describe('buildPots', () => {
  it('one pot when everyone put in the same', () => {
    expect(buildPots([c(0, 100), c(1, 100), c(2, 100)])).toEqual([{ amount: 300, eligible: [0, 1, 2] }]);
  });

  it('a short all-in makes a main pot and a side pot', () => {
    // Seat 0 all-in for 50, seats 1 and 2 put in 200 each.
    expect(buildPots([c(0, 50), c(1, 200), c(2, 200)])).toEqual([
      { amount: 150, eligible: [0, 1, 2] },
      { amount: 300, eligible: [1, 2] },
    ]);
  });

  it('two all-ins of different sizes make two side pots', () => {
    expect(buildPots([c(0, 30), c(1, 80), c(2, 200), c(3, 200)])).toEqual([
      { amount: 120, eligible: [0, 1, 2, 3] },
      { amount: 150, eligible: [1, 2, 3] },
      { amount: 240, eligible: [2, 3] },
    ]);
  });

  it('folded chips stay in the pots they reached but the folder cannot win', () => {
    // Seat 3 called 100 then folded. Seat 0 all-in for 50.
    const pots = buildPots([c(0, 50), c(1, 300), c(2, 300), c(3, 100, true)]);
    expect(pots).toEqual([
      { amount: 200, eligible: [0, 1, 2] },
      { amount: 550, eligible: [1, 2] },
    ]);
    expect(pots.reduce((s, p) => s + p.amount, 0)).toBe(750);
  });

  it('never loses a chip', () => {
    const contribs = [c(0, 17), c(1, 230, true), c(2, 400), c(3, 95), c(4, 400)];
    const total = contribs.reduce((s, x) => s + x.amount, 0);
    expect(buildPots(contribs).reduce((s, p) => s + p.amount, 0)).toBe(total);
  });

  it('chips folded seats put in above every live seat go back to them', () => {
    // Two players all-in on a short ante (19 and 10); four others paid a 20 ante and folded.
    const contribs = [c(1, 20, true), c(4, 20, true), c(7, 19), c(10, 20, true), c(13, 10), c(16, 20, true)];
    expect(uncontestedExcess(contribs)).toEqual([
      { seat: 1, amount: 1 }, { seat: 4, amount: 1 }, { seat: 10, amount: 1 }, { seat: 16, amount: 1 },
    ]);
    const after = contribs.map((x) => ({ ...x, amount: Math.min(x.amount, 19) }));
    expect(buildPots(after)).toEqual([
      { amount: 60, eligible: [7, 13] },
      { amount: 45, eligible: [7] },
    ]);
  });
});

describe('awardPots', () => {
  it('the best eligible hand takes each pot', () => {
    const pots = buildPots([c(0, 50), c(1, 200), c(2, 200)]);
    // Seat 0 has the best hand but only wins the main pot.
    const won = awardPots(pots, new Map([[0, 900], [1, 500], [2, 400]]), [1, 2, 0]);
    expect(won.get(0)).toBe(150);
    expect(won.get(1)).toBe(300);
    expect(won.get(2)).toBeUndefined();
  });

  it('splits ties and gives the odd chip left of the button first', () => {
    const won = awardPots([{ amount: 101, eligible: [0, 1, 2] }], new Map([[0, 7], [1, 7], [2, 3]]), [1, 2, 0]);
    expect(won.get(1)).toBe(51);
    expect(won.get(0)).toBe(50);
  });

  it('three-way split with two odd chips', () => {
    const won = awardPots([{ amount: 302, eligible: [0, 1, 2] }], new Map([[0, 5], [1, 5], [2, 5]]), [2, 0, 1]);
    expect([won.get(2), won.get(0), won.get(1)]).toEqual([101, 101, 100]);
  });
});
