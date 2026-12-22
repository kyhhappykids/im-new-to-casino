// 시크보: 주사위 셋, 216가지. 팔라초 루멘 배당표(라스베이거스에서 흔한 표).
export type Dice = [number, number, number];
export type SbBet =
  | { kind: 'small' } | { kind: 'big' } | { kind: 'odd' } | { kind: 'even' }
  | { kind: 'total'; n: number }          // 4..17
  | { kind: 'single'; n: number }         // 1..6, 한 개 1:1, 두 개 2:1, 세 개 3:1
  | { kind: 'double'; n: number }         // 특정 더블
  | { kind: 'triple'; n: number }         // 특정 트리플
  | { kind: 'anyTriple' }
  | { kind: 'combo'; a: number; b: number }; // 서로 다른 두 숫자
export const TOTAL_PAYS: Record<number, number> = { 4: 60, 17: 60, 5: 30, 16: 30, 6: 17, 15: 17, 7: 12, 14: 12, 8: 8, 13: 8, 9: 6, 12: 6, 10: 6, 11: 6 };
export const PAYS = { triple: 180, anyTriple: 30, double: 10, combo: 5 };

const isTriple = (d: Dice) => d[0] === d[1] && d[1] === d[2];
/** 이 베팅이 이기면 몇 배를 주는지 (지면 -1) */
export function sbMultiplier(bet: SbBet, d: Dice): number {
  const t = d[0] + d[1] + d[2]; const cnt = (n: number) => d.filter(x => x === n).length;
  switch (bet.kind) {
    case 'small': return !isTriple(d) && t <= 10 ? 1 : -1;
    case 'big': return !isTriple(d) && t >= 11 ? 1 : -1;
    case 'odd': return !isTriple(d) && t % 2 === 1 ? 1 : -1;
    case 'even': return !isTriple(d) && t % 2 === 0 ? 1 : -1;
    case 'total': return t === bet.n ? TOTAL_PAYS[bet.n] : -1;
    case 'single': { const c = cnt(bet.n); return c ? c : -1; }
    case 'double': return cnt(bet.n) >= 2 ? PAYS.double : -1;
    case 'triple': return cnt(bet.n) === 3 ? PAYS.triple : -1;
    case 'anyTriple': return isTriple(d) ? PAYS.anyTriple : -1;
    case 'combo': return cnt(bet.a) >= 1 && cnt(bet.b) >= 1 ? PAYS.combo : -1;
  }
}
export function settleSB(bet: SbBet, amount: number, d: Dice) { return sbMultiplier(bet, d) * amount; }
export function allRolls(): Dice[] { const o: Dice[] = []; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let c = 1; c <= 6; c++) o.push([a, b, c]); return o; }
/** 정확한 하우스 엣지 (216가지) */
export function sbEdge(bet: SbBet): number { let s = 0; for (const d of allRolls()) s += sbMultiplier(bet, d); return -s / 216; }
export function sbWinProb(bet: SbBet): number { return allRolls().filter(d => sbMultiplier(bet, d) > 0).length / 216; }
export const betKey = (b: SbBet) => b.kind + ('n' in b ? b.n : '') + ('a' in b ? `${b.a}${b.b}` : '');
