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
  while (out.length < QUESTIONS_PER_TEST && l.generate) out.push(l.generate(rand));
  return out.map(q => shuffleChoices(q, rand));
}

function shuffleChoices(q: Question, rand: () => number): Question {
  const order = q.choices.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return { ...q, choices: order.map(i => q.choices[i]), answer: order.indexOf(q.answer) };
}
