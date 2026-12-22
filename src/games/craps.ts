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
  /** 지급의 가장 작은 칩 (1이면 $5 플레이스 6은 $5.83이 아니라 $5: 남는 센트는 하우스 몫). 없으면 정확히 */
  breakage?: number;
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
  | 'hard4' | 'hard6' | 'hard8' | 'hard10' | 'big6' | 'big8'
  | 'buy4' | 'buy10' | 'lay4' | 'lay5' | 'lay6' | 'lay8' | 'lay9' | 'lay10'
  | 'horn' | 'ce' | 'hop';

export interface CrapsBet { id: number; kind: BetKind; amount: number; point?: number; odds?: number; working: boolean;
  /** 손님이 끈 베팅 (플레이스·바이·레이) */ off?: boolean; /** 컴아웃에도 켜 둔 플레이스·바이 */ on?: boolean; /** 홉 베팅의 주사위 두 개 */ hop?: [number, number]; }
/** 바이·레이 커미션: 베팅(레이는 이길 금액)의 5%, $1 단위로 내림, 최소 $1 */
export const vig = (x: number) => Math.max(1, Math.floor(x * 0.05));

export interface RollOutcome { bet: CrapsBet; result: 'win' | 'lose' | 'push'; net: number; /** 꺼져 있어서 돌려주는 금액 (컴아웃 때 컴 베팅의 오즈) */ returned?: number; }

/** 크랩스 테이블 상태. 컴아웃 → 포인트 → 세븐 아웃의 흐름과 모든 베팅 판정을 맡는다. */
export class CrapsTable {
  point: number | null = null;
  bets: CrapsBet[] = [];
  private nextId = 1;
  constructor(public rules: CrapsRules = RULES_345) {}

  place(kind: BetKind, amount: number, hop?: [number, number]): CrapsBet {
    if ((kind === 'pass' || kind === 'dontPass') && this.point !== null) throw new Error('라인 베팅은 컴아웃 때만');
    if ((kind === 'come' || kind === 'dontCome') && this.point === null) throw new Error('컴 베팅은 포인트가 있을 때만');
    const b: CrapsBet = { id: this.nextId++, kind, amount, working: true };
    if (kind === 'hop') { if (!hop) throw new Error('홉은 주사위 둘'); b.hop = [Math.min(...hop), Math.max(...hop)] as [number, number]; }
    if (kind.startsWith('place') || kind.startsWith('buy')) b.working = this.point !== null; // 컴아웃에는 꺼짐. 포인트가 서면 켜진다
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
    // 브레이키지: 이긴 금액을 가장 작은 칩 단위로 내린다 (딜러는 센트를 내주지 않는다)
    const brk = (x: number) => this.rules.breakage ? Math.floor(x / this.rules.breakage + 1e-9) * this.rules.breakage : x;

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
      // 혼: 2·3·11·12에 네 등분. 맞은 칸만 받고 나머지 세 칸은 잃는다
      if (k === 'horn') { const q = bet.amount / 4; s === 2 || s === 12 ? res(bet, 'win', brk(q * 30) - 3 * q) : s === 3 || s === 11 ? res(bet, 'win', brk(q * 15) - 3 * q) : res(bet, 'lose', -bet.amount); continue; }
      // C&E: 반은 애니 크랩스(7:1), 반은 11(15:1)
      if (k === 'ce') { const h = bet.amount / 2; [2, 3, 12].includes(s) ? res(bet, 'win', brk(h * 7) - h) : s === 11 ? res(bet, 'win', brk(h * 15) - h) : res(bet, 'lose', -bet.amount); continue; }
      // 홉: 다음 한 번에 정확히 그 두 눈. 이지 홉 15:1, 하드 홉(같은 눈) 30:1
      if (k === 'hop') { const [x, y] = bet.hop!; const hitHop = Math.min(a, b) === x && Math.max(a, b) === y; hitHop ? res(bet, 'win', bet.amount * (x === y ? 30 : 15)) : res(bet, 'lose', -bet.amount); continue; }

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
          if (s === p) { if (off) out.push({ bet, result: 'win', net: bet.amount, returned: 0 }); else res(bet, 'win', bet.amount + brk(oddsWin(p, bet.odds ?? 0))); continue; }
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
          if (s === 7) { res(bet, 'win', bet.amount + brk(layWin(p, bet.odds ?? 0))); continue; }
          if (s === p) { res(bet, 'lose', -bet.amount - (bet.odds ?? 0)); continue; }
        }
        keep.push(bet); continue;
      }
      // 플레이스: 컴아웃에는 기본으로 꺼져 있다
      if (k.startsWith('place') || k.startsWith('buy')) {
        const n = Number(k.replace(/\D/g, ''));
        // 관행: 컴아웃 때는 꺼짐 (손님이 켜 두면 일한다). 손님이 끈 베팅은 그대로 둔다
        if (bet.off || (comeOut && !bet.on)) { keep.push(bet); continue; }
        if (s === n) {
          if (k.startsWith('buy')) { const [x, y] = TRUE_ODDS[n]; res(bet, 'win', brk(bet.amount * x / y) - (this.rules.buyVigOnWinOnly ? vig(bet.amount) : 0)); }
          else { const [x, y] = PLACE_PAYS[n]; res(bet, 'win', brk(bet.amount * x / y)); }
          keep.push(bet); continue;
        }
        if (s === 7) { res(bet, 'lose', -bet.amount - (k.startsWith('buy') && !this.rules.buyVigOnWinOnly ? vig(bet.amount) : 0)); continue; }
        keep.push(bet); continue;
      }
      // 레이: 그 숫자보다 7이 먼저. 진짜 배당(4·10은 2를 걸어 1, 5·9는 3에 2, 6·8은 6에 5), 커미션은 이길 금액의 5%. 컴아웃에도 일한다
      if (k.startsWith('lay')) {
        const n = Number(k.slice(3));
        if (bet.off) { keep.push(bet); continue; }
        const [x, y] = TRUE_ODDS[n]; const winAmt = brk(bet.amount * y / x);
        if (s === 7) { res(bet, 'win', winAmt - vig(winAmt)); keep.push(bet); continue; }
        if (s === n) { res(bet, 'lose', -bet.amount); continue; }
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
    for (const b of this.bets) if (b.kind.startsWith('place') || b.kind.startsWith('buy')) b.working = !b.off && (this.point !== null || !!b.on);
    for (const b of this.bets) if (b.kind.startsWith('lay')) b.working = !b.off;
    return out;
  }
}
function oddsWin(p: number, odds: number) { const [x, y] = TRUE_ODDS[p]; return odds * x / y; }
function layWin(p: number, odds: number) { const [x, y] = TRUE_ODDS[p]; return odds * y / x; }
function oddsLayFactor(p: number) { const [x, y] = TRUE_ODDS[p]; return x / y; }

