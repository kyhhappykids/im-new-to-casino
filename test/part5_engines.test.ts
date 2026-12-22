import { describe, expect, it } from 'vitest';
import { bigRoad, currentStreak, exactEdges, BacResult } from '../src/games/baccarat';
import { dtExact, settleDT } from '../src/games/dragontiger';
import { allRolls, sbEdge, sbMultiplier } from '../src/games/sicbo';
import { compare2, newTileSet, settleTiles, Tile, tileFoul, tileHouseWay, value2 } from '../src/games/paigowtiles';

const near = (a: number, b: number, tol = 0.0001) => expect(Math.abs(a - b)).toBeLessThan(tol);
const t = (a: number, b: number, id = 0): Tile => ({ id, a, b });

describe('baccarat (8 decks, exact)', () => {
  const e = exactEdges(8);
  it('published edges', () => { near(e.banker, 0.01058); near(e.player, 0.01235); near(e.tie, 0.14360); near(e.ezBanker, 0.01018); near(e.dragon7, 0.0761, 0.0002); near(e.panda8, 0.1019, 0.0002); });
  it('big road: new column on change, dragon tail past six, ties on the last cell', () => {
    const r: BacResult[] = ['banker', 'tie', 'banker', 'player', ...Array(8).fill('banker')];
    const { cells } = bigRoad(r);
    expect(cells[0]).toMatchObject({ col: 0, row: 0, side: 'banker', ties: 1 });
    expect(cells[2]).toMatchObject({ col: 1, row: 0, side: 'player' });
    expect(cells[3]).toMatchObject({ col: 2, row: 0 });
    expect(cells[8]).toMatchObject({ col: 2, row: 5 });
    expect(cells[9]).toMatchObject({ col: 3, row: 5 }); // 옆으로 꺾임
    expect(currentStreak(r)).toEqual({ side: 'banker', n: 8 });
  });
});

describe('dragon tiger', () => {
  const d = dtExact(8);
  it('edges', () => { near(d.main, 0.0373, 0.0001); near(d.tie, 0.1036, 0.0001); near(d.suitedTie, 0.1398, 0.0001); });
  it('tie takes half', () => {
    const r = { dragon: 5, tiger: 18, result: 'tie' as const, suited: false };
    expect(settleDT(r, 'dragon', 20)).toBe(-10); expect(settleDT(r, 'tie', 10)).toBe(110); expect(settleDT(r, 'suitedTie', 10)).toBe(-10);
  });
});

describe('sic bo', () => {
  it('216 rolls, small/big 2.78%, triples lose', () => {
    expect(allRolls()).toHaveLength(216);
    near(sbEdge({ kind: 'small' }), 0.02778); near(sbEdge({ kind: 'single', n: 4 }), 0.0787, 0.0001); near(sbEdge({ kind: 'triple', n: 6 }), 0.1620, 0.0001);
    expect(sbMultiplier({ kind: 'big' }, [4, 4, 4])).toBe(-1); expect(sbMultiplier({ kind: 'single', n: 5 }, [5, 5, 2])).toBe(2);
  });
});

describe('pai gow tiles', () => {
  it('32 tiles, no blanks', () => { const s = newTileSet(); expect(s).toHaveLength(32); expect(s.every(x => x.a >= 1 && x.b >= 1)).toBe(true); });
  it('rankings', () => {
    expect(value2(t(1, 2), t(2, 4)).score).toBeGreaterThan(value2(t(6, 6), t(6, 6, 1)).score); // 지존 > 틴 페어
    expect(value2(t(6, 6), t(4, 5)).kind).toBe('wong');
    expect(value2(t(1, 1), t(4, 4)).kind).toBe('gong');
    expect(value2(t(3, 6), t(4, 5)).kind).toBe('pair'); // 잡구
  });
  it('gee joon counts 3 or 6', () => { expect(value2(t(2, 4), t(1, 3)).points).toBe(0 + 7); });
  it('copies and 0–0 go to the bank', () => {
    expect(compare2(value2(t(3, 4), t(5, 5)), value2(t(2, 5), t(5, 5, 1)))).toBe(-1); // 같은 7점, 같은 순위
    expect(compare2(value2(t(1, 3), t(3, 3)), value2(t(4, 6), t(5, 5)))).toBe(-1); // 0 대 0: 손님 높은 타일(고)이 더 높아도 뱅커
  });
  it('house way never fouls, settlement', () => {
    const s = newTileSet();
    for (let i = 0; i + 4 <= 32; i += 4) { const hw = tileHouseWay(s.slice(i, i + 4)); expect(tileFoul(hw.high, hw.low)).toBe(false); }
    const me = { high: [t(6, 6), t(6, 6, 1)] as [Tile, Tile], low: [t(4, 5), t(3, 6)] as [Tile, Tile] };
    const them = { high: [t(1, 1), t(1, 1, 2)] as [Tile, Tile], low: [t(2, 3), t(1, 4)] as [Tile, Tile] };
    expect(settleTiles(me, them, 100).net).toBe(95);
  });
});
