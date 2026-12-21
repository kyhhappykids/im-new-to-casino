import { describe, it, expect } from 'vitest';
import { Xoshiro128 } from '../src/core/rng';
import { Shoe, parseCard as P } from '../src/core/cards';
import { settle, coverage, houseEdge, WHEELS, RED } from '../src/games/roulette';
import { CrapsTable, passWinProb } from '../src/games/craps';
import { bankerDraws, settleBaccarat, BacHand } from '../src/games/baccarat';
import { handTotal, buildStrategy, bestAction, LANTERN_RULES, SIX_FIVE_RULES, playRound } from '../src/games/blackjack';
import { basicStrategyDecider } from '../src/games/blackjackDecider';
import { evalJob, bestHold, JOB_96 } from '../src/games/videopoker';
import { linePay, classicPay, spinVideo, LUCKY_LANTERN } from '../src/games/slots';

describe('난수와 슈', () => {
  it('같은 시드는 같은 결과', () => {
    const a = new Xoshiro128(42), b = new Xoshiro128(42);
    expect([...Array(5)].map(() => a.int(52))).toEqual([...Array(5)].map(() => b.int(52)));
  });
  it('6덱 슈는 카드마다 6장', () => {
    const s = new Shoe(6, 1, new Xoshiro128(1)); const cnt = new Array(52).fill(0);
    for (let i = 0; i < 312; i++) cnt[s.draw()]++;
    expect(cnt.every(x => x === 6)).toBe(true);
  });
});

describe('룰렛', () => {
  it('휠 칸 수', () => { expect(WHEELS.single.length).toBe(37); expect(WHEELS.double.length).toBe(38); expect(WHEELS.triple.length).toBe(39); });
  it('스트레이트 35배, 레드 18칸', () => {
    expect(settle([{ bet: { kind: 'straight', n: 17 }, amount: 1 }], 17)).toBe(35);
    expect(coverage({ kind: 'red' }).wins.length).toBe(18);
  });
  it('0과 00에서 아웃사이드 베팅은 진다', () => { expect(settle([{ bet: { kind: 'black' }, amount: 5 }], '00')).toBe(-5); });
  it('바스킷(5넘버) 엣지 7.89%', () => { expect(houseEdge({ kind: 'basket' }, 'double')).toBeCloseTo(0.0789, 4); });
});

describe('크랩스', () => {
  it('패스 승률 244/495', () => { expect(passWinProb()).toBeCloseTo(244 / 495, 12); });
  it('컴아웃 7은 패스 승리', () => {
    const t = new CrapsTable(); t.place('pass', 10);
    expect(t.roll([3, 4])[0]).toMatchObject({ result: 'win', net: 10 });
  });
  it('포인트 6 → 오즈 → 메이크', () => {
    const t = new CrapsTable(); const b = t.place('pass', 10); t.roll([2, 4]);
    expect(t.point).toBe(6); t.addOdds(b, 50);
    const r = t.roll([3, 3]); expect(r[0].net).toBe(10 + 60); expect(t.point).toBeNull();
  });
  it('세븐 아웃은 라인과 오즈 모두 잃음', () => {
    const t = new CrapsTable(); const b = t.place('pass', 10); t.roll([4, 6]); t.addOdds(b, 30);
    expect(t.roll([1, 6])[0].net).toBe(-40);
  });
  it('플레이스는 컴아웃에 꺼져 있다', () => {
    const t = new CrapsTable(); t.place('place6', 12);
    expect(t.roll([3, 4])).toHaveLength(0); expect(t.bets).toHaveLength(1);
  });
  it('플레이스 6은 7:6', () => {
    const t = new CrapsTable(); t.place('pass', 10); t.roll([2, 2]); t.place('place6', 12);
    t.bets.find(b => b.kind === 'place6')!.working = true;
    expect(t.roll([1, 5]).find(o => o.bet.kind === 'place6')!.net).toBe(14);
  });
  it('돈 패스는 컴아웃 12에 비김', () => {
    const t = new CrapsTable(); t.place('dontPass', 10);
    expect(t.roll([6, 6])[0].result).toBe('push'); expect(t.bets).toHaveLength(1);
  });
});

describe('바카라', () => {
  it('제3카드 규칙 표', () => {
    expect(bankerDraws(3, 8)).toBe(false); expect(bankerDraws(3, 9)).toBe(true);
    expect(bankerDraws(4, 1)).toBe(false); expect(bankerDraws(4, 2)).toBe(true);
    expect(bankerDraws(5, 4)).toBe(true); expect(bankerDraws(6, 6)).toBe(true); expect(bankerDraws(6, null)).toBe(false);
  });
  it('뱅커 승은 5% 커미션, EZ는 3장 7이면 비김', () => {
    const h: BacHand = { player: [], banker: [P('3s'), P('2h'), P('2d')], pScore: 6, bScore: 7, result: 'banker' };
    expect(settleBaccarat(h, 'banker', 100)).toBe(95);
    expect(settleBaccarat(h, 'banker', 100, { commission: 0, tiePays: 8, ezBaccarat: true })).toBe(0);
  });
});

