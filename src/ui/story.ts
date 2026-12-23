// 스토리: 장 고르기, 대본 읽기, 장 끝 정리(레슨·미션). 그림이 아직 없으면 무대 이름과 자리표시만 보인다.
import { settings } from './settings';
import { loadFlags, setFlag } from './flags';
import ART from '../story/art_manifest.json';
import { CHAPTERS, ENDINGS, outfit, NAMES, spriteId } from '../story';
import type { Chapter, Line, Text } from '../story';
import { LESSON_BY_ID } from '../lessons';
import { loadProgress, saveProgress } from './progress';
import { storage } from '../platform/storage';
import { el } from './dom';
import { lang, t } from './i18n';
import { sfx } from './sound';
import { lessonScreen } from './lesson';
import { hasMission, missionDone, startMission } from './missions';
import { blackjackScreen } from './blackjack';
import { SPEAKER_NUM } from './speakers';
import { freeMode, freeRecord } from './freemode';
import { SIX_FIVE_RULES } from '../games/blackjack';

/** 대본 중간에 직접 치는 판. 끝나면 done()으로 읽기에 돌아온다 */
const PLAYS: Record<string, (stage: HTMLElement, done: () => void) => void> = {
  // 프롤로그: 아우렐리안 파티 피트 6:5, 아무것도 배우기 전. 코치는 꺼져 있고, 8판 뒤 영수증
  aurelian_party: (stage, done) => void blackjackScreen(stage, { cash: 5000 }, done, {
    svg: 'blackjack_aurelian_party', header: 'THE AURELIAN · PARTY PIT $15–$1,000 · 6D H17 6:5', rules: SIX_FIVE_RULES, min: 15, max: 1000,
    edge: 0.0203, ratedEdge: 0.025, compRate: 0.3, buyins: [5000], house: { en: 'The Aurelian', ko: '아우렐리안' },
  }, { autoBuyin: 5000, endAfter: 8, coachOff: true, status: () => (lang === 'ko' ? '로티의 첫 여덟 판. 아직 아무도 아무것도 가르쳐 주지 않았다. 마음 가는 대로 쳐 보자.' : 'Lottie’s first eight hands. Nobody has taught her anything yet. Play however feels right.') }),
};

const MANIFEST = ART as Record<string, string>;
const tx = (x: Text) => (lang === 'ko' ? x.ko : x.en);
const NUM: Record<string, string> = SPEAKER_NUM;
const EXTRA: Record<string, string> = { grandma: 'EX-grandma_slots', cashier: 'EX-cage_clerk', pit: 'EX-pitboss', dealer: 'EX-dealer_f', driver: 'EX-limo_driver' };

const UI = {
  story: { en: 'Story', ko: '스토리' }, locked: { en: 'Locked', ko: '잠김' }, done: { en: 'Done', ko: '완료' },
  read: { en: 'Read', ko: '읽기' }, mission: { en: 'Mission', ko: '미션' }, lessons: { en: 'Lessons', ko: '레슨' },
  passed: { en: 'passed', ko: '통과' }, chapterDone: { en: 'Chapter complete', ko: '장 완료' }, next: { en: 'Next chapter', ko: '다음 장' },
  back: { en: 'Back', ko: '뒤로' }, prologue: { en: 'Prologue', ko: '프롤로그' }, chapter: { en: 'Chapter', ko: '장' },
  retry: { en: 'Go back to Chapter {n}', ko: '{n}장으로 돌아가기' }, cont: { en: 'Continue', ko: '계속' }, startMission: { en: 'Start the mission', ko: '미션 시작' }, record: { en: 'Your own record', ko: '나의 기록' }, endingN: { en: 'Ending {n} of {t} · seen {s}', ko: '엔딩 {t}개 중 {n}번 · 본 엔딩 {s}개' }, seeEnding: { en: 'See the ending', ko: '엔딩 보기' }, credits: { en: 'Thank you for playing', ko: '플레이해 주셔서 고맙습니다' }, stillOpen: { en: 'Vegas is still open', ko: '베이거스는 아직 열려 있다' }, marker: { en: 'Marker · $25,000', ko: '마커 · $25,000' }, due: { en: 'due in {n} days', ko: '{n}일 남음' }, paid: { en: 'PAID, early', ko: '상환 완료, 기한 전' }, gap: { en: 'The true ending needs every part’s final mission and at least 54 missions ({n} so far). Missing finales:', ko: '트루 엔딩에는 각 부의 마지막 미션 전부와 미션 54개 이상이 필요하다 (지금 {n}개). 남은 마지막 미션:' }, recMissions: { en: 'Missions cleared: {m} of {t}', ko: '통과한 미션: {t}개 중 {m}개' }, recLessons: { en: 'Academy lessons passed: {p} of {t}', ko: '통과한 아카데미 레슨: {t}개 중 {p}개' }, recCard: { en: 'Your Vegas Players Card: {tier} · {h} hours at the tables · overall {net}', ko: '나의 베이거스 플레이어스 카드: {tier} · 테이블 {h}시간 · 전체 결과 {net}' }, auto: { en: 'Auto', ko: '자동' }, log: { en: 'Log', ko: '지난 대사' }, menu: { en: 'Chapters', ko: '장 목록' }, skip: { en: 'Skip the mission for now', ko: '미션은 나중에' }, reward: { en: 'First clear: +$200 trip money for Vegas free mode', ko: '첫 통과: 베이거스 자유 모드 여행 자금 +$200' },
};

