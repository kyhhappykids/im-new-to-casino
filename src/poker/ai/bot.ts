import { type Card } from '../cards.ts';
import { Category, evaluate } from '../evaluator.ts';
import type { Action, Hand, Legal } from '../hand.ts';
import type { Rng } from '../rng.ts';
import { equity, preflopEquity, preflopTop, startingClass } from './equity.ts';
import type { Profile } from './profile.ts';

/**
 * What a bot may know when it acts: its own cards, the board, chips and the
 * actions so far. Never another player's hole cards.
 */
export interface BotView {
  seat: number;
  hole: Card[];
  board: Card[];
  street: 'preflop' | 'flop' | 'turn' | 'river';
  pot: number;
  bigBlind: number;
  legal: Legal;
  stack: number;
  isButton: boolean;
  /** Live opponents (not folded), with what they did this hand. */
  opponents: { seat: number; stack: number; allIn: boolean; raisedPreflop: boolean; enteredPreflop: boolean; aggressiveThisStreet: boolean }[];
  /** Seats acting after this one on this street (for position). */
  actingAfter: number;
}

export function viewFor(hand: Hand, seat: number): BotView {
  const me = hand.player(seat);
  const legal = hand.legal();
  if (legal.seat !== seat) throw new Error('not this seat\'s turn');
  const street = hand.phase as BotView['street'];
  const actions = hand.events.filter((e) => e.type === 'action' || e.type === 'street');
  let cur: string = 'preflop';
  const raisedPre = new Set<number>(), enteredPre = new Set<number>(), aggrNow = new Set<number>();
  for (const e of actions) {
    if (e.type === 'street') { cur = e.street; aggrNow.clear(); continue; }
    if (e.type !== 'action') continue;
    if (cur === 'preflop') {
      if (e.action === 'raise' || e.action === 'bet') { raisedPre.add(e.seat); enteredPre.add(e.seat); }
      if (e.action === 'call') enteredPre.add(e.seat);
    }
    if (cur === street && (e.action === 'bet' || e.action === 'raise')) aggrNow.add(e.seat);
  }
  const n = hand.players.length;
  const myIdx = hand.players.indexOf(me);
  let after = 0;
  for (let k = 1; k < n; k++) {
    const p = hand.players[(myIdx + k) % n]!;
    if (p.folded || p.allIn) continue;
    // Seats between me and the button (clockwise) act after me post-flop.
    const btn = hand.buttonIndex;
    const distMe = (myIdx - btn + n) % n || n;
    const distP = ((myIdx + k) % n - btn + n) % n || n;
    if (distP > distMe) after++;
  }
  return {
    seat,
    hole: [...me.hole],
    board: [...hand.board],
    street,
    pot: hand.potTotal,
    bigBlind: hand.config.bigBlind,
    legal,
    stack: me.stack,
    isButton: myIdx === hand.buttonIndex,
    opponents: hand.players.filter((p) => p !== me && !p.folded).map((p) => ({
      seat: p.seat, stack: p.stack, allIn: p.allIn,
      raisedPreflop: raisedPre.has(p.seat), enteredPreflop: enteredPre.has(p.seat), aggressiveThisStreet: aggrNow.has(p.seat),
    })),
    actingAfter: after,
  };
}

export interface Bot {
  readonly name: string;
  decide(view: BotView, rng: Rng): Action;
  /** Called once per finished hand with the public record (showdown cards included). */
  handEnded(hand: Hand, mySeat: number): void;
}

/** Turns a wanted bet size into a legal action. */
function betTo(l: Legal, to: number): Action {
  if (!l.raiseType) return l.canCheck ? { type: 'check' } : { type: 'call' };
  const amt = Math.max(l.minTo, Math.min(l.maxTo, Math.round(to)));
  return { type: l.raiseType, to: amt };
}
const passive = (l: Legal): Action => (l.canCheck ? { type: 'check' } : { type: 'fold' });
const callOrCheck = (l: Legal): Action => (l.canCheck ? { type: 'check' } : { type: 'call' });

