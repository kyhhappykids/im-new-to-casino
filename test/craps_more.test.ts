import { describe, it, expect } from 'vitest';
import { CrapsTable, RULES_345, exactEdges } from '../src/games/craps';

const T = (breakage?: number) => new CrapsTable({ ...RULES_345, breakage });
describe('craps: buy, lay, horn, C&E, hop, on/off, breakage', () => {
  it('a $5 place 6 pays $5 with whole-dollar breakage, $6 pays $7', () => {
    const t = T(1); t.place('pass', 5); t.roll([3, 1]);
    const a = t.place('place6', 5); const b = t.place('place8', 6);
    expect(t.roll([4, 2]).find(o => o.bet === a)!.net).toBe(5);
    expect(t.roll([5, 3]).find(o => o.bet === b)!.net).toBe(7);
  });
  it('$5 odds on a 5 pays $7 at a $1 table (breakage), $10 pays $15', () => {
    const t = T(1); const p = t.place('pass', 5); t.roll([3, 2]); t.addOdds(p, 10);
    expect(t.roll([4, 1]).find(o => o.bet === p)!.net).toBe(5 + 15);
  });
  it('buy 4 for $20: pays 2 to 1 less a $1 commission on the win', () => {
    const t = T(1); t.place('pass', 5); t.roll([4, 2]);
    const b = t.place('buy4', 20); expect(t.roll([2, 2]).find(o => o.bet === b)!.net).toBe(39);
  });
  it('lay 10 for $40: wins $20 less $1 on a seven, loses on a ten, works on the come-out', () => {
    const t = T(1); const l = t.place('lay10', 40);
    expect(t.roll([3, 4]).find(o => o.bet === l)!.net).toBe(19);
    expect(t.roll([5, 5]).find(o => o.bet === l)!.net).toBe(-40);
  });
  it('horn $4 on a 12 nets $27; C&E $2 on an 11 nets $14; hard hop 3-3 pays 30 to 1', () => {
    const t = T(1); const h = t.place('horn', 4); expect(t.roll([6, 6]).find(o => o.bet === h)!.net).toBe(27);
    const c = t.place('ce', 2); expect(t.roll([5, 6]).find(o => o.bet === c)!.net).toBe(14);
    const p = t.place('hop', 1, [3, 3]); expect(t.roll([3, 3]).find(o => o.bet === p)!.net).toBe(30);
    const e = t.place('hop', 1, [2, 5]); expect(t.roll([5, 2]).find(o => o.bet === e)!.net).toBe(15);
  });
  it('a place bet turned off ignores the roll; one turned on works on the come-out', () => {
    const t = T(1); t.place('pass', 5); t.roll([3, 3]);
    const a = t.place('place8', 6); a.off = true; expect(t.roll([4, 3]).find(o => o.bet === a)).toBeUndefined();
    a.off = false; a.on = true; expect(t.point).toBeNull(); expect(t.roll([6, 2]).find(o => o.bet === a)!.net).toBe(7);
  });
  it('edges match published values', () => {
    const e = exactEdges();
    expect(e.buy4).toBeCloseTo(0.01667, 4); expect(e.lay4).toBeCloseTo(0.01667, 4); expect(e.lay6).toBeCloseTo(0.02273, 4);
    expect(e.horn).toBeCloseTo(0.125, 4); expect(e.ce).toBeCloseTo(0.1111, 3);
  });
});
