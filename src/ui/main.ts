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
import { continueStory, ENDING_COUNT, savedPlace, seenEndings, storyMenu } from './story';
import ART from '../story/art_manifest.json';
import { applySettings, settingsScreen } from './settings';

const stage = document.getElementById('stage')!;
fitStage(stage);
juice.installJuice(stage);
if (TARGET === 'web') (window as unknown as { __juice: typeof juice }).__juice = juice; // 개발 빌드에서만: 연출 확인용
window.addEventListener('pointerdown', () => preloadSfx(['ui_tick', 'chip_bet', 'card_deal', 'card_flip', 'chip_stack', 'win_small', 'win_big', 'lose_soft', 'push_soft', 'coin_shower', 'reel_stop', 'slot_spin', 'roulette_spin', 'dice_throw', 'mission_pass', 'mission_fail']), { once: true });
setLang(lang);
applySettings();
const L = (en: string, ko: string) => (lang === 'ko' ? ko : en);

function title() {
  stage.innerHTML = '';
  const s = el('div', 'screen title');
  const langBtn = el('button', 'btn small lang', t('lang'));
  langBtn.onclick = () => { setLang(lang === 'ko' ? 'en' : 'ko'); title(); };
  const go = (fn: () => void) => () => { sfx('ui_click'); fn(); };
  const row0 = el('div', 'row');
  const started = loadProgress().done.length > 0 || !!savedPlace();
  if (started) { const c = el('button', 'btn gold big', L('Continue', '이어 하기')); c.onclick = go(() => continueStory(stage, title)); row0.append(c); }
  const row1 = el('div', 'row');
  const story = el('button', started ? 'btn' : 'btn gold big', started ? L('Chapters', '장 목록') : L('Start the story', '이야기 시작')); story.onclick = go(() => (started ? storyMenu(stage, title) : continueStory(stage, title)));
  const academy = el('button', 'btn', L('Academy', '아카데미')); academy.onclick = go(academyMenu);
  const setB = el('button', 'btn', L('Settings', '설정')); setB.onclick = go(() => settingsScreen(stage, title));
  row1.append(story, academy, setB);
  const row2 = el('div', 'row');
  const fm = el('button', 'btn gold', L('Vegas free mode', '베이거스 자유 모드')); fm.onclick = go(() => freeMode(stage, title));
  row2.append(fm);
  if (TARGET === 'steam') { // 데스크톱 앱(스팀): 전체 화면과 종료. 종료는 두 번 눌러야 한다
    const fs = el('button', 'btn', L('Fullscreen', '전체 화면'));
    fs.onclick = go(() => { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen?.().catch(() => undefined); });
    const q = el('button', 'btn', L('Quit', '종료')); let armed = false;
    q.onclick = () => { sfx('ui_click'); if (armed) { window.close(); return; } armed = true; q.textContent = L('Click again to quit', '한 번 더 누르면 종료'); setTimeout(() => { armed = false; q.textContent = L('Quit', '종료'); }, 3000); };
    row2.append(fs, q);
  }
  // 타이틀은 장면 위에: 아우렐리안 입구와 로티
  const A = ART as Record<string, string>;
  if (A['BG-aurelian_entrance']) { s.style.backgroundImage = `linear-gradient(rgba(14,8,18,.55), rgba(14,8,18,.85)), url(${A['BG-aurelian_entrance']})`; s.style.backgroundSize = 'cover'; s.style.backgroundPosition = 'center'; }
  const lot = el('img', 'titlesprite') as HTMLImageElement; lot.src = A['lottie-A-smile'] ?? A['01_lottie-A-smile'] ?? ''; lot.onerror = () => lot.remove();
  const seen = seenEndings().length;
  s.append(lot, langBtn, el('h1', '', t('title')), el('h2', '', t('subtitle')), row0, row1, row2);
  if (seen) s.append(el('div', 'foot endings', L(`Endings seen: ${seen} / ${ENDING_COUNT}`, `본 엔딩: ${seen} / ${ENDING_COUNT}`)));
  s.append(el('div', 'foot', t('noMoney')));
  stage.append(s);
}

function academyMenu() {
  stage.innerHTML = '';
  const prog = loadProgress();
  const s = el('div', 'screen menuscreen'); stage.append(s);
  s.append(el('h2', '', L('Academy', '아카데미')), el('div', 'proto', L(`10 questions per lesson, 8 to pass · passed ${prog.passed.length} / ${LESSONS.length}`, `레슨마다 10문제, 8개 맞히면 통과 · 통과 ${prog.passed.length} / ${LESSONS.length}`)));
  const wrap = el('div', 'acadwrap'); s.append(wrap);
  // 주제별로 묶는다: 75개 한 벽 대신
  const GROUPS: [string, string, string][] = [['intro', 'Casino basics', '카지노 기초'], ['blackjack', 'Blackjack', '블랙잭'], ['craps', 'Craps', '크랩스'], ['roulette', 'Roulette', '룰렛'], ['machines', 'Machines', '기계'], ['keno', 'Keno', '키노'], ['bingo', 'Bingo', '빙고'], ['strip', 'Reading the Strip', '스트립 읽기'], ['cards', 'Card tables', '카드 테이블'], ['asian', 'Baccarat and Asian games', '바카라와 아시안 게임'], ['house', 'The house side', '하우스 쪽'], ['vip', 'High limit and VIP', '하이리밋과 VIP']];
  const known = new Set(GROUPS.map(g => g[0]));
  for (const [mod, en, ko] of [...GROUPS, ['', 'More', '기타'] as [string, string, string]]) {
    const ls = LESSONS.filter(l => (mod ? l.module === mod : !known.has(l.module)));
    if (!ls.length) continue;
    const pass = ls.filter(l => prog.passed.includes(l.id)).length;
    wrap.append(el('h4', 'acadhead', `${L(en, ko)} · ${pass}/${ls.length}`));
    const grid = el('div', 'lessongrid'); wrap.append(grid);
    for (const l of ls) {
      const b = el('button', 'btn' + (prog.passed.includes(l.id) ? ' passed' : ''), (lang === 'ko' ? l.title.ko : l.title.en) + (prog.passed.includes(l.id) ? ' ✓' : ''));
      b.onclick = () => lessonScreen(stage, l, academyMenu);
      grid.append(b);
    }
  }
  const back = el('button', 'btn', L('Back', '뒤로')); back.onclick = title; s.append(back);
}

title();

// ?debug: 개발용 훅 (컷인 미리보기)
import { cutin as debugCutin } from './tablekit';
if (typeof location !== 'undefined' && location.search.includes('debug')) (window as unknown as Record<string, unknown>).__cutin = debugCutin;
