import { Rng } from '../core/rng';

/**
 * 75볼 빙고 (라스베이거스 로컬 카지노 방식).
 * 카드: B 1~15, I 16~30, N 31~45(가운데 프리), G 46~60, O 61~75.
 * 세션 단위로 카드 묶음(팩)을 사서 정해진 게임들을 한다. 상금은 대개 고정이라
 * 손님이 많을수록 카드 한 장의 당첨 확률이 줄어든다(같은 시간에 먼저 완성한 사람끼리 나눈다).
 */
export type BingoCard = number[]; // 25칸, 행 우선. 가운데(12)는 0 = 프리
export type Pattern = 'line' | 'corners' | 'x' | 'coverall';
export const LETTERS = 'BINGO';

export function makeCard(rng: Rng): BingoCard {
  const cols: number[][] = [];
  for (let c = 0; c < 5; c++) {
    const pool = Array.from({ length: 15 }, (_, i) => c * 15 + i + 1);
    for (let i = 0; i < 5; i++) { const j = i + rng.int(15 - i); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    cols.push(pool.slice(0, 5));
  }
  const card: BingoCard = [];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) card.push(r === 2 && c === 2 ? 0 : cols[c][r]);
  return card;
}
export function ballName(n: number): string { return `${LETTERS[Math.floor((n - 1) / 15)]}-${n}`; }
export function drawOrder(rng: Rng): number[] {
  const a = Array.from({ length: 75 }, (_, i) => i + 1);
  for (let i = a.length - 1; i > 0; i--) { const j = rng.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const LINES: number[][] = [];
for (let r = 0; r < 5; r++) LINES.push([0, 1, 2, 3, 4].map(c => r * 5 + c));
for (let c = 0; c < 5; c++) LINES.push([0, 1, 2, 3, 4].map(r => r * 5 + c));
LINES.push([0, 6, 12, 18, 24], [4, 8, 12, 16, 20]);
export const PATTERN_CELLS: Record<Exclude<Pattern, 'line'>, number[]> = {
  corners: [0, 4, 20, 24],
  x: [0, 6, 12, 18, 24, 4, 8, 16, 20],
  coverall: Array.from({ length: 25 }, (_, i) => i),
};

/** 이 카드가 패턴을 완성하는 호출 번째(1부터). pos[n] = 공 n이 몇 번째로 나오는지 */
export function completesAt(card: BingoCard, pattern: Pattern, pos: number[]): number {
  const at = (cells: number[]) => Math.max(...cells.map(i => (card[i] === 0 ? 0 : pos[card[i]])));
  if (pattern === 'line') return Math.min(...LINES.map(at));
  return at(PATTERN_CELLS[pattern]);
}
export function positions(order: number[]): number[] { const pos = new Array(76).fill(99); order.forEach((n, i) => { pos[n] = i + 1; }); return pos; }

export interface BingoGame { name: { en: string; ko: string }; pattern: Pattern; prize: number; /** 커버올: 이 호출 안에 완성하면 prize, 아니면 consolation */ within?: number; consolation?: number; }
export interface Session { name: string; price: number; cardsPerGame: number; games: BingoGame[] }

/** 러키 버로 오후 세션: $12 팩 = 게임마다 카드 6장, 10게임 */
export const BURRO_SESSION: Session = {
  name: 'Lucky Burro 1 p.m.', price: 12, cardsPerGame: 6,
  games: [
    ...Array.from({ length: 7 }, (_, i) => ({ name: { en: `Game ${i + 1} · single line`, ko: `${i + 1}게임 · 한 줄` }, pattern: 'line' as Pattern, prize: 40 })),
    { name: { en: 'Game 8 · four corners', ko: '8게임 · 네 귀퉁이' }, pattern: 'corners', prize: 40 },
    { name: { en: 'Game 9 · letter X', ko: '9게임 · X자' }, pattern: 'x', prize: 75 },
    { name: { en: 'Game 10 · coverall', ko: '10게임 · 커버올' }, pattern: 'coverall', prize: 500, within: 52, consolation: 150 },
  ],
};

/**
 * 한 게임: 홀 전체 카드 중 가장 먼저 완성한 카드들이 상금을 나눈다.
 * 반환: 당첨 호출 번째, 승자 카드 번호들, 카드당 상금.
 */
export function playGame(cards: BingoCard[], game: BingoGame, order: number[]): { call: number; winners: number[]; each: number } {
  const pos = positions(order);
  let best = 99; const at = cards.map(c => completesAt(c, game.pattern, pos));
  for (const x of at) if (x < best) best = x;
  const winners = at.map((x, i) => (x === best ? i : -1)).filter(i => i >= 0);
  const prize = game.within !== undefined && best > game.within ? game.consolation ?? 0 : game.prize;
  return { call: best, winners, each: prize / winners.length };
}

/** 세션의 손님 쪽 기대 환수율을 모의실험으로 구한다 (players명이 똑같은 팩을 산다고 가정) */
export function sessionReturn(s: Session, players: number, rng: Rng, sessions = 200): number {
  let paid = 0;
  for (let k = 0; k < sessions; k++) for (const g of s.games) {
    const cards = Array.from({ length: players * s.cardsPerGame }, () => makeCard(rng));
    const r = playGame(cards, g, drawOrder(rng));
    paid += r.each * r.winners.length; // 상금 총액 (커버올 위로금 반영)
  }
  // 총 상금 ÷ 총 판매
  return paid / (sessions * players * s.price);
}