describe('블랙잭', () => {
  it('소프트 계산', () => {
    expect(handTotal([P('As'), P('6h')])).toEqual({ total: 17, soft: true });
    expect(handTotal([P('As'), P('6h'), P('Td')])).toEqual({ total: 17, soft: false });
    expect(handTotal([P('As'), P('Ah'), P('9d')])).toEqual({ total: 21, soft: true });
  });
  const S = buildStrategy(LANTERN_RULES), H = buildStrategy(SIX_FIVE_RULES);
  const act = (St: typeof S, cards: string[], up: string, split = false) =>
    bestAction(St, { cards: cards.map(P), up: P(up), canDouble: true, canSplit: split, canSurrender: false });
  it('기본 전략 대표 칸 (6덱 S17 DAS)', () => {
    expect(act(S, ['Ts', '6h'], 'Td')).toBe('hit');
    expect(act(S, ['Ts', '2h'], '4d')).toBe('stand');
    expect(act(S, ['Ts', '2h'], '3d')).toBe('hit');
    expect(act(S, ['5s', '6h'], 'Ad')).toBe('hit');
    expect(act(S, ['As', '7h'], '2d')).toBe('stand');
    expect(act(S, ['As', '2h'], '5d')).toBe('double');
    expect(act(S, ['8s', '8h'], 'Td', true)).toBe('split');
    expect(act(S, ['9s', '9h'], '7d', true)).toBe('stand');
    expect(act(S, ['Ts', 'Th'], '6d', true)).toBe('stand');
    expect(act(S, ['5s', '5h'], '9d', true)).toBe('double');
  });
  it('H17에서는 11 대 A 더블', () => { expect(act(H, ['5s', '6h'], 'Ad')).toBe('double'); });
  it('한 판이 정상적으로 끝난다', () => {
    const shoe = new Shoe(6, 0.75, new Xoshiro128(3)); const d = basicStrategyDecider(LANTERN_RULES);
    for (let i = 0; i < 2000; i++) { if (shoe.needsShuffle) shoe.reshuffle(); const r = playRound(shoe, LANTERN_RULES, d); expect(Number.isFinite(r.net)).toBe(true); expect(Math.abs(r.net)).toBeLessThanOrEqual(8); }
  });
});

describe('비디오 포커', () => {
  const h = (s: string) => s.split(' ').map(P);
  it('족보 판정', () => {
    expect(evalJob(h('Ts Js Qs Ks As'))).toBe('royal');
    expect(evalJob(h('As 2h 3d 4c 5s'))).toBe('straight');
    expect(evalJob(h('Js Jh 3d 4c 9s'))).toBe('jacksOrBetter');
    expect(evalJob(h('Ts Th 3d 4c 9s'))).toBe('nothing');
  });
  it('최적 잡기: 로열 4장 > 하이 페어', () => {
    const hand = h('Ts Js Qs Ks Kh'); const { mask } = bestHold(hand, JOB_96);
    expect(mask).toBe(0b01111);
  });
});

describe('슬롯', () => {
  it('라인 판정과 와일드', () => {
    expect(linePay(['CAT', 'WILD', 'CAT', 'RUBY', 'RUBY'])).toBe(30);
    expect(linePay(['WILD', 'WILD', 'WILD', 'WILD', 'WILD'])).toBe(2000);
    expect(linePay(['RUBY', 'CAT', 'CAT', 'CAT', 'CAT'])).toBe(0);
  });
  it('클래식 배당', () => { expect(classicPay(['R7', 'R7', 'R7'])).toBe(200); expect(classicPay(['CHERRY', 'BLANK', 'BLANK'])).toBe(2); });
  it('스핀 결과 구조', () => { const r = spinVideo(LUCKY_LANTERN, new Xoshiro128(9), 1); expect(r.window).toHaveLength(5); expect(r.window[0]).toHaveLength(3); });
});

import { VpOptimizer, holdEvs } from '../src/games/videopoker';
describe('비디오 포커 빠른 최적화', () => {
  it('완전 탐색과 같은 값', () => {
    const opt = new VpOptimizer(JOB_96);
    for (const s of ['Ts Js Qs Ks Kh', '2c 7d 9h Js 4s', 'As Kd 5c 5h 9s']) {
      const hand = s.split(' ').map(P); const a = opt.holdEvs(hand), b = holdEvs(hand, JOB_96);
      for (let m = 0; m < 32; m++) expect(a[m]).toBeCloseTo(b[m], 9);
    }
  }, 60000);
});

describe('roulette wheels', () => {
  for (const [k, w] of Object.entries(WHEELS)) {
    it(k + ': every number once, colours alternate', () => {
      const nums = w.filter((p): p is number => typeof p === 'number' && p > 0);
      expect(new Set(nums).size).toBe(36);
      expect(w.length).toBe(k === 'single' ? 37 : k === 'double' ? 38 : 39);
      for (let i = 0; i < w.length; i++) {
        const a = w[i], b = w[(i + 1) % w.length];
        if (typeof a === 'number' && a > 0 && typeof b === 'number' && b > 0) expect(RED.has(a)).not.toBe(RED.has(b));
      }
    });
  }
});

import { BlackjackRound } from '../src/games/blackjack';
describe('blackjack insurance', () => {
  it('pays 2 to 1 on dealer blackjack, loses half the bet otherwise', () => {
    const shoe = new Shoe(6, 0.75, new Xoshiro128(7));
    let seen = 0;
    for (let i = 0; i < 20000 && seen < 200; i++) {
      if (shoe.needsShuffle) shoe.reshuffle();
      const r = new BlackjackRound(shoe, LANTERN_RULES, 10);
      if (r.phase !== 'insurance') continue;
      seen++;
      r.insure(true);
      expect(r.insurance).toBe(5);
      expect(r.insuranceNet).toBe(r.dealerBlackjack ? 10 : -5);
      while ((r.phase as string) === 'player') r.act('stand');
      const hands = r.hands.reduce((s, h) => s + (h.net ?? 0), 0);
      expect(r.net).toBeCloseTo(hands + r.insuranceNet);
    }
    expect(seen).toBeGreaterThan(50);
  });
});
