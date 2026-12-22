// 레슨: 설명 3분 + 실제 테이블 문제 10개, 8개 맞히면 통과 (기획서 아카데미).
import type { Text } from '../story/types';
export type { Text };

export interface Question {
  q: Text;
  /** 보기. 첫 번째가 정답이 아니어도 된다: answer가 정답 번호 */
  choices: Text[];
  answer: number;
  why: Text;
}

export interface Lesson {
  id: string;
  module: 'intro' | 'blackjack' | 'craps' | 'roulette' | 'machines' | 'keno' | 'bingo' | 'strip' | 'cards' | 'asian' | 'house' | 'vip';
  title: Text;
  /** 설명 문단 */
  explain: Text[];
  /** 고정 문제 은행 */
  bank: Question[];
  /** 엔진으로 만드는 문제 (블랙잭 전략). 은행과 섞어서 낸다 */
  generate?: (rand: () => number) => Question;
}

export const QUESTIONS_PER_TEST = 10;
export const PASS_MARK = 8;

/** 시험지: 은행에서 겹치지 않게 뽑고, 모자라면 생성기로 채운다. 보기 순서도 섞는다 */
export function makeTest(l: Lesson, rand: () => number): Question[] {
  const pool = [...l.bank];
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const genShare = l.generate ? Math.max(QUESTIONS_PER_TEST - pool.length, Math.ceil(QUESTIONS_PER_TEST * 0.7)) : 0;
  const out = pool.slice(0, QUESTIONS_PER_TEST - genShare);
  // 생성 문제는 같은 문장이 두 번 나오지 않게 (작은 풀에서 뽑으면 겹친다)
  const seen = new Set(out.map(q => q.q.en)); let tries = 0;
  while (out.length < QUESTIONS_PER_TEST && l.generate) { const q = l.generate(rand); if (seen.has(q.q.en) && tries++ < 20) continue; seen.add(q.q.en); out.push(q); }
  return out.map(q => shuffleChoices(q, rand));
}

function shuffleChoices(q: Question, rand: () => number): Question {
  const order = q.choices.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return { ...q, choices: order.map(i => q.choices[i]), answer: order.indexOf(q.answer) };
}

/**
 * 숫자 보기의 오답 위치를 섞는다: 오답을 정답 기준으로 절반쯤 뒤집어(2×정답 − 오답) 정답이 늘 “두 번째로 작은 수”
 * 같은 고정 자리에 오지 않게 한다. 양수·서로 다름·정답과 다름을 지킨다. step은 반올림 단위.
 */
export function spread(right: number, wrong: number[], step = 1, allowNeg = false): number[] {
  const rd = (x: number) => Math.round(x / step) * step;
  const out: number[] = [];
  for (const w of wrong) {
    const flip = rd(2 * right - w);
    const useFlip = Math.random() < 0.5 && (allowNeg || flip > 0) && flip !== rd(right);
    const v = rd(useFlip ? flip : w);
    if (v !== rd(right) && !out.includes(v) && (allowNeg || v > 0)) out.push(v);
    else if (w !== right && !out.includes(rd(w))) out.push(rd(w));
  }
  return out;
}
