import { describe, expect, it } from 'vitest';
import { Card, makeCard, parseCard, rankOf, Shoe } from '../src/core/cards';
import { Xoshiro128 } from '../src/core/rng';
import { anteEdgeExact, pairPlusEdge, PP_COMMON, PP_GOOD, score3, settle3, shouldPlay } from '../src/games/threecard';
import { BIG_TOP_WAR, tieBetEdge, warEdge } from '../src/games/casinowar';
import { BlackjackRound, FREEBET_RULES, handTotal, SPANISH21_RULES, spanishBonus } from '../src/games/blackjack';
const handTotalOf = (c: number[]) => handTotal(c).total;
import { simulate } from '../tools/bj_sim';
import { handName, preflopRaise, score7, settleUth } from '../src/games/uth';
import { houseWay, JOKER, catOf, score2, score5, settlePg, valid } from '../src/games/paigow';
import { simPaiGow } from '../tools/sim_part4';

const C = (s: string) => s.split(' ').map(x => (x === 'JK' ? JOKER : parseCard(x)));

describe('three card poker (exact)', () => {
  it('ante 3.37%, 2.01% of total bet; pair plus 7.28% and 2.32%', () => {
    const e = anteEdgeExact();
    expect(e.edge).toBeCloseTo(0.0337, 4); expect(e.risk).toBeCloseTo(0.0201, 4);
    expect(pairPlusEdge(PP_COMMON)).toBeCloseTo(0.0728, 4); expect(pairPlusEdge(PP_GOOD)).toBeCloseTo(0.0232, 4);
  }, 20000);
  it('straight beats flush with three cards; Q-6-4 rule; dealer qualifies with queen high', () => {
    expect(score3(C('4c 5d 6h'))).toBeGreaterThan(score3(C('2s 9s Ks')));
    expect(shouldPlay(score3(C('Qh 6c 4d')))).toBe(true); expect(shouldPlay(score3(C('Qh 6c 3d')))).toBe(false);
    expect(settle3(C('As Kd 2c'), C('Jh 9c 3d'), true)).toMatchObject({ ante: 1, play: 0, dealerQualified: false });
    expect(settle3(C('2s 3s 4s'), C('Ah Kh Qd'), true, 1)).toMatchObject({ ante: 1, play: 1, bonus: 5, pairPlus: 40 });
  });
});

describe('casino war', () => {
  it('6 decks: war 2.88%, surrender 3.70%, tie bet 18.65%', () => {
    expect(warEdge(BIG_TOP_WAR)).toBeCloseTo(0.0288, 3);
    expect(warEdge(BIG_TOP_WAR, 'surrender')).toBeCloseTo(0.0370, 3);
    expect(tieBetEdge(BIG_TOP_WAR)).toBeCloseTo(0.1865, 3);
  });
});

/** 정해 둔 순서대로 카드를 주는 슈 (첫 딜: 플레이어, 딜러, 플레이어, 딜러) */
class FixedShoe { i = 0; constructor(private cards: Card[]) {} draw() { return this.cards[this.i++]; } }
const deal = (rules: typeof SPANISH21_RULES, s: string, bet = 10) => new BlackjackRound(new FixedShoe(C(s)) as unknown as Shoe, rules, bet);

