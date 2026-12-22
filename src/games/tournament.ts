// 블랙잭 토너먼트 테이블과 하이로 카운팅.
// 토너먼트: 모두 같은 토너먼트 칩으로 시작하고(현금 가치 없음), 정해진 판 수가 끝나면 칩 순위로 올라간다.
// 베팅 순서는 퍽이 판마다 시계 방향(왼쪽)으로 한 자리씩 옮긴다. 마지막 판에는 올인을 허용한다.
// 게임 규칙은 아우렐리안 플로어와 같은 6덱 3:2 H17 DAS, 딜러 피크. 스플릿은 한 번(두 손까지), 인슈어런스는 이 대회에서 받지 않는다.
// 손님이 아니라 같은 테이블의 다른 선수와 겨루므로, 결과는 같은 딜러 패를 상대해 서로 같이 움직인다(상관).
import { Card, bjValue, Shoe } from '../core/cards';
import type { Rng } from '../core/rng';
import OUTCOMES from './tourney_outcomes.json';
import { Action, BjRules, bestAction, buildStrategy, handTotal, HandResult, isBlackjack, LANTERN_RULES, StrategyTables } from './blackjack';

export interface TourneyRules {
  start: number; min: number; max: number; hands: number;
  /** 올라가는 자리 수 */
  advance: number;
  /** 마지막 판에 칩 전부를 걸 수 있다 */
  lastAllIn: boolean;
  bj: BjRules;
}
export const QUALIFIER: TourneyRules = { start: 1000, min: 25, max: 500, hands: 15, advance: 2, lastAllIn: true, bj: { ...LANTERN_RULES, hitSoft17: true, maxHands: 2 } };
export const FINAL_TABLE: TourneyRules = { start: 10000, min: 100, max: 5000, hands: 15, advance: 2, lastAllIn: true, bj: { ...LANTERN_RULES, hitSoft17: true, maxHands: 2 } };

export type Style = 'careful' | 'steady' | 'bold';
export interface TPlayer { name: string; chips: number; human: boolean; style: Style; out: boolean; }
export interface THand { cards: Card[]; bet: number; doubled: boolean; done: boolean; fromSplit: boolean; result?: HandResult; net?: number; }
export type TPhase = 'bet' | 'play' | 'settled' | 'over';

const round25 = (x: number, step: number) => Math.round(x / step) * step;

export class TourneyTable {
  players: TPlayer[];
  /** 지금 판 번호 (0부터) */
  hand = 0;
  /** 이번 판에 먼저 거는 자리 */
  puck = 0;
  phase: TPhase = 'bet';
  bets: number[];
  hands: THand[][];
  dealer: Card[] = [];
  holeRevealed = false;
  /** 베팅 차례: 베팅 순서 안의 위치 */
  betTurn = 0;
  /** 플레이 차례: 자리와 손 */
  seat = 0; sub = 0;
  private shoe: Shoe;
  private S: StrategyTables;

  constructor(public readonly R: TourneyRules, names: { name: string; human?: boolean; style?: Style }[], private rng: Rng, puck = 0) {
    this.players = names.map(n => ({ name: n.name, chips: R.start, human: !!n.human, style: n.style ?? 'steady', out: false }));
    this.bets = this.players.map(() => 0);
    this.hands = this.players.map(() => []);
    this.shoe = new Shoe(R.bj.decks, R.bj.penetration, rng);
    this.S = buildStrategy(R.bj);
    this.puck = puck;
    // 동점 처리: 자리에 앉을 때 한 사람씩 카드 한 장을 뽑아 둔다 (높은 카드가 위). 칩이 같으면 이 순서
    const deck = Array.from({ length: 52 }, (_, c) => c); for (let k = 51; k > 0; k--) { const j = rng.int(k + 1); [deck[k], deck[j]] = [deck[j], deck[k]]; }
    const ranks = this.players.map((_, k) => ({ k, c: deck[k] })); ranks.sort((a, b) => b.c - a.c); // c = 숫자×4 + 무늬 (♣<♦<♥<♠)
    this.tieCard = this.players.map(() => 0); ranks.forEach((r, n) => { this.tieCard[r.k] = 52 - n; this.tieDraw[r.k] = r.c; });
  }
  /** 동점 순위 (클수록 위) */
  tieCard: number[] = [];
  /** 뽑은 카드 (0~51) */
  tieDraw: number[] = [];

