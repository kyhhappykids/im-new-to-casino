import { Card, bjValue, rankOf, Shoe, suitOf } from '../core/cards';
import { buildVariantStrategy } from './bjvariants';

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
  /** 변형: 스패니시 21(10 없는 덱·보너스·플레이어 21 승리·아무 때나 더블), 프리 벳(공짜 더블·스플릿, 딜러 22 푸시) */
  variant?: 'spanish21' | 'freebet';
  /** 연속 셔플 기계: 판마다 카드가 돌아가서 슈가 줄지 않는다 */
  csm?: boolean;
  /** 스패니시 21: 더블한 뒤 더블한 만큼 돌려받고 원래 베팅을 포기하는 “더블 다운 레스큐” */
  rescue?: boolean;
  /** 스패니시 21: 더블한 손에 한 번 더 (리더블). 최대 더블 횟수 */
  maxDoubles?: number;
}
/** 실버 랜턴 기본 규칙 */
export const LANTERN_RULES: BjRules = { decks: 6, penetration: 0.75, hitSoft17: false, blackjackPays: 1.5, das: true, maxHands: 4, resplitAces: false, hitSplitAces: false, surrender: 'none', peek: true };
/** 스트립 중저가 6:5 테이블 */
export const SIX_FIVE_RULES: BjRules = { ...LANTERN_RULES, hitSoft17: true, blackjackPays: 1.2 };
/** 파라다이스 풀사이드: 6덱 6:5 H17, 연속 셔플 기계 */
export const POOL_RULES: BjRules = { ...SIX_FIVE_RULES, csm: true };
/** 파라다이스 스패니시 21: 6덱(48장) H17, 3:2, 늦은 항복, 에이스 재스플릿·스플릿 에이스 히트·더블, 리더블(최대 세 번), 더블다운 레스큐 */
export const SPANISH21_RULES: BjRules = { ...LANTERN_RULES, hitSoft17: true, resplitAces: true, hitSplitAces: true, surrender: 'late', variant: 'spanish21', rescue: true, maxDoubles: 3 }; // 리더블 최대 3번, 더블다운 레스큐
/** 파라다이스 프리 벳: 6덱 H17, 3:2, 하드 9~11 공짜 더블, 10 빼고 공짜 스플릿, 딜러 22 푸시 */
export const FREEBET_RULES: BjRules = { ...LANTERN_RULES, hitSoft17: true, variant: 'freebet' };
export const makeShoe = (r: BjRules, rng: import('../core/rng').Rng) => new Shoe(r.decks, r.csm ? 1 : r.penetration, rng, r.variant === 'spanish21');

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
  /** 스패니시 21: 들고 있는 카드(값)까지 보는 기대값 (다섯 장 21·6-7-8 보너스). 없으면 합만 본다 */
  cardsEv?(up: number, vals: number[], action: 'stand' | 'hit' | 'double', noBonus: boolean): number;
  /** 스패니시 21: 더블한 손의 선택 (스탠드·리더블·레스큐), 남은 더블 횟수까지 본다 */
  doubledPick?(up: number, t: number, soft: boolean, doublesLeft: number, rescue: boolean): Action;
  doubledEvs?(up: number, t: number, soft: boolean, doublesLeft: number, rescue: boolean): Partial<Record<Action, number>>;
}