/** 장 번호는 전체 통틀어 센다: 1부 1~9장, 2부 10~18장 … (기획서 표) */
function chapterLabel(ch: Chapter) { const n = (ch.part - 1) * 9 + ch.no; return ch.part === 0 ? tx(UI.prologue) : lang === 'ko' ? `${ch.part}부 ${n}장` : `Part ${ch.part} · ${tx(UI.chapter)} ${n}`; }

/** 장 목록 */
export function storyMenu(stage: HTMLElement, onBack: () => void) {
  stage.innerHTML = '';
  const prog = loadProgress();
  const s = el('div', 'screen menuscreen'); stage.append(s);
  s.append(el('h2', '', tx(UI.story)));
  const list = el('div', 'chlist'); s.append(list);
  let lastOpen: HTMLElement | null = null;
  CHAPTERS.forEach((ch, i) => {
    const open = i === 0 || prog.done.includes(CHAPTERS[i - 1].id);
    const row = el('div', 'chrow' + (open ? '' : ' locked'));
    const head = el('div', 'chhead');
    if (!open) {
      // 아직 닿지 않은 장은 제목과 미션을 숨긴다: 다음이 궁금하도록
      head.append(el('span', 'chno', chapterLabel(ch)), el('span', 'chtitle', '· · ·'));
      row.append(head); list.append(row); return;
    }
    head.append(el('span', 'chno', chapterLabel(ch)), el('span', 'chtitle', tx(ch.title)));
    if (prog.done.includes(ch.id)) head.append(el('span', 'chdone', tx(UI.done)));
    row.append(head);
    const sub = el('div', 'chsub', `${tx(UI.mission)}: ${tx(ch.mission)}`); row.append(sub);
    const btns = el('div', 'chbtns');
    const rb = el('button', 'btn small gold', open ? tx(UI.read) : tx(UI.locked)) as HTMLButtonElement;
    rb.disabled = !open; rb.onclick = () => { sfx('ui_click'); reader(stage, ch, () => storyMenu(stage, onBack)); };
    btns.append(rb);
    if (hasMission(ch.id)) {
      const mb = el('button', 'btn small' + (missionDone(ch.id) ? ' passed' : ''), tx(UI.mission) + (missionDone(ch.id) ? ' ✓' : '')) as HTMLButtonElement;
      mb.disabled = !open; mb.onclick = () => startMission(stage, ch.id, () => (ch.finalEnding && missionDone(ch.id) && prog.done.includes(ch.id) ? resolveFinal(stage, ch, () => storyMenu(stage, onBack)) : storyMenu(stage, onBack)));
      btns.append(mb);
    }
    for (const id of ch.lessons) {
      const l = LESSON_BY_ID[id]; if (!l) continue;
      const lb = el('button', 'btn small', tx(l.title) + (prog.passed.includes(id) ? ` ✓` : '')) as HTMLButtonElement;
      lb.disabled = !open; lb.onclick = () => lessonScreen(stage, l, () => storyMenu(stage, onBack));
      btns.append(lb);
    }
    row.append(btns); list.append(row);
    if (open) lastOpen = row;
  });
  requestAnimationFrame(() => lastOpen?.scrollIntoView({ block: 'center' })); // 지금 할 장으로
  const back = el('button', 'btn', tx(UI.back)); back.onclick = onBack; s.append(back);
}

