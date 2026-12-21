import { Card, bjValue, Shoe } from '../core/cards';

export interface BjRules {
  decks: number;
  penetration: number;      // 컷 카드 위치 (0.75 = 75%)
  hitSoft17: boolean;       // H17
  blackjackPays: number;    // 1.5 (3:2) 또는 1.2 (6:5)
  das: boolean;             // 스플릿 후 더블
  maxHands: number;         // 스플릿 최대 핸드 수
  resplitAces: boolean;
  hitSplitAces: boolean;
  surrender: 'none' | 'late';
  peek: boolean;            // 딜러가 블랙잭 확인
}
/** 실버 랜턴 기본 규칙 */
export const LANTERN_RULES: BjRules = { decks: 6, penetration: 0.75, hitSoft17: false, blackjackPays: 1.5, das: true, maxHands: 4, resplitAces: false, hitSplitAces: false, surrender: 'none', peek: true };
/** 스트립 중저가 6:5 테이블 */
export const SIX_FIVE_RULES: BjRules = { ...LANTERN_RULES, hitSoft17: true, blackjackPays: 1.2 };

export interface HandTotal { total: number; soft: boolean; }
export function handTotal(cards: Card[]): HandTotal {
  let t = 0, aces = 0;
  for (const c of cards) { const v = bjValue(c); t += v; if (v === 11) aces++; }
  while (t > 21 && aces > 0) { t -= 10; aces--; }
  return { total: t, soft: aces > 0 };
}
export const isBlackjack = (cards: Card[]) => cards.length === 2 && handTotal(cards).total === 21;

export type Action = 'hit' | 'stand' | 'double' | 'split' | 'surrender';

// ------------------------------------------------------------
// 기본 전략: 무한 덱 기대값으로 계산 (6~8덱 표와 거의 같다)
// ------------------------------------------------------------
const VALS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const PV = (v: number) => (v === 10 ? 4 / 13 : 1 / 13);

/** 딜러 최종 결과 분포 [17,18,19,20,21,버스트], 업카드 u, 피크 후 블랙잭 아님 조건 */
export function dealerDist(u: number, rules: Pick<BjRules, 'hitSoft17' | 'peek'>): number[] {
  const memo = new Map<string, number[]>();
  const play = (t: number, soft: boolean): number[] => {
    const key = t + (soft ? 's' : 'h');
    const m = memo.get(key); if (m) return m;
    let res: number[];
    if (t > 21) res = [0, 0, 0, 0, 0, 1];
    else if (t >= 18 || (t === 17 && (!soft || !rules.hitSoft17))) { res = [0, 0, 0, 0, 0, 0]; res[t - 17] = 1; }
    else {
      res = [0, 0, 0, 0, 0, 0];
      for (const v of VALS) { const [nt, ns] = add(t, soft, v); const r = play(nt, ns); for (let i = 0; i < 6; i++) res[i] += PV(v) * r[i]; }
    }
    memo.set(key, res); return res;
  };
  // 홀 카드: 피크했다면 블랙잭이 되는 카드를 뺀다
  const res = [0, 0, 0, 0, 0, 0]; let norm = 0;
  for (const v of VALS) {
    if (rules.peek && ((u === 11 && v === 10) || (u === 10 && v === 11))) continue;
    norm += PV(v);
    const [t, s] = add(u, u === 11, v);
    const r = play(t, s); for (let i = 0; i < 6; i++) res[i] += PV(v) * r[i];
  }
  return res.map(x => x / norm);
}
/** (합계, 소프트 여부)에 카드 값 v(에이스=11)를 더한다. 소프트 = 11로 센 에이스가 있음 */
function add(t: number, soft: boolean, v: number): [number, boolean] {
  if (v === 11) {
    if (t + 11 <= 21) return [t + 11, true];
    const nt = t + 1;
    return nt > 21 && soft ? [nt - 10, false] : [nt, soft];
  }
  const nt = t + v;
  return nt > 21 && soft ? [nt - 10, false] : [nt, soft];
}

export interface StrategyTables {
  rules: BjRules;
  /** EV[up] 계산용 함수 */
  ev(up: number, t: number, soft: boolean, action: 'stand' | 'hit' | 'double'): number;
  splitEv(up: number, pairVal: number): number;
}

