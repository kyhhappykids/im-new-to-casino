import { describe, expect, it } from 'vitest';
import { CharacterBot, StandardBot, viewFor, type Bot } from '../../src/poker/ai/bot.ts';
import { equity, countOuts, preflopTop, startingClass } from '../../src/poker/ai/equity.ts';
import { PROFILES, withStars } from '../../src/poker/ai/profile.ts';
import { parseCards } from '../../src/poker/cards.ts';
import { Hand } from '../../src/poker/hand.ts';
import { Rng } from '../../src/poker/rng.ts';
import { headsUp } from '../sim/match.ts';

describe('equity', () => {
  it('ranks starting hands', () => {
    expect(startingClass(parseCards('As Ah'))).toBe('AA');
    expect(startingClass(parseCards('Kd Ad'))).toBe('AKs');
    expect(preflopTop('AA')).toBeLessThan(0.01);
    expect(preflopTop('72o')).toBeGreaterThan(0.95);
  });
  it('estimates known spots', () => {
    const rng = new Rng(1);
    // Aces vs one random hand: about 85%.
    expect(equity(parseCards('As Ah'), [], 1, 4000, rng)).toBeCloseTo(0.85, 1);
    // Nut flush on the river cannot lose to one random hand except a straight flush.
    expect(equity(parseCards('As Ks'), parseCards('2s 7s 9s Jd 4c'), 1, 1000, rng)).toBeGreaterThan(0.97);
  });
  it('counts outs', () => {
    // Four to a flush on the turn: 9 outs (some may also be counted for other improvements).
    const outs = countOuts(parseCards('As Ks'), parseCards('2s 7s 9d Jc'));
    expect(outs.length).toBeGreaterThanOrEqual(9);
  });
});

describe('bots', () => {
  it('only make legal moves at a full table', () => {
    const rng = new Rng(77);
    const ids = Object.keys(PROFILES);
    for (let h = 0; h < 400; h++) {
      const n = 2 + (h % 5);
      const bots: Bot[] = [];
      for (let i = 0; i < n; i++) bots.push(i === 0 ? new StandardBot() : new CharacterBot(PROFILES[ids[(h + i) % ids.length]!]!));
      const players = bots.map((_, i) => ({ seat: i, stack: 200 + rng.nextInt(3000) }));
      const hand = new Hand({ smallBlind: 10, bigBlind: 20 }, players, h % n, rng);
      let guard = 0;
      while (!hand.isOver) {
        expect(++guard).toBeLessThan(300);
        const seat = hand.toAct!;
        hand.act(bots[seat]!.decide(viewFor(hand, seat), rng));
      }
      bots.forEach((b, i) => b.handEnded(hand, i));
    }
  });
  it('a 5-star beats a 1-star most of the time', () => {
    const rng = new Rng(3);
    let strong = 0;
    for (let m = 0; m < 60; m++) {
      const a = new CharacterBot(PROFILES.vera!), b = new CharacterBot(withStars(PROFILES.vera!, 1));
      const r = m % 2 ? headsUp(b, a, rng) : headsUp(a, b, rng);
      if ((m % 2 ? r.winner === 1 : r.winner === 0)) strong++;
    }
    expect(strong).toBeGreaterThan(36);
  });
});