/** 대본 읽기 */
/** 읽던 자리: 장 id와 줄 번호. 타이틀의 “이어 하기”가 쓴다 */
export function savedPlace(): { id: string; i: number } | null { try { const p = JSON.parse(storage.getItem('reading') ?? 'null'); return p && typeof p.id === 'string' ? p : null; } catch { return null; } }
function savePlace(id: string, i: number) { try { storage.setItem('reading', JSON.stringify({ id, i })); } catch { /* ignore */ } }
/** 이어 하기: 읽던 자리, 없으면 아직 안 끝낸 첫 장 */
export function continueStory(stage: HTMLElement, onBack: () => void) {
  const p = savedPlace(); const prog = loadProgress(); const done = prog.done;
  // 다 읽었는데 미션을 안 한 마지막 장이 있으면 그 장 끝 화면부터 (미션 시작이 첫 버튼)
  const lastRead = [...CHAPTERS].reverse().find(c => done.includes(c.id));
  if (lastRead && hasMission(lastRead.id) && !(prog.missions ?? []).includes(lastRead.id) && (!p || p.i === 0)) { chapterEnd(stage, lastRead, () => storyMenu(stage, onBack)); return; }
  const ch = (p && CHAPTERS.find(c => c.id === p.id)) || CHAPTERS.find(c => !done.includes(c.id)) || CHAPTERS[CHAPTERS.length - 1];
  reader(stage, ch, () => storyMenu(stage, onBack), p && p.id === ch.id ? p.i : 0);
}
export function reader(stage: HTMLElement, ch: Chapter, onDone: () => void, startAt = 0, resume = false) {
  stage.innerHTML = '';
  const s = el('div', 'screen reader'); stage.append(s);
  const bgImg = el('img', 'bg') as HTMLImageElement; const cgImg = el('img', 'cg') as HTMLImageElement;
  const sprite = el('img', 'sprite') as HTMLImageElement; const ghost = el('div', 'ghost');
  const bgName = el('div', 'bgname'); const count = el('div', 'count'); const sign = el('div', 'tablesign');
  const box = el('div', 'textbox'); const lesson = el('div', 'lessonbox'); const choices = el('div', 'choices');
  s.append(bgImg, cgImg, ghost, sprite, bgName, count, sign, lesson, box, choices);
  if (!location.search.includes('debug')) bgName.style.display = 'none'; // 배경·CG 번호는 개발용
  // 1부 내내 보이는 마커 시계: 이야기의 판돈을 화면에 (8장에서 빅터가 “11일”이라고 한다, 9장에서 갚는다)
  const MARKER_DAYS: Record<string, number> = { p1c1: 29, p1c2: 27, p1c3: 25, p1c4: 22, p1c5: 19, p1c6: 16, p1c7: 13, p1c8: 11, p1c9: 0 };
  if (ch.id in MARKER_DAYS) { const mk = el('div', 'markerclock'); mk.append(el('b', '', tx(UI.marker)), el('span', '', MARKER_DAYS[ch.id] ? tx(UI.due).replace('{n}', String(MARKER_DAYS[ch.id])) : tx(UI.paid))); if (!MARKER_DAYS[ch.id]) mk.classList.add('paid'); s.append(mk); }
  // 자동 넘김과 지난 대사
  const tools = el('div', 'rtools');
  const autoB = el('button', 'btn small', tx(UI.auto)); const logB = el('button', 'btn small', tx(UI.log)); const menuB = el('button', 'btn small', tx(UI.menu));
  tools.append(autoB, logB, menuB); s.append(tools);
  let auto = false, autoT = 0;
  const armAuto = () => { clearTimeout(autoT); if (!auto) return; if (cardUp) { autoT = window.setTimeout(() => { if (stage.contains(s) && auto) next(); }, 1800); return; } const l = lines[i]; if (!l || l.choice || l.play) return; const len = (lang === 'ko' ? l.ko : l.en)?.length ?? 40; autoT = window.setTimeout(() => { if (stage.contains(s) && auto) next(); }, (1400 + len * 45) * settings().autoSpeed); };
  autoB.onclick = e => { e.stopPropagation(); auto = !auto; autoB.classList.toggle('gold', auto); sfx('ui_click'); armAuto(); };
  logB.onclick = e => {
    e.stopPropagation(); auto = false; autoB.classList.remove('gold');
    const m = el('div', 'modal'); const p = el('div', 'panel backlog');
    p.append(el('h3', '', tx(UI.log)));
    const list = el('div', 'loglist');
    for (let k = Math.max(0, i - 40); k <= i && k < lines.length; k++) { const l = lines[k]; const row = el('p', l.who === 'narr' ? 'narr' : ''); if (l.who !== 'narr') row.append(el('b', '', tx(NAMES[l.who]) + '  ')); row.append(document.createTextNode((lang === 'ko' ? l.ko : l.en) ?? '')); list.append(row); }
    const c = el('button', 'btn gold', tx(UI.back)); c.onclick = ev => { ev.stopPropagation(); m.remove(); };
    p.append(list, c); m.append(p); m.onclick = ev => ev.stopPropagation(); s.append(m); list.scrollTop = list.scrollHeight;
  };
  menuB.onclick = e => { e.stopPropagation(); window.removeEventListener('keydown', key); clearTimeout(autoT); onDone(); };
  for (const img of [bgImg, cgImg, sprite]) { img.onerror = () => { img.style.visibility = 'hidden'; }; img.onload = () => { img.style.visibility = 'visible'; }; }

  // 장 카드
  const card = el('div', 'chcard');
  const ccId = `CC-${String(ch.part === 0 ? 0 : (ch.part - 1) * 9 + ch.no).padStart(2, '0')}`;
  const ccImg = el('img') as HTMLImageElement; ccImg.src = MANIFEST[ccId] ?? ''; ccImg.onerror = () => ccImg.remove();
  card.append(ccImg, el('div', 'cclabel', chapterLabel(ch)), el('div', 'cctitle', tx(ch.title)));
  s.append(card);

  // 갈래를 펼친 줄 목록: 선택하면 그 갈래의 줄을 끼워 넣는다
  // 앞에서 고른 것에 따라 나오는 줄 (flags.ts)
  const fl = loadFlags();
  const shown = (l: Line) => (!l.unless || fl[l.unless[0]] !== l.unless[1]) && (!l.when || (Array.isArray(l.when[1]) ? l.when[1].includes(fl[l.when[0]] as never) : fl[l.when[0]] === l.when[1]));
  let lines: Line[] = ch.lines.filter(shown);
  let i = -1;
  if (startAt > 0) { i = Math.min(startAt, lines.length - 1); } let showingNote = false; let bg = ''; let cg = ''; let pendingEnding: string | null = null;
  let cardUp = true;

  function setSprite(l: Line) {
    let id = '';
    if (l.who in NUM) {
      const o = outfit(ch, l.who);
      id = spriteId(NUM[l.who], l.who, o, l.face ?? 'neutral');
    } else if (l.who in EXTRA) id = EXTRA[l.who];
    if (!id) { sprite.classList.add('dim'); return; }
    sprite.classList.remove('dim'); sprite.style.visibility = '';
    const src = MANIFEST[id] ?? MANIFEST[id.replace(/-[a-z]+$/, '-neutral')] ?? '';
    if (sprite.getAttribute('src') !== src) sprite.src = src;
    ghost.textContent = tx(NAMES[l.who]) + (l.face ? ` · ${l.face}` : '');
  }

  function show() {
    const l = lines[i];
    // 장소가 바뀌면 앞 장면의 인물을 남기지 않는다 (다음 화자가 나올 때까지 비운다)
    if (l.bg && l.bg !== bg && i > 0) { sprite.style.visibility = 'hidden'; }
    if (l.bg) { bg = l.bg; cg = ''; }
    if (l.cg) cg = l.cg;
    bgImg.src = MANIFEST['BG-' + bg] ?? '';
    cgImg.style.display = cg ? '' : 'none'; if (cg) cgImg.src = MANIFEST[cg] ?? '';
    sprite.style.display = cg ? 'none' : ''; // CG 위에 스탠딩을 겹치지 않는다
    bgName.textContent = [bg.replace(/_/g, ' '), cg].filter(Boolean).join(' · ');
    count.textContent = `${i + 1} / ${lines.length}`;
    savePlace(ch.id, i); armAuto();
    if (l.who !== 'narr' && l.who !== 'alex') setSprite(l); else sprite.classList.add('dim');
    sign.style.display = l.sign ? '' : 'none';
    if (l.sign) { sign.innerHTML = ''; for (const s2 of l.sign) sign.append(el('div', '', s2)); }
    box.className = 'textbox' + (l.who === 'narr' ? ' narration' : '');
    box.innerHTML = '';
    if (l.who !== 'narr') box.append(el('div', 'name', tx(NAMES[l.who])));
    box.append(document.createTextNode(lang === 'ko' ? l.ko ?? '' : l.en ?? ''));
    lesson.style.display = showingNote && l.note ? '' : 'none';
    if (showingNote && l.note) { lesson.innerHTML = ''; lesson.append(el('h4', '', t('coach')), document.createTextNode(tx(l.note))); }
    choices.innerHTML = '';
    if (l.choice && !showingNote) {
      for (const c of l.choice) {
        const b = el('button', 'btn', tx(c.text));
        b.onclick = e => {
          e.stopPropagation(); sfx('ui_click');
          if (c.flag) setFlag(c.flag[0], c.flag[1]);
          const br = c.then.filter(shown);
          lines = [...lines.slice(0, i + 1), ...br, ...lines.slice(i + 1)];
          if (c.ending) { lines = lines.slice(0, i + 1 + br.length); pendingEnding = c.ending; }
          next(true);
        };
        choices.append(b);
      }
    }
  }

  const played = new Set<number>();
  function next(force = false) {
    if (cardUp) { cardUp = false; card.classList.add('gone'); setTimeout(() => card.remove(), 400); if (i < 0) i = 0; show(); return; }
    const l = lines[i];
    if (l.choice && !force) return; // 선택해야 넘어간다
    if (l.note && !showingNote) { showingNote = true; show(); return; }
    showingNote = false;
    // 장 한가운데의 결정 장면: 대본이 답을 미리 말하지 않게, 그 순간에 미션을 연다 (이미 통과했으면 지나간다)
    if (l.play === 'mission' && !played.has(i)) {
      played.add(i);
      if (!missionDone(ch.id)) {
        window.removeEventListener('keydown', key); savePlace(ch.id, i);
        startMission(stage, ch.id, () => { savePlace(ch.id, i + 1); reader(stage, ch, onDone, i + 1, true); }, true);
        return;
      }
    }
    if (l.play && PLAYS[l.play] && !played.has(i)) {
      played.add(i); window.removeEventListener('keydown', key); savePlace(ch.id, i); // 판 도중에 닫으면 다시 친다: 영수증까지가 이 장면이다
      PLAYS[l.play](stage, () => { savePlace(ch.id, i + 1); stage.innerHTML = ''; stage.append(s); window.addEventListener('keydown', key); next(); });
      return;
    }
    if (i + 1 >= lines.length) { finish(); return; }
    i++; sfx('ui_click', 0.25); show();
  }

  function finish() {
    window.removeEventListener('keydown', key); clearTimeout(autoT);
    const nextCh = CHAPTERS[CHAPTERS.indexOf(ch) + 1]; if (nextCh) savePlace(nextCh.id, 0);
    if (pendingEnding) { endingScreen(stage, pendingEnding, ch, () => reader(stage, ch, onDone)); return; }
    const prog = loadProgress();
    if (!prog.done.includes(ch.id)) { prog.done.push(ch.id); saveProgress(prog); }
    if (ch.finalEnding) { resolveFinal(stage, ch, onDone); return; }
    chapterEnd(stage, ch, onDone);
  }

  s.onclick = () => next();
  const key = (e: KeyboardEvent) => {
    if (!stage.contains(s)) { window.removeEventListener('keydown', key); return; }
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') next();
    if (e.key === 'Escape') { window.removeEventListener('keydown', key); clearTimeout(autoT); onDone(); } // 자리는 저장돼 있다: 타이틀의 “이어 하기”
  };
  window.addEventListener('keydown', key);
  // 장 한가운데 미션에서 돌아왔으면 장 카드 없이 바로 이어 읽는다
  if (resume) { cardUp = false; card.remove(); if (i < 0) i = 0; show(); }
}