// ---------------------------------------------------------------------------
// The "standard" bot: plays exactly what the lessons teach and nothing more.
// Starting-hand chart by position, bet good hands, call when the pot odds pay,
// otherwise check or fold. No bluffs, no reads.
// ---------------------------------------------------------------------------
export class StandardBot implements Bot {
  readonly name = 'standard';
  decide(v: BotView, rng: Rng): Action {
    const l = v.legal;
    const toCall = l.callAmount;
    if (v.street === 'preflop') {
      const top = preflopTop(startingClass(v.hole));
      const headsUp = v.opponents.length === 1;
      const facingRaise = v.opponents.some((o) => o.raisedPreflop);
      const openRange = headsUp ? (v.isButton ? 0.5 : 0.35) : v.actingAfter <= 1 ? 0.25 : v.actingAfter <= 3 ? 0.17 : 0.12;
      if (!facingRaise) {
        if (top <= openRange * 0.55) return betTo(l, v.bigBlind * 3);
        if (top <= openRange) return l.canCheck ? { type: 'check' } : betTo(l, v.bigBlind * 2.5);
        return passive(l);
      }
      if (top <= 0.04) return betTo(l, (v.pot + toCall) * 1.5 + toCall);
      // Lesson: call when the hand's chance beats the price, with a safety margin
      // because a raiser holds better than a random hand.
      const price = toCall / (v.pot + toCall);
      const eq = preflopEquity(startingClass(v.hole));
      if (eq >= price + (headsUp ? 0.1 : 0.2)) return callOrCheck(l);
      return passive(l);
    }
    const eq = equity(v.hole, v.board, v.opponents.length, 300, rng);
    const price = toCall / (v.pot + toCall);
    if (l.canCheck) {
      if (eq >= 0.6) return betTo(l, v.pot * 0.66);
      return { type: 'check' };
    }
    if (eq >= 0.82) return betTo(l, (v.pot + toCall) * 0.75 + toCall);
    if (eq >= price + 0.03) return { type: 'call' };
    return { type: 'fold' };
  }
  handEnded(): void {}
}

// ---------------------------------------------------------------------------
// Character bot: one engine, behaviour set by a Profile.
// ---------------------------------------------------------------------------
interface OppModel {
  hands: number;
  vpip: number;
  pfr: number;
  riverBets: number;
  riverBluffs: number;
  /** Times it faced a bet or raise, and folded to one. */
  faced: number;
  folded: number;
}

const newModel = (): OppModel => ({ hands: 0, vpip: 0, pfr: 0, riverBets: 0, riverBluffs: 0, faced: 0, folded: 0 });

export class CharacterBot implements Bot {
  readonly name: string;
  private model = new Map<number, OppModel>();
  private tiltLevel = 0;
  private stackAtStart = new Map<number, number>();

  readonly profile: Profile;

  constructor(profile: Profile) {
    this.profile = profile;
    this.name = profile.id;
  }

  /** Current tilt (0 calm .. 1 fully tilted), for the UI. */
  get tilt(): number {
    return this.tiltLevel;
  }

