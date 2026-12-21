/**
 * Heads-up freezeout between two bots: equal stacks, blinds go up every
 * `handsPerLevel` hands, play until one is broke. Used to tune AI strength.
 */
import { Hand } from '../../src/poker/hand.ts';
import { type Bot, viewFor } from '../../src/poker/ai/bot.ts';
import { Rng } from '../../src/poker/rng.ts';

export interface MatchOptions {
  startBB?: number;
  handsPerLevel?: number;
  maxHands?: number;
}

/** Returns 0 if bot A wins, 1 if bot B wins. */
export function headsUp(a: Bot, b: Bot, rng: Rng, opt: MatchOptions = {}): { winner: 0 | 1; hands: number } {
  const startBB = opt.startBB ?? 100;
  const perLevel = opt.handsPerLevel ?? 30;
  const maxHands = opt.maxHands ?? 600;
  let bb = 10;
  const stacks = [startBB * bb, startBB * bb];
  const bots = [a, b];
  let button = rng.nextInt(2);
  let h = 0;
  while (stacks[0]! > 0 && stacks[1]! > 0 && h < maxHands) {
    if (h > 0 && h % perLevel === 0) bb *= 2;
    const hand = new Hand({ smallBlind: bb / 2, bigBlind: bb }, [{ seat: 0, stack: stacks[0]! }, { seat: 1, stack: stacks[1]! }], button, rng);
    let guard = 0;
    while (!hand.isOver) {
      if (++guard > 200) throw new Error('hand did not end');
      const seat = hand.toAct!;
      const action = bots[seat]!.decide(viewFor(hand, seat), rng);
      try {
        hand.act(action);
      } catch (e) {
        throw new Error(`${bots[seat]!.name} made an illegal move ${JSON.stringify(action)}: ${(e as Error).message}`);
      }
    }
    stacks[0] = hand.player(0).stack;
    stacks[1] = hand.player(1).stack;
    a.handEnded(hand, 0);
    b.handEnded(hand, 1);
    button = 1 - button;
    h++;
  }
  const winner: 0 | 1 = stacks[0]! === stacks[1]! ? (rng.nextInt(2) as 0 | 1) : stacks[0]! > stacks[1]! ? 0 : 1;
  return { winner, hands: h };
}