/**
 * 마지막 장의 엔딩: 왕관은 읽어서 받는 게 아니다 (각 부의 마지막 미션 여덟 개와 미션 54개 이상).
 * 이 장의 미션(마지막 운영)이 남았으면 엔딩 전에 바로 그 미션을 하고, 끝나면 다시 판정한다.
 */
function resolveFinal(stage: HTMLElement, ch: Chapter, onDone: () => void) {
  const ms = loadProgress().missions ?? []; const finales = CHAPTERS.filter(c => c.no === 9 && c.part >= 1).map(c => c.id);
  const missing = finales.filter(id => !ms.includes(id));
  const earned = missing.length === 0 && ms.length >= 54;
  if (!earned && hasMission(ch.id) && !ms.includes(ch.id) && missing.length === 1 && ms.length + 1 >= 54) {
    startMission(stage, ch.id, () => { if ((loadProgress().missions ?? []).includes(ch.id)) resolveFinal(stage, ch, onDone); else chapterEnd(stage, ch, onDone); });
    return;
  }
  endingScreen(stage, earned ? ch.finalEnding! : 'licensed_on_paper', ch, null, () => chapterEnd(stage, ch, onDone), earned ? undefined : { missing, count: ms.length, onDone: () => resolveFinal(stage, ch, onDone) });
}