export function buildStrategy(rules: BjRules): StrategyTables {
  const dd: Record<number, number[]> = {};
  for (const u of VALS) dd[u] = dealerDist(u, rules);
  const standEv = (u: number, t: number) => {
    if (t > 21) return -1;
    const d = dd[u]; let ev = d[5];
    for (let i = 0; i < 5; i++) { const dt = 17 + i; ev += dt < t ? d[i] : dt > t ? -d[i] : 0; }
    if (t < 17) ev = d[5] - (1 - d[5]);
    return ev;
  };
  const hsMemo = new Map<string, number>();
  const bestHS = (u: number, t: number, soft: boolean): number => {
    if (t > 21) return -1;
    const k = `${u}|${t}|${soft}`; const m = hsMemo.get(k); if (m !== undefined) return m;
    const st = standEv(u, t);
    const ht = t === 21 ? -Infinity : hitEv(u, t, soft);
    const r = Math.max(st, ht); hsMemo.set(k, r); return r;
  };
  const hitEv = (u: number, t: number, soft: boolean) => { let e = 0; for (const v of VALS) { const [nt, ns] = add(t, soft, v); e += PV(v) * bestHS(u, nt, ns); } return e; };
  const dblEv = (u: number, t: number, soft: boolean) => { let e = 0; for (const v of VALS) { const [nt] = add(t, soft, v); e += PV(v) * 2 * standEv(u, nt); } return e; };
  /** 스플릿한 한 손의 기대값 (재스플릿 효과는 무시: 결정에는 영향이 작다) */
  const oneSplitHand = (u: number, x: number) => {
    let e = 0;
    for (const v of VALS) {
      const [t, s] = add(x, x === 11, v);
      if (x === 11 && !rules.hitSplitAces) { e += PV(v) * standEv(u, t); continue; }
      const opts = [standEv(u, t), hitEv(u, t, s)];
      if (rules.das) opts.push(dblEv(u, t, s));
      e += PV(v) * Math.max(...opts);
    }
    return e;
  };
  return {
    rules,
    ev: (u, t, soft, a) => a === 'stand' ? standEv(u, t) : a === 'hit' ? hitEv(u, t, soft) : dblEv(u, t, soft),
    splitEv: (u, x) => 2 * oneSplitHand(u, x),
  };
}

export interface DecisionContext { cards: Card[]; up: Card; canDouble: boolean; canSplit: boolean; canSurrender: boolean; }
/** 기대값이 가장 큰 행동 */
export function bestAction(S: StrategyTables, ctx: DecisionContext): Action {
  const u = bjValue(ctx.up);
  const { total, soft } = handTotal(ctx.cards);
  let best: Action = 'stand'; let bestEv = S.ev(u, total, soft, 'stand');
  const consider = (a: Action, e: number) => { if (e > bestEv + 1e-12) { best = a; bestEv = e; } };
  if (total < 21) consider('hit', S.ev(u, total, soft, 'hit'));
  if (ctx.canDouble) consider('double', S.ev(u, total, soft, 'double'));
  if (ctx.canSplit) consider('split', S.splitEv(u, bjValue(ctx.cards[0])));
  if (ctx.canSurrender) consider('surrender', -0.5);
  // 무한 덱 계산과 4~8덱 공식 전략표가 다른 칸: A,2 대 5는 더블 (덱 구성 효과)
  if (S.rules.decks >= 4 && ctx.canDouble && soft && total === 13 && ctx.cards.length === 2 && u === 5 && (best as Action) === 'hit') best = 'double';
  return best;
}

