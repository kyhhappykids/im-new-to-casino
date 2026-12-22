// 진입점: 타이틀 → 스토리 / 베이거스 자유 모드 / 아카데미.
import { LESSONS } from '../lessons';
import { freeMode } from './freemode';
import { el, fitStage } from './dom';
import { lang, setLang, t } from './i18n';
import { lessonScreen } from './lesson';
import { loadProgress } from './progress';
import { preloadSfx, sfx } from './sound';
import * as juice from './juice';
import { TARGET } from '../platform/target';
import { storyMenu } from './story';

const stage = document.getElementById('stage')!;
fitStage(stage);
juice.installJuice(stage);
if (TARGET === 'web') (window as unknown as { __juice: typeof juice }).__juice = juice; // 개발 빌드에서만: 연출 확인용
window.addEventListener('pointerdown', () => preloadSfx(['ui_tick', 'chip_bet', 'card_deal', 'card_flip', 'chip_stack', 'win_small', 'win_big', 'lose_soft', 'push_soft', 'coin_shower', 'reel_stop', 'slot_spin', 'roulette_spin', 'dice_throw', 'mission_pass', 'mission_fail']), { once: true });
setLang(lang);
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
  const fm = el('button', 'btn gold', L('Vegas free mode', '베이거스 자유 모드')); fm.onclick = go(() => freeMode(stage, title));
  row2.append(fm);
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

// ?debug: 개발용 훅 (컷인 미리보기)
import { cutin as debugCutin } from './tablekit';
if (typeof location !== 'undefined' && location.search.includes('debug')) (window as unknown as Record<string, unknown>).__cutin = debugCutin;