  get lastHand() { return this.hand === this.R.hands - 1; }
  get handsLeft() { return this.R.hands - this.hand; }
  live(i: number) { return !this.players[i].out; }

  /** 베팅 순서: 퍽 자리부터 왼쪽으로, 탈락자는 뺀다 */
  order(): number[] {
    const n = this.players.length; const o: number[] = [];
    for (let k = 0; k < n; k++) { const i = (this.puck + k) % n; if (this.live(i)) o.push(i); }
    return o;
  }
  get bettor(): number | null { const o = this.order(); return this.phase === 'bet' && this.betTurn < o.length ? o[this.betTurn] : null; }
  minBet(i: number) { return Math.min(this.R.min, this.players[i].chips); }
  maxBet(i: number) { const c = this.players[i].chips; return this.lastHand && this.R.lastAllIn ? c : Math.min(this.R.max, c); }

  /** 차례인 사람의 베팅. 사람 차례가 오면 멈춘다 */
  placeBet(amount: number) {
    const i = this.bettor; if (i === null) throw new Error('no bettor');
    const a = Math.max(this.minBet(i), Math.min(this.maxBet(i), Math.round(amount)));
    this.bets[i] = a; this.betTurn++;
    this.runAiBets();
  }
  /** AI 차례면 계속 건다. 모두 걸면 카드를 돌린다 */
  runAiBets() {
    while (this.phase === 'bet') {
      const i = this.bettor;
      if (i === null) { this.deal(); return; }
      if (this.players[i].human) return;
      this.bets[i] = aiBet(this, i, this.rng);
      this.betTurn++;
    }
  }

  private deal() {
    if (this.shoe.needsShuffle) this.shoe.reshuffle();
    this.holeRevealed = false;
    for (let i = 0; i < this.players.length; i++) this.hands[i] = this.live(i) ? [{ cards: [], bet: this.bets[i], doubled: false, done: false, fromSplit: false }] : [];
    for (let r = 0; r < 2; r++) {
      for (let i = 0; i < this.players.length; i++) if (this.live(i)) this.hands[i][0].cards.push(this.shoe.draw());
      this.dealer.push(this.shoe.draw());
    }
    this.phase = 'play';
    const dbj = isBlackjack(this.dealer);
    const upV = bjValue(this.dealer[0]);
    for (let i = 0; i < this.players.length; i++) for (const h of this.hands[i]) {
      if (isBlackjack(h.cards) || (dbj && (upV === 10 || upV === 11))) h.done = true;
    }
    if (dbj && (upV === 10 || upV === 11)) { this.finish(); return; }
    this.seat = 0; this.sub = 0;
    this.advance();
  }

  /** 차례인 손 (사람) */
  get current(): THand | null { return this.phase === 'play' ? this.hands[this.seat]?.[this.sub] ?? null : null; }
  /** 칩 중 아직 걸지 않은 몫: 더블·스플릿에 쓸 수 있다 */
  free(i: number) { return this.players[i].chips - this.hands[i].reduce((s, h) => s + h.bet, 0); }

  legal(): Action[] {
    const h = this.current; if (!h) return [];
    const a: Action[] = ['hit', 'stand'];
    const two = h.cards.length === 2;
    const sa = h.fromSplit && bjValue(h.cards[0]) === 11;
    if (two && !sa && (!h.fromSplit || this.R.bj.das) && this.free(this.seat) >= h.bet) a.push('double');
    if (two && bjValue(h.cards[0]) === bjValue(h.cards[1]) && this.hands[this.seat].length < this.R.bj.maxHands && this.free(this.seat) >= h.bet) a.push('split');
    return a;
  }

