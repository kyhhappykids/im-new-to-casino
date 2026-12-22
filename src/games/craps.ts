import { Rng } from '../core/rng';

export type Roll = [number, number];
export const rollDice = (rng: Rng): Roll => [rng.int(6) + 1, rng.int(6) + 1];
/** 합계별 경우의 수 (36 중) */
export const WAYS: Record<number, number> = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1 };
const POINTS = [4, 5, 6, 8, 9, 10];

export interface CrapsRules {
  maxOdds: Record<number, number>; // 포인트별 오즈 배수. 3-4-5배: {4:3,5:4,6:5,8:5,9:4,10:3}
  fieldPays12: 2 | 3;              // 필드에서 12의 배당
  fieldPays2: 2;
  buyVigOnWinOnly: boolean;
}
export const RULES_345: CrapsRules = { maxOdds: { 4: 3, 5: 4, 6: 5, 8: 5, 9: 4, 10: 3 }, fieldPays12: 3, fieldPays2: 2, buyVigOnWinOnly: true };

/** 오즈(진짜 배당) */
export const TRUE_ODDS: Record<number, [number, number]> = { 4: [2, 1], 10: [2, 1], 5: [3, 2], 9: [3, 2], 6: [6, 5], 8: [6, 5] };
/** 플레이스 배당 */
export const PLACE_PAYS: Record<number, [number, number]> = { 4: [9, 5], 10: [9, 5], 5: [7, 5], 9: [7, 5], 6: [7, 6], 8: [7, 6] };

export type BetKind =
  | 'pass' | 'dontPass' | 'come' | 'dontCome'
  | 'passOdds' | 'dontPassOdds'
  | 'place4' | 'place5' | 'place6' | 'place8' | 'place9' | 'place10'
  | 'field' | 'any7' | 'anyCraps' | 'yo' | 'aces' | 'boxcars' | 'aceDeuce'
  | 'hard4' | 'hard6' | 'hard8' | 'hard10' | 'big6' | 'big8';

export interface CrapsBet { id: number; kind: BetKind; amount: number; point?: number; odds?: number; working: boolean; }

export interface RollOutcome { bet: CrapsBet; result: 'win' | 'lose' | 'push'; net: number; /** 꺼져 있어서 돌려주는 금액 (컴아웃 때 컴 베팅의 오즈) */ returned?: number; }

/** 크랩스 테이블 상태. 컴아웃 → 포인트 → 세븐 아웃의 흐름과 모든 베팅 판정을 맡는다. */
export class CrapsTable {
  point: number | null = null;
  bets: CrapsBet[] = [];
  private nextId = 1;
  constructor(public rules: CrapsRules = RULES_345) {}

  place(kind: BetKind, amount: number): CrapsBet {
    if ((kind === 'pass' || kind === 'dontPass') && this.point !== null) throw new Error('라인 베팅은 컴아웃 때만');
    if ((kind === 'come' || kind === 'dontCome') && this.point === null) throw new Error('컴 베팅은 포인트가 있을 때만');
    const b: CrapsBet = { id: this.nextId++, kind, amount, working: true };
    if (kind.startsWith('place')) b.working = false; // 컴아웃에는 꺼짐. 포인트가 서면 켜진다
    this.bets.push(b);
    return b;
  }
  /** 라인·컴 베팅 뒤에 오즈를 얹는다 */
  addOdds(lineBet: CrapsBet, amount: number) {
    const p = lineBet.point;
    if (!p) throw new Error('포인트가 정해진 뒤에만 오즈');
    const max = this.rules.maxOdds[p] * lineBet.amount * (lineBet.kind === 'dontPass' || lineBet.kind === 'dontCome' ? oddsLayFactor(p) : 1);
    if (amount > max + 1e-9) throw new Error('오즈 한도 초과');
    lineBet.odds = amount;
  }

