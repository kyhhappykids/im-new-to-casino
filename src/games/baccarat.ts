import { Card, baccaratValue, Shoe } from '../core/cards';

export type BacResult = 'player' | 'banker' | 'tie';
export interface BacHand { player: Card[]; banker: Card[]; pScore: number; bScore: number; result: BacResult; }

/** 뱅커가 세 번째 카드를 받는지: 뱅커 점수와 플레이어 세 번째 카드 값(없으면 null) */
export function bankerDraws(b: number, p3: number | null): boolean {
  if (p3 === null) return b <= 5;
  if (b <= 2) return true;
  if (b === 3) return p3 !== 8;
  if (b === 4) return p3 >= 2 && p3 <= 7;
  if (b === 5) return p3 >= 4 && p3 <= 7;
  if (b === 6) return p3 === 6 || p3 === 7;
  return false;
}

/** 한 판 진행 (펀토 방코 표준 규칙). 카드는 P, B, P, B 순서 */
export function dealBaccarat(shoe: Shoe): BacHand {
  const player = [shoe.draw()], banker = [shoe.draw()];
  player.push(shoe.draw()); banker.push(shoe.draw());
  const sc = (h: Card[]) => h.reduce((a, c) => a + baccaratValue(c), 0) % 10;
  let p = sc(player), b = sc(banker);
  if (p < 8 && b < 8) { // 내추럴이 아니면
    let p3: number | null = null;
    if (p <= 5) { const c = shoe.draw(); player.push(c); p3 = baccaratValue(c); p = sc(player); }
    if (bankerDraws(b, p3)) { banker.push(shoe.draw()); b = sc(banker); }
  }
  return { player, banker, pScore: p, bScore: b, result: p > b ? 'player' : b > p ? 'banker' : 'tie' };
}

export interface BacPayRules { commission: number; tiePays: number; ezBaccarat: boolean; }
export const STANDARD: BacPayRules = { commission: 0.05, tiePays: 8, ezBaccarat: false };
export const EZ: BacPayRules = { commission: 0, tiePays: 8, ezBaccarat: true };

/** 순손익. EZ 방식: 뱅커가 3장 7로 이기면 뱅커 베팅은 비김 */
export function settleBaccarat(h: BacHand, bet: BacResult, amount: number, r: BacPayRules = STANDARD): number {
  if (h.result === 'tie') return bet === 'tie' ? amount * r.tiePays : 0; // 타이면 P/B 베팅은 비김
  if (bet === 'tie') return -amount;
  if (bet !== h.result) return -amount;
  if (bet === 'player') return amount;
  if (r.ezBaccarat) return h.banker.length === 3 && h.bScore === 7 ? 0 : amount;
  return amount * (1 - r.commission);
}

