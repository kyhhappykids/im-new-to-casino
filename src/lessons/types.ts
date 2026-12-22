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
 * 숫자 보기 세 개를 고른다: 정답의 순위(0~3)를 고르게 뽑고, 정답보다 작은 오답 k개와 큰 오답 3−k개를 만든다.
 * 후보(실제로 흔한 실수)를 먼저 쓰고, 모자라면 뒤집거나(2×정답 − 오답) 정답의 배수로 채운다. step은 반올림 단위.
 */
export function spread(right: number, wrong: number[], step = 1, allowNeg = false): number[] {
  const rd = (x: number) => Math.round(x / step) * step;
  const R = rd(right); const ok = (v: number) => v !== R && (allowNeg || v > 0);
  const cands = [...new Set(wrong.map(rd).filter(ok))];
  const k = Math.floor(Math.random() * 4); // 정답보다 작은 보기 수 (0~3, 고르게)
  const shuffle = <X,>(a: X[]) => a.sort(() => Math.random() - 0.5);
  const lo = shuffle(cands.filter(v => v < R)), hi = shuffle(cands.filter(v => v > R));
  // 후보를 먼저, 모자라면 반대쪽 후보를 정답 기준으로 뒤집고, 그래도 모자라면 정답에서 일정한 간격으로
  const gap = Math.abs(R) > 0 ? Math.abs(R) : Math.max(step, 1);
  const pick = (want: number, own: number[], other: number[], dir: -1 | 1) => {
    const out: number[] = [];
    for (const v of [...own, ...other.map(o => rd(2 * R - o)), ...[0.25, 0.5, 0.75, 1].map(m => rd(R + dir * gap * m)), ...[1, 2, 3, 4].map(m => rd(R + dir * Math.max(step, 1) * m))]) {
      if (out.length >= want) break;
      if (ok(v) && (dir < 0 ? v < R : v > R) && !out.includes(v)) out.push(v);
    }
    return out;
  };
  const below = pick(k, lo, hi, -1), above = pick(3 - k, hi, lo, 1);
  const out = [...below, ...above];
  // 아래쪽을 다 못 채웠으면(양수 제한 등) 위쪽으로 채운다
  if (out.length < 3) for (const v of pick(3, hi, lo, 1)) { if (out.length >= 3) break; if (!out.includes(v)) out.push(v); }
  return out.slice(0, 3);
}
