import { describe, expect, it } from 'vitest';
import { parseCards } from '../../src/poker/cards.ts';
import { classicOuts } from '../../src/poker/outs.ts';

const outs = (h: string, b: string) => classicOuts(parseCards(h), parseCards(b));

describe('classic outs (as lesson L07 teaches them)', () => {
  it('flush draw: 9, plus overcards apart', () => expect(outs('Ah Kh', '2h 7h Jc')).toEqual({ outs: 9, overcards: 6 }));
  it('open-ended straight draw: 8', () => expect(outs('Ts 9d', '8c 7h 2s').outs).toBe(8));
  it('gutshot: 4', () => expect(outs('9h 8d', 'Jc 7s 2h').outs).toBe(4));
  it('flush plus open-ended: 15', () => expect(outs('9h 8h', '7h 6c 2h').outs).toBe(15));
  it('top pair: trips and two pair with both hole cards', () => expect(outs('Kd Qs', 'Kh 7c 2s').outs).toBe(5));
  it('pocket pair: two to a set', () => expect(outs('5c 5d', 'Kh Qs 9c').outs).toBe(2));
  it('never counts a card that pairs the board', () => expect(outs('Ac 5d', '6h 6s 8c')).toEqual({ outs: 0, overcards: 0 }));
  it('on the turn too', () => expect(outs('Ah Kh', '2h 7h Jc 3d').outs).toBe(9));
});