export function buildStrategy(rules: BjRules): StrategyTables {
  if (rules.variant) return buildVariantStrategy(rules);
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

export interface DecisionContext { cards: Card[]; up: Card; canDouble: boolean; canSplit: boolean; canSurrender: boolean; /** 이미 더블한 손 (리더블·레스큐 차례) */ doubled?: boolean; /** 남은 더블 횟수 (리더블) */ doublesLeft?: number; /** 스플릿한 손: 보너스 없음 */ noBonus?: boolean; }
/** 합만 보는 기대값, 또는 (스패니시 21) 카드까지 보는 기대값 */
function evOf(S: StrategyTables, ctx: DecisionContext) {
  const u = bjValue(ctx.up); const { total, soft } = handTotal(ctx.cards);
  return (a: 'stand' | 'hit' | 'double') => S.cardsEv ? S.cardsEv(u, ctx.cards.map(bjValue), a, !!ctx.noBonus) : S.ev(u, total, soft, a);
}
/** 기대값이 가장 큰 행동 */
export function bestAction(S: StrategyTables, ctx: DecisionContext): Action {
  const u = bjValue(ctx.up);
  const { total, soft } = handTotal(ctx.cards);
  if (ctx.doubled && S.doubledPick) return S.doubledPick(u, total, soft, ctx.canDouble ? ctx.doublesLeft ?? 1 : 0, ctx.canSurrender);
  const ev = evOf(S, ctx);
  let best: Action = 'stand'; let bestEv = ev('stand');
  const consider = (a: Action, e: number) => { if (e > bestEv + 1e-12) { best = a; bestEv = e; } };
  if (total < 21) consider('hit', ev('hit'));
  if (ctx.canDouble) consider('double', ev('double'));
  if (ctx.canSplit) consider('split', S.splitEv(u, bjValue(ctx.cards[0])));
  if (ctx.canSurrender) consider('surrender', -0.5);
  // 무한 덱 계산과 4~8덱 공식 전략표가 다른 칸 (덱 구성 효과, 차이 0.1%p 안쪽): A,2 대 5와 A,4 대 4는 더블
  if (S.rules.decks >= 4 && !S.rules.variant && ctx.canDouble && soft && ctx.cards.length === 2 && (best as Action) === 'hit' &&
      ((total === 13 && u === 5) || (total === 15 && u === 4))) best = 'double';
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
// 한 판 진행: 화면은 BlackjackRound를 한 단계씩 움직이고, 시뮬레이션은 playRound로 한 번에 돌린다.
// 두 경로가 같은 코드를 쓰므로 검증한 엣지가 그대로 게임에 적용된다.
// ------------------------------------------------------------
export type Decider = (ctx: DecisionContext) => Action;
export type HandResult = 'blackjack' | 'win' | 'push' | 'lose' | 'bust' | 'surrender';
export interface BjHand {
  cards: Card[]; bet: number; done: boolean; fromSplit: boolean; surrendered: boolean; doubled: boolean; result?: HandResult; net?: number;
  /** 더블 횟수 (리더블) */
  doubles?: number;
  /** 처음 건 한 단위. 더블·스플릿은 이만큼 더 건다 */
  unit: number;
  /** 프리 벳: 하우스가 대신 걸어 준 금액(노란 래머). 이기면 받고, 져도 잃지 않는다 */
  free: number;
  /** 스패니시 21 보너스 이름 (지급에 반영됨) */
  bonus?: string;
}
export type Phase = 'insurance' | 'player' | 'settled';

export class BlackjackRound {
  hands: BjHand[];
  dealer: Card[];
  active = 0;
  phase: Phase = 'player';
  net = 0;
  dealerBlackjack = false;
  /** 딜러 홀 카드를 보여 줘도 되는지 */
  holeRevealed = false;
  /** 인슈어런스 걸린 금액 (본 베팅의 절반). 0이면 안 걸었다 */
  insurance = 0;
  insuranceNet = 0;

  constructor(private shoe: Shoe, public readonly rules: BjRules, bet: number) {
    const p = [shoe.draw()], d = [shoe.draw()]; p.push(shoe.draw()); d.push(shoe.draw());
    this.dealer = d;
    this.hands = [{ cards: p, bet, done: false, fromSplit: false, surrendered: false, doubled: false, unit: bet, free: 0 }];
    this.dealerBlackjack = isBlackjack(d);
    // 업카드가 에이스면 딜러는 피크 전에 인슈어런스를 묻는다 (블랙잭이 있는 손님에게는 이븐 머니)
    if (rules.peek && bjValue(d[0]) === 11) { this.phase = 'insurance'; return; }
    this.afterInsurance();
  }

  /** 인슈어런스: 본 베팅의 절반, 딜러 블랙잭이면 2:1. 기본 전략은 언제나 거절 */
  insure(take: boolean) {
    if (this.phase !== 'insurance') throw new Error('no insurance now');
    if (take) {
      this.insurance = this.hands[0].bet / 2;
      this.insuranceNet = this.dealerBlackjack ? this.insurance * 2 : -this.insurance;
    }
    this.phase = 'player';
    this.afterInsurance();
  }

  private afterInsurance() {
    const p = this.hands[0].cards; const r = this.rules;
    const upV = bjValue(this.dealer[0]);
    const playerBj = isBlackjack(p);
    if ((r.peek && (upV === 11 || upV === 10) && this.dealerBlackjack) || playerBj) {
      const h = this.hands[0]; const bet = h.bet;
      if (this.dealerBlackjack && !(playerBj && r.variant === 'spanish21')) { h.result = playerBj ? 'push' : 'lose'; h.net = playerBj ? 0 : -bet; }
      else { h.result = 'blackjack'; h.net = bet * r.blackjackPays; }
      h.done = true; this.net = h.net + this.insuranceNet; this.holeRevealed = true; this.phase = 'settled';
      return;
    }
    this.advance();
  }

  get up(): Card { return this.dealer[0]; }
  get current(): BjHand { return this.hands[this.active]; }

  private splitAces(h: BjHand) { return h.fromSplit && bjValue(h.cards[0]) === 11; }

  context(): DecisionContext {
    const h = this.current; const r = this.rules;
    const two = h.cards.length === 2;
    const isPair = two && bjValue(h.cards[0]) === bjValue(h.cards[1]);
    const sa = this.splitAces(h);
    const anyCards = r.variant === 'spanish21' && h.cards.length >= 2 && !h.doubled; // 스패니시 21: 카드 수 상관없이 더블
    if (h.doubled) {
      // 더블한 손: 히트는 없다. 리더블(규칙이 허용하면)과 레스큐(규칙이 허용하면)만
      return { cards: h.cards, up: this.up, canDouble: (h.doubles ?? 1) < (r.maxDoubles ?? 1) && handTotal(h.cards).total < 21, canSplit: false, canSurrender: !!r.rescue, doubled: true, doublesLeft: (r.maxDoubles ?? 1) - (h.doubles ?? 1) };
    }
    return {
      cards: h.cards, up: this.up,
      canDouble: (two || anyCards) && (!h.fromSplit || r.das) && (!sa || r.variant === 'spanish21'), // 스패니시 21은 스플릿 에이스도 히트·더블
      canSplit: isPair && this.hands.length < r.maxHands && (!sa || r.resplitAces),
      canSurrender: two && !h.fromSplit && this.hands.length === 1 && r.surrender === 'late',
      noBonus: !!h.fromSplit,
    };
  }
  legal(): Action[] {
    if (this.phase !== 'player') return [];
    const c = this.context(); const a: Action[] = c.doubled ? ['stand'] : ['hit', 'stand'];
    if (c.canDouble) a.push('double'); if (c.canSplit) a.push('split'); if (c.canSurrender) a.push('surrender');
    return a;
  }

  /** 프리 벳에서 이 행동을 하우스 돈으로 하는지 (하드 9~11 더블, 10을 뺀 페어 스플릿) */
  isFree(a: Action): boolean {
    if (this.rules.variant !== 'freebet' || this.phase !== 'player') return false;
    const h = this.current; if (h.cards.length !== 2) return false;
    if (a === 'double') { const { total, soft } = handTotal(h.cards); return !soft && total >= 9 && total <= 11; }
    if (a === 'split') return bjValue(h.cards[0]) === bjValue(h.cards[1]) && bjValue(h.cards[0]) !== 10;
    return false;
  }

  act(a: Action) {
    if (this.phase !== 'player') throw new Error('round is over');
    if (!this.legal().includes(a)) throw new Error('illegal action ' + a);
    const h = this.current;
    const free = this.isFree(a);
    if (a === 'stand') h.done = true;
    else if (a === 'hit') h.cards.push(this.shoe.draw());
    else if (a === 'double') {
      const again = h.doubled; // 리더블은 지금까지 건 만큼 더 건다
      if (free) h.free += h.unit; else h.bet += again ? h.bet : h.unit;
      h.doubled = true; h.doubles = (h.doubles ?? 0) + 1; h.cards.push(this.shoe.draw());
      // 리더블·레스큐가 있는 규칙이면 21 미만일 때 한 번 더 고른다
      h.done = !(this.rules.rescue || (this.rules.maxDoubles ?? 1) > h.doubles) || handTotal(h.cards).total >= 21;
    }
    else if (a === 'surrender') { h.surrendered = true; h.done = true; }
    else if (a === 'split') {
      const second = h.cards.pop()!;
      h.fromSplit = true;
      this.hands.splice(this.active + 1, 0, { cards: [second], bet: free ? 0 : h.unit, free: free ? h.unit : 0, unit: h.unit, done: false, fromSplit: true, surrendered: false, doubled: false });
      h.cards.push(this.shoe.draw());
    }
    this.advance();
  }

  /** 끝난 손은 넘기고, 스플릿한 한 장짜리 손에는 카드를 주고, 다 끝나면 딜러 차례와 정산 */
  private advance() {
    while (this.active < this.hands.length) {
      const h = this.hands[this.active];
      if (!h.done) {
        if (h.cards.length === 1) h.cards.push(this.shoe.draw());
        if (handTotal(h.cards).total >= 21) h.done = true;
        else if (this.splitAces(h) && !this.rules.hitSplitAces && !this.context().canSplit) h.done = true;
      }
      if (!h.done) return;
      this.active++;
    }
    this.finish();
  }

  private finish() {
    this.holeRevealed = true;
    const d = this.dealer; const r = this.rules;
    const live = this.hands.some(h => !h.surrendered && handTotal(h.cards).total <= 21);
    if (live) {
      while (true) {
        const { total, soft } = handTotal(d);
        if (total > 17 || (total === 17 && !(soft && r.hitSoft17))) break;
        d.push(this.shoe.draw());
      }
    }
    const dt = handTotal(d).total;
    const sp = r.variant === 'spanish21', fb = r.variant === 'freebet';
    this.net = 0;
    for (const h of this.hands) {
      const t = handTotal(h.cards).total;
      const won = h.bet + h.free; // 프리 벳의 래머는 이길 때만 받는다
      if (h.surrendered) { h.result = 'surrender'; h.net = -h.bet / 2; }
      else if (t > 21) { h.result = 'bust'; h.net = -h.bet; }
      else if (this.dealerBlackjack) { h.result = 'lose'; h.net = -h.bet; } // 피크 없는 규칙에서만
      else if (fb && dt === 22) { h.result = 'push'; h.net = 0; }       // 딜러 22는 푸시
      else if (sp && t === 21) { h.result = 'win'; const b = spanishBonus(h, this.up); h.bonus = b?.name; h.net = b ? (b.flat ?? h.bet * b.mult) : h.bet; } // 플레이어 21은 언제나 승리
      else if (dt > 21 || t > dt) { h.result = 'win'; h.net = won; }
      else if (t < dt) { h.result = 'lose'; h.net = -h.bet; }
      else { h.result = 'push'; h.net = 0; }
      this.net += h.net;
    }
    this.net += this.insuranceNet;
    this.active = this.hands.length - 1;
    this.phase = 'settled';
  }
}

/**
 * 스패니시 21 보너스 21 (더블·스플릿한 손에는 없다):
 * 다섯 장 21 3:2, 여섯 장 2:1, 일곱 장 이상 3:1. 6-7-8 또는 7-7-7: 섞이면 3:2, 같은 무늬 2:1, 스페이드 3:1.
 * 슈퍼 보너스: 같은 무늬 7-7-7에 딜러 업카드도 같은 무늬 7이면 $5~$24 베팅에 $1,000, $25 이상에 $5,000.
 */
export function spanishBonus(h: Pick<BjHand, 'cards' | 'bet' | 'doubled' | 'fromSplit'>, up: Card): { name: string; mult: number; flat?: number } | null {
  if (h.doubled || h.fromSplit || handTotal(h.cards).total !== 21) return null;
  const n = h.cards.length;
  let best: { name: string; mult: number; flat?: number } | null = null;
  const take = (b: { name: string; mult: number; flat?: number }) => { if (!best || (b.flat ?? b.mult * h.bet) > (best.flat ?? best.mult * h.bet)) best = b; };
  if (n === 3) {
    const r = h.cards.map(c => rankOf(c)).sort((a, b) => a - b);
    const s = h.cards.map(suitOf);
    const is678 = r[0] === 6 && r[1] === 7 && r[2] === 8, is777 = r[0] === 7 && r[2] === 7;
    if (is678 || is777) {
      const suited = s[0] === s[1] && s[1] === s[2];
      const kind = is777 ? '7-7-7' : '6-7-8';
      if (is777 && suited && rankOf(up) === 7 && suitOf(up) === s[0] && h.bet >= 5) take({ name: 'super', mult: 0, flat: h.bet >= 25 ? 5000 : 1000 });
      else if (suited && s[0] === 0) take({ name: kind + ' spades', mult: 3 });
      else if (suited) take({ name: kind + ' suited', mult: 2 });
      else take({ name: kind, mult: 1.5 });
    }
  }
  if (n === 5) take({ name: '5-card 21', mult: 1.5 });
  else if (n === 6) take({ name: '6-card 21', mult: 2 });
  else if (n >= 7) take({ name: '7-card 21', mult: 3 });
  return best;
}

export interface RoundLog { player: Card[][]; dealer: Card[]; net: number; }
export function playRound(shoe: Shoe, rules: BjRules, decide: Decider, bet = 1): RoundLog {
  const r = new BlackjackRound(shoe, rules, bet);
  if (r.phase === 'insurance') r.insure(false);
  while (r.phase === 'player') r.act(decide(r.context()));
  return { player: r.hands.map(h => h.cards), dealer: r.dealer, net: r.net };
}

/** 코치용: 행동별 기대값 (무한 덱 근사, 1단위 베팅 기준) */
export function actionEvs(S: StrategyTables, ctx: DecisionContext): Partial<Record<Action, number>> {
  const u = bjValue(ctx.up); const { total, soft } = handTotal(ctx.cards);
  if (ctx.doubled && S.doubledEvs) return S.doubledEvs(u, total, soft, ctx.canDouble ? ctx.doublesLeft ?? 1 : 0, ctx.canSurrender);
  const ev = evOf(S, ctx); void soft; void u;
  const o: Partial<Record<Action, number>> = { stand: ev('stand') };
  if (total < 21) o.hit = ev('hit');
  if (ctx.canDouble) o.double = ev('double');
  if (ctx.canSplit) o.split = S.splitEv(u, bjValue(ctx.cards[0]));
  if (ctx.canSurrender) o.surrender = -0.5;
  return o;
}