function chapterEnd(stage: HTMLElement, ch: Chapter, onDone: () => void) {
  stage.innerHTML = '';
  const s = el('div', 'screen menuscreen'); stage.append(s);
  s.append(el('h2', '', tx(UI.chapterDone)), el('div', 'cctitle small', `${chapterLabel(ch)} — ${tx(ch.title)}`));
  const p = el('div', 'panel wide');
  p.append(el('h4', '', tx(UI.mission)), el('p', '', tx(ch.mission)));
  const pending = hasMission(ch.id) && !missionDone(ch.id);
  if (hasMission(ch.id)) { const mb = el('button', 'btn ' + (pending ? 'gold big' : ''), tx(UI.startMission) + (missionDone(ch.id) ? ' ✓' : '')); mb.onclick = () => startMission(stage, ch.id, () => (ch.finalEnding && missionDone(ch.id) ? resolveFinal(stage, ch, onDone) : chapterEnd(stage, ch, onDone))); p.append(mb); if (pending) p.append(el('div', 'reward', tx(UI.reward))); }
  if (ch.lessons.length) {
    p.append(el('h4', '', tx(UI.lessons)));
    const row = el('div', 'row');
    for (const id of ch.lessons) { const l = LESSON_BY_ID[id]; const b = el('button', 'btn gold', tx(l.title)); b.onclick = () => lessonScreen(stage, l, () => chapterEnd(stage, ch, onDone)); row.append(b); }
    p.append(row);
  }
  s.append(p);
  const row = el('div', 'row');
  if (ch.finalEnding && loadProgress().done.includes(ch.id)) { const eb = el('button', 'btn gold', tx(UI.seeEnding)); eb.onclick = () => resolveFinal(stage, ch, onDone); row.append(eb); }
  const idx = CHAPTERS.indexOf(ch);
  if (idx + 1 < CHAPTERS.length) { const nb = el('button', pending ? 'btn small' : 'btn gold', tx(pending ? UI.skip : UI.next)); nb.onclick = () => reader(stage, CHAPTERS[idx + 1], onDone); row.append(nb); }
  const back = el('button', 'btn', tx(UI.back)); back.onclick = onDone; row.append(back);
  s.append(row);
}

