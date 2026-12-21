import { describe, expect, it } from 'vitest';
import { type Card, newDeck, parseCard, parseCards } from '../../src/poker/cards.ts';
import { Hand, handNet, type HandConfig, type PlayerInit } from '../../src/poker/hand.ts';

const BLINDS: HandConfig = { smallBlind: 5, bigBlind: 10 };

/**
 * Builds a deck so that the players (by index) get the given hole cards and
 * the board comes out as given. Unlisted cards are filled from the rest.
 */
function stacked(n: number, button: number, holes: string[], board = ''): Card[] {
  const hole = holes.map((h) => parseCards(h));
  const boardCards = board ? parseCards(board) : [];
  const used = new Set<Card>([...hole.flat(), ...boardCards]);
  const rest = newDeck().filter((c) => !used.has(c));
  const take = () => rest.shift()!;
  const deck: Card[] = [];
  for (let round = 0; round < 2; round++)
    for (let k = 1; k <= n; k++) {
      const i = (button + k) % n;
      deck.push(hole[i]?.[round] ?? take());
    }
  const b = [...boardCards];
  const next = () => b.shift() ?? take();
  deck.push(take(), next(), next(), next()); // burn + flop
  deck.push(take(), next()); // burn + turn
  deck.push(take(), next()); // burn + river
  return [...deck, ...rest];
}

const seats = (...stacks: number[]): PlayerInit[] => stacks.map((stack, seat) => ({ seat, stack }));

describe('blinds and order', () => {
  it('heads-up: button posts the small blind and acts first before the flop, last after', () => {
    const h = new Hand(BLINDS, seats(1000, 1000), 0, stacked(2, 0, []));
    expect(h.player(0).bet).toBe(5);
    expect(h.player(1).bet).toBe(10);
    expect(h.toAct).toBe(0);
    h.act({ type: 'call' });
    expect(h.toAct).toBe(1); // big blind option
    h.act({ type: 'check' });
    expect(h.phase).toBe('flop');
    expect(h.toAct).toBe(1);
  });

  it('three-handed: blinds left of the button, button acts first before the flop', () => {
    const h = new Hand(BLINDS, seats(1000, 1000, 1000), 0, stacked(3, 0, []));
    expect(h.player(1).bet).toBe(5);
    expect(h.player(2).bet).toBe(10);
    expect(h.toAct).toBe(0);
  });

  it('six-handed: first to act is left of the big blind; after the flop the first live seat left of the button', () => {
    const h = new Hand(BLINDS, seats(1000, 1000, 1000, 1000, 1000, 1000), 3, stacked(6, 3, []));
    expect(h.player(4).bet).toBe(5);
    expect(h.player(5).bet).toBe(10);
    expect(h.toAct).toBe(0);
    for (let i = 0; i < 4; i++) h.act({ type: 'call' }); // seats 0,1,2,3
    h.act({ type: 'fold' }); // seat 4 (SB)
    h.act({ type: 'check' }); // seat 5 (BB)
    expect(h.phase).toBe('flop');
    expect(h.toAct).toBe(5); // SB folded, so BB is first
  });

  it('the big blind gets the option and may raise when everyone limps', () => {
    const h = new Hand(BLINDS, seats(1000, 1000, 1000), 0, stacked(3, 0, []));
    h.act({ type: 'call' });
    h.act({ type: 'call' });
    expect(h.toAct).toBe(2);
    const l = h.legal();
    expect(l.canCheck).toBe(true);
    expect(l.raiseType).toBe('raise');
    expect(l.minTo).toBe(20);
  });

  it('antes are dead money outside the bet', () => {
    const h = new Hand({ smallBlind: 5, bigBlind: 10, ante: 2 }, seats(100, 100, 100), 0, stacked(3, 0, []));
    expect(h.potTotal).toBe(6 + 15);
    expect(h.player(2).bet).toBe(10);
    expect(h.player(2).stack).toBe(88);
  });
});