  /** 기본 전략이 권하는 행동 (가진 칩으로 할 수 없으면 히트·스탠드로 바꾼다) */
  advice(): Action {
    const h = this.current!; const L = this.legal();
    let a = bestAction(this.S, { cards: h.cards, up: this.dealer[0], canDouble: L.includes('double'), canSplit: L.includes('split'), canSurrender: false });
    if (!L.includes(a)) a = handTotal(h.cards).total >= 17 ? 'stand' : 'hit';
    return a;
  }

  act(a: Action) {
    const h = this.current; if (!h) throw new Error('no hand');
    if (!this.legal().includes(a)) throw new Error('illegal ' + a);
    if (a === 'stand') h.done = true;
    else if (a === 'hit') h.cards.push(this.shoe.draw());
    else if (a === 'double') { h.bet *= 2; h.doubled = true; h.cards.push(this.shoe.draw()); h.done = true; }
    else if (a === 'split') {
      const second = h.cards.pop()!; h.fromSplit = true; h.cards.push(this.shoe.draw());
      this.hands[this.seat].splice(this.sub + 1, 0, { cards: [second, this.shoe.draw()], bet: h.bet, doubled: false, done: false, fromSplit: true });
      if (bjValue(second) === 11) { h.done = true; this.hands[this.seat][this.sub + 1].done = true; } // 스플릿 에이스는 한 장씩
    }
    this.advance();
  }

  /** 끝난 손은 넘기고, AI 손은 기본 전략으로 친다. 사람 손이면 멈춘다 */
  private advance() {
    while (this.phase === 'play') {
      if (this.seat >= this.players.length) { this.finish(); return; }
      const hs = this.hands[this.seat];
      if (!hs.length || this.sub >= hs.length) { this.seat++; this.sub = 0; continue; }
      const h = hs[this.sub];
      if (!h.done && handTotal(h.cards).total >= 21) h.done = true;
      if (h.done) { this.sub++; continue; }
      if (this.players[this.seat].human) return;
      this.act(this.advice());
      return; // act가 다시 advance를 부른다
    }
  }

  private finish() {
    this.holeRevealed = true;
    const d = this.dealer; const r = this.R.bj;
    const dbj = isBlackjack(d);
    const live = this.hands.some(hs => hs.some(h => handTotal(h.cards).total <= 21 && !(isBlackjack(h.cards) && !h.fromSplit)));
    if (live && !dbj) {
      while (true) { const { total, soft } = handTotal(d); if (total > 17 || (total === 17 && !(soft && r.hitSoft17))) break; d.push(this.shoe.draw()); }
    }
    const dt = handTotal(d).total;
    for (let i = 0; i < this.players.length; i++) {
      let net = 0;
      for (const h of this.hands[i]) {
        const t = handTotal(h.cards).total; const pbj = isBlackjack(h.cards) && !h.fromSplit;
        if (pbj && !dbj) { h.result = 'blackjack'; h.net = h.bet * r.blackjackPays; }
        else if (pbj && dbj) { h.result = 'push'; h.net = 0; }
        else if (dbj) { h.result = 'lose'; h.net = -h.bet; }
        else if (t > 21) { h.result = 'bust'; h.net = -h.bet; }
        else if (dt > 21 || t > dt) { h.result = 'win'; h.net = h.bet; }
        else if (t < dt) { h.result = 'lose'; h.net = -h.bet; }
        else { h.result = 'push'; h.net = 0; }
        net += h.net;
      }
      this.players[i].chips = Math.round((this.players[i].chips + net) * 100) / 100;
    }
    this.phase = 'settled';
  }

  /** 정산 다음: 탈락 처리, 퍽 이동, 다음 판 */
  next() {
    if (this.phase !== 'settled') throw new Error('not settled');
    for (const p of this.players) if (p.chips < this.R.min) p.out = true;
    this.hand++;
    this.dealer = []; this.hands = this.players.map(() => []); this.bets = this.players.map(() => 0); this.betTurn = 0;
    if (this.hand >= this.R.hands || this.players.every(p => p.out)) { this.phase = 'over'; return; }
    const n = this.players.length;
    do { this.puck = (this.puck + 1) % n; } while (this.players[this.puck].out);
    this.phase = 'bet';
    this.runAiBets();
  }