/** 지금까지 본 엔딩 (타이틀의 “엔딩” 수에 쓴다) */
export function seenEndings(): string[] { try { const a = JSON.parse(storage.getItem('endings') ?? '[]'); return Array.isArray(a) ? a : []; } catch { return []; } }
export const ENDING_COUNT = Object.keys(ENDINGS).length;
function endingScreen(stage: HTMLElement, id: string, ch: Chapter, retry: (() => void) | null, cont?: () => void, gap?: { missing: string[]; count: number; onDone: () => void }) {
  const e = ENDINGS[id];
  stage.innerHTML = '';
  const s = el('div', 'screen ending' + (cont ? ' true' : '')); stage.append(s);
  // 엔딩은 장면 위에: 트루 엔딩은 마지막 CG, 나머지는 그 장의 마지막 배경. 본 엔딩은 기록한다
  let bgName = ''; for (const l of ch.lines) if (l.bg) bgName = l.bg;
  const bgSrc = id === ch.finalEnding ? MANIFEST['CG-064'] : MANIFEST['BG-' + bgName];
  // 엔딩 CG가 있으면 그것을 깐다. 파일이 아직 없으면 그 장의 마지막 배경
  const paint = (u: string, light: boolean) => { s.classList.toggle('hasart', light); s.style.backgroundImage = `linear-gradient(${light ? 'rgba(10,6,12,.15) 0%, rgba(10,6,12,.25) 30%, rgba(10,6,12,.86) 52%, rgba(10,6,12,.95) 100%' : 'rgba(10,6,12,.72), rgba(10,6,12,.9)'}), url(${u})`; s.style.backgroundSize = 'cover'; s.style.backgroundPosition = 'center'; };
  if (bgSrc) paint(bgSrc, false);
  const endSrc = MANIFEST['EN-' + id];
  if (endSrc) { const im = new Image(); im.onload = () => paint(endSrc, !cont); /* 트루 엔딩은 기록이 길어서 가운데 정렬 그대로 */ im.src = endSrc; }
  const seen = seenEndings(); if (!seen.includes(id)) { seen.push(id); try { storage.setItem('endings', JSON.stringify(seen)); } catch { /* */ } }
  const all = Object.keys(ENDINGS);
  s.append(el('div', 'endstamp', tx(UI.endingN).replace('{n}', String(all.indexOf(id) + 1)).replace('{t}', String(all.length)).replace('{s}', String(seen.length))));
  s.append(el('h2', '', tx(e.title)), el('p', '', tx(e.text)));
  if (cont) {
    // 트루 엔딩: 이 이야기 속 로티가 아니라, 플레이어 자신의 기록
    const prog = loadProgress(); const fs = freeRecord();
    const rec = el('div', 'record');
    rec.append(el('h4', '', tx(UI.record)),
      el('div', '', tx(UI.recMissions).replace('{m}', String(prog.missions?.length ?? 0)).replace('{t}', String(CHAPTERS.filter(c => hasMission(c.id)).length))),
      // 레슨은 아카데미 시험을 통과했거나, 그 레슨이 열린 장의 미션을 통과했으면 배운 것으로 센다
      el('div', '', tx(UI.recLessons).replace('{p}', String(new Set([...prog.passed, ...CHAPTERS.filter(c => (prog.missions ?? []).includes(c.id)).flatMap(c => c.lessons)]).size)).replace('{t}', String(Object.keys(LESSON_BY_ID).length))));
    if (fs) rec.append(el('div', '', tx(UI.recCard).replace('{tier}', fs.tier).replace('{h}', fs.hours).replace('{net}', fs.net)));
    if (gap) {
      rec.append(el('div', 'gapnote', tx(UI.gap).replace('{n}', String(gap.count))));
      const row = el('div', 'row wrap');
      for (const id of gap.missing) { const c = CHAPTERS.find(x => x.id === id)!; const b = el('button', 'btn small gold', `${chapterLabel(c)} · ${tx(c.title)}`); b.onclick = e => { e.stopPropagation(); startMission(stage, id, gap.onDone); }; row.append(b); }
      rec.append(row);
    }
    s.append(rec);
  }
  if (retry) { const b = el('button', 'btn gold', tx(UI.retry).replace('{n}', String((ch.part - 1) * 9 + ch.no))); b.onclick = retry; s.append(b); }
  if (cont) {
    const row = el('div', 'row');
    if (id === ch.finalEnding) {
      row.append(el('div', 'credits', tx(UI.credits)));
      const fm = el('button', 'btn gold', tx(UI.stillOpen)); fm.onclick = () => freeMode(stage, cont); row.append(fm);
    }
    const b = el('button', id === ch.finalEnding ? 'btn' : 'btn gold', tx(UI.cont)); b.onclick = cont; row.append(b); s.append(row);
  }
}