/** 사람이 읽는 기본 전략표 (첫 두 장 기준) */
export function strategyChart(S: StrategyTables) {
  const ups = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  const code = (cards: number[], canSplit: boolean) => ups.map(u => {
    const fake = (v: number) => (v === 11 ? 12 : v === 10 ? 8 : v - 2); // 해당 값의 카드 하나
    const a = bestAction(S, { cards: cards.map(fake), up: fake(u), canDouble: true, canSplit, canSurrender: S.rules.surrender === 'late' });
    if (a === 'double') { const noD = bestAction(S, { cards: cards.map(fake), up: fake(u), canDouble: false, canSplit: false, canSurrender: false }); return noD === 'stand' ? 'Ds' : 'D'; }
    if (a === 'surrender') return 'R';
    return a === 'hit' ? 'H' : a === 'stand' ? 'S' : 'P';
  });
  const hard: Record<number, string[]> = {}; for (let t = 5; t <= 17; t++) hard[t] = code(t <= 11 ? [2, t - 2] : [10, t - 10], false);
  const soft: Record<number, string[]> = {}; for (let o = 2; o <= 9; o++) soft[13 + o - 2] = code([11, o], false);
  const pairs: Record<string, string[]> = {}; for (const v of [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) pairs[v === 11 ? 'A' : String(v)] = code([v, v], true);
  return { ups: ups.map(u => (u === 11 ? 'A' : String(u))), hard, soft, pairs };
}

// ------------------------------------------------------------
// 한 판 진행 엔진
// ------------------------------------------------------------
export type Decider = (ctx: DecisionContext) => Action;
export interface RoundLog { player: Card[][]; dealer: Card[]; net: number; }

export function playRound(shoe: Shoe, rules: BjRules, decide: Decider, bet = 1): RoundLog {
  const p = [shoe.draw()], d = [shoe.draw()]; p.push(shoe.draw()); d.push(shoe.draw());
  const up = d[0];
  const upV = bjValue(up);
  const dealerBj = isBlackjack(d);
  const playerBj = isBlackjack(p);
  if (rules.peek && (upV === 11 || upV === 10) && dealerBj) return { player: [p], dealer: d, net: playerBj ? 0 : -bet };
  if (playerBj) return { player: [p], dealer: d, net: dealerBj ? 0 : bet * rules.blackjackPays };

  interface H { cards: Card[]; bet: number; done: boolean; fromSplit: boolean; surrendered?: boolean; }
  const hands: H[] = [{ cards: p, bet, done: false, fromSplit: false }];
  for (let i = 0; i < hands.length; i++) {
    const h = hands[i];
    const splitAces = h.fromSplit && bjValue(h.cards[0]) === 11;
    while (!h.done) {
      if (h.cards.length === 1) h.cards.push(shoe.draw());
      const { total } = handTotal(h.cards);
      if (total >= 21) { h.done = true; break; }
      const two = h.cards.length === 2;
      const isPair = two && bjValue(h.cards[0]) === bjValue(h.cards[1]);
      const canSplit = isPair && hands.length < rules.maxHands && (!splitAces || rules.resplitAces);
      if (splitAces && !rules.hitSplitAces && !canSplit) { h.done = true; break; }
      const a = decide({ cards: h.cards, up, canDouble: two && (!h.fromSplit || rules.das) && !splitAces, canSplit, canSurrender: two && !h.fromSplit && hands.length === 1 && rules.surrender === 'late' });
      if (a === 'stand') h.done = true;
      else if (a === 'hit') h.cards.push(shoe.draw());
      else if (a === 'double') { h.bet *= 2; h.cards.push(shoe.draw()); h.done = true; }
      else if (a === 'surrender') { h.surrendered = true; h.done = true; }
      else if (a === 'split') {
        const second = h.cards.pop()!;
        h.fromSplit = true;
        hands.splice(i + 1, 0, { cards: [second], bet: h.bet, done: false, fromSplit: true });
        h.cards.push(shoe.draw());
        if (bjValue(h.cards[0]) === 11 && !rules.hitSplitAces) {
          const again = bjValue(h.cards[1]) === 11 && rules.resplitAces && hands.length < rules.maxHands;
          if (!again) h.done = true;
        }
      }
    }
  }
  const live = hands.some(h => !h.surrendered && handTotal(h.cards).total <= 21);
  if (live) {
    while (true) {
      const { total, soft } = handTotal(d);
      if (total > 17 || (total === 17 && !(soft && rules.hitSoft17))) break;
      d.push(shoe.draw());
    }
  }
  const dt = handTotal(d).total;
  let net = 0;
  for (const h of hands) {
    if (h.surrendered) { net -= h.bet / 2; continue; }
    const t = handTotal(h.cards).total;
    if (t > 21) net -= h.bet;
    else if (dealerBj) net -= h.bet; // 피크 없는 규칙에서만 도달
    else if (dt > 21 || t > dt) net += h.bet;
    else if (t < dt) net -= h.bet;
  }
  return { player: hands.map(h => h.cards), dealer: d, net };
}