  decide(v: BotView, rng: Rng): Action {
    const p = this.profile;
    const l = v.legal;
    const t = this.tiltLevel * p.tilt;
    // Tilt: plays more hands, calls too much, judges worse.
    const vpip = Math.min(0.9, p.vpip + t * 0.3);
    const pfr = Math.min(vpip, p.pfr + t * 0.1);
    const aggression = Math.min(1, p.aggression + t * 0.1);
    const bluff = Math.min(0.9, p.bluff + t * 0.15);
    const noise = p.noise + t * 0.08;
    const stickiness = Math.min(1, p.stickiness + t * 0.3);
    const toCall = l.callAmount;
    const price = toCall > 0 ? toCall / (v.pot + toCall) : 0;

    // Strong AIs adjust to what they have seen: bluff a folder, value-bet a caller.
    let bluffMul = 1, valueShift = 0, stealMul = 1;
    if (p.memory) {
      const fr = this.foldRate(v);
      if (fr !== null) {
        const w = p.reads;
        bluffMul = 1 + w * Math.max(-0.8, Math.min(2.5, (fr - 0.35) * 5));
        valueShift = w * Math.max(-0.04, Math.min(0.1, (0.4 - fr) * 0.4));
        stealMul = 1 + w * Math.max(0, Math.min(0.8, (fr - 0.4) * 2));
      }
    }

    // Out-of-character moment.
    if (p.surprise > 0 && rng.nextFloat() < p.surprise) {
      const s = this.signatureMove(v, rng);
      if (s) return s;
    }

    if (v.street === 'preflop') {
      const top = preflopTop(startingClass(v.hole));
      const fuzz = (rng.nextFloat() - 0.5) * noise * 1.4;
      const facingRaise = v.opponents.some((o) => o.raisedPreflop);
      const heads = v.opponents.length === 1;
      const skilled = p.stars >= 3;
      // Heads-up everyone plays wider; strong players open most of their small blinds.
      const widen = heads ? (p.stars >= 4 && v.isButton && !facingRaise ? 2.6 : 1.6) : 1;
      // Effective stack in big blinds: what can actually be won or lost this hand.
      const deepest = Math.max(0, ...v.opponents.map((o) => o.stack + 0));
      const eff = Math.min(v.stack + l.callAmount, deepest + l.callAmount) / v.bigBlind;
      const late = v.actingAfter <= 1;
      // Short-stacked: shove or fold. Weak players only learn this at the very end; strong ones from twelve blinds down.
      if (eff <= (skilled ? 12 : 6) && l.raiseType) {
        const posMul = heads ? 1 : late ? 1 : v.actingAfter >= 4 ? 0.45 : 0.7;
        if (!facingRaise) {
          const shove = (eff <= 4 ? 0.7 : eff <= 8 ? 0.5 : 0.36) * (heads ? 1.35 : 1) * posMul + p.aggression * 0.06;
          if (top + fuzz <= shove) return { type: l.raiseType, to: l.maxTo };
          return passive(l);
        }
        const callRange = (eff <= 6 ? 0.32 : 0.2) * (heads ? 1.4 : 0.8) + stickiness * 0.05 + (price < 0.3 ? 0.15 : 0);
        if (top + fuzz <= callRange) return l.raiseType && top <= 0.05 ? { type: l.raiseType, to: l.maxTo } : callOrCheck(l);
        return passive(l);
      }
      if (!facingRaise) {
        // Position: later seats open wider, the first seats tighter (only players who think about it).
        const posMul = !skilled || heads ? 1 : v.actingAfter === 0 ? 1.45 : v.actingAfter === 1 ? 1.2 : v.actingAfter >= 4 ? 0.7 : 0.9;
        if (top + fuzz <= Math.min(0.95, pfr * widen * stealMul * posMul)) return betTo(l, v.bigBlind * (eff < 25 ? 2.2 : 2.5 + aggression * (skilled ? 0.4 : 1)));
        if (top + fuzz <= vpip * widen * posMul) return l.canCheck ? { type: 'check' } : { type: 'call' };
        return passive(l);
      }
      // Facing an all-in: call with a range that widens as stacks get shorter, so shoving every hand doesn't print money.
      const shover = v.opponents.find((o) => o.raisedPreflop && o.allIn);
      if (shover && l.callAmount > 0) {
        const bbCall = l.callAmount / v.bigBlind;
        const range = (bbCall <= 10 ? 0.34 : bbCall <= 15 ? 0.26 : bbCall <= 30 ? 0.16 : 0.09) * (heads ? 1.25 : 0.8) * (0.7 + p.reads * 0.4) + stickiness * 0.06;
        if (top + fuzz <= range) return callOrCheck(l);
        return passive(l);
      }
      // Facing a raise: read how wide the raiser opens.
      const raiser = v.opponents.find((o) => o.raisedPreflop);
      let oppPfr = 0.2;
      const m = raiser ? this.model.get(raiser.seat) : undefined;
      if (p.memory && m && m.hands >= 8) oppPfr = Math.max(0.05, m.pfr / m.hands);
      const defend = Math.min(0.8, vpip * widen * (0.55 + p.reads * Math.min(1.5, oppPfr / 0.2) * 0.3) + stickiness * 0.15);
      if (top + fuzz <= pfr * widen * 0.3) return betTo(l, (v.pot + toCall) * 1.2 + toCall);
      const cheap = price < 0.3 || toCall <= v.bigBlind * 4;
      if (top + fuzz <= defend && (cheap || top <= 0.12 + stickiness * 0.1)) return callOrCheck(l);
      return passive(l);
    }

    // After the flop: count cards and estimate the chance to win.
    const accept = p.reads > 0 ? this.rangeFilter(v, rng) : undefined;
    let eq = equity(v.hole, v.board, v.opponents.length, p.samples, rng, accept);
    if (p.naive > 0) eq = eq * (1 - p.naive) + naiveStrength(v.hole, v.board) * p.naive;
    eq = Math.max(0, Math.min(1, eq + gauss(rng) * noise));

    // A strong player who has seen many bluffs calls lighter, a nit makes it fold more.
    let callAdjust = -stickiness * 0.15;
    if (p.memory) {
      for (const o of v.opponents) {
        const m = this.model.get(o.seat);
        if (m && m.riverBets >= 4 && o.aggressiveThisStreet) {
          const bluffRate = m.riverBluffs / m.riverBets;
          callAdjust += (0.15 - bluffRate) * 0.5;
        }
      }
    }

    if (l.canCheck) {
      const valueThr = 0.66 - aggression * 0.14 - valueShift;
      // Strong players draw value bets and bluffs from the same sizes, so the size says nothing.
      // Weaker players bet bigger the better they feel: a tell the lessons teach to spot.
      const size = (strength: number) => p.stars >= 3 ? [0.33, 0.5, 0.75][Math.floor(rng.nextFloat() * 3)]! + aggression * 0.1 : 0.3 + strength * 0.55 + aggression * 0.1;
      if (eq >= valueThr && rng.nextFloat() < 0.4 + aggression * 0.6) return betTo(l, v.pot * size(eq));
      const bluffChance = Math.min(0.85, bluff * bluffMul * (v.opponents.length === 1 ? 1 : 0.4) * (v.actingAfter === 0 ? 1.3 : 0.8));
      if (eq < 0.4 && rng.nextFloat() < bluffChance) return betTo(l, v.pot * size(0.6));
      return { type: 'check' };
    }
    const raiseThr = 0.84 - aggression * 0.1 - valueShift;
    if (eq >= raiseThr && rng.nextFloat() < 0.3 + aggression * 0.6) return betTo(l, (v.pot + toCall) * (p.stars >= 3 ? [0.6, 0.8, 1.0][Math.floor(rng.nextFloat() * 3)]! : 0.8) + toCall);
    if (eq >= price + 0.02 + callAdjust) return { type: 'call' };
    if (eq < 0.25 && v.opponents.length === 1 && rng.nextFloat() < bluff * bluffMul * 0.15) return betTo(l, (v.pot + toCall) * 0.9 + toCall);
    return { type: 'fold' };
  }