describe('Spanish 21', () => {
  it('a Spanish shoe has 48 cards a deck and no tens', () => {
    const sh = new Shoe(6, 0.75, new Xoshiro128(1), true);
    const seen: Card[] = []; for (let i = 0; i < 288; i++) seen.push(sh.draw());
    expect(sh.size).toBe(288); expect(seen.some(c => rankOf(c) === 10)).toBe(false);
    expect(seen.filter(c => rankOf(c) === 13).length).toBe(24);
  });
  it('bonuses: 5-card 21 3:2, suited 6-7-8 2:1, spades 7-7-7 3:1, super bonus; none after doubling', () => {
    const up = parseCard('7h');
    expect(spanishBonus({ cards: C('2c 3d 4h 5s 7c'), bet: 10, doubled: false, fromSplit: false }, up)?.mult).toBe(1.5);
    expect(spanishBonus({ cards: C('6d 7d 8d'), bet: 10, doubled: false, fromSplit: false }, up)?.mult).toBe(2);
    expect(spanishBonus({ cards: C('7s 7s 7s'), bet: 10, doubled: false, fromSplit: false }, up)?.mult).toBe(3);
    expect(spanishBonus({ cards: C('7h 7h 7h'), bet: 10, doubled: false, fromSplit: false }, up)?.flat).toBe(1000);
    expect(spanishBonus({ cards: C('7h 7h 7h'), bet: 25, doubled: false, fromSplit: false }, up)?.flat).toBe(5000);
    expect(spanishBonus({ cards: C('6d 7d 8d'), bet: 10, doubled: true, fromSplit: false }, up)).toBeNull();
  });
  it('player 21 beats dealer 21; player blackjack beats dealer blackjack', () => {
    const r = deal(SPANISH21_RULES, 'Kc 9d 5h 2d 6s Qc');  // player K5 hits 6 = 21; dealer 9 2 draws Q = 21
    r.act('hit');
    expect(handTotalOf(r.dealer)).toBe(21);
    expect(r.hands[0].result).toBe('win');
    const bj = deal(SPANISH21_RULES, 'Ac As Kd Kh');     // both blackjack
    if (bj.phase === 'insurance') bj.insure(false);
    expect(bj.hands[0].result).toBe('blackjack');
  });
  it('edge with the card-count coach, redouble and rescue is about 0.45% (published 0.76% H17 without redouble or rescue)', () => {
    const e = simulate(SPANISH21_RULES, 300_000, 3, 10);
    expect(e.edge).toBeGreaterThan(0.0); expect(e.edge).toBeLessThan(0.012);
  });
});

describe('Spanish 21 strategy reads the cards', () => {
  it('hits a four-card 14 against a 4 that a two-card 14 stands on, and chases 6-7 against a 6', async () => {
    const { buildStrategy, bestAction } = await import('../src/games/blackjack');
    const { makeCard } = await import('../src/core/cards');
    const S = buildStrategy(SPANISH21_RULES); const c = (r: number) => makeCard(r, 0); const up = makeCard(4, 1); const six = makeCard(6, 1);
    const ctx = (cards: number[], u = up) => ({ cards: cards.map(c), up: u, canDouble: true, canSplit: false, canSurrender: false });
    expect(bestAction(S, ctx([9, 5]))).toBe('stand');
    expect(bestAction(S, ctx([2, 3, 4, 5]))).toBe('hit');
    expect(bestAction(S, ctx([9, 4], six))).toBe('stand');
    expect(bestAction(S, ctx([6, 7], six))).toBe('hit');
  });
  it('after a double: rescue a hard 15 against an ace, redouble an 11 against a 6', async () => {
    const { buildStrategy, bestAction } = await import('../src/games/blackjack');
    const { makeCard } = await import('../src/core/cards');
    const S = buildStrategy(SPANISH21_RULES); const c = (r: number) => makeCard(r, 0);
    expect(bestAction(S, { cards: [c(5), c(4), c(6)], up: makeCard(14, 1), canDouble: true, canSplit: false, canSurrender: true, doubled: true, doublesLeft: 2 })).toBe('surrender');
    expect(bestAction(S, { cards: [c(2), c(3), c(6)], up: makeCard(6, 1), canDouble: true, canSplit: false, canSurrender: true, doubled: true, doublesLeft: 2 })).toBe('double');
  });
});

describe('Free Bet blackjack', () => {
  it('free double on hard 11: losing costs only the bet, winning pays bet plus free', () => {
    const r = deal(FREEBET_RULES, '6c 9d 5h 8d 2s 9h');  // player 6 5 = 11, dealer 9 8 = 17; double draws 2 → 13, loses
    expect(r.isFree('double')).toBe(true);
    r.act('double');
    expect(r.hands[0]).toMatchObject({ result: 'lose', net: -10, free: 10, bet: 10 });
    const w = deal(FREEBET_RULES, '6c 9d 5h 8d Ks');      // 11 + K = 21 vs 17
    w.act('double'); expect(w.hands[0].net).toBe(20);
  });
  it('dealer 22 pushes standing hands', () => {
    const r = deal(FREEBET_RULES, 'Kc 6d 9h 6s Kd');      // player 19, dealer 6 6 + K = 22
    r.act('stand'); expect(r.hands[0].result).toBe('push');
  });
  it('free split except tens', () => {
    expect(deal(FREEBET_RULES, '8c 9d 8h 7s 2c 3d 9h 9s').isFree('split')).toBe(true);
    expect(deal(FREEBET_RULES, 'Kc 9d Qh 7s').isFree('split')).toBe(false);
  });
  it('edge with the coach strategy is about 1.1% (published about 1.0%)', () => {
    const e = simulate(FREEBET_RULES, 300_000, 4);
    expect(e.edge).toBeGreaterThan(0.005); expect(e.edge).toBeLessThan(0.018);
  });
});