  roll(r: Roll): RollOutcome[] {
    const [a, b] = r; const s = a + b; const hard = a === b;
    const out: RollOutcome[] = [];
    const comeOut = this.point === null;
    const keep: CrapsBet[] = [];
    const res = (bet: CrapsBet, result: RollOutcome['result'], net: number) => out.push({ bet, result, net });

    for (const bet of this.bets) {
      const k = bet.kind;
      // 한 번 굴림 베팅
      if (k === 'field') {
        if ([3, 4, 9, 10, 11].includes(s)) res(bet, 'win', bet.amount);
        else if (s === 2) res(bet, 'win', bet.amount * this.rules.fieldPays2);
        else if (s === 12) res(bet, 'win', bet.amount * this.rules.fieldPays12);
        else res(bet, 'lose', -bet.amount);
        continue;
      }
      if (k === 'any7') { s === 7 ? res(bet, 'win', bet.amount * 4) : res(bet, 'lose', -bet.amount); continue; }
      if (k === 'anyCraps') { [2, 3, 12].includes(s) ? res(bet, 'win', bet.amount * 7) : res(bet, 'lose', -bet.amount); continue; }
      if (k === 'yo') { s === 11 ? res(bet, 'win', bet.amount * 15) : res(bet, 'lose', -bet.amount); continue; }
      if (k === 'aceDeuce') { s === 3 ? res(bet, 'win', bet.amount * 15) : res(bet, 'lose', -bet.amount); continue; }
      if (k === 'aces') { s === 2 ? res(bet, 'win', bet.amount * 30) : res(bet, 'lose', -bet.amount); continue; }
      if (k === 'boxcars') { s === 12 ? res(bet, 'win', bet.amount * 30) : res(bet, 'lose', -bet.amount); continue; }

      // 라인 베팅 (패스/컴은 같은 규칙, 컴은 자기 포인트를 가진다)
      if (k === 'pass' || k === 'come') {
        const p = bet.point ?? null;
        if (p === null && (k === 'pass' ? comeOut : true)) {
          if (s === 7 || s === 11) { res(bet, 'win', bet.amount); continue; }
          if (s === 2 || s === 3 || s === 12) { res(bet, 'lose', -bet.amount); continue; }
          bet.point = s; keep.push(bet); continue;
        }
        if (p !== null) {
          // 관행: 컴아웃 때 컴 베팅의 오즈는 꺼져 있다. 맞으면 플랫만 받고 오즈는 돌려받고, 세븐이면 플랫만 잃고 오즈는 돌려받는다
          const off = k === 'come' && comeOut && (bet.odds ?? 0) > 0;
          if (s === p) { if (off) out.push({ bet, result: 'win', net: bet.amount, returned: 0 }); else res(bet, 'win', bet.amount + oddsWin(p, bet.odds ?? 0)); continue; }
          if (s === 7) { if (off) out.push({ bet, result: 'lose', net: -bet.amount, returned: bet.odds ?? 0 }); else res(bet, 'lose', -bet.amount - (bet.odds ?? 0)); continue; }
        }
        keep.push(bet); continue;
      }
      if (k === 'dontPass' || k === 'dontCome') {
        const p = bet.point ?? null;
        if (p === null && (k === 'dontPass' ? comeOut : true)) {
          if (s === 2 || s === 3) { res(bet, 'win', bet.amount); continue; }
          if (s === 12) { res(bet, 'push', 0); keep.push(bet); continue; } // 바 12: 비김, 베팅은 남음
          if (s === 7 || s === 11) { res(bet, 'lose', -bet.amount); continue; }
          bet.point = s; keep.push(bet); continue;
        }
        if (p !== null) {
          if (s === 7) { res(bet, 'win', bet.amount + layWin(p, bet.odds ?? 0)); continue; }
          if (s === p) { res(bet, 'lose', -bet.amount - (bet.odds ?? 0)); continue; }
        }
        keep.push(bet); continue;
      }
      // 플레이스: 컴아웃에는 기본으로 꺼져 있다
      if (k.startsWith('place')) {
        const n = Number(k.slice(5));
        if (comeOut && !bet.working) { keep.push(bet); continue; } // 관행: 컴아웃 때는 꺼짐(working=false)
        if (s === n) { const [x, y] = PLACE_PAYS[n]; res(bet, 'win', bet.amount * x / y); keep.push(bet); continue; }
        if (s === 7) { res(bet, 'lose', -bet.amount); continue; }
        keep.push(bet); continue;
      }
      if (k === 'big6' || k === 'big8') {
        const n = k === 'big6' ? 6 : 8;
        if (s === n) { res(bet, 'win', bet.amount); continue; }
        if (s === 7) { res(bet, 'lose', -bet.amount); continue; }
        keep.push(bet); continue;
      }
      if (k.startsWith('hard')) {
        const n = Number(k.slice(4));
        const pay = n === 4 || n === 10 ? 7 : 9;
        if (comeOut) { keep.push(bet); continue; } // 관행: 하드웨이는 컴아웃 때 꺼져 있다
        if (s === n && hard) { res(bet, 'win', bet.amount * pay); keep.push(bet); continue; }
        if (s === 7 || (s === n && !hard)) { res(bet, 'lose', -bet.amount); continue; }
        keep.push(bet); continue;
      }
      keep.push(bet);
    }
    this.bets = keep;
    // 테이블 포인트 갱신, 플레이스 베팅 켜기/끄기
    if (comeOut) { if (POINTS.includes(s)) this.point = s; }
    else if (s === 7 || s === this.point) this.point = null;
    for (const b of this.bets) if (b.kind.startsWith('place')) b.working = this.point !== null;
    return out;
  }
}
function oddsWin(p: number, odds: number) { const [x, y] = TRUE_ODDS[p]; return odds * x / y; }
function layWin(p: number, odds: number) { const [x, y] = TRUE_ODDS[p]; return odds * y / x; }
function oddsLayFactor(p: number) { const [x, y] = TRUE_ODDS[p]; return x / y; }

