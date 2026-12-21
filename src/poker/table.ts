import type { Card } from './cards.ts';
import { Hand } from './hand.ts';
import type { Rng } from './rng.ts';

/** One step of a blind schedule. `hands` is how many hands it lasts; the last level lasts forever. */
export interface BlindLevel {
  smallBlind: number;
  bigBlind: number;
  ante?: number;
  hands: number;
}

export interface TableSeat {
  seat: number;
  id: string;
  stack: number;
}

export interface HandSummary {
  handNo: number;
  level: number;
  /** Chips won or lost this hand, by player id. */
  delta: Record<string, number>;
  /** Players who went broke this hand, in seat order. */
  busted: string[];
}

/**
 * A sit-down game: several hands in a row with the same players.
 * Moves the button, raises the blinds by schedule and removes broke players.
 * Used by story matches, free play and tournaments.
 */
export class Table {
  readonly seats: TableSeat[];
  readonly levels: BlindLevel[];
  handNo = 0;
  levelIndex = 0;
  private handsAtLevel = 0;
  private buttonSeat: number;
  current: Hand | null = null;
  readonly history: HandSummary[] = [];

  private readonly rng: Rng;

  constructor(seats: readonly TableSeat[], levels: readonly BlindLevel[], rng: Rng, buttonSeat?: number) {
    this.rng = rng;
    if (seats.length < 2) throw new Error('need two players');
    if (!levels.length) throw new Error('need a blind level');
    const ids = new Set(seats.map((s) => s.id));
    const nums = new Set(seats.map((s) => s.seat));
    if (ids.size !== seats.length || nums.size !== seats.length) throw new Error('duplicate seat or id');
    this.seats = [...seats].sort((a, b) => a.seat - b.seat).map((s) => ({ ...s }));
    this.levels = [...levels];
    this.buttonSeat = buttonSeat ?? this.seats[rng.nextInt(this.seats.length)]!.seat;
  }

  get active(): TableSeat[] {
    return this.seats.filter((s) => s.stack > 0);
  }

  get isOver(): boolean {
    return this.active.length <= 1 && !this.current;
  }

  get level(): BlindLevel {
    return this.levels[this.levelIndex]!;
  }

  get button(): number {
    return this.buttonSeat;
  }

  seatOf(id: string): TableSeat {
    const s = this.seats.find((x) => x.id === id);
    if (!s) throw new Error(`no player ${id}`);
    return s;
  }

  /**
   * Deals the next hand. `deck` fixes the cards (lessons, tests); a function gets the seats in hand order and the
   * button's index, and may return a deck (scripted story hands) or undefined for a shuffled one.
   */
  startHand(deck?: Card[] | ((seats: number[], buttonIndex: number) => Card[] | undefined)): Hand {
    if (this.current) throw new Error('hand in progress');
    const players = this.active;
    if (players.length < 2) throw new Error('table is over');
    // Button moves to the next player still in, clockwise. On the first hand it stays where it was put.
    if (this.handNo > 0 || !players.some((p) => p.seat === this.buttonSeat)) this.buttonSeat = this.nextActiveSeat(this.buttonSeat);
    const buttonIndex = players.findIndex((p) => p.seat === this.buttonSeat);
    const { smallBlind, bigBlind, ante } = this.level;
    const fixed = typeof deck === 'function' ? deck(players.map((p) => p.seat), buttonIndex) : deck;
    this.current = new Hand({ smallBlind, bigBlind, ante }, players.map((p) => ({ seat: p.seat, stack: p.stack })), buttonIndex, fixed ?? this.rng);
    return this.current;
  }

  /** Call once the current hand is over: takes the stacks back and moves on. */
  finishHand(): HandSummary {
    const hand = this.current;
    if (!hand || !hand.isOver) throw new Error('no finished hand');
    const delta: Record<string, number> = {};
    const busted: string[] = [];
    for (const p of hand.players) {
      const s = this.seats.find((x) => x.seat === p.seat)!;
      delta[s.id] = p.stack - s.stack;
      s.stack = p.stack;
      if (p.stack === 0) busted.push(s.id);
    }
    this.handNo++;
    const summary: HandSummary = { handNo: this.handNo, level: this.levelIndex, delta, busted };
    this.history.push(summary);
    this.current = null;
    this.handsAtLevel++;
    if (this.levelIndex < this.levels.length - 1 && this.handsAtLevel >= this.level.hands) {
      this.levelIndex++;
      this.handsAtLevel = 0;
    }
    return summary;
  }

  private nextActiveSeat(from: number): number {
    const act = this.active;
    const after = act.find((s) => s.seat > from);
    return (after ?? act[0]!).seat;
  }
}

/** Blind schedule helper: starts at `bb`, doubles every `every` hands, `steps` times. */
/** Blinds that rise by half each level instead of doubling, rounded to friendly numbers: for heads-up boss matches, where play should matter more than the clock. */
/** The usual live-poker big blinds: each about half again the last. */
const LADDER = [10, 20, 30, 40, 60, 80, 100, 150, 200, 300, 400, 600, 800, 1000, 1500, 2000, 3000, 4000, 6000, 8000, 10000, 15000, 20000];
export function gentleLevels(bb: number, every: number, steps: number): BlindLevel[] {
  let i = LADDER.findIndex((x) => x >= bb);
  if (i < 0) i = LADDER.length - 1;
  const out: BlindLevel[] = [];
  for (let k = 0; k <= steps; k++) {
    const b = LADDER[Math.min(LADDER.length - 1, i + k)]!;
    out.push({ smallBlind: b / 2, bigBlind: b, hands: every });
  }
  return out;
}

export function doublingLevels(bb: number, every: number, steps: number): BlindLevel[] {
  const out: BlindLevel[] = [];
  for (let i = 0; i <= steps; i++) {
    const b = bb * 2 ** i;
    out.push({ smallBlind: b / 2, bigBlind: b, hands: every });
  }
  return out;
}