/**
 * 실제 금액으로 본 엣지: 브레이키지(내림)와 $1 최소 커미션까지 넣는다. 결정 한 번 기준, 건 금액 대비.
 * $5 플레이스 6은 $5를 받으니 9.09%, $6은 $7을 받으니 1.52%. 오즈는 내림으로 잃는 센트만큼.
 */
export function betEdge(kind: BetKind, amount: number, rules: CrapsRules, hop?: [number, number], point?: number): number {
  const brk = (x: number) => rules.breakage ? Math.floor(x / rules.breakage + 1e-9) * rules.breakage : x;
  const P = (n: number) => WAYS[n] / 36;
  if (amount <= 0) return 0;
  if (kind.startsWith('place') || kind.startsWith('buy')) {
    const n = Number(kind.replace(/\D/g, '')); const q = pointBefore7(n);
    const win = kind.startsWith('buy') ? brk(amount * TRUE_ODDS[n][0] / TRUE_ODDS[n][1]) - (rules.buyVigOnWinOnly ? vig(amount) : 0) : brk(amount * PLACE_PAYS[n][0] / PLACE_PAYS[n][1]);
    const lose = amount + (kind.startsWith('buy') && !rules.buyVigOnWinOnly ? vig(amount) : 0);
    return -(q * win - (1 - q) * lose) / amount;
  }
  if (kind.startsWith('lay')) {
    const n = Number(kind.slice(3)); const q = 1 - pointBefore7(n);
    const w = brk(amount * TRUE_ODDS[n][1] / TRUE_ODDS[n][0]); const win = w - vig(w);
    return -(q * win - (1 - q) * amount) / amount;
  }
  if (kind === 'horn') { const u = amount / 4; const ev = (P(2) + P(12)) * (brk(u * 30) - 3 * u) + (P(3) + P(11)) * (brk(u * 15) - 3 * u) - (1 - P(2) - P(3) - P(11) - P(12)) * amount; return -ev / amount; }
  if (kind === 'ce') { const h = amount / 2; const ev = (P(2) + P(3) + P(12)) * (brk(h * 7) - h) + P(11) * (brk(h * 15) - h) - (1 - P(2) - P(3) - P(11) - P(12)) * amount; return -ev / amount; }
  if (kind === 'hop') { const hard = hop && hop[0] === hop[1]; const p = hard ? 1 / 36 : 2 / 36; return -(p * amount * (hard ? 30 : 15) - (1 - p) * amount) / amount; }
  // 오즈: 진짜 배당이라 엣지 0, 내림으로 잃는 센트만 (point가 있을 때)
  if ((kind === 'passOdds' || kind === 'dontPassOdds') && point) {
    const [x, y] = TRUE_ODDS[point]; const q = kind === 'passOdds' ? pointBefore7(point) : 1 - pointBefore7(point);
    const exact = kind === 'passOdds' ? amount * x / y : amount * y / x; return q * (exact - brk(exact)) / amount;
  }
  return NaN; // 나머지는 정해진 엣지 (exactEdges)
}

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
  // 바이 4·10 (이길 때만 5% 커미션), 레이, 혼, C&E, 홉: 베팅 1단위당
  const buy4 = -(pointBefore7(4) * (2 - 0.05) - (1 - pointBefore7(4)));
  const lay = (n: number) => { const [x, y] = TRUE_ODDS[n]; const w = (y / x) * 0.95; const q = 1 - pointBefore7(n); return -(q * w - (1 - q)); };
  const horn = -((pr(2) + pr(12)) * (30 / 4 - 3 / 4) + (pr(3) + pr(11)) * (15 / 4 - 3 / 4) - (1 - pr(2) - pr(3) - pr(11) - pr(12)));
  const ce = -((pr(2) + pr(3) + pr(12)) * 3 + pr(11) * 7 - (1 - pr(2) - pr(3) - pr(11) - pr(12)));
  return {
    buy4, lay4: lay(4), lay5: lay(5), lay6: lay(6), horn, ce, hopEasy: -(2 / 36 * 15 - 34 / 36), hopHard: -(1 / 36 * 30 - 35 / 36),
    pass: passEdge, dontPass: dontPassEdge,
    place6: place(6), place5: place(5), place4: place(4),
    field3x: field, field2x, any7, anyCraps, big6,
    hard6: hard(6, 9), hard4: hard(4, 7),
  };
}