// ---- 정확한 하우스 엣지 (해결된 베팅 1단위당) ----
const pr = (s: number) => WAYS[s] / 36;
/** 포인트 p가 7보다 먼저 나올 확률 */
export const pointBefore7 = (p: number) => WAYS[p] / (WAYS[p] + 6);
export function passWinProb(): number {
  let w = pr(7) + pr(11);
  for (const p of POINTS) w += pr(p) * pointBefore7(p);
  return w; // 244/495
}
export function exactEdges() {
  const pw = passWinProb();
  const passEdge = 1 - 2 * pw;
  // 돈 패스: 바 12 비김. 해결된 베팅 기준이 아닌 "건 베팅 기준" 엣지 (Wizard 표기와 같음)
  const dpLose = pr(7) + pr(11) + POINTS.reduce((a, p) => a + pr(p) * pointBefore7(p), 0);
  const dpWin = pr(2) + pr(3) + POINTS.reduce((a, p) => a + pr(p) * (1 - pointBefore7(p)), 0);
  const dontPassEdge = dpLose - dpWin;
  const place = (n: number) => { const [x, y] = PLACE_PAYS[n]; const q = pointBefore7(n); return -(q * x / y - (1 - q)); };
  const field = -(((pr(3) + pr(4) + pr(9) + pr(10) + pr(11)) * 1 + pr(2) * 2 + pr(12) * 3) - (pr(5) + pr(6) + pr(7) + pr(8)));
  const field2x = -(((pr(3) + pr(4) + pr(9) + pr(10) + pr(11)) * 1 + pr(2) * 2 + pr(12) * 2) - (pr(5) + pr(6) + pr(7) + pr(8)));
  const any7 = -(pr(7) * 4 - (1 - pr(7)));
  const anyCraps = -((pr(2) + pr(3) + pr(12)) * 7 - (1 - pr(2) - pr(3) - pr(12)));
  const big6 = -(pointBefore7(6) - (1 - pointBefore7(6)));
  const hard = (n: number, pay: number) => { const h = 1 / 36; const lose = 6 / 36 + (WAYS[n] - 1) / 36; const q = h / (h + lose); return -(q * pay - (1 - q)); };
  return {
    pass: passEdge, dontPass: dontPassEdge,
    place6: place(6), place5: place(5), place4: place(4),
    field3x: field, field2x, any7, anyCraps, big6,
    hard6: hard(6, 9), hard4: hard(4, 7),
  };
}
