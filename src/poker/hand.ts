import { type Card, newDeck } from './cards.ts';
import { evaluate, type Score } from './evaluator.ts';
import { awardPots, buildPots, uncalledBet, uncontestedExcess, type Pot } from './pots.ts';
import type { Rng } from './rng.ts';

/**
 * One hand of No-Limit Texas Hold'em, from blinds to the last chip paid.
 *
 * Rules followed:
 * - Heads-up: the button posts the small blind, acts first before the flop and last after it.
 * - Otherwise: small blind left of the button, big blind next, first to act before the flop is left of the big blind.
 * - A bet or raise must be at least the big blind / the size of the last full raise.
 *   An all-in for less is allowed. It does not reopen raising for players who already acted
 *   unless all-ins since they acted add up to a full raise.
 * - The big blind gets the option to raise when everyone just calls.
 * - The unmatched part of a bet goes back before pots are built, and so do chips
 *   folded seats put in above what any live seat put in (nobody can win them).
 * - Odd chips go to the winners clockwise from the left of the button.
 */

export interface HandConfig {
  smallBlind: number;
  bigBlind: number;
  /** Ante paid by every player (dead money, not part of the bet). 0 for none. */
  ante?: number;
}

export interface PlayerInit {
  seat: number;
  stack: number;
}

export type Street = 'preflop' | 'flop' | 'turn' | 'river';
export type Phase = Street | 'showdown' | 'done';

export type ActionType = 'fold' | 'check' | 'call' | 'bet' | 'raise';

/** For bet and raise, `to` is the player's total bet on this street after the action. */
export interface Action {
  type: ActionType;
  to?: number;
}

export interface Legal {
  seat: number;
  canFold: boolean;
  canCheck: boolean;
  /** Chips needed to call (capped at the stack). 0 when checking is possible. */
  callAmount: number;
  /** Whether the call puts the player all-in. */
  callIsAllIn: boolean;
  /** 'bet' when nobody has bet this street, 'raise' otherwise, null when not allowed. */
  raiseType: 'bet' | 'raise' | null;
  /** Smallest legal total for a bet/raise (equals maxTo when only an all-in is possible). */
  minTo: number;
  /** Largest total (all-in). */
  maxTo: number;
}

export type HandEvent =
  | { type: 'post'; seat: number; kind: 'ante' | 'sb' | 'bb'; amount: number; allIn: boolean }
  | { type: 'hole'; seat: number; cards: Card[] }
  | { type: 'street'; street: Street; board: Card[] }
  | { type: 'action'; seat: number; action: ActionType; amount: number; to: number; allIn: boolean }
  | { type: 'refund'; seat: number; amount: number }
  | { type: 'showdown'; hands: { seat: number; cards: Card[]; score: Score }[] }
  | { type: 'win'; seat: number; amount: number; pot: number; showdown: boolean };

export interface PlayerState {
  readonly seat: number;
  stack: number;
  /** Chips put in on the current street. */
  bet: number;
  /** Chips put in during the whole hand (antes included). */
  total: number;
  hole: Card[];
  folded: boolean;
  allIn: boolean;
  /** Has answered the current bet level (cleared when someone bets or raises). */
  acted: boolean;
  /** Has taken any action on this street (blinds do not count). */
  actedOnStreet: boolean;
  /** Raising is reopened for this player once the current bet reaches this level. */
  reopenAt: number;
}

export interface HandResult {
  /** Chips each seat received at the end (pots won plus uncalled bets returned). */
  payouts: Map<number, number>;
  pots: Pot[];
  showdown: boolean;
  board: Card[];
}

export class Hand {
  readonly config: Required<HandConfig>;
  readonly players: PlayerState[];
  readonly buttonIndex: number;
  readonly events: HandEvent[] = [];
  readonly board: Card[] = [];
  phase: Phase = 'preflop';
  result: HandResult | null = null;

  private deck: Card[];
  private deckPos = 0;
  private currentBet = 0;
  private lastRaiseSize: number;
  private toActIndex = -1;