describe('ultimate texas hold\'em', () => {
  it('dealer without a pair: ante pushes, play and blind still play', () => {
    const r = settleUth(C('As Ks'), C('7d 2c'), C('Qs Js Ts 3h 4d'), 10, 40, false); // royal flush vs nothing
    expect(r.player).toBe('royal'); expect(r).toMatchObject({ ante: 0, play: 40, blind: 5000, dealerQualified: false });
  });
  it('small win pushes the blind; a loss takes all three; fold loses ante and blind', () => {
    expect(settleUth(C('As 9d'), C('Kd 7c'), C('Ah 7s 5c 3h Td'), 10, 40, false)).toMatchObject({ ante: 10, play: 40, blind: 0 });
    expect(settleUth(C('Ks 9d'), C('Ad 2c'), C('Ah 7s 5c 3h Td'), 10, 20, false).net).toBe(-40);
    expect(settleUth(C('2s 7d'), C('Ad 2c'), C('Ah 7s 5c 3h Td'), 10, 0, true).net).toBe(-20);
  });
  it('preflop 4x rule', () => {
    expect(preflopRaise(C('3c 3d'))).toBe(true); expect(preflopRaise(C('2c 2d'))).toBe(false);
    expect(preflopRaise(C('Ac 2d'))).toBe(true); expect(preflopRaise(C('Kc 4d'))).toBe(false); expect(preflopRaise(C('Kc 4c'))).toBe(true);
    expect(preflopRaise(C('Qc 7d'))).toBe(false); expect(preflopRaise(C('Jc Td'))).toBe(true);
    expect(handName(score7(C('2c 3d 4h 5s 6c 9d Kh')))).toBe('straight');
  });
});

describe('pai gow poker', () => {
  it('joker: ace, or fills straights and flushes; five aces on top', () => {
    expect(catOf(score5(C('JK Kd Qh Jc Ts')))).toBe(4);
    expect(catOf(score5(C('JK As Ah Ad Ac')))).toBe(9);
    expect(score5(C('JK 9s 9h 4d 3c'))).toBeGreaterThan(score5(C('9d 9c Kh 4s 3h')));   // joker is an ace kicker
    expect(score2(C('JK Kd'))).toBe(score2(C('As Kh')));
  });
  it('wheel is the second-highest straight', () => {
    expect(score5(C('Ac 2d 3h 4s 5c'))).toBeGreaterThan(score5(C('Kc Qd Jh Ts 9c')));
    expect(score5(C('Ac 2d 3h 4s 5c'))).toBeLessThan(score5(C('Ac Kd Qh Js Tc')));
  });
  it('house way: split a full house, split two pair, front must stay lower', () => {
    const fh = houseWay(C('4s 4d 4c 5h 5d 6c JK'));
    expect(fh.front.map(rankOf).sort()).toEqual([5, 5]);
    const tp = houseWay(C('Jc Jd 4h 4s Ad 7c 2h'));
    expect(tp.front.map(rankOf).sort((a, b) => a - b)).toEqual([4, 4]);
    for (const s of [fh, tp]) expect(valid(s)).toBe(true);
  });
  it('copies go to the banker; win both pays 0.95', () => {
    const p = { back: C('Kc Kd 9h 7s 3c'), front: C('Ah Qd') };
    expect(settlePg(p, { back: C('Ks Kh 9d 7c 3h'), front: C('As Qc') }, 1).result).toBe('lose');
    expect(settlePg(p, { back: C('Qs Qh 9d 7c 3h'), front: C('Ks Jc') }, 1).net).toBeCloseTo(0.95, 9);
  });
  it('house way against house way: about 2.7% and about 41% pushes', () => {
    const r = simPaiGow(4000, 5);
    expect(r.push).toBeGreaterThan(0.35); expect(r.push).toBeLessThan(0.48);
    expect(r.edge).toBeGreaterThan(-0.03); expect(r.edge).toBeLessThan(0.09);
  }, 30000);
});