  /** Average share of bets the live opponents fold to, once enough is seen. */
  private foldRate(v: BotView): number | null {
    let faced = 0, folded = 0;
    for (const o of v.opponents) {
      const m = this.model.get(o.seat);
      if (m) { faced += m.faced; folded += m.folded; }
    }
    return faced >= 8 ? folded / faced : null;
  }

  /** Narrows opponents' possible hands from what they did (stronger AIs read more). */
  private rangeFilter(v: BotView, rng: Rng) {
    const p = this.profile;
    const tops = v.opponents.map((o) => {
      const m = this.model.get(o.seat);
      const seen = p.memory && m && m.hands >= 8;
      const vp = seen ? Math.max(0.08, m!.vpip / m!.hands) : 0.45;
      const pr = seen ? Math.max(0.04, m!.pfr / m!.hands) : 0.2;
      const limit = o.raisedPreflop ? pr * 1.3 : o.enteredPreflop ? vp * 1.15 : 1;
      return 1 - p.reads * (1 - Math.min(1, limit));
    });
    const strongNow = v.opponents.map((o) => o.aggressiveThisStreet);
    const board = v.board;
    return (opp: number, a: Card, b: Card): boolean => {
      if (preflopTop(startingClass([a, b])) > tops[opp]!) return false;
      // An opponent who bets now usually has something: at least a pair or a strong draw.
      if (strongNow[opp] && p.reads >= 0.8 && rng.nextFloat() < p.reads * 0.6) {
        const cat = evaluate([a, b, ...board]) >>> 20;
        if (cat < Category.OnePair) return false;
      }
      return true;
    };
  }

