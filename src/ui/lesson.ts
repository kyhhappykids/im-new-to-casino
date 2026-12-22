// 레슨 화면: 설명 → 문제 10개 → 결과. 8개 이상 맞히면 통과.
import { Lesson, makeTest, PASS_MARK, Question, QUESTIONS_PER_TEST, HELPLINE } from '../lessons';
import type { Text } from '../lessons';
import { Xoshiro128, cryptoSeed } from '../core/rng';
import { el } from './dom';
import { lang } from './i18n';
import { sfx } from './sound';
import { answerFx } from './juice';
import { markLessonPassed } from './progress';

const tx = (x: Text) => (lang === 'ko' ? x.ko : x.en);
const UI = {
  start: { en: 'Start the test (10 questions)', ko: '시험 시작 (10문제)' }, back: { en: 'Back', ko: '뒤로' },
  next: { en: 'Next', ko: '다음' }, right: { en: 'Right!', ko: '정답!' }, wrong: { en: 'Not quite.', ko: '아쉽네요.' },
  pass: { en: 'Passed: {n} / 10', ko: '통과: {n} / 10' }, fail: { en: 'Not yet: {n} / 10. Eight to pass.', ko: '아직: {n} / 10. 8개를 맞혀야 통과.' },
  again: { en: 'Try again', ko: '다시 풀기' }, lesson: { en: 'Lesson', ko: '레슨' },
};

export function lessonScreen(stage: HTMLElement, l: Lesson, onBack: () => void) {
  stage.innerHTML = '';
  const s = el('div', 'screen menuscreen lesson'); stage.append(s);
  s.append(el('div', 'proto', tx(UI.lesson)), el('h2', '', tx(l.title)));
  const p = el('div', 'panel wide');
  for (const para of l.explain) p.append(el('p', '', tx(para)));
  if (l.id === 'intro_budget') p.append(el('p', 'help', tx(HELPLINE)));
  s.append(p);
  const row = el('div', 'row');
  const go = el('button', 'btn gold', tx(UI.start)); go.onclick = () => { sfx('ui_click'); test(stage, l, onBack); };
  const back = el('button', 'btn', tx(UI.back)); back.onclick = onBack;
  row.append(go, back); s.append(row);
}

function test(stage: HTMLElement, l: Lesson, onBack: () => void) {
  const rng = new Xoshiro128(cryptoSeed());
  const qs: Question[] = makeTest(l, () => rng.next());
  let k = 0, score = 0;
  const s = el('div', 'screen menuscreen lesson');
  stage.innerHTML = ''; stage.append(s);
  function show() {
    s.innerHTML = '';
    const q = qs[k];
    s.append(el('div', 'proto', `${tx(l.title)} · ${k + 1} / ${QUESTIONS_PER_TEST}`), el('h3', 'question', tx(q.q)));
    const opts = el('div', 'options'); s.append(opts);
    const why = el('div', 'panel wide why'); why.style.display = 'none'; s.append(why);
    q.choices.forEach((c, i) => {
      const b = el('button', 'btn option', tx(c)) as HTMLButtonElement;
      b.onclick = () => {
        opts.querySelectorAll('button').forEach(x => ((x as HTMLButtonElement).disabled = true));
        const ok = i === q.answer; if (ok) score++;
        b.classList.add(ok ? 'right' : 'wrongpick');
        (opts.children[q.answer] as HTMLElement).classList.add('right');
        answerFx(b, ok);
        why.style.display = '';
        why.append(el('h4', '', tx(ok ? UI.right : UI.wrong)), el('p', '', tx(q.why)));
        const nb = el('button', 'btn gold', tx(UI.next)); nb.onclick = () => { k++; if (k < qs.length) show(); else result(); };
        why.append(nb);
      };
      opts.append(b);
    });
  }
  function result() {
    const pass = score >= PASS_MARK;
    if (pass) markLessonPassed(l.id);
    s.innerHTML = '';
    s.append(el('h2', '', tx(pass ? UI.pass : UI.fail).replace('{n}', String(score))));
    const row = el('div', 'row');
    const again = el('button', 'btn', tx(UI.again)); again.onclick = () => test(stage, l, onBack);
    const back = el('button', 'btn gold', tx(UI.back)); back.onclick = onBack;
    row.append(again, back); s.append(row);
  }
  show();
}
