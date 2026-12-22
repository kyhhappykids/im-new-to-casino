import { describe, expect, it } from 'vitest';
import { Xoshiro128 } from '../src/core/rng';
import { parseCard } from '../src/core/cards';
import { finishAbove, hiLo, runningCount, trueCount, approxEdge, TourneyTable, QUALIFIER, FINAL_TABLE } from '../src/games/tournament';

const names = ['A', 'B', 'C', 'D', 'E', 'F'].map((name, i) => ({ name, style: (['careful', 'steady', 'bold'] as const)[i % 3] }));

describe('tournament table', () => {
  it('runs whole AI rounds: 15 hands, puck moves, bets within limits', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const t = new TourneyTable(QUALIFIER, names, new Xoshiro128(seed));
      t.runAiBets();
      let hands = 0; let lastPuck = -1;
      while (t.phase !== 'over') {
        expect(t.phase).toBe('settled');
        for (let i = 0; i < 6; i++) if (!t.players[i].out) {
          expect(t.bets[i]).toBeGreaterThanOrEqual(Math.min(QUALIFIER.min, t.players[i].chips + 1e9) > 0 ? 1 : 0);
          if (!t.lastHand) expect(t.bets[i]).toBeLessThanOrEqual(QUALIFIER.max);
        }
        expect(t.puck).not.toBe(lastPuck);
        lastPuck = t.puck;
        for (const p of t.players) expect(p.chips).toBeGreaterThanOrEqual(0);
        t.next(); hands++;
      }
      expect(hands).toBeLessThanOrEqual(15);
      expect(t.standings()).toHaveLength(6);
    }
  });

  it('stops for the human bettor and the human hand', () => {
    const t = new TourneyTable(FINAL_TABLE, names.map((n, i) => ({ ...n, human: i === 2 })), new Xoshiro128(7), 0);
    t.runAiBets();
    expect(t.bettor).toBe(2);
    t.placeBet(50); // 최소보다 작으면 최소로
    expect(t.bets[2]).toBe(FINAL_TABLE.min);
    let guard = 0;
    while (t.phase === 'play' && guard++ < 20) { expect(t.seat).toBe(2); t.act(t.advice()); }
    expect(t.phase).toBe('settled');
  });

  it('allows all-in only on the last hand', () => {
    const t = new TourneyTable(QUALIFIER, names, new Xoshiro128(3));
    expect(t.maxBet(0)).toBe(500);
    t.hand = 14;
    expect(t.maxBet(0)).toBe(1000);
  });
});

describe('hi-lo', () => {
  it('counts 2-6 +1, 7-9 0, tens and aces -1', () => {
    expect(['2c', '6d', '7h', '9s', 'Tc', 'Kd', 'Ah'].map(s => hiLo(parseCard(s)))).toEqual([1, 1, 0, 0, -1, -1, -1]);
    expect(runningCount(['5c', '5d', '3h', 'Ks'].map(parseCard), 2)).toBe(4);
    expect(trueCount(6, 3)).toBe(2);
    expect(approxEdge(2)).toBeCloseTo(0.005);
  });
  it('a full shoe counts to zero', () => {
    const all: number[] = []; for (let d = 0; d < 6; d++) for (let c = 0; c < 52; c++) all.push(c);
    expect(runningCount(all)).toBe(0);
  });
});

describe('last-hand math from the script', () => {
  it('qualifier: betting 400 after a 500 bet keeps second in the correlated outcomes', () => {
    const min = finishAbove(1450, 25, 1300, 500), cover = finishAbove(1450, 400, 1300, 500);
    expect(cover.p).toBeGreaterThan(min.p);
    expect(cover.outcomes.WW && cover.outcomes.LL).toBe(true);
  });
  it('final: all-in passes seat four only when she wins and he loses', () => {
    const r = finishAbove(11800, 11800, 14200, 10000);
    expect(r.outcomes).toEqual({ WW: false, LL: false, WL: true, LW: false });
    expect(11800 * 2).toBe(23600); expect(21400 + 2500).toBeGreaterThan(23600); expect(14200 - 10000).toBe(4200);
  });
});