  private signatureMove(v: BotView, rng: Rng): Action | null {
    const l = v.legal;
    switch (this.profile.signature) {
      case 'scared-fold': return l.canFold ? { type: 'fold' } : null;
      case 'wild-allin': return l.raiseType ? { type: l.raiseType, to: l.maxTo } : null;
      case 'lucky-call': return l.canCheck ? null : { type: 'call' };
      case 'big-bluff': return l.raiseType ? betTo(l, v.pot * (1.2 + rng.nextFloat())) : null;
      case 'trap':
      case 'fake-tell':
        if (v.street !== 'preflop' && l.canCheck) return { type: 'check' };
        return null;
      case 'adapt': {
        if (!l.raiseType) return null;
        return rng.nextFloat() < 0.5 ? betTo(l, v.pot * 0.75) : null;
      }
      default: return null;
    }
  }

  handEnded(hand: Hand, mySeat: number): void {
    // Tilt: a big loss heats up, otherwise it cools down.
    const me = hand.player(mySeat);
    const start = this.stackAtStart.get(mySeat) ?? me.stack;
    const lost = start - me.stack;
    if (lost > hand.config.bigBlind * 25) this.tiltLevel = Math.min(1, this.tiltLevel + 0.5);
    else this.tiltLevel = Math.max(0, this.tiltLevel - 0.15);
    this.stackAtStart.set(mySeat, me.stack);
    if (!this.profile.memory) return;
    // Remember how each opponent plays.
    let street = 'preflop';
    const pre = new Map<number, { vpip: boolean; pfr: boolean }>();
    const riverAggr = new Set<number>();
    let betOpen = true; // the big blind counts as a bet before the flop
    const faced = new Map<number, { faced: number; folded: number }>();
    for (const e of hand.events) {
      if (e.type === 'street') { street = e.street; betOpen = false; }
      if (e.type !== 'action') continue;
      if (e.seat !== mySeat && betOpen && (street !== 'preflop' || e.action !== 'check')) {
        const f = faced.get(e.seat) ?? { faced: 0, folded: 0 };
        f.faced++;
        if (e.action === 'fold') f.folded++;
        faced.set(e.seat, f);
      }
      if (e.action === 'bet' || e.action === 'raise') betOpen = true;
      if (e.seat === mySeat) continue;
      const r = pre.get(e.seat) ?? { vpip: false, pfr: false };
      if (street === 'preflop') {
        if (e.action === 'call' || e.action === 'raise' || e.action === 'bet') r.vpip = true;
        if (e.action === 'raise' || e.action === 'bet') r.pfr = true;
        pre.set(e.seat, r);
      }
      if (street === 'river' && (e.action === 'bet' || e.action === 'raise')) riverAggr.add(e.seat);
    }
    for (const p of hand.players) {
      if (p.seat === mySeat) continue;
      const m = this.model.get(p.seat) ?? newModel();
      m.hands++;
      const r = pre.get(p.seat);
      if (r?.vpip) m.vpip++;
      if (r?.pfr) m.pfr++;
      const f = faced.get(p.seat);
      if (f) { m.faced += f.faced; m.folded += f.folded; }
      this.model.set(p.seat, m);
    }
    const sd = hand.events.find((e) => e.type === 'showdown');
    if (sd && sd.type === 'showdown') {
      for (const h of sd.hands) {
        if (h.seat === mySeat || !riverAggr.has(h.seat)) continue;
        const m = this.model.get(h.seat)!;
        m.riverBets++;
        if ((h.score >>> 20) < Category.OnePair || (h.score >>> 20) === Category.OnePair && (h.score >> 16 & 0xf) < 8) m.riverBluffs++;
      }
    }
  }
}

/** A beginner's feel for a hand: any pair feels good, draws and the board are ignored. */
const NAIVE = [0.25, 0.62, 0.78, 0.86, 0.9, 0.92, 0.95, 0.97, 0.99, 1];
function naiveStrength(hole: Card[], board: Card[]): number {
  return NAIVE[evaluate([...hole, ...board]) >>> 20]!;
}

function gauss(rng: Rng): number {
  const u = Math.max(1e-9, rng.nextFloat());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng.nextFloat());
}

export { passive, callOrCheck, betTo };