  /**
   * @param players players in clockwise seat order, all with chips.
   * @param buttonIndex index into `players` of the dealer button.
   * @param shuffle an Rng to shuffle a fresh deck, or a prepared deck (top card first) for scripted hands.
   */
  constructor(config: HandConfig, players: readonly PlayerInit[], buttonIndex: number, shuffle: Rng | Card[]) {
    if (players.length < 2) throw new Error('need at least 2 players');
    if (players.length > 10) throw new Error('at most 10 players');
    if (config.bigBlind <= 0 || config.smallBlind < 0 || config.smallBlind > config.bigBlind) throw new Error('bad blinds');
    for (const p of players) if (!(p.stack > 0) || !Number.isInteger(p.stack)) throw new Error(`seat ${p.seat} needs a positive whole stack`);
    if (new Set(players.map((p) => p.seat)).size !== players.length) throw new Error('duplicate seat');
    if (buttonIndex < 0 || buttonIndex >= players.length) throw new Error('bad button');

    this.config = { ante: 0, ...config };
    this.buttonIndex = buttonIndex;
    this.lastRaiseSize = config.bigBlind;
    this.players = players.map((p) => ({
      seat: p.seat, stack: p.stack, bet: 0, total: 0, hole: [], folded: false, allIn: false, acted: false, actedOnStreet: false, reopenAt: 0,
    }));
    if (Array.isArray(shuffle)) {
      if (new Set(shuffle).size !== shuffle.length) throw new Error('duplicate card in deck');
      this.deck = [...shuffle];
    } else {
      this.deck = shuffle.shuffle(newDeck());
    }
    this.start();
  }

  // ---------- public view ----------

  /** Seat whose turn it is, or null when the hand is over. */
  get toAct(): number | null {
    return this.toActIndex >= 0 ? this.players[this.toActIndex]!.seat : null;
  }

  get isOver(): boolean {
    return this.phase === 'done';
  }

  /** Chips in the middle, including bets on the current street. */
  get potTotal(): number {
    return this.players.reduce((s, p) => s + p.total, 0);
  }

  get currentBetLevel(): number {
    return this.currentBet;
  }

  player(seat: number): PlayerState {
    const p = this.players.find((x) => x.seat === seat);
    if (!p) throw new Error(`no seat ${seat}`);
    return p;
  }

  /** What the player to act may do. */
  legal(): Legal {
    if (this.toActIndex < 0) throw new Error('nobody to act');
    const p = this.players[this.toActIndex]!;
    const toCall = this.currentBet - p.bet;
    const callAmount = Math.min(toCall, p.stack);
    const maxTo = p.bet + p.stack;
    const othersCanAct = this.players.some((o) => o !== p && !o.folded && !o.allIn);
    const reopened = !p.actedOnStreet || this.currentBet >= p.reopenAt;
    let raiseType: Legal['raiseType'] = null;
    let minTo = maxTo;
    if (p.stack > toCall && othersCanAct && reopened) {
      raiseType = this.currentBet === 0 ? 'bet' : 'raise';
      const fullMin = this.currentBet === 0 ? this.config.bigBlind : this.currentBet + this.lastRaiseSize;
      minTo = Math.min(fullMin, maxTo);
    }
    return {
      seat: p.seat,
      canFold: toCall > 0,
      canCheck: toCall === 0,
      callAmount: toCall > 0 ? callAmount : 0,
      callIsAllIn: toCall > 0 && callAmount === p.stack,
      raiseType,
      minTo,
      maxTo,
    };
  }