  /** 칩 순위 (같으면 자리 번호 순) */
  standings(): number[] {
    return this.players.map((_, i) => i).sort((a, b) => this.players[b].chips - this.players[a].chips || this.tieCard[b] - this.tieCard[a]);
  }
  rankOf(i: number) { return this.standings().indexOf(i) + 1; }
}

/**
 * AI 베팅. 초반에는 성격대로, 마지막 세 판은 순위를 보고 건다:
 * 올라가는 자리 안이면 바로 아래 사람이 최대로 이겨도 따라오지 못하게 덮고, 밖이면 넘어설 만큼 건다.
 */
export function aiBet(t: TourneyTable, i: number, rng: Rng): number {
  const R = t.R; const me = t.players[i];
  const step = R.min;
  const clamp = (x: number) => Math.max(t.minBet(i), Math.min(t.maxBet(i), round25(x, step)));
  // 초반: 대회 선수들은 작게 걸고 버틴다 (크게 걸면 운에 판돈을 맡기는 것). 자리 싸움은 마지막 다섯 판부터
  // 자리 싸움을 시작하는 판: 신중한 사람은 마지막 5판, 보통은 7판, 대담한 사람은 8판부터
  if (t.handsLeft > (me.style === 'careful' ? 5 : me.style === 'bold' ? 8 : 7)) {
    const frac = me.style === 'careful' ? 0.025 : me.style === 'bold' ? 0.08 : 0.04;
    return clamp(me.chips * frac * (0.7 + 0.6 * rng.next()));
  }
  // 사람다운 실수: 신중한 사람은 마지막 판에 겁먹고 덜 걸고, 대담한 사람은 두세 판 일찍 전부 건다
  if (t.lastHand && me.style === 'careful' && rng.next() < 0.4) return clamp(R.min);
  if (!t.lastHand && t.handsLeft <= 3 && me.style === 'bold' && rng.next() < 0.5) return clamp(t.maxBet(i));
  const others = t.players.map((p, k) => ({ k, c: p.chips })).filter(o => o.k !== i && !t.players[o.k].out).sort((a, b) => b.c - a.c);
  const above = others.filter(o => o.c > me.chips);
  const rank = above.length + 1;
  const maxOf = (k: number) => t.lastHand && R.lastAllIn ? t.players[k].chips : Math.min(R.max, t.players[k].chips);
  if (rank <= R.advance) {
    // 바로 아래 사람
    const below = others.filter(o => o.c <= me.chips)[0];
    if (!below) return clamp(R.min);
    // 마지막 판: 아래 사람이 이미 걸었으면 그 베팅을 본다 (그 사람이 이겼을 때를 덮을 만큼, 덮을 필요가 없으면 최소)
    const placed = t.order().slice(0, t.betTurn);
    const belowBet = placed.includes(below.k) ? t.bets[below.k] : null;
    const threat = below.c + (belowBet ?? maxOf(below.k)) - me.chips;
    if (t.lastHand && belowBet !== null && me.style !== 'bold') {
      if (me.chips - t.minBet(i) >= below.c + belowBet) return clamp(R.min); // 내가 져도 그 사람 최선보다 위
      return clamp(threat + step);
    }
    if (t.lastHand) return threat <= 0 ? clamp(R.min) : clamp(threat + step);
    // 앞서 있으면 지킨다: 아래 사람이 최대로 걸어도 못 따라오면 최소, 아니면 위협의 3분의 1만
    return threat <= 0 ? clamp(R.min) : clamp(Math.min(me.chips * 0.1, Math.max(R.min, threat / 3)));
  }
  // 넘어서야 할 사람: 마지막으로 올라가는 자리
  const target = others[R.advance - 1] ?? others[0];
  const need = target.c - me.chips + step;
  // 마지막 판: 넘어야 할 사람이 이미 걸었으면 그 베팅을 본다 (그 사람이 이겨도 넘을 만큼, 안 되면 그 사람이 질 때 넘을 만큼)
  const placedT = t.order().slice(0, t.betTurn);
  if (t.lastHand && placedT.includes(target.k) && me.style !== 'bold') {
    const tb = t.bets[target.k];
    const beatWin = target.c + tb - me.chips + step;
    if (beatWin <= t.maxBet(i)) return clamp(beatWin);
    return clamp(Math.max(R.min, target.c - tb - me.chips + step));
  }
  if (t.lastHand) return clamp(Math.max(need, me.chips));
  // 뒤처져 있으면 남은 판에 나눠서 따라잡는다 (한 판에 몰지 않는다)
  return clamp(Math.max(R.min, need / t.handsLeft * (me.style === 'bold' ? 1.3 : 1)));
}

