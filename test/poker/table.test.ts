import { describe, expect, it } from 'vitest';
import { CharacterBot, StandardBot, viewFor, type Bot } from '../../src/poker/ai/bot.ts';
import { PROFILES } from '../../src/poker/ai/profile.ts';
import { Rng } from '../../src/poker/rng.ts';
import { Table, doublingLevels } from '../../src/poker/table.ts';

function playOut(table: Table, bots: Record<string, Bot>, rng: Rng, maxHands = 2000) {
  const seatId = new Map(table.seats.map((s) => [s.seat, s.id]));
  while (!table.isOver && table.handNo < maxHands) {
    const hand = table.startHand();
    while (!hand.isOver) {
      const seat = hand.toAct!;
      hand.act(bots[seatId.get(seat)!]!.decide(viewFor(hand, seat), rng));
    }
    for (const p of hand.players) bots[seatId.get(p.seat)!]!.handEnded(hand, p.seat);
    table.finishHand();
  }
}

describe('table', () => {
  it('plays a 6-handed game to one winner, keeping every chip', () => {
    for (let g = 0; g < 20; g++) {
      const rng = new Rng(100 + g);
      const ids = ['maddie', 'vera', 'paige', 'chelsea', 'brad', 'mia'];
      const table = new Table(ids.map((id, i) => ({ seat: i * 2 + 1, id, stack: 1500 })), doublingLevels(20, 15, 10), rng);
      const bots: Record<string, Bot> = {};
      for (const id of ids) bots[id] = id === 'maddie' ? new StandardBot() : new CharacterBot(PROFILES[id]!);
      playOut(table, bots, rng);
      expect(table.isOver).toBe(true);
      expect(table.active.length).toBe(1);
      expect(table.active[0]!.stack).toBe(1500 * 6);
      // Every hand's deltas sum to zero.
      for (const h of table.history) expect(Object.values(h.delta).reduce((a, b) => a + b, 0)).toBe(0);
      // Each player busts once at most.
      const busted = table.history.flatMap((h) => h.busted);
      expect(new Set(busted).size).toBe(busted.length);
      expect(busted.length).toBe(5);
    }
  });

  it('moves the button clockwise past empty seats and raises the blinds', () => {
    const rng = new Rng(5);
    const table = new Table([{ seat: 2, id: 'a', stack: 100 }, { seat: 5, id: 'b', stack: 100 }, { seat: 9, id: 'c', stack: 100 }],
      [{ smallBlind: 1, bigBlind: 2, hands: 2 }, { smallBlind: 2, bigBlind: 4, hands: 2 }], rng, 5);
    const buttons: number[] = [];
    const bbs: number[] = [];
    for (let i = 0; i < 4; i++) {
      const hand = table.startHand();
      buttons.push(table.button);
      bbs.push(hand.config.bigBlind);
      while (!hand.isOver) {
        const l = hand.legal();
        hand.act(l.canCheck ? { type: 'check' } : { type: 'fold' });
      }
      table.finishHand();
    }
    expect(buttons).toEqual([5, 9, 2, 5]);
    expect(bbs).toEqual([2, 2, 4, 4]);
  });

  it('refuses a second hand before the first is finished', () => {
    const table = new Table([{ seat: 0, id: 'a', stack: 50 }, { seat: 1, id: 'b', stack: 50 }], doublingLevels(2, 10, 3), new Rng(1));
    table.startHand();
    expect(() => table.startHand()).toThrow();
    expect(() => table.finishHand()).toThrow();
  });
});
