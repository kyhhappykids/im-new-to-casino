// 문제 은행 점검: 정답이 다른 보기보다 눈에 띄게 긴 문제 (“가장 긴 답” 찍기가 통하는 문제)
import { LESSONS } from '../src/lessons';
let n = 0, total = 0;
for (const l of LESSONS) for (const [k, q] of l.bank.entries()) {
  total++;
  const len = q.choices.map(c => c.en.length); const right = len[q.answer]; const others = len.filter((_, i) => i !== q.answer);
  if (right > Math.max(...others) * 1.3) { n++; if (process.argv[2] === 'list') console.log(`${l.id}#${k}\t${q.choices[q.answer].en}\t||\t${q.choices.filter((_, i) => i !== q.answer).map(c => c.en).join(' | ')}`); }
}
console.log(`longest-answer tells: ${n} of ${total} bank questions`);
