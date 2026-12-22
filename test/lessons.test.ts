import { describe, it, expect } from 'vitest';
import { LESSONS, LESSON_BY_ID, makeTest, QUESTIONS_PER_TEST } from '../src/lessons';
import { CHAPTERS } from '../src/story';
import { Xoshiro128 } from '../src/core/rng';

describe('lessons', () => {
  it('every lesson a chapter opens exists', () => {
    for (const ch of CHAPTERS) for (const id of ch.lessons) expect(LESSON_BY_ID[id], `${ch.id} → ${id}`).toBeTruthy();
  });
  it('12 lessons in part 1, 11 in part 2, 10 in part 3, 9 in part 4, 10 in part 5, 8 in part 6, 8 in part 7, 7 in part 8', () => { expect(LESSONS.length).toBe(75); });
  for (const l of LESSONS) it(l.id + ': ten valid questions, en+ko everywhere', () => {
    const rng = new Xoshiro128(42); const r = () => rng.next();
    for (let k = 0; k < 20; k++) {
      const t = makeTest(l, r);
      expect(t.length).toBe(QUESTIONS_PER_TEST);
      for (const q of t) {
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(q.choices.length);
        for (const x of [q.q, q.why, ...q.choices]) { expect(x.en.length).toBeGreaterThan(0); expect(x.ko.length).toBeGreaterThan(0); }
        expect(new Set(q.choices.map(c => c.en)).size).toBe(q.choices.length);
      }
    }
  });
});

import { threshold, CASINOS } from '../src/ui/freemode';
describe('free mode', () => {
  it('40x rule thresholds', () => {
    expect(threshold({ unit: 5, ruleUnit: 5 }, true)).toBe(200);
    expect(threshold({ unit: 5, ruleUnit: 5 }, false)).toBe(5);
    expect(threshold({ unit: 0.2, ruleUnit: 1 }, true)).toBe(40);
  });
  it('every room has a positive edge and minimum', () => {
    for (const c of CASINOS) for (const r of c.rooms) { if (!r.rake && !r.variable) expect(r.edge).toBeGreaterThan(0); expect(r.min).toBeGreaterThan(0); }
    expect(CASINOS.length).toBe(11);
  });
});

import { rakeFor } from '../src/ui/poker';
describe('poker rake', () => {
  it('no flop, no drop', () => { expect(rakeFor(40, false)).toEqual({ rake: 0, drop: 0 }); });
  it('10% in $1 steps, capped at $5, $1 jackpot from $20', () => {
    expect(rakeFor(9, true)).toEqual({ rake: 0, drop: 0 });
    expect(rakeFor(19, true)).toEqual({ rake: 1, drop: 0 });
    expect(rakeFor(37, true)).toEqual({ rake: 3, drop: 1 });
    expect(rakeFor(400, true)).toEqual({ rake: 5, drop: 1 });
  });
});

describe('generated questions', () => {
  it('never show the same choice twice', async () => {
    const { LESSONS } = await import('../src/lessons');
    const { Xoshiro128 } = await import('../src/core/rng');
    const r = new Xoshiro128(11);
    for (const l of LESSONS) {
      if (!l.generate) continue;
      for (let i = 0; i < 150; i++) { const q = l.generate(() => r.next()); const ss = q.choices.map(c => c.en); expect(new Set(ss).size, `${l.id}: ${ss.join(' | ')}`).toBe(ss.length); }
    }
  });
  it('the right answer is rarely the giveaway longest one, and wrong answers are not padded copies of each other', () => {
    let tells = 0; const dups: string[] = [];
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim();
    for (const l of LESSONS) l.bank.forEach((q, k) => {
      const len = q.choices.map(c => c.en.length);
      if (len[q.answer] > 1.3 * Math.max(...len.filter((_, i) => i !== q.answer))) tells++;
      const w = q.choices.filter((_, i) => i !== q.answer).map(c => norm(c.en)).filter(x => /[a-z]{3}/.test(x));
      for (const a of w) for (const b of w) if (a !== b && b.startsWith(a + ' ') && b.length > a.length + 12) dups.push(`${l.id}#${k}: ${a} / ${b}`);
    });
    expect(tells).toBeLessThanOrEqual(8);
    expect(dups).toEqual([]);
  });
});
