import { describe, expect, it } from 'vitest';
import { parseCards } from '../../src/poker/cards.ts';
import {
  Category, bestFive, categoryOf, describeScore, evaluate, scoreRanks,
} from '../../src/poker/evaluator.ts';
import { cardsToString } from '../../src/poker/cards.ts';

const score = (s: string) => evaluate(parseCards(s));
const cat = (s: string) => categoryOf(score(s));

describe('categories', () => {
  it.each([
    ['As Ks Qs Js Ts', Category.StraightFlush],
    ['5d 4d 3d 2d Ad', Category.StraightFlush],
    ['9c 9d 9h 9s 2c', Category.FourOfAKind],
    ['Kc Kd Kh 7s 7c', Category.FullHouse],
    ['Ah 9h 7h 4h 2h', Category.Flush],
    ['Tc 9d 8h 7s 6c', Category.Straight],
    ['5c 4d 3h 2s Ac', Category.Straight],
    ['Qc Qd Qh 7s 2c', Category.ThreeOfAKind],
    ['Jc Jd 4h 4s Ac', Category.TwoPair],
    ['8c 8d Kh 7s 2c', Category.OnePair],
    ['Ac Jd 8h 6s 3c', Category.HighCard],
  ])('%s', (hand, expected) => {
    expect(cat(hand)).toBe(expected);
  });
});

describe('ordering', () => {
  it('a straight flush beats four of a kind', () => {
    expect(score('6h 5h 4h 3h 2h')).toBeGreaterThan(score('Ac Ad Ah As Kc'));
  });
  it('the wheel is the lowest straight', () => {
    expect(score('6c 5d 4h 3s 2c')).toBeGreaterThan(score('5c 4d 3h 2s Ac'));
    expect(scoreRanks(score('5c 4d 3h 2s Ac'))).toEqual([3]);
  });
  it('ace-high straight is the highest straight, no wrap-around', () => {
    expect(score('Ac Kd Qh Js Tc')).toBeGreaterThan(score('Kc Qd Jh Ts 9c'));
    expect(cat('Kc Ad 2h 3s 4c')).toBe(Category.HighCard);
  });
  it('kickers decide pairs', () => {
    expect(score('8c 8d Kh 7s 2c')).toBeGreaterThan(score('8h 8s Qh Js Tc'));
    expect(score('8c 8d Kh 7s 3c')).toBeGreaterThan(score('8h 8s Kd 7d 2c'));
  });
  it('two pair: higher top pair, then lower pair, then kicker', () => {
    expect(score('Kc Kd 2h 2s 3c')).toBeGreaterThan(score('Qc Qd Jh Js Ac'));
    expect(score('Kc Kd 5h 5s 3c')).toBeGreaterThan(score('Kh Ks 4h 4s Ac'));
    expect(score('Kc Kd 5h 5s 9c')).toBeGreaterThan(score('Kh Ks 5d 5c 8c'));
  });
  it('full house compares trips first', () => {
    expect(score('3c 3d 3h 2s 2c')).toBeGreaterThan(score('2h 2d 2s Ac Ad'));
  });
  it('flush compares all five cards', () => {
    expect(score('Ah Kh 9h 4h 3h')).toBeGreaterThan(score('Ad Kd 9d 4d 2d'));
  });
  it('identical ranks in different suits split', () => {
    expect(score('Ac Kd 9h 7s 3c')).toBe(score('Ah Ks 9d 7c 3d'));
  });
});

describe('seven cards', () => {
  it('picks the best five', () => {
    expect(cat('As Ks 2d 3c Qs Js Ts')).toBe(Category.StraightFlush);
    expect(cat('9c 9d 9h 9s Kc Kd 2c')).toBe(Category.FourOfAKind);
    expect(scoreRanks(score('9c 9d 9h 9s Kc Kd 2c'))).toEqual([7, 11]);
  });
  it('two trips make a full house with the higher trips on top', () => {
    const s = score('7c 7d 7h 5s 5c 5d 2c');
    expect(categoryOf(s)).toBe(Category.FullHouse);
    expect(scoreRanks(s)).toEqual([5, 3]);
  });
  it('with three pairs the third pair can be the kicker', () => {
    const s = score('Kc Kd 8h 8s 6c 6d 2c');
    expect(categoryOf(s)).toBe(Category.TwoPair);
    expect(scoreRanks(s)).toEqual([11, 6, 4]);
  });
  it('a flush beats a straight on the same board', () => {
    expect(cat('9h 8h 7c 6h 5d 2h Ah')).toBe(Category.Flush);
  });
  it('a wheel straight flush with a higher plain straight still is a straight flush', () => {
    expect(cat('Ah 2h 3h 4h 5h 6c 7d')).toBe(Category.StraightFlush);
  });
  it('six-card hands work', () => {
    expect(cat('As Ad Kh Kd 2c 3c')).toBe(Category.TwoPair);
  });
  it('bestFive returns cards that make the same score', () => {
    const cards = parseCards('Kc Kd 8h 8s 6c 6d 2c');
    const five = bestFive(cards);
    expect(five).toHaveLength(5);
    expect(evaluate(five)).toBe(evaluate(cards));
    expect(cardsToString(five)).toContain('Kc');
  });
});

describe('describe', () => {
  it('names hands', () => {
    expect(describeScore(score('As Ks Qs Js Ts'))).toBe('Royal Flush');
    expect(describeScore(score('Kc Kd Kh 7s 7c'))).toBe('Full House, Kings over Sevens');
    expect(describeScore(score('Tc Td Ks 6h 5c'))).toBe('Pair of Tens, King kicker');
    expect(describeScore(score('5c 5d 3s 3h Ac'))).toBe('Two Pair, Fives and Threes');
    expect(describeScore(score('5c 4d 3s 2h Ac'))).toBe('Straight, Five-High');
  });
});

describe('input checks', () => {
  it('rejects too few or too many cards', () => {
    expect(() => evaluate(parseCards('As Ks Qs Js'))).toThrow();
    expect(() => evaluate(parseCards('As Ks Qs Js Ts 9s 8s 7s'))).toThrow();
  });
});