describe('bet sizes', () => {
  it('minimum raise is the size of the last full raise', () => {
    const h = new Hand(BLINDS, seats(1000, 1000, 1000), 0, stacked(3, 0, []));
    expect(h.legal().minTo).toBe(20);
    h.act({ type: 'raise', to: 35 }); // raise of 25
    expect(h.legal().minTo).toBe(60);
    expect(() => h.act({ type: 'raise', to: 59 })).toThrow();
  });

  it('first bet after the flop must be at least the big blind', () => {
    const h = new Hand(BLINDS, seats(1000, 1000), 0, stacked(2, 0, []));
    h.act({ type: 'call' });
    h.act({ type: 'check' });
    const l = h.legal();
    expect(l.raiseType).toBe('bet');
    expect(l.minTo).toBe(10);
    expect(() => h.act({ type: 'bet', to: 9 })).toThrow();
  });

  it('a short stack may go all-in for less than a minimum raise', () => {
    const h = new Hand(BLINDS, seats(1000, 1000, 25), 0, stacked(3, 0, []));
    h.act({ type: 'call' }); // seat 0
    h.act({ type: 'call' }); // seat 1 SB
    const l = h.legal(); // seat 2 BB with 15 behind
    expect(l.maxTo).toBe(25);
    expect(l.minTo).toBe(20);
    h.act({ type: 'raise', to: 25 });
    expect(h.player(2).allIn).toBe(true);
  });

  it('an all-in for less than a full raise does not reopen raising for players who already acted', () => {
    // Postflop, 4 players. A bets 100, B calls, C all-in to 150 (raise of 50 < 100).
    const h = new Hand(BLINDS, seats(1000, 1000, 160, 1000), 0, stacked(4, 0, []));
    // preflop: everyone calls 10, BB checks
    h.act({ type: 'call' }); // 3
    h.act({ type: 'call' }); // 0
    h.act({ type: 'call' }); // 1 SB
    h.act({ type: 'check' }); // 2 BB
    expect(h.phase).toBe('flop');
    expect(h.toAct).toBe(1);
    h.act({ type: 'bet', to: 100 }); // 1
    h.act({ type: 'raise', to: 150 }); // 2 all-in (had 150 behind)
    expect(h.player(2).allIn).toBe(true);
    h.act({ type: 'call' }); // 3 had not acted: may call
    expect(h.toAct).toBe(0);
    expect(h.legal().raiseType).toBe('raise'); // seat 0 has not acted on this street yet
    h.act({ type: 'call' });
    expect(h.toAct).toBe(1);
    const l = h.legal();
    expect(l.raiseType).toBeNull(); // seat 1 bet 100 and faces only an incomplete raise
    expect(l.callAmount).toBe(50);
  });

  it('cumulative incomplete raises reopen action', () => {
    // A bets 100; B all-in 150; C all-in 220. A faces 120 more = full raise.
    const h = new Hand(BLINDS, seats(1000, 160, 230, 1000), 0, stacked(4, 0, []));
    h.act({ type: 'call' }); // 3
    h.act({ type: 'call' }); // 0
    h.act({ type: 'call' }); // 1
    h.act({ type: 'check' }); // 2
    // flop, seat 1 first
    h.act({ type: 'check' }); // 1
    h.act({ type: 'check' }); // 2
    h.act({ type: 'bet', to: 100 }); // 3
    h.act({ type: 'call' }); // 0
    h.act({ type: 'raise', to: 150 }); // 1 all-in, incomplete
    h.act({ type: 'raise', to: 220 }); // 2 all-in, incomplete on its own (70) but 120 over seat 3's bet
    expect(h.toAct).toBe(3);
    expect(h.legal().raiseType).toBe('raise');
  });

  it('cannot raise when everyone else is all-in', () => {
    const h = new Hand(BLINDS, seats(1000, 50), 0, stacked(2, 0, []));
    h.act({ type: 'call' });
    h.act({ type: 'raise', to: 50 }); // BB all-in
    const l = h.legal();
    expect(l.raiseType).toBeNull();
    expect(l.callAmount).toBe(40);
  });

  it('illegal actions throw and change nothing', () => {
    const h = new Hand(BLINDS, seats(1000, 1000, 1000), 0, stacked(3, 0, []));
    const before = JSON.stringify(h.players);
    expect(() => h.act({ type: 'check' })).toThrow();
    expect(() => h.act({ type: 'bet', to: 50 })).toThrow();
    expect(() => h.act({ type: 'raise', to: 2000 })).toThrow();
    expect(JSON.stringify(h.players)).toBe(before);
  });
});

