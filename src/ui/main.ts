// 시제품 진입점: 타이틀 → 스토리 / 아카데미 / 테이블 (블랙잭·룰렛·크랩스).
import { LESSONS } from '../lessons';
import { blackjackScreen } from './blackjack';
import { crapsScreen } from './craps';
import { el, fitStage } from './dom';
import { lang, setLang, t } from './i18n';
import { lessonScreen } from './lesson';
import { loadProgress } from './progress';
import { rouletteScreen } from './roulette';
import { sfx } from './sound';
import { storyMenu } from './story';

const stage = document.getElementById('stage')!;
fitStage(stage);
setLang(lang);
/** 시제품의 자유 모드 지갑. 스토리 지갑과 경제는 다음 단계에서 붙인다 */
const wallet = { cash: 1000 };
const L = (en: string, ko: string) => (lang === 'ko' ? ko : en);

function title() {
  stage.innerHTML = '';
  const s = el('div', 'screen title');
  const langBtn = el('button', 'btn small lang', t('lang'));
  langBtn.onclick = () => { setLang(lang === 'ko' ? 'en' : 'ko'); title(); };
  const go = (fn: () => void) => () => { sfx('ui_click'); fn(); };
  const row1 = el('div', 'row');
  const story = el('button', 'btn gold', L('Story', '스토리')); story.onclick = go(() => storyMenu(stage, title));
  const academy = el('button', 'btn', L('Academy', '아카데미')); academy.onclick = go(academyMenu);
  row1.append(story, academy);
  const row2 = el('div', 'row');
  const bj = el('button', 'btn', L('Blackjack', '블랙잭')); bj.onclick = go(() => void blackjackScreen(stage, wallet, title));
  const ro = el('button', 'btn', L('Roulette', '룰렛')); ro.onclick = go(() => void rouletteScreen(stage, wallet, title));
  const cr = el('button', 'btn', L('Craps', '크랩스')); cr.onclick = go(() => void crapsScreen(stage, wallet, title));
  row2.append(bj, ro, cr);
  s.append(langBtn, el('div', 'proto', L('Prototype · Silver Lantern', '시제품 · 실버 랜턴')), el('h1', '', t('title')), el('h2', '', t('subtitle')), row1, row2, el('div', 'foot', t('noMoney')));
  stage.append(s);
}

function academyMenu() {
  stage.innerHTML = '';
  const prog = loadProgress();
  const s = el('div', 'screen menuscreen'); stage.append(s);
  s.append(el('h2', '', L('Academy', '아카데미')), el('div', 'proto', L('Part 1 lessons: 10 questions each, 8 to pass', '1부 레슨: 각 10문제, 8개 맞히면 통과')));
  const grid = el('div', 'lessongrid'); s.append(grid);
  for (const l of LESSONS) {
    const b = el('button', 'btn' + (prog.passed.includes(l.id) ? ' passed' : ''), (lang === 'ko' ? l.title.ko : l.title.en) + (prog.passed.includes(l.id) ? ' ✓' : ''));
    b.onclick = () => lessonScreen(stage, l, academyMenu);
    grid.append(b);
  }
  const back = el('button', 'btn', L('Back', '뒤로')); back.onclick = title; s.append(back);
}

title();