/** 슈 구성으로 정확한 확률 계산(비복원 추출). 값 0..9의 장수 */
export function exactProbabilities(decks = 8) {
  const counts = [16 * decks, 4 * decks, 4 * decks, 4 * decks, 4 * decks, 4 * decks, 4 * decks, 4 * decks, 4 * decks, 4 * decks];
  let total = 52 * decks;
  const P = { player: 0, banker: 0, tie: 0, bankerThreeCard7: 0, playerThreeCard8: 0 };
  const take = (v: number) => { const pr = counts[v] / total; counts[v]--; total--; return pr; };
  const put = (v: number) => { counts[v]++; total++; };
  for (let p1 = 0; p1 < 10; p1++) { const a = take(p1); if (a === 0) { put(p1); continue; }
  for (let b1 = 0; b1 < 10; b1++) { const b = take(b1); if (b === 0) { put(b1); continue; }
  for (let p2 = 0; p2 < 10; p2++) { const c = take(p2); if (c === 0) { put(p2); continue; }
  for (let b2 = 0; b2 < 10; b2++) { const d = take(b2); if (d === 0) { put(b2); continue; }
    const w4 = a * b * c * d;
    const ps = (p1 + p2) % 10, bs = (b1 + b2) % 10;
    const finish = (pp: number, bb: number, w: number, b3: boolean, p3c = false) => {
      if (pp > bb) { P.player += w; if (p3c && pp === 8) P.playerThreeCard8 += w; } else if (bb > pp) { P.banker += w; if (b3 && bb === 7) P.bankerThreeCard7 += w; } else P.tie += w;
    };
    if (ps >= 8 || bs >= 8) finish(ps, bs, w4, false);
    else if (ps <= 5) {
      for (let p3 = 0; p3 < 10; p3++) { const e = take(p3); if (e === 0) { put(p3); continue; }
        const pp = (ps + p3) % 10;
        if (bankerDraws(bs, p3)) {
          for (let b3 = 0; b3 < 10; b3++) { const f = take(b3); if (f > 0) finish(pp, (bs + b3) % 10, w4 * e * f, true, true); put(b3); }
        } else finish(pp, bs, w4 * e, false, true);
        put(p3); }
    } else {
      if (bankerDraws(bs, null)) {
        for (let b3 = 0; b3 < 10; b3++) { const f = take(b3); if (f > 0) finish(ps, (bs + b3) % 10, w4 * f, true); put(b3); }
      } else finish(ps, bs, w4, false);
    }
    put(b2); } put(p2); } put(b1); } put(p1); }
  return P;
}
export function exactEdges(decks = 8) {
  const P = exactProbabilities(decks);
  return {
    banker: -(P.banker * 0.95 - P.player),
    player: -(P.player - P.banker),
    tie: -(P.tie * 8 - (1 - P.tie)),
    ezBanker: -((P.banker - P.bankerThreeCard7) - P.player),
    dragon7: -(P.bankerThreeCard7 * 40 - (1 - P.bankerThreeCard7)),
    panda8: -(P.playerThreeCard8 * 25 - (1 - P.playerThreeCard8)),
    probs: P,
  };
}

// ---------------------------------------------------------------- EZ 사이드 베팅
/** 드래곤 7: 뱅커가 세 장 7로 이기면 40 대 1. 판다 8: 플레이어가 세 장 8로 이기면 25 대 1 */
export const isDragon7 = (h: BacHand) => h.result === 'banker' && h.banker.length === 3 && h.bScore === 7;
export const isPanda8 = (h: BacHand) => h.result === 'player' && h.player.length === 3 && h.pScore === 8;
export function settleSide(h: BacHand, side: 'dragon7' | 'panda8', amount: number): number {
  const hit = side === 'dragon7' ? isDragon7(h) : isPanda8(h);
  return hit ? amount * (side === 'dragon7' ? 40 : 25) : -amount;
}

// ---------------------------------------------------------------- 로드 (점수판)
/** 빅 로드 한 칸. ties: 그 칸 뒤에 나온 타이 수 */
export interface RoadCell { col: number; row: number; side: 'player' | 'banker'; ties: number; }
/**
 * 빅 로드: 같은 쪽이 이기면 아래로, 바뀌면 새 줄. 6칸 아래가 막히면 오른쪽으로 꺾는다(드래곤 테일).
 * 첫 판 전에 나온 타이는 맨 앞 칸에 붙인다(leadTies).
 */
export function bigRoad(results: BacResult[], rows = 6): { cells: RoadCell[]; leadTies: number } {
  const cells: RoadCell[] = []; const used = new Set<string>(); let leadTies = 0;
  let startCol = -1; let cur: RoadCell | null = null;
  for (const r of results) {
    if (r === 'tie') { if (cur) cur.ties++; else leadTies++; continue; }
    let col: number, row: number;
    if (!cur || cur.side !== r) {
      startCol++; while (used.has(`${startCol},0`)) startCol++;
      col = startCol; row = 0;
    } else {
      const down = cur.row + 1;
      if (down < rows && !used.has(`${cur.col},${down}`)) { col = cur.col; row = down; }
      else { col = cur.col + 1; row = cur.row; }
    }
    cur = { col, row, side: r, ties: 0 }; cells.push(cur); used.add(`${col},${row}`);
  }
  return { cells, leadTies };
}
/** 지금 이어지는 연속(타이 제외)의 쪽과 길이 */
export function currentStreak(results: BacResult[]): { side: BacResult | null; n: number } {
  let side: BacResult | null = null, n = 0;
  for (let i = results.length - 1; i >= 0; i--) { const r = results[i]; if (r === 'tie') continue; if (side === null) side = r; if (r !== side) break; n++; }
  return { side, n };
}