  /** Applies the action of the player to act. Throws on an illegal action and changes nothing. */
  act(action: Action): void {
    if (this.toActIndex < 0) throw new Error('hand is not waiting for an action');
    const p = this.players[this.toActIndex]!;
    const legal = this.legal();
    switch (action.type) {
      case 'fold': {
        if (!legal.canFold) throw new Error('cannot fold when checking is free');
        p.folded = true;
        p.acted = true;
        p.actedOnStreet = true;
        this.log({ type: 'action', seat: p.seat, action: 'fold', amount: 0, to: p.bet, allIn: false });
        break;
      }
      case 'check': {
        if (!legal.canCheck) throw new Error('cannot check facing a bet');
        p.acted = true;
        p.actedOnStreet = true;
        p.reopenAt = this.currentBet + this.lastRaiseSize;
        this.log({ type: 'action', seat: p.seat, action: 'check', amount: 0, to: p.bet, allIn: false });
        break;
      }
      case 'call': {
        if (legal.canCheck) throw new Error('nothing to call');
        const amount = legal.callAmount;
        this.put(p, amount);
        p.acted = true;
        p.actedOnStreet = true;
        p.reopenAt = this.currentBet + this.lastRaiseSize;
        this.log({ type: 'action', seat: p.seat, action: 'call', amount, to: p.bet, allIn: p.allIn });
        break;
      }
      case 'bet':
      case 'raise': {
        if (legal.raiseType !== action.type) throw new Error(`cannot ${action.type} now`);
        const to = action.to;
        if (to === undefined || !Number.isInteger(to)) throw new Error(`${action.type} needs a whole "to" amount`);
        if (to > legal.maxTo) throw new Error(`cannot ${action.type} to ${to}, stack allows ${legal.maxTo}`);
        if (to < legal.minTo) throw new Error(`minimum ${action.type} is to ${legal.minTo}`);
        const amount = to - p.bet;
        const raiseSize = to - this.currentBet;
        this.put(p, amount);
        if (raiseSize >= this.lastRaiseSize) this.lastRaiseSize = raiseSize; // a full raise sets the new minimum
        this.currentBet = to;
        p.acted = true;
        p.actedOnStreet = true;
        p.reopenAt = this.currentBet + this.lastRaiseSize;
        // Everyone else who is still in must respond.
        for (const o of this.players) if (o !== p && !o.folded && !o.allIn) o.acted = false;
        this.log({ type: 'action', seat: p.seat, action: action.type, amount, to, allIn: p.allIn });
        break;
      }
      default:
        throw new Error(`unknown action ${(action as Action).type}`);
    }
    this.advance();
  }

  // ---------- flow ----------

  private start(): void {
    const n = this.players.length;
    const { ante, smallBlind, bigBlind } = this.config;
    if (ante > 0) {
      for (const p of this.players) {
        const amt = Math.min(ante, p.stack);
        p.stack -= amt;
        p.total += amt;
        if (p.stack === 0) p.allIn = true;
        this.log({ type: 'post', seat: p.seat, kind: 'ante', amount: amt, allIn: p.allIn });
      }
    }
    const sbIndex = n === 2 ? this.buttonIndex : (this.buttonIndex + 1) % n;
    const bbIndex = (sbIndex + 1) % n;
    this.postBlind(this.players[sbIndex]!, smallBlind, 'sb');
    this.postBlind(this.players[bbIndex]!, bigBlind, 'bb');
    this.currentBet = bigBlind; // the level to call is the full big blind even if the BB is short
    this.lastRaiseSize = bigBlind;

    // Deal two cards each, one at a time, starting left of the button.
    for (let round = 0; round < 2; round++) {
      for (let k = 1; k <= n; k++) this.players[(this.buttonIndex + k) % n]!.hole.push(this.draw());
    }
    for (const p of this.players) this.log({ type: 'hole', seat: p.seat, cards: [...p.hole] });
    this.log({ type: 'street', street: 'preflop', board: [] });

    this.setToAct(this.nextToAct((bbIndex + 1) % n, true));
  }

  private postBlind(p: PlayerState, amount: number, kind: 'sb' | 'bb'): void {
    const amt = Math.min(amount, p.stack);
    this.put(p, amt);
    this.log({ type: 'post', seat: p.seat, kind, amount: amt, allIn: p.allIn });
  }

  private put(p: PlayerState, amount: number): void {
    if (amount < 0 || amount > p.stack) throw new Error('bad amount');
    p.stack -= amount;
    p.bet += amount;
    p.total += amount;
    if (p.stack === 0) p.allIn = true;
  }

  private draw(): Card {
    const c = this.deck[this.deckPos++];
    if (c === undefined) throw new Error('deck ran out');
    return c;
  }

  /** First index from `from` (inclusive, clockwise) that still needs to act, or -1. */
  private nextToAct(from: number, inclusive: boolean): number {
    const n = this.players.length;
    for (let k = inclusive ? 0 : 1; k <= n; k++) {
      const i = (from + k) % n;
      const p = this.players[i]!;
      if (p.folded || p.allIn) continue;
      if (!p.acted || p.bet < this.currentBet) return i;
    }
    return -1;
  }

  private advance(): void {
    const live = this.players.filter((p) => !p.folded);
    if (live.length === 1) return this.finish(false);
    this.setToAct(this.nextToAct(this.toActIndex, false));
  }

  /** Hands the turn to `next`, or ends the street when no betting is left to do. */
  private setToAct(next: number): void {
    if (next < 0) return this.endStreet();
    // A lone player who can still act, with nothing to call, has no one to bet against.
    const canAct = this.players.filter((p) => !p.folded && !p.allIn);
    const q = this.players[next]!;
    if (canAct.length === 1 && q.bet >= this.currentBet) return this.endStreet();
    this.toActIndex = next;
  }

