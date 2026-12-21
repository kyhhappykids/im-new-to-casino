// 시제품 진입점: 타이틀 → 실버 랜턴 블랙잭, 또는 프롤로그 대본 읽기.
import { NAMES, PROLOGUE } from '../story/prologue';
import { blackjackScreen } from './blackjack';
import { el, fitStage } from './dom';
import { lang, setLang, t } from './i18n';
import { sfx } from './sound';

const stage = document.getElementById('stage')!;
fitStage(stage);
setLang(lang);
/** 시제품의 지갑: 스토리에서는 니나가 준 수업료 $200에서 시작하지만, 테이블 시험용으로 넉넉히 둔다 */
const wallet = { cash: 1000 };

function title() {
  stage.innerHTML = '';
  const s = el('div', 'screen title');
  const langBtn = el('button', 'btn small lang', t('lang'));
  langBtn.onclick = () => { setLang(lang === 'ko' ? 'en' : 'ko'); title(); };
  const row = el('div', 'row');
  const play = el('button', 'btn gold', t('play'));
  play.onclick = () => { sfx('ui_click'); void blackjackScreen(stage, wallet, title); };
  const pro = el('button', 'btn', t('prologue'));
  pro.onclick = () => { sfx('ui_click'); reader(0); };
  row.append(play, pro);
  s.append(langBtn, el('div', 'proto', t('prototype')), el('h1', '', t('title')), el('h2', '', t('subtitle')), row, el('div', 'foot', t('noMoney')));
  stage.append(s);
}

/** 프롤로그 읽기: 그림이 아직 없어 무대 이름과 표정만 글로 보인다 */
function reader(start: number) {
  stage.innerHTML = '';
  const s = el('div', 'screen reader');
  stage.append(s);
  let i = start; let bg = ''; let showingNote = false;
  for (let k = 0; k <= start; k++) if (PROLOGUE[k].bg) bg = PROLOGUE[k].bg!;
  const bgName = el('div', 'bgname'); const count = el('div', 'count'); const stageNote = el('div', 'stagenote');
  const box = el('div', 'textbox'); const lesson = el('div', 'lessonbox');
  s.append(bgName, count, stageNote, lesson, box);
  const L = (o: { en: string; ko: string }) => (lang === 'ko' ? o.ko : o.en);
  function show() {
    const line = PROLOGUE[i];
    if (line.bg) bg = line.bg;
    bgName.textContent = bg.replace(/_/g, ' ');
    count.textContent = `${i + 1} / ${PROLOGUE.length}`;
    stageNote.textContent = [line.face ? `face: ${line.face}` : '', line.sfx ? `sfx: ${line.sfx}` : ''].filter(Boolean).join(' · ');
    box.className = 'textbox' + (line.who === 'narr' ? ' narration' : '');
    box.innerHTML = '';
    if (line.who !== 'narr') box.append(el('div', 'name', L(NAMES[line.who])));
    box.append(document.createTextNode(L(line)));
    lesson.style.display = showingNote && line.note ? '' : 'none';
    if (showingNote && line.note) { lesson.innerHTML = ''; lesson.append(el('h4', '', t('coach')), document.createTextNode(L(line.note))); }
  }
  function next() {
    const line = PROLOGUE[i];
    if (line.note && !showingNote) { showingNote = true; show(); return; }
    showingNote = false;
    if (i + 1 >= PROLOGUE.length) { title(); return; }
    i++; sfx('ui_click', 0.3); show();
  }
  s.onclick = next;
  const key = (e: KeyboardEvent) => { if (!stage.contains(s)) { window.removeEventListener('keydown', key); return; } if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') next(); if (e.key === 'Escape') title(); };
  window.addEventListener('keydown', key);
  show();
}

title();
