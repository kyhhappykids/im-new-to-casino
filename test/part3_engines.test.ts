import { describe, expect, it } from 'vitest';
import { Xoshiro128 } from '../src/core/rng';
import { catchProb, kenoEdge, kenoDraw, kenoPay, LIVE_KENO, VIDEO_KENO } from '../src/games/keno';
import { BURRO_SESSION, completesAt, drawOrder, makeCard, playGame, positions, sessionReturn } from '../src/games/bingo';
import { SIX_SLOTS, SIX_TOTAL, SIX_WHEEL, sixEdge } from '../src/games/bigsix';
import { DW_FULL, evalDeuces } from '../src/games/videopoker';

describe('keno', () => {
  it('catch probabilities sum to 1', () => { for (let s = 1; s <= 10; s++) { let p = 0; for (let c = 0; c <= s; c++) p += catchProb(s, c); expect(p).toBeCloseTo(1, 12); } });
  it('1-spot pays 3 for 1 → exactly 25% edge', () => { expect(kenoEdge(LIVE_KENO, 1)).toBeCloseTo(0.25, 10); });
  it('live keno edges 25–30%, video 6–13%', () => {
    for (let s = 1; s <= 10; s++) { expect(kenoEdge(LIVE_KENO, s)).toBeGreaterThanOrEqual(0.249); expect(kenoEdge(LIVE_KENO, s)).toBeLessThan(0.30); }
    for (let s = 1; s <= 10; s++) { expect(kenoEdge(VIDEO_KENO, s)).toBeGreaterThan(0.06); expect(kenoEdge(VIDEO_KENO, s)).toBeLessThan(0.13); }
  });
  it('draw is 20 distinct numbers 1..80, simulation matches 4-spot edge', () => {
    const rng = new Xoshiro128(7); let paid = 0; const N = 200000;
    for (let i = 0; i < N; i++) { const d = kenoDraw(rng); if (i === 0) { expect(new Set(d).size).toBe(20); expect(Math.min(...d)).toBeGreaterThanOrEqual(1); expect(Math.max(...d)).toBeLessThanOrEqual(80); } paid += kenoPay(LIVE_KENO, [3, 17, 42, 77], d).pay; }
    expect(1 - paid / N).toBeCloseTo(kenoEdge(LIVE_KENO, 4), 1);
  });
});

describe('bingo', () => {
  it('cards follow B-I-N-G-O column ranges with a free center', () => {
    const c = makeCard(new Xoshiro128(1));
    expect(c[12]).toBe(0);
    for (let i = 0; i < 25; i++) if (i !== 12) { const col = i % 5; expect(c[i]).toBeGreaterThanOrEqual(col * 15 + 1); expect(c[i]).toBeLessThanOrEqual(col * 15 + 15); }
    expect(new Set(c).size).toBe(25);
  });
  it('coverall needs every number, a line needs at least 4 calls', () => {
    const rng = new Xoshiro128(3);
    for (let k = 0; k < 50; k++) {
      const c = makeCard(rng); const pos = positions(drawOrder(rng));
      expect(completesAt(c, 'coverall', pos)).toBe(Math.max(...c.filter(x => x).map(x => pos[x])));
      expect(completesAt(c, 'line', pos)).toBeGreaterThanOrEqual(4);
    }
  });
  it('ties split the prize', () => {
    const rng = new Xoshiro128(5); const c = makeCard(rng);
    const r = playGame([c, c.slice()], BURRO_SESSION.games[0], drawOrder(rng));
    expect(r.winners.length).toBe(2); expect(r.each).toBe(20);
  });
  it('the house keeps more when the room is full', () => {
    const small = sessionReturn(BURRO_SESSION, 40, new Xoshiro128(11), 60);
    const big = sessionReturn(BURRO_SESSION, 150, new Xoshiro128(12), 60);
    expect(small).toBeGreaterThan(big);
    expect(big).toBeLessThan(1);
  });
});

describe('big six', () => {
  it('54 slots, edges as published', () => {
    expect(SIX_WHEEL.length).toBe(SIX_TOTAL);
    for (const k of Object.keys(SIX_SLOTS) as (keyof typeof SIX_SLOTS)[]) expect(SIX_WHEEL.filter(x => x === k).length).toBe(SIX_SLOTS[k]);
    expect(sixEdge('1')).toBeCloseTo(0.1111, 3); expect(sixEdge('2')).toBeCloseTo(0.1667, 3); expect(sixEdge('5')).toBeCloseTo(0.2222, 3);
    expect(sixEdge('10')).toBeCloseTo(0.1852, 3); expect(sixEdge('20')).toBeCloseTo(0.2222, 3); expect(sixEdge('logoA')).toBeCloseTo(0.2407, 3);
  });
});

describe('deuces wild', () => {
  it('known hands', () => {
    // 카드: c%13 = 순위-2, floor(c/13) = 무늬
    const C = (rank: number, suit: number) => suit * 13 + (rank - 2);
    expect(evalDeuces([C(2, 0), C(2, 1), C(2, 2), C(2, 3), C(9, 0)])).toBe('fourDeuces');
    expect(evalDeuces([C(10, 1), C(11, 1), C(12, 1), C(13, 1), C(14, 1)])).toBe('naturalRoyal');
    expect(evalDeuces([C(10, 1), C(11, 1), C(2, 0), C(13, 1), C(14, 1)])).toBe('wildRoyal');
    expect(evalDeuces([C(7, 0), C(7, 1), C(7, 2), C(2, 3), C(2, 0)])).toBe('fiveKind');
    expect(evalDeuces([C(14, 0), C(3, 0), C(2, 1), C(5, 0), C(4, 0)])).toBe('straightFlush');
    expect(evalDeuces([C(9, 0), C(9, 1), C(5, 2), C(5, 3), C(2, 0)])).toBe('fullHouse');
    expect(evalDeuces([C(9, 0), C(9, 1), C(5, 2), C(13, 3), C(14, 0)])).toBe('nothing');
    expect(DW_FULL.fiveKind).toBe(15);
  });
});