  private endStreet(): void {
    this.toActIndex = -1;
    for (const p of this.players) {
      p.bet = 0;
      p.acted = false;
      p.actedOnStreet = false;
      p.reopenAt = 0;
    }
    this.currentBet = 0;
    this.lastRaiseSize = this.config.bigBlind;

    const live = this.players.filter((p) => !p.folded);
    if (live.length === 1) return this.finish(false);

    const order: Street[] = ['preflop', 'flop', 'turn', 'river'];
    const idx = order.indexOf(this.phase as Street);
    if (idx === 3) return this.finish(true);
    const street = order[idx + 1]!;
    this.phase = street;
    this.draw(); // burn
    const count = street === 'flop' ? 3 : 1;
    for (let i = 0; i < count; i++) this.board.push(this.draw());
    this.log({ type: 'street', street, board: [...this.board] });

    const canAct = live.filter((p) => !p.allIn);
    if (canAct.length <= 1) return this.endStreet(); // everyone else all-in: run the board out
    this.setToAct(this.nextToAct((this.buttonIndex + 1) % this.players.length, true));
  }

  private finish(showdown: boolean): void {
    this.toActIndex = -1;
    const payouts = new Map<number, number>();
    const contribs = this.players.map((p) => ({ seat: p.seat, amount: p.total, folded: p.folded }));
    const refunds: { seat: number; amount: number }[] = [];
    const uncalled = uncalledBet(contribs);
    if (uncalled) refunds.push(uncalled);
    const applyRefund = (r: { seat: number; amount: number }) => {
      contribs.find((x) => x.seat === r.seat)!.amount -= r.amount;
      payouts.set(r.seat, (payouts.get(r.seat) ?? 0) + r.amount);
      this.log({ type: 'refund', seat: r.seat, amount: r.amount });
    };
    if (uncalled) applyRefund(uncalled);
    for (const r of uncontestedExcess(contribs)) applyRefund(r);
    const pots = buildPots(contribs);
    const live = this.players.filter((p) => !p.folded);
    const n = this.players.length;
    const oddChipOrder = Array.from({ length: n }, (_, k) => this.players[(this.buttonIndex + 1 + k) % n]!.seat);

    let won: Map<number, number>;
    if (!showdown) {
      this.phase = 'done';
      const winner = live[0]!.seat;
      won = new Map([[winner, pots.reduce((s, x) => s + x.amount, 0)]]);
    } else {
      this.phase = 'showdown';
      const scores = new Map<number, Score>();
      const shown: { seat: number; cards: Card[]; score: Score }[] = [];
      for (const p of live) {
        const s = evaluate([...p.hole, ...this.board]);
        scores.set(p.seat, s);
        shown.push({ seat: p.seat, cards: [...p.hole], score: s });
      }
      this.log({ type: 'showdown', hands: shown });
      won = awardPots(pots, scores, oddChipOrder);
      this.phase = 'done';
    }

    // Per-pot win events, for the table animation.
    if (showdown) {
      pots.forEach((pot, i) => {
        const one = awardPots([pot], new Map(live.map((p) => [p.seat, evaluate([...p.hole, ...this.board])])), oddChipOrder);
        for (const [seat, amount] of one) this.log({ type: 'win', seat, amount, pot: i, showdown: true });
      });
    } else {
      for (const [seat, amount] of won) this.log({ type: 'win', seat, amount, pot: 0, showdown: false });
    }

    for (const [seat, amount] of won) payouts.set(seat, (payouts.get(seat) ?? 0) + amount);
    for (const [seat, amount] of payouts) this.player(seat).stack += amount;
    this.result = { payouts, pots, showdown, board: [...this.board] };
  }

  private log(e: HandEvent): void {
    this.events.push(e);
  }
}

/** What one seat gained or lost over a hand, from its events alone: wins and uncalled returns minus every chip it put in. */
export function handNet(events: readonly HandEvent[], seat: number): number {
  let net = 0;
  for (const e of events) {
    if (!('seat' in e) || e.seat !== seat) continue;
    if (e.type === 'win' || e.type === 'refund') net += e.amount;
    else if (e.type === 'post' || e.type === 'action') net -= e.amount;
  }
  return net;
}