/**
 * 마지막 판 베팅 채점 (7부 숙제의 기준). 올라가는 자리 밖이면: 이기면 컷 라인의 사람을 넘을 만큼 걸었나.
 * 안이면: 바로 아래 사람이 최대로 걸어 이겨도 내가 이기면 위에 남을 만큼 걸었나 (이미 못 따라오면 크게 걸 필요가 없다).
 */
/**
 * 마지막 판 조언 (코치와 채점이 같은 함수를 쓴다): 테이블 전체를 놓고 몇백 번 끝을 그려 본다.
 * - 이미 건 사람의 베팅은 그대로, 내 뒤에 걸 사람은 이 게임의 AI가 실제로 하는 대로(aiBet) 건다
 * - 결과는 실제 엔진으로 미리 뽑은 표(tools/gen_tourney_table.ts)에서 한 줄씩: 여섯 자리가 같은 딜러를 상대한 결과, 푸시·블랙잭 3:2·더블·스플릿 포함.
 *   올인한 사람은 더블·스플릿할 칩이 없으니 ±2배 이상은 ±1배로
 * - 후보 베팅마다 같은 난수를 써서 비교한다. 가장 좋은 베팅에서 3%p 안이면 정답
 */
export interface LastAdvice { kind: 'none' | 'min' | 'max' | 'bet'; bet: number; p: number; pMin: number; best: number }
const ROWS: string = (OUTCOMES as { rows: string }).rows; const NROWS = Math.floor(ROWS.length / 6);
const mult = (row: number, seat: number) => (ROWS.charCodeAt(row * 6 + (seat % 6)) - 97 - 8) / 2;
export function lastHandOdds(t: TourneyTable, i: number, bets: number[], trials = 2000): number[] {
  const R = t.R; const order = t.order(); const after = order.slice(t.betTurn + 1).filter(k => k !== i);
  const saved = [...t.bets];
  const res = bets.map(() => 0);
  // 결정적 난수 (같은 상황이면 코치와 채점이 같은 답)
  let seed = 0x9e3779b9 ^ Math.round(t.players.reduce((a, p, k) => a + p.chips * (k + 1), 0)) ^ (t.betTurn << 8);
  const rnd = () => { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; };
  const rng = { next: rnd, int: (n: number) => Math.floor(rnd() * n) } as unknown as Rng;
  for (let n = 0; n < trials; n++) {
    // 뒤에 걸 사람들의 베팅 (내 베팅을 보지 않는다: 이 게임의 AI처럼)
    const theirs: Record<number, number> = {};
    for (const k of after) { t.bets[k] = 0; theirs[k] = aiBet(t, k, rng); t.bets[k] = theirs[k]; }
    const row = Math.floor(rnd() * NROWS);
    bets.forEach((b, bi) => {
      const fin = t.players.map((p, k) => { if (p.out) return -1; const bet = k === i ? b : after.includes(k) ? theirs[k] : saved[k]; let m = mult(row, k); if (bet * 2 > p.chips && Math.abs(m) >= 2) m = Math.sign(m); return p.chips + bet * m; });
      // 같으면 자리에 앉을 때 뽑은 카드가 높은 쪽이 위 (standings와 같은 규칙)
      const above = fin.filter((c, k) => k !== i && (c > fin[i] + 1e-9 || (Math.abs(c - fin[i]) < 1e-9 && t.tieCard[k] > t.tieCard[i]))).length;
      if (above < R.advance) res[bi]++;
    });
    for (const k of after) t.bets[k] = saved[k];
  }
  return res.map(x => x / trials);
}
function candidates(t: TourneyTable, i: number, extra: number[] = []): number[] {
  const lo = t.minBet(i), hi = t.maxBet(i), step = t.R.min;
  const c = new Set<number>([lo, hi, ...extra.filter(b => b >= lo && b <= hi)]);
  for (let k = 1; k < 12; k++) c.add(Math.max(lo, Math.min(hi, Math.round((lo + (hi - lo) * k / 12) / step) * step)));
  // 상대들을 이겼을 때·졌을 때 넘는 경계 금액
  const mine = t.players[i].chips;
  for (const p of t.players) if (p !== t.players[i] && !p.out) for (const d of [p.chips - mine, p.chips - mine + Math.min(p.chips, t.R.lastAllIn ? p.chips : t.R.max), mine - p.chips]) {
    const b = Math.ceil((Math.abs(d) + 1) / step) * step; if (b >= lo && b <= hi) c.add(b);
  }
  return [...c].sort((a, b) => a - b);
}
export function lastBetAdvice(t: TourneyTable, i: number): LastAdvice {
  if (!t.lastHand) return { kind: 'none', bet: t.minBet(i), p: 0, pMin: 0, best: 0 };
  const cands = candidates(t, i); const ps = lastHandOdds(t, i, cands);
  let bi = 0; ps.forEach((p, k) => { if (p > ps[bi] + 1e-9) bi = k; });
  // 거의 같으면 작은 쪽 (칩을 덜 건다)
  const bet = cands[ps.findIndex(p => p >= ps[bi] - 0.005)];
  const p = ps[cands.indexOf(bet)];
  return { kind: bet === t.minBet(i) ? 'min' : bet === t.maxBet(i) ? 'max' : 'bet', bet, p, pMin: ps[0], best: ps[bi] };
}
export function lastBetOk(t: TourneyTable, i: number, bet: number): boolean {
  if (!t.lastHand) return true;
  const a = lastBetAdvice(t, i);
  const [mine] = lastHandOdds(t, i, [bet]);
  return mine >= a.best - 0.03;
}