describe('endings', () => {
  it('everyone folds: the bettor wins and gets the uncalled part back', () => {
    const h = new Hand(BLINDS, seats(1000, 1000, 1000), 0, stacked(3, 0, []));
    h.act({ type: 'raise', to: 100 });
    h.act({ type: 'fold' });
    h.act({ type: 'fold' });
    expect(h.isOver).toBe(true);
    expect(h.result!.showdown).toBe(false);
    expect(h.player(0).stack).toBe(1015);
    expect(h.events.some((e) => e.type === 'refund' && e.seat === 0 && e.amount === 90)).toBe(true);
  });

  it('a short all-in with the best hand wins only the main pot', () => {
    const deck = stacked(3, 0, ['Kc Kd', 'Ac Ad', 'Qc Qd'], '2h 7s 9d Jc 3s');
    const h = new Hand(BLINDS, seats(1000, 100, 1000), 0, deck);
    h.act({ type: 'raise', to: 300 }); // seat 0
    expect(h.legal().raiseType).toBeNull(); // seat 1 cannot even cover the call
    expect(h.legal().callIsAllIn).toBe(true);
    h.act({ type: 'call' }); // seat 1 all-in for less
    h.act({ type: 'call' }); // seat 2
    expect(h.phase).toBe('flop');
    h.act({ type: 'bet', to: 200 }); // seat 2 first after button
    h.act({ type: 'call' }); // seat 0
    h.act({ type: 'check' }); h.act({ type: 'check' }); // turn
    h.act({ type: 'check' }); h.act({ type: 'check' }); // river
    expect(h.isOver).toBe(true);
    expect(h.result!.pots.map((p) => p.amount)).toEqual([300, 800]);
    expect(h.player(1).stack).toBe(300); // AA wins the main pot
    expect(h.player(0).stack).toBe(1000 - 500 + 800); // KK wins the side pot
    expect(h.player(2).stack).toBe(500);
  });

  it('everyone all-in before the flop: the board runs out', () => {
    const deck = stacked(2, 0, ['As Ah', 'Kd Kc'], '2c 7d 9h 4s 3c');
    const h = new Hand(BLINDS, seats(500, 500), 0, deck);
    h.act({ type: 'raise', to: 500 });
    h.act({ type: 'call' });
    expect(h.isOver).toBe(true);
    expect(h.board).toHaveLength(5);
    expect(h.player(0).stack).toBe(1000);
    expect(h.player(1).stack).toBe(0);
  });

  it('a split pot gives the odd chip to the first winner left of the button', () => {
    // Board plays (aces full of sevens) for both remaining players.
    const deck = stacked(3, 0, ['2c 3d', '4h 5s', '2h 3s'], 'Ah Ad As 7c 7d');
    const h = new Hand({ smallBlind: 1, bigBlind: 2 }, seats(100, 100, 100), 0, deck);
    h.act({ type: 'call' }); // seat 0
    h.act({ type: 'fold' }); // seat 1 (SB) leaves 1 chip: pot 5
    h.act({ type: 'check' }); // seat 2 BB
    for (let i = 0; i < 6; i++) h.act({ type: 'check' });
    expect(h.isOver).toBe(true);
    expect(h.player(2).stack).toBe(101); // first winner left of the button gets 3
    expect(h.player(0).stack).toBe(100);
    expect(h.player(1).stack).toBe(99);
  });
});

describe('scripted deck', () => {
  it('deals the cards we asked for', () => {
    const h = new Hand(BLINDS, seats(1000, 1000), 1, stacked(2, 1, ['As Ks', '2d 2c'], 'Qs Js Ts 3h 4h'));
    expect(h.player(0).hole).toEqual(parseCards('As Ks'));
    expect(h.player(1).hole).toEqual(parseCards('2d 2c'));
    h.act({ type: 'call' });
    h.act({ type: 'check' });
    expect(h.board).toEqual([parseCard('Qs'), parseCard('Js'), parseCard('Ts')]);
  });
});

describe('handNet', () => {
  it('both players all-in from the blinds: nets match the final stacks and sum to zero', () => {
    const h = new Hand(BLINDS, seats(4, 8), 0, stacked(2, 0, ['As Ah', '7c 2d'], 'Kd Qs 9h 4c 3s'));
    expect(h.isOver).toBe(true);
    expect(handNet(h.events, 0)).toBe(h.player(0).stack - 4);
    expect(handNet(h.events, 1)).toBe(h.player(1).stack - 8);
    expect(handNet(h.events, 0) + handNet(h.events, 1)).toBe(0);
    expect(handNet(h.events, 0)).toBe(4);
  });
  it('a walk wins only the small blind', () => {
    const h = new Hand(BLINDS, seats(1000, 1000), 0, stacked(2, 0, []));
    h.act({ type: 'fold' });
    expect(handNet(h.events, 1)).toBe(5);
    expect(handNet(h.events, 0)).toBe(-5);
  });
});