// ---------------------------------------------------------------- 하이로 카운팅
/** 하이로 값: 2~6 +1, 7~9 0, 10·그림·A −1 */
export function hiLo(c: Card): number { const v = bjValue(c); return v <= 6 ? 1 : v >= 10 ? -1 : 0; }
export const runningCount = (cards: Card[], start = 0) => cards.reduce((s, c) => s + hiLo(c), start);
/** 트루 카운트 = 러닝 카운트 ÷ 남은 덱 수 */
export const trueCount = (running: number, decksLeft: number) => running / decksLeft;
/** 기본 전략 플레이어의 대략적인 엣지: 시작 −0.5%, 트루 카운트 1점마다 +0.5% */
export const approxEdge = (tc: number, base = -0.005) => base + 0.005 * tc;

// ---------------------------------------------------------------- 마지막 판 판단
/**
 * 상대 한 명을 넘어야(또는 지켜야) 하는 마지막 판. 같은 딜러를 상대하니 결과가 같이 움직인다.
 * 모델: 둘 다 이김 / 둘 다 짐이 각각 40%, 엇갈림이 각각 10% (푸시는 무시). 대략적인 값이지만 순서는 바뀌지 않는다.
 */
export const CORR = { WW: 0.4, LL: 0.4, WL: 0.1, LW: 0.1 };
export function finishAbove(me: number, myBet: number, rival: number, rivalBet: number, tieWins = false) {
  const cmp = (a: number, b: number) => (tieWins ? a >= b : a > b);
  const o = {
    WW: cmp(me + myBet, rival + rivalBet), LL: cmp(me - myBet, rival - rivalBet),
    WL: cmp(me + myBet, rival - rivalBet), LW: cmp(me - myBet, rival + rivalBet),
  };
  return { outcomes: o, p: (o.WW ? CORR.WW : 0) + (o.LL ? CORR.LL : 0) + (o.WL ? CORR.WL : 0) + (o.LW ? CORR.LW : 0) };
}
