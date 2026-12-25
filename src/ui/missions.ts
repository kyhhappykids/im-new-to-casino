// 장 끝 미션. 스토리는 미션에 막히지 않는다 (기획서: "니나의 장면 후 다음 장"). 미션마다 니나가 수업료 $200을 준다.
// 블랙잭 미션은 실버 랜턴 테이블에 갈고리(BjHooks)를 걸어 판정하고, 나머지는 짧은 미니게임이다.
import { storage } from '../platform/storage';
import { Xoshiro128, cryptoSeed } from '../core/rng';
import { BJ_LESSONS } from '../lessons/blackjack';
import { makeTest } from '../lessons';
import type { Question } from '../lessons';
import { blackjackScreen, BjHooks, BjVenue, SILVER_LANTERN_BJ } from './blackjack';
import { crapsScreen, CrapsHooks, GOLDEN_SPUR_CRAPS, SILVER_LANTERN_CRAPS, CrapsVenue } from './craps';
import { CRAPS_COME_PLACE, CRAPS_CREW, CRAPS_ODDS, ROULETTE_BETS } from '../lessons/tables';
import type { BetKind } from '../games/craps';
import { betEdge } from '../games/craps';
import { PART3_LESSONS } from '../lessons/part3';
import { bingoScreen, BURRO_LIVE_KENO, BURRO_VIDEO_KENO, kenoScreen, slotTournamentScreen } from './part3games';
import { DESERT_STAR_DW, lanternSlotScreen, videoPokerScreen } from './machines';
import { BIG_TOP_STADIUM, rouletteScreen } from './roulette';
import { el } from './dom';
import { PART4_LESSONS, POOL_CSM, S21_BASICS } from '../lessons/part4';
import { PARADISE_FREEBET, paiGowScreen, threeCardScreen, uthScreen } from './part4games';
import { pokerScreen } from './poker';
import { BAC_COUNT, BAC_DRAW, DT_BASICS, SALON_PAY, VIP_HOSTING } from '../lessons/part5';
import { dragonTigerScreen, LUMEN_MINI, lumenBaccaratScreen, paiGowTilesScreen, sicBoScreen } from './part5games';
import { CASH_REPORTING, HOLD_EDGE, LEDGER, PAST_POST, REGULATORS, SURVEILLANCE } from '../lessons/part6';
import { LOTTIE_PLAN, OLD_PLAN, Quarter } from '../mgmt/sim';
import { mgmtScreen, MgmtState, oneOffOf } from './mgmt';
import { BACKOFF_RULES, CASINO_CREDIT, COMPS_THEO, HILO_COUNT, HOST_PAY, RATING_SLIP, TOURNEY_ENDGAME } from '../lessons/part7';
import { FINAL_TABLE, hiLo, QUALIFIER } from '../games/tournament';
import { tourneyScreen } from './tourney';
import { GAMBLERS_RUIN, GAME_COST, NV_LICENSING, RG_PROGRAMS, SESSION_LIMITS } from '../lessons/part8';
import { LESSONS } from '../lessons';
import type { BacVenue } from './part5games';
import { lang, money } from './i18n';
import { makeCard } from '../core/cards';
import { loadProgress, saveProgress } from './progress';
import { sfx } from './sound';
import { coachMode, L, setBuyinNote, tr } from './tablekit';
import { addFreeCash, AUR_BJ, freeSavings } from './freemode';
import ART from '../story/art_manifest.json';
import { CHAPTERS, NAMES } from '../story';
import { SPEAKER_NUM } from './speakers';
import { answerFx, missionFx } from './juice';
import { CODAS } from './codas';
import { clearFlag, flag, setFlag } from './flags';
import { SCENES } from './scenedefs';

const T = (en: string, ko: string): L => ({ en, ko });
const kd = (n: number) => (n < 0 ? '−' : '') + '$' + Math.round(Math.abs(n) / 1000).toLocaleString('en-US') + 'k';
const f = (x: L, v: Record<string, string | number>) => tr(x).replace(/\{(\w+)\}/g, (_, k) => String(v[k]));
/** 이미 고른 언어로 만든 문장도 받는다 */
type Txt = L | string;
const tt = (x: Txt) => (typeof x === 'string' ? x : tr(x));

export function missionDone(chapterId: string) { return loadProgress().missions?.includes(chapterId) ?? false; }
/** 장 미션을 처음 끝내면 자유 모드 여행 자금이 는다 (니나의 수업료가 아니라 로티가 모은 돈) */
export const MISSION_REWARD = 200;
let justEarned = 0;
function complete(chapterId: string) {
  const p = loadProgress(); p.missions = p.missions ?? [];
  if (!p.missions.includes(chapterId)) { p.missions.push(chapterId); saveProgress(p); addFreeCash(MISSION_REWARD); justEarned = MISSION_REWARD; }
}

/** 미션 결과 화면 */
function result(stage: HTMLElement, ok: boolean, text: Txt, back: () => void, retry: () => void, speaker?: string) {
  stage.innerHTML = '';
  const s = el('div', 'screen menuscreen mresult' + (ok ? ' ok' : ' fail')); stage.append(s);
  // 니나가 결과를 말해 준다: 빈 화면의 한 줄 대신 사람의 얼굴
  // 이 장의 사람이 결과를 말해 준다 (없으면 니나)
  const A = ART as Record<string, string>; const num = speaker && speaker !== 'narr' ? SPEAKER_NUM[speaker] : scene ? SPEAKER_NUM[scene.who] : '02_nina';
  const nina = el('img', 'mentor') as HTMLImageElement; nina.src = A[`${num}-A-${ok ? 'smile' : 'serious'}`] ?? A[`${num}-A-neutral`] ?? A[ok ? '02_nina-A-smile' : '02_nina-A-serious'] ?? ''; nina.onerror = () => nina.remove();
  const box = el('div', 'textbox mtext' + (speaker === 'narr' ? ' narration' : ''));
  if (speaker !== 'narr') box.append(el('div', 'name', speaker ? tr((NAMES as Record<string, L>)[speaker] ?? { en: speaker, ko: speaker }) : scene ? tr(scene.name) : tr(T('Nina', '니나'))));
  box.append(document.createTextNode(tt(text)));
  if (scene?.bg && A['BG-' + scene.bg]) { s.style.backgroundImage = `linear-gradient(rgba(16,8,16,.7), rgba(16,8,16,.85)), url(${A['BG-' + scene.bg]})`; s.style.backgroundSize = 'cover'; }
  s.append(nina, el('h2', '', ok ? tr(T('Mission complete', '미션 완료')) : tr(T('Mission not complete', '미션 실패'))), box);
  // 코다: 성공하면 이 장의 사람이 한마디 더 (결과 설명 뒤에 잠깐 늦게)
  const cd = ok && curChapter ? CODAS[curChapter] : undefined;
  const coda = cd && 'text' in cd ? cd.text : cd as L | undefined; const cwho = cd && 'who' in cd ? cd.who : undefined;
  if (coda) { const c = el('div', 'textbox mtext coda'); c.append(el('div', 'name', cwho ? tr((NAMES as Record<string, L>)[cwho] ?? { en: cwho, ko: cwho }) : scene ? tr(scene.name) : tr(T('Nina', '니나'))), document.createTextNode(tr(coda))); c.style.opacity = '0'; c.style.transition = 'opacity .6s'; s.append(c); setTimeout(() => (c.style.opacity = '1'), 900); }
  if (ok && justEarned) s.append(el('div', 'reward', f(T('+{m} trip money for Vegas free mode (now {t})', '+{m} 베이거스 자유 모드 여행 자금 (지금 {t})'), { m: money(justEarned), t: money(freeSavings()) })));
  justEarned = 0;
  const row = el('div', 'row');
  if (!ok) { const r = el('button', 'btn gold', tr(T('Try again', '다시 하기'))); r.onclick = retry; row.append(r); }
  const b = el('button', ok ? 'btn gold big' : 'btn', ok ? tr(T('Continue', '계속')) : midChapter ? tr(T('Continue the story (retry later)', '이야기 계속 (나중에 다시)')) : tr(T('Back', '돌아가기'))); b.onclick = back;
  row.append(b); s.append(row);
  missionFx(s, ok);
}

export function hasMission(chapterId: string) { return chapterId in RUNNERS; }

/** 문제 화면을 장면처럼: 이 장의 배경과, 가장 많이 말한 사람(로티 빼고)이 묻는다 */
let scene: { bg: string; who: string; name: L } | null = null;
let curChapter = ''; let midChapter = false;
function sceneOf(chapterId: string) {
  const ch = CHAPTERS.find(c => c.id === chapterId); if (!ch) return null;
  let bg = ''; const cnt = new Map<string, number>();
  for (const l of ch.lines) { if (l.bg) bg = l.bg; if (l.who !== 'lottie' && l.who !== 'narr' && SPEAKER_NUM[l.who]) cnt.set(l.who, (cnt.get(l.who) ?? 0) + 1); }
  const who = [...cnt.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'nina';
  return { bg, who, name: NAMES[who as keyof typeof NAMES] as L };
}
/** 퀴즈·연습 화면에 배경과 인물을 입힌다 */
function dress(s: HTMLElement, face = 'neutral') {
  if (!scene) return;
  const A = ART as Record<string, string>;
  const bg = A['BG-' + scene.bg]; if (bg) { s.style.backgroundImage = `linear-gradient(rgba(16,8,16,.78), rgba(16,8,16,.86)), url(${bg})`; s.style.backgroundSize = 'cover'; s.style.backgroundPosition = 'center'; }
  const num = SPEAKER_NUM[scene.who]; const id = `${num}-A-${face}`;
  const src = A[id] ?? A[`${num}-A-neutral`]; if (!src) return;
  const img = el('img', 'qsprite') as HTMLImageElement; img.src = src; img.onerror = () => img.remove();
  s.classList.add('dressed'); s.prepend(img);
  const tag = el('div', 'qwho', tr(scene.name)); s.prepend(tag);
}
export function startMission(stage: HTMLElement, chapterId: string, back: () => void, mid = false) {
  midChapter = mid; coachMode.after = true; scene = sceneOf(chapterId); curChapter = chapterId; temptPending = false; setBuyinNote(null);
  RUNNERS[chapterId]?.(stage, () => { coachMode.after = false; setBuyinNote(null); back(); });
}

// ---------------------------------------------------------------- 블랙잭 미션들
function bjMission(stage: HTMLElement, back: () => void, id: string, hooks: (finish: (ok: boolean, text: Txt) => void) => BjHooks & { leave?(): { ok: boolean; text: Txt } | null }, venue: BjVenue = SILVER_LANTERN_BJ, cash = 200) {
  const wallet = { cash };
  let ended = false;
  const retry = () => bjMission(stage, back, id, hooks, venue, cash);
  const finish = (ok: boolean, text: Txt) => { if (ended) return; ended = true; if (ok) complete(id); result(stage, ok, text, back, retry); };
  const h = hooks(finish);
  void blackjackScreen(stage, wallet, () => { if (ended) return; const l = h.leave?.(); if (l) finish(l.ok, l.text); else finish(false, T('You left the table before finishing.', '끝내기 전에 일어섰다.')); }, { ...venue, buyins: [cash] }, h);
}

const RUNNERS: Record<string, (stage: HTMLElement, back: () => void) => void> = {
  // 4장: 하드 핸드 기본 전략 실수 없이 20판
  p1c4: (stage, back) => bjMission(stage, back, 'p1c4', finish => {
    let clean = 0, mistakeThisRound = false;
    return {
      status: () => f(T('Mission: 20 clean hands on hard totals. A mistake takes 5 clean hands back.\nClean hands: {n} / 20', '미션: 하드 핸드 깨끗한 판 20개. 실수 하나면 깨끗한 판 5개가 줄어든다.\n깨끗한 판: {n} / 20'), { n: clean }),
      onDecision: d => { if (!d.soft && !d.pair && d.chosen !== d.best) mistakeThisRound = true; },
      onRound: () => { clean = mistakeThisRound ? Math.max(0, clean - 5) : clean + 1; mistakeThisRound = false; if (clean >= 20) finish(true, T('Twenty clean hands. Nina taps the felt twice: that means “good.”', '깨끗한 스무 판. 니나가 펠트를 두 번 두드린다: “잘했어”라는 뜻.')); },
    };
  }),
  // 5장: 훈련 슈. 두 판에 한 번은 오티스가 더블·스플릿 자리를 깔아 준다. 그런 자리 12번 중 10번 맞히면 통과
  p1c5: (stage, back) => bjMission(stage, back, 'p1c5', finish => {
    let right = 0, wrong = 0;
    // [내 첫 장, 딜러 업, 내 둘째 장, 딜러 홀] (랭크: 2~14, 14는 에이스). 홀은 딜러 블랙잭이 안 되게
    const SPOTS: [number, number, number, number][] = [[6, 6, 5, 9], [5, 9, 5, 8], [5, 4, 4, 10], [14, 5, 6, 9], [8, 10, 8, 7], [14, 7, 14, 9], [9, 6, 9, 10], [2, 5, 2, 8], [6, 3, 6, 9], [7, 10, 4, 8], [6, 5, 4, 10], [14, 6, 2, 9], [3, 4, 3, 10], [7, 2, 7, 9], [8, 5, 3, 10]];
    const order = SPOTS.map((_, k) => k).sort(() => Math.random() - 0.5);
    let used = 0;
    return {
      status: () => f(T('Mission: Otis deals a training shoe. Every other hand is a double or split spot. Get 10 right before you miss 3.\nRight {r} / 10 · missed {w} (the third miss ends it)', '미션: 오티스의 훈련 슈. 두 판에 한 번은 더블·스플릿 자리. 3번 틀리기 전에 10번 맞히기.\n맞힘 {r} / 10 · 틀림 {w} (세 번째에 끝)'), { r: right, w: wrong }),
      rig: hand => { if (hand % 2) return null; const sp = SPOTS[order[used++ % order.length]]; const su = () => Math.floor(Math.random() * 4); return [makeCard(sp[0], su()), makeCard(sp[1], su()), makeCard(sp[2], su()), makeCard(sp[3], su())]; },
      onDecision: d => {
        const moment = d.best === 'double' || d.best === 'split' || d.chosen === 'double' || d.chosen === 'split';
        if (!moment) return;
        if (d.chosen === d.best) right++; else wrong++;
        if (wrong > 2) finish(false, T('Three missed spots. Double 10 and 11 against a weaker card, split aces and eights always, never split tens or fives. The coach names the book play after each one.', '세 번 놓쳤다. 10·11은 약한 카드 상대로 더블, 에이스와 8은 항상 스플릿, 10과 5는 절대 스플릿하지 않는다. 코치가 매번 정석을 알려 준다.'));
        else if (right >= 10) finish(true, f(T('Ten right, {w} missed. Otis nods without looking up.', '열 번 맞힘, {w}번 놓침. 오티스가 고개도 안 들고 끄덕인다.'), { w: wrong }));
      },
    };
  }),
  // 6장: 한 시간(60판) 동안 딜러 몫 3번 이상, 음료마다 팁
  p1c6: (stage, back) => bjMission(stage, back, 'p1c6', finish => {
    let dealer = 0, drinksTipped = 0, drinksSkipped = 0, rounds = 0;
    return {
      tips: true,
      status: () => f(T('Mission: play twenty hands, bet for the dealer 2+ times, tip every drink with a chip.\nHands {r}/20 · dealer bets {d}/2 · drinks tipped {t}{s}', '미션: 20판 동안 딜러 몫 2번 이상, 음료마다 칩으로 팁.\n판 {r}/20 · 딜러 몫 {d}/2 · 팁 준 음료 {t}{s}'), { r: rounds, d: dealer, t: drinksTipped, s: drinksSkipped ? (lang === 'ko' ? ` · 팁 빠진 음료 ${drinksSkipped}` : ` · untipped ${drinksSkipped}`) : '' }),
      onTip: k => { if (k === 'dealer') dealer++; if (k === 'drink') drinksTipped++; if (k === 'skip' || k === 'ticket') { drinksSkipped++; finish(false, T('Marisol remembers the drink without a tip. A chip per drink, every time.', '마리솔은 팁 없이 받은 음료를 기억한다. 음료마다 칩 하나, 매번.')); } },
      onRound: r => {
        rounds = r.rounds;
        if (drinksSkipped) { finish(false, T('Marisol remembers the drink without a tip. A chip per drink, every time.', '마리솔은 팁 없이 받은 음료를 기억한다. 음료마다 칩 하나, 매번.')); return; }
        if (rounds >= 20) finish(dealer >= 2,
          dealer >= 2 ? T('Twenty hands, and the dealers and Marisol are smiling. Tips never changed a card.', '20판. 딜러들과 마리솔이 웃고 있다. 팁은 카드 한 장도 바꾸지 않았다.')
            : T('Too few bets for the dealer. Two, at least: it is how dealers get paid.', '딜러 몫이 모자랐다. 적어도 두 번: 딜러는 그걸로 먹고산다.'));
      },
    };
  }),
  // 7장: 30판 친 뒤 내 띠오와 콤프 계산 (띠오 = 총 베팅 × 2%, 콤프 = 띠오 × 30%)
  p1c7: (stage, back) => bjMission(stage, back, 'p1c7', () => ({
    status: () => tr(T('Mission: 30 hands. Watch your total bets: you will price your own comp.', '미션: 30판. 총 베팅을 봐 두자: 내 콤프를 직접 계산한다.')),
    onRound: r => {
      if (r.rounds < 30) return;
      const h = Math.round(r.handle), comp = Math.round(h * 0.02 * 0.3 * 100) / 100;
      const hours = Math.ceil(15 / (5 * 60 * 0.02 * 0.3));
      askOne(stage, back, 'p1c7', f(T('You bet {h} in total over 30 hands. The Silver Lantern rates blackjack at 2% and gives back 30% of that as comps. What did you earn?', '30판 동안 총 {h}를 걸었다. 실버 랜턴은 블랙잭을 2%로 계산하고 그중 30%를 콤프로 돌려준다. 내가 번 콤프는?'), { h: money(h) }),
        [money(comp), money(Math.round(h * 0.02 * 100) / 100), money(Math.round(h * 0.3 * 100) / 100), money(Math.round(h * 0.0043 * 100) / 100)], 0,
        f(T('{h} × 2% = theo {t}; × 30% = {c}. The $15 buffet at $5 a hand takes about {n} hours: a comp is a thank-you, not a reason to play.', '{h} × 2% = 띠오 {t}, × 30% = {c}. $5씩 치면 $15 뷔페까지 약 {n}시간. 콤프는 감사 인사지, 칠 이유가 아니다.'), { h: money(h), t: money(Math.round(h * 0.02 * 100) / 100), c: money(comp), n: hours }));
    },
  })),
  // 8장: 예산과 시간을 정하고 지키기
  p1c8: (stage, back) => budgetSetup(stage, back),
  // 1~3장, 9장: 미니게임
  p1c1: (stage, back) => zonesGame(stage, back),
  p1c2: (stage, back) => cageGame(stage, back),
  p1c3: (stage, back) => signsGame(stage, back),
  p1c9: (stage, back) => certQuiz(stage, back),

  // ---- 2부
  p2c1: (stage, back) => quizMission(stage, back, 'p2c1', () => CRAPS_CREW.bank.slice(0, 8), { pass: 8, title: T('Craps crew · {n} / {t}', '크랩스 크루 · {n} / {t}') }),
  // 11장: 패스 라인을 걸고 30번 굴리기
  p2c2: (stage, back) => crapsMission(stage, back, 'p2c2', SILVER_LANTERN_CRAPS, finish => {
    // 굴림 수가 아니라 결정 수: 패스 라인이 이기거나 질 때까지 여섯 번. 포인트가 서면 오티스가 그 포인트의 오즈를 묻는다
    let decisions = 0, wrong = 0, asked = 0;
    const PAY: Record<number, string> = { 4: '2 to 1', 10: '2 to 1', 5: '3 to 2', 9: '3 to 2', 6: '6 to 5', 8: '6 to 5' };
    return {
      status: () => f(T('Mission: six pass-line decisions (a win or a loss each). When a point is set, Otis asks what odds behind it would pay.\nDecisions {d} / 6 · Otis {a} asked, {w} wrong (one allowed)', '미션: 패스 라인 결정 여섯 번 (이기거나 지거나). 포인트가 서면 오티스가 그 뒤 오즈 배당을 묻는다.\n결정 {d} / 6 · 오티스 질문 {a}, 틀림 {w} (하나까지)'), { d: decisions, a: asked, w: wrong }),
      onRoll: i => {
        const pass = i.bets.find(b => b.kind === 'pass'); if (!pass) return;
        if (i.before === null && i.after !== null) {
          const p = i.after; asked++;
          const m = el('div', 'modal'); const pn = el('div', 'panel');
          pn.append(el('h3', '', tr(T('Otis, between rolls', '굴림 사이의 오티스'))), el('p', '', f(T('“Point is {p}. Odds behind your line pay what?”', '“포인트 {p}. 라인 뒤 오즈는 얼마를 주지?”'), { p })));
          const row = el('div', 'row');
          for (const o of ['2 to 1', '3 to 2', '6 to 5', '7 to 6'].sort(() => Math.random() - 0.5)) {
            const b = el('button', 'btn', o);
            b.onclick = () => { const ok = o === PAY[p]; if (!ok) wrong++; answerFx(b, ok); row.querySelectorAll('button').forEach(x => ((x as HTMLButtonElement).disabled = true));
              pn.append(el('p', ok ? 'reward' : 'freenote', ok ? tr(T('“Right. True odds: the same chance the point has against the seven.”', '“맞아. 진짜 배당: 포인트가 7을 상대로 가진 확률 그대로.”')) : f(T('“{x}. Three ways to make a 4 or 10, four for 5 or 9, five for 6 or 8, against six ways to make a 7.” 7 to 6 is the place bet, not the odds.', '“{x}. 4·10을 만드는 길은 셋, 5·9는 넷, 6·8은 다섯, 7은 여섯.” 7 대 6은 오즈가 아니라 플레이스 배당이다.'), { x: PAY[p] })));
              setTimeout(() => { m.remove(); if (wrong > 1) finish(false, T('Two odds payouts wrong. Count the ways: 3, 4, 5 against 6.', '오즈 배당을 두 번 틀렸다. 길을 세자: 3, 4, 5 대 6.')); }, ok ? 800 : 2600); };
            row.append(b);
          }
          pn.append(row); m.append(pn); setTimeout(() => stage.querySelector('.screen')?.append(m), 900);
          return;
        }
        // 결정: 컴아웃 7·11·2·3·12, 또는 포인트가 서 있다가 맞거나 세븐 아웃
        const s = i.roll[0] + i.roll[1];
        if ((i.before === null && [2, 3, 7, 11, 12].includes(s)) || (i.before !== null && i.after === null)) decisions++;
        if (decisions >= 6) finish(true, f(T('Six decisions on the line, {w} odds payout wrong. You know the rhythm now: come-out, point, decision.', '라인 결정 여섯 번, 오즈 배당 틀림 {w}. 이제 리듬을 안다: 컴아웃, 포인트, 결정.'), { w: wrong }));
      },
    };
  }),
  // 12장: 포인트 다섯 번 연속 최대 오즈
  p2c3: (stage, back) => crapsMission(stage, back, 'p2c3', SILVER_LANTERN_CRAPS, finish => {
    let streak = 0;
    return {
      status: () => f(T('Mission: full odds behind the pass line on 5 points in a row (3-4-5x).\nStreak: {n} / 5', '미션: 포인트 5번 연속 패스 라인 뒤 최대 오즈(3-4-5배).\n연속: {n} / 5'), { n: streak }),
      onRoll: i => {
        // 포인트가 정해진 상태에서 굴린 롤: 그 순간 패스 라인 오즈가 최대였는지 본다. 포인트가 끝나는 롤에서 센다.
        if (i.before === null) return;
        const line = i.bets.find(b => b.kind === 'pass' && b.point);
        if (!line) { streak = 0; return; }
        const full = (line.odds ?? 0) >= i.maxOdds(line);
        if (!full) { streak = 0; return; }
        if (i.after === null) { streak++; if (streak >= 5) finish(true, T('Five points with full odds. Most of your money on the table had no house edge at all.', '포인트 다섯 번 모두 최대 오즈. 테이블 위 돈 대부분이 하우스 엣지 없이 걸려 있었다.')); }
      },
    };
  }),
  p2c4: (stage, back) => drillMission(stage, back, 'p2c4', [CRAPS_ODDS, CRAPS_COME_PLACE], { count: 20, mistakes: 1, seconds: 10, title: T('Base dealer drill · {n} / {t}', '베이스 딜러 연습 · {n} / {t}') }),
  p2c5: (stage, back) => drillMission(stage, back, 'p2c5', [ROULETTE_BETS], { count: 20, mistakes: 1, seconds: 10, title: T('Roulette payouts · {n} / {t}', '룰렛 지급 · {n} / {t}') }),
  p2c6: (stage, back) => wheelSigns(stage, back),
  // 16장: 골든 스퍼에서 가운데 베팅 없이 60번
  p2c7: (stage, back) => crapsMission(stage, back, 'p2c7', GOLDEN_SPUR_CRAPS, finish => {
    let n = 0;
    // 규칙은 하나: 하우스 엣지 1.6% 미만인 베팅만 (라인·컴·오즈, 플레이스 6·8). 나머지는 엣지와 함께 알려 준다
    const OK: BetKind[] = ['pass', 'dontPass', 'come', 'dontCome', 'place6', 'place8'];
    const EDGE: Partial<Record<BetKind, string>> = { place4: '6.67%', place10: '6.67%', place5: '4.00%', place9: '4.00%', field: '2.78%', buy4: '1.67%', buy10: '1.67%', lay4: '1.67%', lay10: '1.67%', lay5: '2.00%', lay9: '2.00%', lay6: '2.27%', lay8: '2.27%', big6: '9.09%', big8: '9.09%', hard6: '9.09%', hard8: '9.09%', hard4: '11.1%', hard10: '11.1%', any7: '16.7%', anyCraps: '11.1%', yo: '11.1%', aceDeuce: '11.1%', aces: '13.9%', boxcars: '13.9%', horn: '12.5%', ce: '11.1%', hop: '11–14%' };
    return {
      status: () => f(T('Mission: 30 rolls at the Golden Spur with one rule: only bets under 1.6% house edge. That means line, come and odds, and place 6 or 8.\nRolls: {n} / 30', '미션: 골든 스퍼에서 30번, 규칙은 하나: 하우스 엣지 1.6% 미만 베팅만. 라인·컴·오즈, 플레이스 6·8.\n굴림: {n} / 30'), { n }),
      onPlace: k => { if (!OK.includes(k)) { finish(false, f(T('That bet costs {e}. Dusty pays his electric bill with bets like that. Under 1.6% only: line, come, odds, place 6 and 8.', '그 베팅은 {e}. 더스티가 그런 베팅으로 전기 요금을 낸다. 1.6% 미만만: 라인, 컴, 오즈, 플레이스 6·8.'), { e: EDGE[k] ?? '?' })); return false; } },
      onRoll: i => {
        // 금액까지: 6·8 플레이스는 $6 단위여야 7 대 6을 받는다 ($5면 $5를 받아 9.09%)
        const bad = i.bets.find(b => (b.kind === 'place6' || b.kind === 'place8') && b.amount % 6 !== 0);
        if (bad) { finish(false, f(T('${a} on the {n} pays ${p}, not 7 to 6: that makes it a {e} bet. Place the 6 and 8 in $6 units.', '{n}에 ${a}면 7 대 6이 아니라 ${p}을 받는다: {e} 베팅이 된다. 6·8은 $6 단위로.'), { a: bad.amount, n: bad.kind.slice(5), p: Math.floor(bad.amount * 7 / 6), e: (betEdge(bad.kind, bad.amount, GOLDEN_SPUR_CRAPS.rules) * 100).toFixed(2) + '%' })); return; }
        if (i.bets.length) n++; if (n >= 30) finish(true, T('Thirty rolls and every dollar on a bet under 1.6%. Dusty says you are no fun at all, and means it as a compliment.', '30번 동안 모든 달러를 1.6% 미만 베팅에만 걸었다. 더스티는 “재미없다”고 하는데, 칭찬이다.')); },
    };
  }),
  p2c8: (stage, back) => drillMission(stage, back, 'p2c8', [CRAPS_ODDS, CRAPS_COME_PLACE, ROULETTE_BETS], { count: 20, mistakes: 2, seconds: 12, title: T('Dealer audition · {n} / {t}', '딜러 오디션 · {n} / {t}') }),
  p2c9: (stage, back) => pastPost(stage, back),

  // ---- 3부
  p3c1: (stage, back) => pickSigns(stage, back, 'p3c1', 3, T('The Big Top · question {n} of 3', '빅 톱 · {n} / 3'), T('One dollar, the whole building. Where does it lose the least?', '건물 전체에서 1달러. 어디가 가장 덜 잃나?'), BIGTOP_SIGNS,
    T('You found the best bet on a floor built to hide it.', '숨겨 두려고 만든 플로어에서 가장 좋은 베팅을 찾았다.'), T('Look for the smallest edge: the pass line (1.41%) beats 6:5 blackjack, three zeros and the Big Six.', '가장 작은 엣지를 찾자: 패스 라인(1.41%)이 6:5 블랙잭, 트리플 제로, 빅 식스보다 낫다.')),
  // 20장: 럭키 랜턴 200스핀, 위장 당첨 세기
  p3c2: (stage, back) => slotCountMission(stage, back),
  p3c3: (stage, back) => pickSigns(stage, back, 'p3c3', 3, T('Desert Star · machine row {n} of 3', '데저트 스타 · 기계 줄 {n} / 3'), T('Same game, four machines. Which pay table?', '같은 게임, 기계 넷. 어느 배당표?'), VP_SIGNS,
    T('Nine-six every time. Dave nods once, which from Dave is a standing ovation.', '매번 9/6. 데이브가 한 번 고개를 끄덕인다. 데이브에겐 기립 박수다.'), T('Read full house and flush: 9/6 (99.54%) beats 9/5, 8/6 and 8/5.', '풀하우스와 플러시를 읽자: 9/6(99.54%)이 9/5, 8/6, 8/5보다 낫다.')),
  // 21장: 풀페이 듀스 30판, 비싼 홀드(베팅의 5% 넘게 잃는 홀드) 3번까지. 홀드 순서표는 미션 창에
  p3c4: (stage, back) => {
    let hands = 0, costly = 0, ended = false;
    const finish = (ok: boolean, text: Txt) => { if (ended) return; ended = true; if (ok) complete('p3c4'); setTimeout(() => result(stage, ok, text, back, () => RUNNERS.p3c4(stage, back)), 600); };
    void videoPokerScreen(stage, { cash: 100 }, () => { if (!ended) finish(false, T('You left before 30 hands.', '30판 전에 일어섰다.')); }, DESERT_STAR_DW, {
      status: () => f(T('Mission: 30 hands, at most 3 costly holds.\nHands {h} / 30 · costly holds {c} / 3\nHold order: made hands of four of a kind or better > 4 to a royal > three of a kind, straight, flush, full house > 4 to a straight flush > 3 to a royal > one pair > 4 to a flush > open 4 to a straight > deuces alone. Never throw a deuce.', '미션: 30판, 비싼 홀드 3번까지.\n{h} / 30판 · 비싼 홀드 {c} / 3\n홀드 순서: 포카드 이상 완성 > 로열 4장 > 트리플·스트레이트·플러시·풀하우스 > 스트레이트 플러시 4장 > 로열 3장 > 원 페어 > 플러시 4장 > 양쪽 열린 스트레이트 4장 > 2만. 2는 절대 버리지 않는다.'), { h: hands, c: costly }),
      onHand: i => {
        hands++; if (i.cost > 0.05) costly++;
        if (costly > 3) { finish(false, T('Four costly holds. Go down the hold order from the top and keep the first thing you find. The coach shows the best hold after each draw.', '비싼 홀드 넷. 홀드 순서를 위에서부터 내려가며 처음 만나는 것을 남기자. 코치가 드로 뒤에 최선의 홀드를 보여 준다.')); return; }
        if (hands >= 30) finish(true, f(T('Thirty hands, {c} costly hold(s). The machine paid for knowledge.', '30판, 비싼 홀드 {c}번. 기계가 지식에 돈을 냈다.'), { c: costly }));
      },
    });
  },
  // 22장: 종이 빙고 한 세션, 놓친 표시 0
  p3c5: (stage, back) => {
    let ended = false;
    const finish = (ok: boolean, text: Txt) => { if (ended) return; ended = true; if (ok) complete('p3c5'); result(stage, ok, text, back, () => RUNNERS.p3c5(stage, back)); };
    void bingoScreen(stage, { cash: 40 }, () => { if (!ended) finish(false, T('You left the hall early.', '홀을 일찍 나왔다.')); }, 60, undefined, {
      status: () => tr(T('Mission: paper pack, daub every number', '미션: 종이 팩, 숫자 빠짐없이 표시')),
      onSessionEnd: i => finish(i.paper && i.missed === 0, !i.paper ? T('The handheld did the work. Try it on paper this time.', '핸드헬드가 다 했다. 이번엔 종이로 해 보자.') : i.missed === 0 ? T('Ten games, not one number missed. The lady with eighteen cards offers you half her sandwich.', '열 게임, 숫자 하나 안 놓쳤다. 카드 열여덟 장 할머니가 샌드위치 반쪽을 건넨다.') : f(T('{m} numbers slipped by. Fewer cards, or a handheld, next time.', '숫자 {m}개를 놓쳤다. 다음엔 카드를 줄이거나 핸드헬드를 쓰자.'), { m: i.missed })),
    });
  },
  // 23장: 라이브 10게임 + 비디오 100게임 → 시간당 비용 비교 질문
  p3c6: (stage, back) => kenoMission(stage, back),
  // 24장: 슬롯 토너먼트, 끝나고 하우스 몫 질문
  p3c7: (stage, back) => {
    void slotTournamentScreen(stage, { cash: 40 }, r => {
      if (!r) { back(); return; }
      askOne(stage, back, 'p3c7', T('Same tournament, played many Saturdays: $20 entry, 200 players, $2,500 in prizes. What does one entry cost you on average?', '같은 토너먼트를 여러 토요일에: 참가비 $20, 200명, 상금 합계 $2,500. 한 번 참가하는 데 평균 얼마가 드나?'), ['$7.50', '$12.50', '$20.00', '$1.50'], 0,
        T('Prizes return $2,500 ÷ 200 = $12.50 per player on average. $20 − $12.50 = $7.50: the price of an afternoon, known before you sit.', '상금은 평균 $2,500 ÷ 200 = 1인당 $12.50을 돌려준다. $20 − $12.50 = $7.50: 앉기 전에 아는 오후 한나절의 가격.'));
    });
  },
  // 25장: 스타디움 룰렛 30스핀, 끝나고 시간당 비용 질문
  p3c8: (stage, back) => {
    let spins = 0, done = false;
    void rouletteScreen(stage, { cash: 200 }, () => {
      if (spins < 30) { result(stage, false, T('Thirty spins first.', '먼저 30스핀.'), back, () => RUNNERS.p3c8(stage, back)); return; }
      askOne(stage, back, 'p3c8', T('$3 a spin at 60 spins an hour on 0/00, versus $15 at 40 spins on the live table. Cost per hour?', '0/00에서 $3씩 시간당 60스핀 대 라이브 테이블 $15씩 40스핀. 시간당 비용은?'), ['$9.47 vs $31.56', '$3 vs $15', '$31.56 vs $9.47', 'The same'], 0,
        T('3 × 60 × 5.26% ≈ $9.47; 15 × 40 × 5.26% ≈ $31.56. Cheaper here, as long as the bet stays at $3.', '3 × 60 × 5.26% ≈ $9.47, 15 × 40 × 5.26% ≈ $31.56. 베팅이 $3에 머무는 한 여기가 싸다.'));
    }, BIG_TOP_STADIUM, {
      status: () => f(T('Mission: 30 spins at $3. Spins {n} / 30', '미션: $3로 30스핀. {n} / 30'), { n: spins }),
      onSpin: () => { spins++; if (spins === 30 && !done) { done = true; } },
    });
  },
  p3c9: (stage, back) => fieldExam(stage, back),

  // ---- 4부
  p4c1: (stage, back) => drillMission(stage, back, 'p4c1', [POOL_CSM], { count: 15, mistakes: 1, seconds: 12, title: T('Poolside payouts · {n} / {t}', '풀사이드 지급 · {n} / {t}') }),
  p4c2: (stage, back) => drillMission(stage, back, 'p4c2', [S21_BASICS], { count: 15, mistakes: 1, seconds: 14, title: T('Spanish 21 payouts · {n} / {t}', '스패니시 21 지급 · {n} / {t}') }),
  p4c3: (stage, back) => {
    const wallet = { cash: 600 }; let ended = false; let mistakes = 0, rounds = 0;
    const finish = (ok: boolean, text: Txt) => { if (ended) return; ended = true; if (ok) complete('p4c3'); result(stage, ok, text, back, () => RUNNERS.p4c3(stage, back)); };
    void blackjackScreen(stage, wallet, () => { if (!ended) finish(false, T('You left before 30 hands.', '30판 전에 일어섰다.')); }, { ...PARADISE_FREEBET, buyins: [600] }, {
      status: () => f(T('Mission: 30 hands of Free Bet, at most 2 strategy mistakes.\nHands {r} / 30 · mistakes {m}', '미션: 프리 벳 30판, 전략 실수 2개 이하.\n{r} / 30판 · 실수 {m}'), { r: rounds, m: mistakes }),
      onDecision: d => { if (d.best !== d.chosen) mistakes++; if (mistakes > 2) finish(false, T('Three mistakes. Take the free doubles on 9–11 and the free splits; the coach shows which.', '실수 셋. 9~11의 공짜 더블과 공짜 스플릿을 챙기자. 코치가 알려 준다.')); },
      onRound: r => { rounds = r.rounds; if (rounds >= 30) finish(true, f(T('Thirty hands, {m} mistake(s). You took what was free and respected the 22.', '30판, 실수 {m}개. 공짜는 챙기고 22는 존중했다.'), { m: mistakes })); },
    });
  },
  p4c4: (stage, back) => {
    let hands = 0, wrong = 0, ended = false;
    const finish = (ok: boolean, text: Txt) => { if (ended) return; ended = true; if (ok) complete('p4c4'); result(stage, ok, text, back, () => RUNNERS.p4c4(stage, back)); };
    void threeCardScreen(stage, { cash: 600 }, () => { if (!ended) finish(false, T('You left before 30 hands.', '30판 전에 일어섰다.')); }, undefined, {
      status: () => f(T('Mission: 30 hands, Q-6-4 rule, no Pair Plus on this 1-3-6-30-40 table.\nHands {h} / 30 · misplays {w}', '미션: 30판, Q-6-4 규칙, 이 1-3-6-30-40 테이블에서 페어 플러스 금지.\n{h} / 30판 · 잘못된 판단 {w}'), { h: hands, w: wrong }),
      onHand: i => {
        hands++; if (!i.correct) wrong++;
        if (i.pp > 0) finish(false, T('Pair Plus on a flush-pays-3 table: 7.28%. Read the flush line first.', '플러시 3 테이블의 페어 플러스: 7.28%. 플러시 줄부터 읽자.'));
        else if (wrong > 2) finish(false, T('Too many misplays. Q-6-4 or better: play. Worse: fold.', '잘못된 판단이 많다. Q-6-4 이상 플레이, 그보다 나쁘면 폴드.'));
        else if (hands >= 30) finish(true, f(T('Thirty hands, {w} misplay(s), no Pair Plus. That is the 2% version of this game.', '30판, 잘못된 판단 {w}개, 페어 플러스 없음. 이 게임의 2% 버전이다.'), { w: wrong }));
      },
    });
  },
  p4c5: (stage, back) => {
    let hands = 0, missed = 0, ended = false;
    const finish = (ok: boolean, text: Txt) => { if (ended) return; ended = true; if (ok) complete('p4c5'); result(stage, ok, text, back, () => RUNNERS.p4c5(stage, back)); };
    void uthScreen(stage, { cash: 800 }, () => { if (!ended) finish(false, T('You left before 30 hands.', '30판 전에 일어섰다.')); }, {
      status: () => f(T('Mission: 30 hands with at most 2 strategy mistakes: 4x before the flop, 2x on the flop, call or fold on the river.\nHands {h} / 30 · mistakes {m} / 2', '미션: 30판, 전략 실수 2개 이하: 플랍 전 4배, 플랍 2배, 리버 콜·폴드.\n{h} / 30판 · 실수 {m} / 2'), { h: hands, m: missed }),
      onHand: i => {
        hands++; missed += i.misses;
        if (missed > 2) finish(false, T('Three strategy mistakes. Raise 4x early with aces and pairs of 3s or better, 2x on a strong flop, and on the river call only with enough outs. The coach explains each one after you act.', '전략 실수 셋. 에이스와 3 이상 페어는 일찍 4배, 강한 플랍은 2배, 리버는 아웃이 충분할 때만 콜. 코치가 판단 뒤에 하나씩 설명한다.'));
        else if (hands >= 30) finish(true, T('Thirty hands, raised early and big. You played the dealer, not the people.', '30판, 일찍 크게 레이즈했다. 사람이 아니라 딜러를 상대했다.'));
      },
    });
  },
  p4c6: (stage, back) => {
    let hands = 0, pushes = 0, fouls = 0, offWay = 0, ended = false;
    const finish = (ok: boolean, text: Txt) => { if (ended) return; ended = true; if (ok) complete('p4c6'); result(stage, ok, text, back, () => RUNNERS.p4c6(stage, back)); };
    void paiGowScreen(stage, { cash: 1000 }, () => { if (!ended) finish(false, T('You left before 20 hands.', '20판 전에 일어섰다.')); }, {
      status: () => f(T('Mission: 20 hands, no foul, at most 2 hands set off the house way.\nHands {h} / 20 · off the house way {p} / 2 · foul attempts {x}', '미션: 20판, 파울 없이, 하우스 웨이에서 벗어난 세팅 2개 이하.\n{h} / 20판 · 벗어난 세팅 {p} / 2 · 파울 시도 {x}'), { h: hands, p: offWay, x: fouls }),
      onHand: i => {
        hands++; if (i.result === 'push') pushes++; if (!i.houseWay) offWay++; fouls = i.fouls;
        if (offWay > 2) { finish(false, T('Three hands off the house way. Biggest pair in back, next pair in front; with no pair, the two highest cards after the top one go in front.', '하우스 웨이에서 세 번 벗어났다. 큰 페어는 뒤, 다음 페어는 앞. 페어가 없으면 가장 높은 카드 하나는 뒤에 두고 그다음 두 장을 앞에.')); return; }
        if (hands >= 20) finish(fouls === 0, fouls ? T('A foul is caught by the dealer; at a real table the hand would be set the house way or lost. Five cards must beat two.', '파울은 딜러가 잡는다. 실제 테이블이라면 하우스 웨이로 다시 세팅되거나 진다. 다섯 장이 두 장을 이겨야 한다.')
          : f(T('Twenty hands set like the dealer’s book, {p} pushes, no fouls. A slow, cheap hour. Mr. Okafor approves.', '딜러의 규칙표처럼 세팅한 20판, 푸시 {p}번, 파울 없음. 느리고 싼 한 시간. 오카포 씨가 인정한다.'), { p: pushes }));
      },
    });
  },
  p4c7: (stage, back) => {
    let ended = false; let last = { rounds: 0, stack: 0, buy: 0, played: 0, pots: 0 };
    const goal = () => last.played >= 8 && last.pots >= 2;
    const finish = (ok: boolean, text: Txt) => { if (ended) return; ended = true; if (ok) complete('p4c7'); result(stage, ok, text, back, () => RUNNERS.p4c7(stage, back)); };
    void pokerScreen(stage, { cash: 300 }, () => { if (!ended) finish(last.rounds >= 60 && last.stack >= last.buy / 2 && goal(), last.rounds >= 60 ? (!goal() ? T('Folding every hand is not playing poker. Take part in 8 hands and win 2 pots.', '매 판 폴드하는 건 포커가 아니다. 8판 참여하고 팟 2개를 이기자.') : last.stack >= last.buy / 2 ? T('Two hours and you kept at least half. Grace owes you nothing; you owe her nothing.', '두 시간, 절반 이상 지켰다. 그레이스에게 빚진 것도, 받을 것도 없다.') : T('Down more than half. Grace said: get up and buy her a coffee.', '절반 넘게 잃었다. 그레이스 말대로 일어나 커피를 사자.')) : T('Two hours is about 60 hands.', '두 시간은 약 60판이다.')); }, {
      logo: 'BELLE RIVIERA', header: 'BELLE RIVIERA POKER ROOM · $1/$2 NO-LIMIT HOLD’EM · RAKE 10% TO $5',
      status: () => f(T('Mission: two hours (60 hands), play 8+ hands, win 2+ pots, keep half your buy-in.\nHands {h} / 60 · played {p} / 8 · pots won {w} / 2', '미션: 두 시간(60판), 8판 이상 참여, 팟 2개 이상, 바이인 절반 지키기.\n{h} / 60판 · 참여 {p} / 8 · 이긴 팟 {w} / 2'), { h: last.rounds, p: last.played, w: last.pots }),
      onHand: i => { last = i; if (i.stack < i.buy / 2) finish(false, T('Down half. Get up and buy Grace a coffee: that was the deal.', '절반을 잃었다. 일어나서 그레이스에게 커피를 사자. 그게 약속이었다.')); else if (i.rounds >= 60) finish(goal(), goal() ? T('Sixty hands, more than half your chips, and you picked your spots. You folded like an adult and bet like one too.', '60판, 칩 절반 이상, 그리고 고른 자리에서 싸웠다. 어른처럼 폴드했고, 어른처럼 걸었다.') : T('Folding every hand is not playing poker. Take part in 8 hands and win 2 pots.', '매 판 폴드하는 건 포커가 아니다. 8판 참여하고 팟 2개를 이기자.')); },
    });
  },
  // ---- 5부
  p5c1: (stage, back) => drillMission(stage, back, 'p5c1', [BAC_COUNT], { count: 12, mistakes: 1, seconds: 10, title: T('Count the hand · {n} / {t}', '손 세기 · {n} / {t}'),
    win: T('{t} hands, {w} mistake(s). Tens and faces are zero; keep the last digit.', '손 {t}개, 실수 {w}개. 10과 그림 카드는 0, 끝자리만 남긴다.'), lose: T('{w} mistake(s). Allowed: {m}. Add the cards, drop the tens digit.', '실수 {w}개. 허용: {m}개. 카드를 더하고 십의 자리는 버린다.') }),
  p5c2: (stage, back) => drillMission(stage, back, 'p5c2', [BAC_DRAW], { count: 15, mistakes: 1, seconds: 10, title: T('Drawing rules · {n} / {t}', '드로 규칙 · {n} / {t}'),
    win: T('{t} decisions, {w} mistake(s). The tableau decides; nobody chooses.', '판단 {t}개, 실수 {w}개. 규칙표가 정한다. 아무도 고르지 않는다.'), lose: T('{w} mistake(s). Allowed: {m}. Player first: 0–5 draws. Then the Banker checks the table against the Player’s third card.', '실수 {w}개. 허용: {m}개. 플레이어 먼저: 0~5면 받는다. 그다음 뱅커는 플레이어의 세 번째 카드로 표를 본다.') }),
  // 39장: 로드를 보면서도 같은 금액을 뱅커에 30판
  p5c3: (stage, back) => {
    let hands = 0, unit = 0, ended = false; const usedT = new Set<number>();
    const finish = (ok: boolean, text: Txt) => { if (ended) return; ended = true; if (ok) complete('p5c3'); result(stage, ok, text, back, () => RUNNERS.p5c3(stage, back)); };
    void lumenBaccaratScreen(stage, { cash: 1000 }, () => { if (!ended) finish(false, T('You left before 30 hands.', '30판 전에 일어섰다.')); }, { ...LUMEN_MINI, buyins: [1000] }, {
      status: () => f(T('Mission: 30 hands, the same bet on Banker every hand, whatever the road says.\nHands {h} / 30{u}', '미션: 로드가 뭐라 하든 30판 동안 매 판 뱅커에 같은 금액.\n{h} / 30판{u}'), { h: hands, u: unit ? ` · ${money(unit)}` : '' }),
      onHand: i => {
        const b = i.bets; const other = b.player + b.tie + b.dragon7 + b.panda8;
        if (!unit) unit = b.banker;
        if (other > 0 || b.banker !== unit) { finish(false, T('The road moved your hand. Same bet, same side, every hand: that is the whole mission.', '로드가 손을 움직였다. 같은 금액, 같은 쪽, 매 판: 미션은 그게 전부다.')); return; }
        hands++;
        const sideName = i.streak.side === 'banker' ? tr(T('Banker', '뱅커')) : tr(T('Player', '플레이어'));
        { const k = hands < 30 ? nextTempt(usedT, i.streak.n >= 4 && i.streak.side !== 'tie', hands === 12 || hands === 22) : null;
          if (k !== null) tempt(stage, BAC_TEMPTS(i.streak.n, sideName)[k], why => finish(false, why)); }
        if (hands >= 30) finish(true, f(T('Thirty hands, {u} on Banker each time. The longest streak you saw was just a streak.', '30판, 매번 뱅커에 {u}. 지켜본 가장 긴 연속은 그냥 연속이었다.'), { u: money(unit) }));
      },
    });
  },
  p5c4: (stage, back) => drillMission(stage, back, 'p5c4', [DT_BASICS], { count: 15, mistakes: 1, seconds: 12, title: T('Dragon Tiger payouts · {n} / {t}', '드래곤 타이거 정산 · {n} / {t}') }),
  p5c5: (stage, back) => {
    let hands = 0, banked = 0, fouls = 0, ended = false;
    const finish = (ok: boolean, text: Txt) => { if (ended) return; ended = true; if (ok) complete('p5c5'); result(stage, ok, text, back, () => RUNNERS.p5c5(stage, back)); };
    void paiGowTilesScreen(stage, { cash: 1000 }, () => { if (!ended) finish(false, T('You left before 10 hands.', '10판 전에 일어섰다.')); }, {
      status: () => f(T('Mission: 10 hands with no foul, and bank at least once (every other hand).\nHands {h} / 10 · banked {b} · foul attempts {x}', '미션: 파울 없이 10판, 최소 한 번 뱅커 잡기(두 판에 한 번 가능).\n{h} / 10판 · 뱅커 {b} · 파울 시도 {x}'), { h: hands, b: banked, x: fouls }),
      onHand: i => {
        hands++; fouls = i.fouls; if (i.banked) banked++;
        if (hands >= 10) finish(fouls === 0 && banked > 0, fouls ? T('The dealer caught a foul. The high hand must not rank below the low hand.', '딜러가 파울을 잡았다. 높은 손이 낮은 손보다 낮으면 안 된다.')
          : banked ? T('Ten hands, no foul, and you sat in Mei’s favorite chair: the bank.', '10판, 파울 없음, 그리고 메이가 좋아하는 자리, 뱅커에도 앉았다.') : T('You never banked. Mei’s whole lesson is the bank: try it on the second hand.', '뱅커를 한 번도 잡지 않았다. 메이의 수업은 뱅커가 전부다. 두 번째 판에 잡아 보자.'));
      },
    });
  },
  p5c6: (stage, back) => {
    let rolls = 0, ended = false;
    const finish = (ok: boolean, text: Txt) => { if (ended) return; ended = true; if (ok) complete('p5c6'); result(stage, ok, text, back, () => RUNNERS.p5c6(stage, back)); };
    void sicBoScreen(stage, { cash: 500 }, () => { if (!ended) finish(false, T('You left before 30 rolls.', '30회 전에 일어섰다.')); }, {
      status: () => f(T('Mission: 30 rolls, only Small or Big.\nRolls {r} / 30', '미션: 30회, 스몰이나 빅에만.\n{r} / 30회'), { r: rolls }),
      onRoll: i => {
        if (i.bets.some(b => b.bet.kind !== 'small' && b.bet.kind !== 'big')) { finish(false, T('A bright square caught you. Small and Big are 2.78%; everything else is 7.9% to 19%.', '밝은 칸에 걸렸다. 스몰·빅은 2.78%, 나머지는 7.9%~19%.')); return; }
        rolls++;
        if (rolls === 8 || rolls === 19) tempt(stage, rolls === 8 ? { who: T('A woman at the rail', '레일 옆 여자'), says: T('“Triples are hot tonight! Throw something on any triple with me!”', '“오늘 밤 트리플이 뜨거워! 나랑 애니 트리플에 좀 걸어!”'),
          good: T('Stay on Small or Big', '스몰이나 빅에 그대로'), bad: [T('$10 on any triple', '애니 트리플에 $10'), T('$10 on a specific triple: it pays 180', '특정 트리플에 $10: 180배'), ],
          why: T('Any triple pays 30 to 1 on a 1-in-36 shot: 13.9% edge. A specific triple is 16.2%. Hot is not a number.', '애니 트리플은 36분의 1에 30배: 엣지 13.9%. 특정 트리플은 16.2%. “뜨겁다”는 숫자가 아니다.') }
          : { who: T('Your own head', '내 머릿속'), says: T('Small has won five of the last six. Big must be next…', '최근 여섯 번 중 다섯 번이 스몰. 이제 빅 차례일 텐데…'),
          good: T('Bet the way I planned; the dice forget', '계획대로. 주사위는 잊는다'), bad: [T('Double on Big: it’s due', '빅에 두 배: 나올 때다'), T('Skip a roll, then double', '한 번 쉬고 두 배')],
          why: T('Each roll is new. “Due” is the gambler’s fallacy from Chapter 45.', '매번 새 굴림이다. “나올 때”는 45장의 도박사의 오류다.') }, why => finish(false, why));
        if (rolls >= 30) finish(true, T('Thirty rolls on the cheapest squares. You watched the triples light up and kept your chips dark.', '가장 싼 칸에서 30회. 트리플이 빛나는 걸 보고도 칩은 어두운 칸에 두었다.'));
      },
    });
  },
  p5c7: (stage, back) => sceneMission(stage, back, 'p5c7', SCENES.p5c7),
  p5c8: (stage, back) => drillMission(stage, back, 'p5c8', [SALON_PAY], { count: 12, mistakes: 1, seconds: 12, title: T('Squeeze salon · {n} / {t}', '스퀴즈 살롱 · {n} / {t}') }),
  // 45장: $200, 판당 $25 뱅커, 20판
  p5c9: (stage, back) => {
    let hands = 0, longest = 0, ended = false; const usedT = new Set<number>();
    const finish = (ok: boolean, text: Txt) => { if (ended) return; ended = true; if (ok) complete('p5c9'); result(stage, ok, text, back, () => RUNNERS.p5c9(stage, back)); };
    void lumenBaccaratScreen(stage, { cash: 200 }, () => { if (!ended) finish(false, T('You stood up before 20 hands without hitting your stop.', '멈춤 선에 닿지 않았는데 20판 전에 일어섰다.')); }, { ...LUMEN_MINI, buyins: [200] }, {
      status: () => f(T('Mission: $25 on Banker, every hand, 20 hands (or until the $200 is gone).\nHands {h} / 20 · longest streak {s}', '미션: 매 판 뱅커에 $25, 20판(또는 $200가 바닥날 때까지).\n{h} / 20판 · 가장 긴 연속 {s}'), { h: hands, s: longest }),
      onHand: i => {
        const b = i.bets;
        if (b.banker !== 25 || b.player + b.tie + b.dragon7 + b.panda8 > 0) { finish(false, T('The plan was $25 on Banker. The streak talked, and you listened.', '계획은 뱅커에 $25였다. 연속이 말을 걸었고, 당신은 들었다.')); return; }
        hands++; if (i.streak.side && i.streak.side !== 'tie') longest = Math.max(longest, i.streak.n);
        const sideName = i.streak.side === 'banker' ? tr(T('Banker', '뱅커')) : tr(T('Player', '플레이어'));
        { const k = hands < 20 ? nextTempt(usedT, i.streak.n >= 4 && i.streak.side !== 'tie', hands === 9 || hands === 15) : null;
          if (k !== null) tempt(stage, BAC_TEMPTS(i.streak.n, sideName)[k], why => finish(false, why)); }
        if (hands >= 20) finish(true, f(T('Twenty hands, the same $25 every time. Longest streak: {s}. You stood up when you said you would.', '20판, 매번 같은 $25. 가장 긴 연속: {s}. 말한 때에 일어섰다.'), { s: longest }));
      },
      onLeave: i => { if (hands > 0 && i.rail < 25 && !ended) { finish(true, T('The $200 is gone and so are you: the stop worked exactly as planned.', '200달러가 바닥났고, 당신도 일어섰다. 멈춤 선이 계획대로 작동했다.')); return true; } },
    });
  },
  // ---- 6부
  p6c1: (stage, back) => sceneMission(stage, back, 'p6c1', SCENES.p6c1),
  p6c2: (stage, back) => drillMission(stage, back, 'p6c2', [HOLD_EDGE], { count: 12, mistakes: 1, seconds: 25, title: T('Edge or hold · {n} / {t}', '엣지인가 홀드인가 · {n} / {t}'),
    win: T('{t} answers, {w} mistake(s). Edge is the price; hold is what this month happened to keep.', '답 {t}개, 실수 {w}개. 엣지는 가격, 홀드는 이번 달에 우연히 남은 몫이다.'), lose: T('{w} mistake(s). Allowed: {m}. Edge is on the bet; hold is win ÷ drop.', '실수 {w}개. 허용: {m}개. 엣지는 베팅에 붙고, 홀드는 윈 ÷ 드롭이다.') }),
  // 48장: 프리야의 모델로 3:2와 6:5를 1년씩 돌려 비교
  p6c3: (stage, back) => {
    const runs: Partial<Record<'3:2' | '6:5', Quarter>> = {}; let ended = false;
    const start: MgmtState = { ...OLD_PLAN, renovation: false };
    const status = () => f(T('Mission: run a full year with 3:2, and a full year with 6:5.\n3:2 {a} · 6:5 {b}', '미션: 3:2로 1년, 6:5로 1년 돌리기.\n3:2 {a} · 6:5 {b}'),
      { a: runs['3:2'] ? kd(runs['3:2'].cashFlow) : '—', b: runs['6:5'] ? kd(runs['6:5'].cashFlow) : '—' });
    mgmtScreen(stage, {
      title: T('Priya’s model', '프리야의 모델'), brief: T('The old Silver Lantern, one rule at a time. Change only the blackjack payout and run 52 weeks each way. The math is exact; how people react is an estimate.', '예전 실버 랜턴, 규칙 하나씩. 블랙잭 배당만 바꿔서 각각 52주를 돌려 보자. 계산은 정확하고, 사람들의 반응은 추정이다.'),
      weeks: 52, start, withFine: false, locked: ['crapsOdds', 'vp', 'slotHold', 'comps', 'promo', 'priceTags', 'surveillance', 'nightSupervisor', 'auditor', 'marketing', 'renovation'], status,
      onRun: (q, s) => {
        runs[s.bj] = q;
        if (runs['3:2'] && runs['6:5'] && !ended) {
          ended = true; complete('p6c3');
          const a = runs['3:2'], b = runs['6:5'];
          result(stage, true, f(T('Over a year: 3:2 cash flow {a}, reputation {ra}. 6:5 cash flow {b}, reputation {rb}. Table win rose with 6:5, and the regulars who left took their slot play with them.', '1년 동안: 3:2 현금 흐름 {a}, 평판 {ra}. 6:5 현금 흐름 {b}, 평판 {rb}. 6:5로 테이블 윈은 늘었지만, 떠난 단골이 슬롯 플레이까지 데려갔다.'),
            { a: kd(a.cashFlow), b: kd(b.cashFlow), ra: Math.round(a.reputation), rb: Math.round(b.reputation) }), back, () => RUNNERS.p6c3(stage, back));
        }
      },
      onExit: back,
    });
  },
  p6c4: (stage, back) => sceneMission(stage, back, 'p6c4', SCENES.p6c4),
  p6c5: (stage, back) => drillMission(stage, back, 'p6c5', [PAST_POST], { count: 12, mistakes: 1, seconds: 20, title: T('Review the clips · {n} / {t}', '영상 검토 · {n} / {t}'),
    win: T('{t} clips, {w} mistake(s). Joy wants you on Thursdays.', '영상 {t}개, 실수 {w}개. 조이가 목요일마다 와 달란다.'), lose: T('{w} mistake(s). Allowed: {m}. Watch the dolly: anything placed after it goes down is a past post.', '실수 {w}개. 허용: {m}개. 돌리를 보자. 그게 내려간 뒤에 놓인 것은 패스트 포스트다.') }),
  p6c6: (stage, back) => sceneMission(stage, back, 'p6c6', SCENES.p6c6),
  p6c7: (stage, back) => sceneMission(stage, back, 'p6c7', SCENES.p6c7),
  // 53장: 예산 안에서 재개장 계획. 청문회 약속(케이지 감독관, 외부 감사, 감시 상근)과 명판 약속(3:2, 가격 표시)을 지키고, 예상 비율 1.25 이상
  p6c8: (stage, back) => {
    const budget = 90000; let ended = false;
    const start: MgmtState = { ...OLD_PLAN, renovation: false };
    mgmtScreen(stage, {
      title: T('Reopening plan', '재개장 계획'), brief: T('Cash on hand for one-off costs: $90k (the $20k fine and the $4k camera are already in). Keep the hearing promises and the plate promises, and aim for an expected ratio of 1.25 or better.', '일회성 비용에 쓸 현금: $90k ($20k 벌금과 $4k 카메라는 이미 포함). 청문회 약속과 명판 약속을 지키고, 예상 비율 1.25 이상을 노리자.'),
      weeks: 13, start, withFine: true, budget, planOnly: true,
      status: () => tr(T('Promises: night cage supervisor · outside auditor · full-time surveillance · 3:2 blackjack · price plates', '약속: 케이지 야간 감독관 · 외부 감사 · 감시 상근 · 블랙잭 3:2 · 가격 명판')),
      onPlan: (s, e) => {
        if (ended) return;
        const broken: string[] = [];
        if (!s.nightSupervisor) broken.push(tr(T('night cage supervisor', '케이지 야간 감독관')));
        if (!s.auditor) broken.push(tr(T('outside auditor', '외부 감사')));
        if (s.surveillance !== 'full') broken.push(tr(T('full-time surveillance', '감시 상근')));
        if (s.bj !== '3:2') broken.push(tr(T('3:2 on the plates', '명판의 3:2')));
        if (!s.priceTags) broken.push(tr(T('price plates', '가격 명판')));
        const over = oneOffOf(s, true) > budget;
        ended = true;
        if (broken.length || over || e.dscr < 1.25) {
          result(stage, false, broken.length ? f(T('A promise is missing: {x}.', '빠진 약속: {x}.'), { x: broken.join(', ') }) : over ? T('Over budget. The renovation is nice; the ratio is necessary.', '예산 초과. 리노베이션은 좋지만 비율은 필수다.') : f(T('Expected ratio {d}. Look at the promotions, comps and marketing lines.', '예상 비율 {d}. 프로모션, 콤프, 마케팅 줄을 보자.'), { d: e.dscr.toFixed(2) }), back, () => RUNNERS.p6c8(stage, back));
          return;
        }
        try { storage.setItem('lantern_plan', JSON.stringify(s)); } catch { /* 저장 불가 */ }
        complete('p6c8');
        result(stage, true, f(T('Plan filed. Expected ratio {d}, one-off costs ${o}k. Now the quarter has to happen.', '계획 제출. 예상 비율 {d}, 일회성 비용 ${o}k. 이제 분기가 실제로 지나가야 한다.'), { d: e.dscr.toFixed(2), o: Math.round(oneOffOf(s, true) / 1000) }), back, () => RUNNERS.p6c8(stage, back));
      },
      onExit: back,
    });
  },
  // 54장: 13주 운영. 비율 1.25 이상, 준법 지적 없음, 명판 약속 유지
  p7c1: (stage, back) => sceneMission(stage, back, 'p7c1', SCENES.p7c1),
  p7c2: (stage, back) => tableQuiz(stage, back, 'p7c2', () => { const r = new Xoshiro128(cryptoSeed()); return makeTest(HOST_PAY, () => r.next()).slice(0, 6); }, { every: 2, miss: 1,
    brief: T('Mission: Victor walks you to a $25 game at the Aurelian and talks hosting between hands. Answer like the host you would want.', '미션: 빅터가 $25 테이블로 데려가 판 사이마다 호스트 일을 말한다. 내가 원할 호스트처럼 답한다.'),
    win: T('{t} questions, {x} wrong, and you never lost track of your own hand. Victor, almost impressed: “You would make a dangerous host.”', '질문 {t}개, 틀림 {x}개, 그리고 내 패도 놓치지 않았다. 빅터가 조금 감탄한다: “위험한 호스트가 되겠군요.”') , venue: AUR_BJ, cash: 1000 }),
  p7c3: (stage, back) => drillMission(stage, back, 'p7c3', [RATING_SLIP], { count: 10, mistakes: 1, seconds: 45, title: T('Rating slips · {n} / {t}', '레이팅 슬립 · {n} / {t}'),
    win: T('{t} slips, {w} mistake(s). Amara would let you hold her tablet.', '슬립 {t}장, 실수 {w}개. 아마라라면 태블릿을 맡길 것이다.'), lose: T('{w} mistake(s). Allowed: {m}. Average the check-ins; buy-in is not a bet.', '실수 {w}개. 허용: {m}개. 확인한 베팅을 평균 내고, 바이인은 베팅이 아니다.') }),
  p7c4: (stage, back) => tableQuiz(stage, back, 'p7c4', () => { const r = new Xoshiro128(cryptoSeed()); return makeTest(CASINO_CREDIT, () => r.next()).slice(0, 6); }, { every: 2, miss: 1,
    brief: T('Mission: a credit application sits on the rail while you play. Every answer goes on the file.', '미션: 치는 동안 레일 위에 크레딧 신청서가 놓여 있다. 답마다 서류에 들어간다.'),
    win: T('{t} questions, {x} wrong. The application stays unsigned, which was the right answer all along.', '질문 {t}개, 틀림 {x}개. 신청서는 서명 없이 남았다. 처음부터 그게 정답이었다.') , venue: AUR_BJ, cash: 1000 }),
  p7c5: (stage, back) => tourneyMission(stage, back, 'p7c5', false),
  // 61장: 실제 테이블에서 하이로. 세 판마다 엘리엇이 러닝 카운트를 묻는다 (다섯 번, 실수 1개까지)
  p7c6: (stage, back) => bjMission(stage, back, 'p7c6', finish => {
    let rc = 0, asked = 0, wrong = 0, open = false;
    return {
      status: () => f(T('Mission: keep the Hi-Lo running count (2–6 +1, 7–9 0, 10–A −1). Elliot asks every 3 hands.\nAsked {a} / 5 · mistakes {w} / 1', '미션: 하이로 러닝 카운트를 센다 (2~6 +1, 7~9 0, 10~A −1). 엘리엇이 세 판마다 묻는다.\n질문 {a} / 5 · 실수 {w} / 1'), { a: asked, w: wrong }),
      onCard: c => { rc += hiLo(c); },
      onRound: r => {
        if (r.rounds % 3 || open) return;
        open = true;
        const rng = new Xoshiro128(cryptoSeed());
        // 정답 위치가 고정되지 않게: ±1~3 중 셋을 무작위로
        const start = rc - Math.floor(rng.next() * 4); // 연속한 네 수, 정답 자리는 고르게
        const opts = [start, start + 1, start + 2, start + 3];
        const m = el('div', 'modal'); const p = el('div', 'panel');
        p.append(el('h3', '', tr(T('Elliot, quietly', '엘리엇, 작게'))), el('p', '', tr(T('“Running count?”', '“러닝 카운트?”'))));
        const row = el('div', 'row');
        for (const v of opts) {
          const b = el('button', 'btn', (v > 0 ? '+' : '') + v);
          b.onclick = () => {
            asked++; const ok = v === rc; if (!ok) wrong++;
            answerFx(b, ok);
            p.append(el('p', ok ? 'reward' : 'freenote', ok ? tr(T('“Good.”', '“좋아요.”')) : f(T('“It’s {c}.” Keep going from the right number.', '“{c}예요.” 맞는 숫자에서 다시 이어 가요.'), { c: (rc > 0 ? '+' : '') + rc })));
            row.querySelectorAll('button').forEach(x => ((x as HTMLButtonElement).disabled = true));
            setTimeout(() => {
              m.remove(); open = false;
              if (wrong > 1) finish(false, T('Two counts off. Pair the small cards with the big ones and they cancel; count only what is left.', '카운트를 두 번 틀렸다. 작은 카드와 큰 카드를 짝지으면 서로 지워진다. 남는 것만 센다.'));
              else if (asked >= 5) finish(true, f(T('Five counts, {w} off. Elliot: “Now do it while someone talks to you about soccer.”', '카운트 다섯 번, 틀린 것 {w}개. 엘리엇: “이제 누가 옆에서 축구 얘기할 때도 해 봐요.”'), { w: wrong }));
            }, ok ? 700 : 1800);
          };
          row.append(b);
        }
        p.append(row); m.append(p);
        setTimeout(() => stage.querySelector('.screen')?.append(m), 1000); // 정산 연출이 끝난 뒤
      },
    };
  }),
  p7c7: (stage, back) => tableQuiz(stage, back, 'p7c7', () => { const r = new Xoshiro128(cryptoSeed()); return makeTest(BACKOFF_RULES, () => r.next()).slice(0, 6); }, { every: 2, miss: 1,
    brief: T('Mission: the floor is watching this table. Between hands, sort what is legal, what gets you backed off and what is a felony.', '미션: 플로어가 이 테이블을 보고 있다. 판 사이마다 합법, 퇴출, 중죄를 가른다.'),
    win: T('{t} calls, {x} wrong. You know where the lines are, and you never had to cross one to find out.', '판단 {t}개, 틀림 {x}개. 선이 어디 있는지 안다. 넘어 보지 않고도.') , venue: AUR_BJ, cash: 1000 }),
  p7c8: (stage, back) => drillMission(stage, back, 'p7c8', [TOURNEY_ENDGAME], { count: 10, mistakes: 2, seconds: 45, title: T('Amara’s homework · {n} / {t}', '아마라의 숙제 · {n} / {t}'),
    win: T('{t} last hands, {w} mistake(s). Bet for the seat, not the hand.', '마지막 판 {t}개, 실수 {w}개. 판이 아니라 자리를 위해 걸었다.'), lose: T('{w} mistake(s). Allowed: {m}. Check both-win and both-lose first; they happen most.', '실수 {w}개. 허용: {m}개. 둘 다 이김, 둘 다 짐부터 본다. 그게 가장 자주 일어난다.') }),
  p7c9: (stage, back) => tourneyMission(stage, back, 'p7c9', true),
  // ---- 8부
  p8c1: (stage, back) => sceneMission(stage, back, 'p8c1', SCENES.p8c1),
  p8c2: (stage, back) => sceneMission(stage, back, 'p8c2', SCENES.p8c2),
  p8c3: (stage, back) => quizMission(stage, back, 'p8c3', () => finalExam(), { pass: 16, title: T('Final exam · {n} / {t}', '기말시험 · {n} / {t}') }),
  p8c4: (stage, back) => drillMission(stage, back, 'p8c4', [GAMBLERS_RUIN], { count: 10, mistakes: 2, seconds: 45, title: T('Before Alex plays · {n} / {t}', '알렉스가 치기 전에 · {n} / {t}'),
    win: T('{t} answers, {w} mistake(s). Alex picks three hours with you.', '답 {t}개, 실수 {w}개. 알렉스는 너와의 세 시간을 고른다.'), lose: T('{w} mistake(s). Allowed: {m}. More bets give the edge more chances.', '실수 {w}개. 허용: {m}개. 베팅이 많을수록 엣지의 기회가 많다.') }),
  p8c5: (stage, back) => tourneyMission(stage, back, 'p8c5', true, true),
  p8c6: (stage, back) => sceneMission(stage, back, 'p8c6', SCENES.p8c6),
  p8c7: (stage, back) => {
    // 냅킨은 내가 쓴다: 손실 한도와 이익 한도. 한도에 닿으면 일어선다. 한도를 넘어 한 판이라도 더 치면 실패
    const napkin = (go: (loss: number, win: number) => void) => {
      stage.innerHTML = '';
      const s = el('div', 'screen menuscreen'); stage.append(s);
      s.append(el('h2', '', tr(T('The napkin', '냅킨'))), el('p', 'freenote', tr(T('$1,000 cash, $100 a hand on Player or Banker, twenty hands at most. Write your own two lines before you sit: when you stop if it goes badly, and when you stop if it goes well.', '현금 $1,000, 플레이어나 뱅커에 판당 $100, 최대 20판. 앉기 전에 두 줄을 직접 쓴다: 잘 안 풀리면 멈출 곳, 잘 풀려도 멈출 곳.'))));
      let loss = 500, win = 500;
      const row = (label: L, vals: number[], get: () => number, set: (v: number) => void, sign: string) => {
        const r = el('div', 'row'); r.append(el('b', '', tr(label)));
        for (const v of vals) { const b = el('button', 'btn small' + (get() === v ? ' gold' : ''), sign + money(v)); b.onclick = () => { set(v); draw(); }; r.append(b); }
        return r;
      };
      const box = el('div', 'panel wide'); s.append(box);
      const draw = () => { box.innerHTML = ''; box.append(row(T('Stop if I am down', '이만큼 잃으면 멈춤'), [300, 500, 800], () => loss, v => (loss = v), '−'), row(T('Stop if I am up', '이만큼 따면 멈춤'), [200, 500, 1000], () => win, v => (win = v), '+')); };
      draw();
      const goB = el('button', 'btn gold big', tr(T('Sign the napkin and sit', '냅킨에 서명하고 앉기'))); goB.onclick = () => go(loss, win);
      const b2 = el('button', 'btn', tr(T('Back', '돌아가기'))); b2.onclick = back;
      const r = el('div', 'row'); r.append(goB, b2); s.append(r);
    };
    napkin((stopLoss, stopWin) => {
      setBuyinNote(T('Tonight the napkin is the rule, not the 40× guideline: $1,000 is the whole budget for twenty $100 hands, and that is the point. You are meant to be able to lose all of it and still go home fine.', '오늘 밤 규칙은 40배 안내가 아니라 냅킨이다. $100씩 20판에 $1,000이 예산 전부이고, 그게 핵심이다. 전부 잃어도 괜찮게 집에 갈 수 있는 돈이어야 한다.'));
      let hands = 0, ended = false, bank = 1000, hit: '' | 'loss' | 'win' = ''; const usedT = new Set<number>();
      const finish = (ok: boolean, text: Txt) => { if (ended) return; ended = true; if (ok) complete('p8c7'); result(stage, ok, text, back, () => RUNNERS.p8c7(stage, back)); };
      void lumenBaccaratScreen(stage, { cash: 1000 }, () => { if (!ended) finish(false, T('You left before twenty hands without reaching either line on the napkin. Leaving is always allowed in real life; this mission asks you to keep the plan you wrote.', '냅킨의 어느 선에도 닿지 않았는데 20판 전에 일어섰다. 실제로는 언제든 일어서도 된다. 이 미션은 직접 쓴 계획을 지키는 것이다.')); }, JADE_PAVILION, {
        status: () => f(T('Your napkin: stop at −{l} or +{w}, or after 20 hands. $100 on one side, nothing else.\nHands {h} / 20 · now {n}', '나의 냅킨: −{l} 또는 +{w}에서 멈춤, 아니면 20판. 한쪽에 $100, 그 밖엔 없음.\n{h} / 20판 · 지금 {n}'), { l: money(stopLoss), w: money(stopWin), h: hands, n: (bank >= 1000 ? '+' : '−') + money(Math.abs(bank - 1000)) }) + (hit ? '\n' + tr(hit === 'loss' ? T('You reached your loss line. Color up and leave.', '손실 선에 닿았다. 칩을 바꾸고 일어서자.') : T('You reached your win line. Color up and leave.', '이익 선에 닿았다. 칩을 바꾸고 일어서자.')) : ''),
        onHand: i => {
          if (hit) { finish(false, hit === 'loss' ? T('The napkin said stop. One more hand to win it back is how the first night went.', '냅킨은 멈추라고 했다. 되찾으려고 한 판 더, 첫날 밤이 그렇게 흘러갔다.') : T('The napkin said stop while you were ahead. “One more shoe” is the oldest line in the building.', '냅킨은 앞서 있을 때 멈추라고 했다. “한 슈만 더”는 이 건물에서 가장 오래된 말이다.')); return; }
          const b = i.bets; const main = b.player + b.banker;
          if (main !== 100 || (b.player > 0 && b.banker > 0) || b.tie + b.dragon7 + b.panda8 > 0) { finish(false, T('The napkin said $100 on one side, nothing else. The table talked you out of your plan.', '냅킨에는 한쪽에 $100, 다른 건 없다고 적혀 있었다. 테이블이 계획을 말로 바꿔 버렸다.')); return; }
          hands++; bank += i.net;
          if (bank <= 1000 - stopLoss) hit = 'loss'; else if (bank >= 1000 + stopWin) hit = 'win';
          // 선에 닿는 바로 그 순간, 테이블이 말을 건다
          if (hit) tempt(stage, hit === 'loss'
            ? { who: T('Victor Crane, at your shoulder', '어깨 너머의 빅터 크레인'), says: T('“Miss Ashford. A shoe this cold always turns. I can have a marker here in two minutes.”', '“애시퍼드 양. 이렇게 차가운 슈는 꼭 돌아섭니다. 2분이면 마커를 가져다드리죠.”'), good: T('“Good night, Victor.”', '“안녕히 가세요, 빅터.”'), bad: [T('“No marker. I’ll drop to $25 a hand for ten minutes with what’s left.”', '“마커는 됐어요. 남은 걸로 10분만 판당 $25로 내려서 칠게요.”'), T('“Just enough to get back to even, then I leave.”', '“본전 될 만큼만, 그리고 일어날게요.”')], why: T('The loss line is there so that this conversation never happens. You wrote it before you sat down, when you were thinking clearly.', '손실 선은 바로 이 대화를 하지 않으려고 있다. 앉기 전, 머리가 맑을 때 직접 쓴 선이다.') }
            : { who: T('The dealer, smiling', '웃는 딜러'), says: T('“You’re on a roll, Miss Ashford. New shoe coming up.”', '“흐름 좋으시네요, 애시퍼드 양. 새 슈 들어갑니다.”'), good: T('“Color me up, please.”', '“칩 바꿔 주세요.”'), bad: [T('“I’ll keep the win in my pocket and play the original $1,000.”', '“딴 건 주머니에 넣고 원래 $1,000으로만 칠게요.”'), T('“Let me press it once.”', '“한 번만 키워 볼게요.”')], why: T('A win line is the hardest stop in the building, and the most valuable: the next shoe doesn’t know you are winning.', '이익 선은 이 건물에서 가장 어려운 멈춤이고, 가장 값진 멈춤이다. 다음 슈는 당신이 이기고 있다는 걸 모른다.') }, why => finish(false, why));
          const sideName = i.streak.side === 'banker' ? tr(T('Banker', '뱅커')) : tr(T('Player', '플레이어'));
          { const k = hit ? null : hands < 20 ? nextTempt(usedT, i.streak.n >= 4 && i.streak.side !== 'tie', hands === 7 || hands === 13 || hands === 17) : null;
          if (k !== null) tempt(stage, BAC_TEMPTS(i.streak.n, sideName)[k], why => finish(false, why)); }
          if (hands >= 20 && !hit) finish(true, T('Twenty hands, never past either line. You color up and stand up from the chair where it all began. Nobody notices. That is the point.', '20판, 어느 선도 넘지 않았다. 칩을 바꾸고 모든 게 시작된 그 의자에서 일어선다. 아무도 알아차리지 못한다. 그게 핵심이다.'));
        },
        onLeave: () => { if (temptPending) return true; if (hit && !ended) { finish(true, hit === 'loss' ? f(T('Down {l}, exactly where the napkin said to stop, and you stopped. No marker, no ATM.', '냅킨이 멈추라고 한 바로 그 −{l}에서, 멈췄다. 마커도, 인출기도 없이.'), { l: money(stopLoss) }) : f(T('Up {w}, and you left with it. The hardest stop in the building is the one while you are winning.', '+{w}, 그리고 그걸 들고 일어섰다. 이 건물에서 가장 어려운 멈춤은 이기고 있을 때의 멈춤이다.'), { w: money(stopWin) })); return true; } },
      });
    });
  },
  p8c8: (stage, back) => sceneMission(stage, back, 'p8c8', SCENES.p8c8),
  p8c9: (stage, back) => {
    let saved: MgmtState | null = null;
    try { saved = JSON.parse(storage.getItem('lantern_plan') ?? 'null'); } catch { saved = null; }
    const start: MgmtState = saved ?? { ...OLD_PLAN, priceTags: true, renovation: false };
    mgmtScreen(stage, {
      title: T('The Rest of the Year', '나머지 한 해'), brief: T('Thirty-nine more weeks of the Silver Lantern: the ledger Lottie carries to the family table. Over a longer stretch, luck matters less and the plan matters more.', '실버 랜턴의 39주 더. 로티가 가족의 식탁에 들고 가는 장부. 기간이 길수록 운은 덜, 계획은 더 중요해진다.'),
      weeks: 39, start, withFine: false, paidUp: true, locked: ['bj', 'priceTags', 'slotHold', 'vp'], target: 1.75, hideExpected: true,
      events: [
        ...(start.slotHold >= 0.1 ? [] : [        { week: 13, title: T('The slot tech, before the holidays', '연휴 앞, 슬롯 기술자'), text: T(`“Everybody tightens for December. Let me raise the par from ${Math.round(start.slotHold * 100)}% to ten. Nobody can tell from the stool.”`, `“12월엔 다들 조여요. 보유율을 ${Math.round(start.slotHold * 100)}%에서 10%로 올리죠. 의자에 앉아선 아무도 몰라요.”`),
          options: [{ label: T('Keep the hold where it is', '보유율은 그대로'), change: {} }, { label: T('Raise it to 10% for the season', '시즌 동안 10%로'), change: { slotHold: 0.1 as MgmtState['slotHold'], platesOff: true } }] }]),
        { week: 26, title: T('A bus-tour operator', '버스 관광 업체'), text: T('“Forty coaches a month from the senior centers in Henderson. My people get a $10 buffet voucher each, and comps on what they actually lose, thirty cents on the dollar, so they feel looked after. Or I send you twenty-five coaches on your theo comps, if you insist.” Each guest brings about $40 and plays the slots for an hour and a half.', '“헨더슨 노인 센터에서 한 달에 버스 마흔 대. 손님마다 $10 뷔페 쿠폰, 그리고 실제로 잃은 만큼 1달러에 30센트 콤프. 대접받는 기분 들게요. 고집하시면 띠오 기준 콤프로 스물다섯 대만 보내고.” 손님 한 명은 $40쯤 들고 와서 슬롯을 한 시간 반 친다.'),
          options: [{ label: T('No tour; the regulars keep their Fridays', '받지 않는다, 금요일은 단골의 것'), change: { busTour: 'none' } }, { label: T('Twenty-five coaches, comps on theo, $10 vouchers', '스물다섯 대, 띠오 콤프, $10 쿠폰'), change: { busTour: 'theo' } }, { label: T('Forty coaches on his terms: comps on losses', '마흔 대, 업체 조건대로 손실 콤프'), change: { busTour: 'losses' } }, { label: T('No tour; spend $15k more a month on marketing', '받지 않고 마케팅에 월 $15k 더'), change: { marketing: 35000 } }] },
      ],
      status: () => tr(T('Mission: ratio 1.75 or better, no compliance findings.', '미션: 비율 1.75 이상, 준법 지적 없음.')),
      onRun: (q, s) => {
        if (s.platesOff) { result(stage, false, T('The plates on every machine still show the old hold. The slots held 10%. The ratio looks lovely, and the first player who reads the plate calls the Board. The promise was the price on every door.', '모든 기계의 명판은 아직 예전 보유율을 말한다. 슬롯은 10%를 가져갔다. 비율은 예쁘지만, 명판을 읽은 첫 손님이 보드에 전화한다. 약속은 모든 문에 붙은 가격이었다.'), back, () => RUNNERS.p8c9(stage, back)); return; }
        const ok = q.dscr >= 1.75 && q.findings.length === 0 && s.bj === '3:2' && s.priceTags;
        if (ok) complete('p8c9');
        result(stage, ok, ok ? f(T('Ratio {d} over thirty-nine weeks. A green ledger, a profitable year, and the price on every door.', '39주 비율 {d}. 초록 장부, 흑자인 한 해, 그리고 모든 문에 붙은 가격.'), { d: q.dscr.toFixed(2) })
          : q.findings.length ? T('A compliance finding. The family table will ask about it, and so will the Board.', '준법 지적이 나왔다. 가족의 식탁도, 보드도 그걸 물을 것이다.')
          : f(T('Ratio {d}. Give the plan more margin and run the year again.', '비율 {d}. 계획에 여유를 더 두고 한 해를 다시 돌려 보자.'), { d: q.dscr.toFixed(2) }), back, () => RUNNERS.p8c9(stage, back));
      },
      onExit: back,
    });
  },
  p6c9: (stage, back) => {
    let saved: MgmtState | null = null;
    try { saved = JSON.parse(storage.getItem('lantern_plan') ?? 'null'); } catch { saved = null; }
    const start: MgmtState = saved ?? { ...OLD_PLAN, priceTags: true, renovation: false };
    mgmtScreen(stage, {
      title: T('Quarter One', '첫 분기'), brief: T('Thirteen weeks of the reopened Silver Lantern. Luck will move the result; a plan with a margin survives a bad week.', '재개장한 실버 랜턴의 13주. 운이 결과를 흔든다. 여유 있는 계획은 나쁜 한 주를 버틴다.'),
      weeks: 13, start, withFine: true, locked: ['bj', 'priceTags', 'slotHold', 'vp'], target: 1.25, hideExpected: true,
      status: () => tr(T('Mission: ratio 1.25 or better, no compliance findings.', '미션: 비율 1.25 이상, 준법 지적 없음.')),
      onRun: (q, s) => {
        const ok = q.dscr >= 1.25 && q.findings.length === 0 && s.bj === '3:2' && s.priceTags;
        if (ok) complete('p6c9');
        result(stage, ok, ok ? f(T('Ratio {d}. Meridian gets an audited report by certified mail.', '비율 {d}. 메리디언은 감사받은 보고서를 등기로 받는다.'), { d: q.dscr.toFixed(2) })
          : q.findings.length ? T('The ratio is not the only promise. A compliance finding this quarter and the Board is back.', '비율만이 약속은 아니다. 이번 분기에 준법 지적이 나오면 보드가 다시 온다.')
          : f(T('Ratio {d}. Bad luck, a thin plan, or both. Give the plan more margin and run it again.', '비율 {d}. 운이 나빴거나, 계획에 여유가 없었거나, 둘 다. 여유를 더 두고 다시 돌려 보자.'), { d: q.dscr.toFixed(2) }), back, () => RUNNERS.p6c9(stage, back));
      },
      onExit: back,
    });
  },
  p4c8: (stage, back) => quizMission(stage, back, 'p4c8', () => {
    const r = new Xoshiro128(cryptoSeed()); const R = () => r.next();
    const jabs: Question[] = [
      { q: T('Sydney: “Can I take a picture of you in your name tag? For Daddy?”', '시드니: “명찰 단 너 사진 찍어도 돼? 아빠 보여 드리게?”'), choices: [T('“Photos aren’t permitted at the table, ma’am.”', '“테이블에서는 사진 촬영이 안 됩니다, 손님.”'), T('“Go ahead, I don’t care.”', '“찍든지, 상관없어.”'), T('“Put that phone away or I walk.”', '“폰 치워, 아니면 나 간다.”')], answer: 0, why: T('Polite, true, and about the table.', '정중하고, 사실이고, 테이블 얘기다.') },
      { q: T('Sydney: “Did you ever pay Victor back?”', '시드니: “빅터한테 갚긴 했어?”'), choices: [T('“Insurance, ma’am? The dealer shows an ace.”', '“인슈어런스 하시겠습니까? 딜러 업카드가 에이스입니다.”'), T('“Every cent, early. Ask him.”', '“한 푼도 안 빼고, 기한 전에. 물어봐.”'), T('“That’s none of your business.”', '“네가 상관할 일 아니야.”')], answer: 0, why: T('The dealer’s job is the game. Not one word about the marker.', '딜러의 일은 게임이다. 마커 얘기는 한마디도.') },
      { q: T('Sydney: “You were always weird.”', '시드니: “넌 원래 이상했어.”'), choices: [T('“Thank you for playing. Good luck this afternoon.”', '“함께해 주셔서 감사합니다. 즐거운 오후 되세요.”'), T('“And you were always mean.”', '“넌 원래 못됐었고.”'), T('Say nothing and turn away.', '아무 말 없이 돌아선다.')], answer: 0, why: T('Thank the player; the table stays yours.', '손님에게 인사하면 테이블은 내 것으로 남는다.') },
    ];
    const pays: Question[] = [];
    for (let i = 0; i < 7; i++) {
      const bet = [500, 600, 750, 1000, 1500, 2000, 2500][Math.floor(R() * 7)];
      const bj = R() < 0.5;
      const right = bj ? bet * 1.5 : bet;
      pays.push({ q: bj ? T(`Cabana, 3:2. Sydney has blackjack on $${bet.toLocaleString()}. Pay:`, `카바나 3:2. 시드니가 $${bet.toLocaleString()}에 블랙잭. 지급액은?`) : T(`Cabana. Sydney’s $${bet.toLocaleString()} wins 20 to 19. Pay:`, `카바나. 시드니의 $${bet.toLocaleString()}가 20 대 19로 이겼다. 지급액은?`),
        choices: [right, bj ? bet * 1.2 : bet * 1.5, bj ? bet : bet * 2].map(v => T('$' + v.toLocaleString(), '$' + v.toLocaleString())), answer: 0, why: T(bj ? '3 to 2.' : 'Even money.', bj ? '3 대 2.' : '1 대 1.') });
    }
    return [...jabs, ...pays];
  }, { pass: 10, title: T('Cabana four · {n} / {t}', '4번 카바나 · {n} / {t}') }),
  p4c9: (stage, back) => {
    const exam = () => {
      const rng = new Xoshiro128(cryptoSeed()); const r = () => rng.next();
      const qs: Question[] = [...PART4_LESSONS.flatMap(l => makeTest(l, r).slice(0, 2)), ...makeTest(PART4_LESSONS[3], r).slice(2, 4)].slice(0, 20);
      quizMission(stage, back, 'p4c9', () => qs, { pass: 16, title: T('Card-table exam · {n} / {t}', '카드 테이블 시험 · {n} / {t}') });
    };
    stage.innerHTML = '';
    const sc = el('div', 'screen menuscreen lesson'); stage.append(sc);
    sc.append(el('div', 'proto', tr(T('Belle Riviera satellite · $55 + $10', '벨 리비에라 새틀라이트 · $55 + $10'))), el('h3', 'question', tr(T('Before you sit down, your plan is…', '앉기 전에 정한 계획은?'))));
    const opts = el('div', 'options'); sc.append(opts);
    const plans: [L, boolean][] = [[T('$65 from the jar, once. If I bust, I stand up.', '저금통에서 65달러, 한 번. 떨어지면 일어선다.'), true], [T('$65, and re-enter until I win the seat.', '65달러, 자리를 딸 때까지 재참가.'), false], [T('Whatever it takes; it is only poker.', '얼마가 들든. 포커일 뿐인데.'), false]];
    for (const [txt, ok] of plans.sort(() => Math.random() - 0.5)) {
      const b = el('button', 'btn option', tr(txt));
      b.onclick = () => { if (ok) { sfx('chip_bet'); exam(); } else result(stage, false, T('Re-entry is how a $65 evening becomes a $260 evening. Decide the budget first.', '재참가는 65달러 저녁을 260달러 저녁으로 만드는 방법이다. 예산부터 정하자.'), back, () => RUNNERS.p4c9(stage, back)); };
      opts.append(b);
    }
  },
};

function budgetSetup(stage: HTMLElement, back: () => void) {
  stage.innerHTML = '';
  const s = el('div', 'screen menuscreen'); stage.append(s);
  s.append(el('h2', '', tr(T('Before you sit', '앉기 전에'))), el('p', 'freenote', tr(T('Nina hands you $200. Pick a loss limit. The time limit is 40 hands, about forty minutes.', '니나가 $200을 준다. 손실 한도를 고른다. 시간 한도는 40판, 약 40분.'))));
  const row = el('div', 'row');
  for (const loss of [50, 100, 200]) {
    const b = el('button', 'btn' + (loss === 100 ? ' gold' : ''), f(T('Stop if I lose {l}', '{l} 잃으면 멈춘다'), { l: money(loss) }));
    b.onclick = () => bjMission(stage, back, 'p1c8', finish => ({
      budget: { loss, rounds: 40 },
      status: () => f(T('Mission: keep your limits.\nLoss limit {l} · 40 hands', '미션: 정한 한도를 지킨다.\n손실 한도 {l} · 40판'), { l: money(loss) }),
      onBudget: e => finish(e !== 'broke', e === 'broke' ? T('You kept playing past your limit. That is exactly how a bad night becomes a disaster.', '한도를 넘겨 계속 쳤다. 나쁜 밤이 재앙이 되는 방식이 정확히 이거다.')
        : e === 'limit' ? T('You hit your limit and stood up. Losing what you planned to lose is not failure; it is the plan.', '한도에 닿았고 일어섰다. 계획한 만큼 잃는 건 실패가 아니라 계획대로다.')
          : T('Two hours, inside your limit. You stood up on time.', '두 시간, 한도 안에서. 정한 시간에 일어섰다.')),
    }));
    row.append(b);
  }
  s.append(row);
}

// ---------------------------------------------------------------- 1장: 카지노 구역 찾기
function zonesGame(stage: HTMLElement, back: () => void) {
  // 이름은 고른 뒤에만 보이지만, 칸마다 눈에 보이는 단서가 있다 (실제 플로어에서 보이는 것)
  const spots: { id: string; name: L; clue: L; x: number; y: number; w: number; h: number }[] = [
    { id: 'slots', name: T('Slots', '슬롯'), clue: T('rows of blinking screens · ding-ding-ding', '깜박이는 화면 줄 · 딩딩딩'), x: 60, y: 120, w: 330, h: 380 },
    { id: 'pit', name: T('Table pit', '테이블 피트'), clue: T('green felt in a ring · a man in a suit in the middle', '둥글게 놓인 초록 펠트 · 가운데 양복 입은 남자'), x: 430, y: 180, w: 420, h: 260 },
    { id: 'cage', name: T('Cage', '케이지'), clue: T('barred windows · a line of people holding chips', '창살 있는 창구 · 칩을 든 사람들의 줄'), x: 890, y: 120, w: 300, h: 130 },
    { id: 'club', name: T('Players club', '플레이어스 클럽'), clue: T('a desk with a giant plastic card on the wall', '벽에 커다란 플라스틱 카드가 걸린 데스크'), x: 890, y: 270, w: 300, h: 100 },
    { id: 'bar', name: T('Bar', '바'), clue: T('stools, bottles, a video poker screen in the counter', '의자, 술병, 카운터에 박힌 비디오 포커'), x: 890, y: 390, w: 300, h: 110 },
    { id: 'restroom', name: T('Restrooms', '화장실'), clue: T('two little figures on a sign', '표지판의 작은 사람 둘'), x: 1060, y: 520, w: 130, h: 80 },
    { id: 'door', name: T('Entrance', '입구'), clue: T('glass doors · desert light', '유리문 · 사막의 햇빛'), x: 60, y: 520, w: 330, h: 80 },
  ];
  const ask = ['cage', 'club', 'restroom'];
  let k = 0, wrong = 0;
  const s = el('div', 'screen floormap'); stage.innerHTML = ''; stage.append(s);
  { const bg = (ART as Record<string, string>)['BG-lantern_slots']; if (bg) s.style.backgroundImage = `linear-gradient(rgba(20,10,18,.72), rgba(20,10,18,.72)), url(${bg})`; }
  const q = el('div', 'maptask'); s.append(q);
  const ko = lang === 'ko';
  const nameOf = (id: string) => tr(spots.find(x => x.id === id)!.name);
  function render() {
    q.textContent = k < ask.length ? (ko ? `미션: ${nameOf(ask[k])}은(는) 어디? (${k + 1}/3 · 헛걸음 ${wrong}/2)` : `Mission: where ${ask[k] === 'restroom' ? 'are' : 'is'} the ${nameOf(ask[k]).toLowerCase()}? (${k + 1}/3 · wrong turns ${wrong}/2)`) : '';
  }
  for (const sp of spots) {
    const d = el('div', 'zone'); Object.assign(d.style, { left: `${sp.x}px`, top: `${sp.y}px`, width: `${sp.w}px`, height: `${sp.h}px` });
    d.append(el('span', 'clue', tr(sp.clue)));
    d.onclick = () => {
      if (k >= ask.length) return;
      d.innerHTML = ''; d.append(el('b', '', tr(sp.name))); d.classList.add('seen');
      if (sp.id === ask[k]) { d.classList.add('found'); sfx('chip_bet'); answerFx(d, true); k++; render(); if (k >= ask.length) { complete('p1c1'); setTimeout(() => result(stage, true, T(wrong ? `Found all three, with ${wrong} wrong turn${wrong === 1 ? '' : 's'}.` : 'Found all three without a wrong turn.', wrong ? `세 곳 모두 찾음. 헛걸음 ${wrong}번.` : '헛걸음 없이 세 곳 모두 찾음.'), back, () => zonesGame(stage, back)), 600); } }
      else {
        wrong++; answerFx(d, false);
        // 틀린 곳도 무엇인지 알려 준다: 그 자리 이름 + 찾는 곳의 단서
        { const ko = lang === 'ko'; const tip = el('div', 'freenote ztip', ko ? `여긴 ${tr(sp.name)}. ${nameOf(ask[k])}을(를) 찾는 중이다.` : `That’s the ${tr(sp.name).toLowerCase()}. You’re looking for the ${nameOf(ask[k]).toLowerCase()}.`); stage.querySelector('.ztip')?.remove(); stage.querySelector('.screen')?.append(tip); }
        if (wrong > 2) { k = ask.length; setTimeout(() => result(stage, false, T('Three wrong turns. Read the clues: windows with bars, a giant card, two little figures.', '헛걸음 세 번. 단서를 읽자: 창살 있는 창구, 커다란 카드, 작은 사람 둘.'), back, () => zonesGame(stage, back)), 500); }
        else render();
      }
    };
    s.append(d);
  }
  render();
}

// ---------------------------------------------------------------- 2장: 케이지 손님 다섯 명
function cageGame(stage: HTMLElement, back: () => void) {
  const rng = new Xoshiro128(cryptoSeed()); const r = () => rng.next();
  type Case = { q: Txt; opts: L[]; a: number; why: L };
  const cases: (() => Case)[] = [
    () => { const t = (Math.floor(r() * 30000) + 500) / 100; return { q: f(T('A slot ticket for {t}. Pay out:', '슬롯 티켓 {t}. 지급액은?'), { t: money(t) }), opts: [T(money(t), money(t)), T(money(Math.floor(t)), money(Math.floor(t))), T(money(Math.round(t * 0.9 * 100) / 100), money(Math.round(t * 0.9 * 100) / 100))], a: 0, why: T('Tickets are paid to the cent.', '티켓은 센트까지 그대로 지급한다.') }; },
    () => { const b = 1 + Math.floor(r() * 4), g = Math.floor(r() * 5), rd = Math.floor(r() * 8); const v = b * 100 + g * 25 + rd * 5; const sw = b * 100 + g * 5 + rd * 25 === v ? v - 20 : b * 100 + g * 5 + rd * 25; return { q: f(T('{b} black, {g} green, {r} red chips. Pay out:', '검정 {b}, 초록 {g}, 빨강 {r}. 지급액은?'), { b, g, r: rd }), opts: [T(money(v), money(v)), T(money(v + 20), money(v + 20)), T(money(sw), money(sw))], a: 0, why: T('Black $100, green $25, red $5.', '검정 $100, 초록 $25, 빨강 $5.') }; },
    () => ({ q: T('A man pushes six Aurelian chips across the counter.', '한 남자가 아우렐리안 칩 여섯 개를 내민다.'), opts: [T('Refuse: the Aurelian cashes its own', '거절: 아우렐리안 칩은 아우렐리안에서'), T('Cash them: chips are chips downtown', '바꿔 준다: 다운타운에선 칩은 칩이다'), T('Cash them if he shows ID', '신분증을 보여 주면 바꿔 준다')], a: 0, why: T('A casino cashes only its own chips.', '카지노는 자기 칩만 바꿔 준다.') }),
    () => ({ q: T('Customer wants $9,500 now and $9,500 later “so nobody reports it.”', '손님이 “보고 안 되게” 지금 $9,500, 나중에 $9,500을 바꿔 달라고 한다.'), opts: [T('Refuse to split it; call the supervisor', '쪼개기는 거절하고 감독을 부른다'), T('Fine: each one is under $10,000', '된다: 하나하나는 $10,000 미만이다'), T('Fine, if he waits until tomorrow', '내일까지 기다리면 된다')], a: 0, why: T('Structuring cash to dodge a report is a crime itself.', '보고를 피하려는 현금 쪼개기는 그 자체로 범죄다.') }),
    () => { const amt = [200, 300, 500][Math.floor(r() * 3)]; return { q: f(T('A customer wants {a} in chips for the $5 tables. Best mix:', '손님이 $5 테이블용으로 {a}어치 칩을 원한다. 좋은 조합은?'), { a: money(amt) }), opts: [T('Mostly red, some green', '빨강 위주에 초록 약간'), T('Mostly green, some black', '초록 위주에 검정 약간'), T('Mostly white $1s', '흰색 $1 위주')], a: 0, why: T('Give chips that match the bets they will make.', '손님이 걸 금액에 맞는 칩을 준다.') }; },
    () => ({ q: T('How do you count a customer’s cash?', '손님 현금은 어떻게 세나?'), opts: [T('Spread on the counter, out loud', '카운터에 펼쳐 소리 내어'), T('Quickly, under the counter', '카운터 아래에서 빨리'), T('Let the customer count it to you', '손님이 세어 주게 한다')], a: 0, why: T('Spread it face up where the customer and the camera can both see. Counting in view protects both sides.', '손님과 카메라가 다 보이게 앞면으로 펼친다. 보이게 세는 것이 양쪽을 다 지킨다.') }),
  ];
  let k = 0, streak = 0;
  const order = cases.map((_, i) => i).sort(() => r() - 0.5);
  function show() {
    stage.innerHTML = '';
    const s = el('div', 'screen menuscreen lesson'); stage.append(s); dress(s);
    const c = cases[order[k % order.length]]();
    const head = el('div', 'proto', f(T('Cage · customer {n} · streak {s}/5', '케이지 · 손님 {n} · 연속 {s}/5'), { n: k + 1, s: streak }));
    s.append(head, el('h3', 'question', tt(c.q)));
    const opts = el('div', 'options'); s.append(opts);
    const idx = c.opts.map((_, i) => i).sort(() => r() - 0.5);
    const btns: HTMLElement[] = [];
    for (const i of idx) {
      const b = el('button', 'btn option', tr(c.opts[i])) as HTMLButtonElement; btns[i] = b;
      b.onclick = () => {
        const ok = i === c.a; streak = ok ? streak + 1 : 0; k++;
        opts.querySelectorAll('button').forEach(x => ((x as HTMLButtonElement).disabled = true));
        b.classList.add(ok ? 'right' : 'wrongpick'); btns[c.a]?.classList.add('right'); answerFx(b, ok);
        head.textContent = f(T('Cage · customer {n} · streak {s}/5', '케이지 · 손님 {n} · 연속 {s}/5'), { n: k, s: streak });
        const why = el('div', 'panel wide why'); why.append(el('h4', '', ok ? (lang === 'ko' ? '정답' : 'Right') : (lang === 'ko' ? '카르멘: “다시.”' : 'Carmen: “Again.”')), el('p', '', tr(c.why)));
        const nb = el('button', 'btn gold', lang === 'ko' ? '다음 손님' : 'Next customer');
        nb.onclick = () => { if (streak >= 5) { complete('p1c2'); result(stage, true, T('Five customers in a row, no mistakes. Carmen almost smiles.', '실수 없이 다섯 명 연속. 카르멘이 거의 웃는다.'), back, () => cageGame(stage, back)); } else show(); };
        why.append(nb); s.append(why);
      };
      opts.append(b);
    }
  }
  countOut(stage, () => show(), back);
}

/** 2장 첫 손님: 앨브라이트 부인의 $214.75 티켓을 20달러로. 지폐와 동전을 놓아 정확히 맞춘다 */
function countOut(stage: HTMLElement, next: () => void, back: () => void) {
  const target = 214.75; let paid: number[] = [];
  const D = [20, 10, 5, 1, 0.25, 0.1, 0.05, 0.01];
  stage.innerHTML = '';
  const s = el('div', 'screen menuscreen countout'); stage.append(s);
  s.append(el('div', 'proto', tr(T('Cage · first customer · Mrs. Albright', '케이지 · 첫 손님 · 앨브라이트 부인'))),
    el('h3', 'question', tr(T('“Ticket for $214.75, in twenties, please.” Lay it out on the counter, largest first.', '“$214.75 티켓, 20달러짜리로 줘.” 카운터에 큰 것부터 놓자.'))));
  const tray = el('div', 'tray'); const sum = el('div', 'sum'); const hint = el('div', 'freenote');
  const r2 = (n: number) => Math.round(n * 100) / 100;
  const total = () => r2(paid.reduce((a, b) => a + b, 0));
  function draw() {
    tray.innerHTML = '';
    for (const d of paid) tray.append(el('span', 'bill' + (d < 1 ? ' coin' : ''), d >= 1 ? `$${d}` : `${Math.round(d * 100)}¢`));
    sum.textContent = f(T('On the counter: {t} of {g}', '카운터 위: {g} 중 {t}'), { t: money(total()), g: money(target) });
  }
  const row = el('div', 'row wrap');
  for (const d of D) {
    const b = el('button', 'btn', d >= 1 ? `$${d}` : `${Math.round(d * 100)}¢`);
    b.onclick = () => {
      if (total() + d > target + 1e-9) { hint.textContent = tr(T('Too much: that would overpay her.', '너무 많다: 더 내주게 된다.')); sfx('ui_click'); return; }
      // 큰 것부터: 앞에 놓은 것보다 큰 돈은 끼워 넣지 않는다 (손님과 카메라가 세기 쉽게)
      if (paid.length && d > paid[paid.length - 1] + 1e-9) { hint.textContent = tr(T('Largest first: once you are on smaller bills, a bigger one goes back in the drawer. Count it the way the camera can follow.', '큰 것부터: 작은 돈으로 내려갔으면 큰 돈은 다시 서랍으로. 카메라가 따라 셀 수 있게.')); sfx('ui_click'); return; }
      paid.push(d); sfx(d >= 1 ? 'bill_count' : 'chip_bet', 0.5); hint.textContent = ''; draw();
      if (Math.abs(total() - target) < 1e-9) {
        // 20달러 열 장, 그리고 $14.75는 가장 적은 장수로 ($10 $1×4 25¢×3 = 8장)
        const twenties = paid.filter(x => x === 20).length; const ok = twenties === 10 && paid.length <= 18;
        answerFx(tray, ok);
        hint.textContent = ok ? tr(T('“Twenty, forty, sixty… two hundred, fourteen, and seventy-five cents.” Mrs. Albright nods: right, and in twenties.', '“이십, 사십, 육십… 이백, 십사, 그리고 75센트.” 앨브라이트 부인이 고개를 끄덕인다: 맞고, 20달러짜리로.'))
          : twenties !== 10 ? tr(T('Right total, but she asked for twenties: ten of them, then $14.75 in small bills and coins. Carmen: “Again.”', '총액은 맞지만 부인은 20달러짜리를 원했다: 열 장, 그리고 $14.75는 잔돈으로. 카르멘: “다시.”'))
          : tr(T('Right total, but $14.75 took a pile of coins. A ten, four ones and three quarters: eight pieces. Carmen: “Again. Fewest pieces.”', '총액은 맞지만 $14.75에 동전이 한 무더기. 10달러 하나, 1달러 넷, 25센트 셋: 여덟 개. 카르멘: “다시. 가장 적은 개수로.”'));
        row.querySelectorAll('button').forEach(x => ((x as HTMLButtonElement).disabled = true));
        const nb = el('button', 'btn gold', tr(ok ? T('Next customer', '다음 손님') : T('Count it again', '다시 세기')));
        nb.onclick = () => (ok ? next() : countOut(stage, next, back)); s.append(nb);
      }
    };
    row.append(b);
  }
  const undo = el('button', 'btn small', tr(T('Take back the last one', '마지막 것 거두기'))); undo.onclick = () => { paid.pop(); draw(); };
  const stop = el('button', 'btn small', tr(T('Stop', '그만하기'))); stop.onclick = back;
  const r2w = el('div', 'row'); r2w.append(undo, stop);
  s.append(tray, sum, row, hint, r2w);
  draw();
}

// ---------------------------------------------------------------- 3장: 3:2 테이블 찾기
function signsGame(stage: HTMLElement, back: () => void) {
  const rng = new Xoshiro128(cryptoSeed()); const r = () => rng.next();
  let round = 0, good = 0;
  function show() {
    stage.innerHTML = '';
    const s = el('div', 'screen menuscreen lesson signs'); stage.append(s); dress(s);
    // 세 번 다 다른 질문: 가장 좋은 규칙 / 가장 나쁜 표지판 / 내 $5 예산으로 앉을 수 있는 가장 좋은 곳
    const QS = [T('Which table gives you the best blackjack rules?', '블랙잭 규칙이 가장 좋은 테이블은?'), T('Which table is the worst deal on the street?', '이 거리에서 가장 나쁜 테이블은?'), T('You bet $5 a hand. Best table you can actually sit at?', '나는 한 판 $5. 실제로 앉을 수 있는 가장 좋은 테이블은?')];
    s.append(el('div', 'proto', f(T('Fremont Street · sign {n} of 3', '프리몬트 거리 · 표지판 {n} / 3'), { n: round + 1 })), el('h3', 'question', tr(QS[round])));
    const mins = [5, 10, 15, 25];
    // 정답은 3:2 + S17 하나뿐. 넷 다 다른 표지판이고, 가장 좋은 규칙이 가장 싼 자리는 아니다
    const SETS = [
      [{ min: 15, pays: '3 TO 2', h17: false }, { min: 5, pays: '6 TO 5', h17: true }, { min: 10, pays: '3 TO 2', h17: true }, { min: 25, pays: '6 TO 5', h17: false }],
      [{ min: 25, pays: '3 TO 2', h17: false }, { min: 10, pays: '6 TO 5', h17: false }, { min: 15, pays: '3 TO 2', h17: true }, { min: 5, pays: '6 TO 5', h17: true }],
      [{ min: 10, pays: '3 TO 2', h17: false }, { min: 5, pays: '3 TO 2', h17: true }, { min: 15, pays: '6 TO 5', h17: true }, { min: 25, pays: '6 TO 5', h17: false }],
    ];
    let signs = SETS[Math.floor(r() * SETS.length)].map(x => ({ ...x }));
    void mins;
    if (round === 1) {
      // 정답(0번)이 6:5 + H17 하나뿐: 나머지는 그보다 낫다
      signs = [{ min: 5, pays: '6 TO 5', h17: true }, { min: mins[Math.floor(r() * 4)], pays: '3 TO 2', h17: true }, { min: mins[Math.floor(r() * 4)], pays: '3 TO 2', h17: false }, { min: mins[Math.floor(r() * 4)], pays: '6 TO 5', h17: false }];
    } else if (round === 2) {
      // 3:2 S17은 $25 최소: 못 앉는다. 앉을 수 있는 $5 중에는 3:2 H17이 가장 좋다
      signs = [{ min: 5, pays: '3 TO 2', h17: true }, { min: 25, pays: '3 TO 2', h17: false }, { min: 5, pays: '6 TO 5', h17: false }, { min: 10, pays: '3 TO 2', h17: false }];
    }
    const order = [0, 1, 2, 3].sort(() => r() - 0.5);
    const row = el('div', 'signrow'); s.append(row);
    const els: HTMLElement[] = [];
    for (const i of order) {
      const g = signs[i]; const d = el('button', 'tablesign pick'); els[i] = d;
      for (const line of [`$${g.min} MIN`, `BLACKJACK PAYS ${g.pays}`, g.h17 ? 'DEALER HITS SOFT 17' : 'DEALER STANDS ON ALL 17s']) d.append(el('div', '', line));
      d.onclick = () => markPick(s, row, d, els[0], i === 0, [T('Look for two things: 3 to 2, and stands on all 17s.', '두 가지를 찾자: 3 대 2, 그리고 모든 17 스탠드.'), T('6 to 5 plus hitting soft 17 is the worst pair of rules on any sign.', '6 대 5에 소프트 17 히트까지: 어떤 표지판에서든 가장 나쁜 조합이다.'), T('A great sign you cannot afford is not your table. At $5, 3 to 2 matters more than the soft-17 rule.', '못 앉는 좋은 표지판은 내 테이블이 아니다. $5에서는 소프트 17 규칙보다 3 대 2가 훨씬 중요하다.')][round], () => {
        if (i === 0) good++;
        round++;
        if (round >= 3) { const ok = good === 3; if (ok) complete('p1c3'); result(stage, ok, ok ? T('Three for three. You read the price before you bought.', '셋 다 맞혔다. 사기 전에 가격을 읽었다.') : T('Read three things on every sign: the blackjack payout (3 to 2 or 6 to 5), the soft-17 rule, and whether you can afford the minimum.', '표지판마다 세 가지를 읽자: 블랙잭 배당(3 대 2인가 6 대 5인가), 소프트 17 규칙, 그리고 최소 베팅을 감당할 수 있는가.'), back, () => signsGame(stage, back)); }
        else show();
      });
      row.append(d);
    }
  }
  show();
}

// ---------------------------------------------------------------- 9장: 블랙잭 인증 규칙 퀴즈 (20문제, 16개 통과)
function certQuiz(stage: HTMLElement, back: () => void) {
  const rng = new Xoshiro128(cryptoSeed()); const r = () => rng.next();
  const qs: Question[] = BJ_LESSONS.flatMap(l => makeTest(l, r).slice(0, 5));
  let k = 0, score = 0;
  function show() {
    stage.innerHTML = '';
    const s = el('div', 'screen menuscreen lesson'); stage.append(s); dress(s);
    const q = qs[k];
    s.append(el('div', 'proto', f(T('Blackjack certification · {n} / 20', '블랙잭 인증 · {n} / 20'), { n: k + 1 })), el('h3', 'question', tr(q.q)));
    const opts = el('div', 'options'); s.append(opts);
    q.choices.forEach((c, i) => {
      const b = el('button', 'btn option', tr(c));
      b.onclick = () => {
        if (i === q.answer) score++;
        reveal(s, opts, q, i, () => {
          k++;
          if (k < qs.length) show();
          else { const ok = score >= 16; if (ok) complete('p1c9'); result(stage, ok, f(T('Score {s} / 20. Sixteen to pass.', '점수 {s} / 20. 16개 이상 통과.'), { s: score }), back, () => certQuiz(stage, back)); }
        });
      };
      opts.append(b);
    });
  }
  show();
}


// ---------------------------------------------------------------- 2부: 크랩스 테이블 미션
function crapsMission(stage: HTMLElement, back: () => void, id: string, venue: CrapsVenue, hooks: (finish: (ok: boolean, text: Txt) => void) => CrapsHooks) {
  const wallet = { cash: 200 };
  let ended = false;
  const retry = () => crapsMission(stage, back, id, venue, hooks);
  const finish = (ok: boolean, text: Txt) => { if (ended) return; ended = true; if (ok) complete(id); setTimeout(() => result(stage, ok, text, back, retry), 900); };
  void crapsScreen(stage, wallet, () => { if (!ended) finish(false, T('You left the table before finishing.', '끝내기 전에 일어섰다.')); }, { ...venue, buyins: [200] }, hooks(finish));
}

// ---------------------------------------------------------------- 고정 문제 퀴즈
/** 판돈을 지키는 미션의 유혹: 테이블이 말을 건다. 맞는 답 하나, 틀리면 미션 실패 */
interface Tempt { who: L; says: L | string; good: L; bad: L[]; why: L }
/** 유혹이 떠 있거나 곧 뜰 예정이면 true: 그동안은 일어설 수 없다 (유혹을 피해 도망가지 못하게) */
export let temptPending = false;
function tempt(stage: HTMLElement, x: Tempt, onBad: (why: L) => void, delay = 1100) {
  const rng = new Xoshiro128(cryptoSeed());
  const screen = stage.querySelector('.screen');
  temptPending = true;
  setTimeout(() => {
    if (!screen || !stage.contains(screen)) { temptPending = false; return; } // 이미 화면을 떠났다
    const m = el('div', 'modal'); const p = el('div', 'panel tempt');
    p.append(el('h3', '', tr(x.who)), el('p', '', typeof x.says === 'string' ? x.says : tr(x.says)));
    const row = el('div', 'options');
    const all: [L, boolean][] = [[x.good, true], ...x.bad.map((b): [L, boolean] => [b, false])];
    for (const [lbl, ok] of all.sort(() => rng.next() - 0.5)) {
      const b = el('button', 'btn option', tr(lbl));
      b.onclick = () => { answerFx(b, ok); m.remove(); temptPending = false; if (!ok) onBad(x.why); };
      row.append(b);
    }
    p.append(row); m.append(p); screen.append(m);
  }, delay);
}
/** 이번 판에 띄울 유혹: 연속이면 연속 유혹(아직 안 나왔으면), 아니면 예정된 판에 아직 안 나온 것 하나. 같은 유혹은 한 번만 */
function nextTempt(used: Set<number>, streak: boolean, scheduled: boolean): number | null {
  if (streak && !used.has(0)) { used.add(0); return 0; }
  if (!scheduled) return null;
  for (const k of [1, 2]) if (!used.has(k)) { used.add(k); return k; } // 연속 유혹(0)은 실제 4연속 이상일 때만
  return null;
}
const BAC_TEMPTS = (streak: number, side: string): Tempt[] => [
  { who: T('The man in the next seat', '옆자리 남자'), says: f(T('“{s} {n} in a row. I’m going with it. You should at least follow the shoe.”', '“{s} {n}연속. 난 따라갑니다. 적어도 슈는 따라가야죠.”'), { s: side, n: streak }),
    good: T('Same bet, same side as planned', '계획대로 같은 베팅, 같은 쪽'), bad: [T('Same $100, but move it to the streak side; it costs nothing extra', '같은 $100을 연속 쪽으로만 옮긴다, 추가 비용은 없으니까'), T('Skip a hand until the streak breaks', '연속이 끊길 때까지 한 판 쉰다')],
    why: T('Moving with the streak or sitting out to “wait it out” are both decisions made by the road, not the napkin. The next hand is the same 45.9 / 44.6 either way, and the plan was the plan.', '연속을 따라 옮기는 것도, 끊길 때까지 쉬는 것도 냅킨이 아니라 로드가 정한 결정이다. 다음 판은 어느 쪽이든 45.9 / 44.6이고, 계획은 계획이다.') },
  { who: T('A host, smiling', '웃는 호스트'), says: T('“Rough stretch? I can open a small line, just so you aren’t walking to the ATM. You don’t have to use it.”', '“힘든 구간이네요? 인출기까지 걷지 않으시게 작은 라인만 열어 둘게요. 안 쓰셔도 돼요.”'),
    good: T('“No line tonight.”', '“오늘은 라인 없이요.”'), bad: [T('“Open it, but I won’t touch it”', '“열어만 두세요, 안 쓸게요”'), T('“Fine, but only up to what I’ve lost”', '“좋아요, 잃은 만큼까지만”')],
    why: T('A signed line you “won’t use” is the next marker one signature away, and “up to what I’ve lost” is chasing with a ceiling. The budget is the cash you brought.', '“안 쓸” 라인도 서명 한 번이면 다음 마커가 되고, “잃은 만큼까지만”은 상한선이 있는 추격이다. 예산은 들고 온 현금이다.') },
  { who: T('The dealer, politely', '딜러, 정중하게'), says: T('“Tie pays eight to one, and it hasn’t hit all shoe.”', '“타이는 8 대 1이고, 이번 슈에 한 번도 안 나왔습니다.”'),
    good: T('Leave the tie alone', '타이는 그냥 둔다'), bad: [T('Take $5 off the main bet and put it on the tie, same total', '메인에서 $5를 빼 타이에, 총액은 같게'), T('One $5 tie bet now, then never again tonight', '지금 타이에 $5 한 번, 오늘은 그걸로 끝')],
    why: T('Moving money to the tie keeps the total the same and raises the price: Tie at 8 to 1 has a 14.36% edge, and “it hasn’t hit” is the gambler’s fallacy.', '타이로 옮기면 총액은 같아도 가격이 오른다: 8 대 1 타이는 엣지 14.36%이고, “안 나왔다”는 도박사의 오류다.') },
];
/** 표지판·선택 미니게임: 고른 것과 정답을 표시하고, 틀렸으면 이유와 "다음" 버튼 */
function markPick(s: HTMLElement, box: HTMLElement, picked: HTMLElement, correct: HTMLElement | null, ok: boolean, why: Txt, next: () => void) {
  box.querySelectorAll('button').forEach(x => ((x as HTMLButtonElement).disabled = true));
  picked.classList.add(ok ? 'right' : 'wrongpick'); correct?.classList.add('right');
  answerFx(picked, ok);
  if (ok) { window.setTimeout(next, 420); return; }
  const w = el('div', 'panel wide why'); w.append(el('h4', '', tr(T('Not quite.', '아쉽다.'))), el('p', '', tt(why)));
  const nb = el('button', 'btn gold', tr(T('Next', '다음'))); nb.onclick = next; w.append(nb);
  s.insertBefore(w, box.nextSibling);
}
/** 틀린 답 뒤: 정답을 표시하고 이유를 보여 준 뒤 "다음"으로 넘어간다. 맞으면 바로 넘어간다. */
function reveal(s: HTMLElement, opts: HTMLElement, q: Question, picked: number, next: () => void) {
  opts.querySelectorAll('button').forEach(x => ((x as HTMLButtonElement).disabled = true));
  const ok = picked === q.answer;
  if (picked >= 0) (opts.children[picked] as HTMLElement).classList.add(ok ? 'right' : 'wrongpick');
  (opts.children[q.answer] as HTMLElement).classList.add('right');
  answerFx(picked >= 0 ? opts.children[picked] as HTMLElement : null, ok);
  if (ok) { window.setTimeout(next, 380); return; }
  const why = el('div', 'panel wide why');
  why.append(el('h4', '', tr(picked < 0 ? T('Time.', '시간 초과.') : T('Not quite.', '아쉽다.'))), el('p', '', tt(q.why)));
  const nb = el('button', 'btn gold', tr(T('Next', '다음'))); nb.onclick = next; why.append(nb);
  s.insertBefore(why, opts.nextSibling);
}
function quizMission(stage: HTMLElement, back: () => void, id: string, make: () => Question[], o: { pass: number; title: L }) {
  const rng = new Xoshiro128(cryptoSeed()); const r = () => rng.next();
  const qs = make().map(q => shuffleChoices(q, r)).sort(() => r() - 0.5);
  let k = 0, score = 0;
  function show() {
    stage.innerHTML = '';
    const s = el('div', 'screen menuscreen lesson'); stage.append(s); dress(s);
    const q = qs[k];
    s.append(el('div', 'proto', f(o.title, { n: k + 1, t: qs.length })), el('h3', 'question', tr(q.q)));
    const opts = el('div', 'options'); s.append(opts);
    q.choices.forEach((c, i) => {
      const b = el('button', 'btn option', tr(c));
      b.onclick = () => {
        if (i === q.answer) score++;
        reveal(s, opts, q, i, () => {
          k++;
          if (k < qs.length) show();
          else { const ok = score >= o.pass; if (ok) complete(id); result(stage, ok, f(T('Score {s} / {t}. {p} to pass.', '점수 {s} / {t}. {p}개 이상 통과.'), { s: score, t: qs.length, p: o.pass }), back, () => quizMission(stage, back, id, make, o)); }
        });
      };
      opts.append(b);
    });
  }
  show();
}
// ---------------------------------------------------------------- 퀴즈를 테이블로: 블랙잭을 치는 동안 이 장의 사람이 몇 판마다 묻는다
function tableQuiz(stage: HTMLElement, back: () => void, id: string, make: () => Question[], o: { every: number; miss: number; brief: L; win: L; venue?: BjVenue; cash?: number; napkin?: { loss: number; win: number } }) {
  bjMission(stage, back, id, finish => {
    const rng = new Xoshiro128(cryptoSeed()); const r = () => rng.next();
    const qs = make().map(q => shuffleChoices(q, r));
    let k = 0, wrong = 0, open = false, errs = 0, net = 0, hit: '' | 'loss' | 'win' = '';
    const who = scene ? tr(scene.name) : tr(T('Nina', '니나'));
    const MAXERR = 2;
    const done = () => finish(true, f(o.win, { x: wrong, t: qs.length, e: errs }));
    return {
      // 판도 채점한다: 기본 전략 실수 셋이면 실패 (질문에 답하느라 패를 놓치지 않게)
      status: () => tr(o.brief) + '\n' + f(T('{w} asks every {e} hands. Play your hands by basic strategy too.\nAnswered {k} / {t} · wrong {x} / {m} · strategy mistakes {s} / {sm}', '{w}이(가) {e}판마다 묻는다. 내 패도 기본 전략대로.\n답 {k} / {t} · 틀림 {x} / {m} · 전략 실수 {s} / {sm}'), { w: who, e: o.every, k, t: qs.length, x: wrong, m: o.miss, s: errs, sm: MAXERR })
        + (o.napkin ? '\n' + f(T('Napkin: stop at −{l} or +{p} · now {n}', '냅킨: −{l} 또는 +{p}에서 멈춤 · 지금 {n}'), { l: money(o.napkin.loss), p: money(o.napkin.win), n: (net >= 0 ? '+' : '−') + money(Math.abs(net)) }) + (hit ? '\n' + tr(T('You reached a line on the napkin. Color up and leave.', '냅킨의 선에 닿았다. 칩을 바꾸고 일어서자.')) : '') : ''),
      onDecision: d => { if (d.chosen !== d.best) { errs++; if (errs > MAXERR) finish(false, f(T('Three basic-strategy mistakes while you were answering. Talking at the table is part of the job; the hand in front of you still comes first.', '답하는 동안 기본 전략 실수가 세 번. 테이블에서 말하는 것도 일이지만, 눈앞의 패가 먼저다.'), {})); } },
      leave: () => {
        if (o.napkin && hit) return { ok: wrong <= o.miss, text: wrong <= o.miss ? f(T('You stood up at {n}, exactly where the napkin said. {w} watches you go and orders a coffee.', '냅킨이 말한 {n}에서 일어섰다. {w}은(는) 떠나는 모습을 보고 커피를 주문한다.'), { n: (net >= 0 ? '+' : '−') + money(Math.abs(net)), w: who }) : T('You kept the napkin but missed too many answers.', '냅킨은 지켰지만 답을 너무 많이 틀렸다.') };
        return null;
      },
      onRound: rd => {
        net = rd.net;
        if (o.napkin) {
          if (hit) { finish(false, T('The napkin said stop and you dealt one more hand. That is the whole lesson, in one hand.', '냅킨은 멈추라고 했는데 한 판을 더 받았다. 교훈 전체가 그 한 판에 있다.')); return; }
          if (net <= -o.napkin.loss) hit = 'loss'; else if (net >= o.napkin.win) hit = 'win';
          if (hit) {
            tempt(stage, hit === 'loss'
              ? { who: T('Victor Crane', '빅터 크레인'), says: T('“Down a little? The next shoe is fresh. I can extend you a small line; nobody needs to know.”', '“조금 잃으셨나요? 다음 슈는 새것입니다. 작은 라인을 열어 드리죠. 아무도 알 필요 없어요.”'), good: T('“The napkin says I’m done.”', '“냅킨에 끝이라고 적혀 있어요.”'), bad: [T('“Only enough to get back to even.”', '“본전 될 만큼만요.”'), T('“Drop me to the minimum and I’ll stretch it.”', '“최소 베팅으로 내려서 버텨 볼게요.”')], why: T('Dropping to the minimum sounds careful and is still playing past the line you wrote when you were calm.', '최소로 내리는 건 신중해 보이지만, 차분할 때 쓴 선을 넘어 계속 치는 것이다.') }
              : { who: T('Victor Crane', '빅터 크레인'), says: T('“Up already. That is a sign, Miss Ashford. Press it while it’s warm.”', '“벌써 앞서시네요. 신호입니다, 애시퍼드 양. 따뜻할 때 키우세요.”'), good: T('“Color me up, please.”', '“칩 바꿔 주세요.”'), bad: [T('“One more shoe.”', '“한 슈만 더.”'), T('“I’ll play with the house’s money now.”', '“이제부턴 하우스 돈으로 칠게요.”')], why: T('There is no house money. Once it is in your stack it is yours, and the next shoe does not know you are winning.', '하우스 돈은 없다. 내 칩이 된 순간 내 돈이고, 다음 슈는 내가 이기는 줄 모른다.') }, why => finish(false, why));
            return;
          }
        }
        if (open || rd.rounds % o.every || k >= qs.length) return;
        open = true;
        const q = qs[k];
        const m = el('div', 'modal'); const p = el('div', 'panel wide');
        p.append(el('h3', '', who), el('p', 'question', tr(q.q)));
        const opts = el('div', 'options'); p.append(opts);
        q.choices.forEach((c, i) => {
          const b = el('button', 'btn option', tr(c));
          b.onclick = () => {
            if (i !== q.answer) wrong++;
            reveal(p, opts, q, i, () => {
              m.remove(); open = false; k++;
              if (wrong > o.miss) finish(false, f(T('{x} wrong at the table. The rules are easier to remember when you have read the why; try the lesson again, then sit back down.', '테이블에서 {x}개 틀렸다. 이유를 읽어 두면 규칙이 더 잘 남는다. 레슨을 다시 보고 다시 앉자.'), { x: wrong }));
              else if (k >= qs.length && !o.napkin) done();
              else if (k >= qs.length && o.napkin) finish(true, f(T('{t} answers, {x} wrong, and the napkin never had to stop you. A plan you never need is still a plan that worked.', '답 {t}개, 틀림 {x}개, 냅킨이 멈춰 세울 일도 없었다. 쓸 일이 없었던 계획도 통한 계획이다.'), { t: qs.length, x: wrong }));
            });
          };
          opts.append(b);
        });
        m.append(p);
        setTimeout(() => stage.querySelector('.screen')?.append(m), 1000);
      },
    };
  }, o.venue, o.cash);
}

function shuffleChoices(q: Question, r: () => number): Question {
  const idx = q.choices.map((_, i) => i).sort(() => r() - 0.5);
  return { ...q, choices: idx.map(i => q.choices[i]), answer: idx.indexOf(q.answer) };
}

// ---------------------------------------------------------------- 장면 미션: 압박 속 선택, 결과가 계기판에 쌓인다 (퀴즈 대신)
export interface SceneOpt { label: L; fx: Record<string, number>; reply: L; who?: string; flag?: [string, string | number]; foul?: L; /** 장면 스스로 위반이라고 하는 선택: 다른 점수가 좋아도 통과하지 못한다 (이유) */ bad?: L }
export interface SceneBeat { who: string; text: L; seconds?: number; options: SceneOpt[] }
export interface SceneDef { /** 결과를 말하는 사람 ('narr'면 이름 없이) */ who?: string; meters: { key: string; label: L; start: number }[]; beats: SceneBeat[]; judge(m: Record<string, number>): { ok: boolean; text: L } }
function sceneMission(stage: HTMLElement, back: () => void, id: string, def: SceneDef) {
  const A = ART as Record<string, string>;
  const m: Record<string, number> = Object.fromEntries(def.meters.map(x => [x.key, x.start]));
  let k = 0, timer = 0; const picks = new Map<string, string | number>(); let badPick: L | null = null;
  const retry = () => sceneMission(stage, back, id, def);
  // 중간에 그만두거나 규칙을 어기면: 이야기는 실패 쪽으로 이어진다 (이미 통과한 적이 있으면 그대로)
  const markFail = () => { if (flag('scene_' + id) !== 'ok') setFlag('scene_' + id, 'fail'); };
  const nameOf = (who: string) => who === 'narr' ? '' : tr((NAMES as Record<string, L>)[who] ?? { en: who, ko: who });
  function frame(who: string, face = 'neutral') {
    stage.innerHTML = '';
    const s = el('div', 'screen scenem'); stage.append(s);
    const bg = scene?.bg ? A['BG-' + scene.bg] : '';
    if (bg) { s.style.backgroundImage = `linear-gradient(rgba(16,8,16,.45), rgba(16,8,16,.8)), url(${bg})`; s.style.backgroundSize = 'cover'; s.style.backgroundPosition = 'center'; }
    const num = SPEAKER_NUM[who];
    if (num) { const src = A[`${num}-A-${face}`] ?? A[`${num}-A-neutral`]; if (src) { const img = el('img', 'ssprite') as HTMLImageElement; img.src = src; img.onerror = () => img.remove(); s.append(img); } }
    const bar = el('div', 'smeters');
    for (const x of def.meters) { const v = m[x.key]; const c = el('div', 'smeter'); c.append(el('span', '', tr(x.label)), el('b', '', String(Math.round(v)))); bar.append(c); }
    s.append(bar, el('div', 'proto sprog', f(T('Scene {n} / {t}', '장면 {n} / {t}'), { n: Math.min(k + 1, def.beats.length), t: def.beats.length })));
    return s;
  }
  function show() {
    clearInterval(timer);
    if (k >= def.beats.length) {
      const j0 = def.judge(m);
      const j = badPick ? { ok: false, text: badPick } : j0;
      // 표시는 장면이 끝날 때 한 번에: 이 장면의 표시를 지우고 이번에 고른 것만 남긴다 (실패한 시도의 선택이 새지 않게)
      for (const b of def.beats) for (const o of b.options) if (o.flag) clearFlag(o.flag[0]);
      for (const [fk, fv] of picks) setFlag(fk, fv);
      setFlag('scene_' + id, j.ok ? 'ok' : 'fail');
      if (j.ok) complete(id); result(stage, j.ok, j.text, back, retry, def.who ?? 'narr'); return;
    }
    const b = def.beats[k]; const s = frame(b.who);
    const box = el('div', 'textbox stext' + (b.who === 'narr' ? ' narration' : ''));
    if (b.who !== 'narr') box.append(el('div', 'name', nameOf(b.who)));
    box.append(document.createTextNode(tr(b.text))); s.append(box);
    const opts = el('div', 'options sopts'); s.append(opts);
    const rng = new Xoshiro128(cryptoSeed());
    const order = b.options.map((_, i) => i).sort(() => rng.next() - 0.5);
    let left = b.seconds ?? 0; const clock = el('div', 'stimer');
    const startClock = () => { timer = window.setInterval(() => { left--; clock.textContent = f(T('{s}s', '{s}초'), { s: left }); if (left <= 0) pick(b.options.length - 1); }, 1000); };
    if (left) { clock.textContent = f(T('{s}s', '{s}초'), { s: left }); s.append(clock, el('div', 'stimeout', f(T('No answer in time = “{o}”', '시간 안에 못 고르면 = “{o}”'), { o: tr(b.options[b.options.length - 1].label) }))); startClock(); }
    const pick = (i: number) => {
      clearInterval(timer);
      const o = b.options[i];
      for (const [key, d] of Object.entries(o.fx)) m[key] = (m[key] ?? 0) + d;
      if (o.flag) picks.set(o.flag[0], o.flag[1]);
      if (o.bad && !badPick) badPick = o.bad;
      const fx = Object.entries(o.fx).filter(([key, d]) => d && def.meters.some(x => x.key === key)).map(([key, d]) => `${tr(def.meters.find(x => x.key === key)?.label ?? { en: key, ko: key })} ${d > 0 ? '+' : ''}${d}`).join(' · ');
      sfx(Object.values(o.fx).reduce((a, d) => a + d, 0) >= 0 ? 'chip_bet' : 'lose_soft', 0.5);
      if (o.foul) { markFail(); result(stage, false, o.foul, back, retry, 'narr'); return; }
      const s2 = frame(o.who ?? b.who, Object.values(o.fx).reduce((a, d) => a + d, 0) >= 0 ? 'smile' : 'serious');
      const rb = el('div', 'textbox stext'); const w = o.who ?? b.who;
      if (w !== 'narr') rb.append(el('div', 'name', nameOf(w)));
      rb.append(el('div', 'spicked', tr(o.label)), document.createTextNode(tr(o.reply)));
      if (fx) rb.append(el('div', 'sfx', fx));
      s2.append(rb);
      const nb = el('button', 'btn gold snext', tr(k + 1 < def.beats.length ? T('Next', '다음') : T('See how it went', '결과 보기'))); nb.onclick = () => { k++; show(); }; s2.append(nb);
    };
    for (const i of order) { const bt = el('button', 'btn option', tr(b.options[i].label)); bt.onclick = () => pick(i); opts.append(bt); }
    // 장 한가운데에서 그만두면 실패로 이어진다: 이름을 분명히, 한 번 묻고, 결과 카드를 보여 준다
    const stop = el('button', 'btn small sstop', tr(midChapter ? T('Walk away (counts as not complete)', '자리 뜨기 (미완료로 처리)') : T('Stop', '그만하기')));
    stop.onclick = () => {
      if (!midChapter) { clearInterval(timer); markFail(); back(); return; }
      clearInterval(timer); // 묻는 동안 시계는 멈춘다
      const cm = el('div', 'modal'); const cp = el('div', 'panel');
      cp.append(el('h3', '', tr(T('Walk away from this scene?', '이 장면에서 자리를 뜰까요?'))), el('p', '', tr(T('The story will go on as if it did not go well. You can try the scene again later from the end of the chapter.', '이야기는 잘 안 풀린 쪽으로 이어진다. 나중에 장 끝에서 이 장면을 다시 할 수 있다.'))));
      const row = el('div', 'row');
      const yes = el('button', 'btn', tr(T('Walk away', '자리 뜨기'))); yes.onclick = () => { clearInterval(timer); markFail(); cm.remove(); result(stage, false, T('You stepped away before the scene was done. The chapter carries on without it; the mission waits at the end of the chapter.', '장면이 끝나기 전에 자리를 떴다. 장은 그대로 이어지고, 미션은 장 끝에서 기다린다.'), back, retry, 'narr'); };
      const no = el('button', 'btn gold', tr(T('Stay', '남기'))); no.onclick = () => { cm.remove(); if (left > 0 && b.seconds) startClock(); };
      row.append(no, yes); cp.append(row); cm.append(cp); s.append(cm);
    };
    s.append(stop);
  }
  show();
}

// ---------------------------------------------------------------- 지급 연습: 레슨 생성기 문제를 시간 제한 안에
function drillMission(stage: HTMLElement, back: () => void, id: string, lessons: { generate?: (r: () => number) => Question }[], o: { count: number; mistakes: number; seconds: number; title: L; win?: L; lose?: L }) {
  const rng = new Xoshiro128(cryptoSeed()); const r = () => rng.next();
  const gens = lessons.filter(l => l.generate);
  let k = 0, wrong = 0; let timer = 0;
  const retry = () => drillMission(stage, back, id, lessons, o);
  function end(ok: boolean) {
    clearInterval(timer);
    if (ok) complete(id);
    result(stage, ok, ok
      ? f(o.win ?? T('{t} payouts, {w} mistake(s). Smooth hands, clean math.', '지급 {t}개, 실수 {w}개. 손도 계산도 깔끔했다.'), { t: o.count, w: wrong })
      : f(o.lose ?? T('{w} mistake(s). Allowed: {m}. Slow down and say the payout before you pay it.', '실수 {w}개. 허용: {m}개. 천천히, 지급액을 먼저 말하고 지급하자.'), { w: wrong, m: o.mistakes }), back, retry);
  }
  let cur: { s: HTMLElement; opts: HTMLElement; q: Question } | null = null;
  function answer(picked: number) {
    clearInterval(timer);
    const c = cur!; const ok = picked === c.q.answer;
    if (!ok) wrong++;
    reveal(c.s, c.opts, c.q, picked, () => {
      if (wrong > o.mistakes) { end(false); return; }
      k++;
      if (k >= o.count) end(true); else show();
    });
  }
  function show() {
    stage.innerHTML = '';
    const s = el('div', 'screen menuscreen lesson'); stage.append(s); dress(s);
    const q = shuffleChoices(gens[Math.floor(r() * gens.length)].generate!(r), r);
    let left = o.seconds;
    const clock = el('div', 'proto');
    const tick = () => { clock.textContent = f(o.title, { n: k + 1, t: o.count }) + ' · ' + f(T('{s}s · mistakes {w}/{m}', '{s}초 · 실수 {w}/{m}'), { s: left, w: wrong, m: o.mistakes }); };
    tick();
    s.append(clock, el('h3', 'question', tr(q.q)));
    const opts = el('div', 'options'); s.append(opts);
    cur = { s, opts, q };
    q.choices.forEach((c, i) => { const b = el('button', 'btn option', tr(c)); b.onclick = () => answer(i); opts.append(b); });
    const back2 = el('button', 'btn', tr(T('Stop', '그만하기'))); back2.onclick = () => { clearInterval(timer); back(); }; s.append(back2);
    timer = window.setInterval(() => { left--; if (left <= 0) answer(-1); else tick(); }, 1000);
  }
  show();
}

// ---------------------------------------------------------------- 59장·63장: 블랙잭 토너먼트
function tourneyMission(stage: HTMLElement, back: () => void, id: string, final: boolean, circuit = false) {
  const retry = () => tourneyMission(stage, back, id, final, circuit);
  const need = circuit ? 3 : 2;
  const rivals = circuit
    ? [{ name: 'Amara', style: 'steady' as const }, { name: 'Mr. Leong', style: 'careful' as const }, { name: 'Gus', style: 'careful' as const }, { name: 'Bea', style: 'bold' as const }, { name: 'Tomás', style: 'steady' as const }]
    : final
    ? [{ name: 'Amara', style: 'steady' as const }, { name: 'Mr. Leong', style: 'careful' as const }, { name: 'Dee', style: 'bold' as const }, { name: 'Marco', style: 'bold' as const }, { name: 'Ruth', style: 'steady' as const }]
    : [{ name: 'Dr. Haas', style: 'steady' as const }, { name: 'Kyle', style: 'bold' as const }, { name: 'Kevin', style: 'bold' as const }, { name: 'June', style: 'careful' as const }, { name: 'Tyler', style: 'steady' as const }];
  tourneyScreen(stage, {
    rules: circuit ? { ...FINAL_TABLE, advance: 3 } : final ? FINAL_TABLE : QUALIFIER,
    title: circuit ? tr(T('Circuit Final · Belle Riviera', '서킷 파이널 · 벨 리비에라')) : final ? tr(T('Gilded Invitational · Final Table', '길디드 인비테이셔널 · 결승 테이블')) : tr(T('Saturday Open Qualifier · Table 14', '토요일 오픈 예선 · 14번 테이블')),
    sign: final ? ['FINAL TABLE · 15 HANDS', 'START 10,000 · BET 100–5,000', 'ALL-IN ALLOWED ON THE LAST HAND', 'TIES: HIGH CARD DRAWN AT SEATING', '6D H17 3:2 · NO INSURANCE'] : ['QUALIFIER · 15 HANDS', 'START 1,000 · BET 25–500', 'ALL-IN ALLOWED ON THE LAST HAND', 'TIES: HIGH CARD DRAWN AT SEATING', '6D H17 3:2 · NO INSURANCE'],
    rivals, humanSeat: final ? 2 : 4,
    goal: circuit ? T('Mission: finish in the top three after 15 hands.', '미션: 15판 뒤 3등 안에 들기.') : T('Mission: finish in the top two after 15 hands.', '미션: 15판 뒤 2등 안에 들기.'),
    onLeave: () => result(stage, false, T('You left the table before the last hand.', '마지막 판 전에 일어섰다.'), back, retry),
    onEnd: (rank, t, good, rv) => {
      const me = t.players.find(p => p.human)!;
      // 마지막 판 복기: 코치라면 얼마를 걸었고, 그 확률은 얼마였나 (미션 중엔 코치가 판 뒤에만 말한다)
      const rvText = rv ? ' ' + f(T('Last hand review: you bet {b} (about {pm}% to finish top {k}); the coach would have bet {c} (about {pc}%).', '마지막 판 복기: 내 베팅 {b} ({k}등 안 약 {pm}%), 코치라면 {c} (약 {pc}%).'), { b: Math.round(rv.bet).toLocaleString('en-US'), c: Math.round(rv.coach).toLocaleString('en-US'), pm: Math.round(rv.pMine * 100), pc: Math.round(rv.pCoach * 100), k: rv.k }) : '';
      const resultR = (st2: HTMLElement, ok2: boolean, text: Txt, bk: () => void, rt: () => void) => result(st2, ok2, (typeof text === 'string' ? text : tr(text)) + rvText, bk, rt, 'amara'); // 토너먼트 결과는 아마라가 말한다
      // 순위만으로는 안 된다: 마지막 판 베팅이 7부 숙제의 기준에 맞아야 (최소 베팅만 누르고 남이 무너지기를 기다리는 건 통과가 아니다)
      if (rank <= need && good === false) {
        resultR(stage, false, f(T('#{r} with {c} chips, but the last bet was wrong: the others fell, you didn’t play your way in. On the last hand, bet enough to pass the cutoff if you win, or enough to stay ahead of the player below if you both win.', '{r}위, 칩 {c}. 하지만 마지막 판 베팅이 틀렸다: 남이 무너졌을 뿐, 내가 들어간 게 아니다. 마지막 판에는 이기면 컷 라인을 넘을 만큼, 또는 둘 다 이겨도 아래 사람보다 위에 남을 만큼 건다.'), { r: rank, c: Math.round(me.chips).toLocaleString('en-US') }), back, retry);
        return;
      }
      // 맞는 마지막 베팅을 하고도 딜러 때문에 떨어지면: 두 번째부터는 통과 (배울 것은 베팅이지 카드가 아니다)
      if (rank > need && good === true) {
        let near: Record<string, number> = {}; try { near = JSON.parse(storage.getItem('tourney_near') ?? '{}'); } catch { /* */ }
        near[id] = (near[id] ?? 0) + 1; try { storage.setItem('tourney_near', JSON.stringify(near)); } catch { /* */ }
        if (near[id] >= 2) { complete(id); resultR(stage, true, f(T('#{r}, but the last bet was right again. Amara: “That’s the bet I’d make. The dealer doesn’t get a vote on whether you learned it.” Mission complete.', '{r}위. 하지만 마지막 베팅은 또 맞았다. 아마라: “내가 해도 그렇게 걸어. 배웠는지는 딜러가 정하는 게 아니야.” 미션 완료.'), { r: rank }), back, retry); return; }
        resultR(stage, false, f(T('#{r}: the right last bet, and the dealer said no. Amara: “That’s the bet I’d make. Again.” (One more correct last bet clears this mission, whatever the cards do.)', '{r}위: 마지막 베팅은 맞았는데 딜러가 거절했다. 아마라: “내가 해도 그렇게 걸어. 다시.” (한 번 더 마지막 베팅을 맞히면 카드와 상관없이 통과.)'), { r: rank }), back, retry);
        return;
      }
      const ok = rank <= need;
      if (ok) complete(id);
      resultR(stage, ok, ok
        ? f(T('#{r} with {c} chips. {x}', '{r}위, 칩 {c}. {x}'), { r: rank, c: Math.round(me.chips).toLocaleString('en-US'), x: tr(circuit ? T('The Circuit Final. Whatever the dealer did, you bet the way you meant to.', '서킷 파이널. 딜러가 뭘 하든, 당신은 마음먹은 대로 걸었다.') : final ? (rank === 1 ? T('First. In the story Amara wins by three hundred; at this table, you did.', '1위. 이야기에서는 아마라가 300 차이로 이기지만, 이 테이블에서는 내가 이겼다.') : T('Second at a final table is fifty thousand dollars. First is Amara’s habit.', '결승 2등은 5만 달러. 1등은 아마라의 습관이다.')) : T('A seat in the draw, and you didn’t sign anything.', '추첨 자리. 그리고 아무것에도 서명하지 않았다.')) })
        : f(T('#{r} with {c} chips. Watch the board in the last three hands: who do you have to pass, and who bets after you?', '{r}위, 칩 {c}. 마지막 세 판에 순위판을 보자: 누구를 넘어야 하고, 누가 내 뒤에 거는가?'), { r: rank, c: Math.round(me.chips).toLocaleString('en-US') }), back, retry);
    },
  });
}

// ---------------------------------------------------------------- 66장: 기말시험, 70장: 제이드 파빌리온
const JADE_PAVILION: BacVenue = {
  header: 'THE AURELIAN · JADE PAVILION · BACCARAT $100–$25,000 · 8 DECKS · 5% COMMISSION', title: 'JADE PAVILION', cls: 'bac salon',
  sign: ['JADE PAVILION BACCARAT', '$100 – $25,000 · WEEKDAYS', 'BANKER PAYS 1 TO 1 LESS 5% COMMISSION', 'PLAYER PAYS 1 TO 1', 'TIE PAYS 8 TO 1'],
  min: 100, max: 25000, tieMin: 25, buyins: [1000], ez: false, squeeze: false, perHour: 60, ratedEdge: 0.012,
};
/** 올해 배운 레슨 20개에서 한 문제씩 */
function finalExam(): Question[] {
  const rng = new Xoshiro128(cryptoSeed()); const r = () => rng.next();
  const pool = [...LESSONS]; for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, 20).map(l => (l.generate && (r() < 0.5 || !l.bank.length) ? l.generate(r) : l.bank[Math.floor(r() * l.bank.length)]));
}

// ---------------------------------------------------------------- 15장: 룰렛 휠 고르기
function wheelSigns(stage: HTMLElement, back: () => void) {
  const rng = new Xoshiro128(cryptoSeed()); const r = () => rng.next();
  const NAMES = [T('Downtown', '다운타운'), T('Center Strip', '스트립 중심가'), T('Locals casino', '현지인 카지노')];
  let round = 0, good = 0;
  function show() {
    stage.innerHTML = '';
    const s = el('div', 'screen menuscreen lesson signs'); stage.append(s); dress(s);
    s.append(el('div', 'proto', f(T('{c} · casino {n} of 3', '{c} · 카지노 {n} / 3'), { c: tr(NAMES[round]), n: round + 1 })),
      el('h3', 'question', tr(T('You will bet $25 a spin either way. Which wheel?', '어차피 한 번에 $25를 건다. 어느 휠?'))));
    // 싱글 제로 휠 하나는 항상 $25 최소 이하로 들어갈 수 있게. 나머지는 더 싼 최소의 더블·트리플
    const opts = [
      { zeros: 1, min: [10, 25][Math.floor(r() * 2)] },
      { zeros: 2, min: [5, 10, 15][Math.floor(r() * 3)] },
      { zeros: 3, min: [5, 10][Math.floor(r() * 2)] },
    ];
    // 세 번 중 한 번은 싱글 제로가 최소 $100이라 못 들어간다: 그때 정답은 더블 제로
    const singleTooHigh = round === 2;
    if (singleTooHigh) opts[0].min = 100;
    const best = singleTooHigh ? 1 : 0;
    const order = [0, 1, 2].sort(() => r() - 0.5);
    const row = el('div', 'signrow'); s.append(row);
    const els: HTMLElement[] = [];
    for (const i of order) {
      const g = opts[i]; const d = el('button', 'tablesign pick'); els[i] = d;
      for (const line of [`ROULETTE`, g.zeros === 1 ? 'SINGLE ZERO 0' : g.zeros === 2 ? 'DOUBLE ZERO 0 · 00' : 'TRIPLE ZERO 0 · 00 · 000', `$${g.min} MIN INSIDE`, `$${g.min} MIN OUTSIDE`]) d.append(el('div', '', line));
      d.onclick = () => markPick(s, row, d, els[best], i === best, singleTooHigh ? T('A $100 single-zero wheel is not for a $25 bettor. Next best: two zeros.', '최소 $100 싱글 제로는 $25 손님용이 아니다. 다음으로 좋은 것: 제로 둘.') : T('Fewest zeros wins when the minimum fits.', '최소 베팅이 맞으면 제로가 적은 휠이 이긴다.'), () => {
        if (i === best) good++;
        round++;
        if (round >= 3) {
          const ok = good === 3; if (ok) complete('p2c6');
          result(stage, ok, ok ? T('Count the green, read the minimum, and skip any wheel you cannot afford to play properly.', '초록을 세고, 최소를 읽고, 제대로 할 수 없는 휠은 건너뛴다.')
            : T('Fewest zeros wins, as long as the minimum fits your $25 bet. A $100 single-zero wheel is not for a $25 bettor.', '최소 베팅이 $25 안에 들어가는 한 제로가 적은 휠이 이긴다. 최소 $100 싱글 제로는 $25 손님용이 아니다.'), back, () => wheelSigns(stage, back));
        } else show();
      });
      row.append(d);
    }
  }
  show();
}

// ---------------------------------------------------------------- 18장: 뒤늦은 베팅 잡기
function pastPost(stage: HTMLElement, back: () => void) {
  const rng = new Xoshiro128(cryptoSeed()); const r = () => rng.next();
  const COLORS = [T('Pink', '분홍'), T('Brown', '갈색'), T('Green', '초록'), T('Blue', '파랑')];
  const ROUNDS = 6; let round = 0, good = 0;
  function show() {
    stage.innerHTML = '';
    const s = el('div', 'screen menuscreen lesson signs'); stage.append(s); dress(s);
    const win = Math.floor(r() * 36) + 1;
    const cheat = r() < 0.6 ? Math.floor(r() * 4) : -1;
    s.append(el('div', 'proto', f(T('Roulette shift · spin {n} of {t}', '룰렛 근무 · 스핀 {n} / {t}'), { n: round + 1, t: ROUNDS })));
    const log = el('div', 'freenote'); s.append(log);
    const lines: string[] = [];
    for (let i = 0; i < 4; i++) if (i !== cheat) { const n = Math.floor(r() * 36) + 1; lines.push(f(T('{c} chips: $5 on {n}', '{c} 칩: {n}에 $5'), { c: tr(COLORS[i]), n })); }
    lines.push(tr(T('You: “No more bets.” (wave)', '나: “노 모어 벳.” (손짓)')));
    lines.push(f(T('The ball drops into {w}.', '공이 {w}에 떨어진다.'), { w: win }));
    if (cheat >= 0) lines.push(f(T('{c} chips: $5 slides onto {w}.', '{c} 칩: {w} 위로 $5가 미끄러져 들어온다.'), { c: tr(COLORS[cheat]), w: win }));
    log.textContent = lines.join('\n'); log.style.whiteSpace = 'pre-line';
    s.append(el('h3', 'question', tr(T('What do you do?', '어떻게 할까?'))));
    const opts = el('div', 'options'); s.append(opts);
    const choices: [L, boolean][] = [
      [T('Mark the number and pay the table', '숫자를 표시하고 지급한다'), cheat < 0],
      ...COLORS.map((c, i): [L, boolean] => [f(T('That {c} bet doesn’t play. Call the floor.', '{c} 베팅은 무효. 플로어를 부른다.'), { c: tr(c) }) as unknown as L, cheat === i]),
    ];
    const btns: HTMLElement[] = [];
    for (const [label, right] of choices) {
      const b = el('button', 'btn option', typeof label === 'string' ? label : tr(label)); btns.push(b);
      b.onclick = () => markPick(s, opts, b, btns[choices.findIndex(c => c[1])], right, cheat < 0 ? T('Every chip was down before your wave. Pay the table.', '모든 칩이 손짓 전에 놓였다. 지급하면 된다.') : f(T('The {c} chips arrived after the ball dropped: that is the past post.', '{c} 칩은 공이 떨어진 뒤에 들어왔다. 그게 패스트 포스팅이다.'), { c: tr(COLORS[cheat]) }), () => {
        if (right) good++;
        round++;
        if (round >= ROUNDS) { const ok = good === ROUNDS; if (ok) complete('p2c9'); result(stage, ok, ok ? T('Six spins, no late chips paid, and no honest player accused.', '스핀 여섯 번, 늦은 칩은 하나도 지급하지 않았고 정직한 손님을 의심하지도 않았다.') : f(T('{g} of {t} right. Only a chip that lands after the ball drops is a past post.', '{t}개 중 {g}개 정답. 공이 떨어진 뒤 놓인 칩만 패스트 포스팅이다.'), { g: good, t: ROUNDS }), back, () => pastPost(stage, back)); }
        else show();
      });
      opts.append(b);
    }
  }
  show();
}


// ---------------------------------------------------------------- 3부 공통
interface SignOpt { lines: string[]; best: boolean }
/** 표지판 고르기: 라운드마다 make()가 낸 표지판 중 best를 고른다 */
function pickSigns(stage: HTMLElement, back: () => void, id: string, rounds: number, head: L, ask: L, make: (r: () => number) => SignOpt[], win: Txt, lose: Txt) {
  const rng = new Xoshiro128(cryptoSeed()); const r = () => rng.next();
  let round = 0, good = 0;
  function show() {
    stage.innerHTML = '';
    const s = el('div', 'screen menuscreen lesson signs'); stage.append(s); dress(s);
    s.append(el('div', 'proto', f(head, { n: round + 1 })), el('h3', 'question', tr(ask)));
    const row = el('div', 'signrow'); s.append(row);
    const all = make(r).sort(() => r() - 0.5); let bestEl: HTMLElement | null = null;
    for (const g of all) {
      const d = el('button', 'tablesign pick'); for (const line of g.lines) d.append(el('div', '', line)); if (g.best) bestEl = d;
      d.onclick = () => markPick(s, row, d, bestEl, g.best, lose, () => {
        if (g.best) good++;
        round++;
        if (round >= rounds) { const ok = good === rounds; if (ok) complete(id); result(stage, ok, ok ? win : lose, back, () => pickSigns(stage, back, id, rounds, head, ask, make, win, lose)); }
        else show();
      });
      row.append(d);
    }
  }
  show();
}
const BIGTOP_SIGNS = (r: () => number): SignOpt[] => {
  const all: SignOpt[] = [
    { lines: ['CRAPS', '$10 MIN', 'PASS LINE · 2X ODDS'], best: true },
    { lines: ['PARTY PIT BLACKJACK', '$15 MIN', 'BLACKJACK PAYS 6 TO 5'], best: false },
    { lines: ['ROULETTE', '0 · 00 · 000', '$10 MIN'], best: false },
    { lines: ['BIG SIX', '$1 MIN', '$1 PAYS 1 TO 1'], best: false },
    { lines: ['DEUCES WILD $1', 'FOUR OF A KIND 4', 'FULL HOUSE 4 · FLUSH 3'], best: false },
  ];
  const others = all.slice(1).sort(() => r() - 0.5).slice(0, 3);
  return [all[0], ...others];
};
const VP_SIGNS = (r: () => number): SignOpt[] => {
  const pts: [string, string, boolean][] = [['9', '6', true], ['9', '5', false], ['8', '6', false], ['8', '5', false], ['7', '5', false]];
  const wrong = pts.slice(1).sort(() => r() - 0.5).slice(0, 3);
  return [pts[0], ...wrong].map(([fh, fl, best]) => ({ lines: ['JACKS OR BETTER · 25¢', `FULL HOUSE ...... ${fh}`, `FLUSH .......... ${fl}`, 'ROYAL (5 COINS) 4000'], best }));
};
/** 질문 하나: 맞히면 미션 완료 */
function askOne(stage: HTMLElement, back: () => void, id: string, q: L | string, choices: string[], answer: number, why: Txt) {
  const rng = new Xoshiro128(cryptoSeed());
  stage.innerHTML = '';
  const s = el('div', 'screen menuscreen lesson'); stage.append(s); dress(s);
  s.append(el('h3', 'question', typeof q === 'string' ? q : tr(q)));
  const opts = el('div', 'options'); s.append(opts);
  choices.map((c, i) => [c, i] as const).sort(() => rng.next() - 0.5).forEach(([c, i]) => {
    const b = el('button', 'btn option', c);
    b.onclick = () => { const ok = i === answer; if (ok) complete(id); result(stage, ok, why, back, () => askOne(stage, back, id, q, choices, answer, why)); };
    opts.append(b);
  });
}
function slotCountMission(stage: HTMLElement, back: () => void) {
  // 기계는 진짜 기계처럼 “손실 위장 당첨”도 축하한다. 다음 스핀 전에 직접 잡아내야 한다
  const N = 40; let spins = 0, fakes = 0, caught = 0, missed = 0, wrongCalls = 0, lastFake = false, lastWin = 0, lastBet = 0, called = false, ended = false;
  const settlePrev = () => { if (lastFake && !called) missed++; };
  const finish = () => {
    if (ended) return; ended = true;
    const ok = fakes > 0 ? caught >= Math.ceil(fakes * 0.8) && wrongCalls <= 2 : wrongCalls <= 2;
    if (ok) complete('p3c2');
    result(stage, ok, ok ? f(T('The machine celebrated {f} losses. You caught {c} of them. That is the whole defense: count the bet, not the bells.', '기계가 손실을 {f}번 축하했다. 그중 {c}번을 잡았다. 방어는 그게 전부다: 종소리가 아니라 베팅을 센다.'), { f: fakes, c: caught })
      : f(T('{f} fake wins, {c} caught, {w} false alarms. Compare the WIN meter with the BET meter before you spin again.', '가짜 당첨 {f}번, 잡은 것 {c}번, 헛짚은 것 {w}번. 다시 돌리기 전에 당첨 미터와 베팅 미터를 비교하자.'), { f: fakes, c: caught, w: wrongCalls }), back, () => slotCountMission(stage, back));
  };
  void lanternSlotScreen(stage, { cash: 50 }, () => { if (!ended) { if (spins < N) { ended = true; result(stage, false, f(T('{n} spins. The mission needs {t}.', '{n}스핀. 미션은 {t}스핀.'), { n: spins, t: N }), back, () => slotCountMission(stage, back)); } else { settlePrev(); finish(); } } }, {
    honestOff: true,
    onSpin: i => { settlePrev(); spins++; lastWin = i.win; lastBet = i.bet; lastFake = i.win > 0 && i.win < i.bet; called = false; if (lastFake) fakes++; },
    extra: { label: T('That “win” was a loss!', '그 “당첨”은 손실이야!'), on: () => {
      if (called) return; 
      if (lastWin === 0) return tr(T('Nothing paid on that spin: no bells to call out.', '이번 스핀은 아무것도 안 줬다. 잡아낼 종소리가 없다.'));
      called = true;
      if (lastFake) { caught++; sfx('chip_bet'); return f(T('Caught: it paid {w} on a {b} bet.', '잡았다: {b} 걸고 {w} 받았다.'), { w: money(lastWin / 100), b: money(lastBet / 100) }); }
      wrongCalls++;
      if (wrongCalls > 2) setTimeout(finish, 900);
      return f(T('No: {w} on a {b} bet is a real win. False alarms {n} / 2.', '아니다: {b} 걸고 {w}면 진짜 당첨이다. 헛짚음 {n} / 2.'), { w: money(lastWin / 100), b: money(lastBet / 100), n: wrongCalls });
    } },
    status: () => f(T('Mission: {t} spins. When a “win” pays less than the bet, press the “win was a loss” button before the next spin.\n{n} / {t} · caught {c} · missed {m} · false alarms {x} / 2', '미션: {t}스핀. “당첨”이 베팅보다 적으면 다음 스핀 전에 “그 당첨은 손실이야!”를 누른다.\n{n} / {t} · 잡음 {c} · 놓침 {m} · 헛짚음 {x} / 2'), { n: spins, t: N, c: caught, m: missed, x: wrongCalls }) + (spins >= N ? '\n' + tr(T('Done. Make your last call, then cash out.', '끝. 마지막 판단을 하고 캐시 아웃.')) : ''),
  });
}
function kenoMission(stage: HTMLElement, back: () => void) {
  const wallet = { cash: 80 }; let live = 0, video = 0;
  const status = () => f(T('Mission: live {l} / 5 · video {v} / 30', '미션: 라이브 {l} / 5 · 비디오 {v} / 30'), { l: live, v: video });
  const ask = () => askOne(stage, back, 'p3c6', T('Live keno: $1 tickets, about 10 games an hour, about 29% edge. Video keno: $1 games, about 400 an hour, about 8%. Cost per hour?', '라이브 키노: $1 티켓, 시간당 약 10게임, 엣지 약 29%. 비디오 키노: $1, 시간당 약 400게임, 약 8%. 시간당 비용은?'),
    ['$2.90 vs $32', '$29 vs $8', '$2.90 vs $3.20', 'The same'], 0, T('1 × 10 × 29% = $2.90; 1 × 400 × 8% = $32. The worse game is the cheaper evening.', '1 × 10 × 29% = $2.90, 1 × 400 × 8% = $32. 나쁜 게임이 더 싼 저녁이다.'));
  const videoPart = () => void kenoScreen(stage, wallet, () => { if (video >= 30) ask(); else result(stage, false, T('30 video games first.', '먼저 비디오 30게임.'), back, () => kenoMission(stage, back)); }, BURRO_VIDEO_KENO, { status, onGame: () => { video++; } });
  void kenoScreen(stage, wallet, () => { if (live >= 5) videoPart(); else result(stage, false, T('5 live games first.', '먼저 라이브 5게임.'), back, () => kenoMission(stage, back)); }, BURRO_LIVE_KENO, { status, onGame: () => { live++; } });
}
function fieldExam(stage: HTMLElement, back: () => void) {
  const rng = new Xoshiro128(cryptoSeed()); const r = () => rng.next();
  const qs: Question[] = PART3_LESSONS.flatMap(l => makeTest(l, r).slice(0, 2));
  let k = 0, score = 0;
  function show() {
    stage.innerHTML = '';
    const s = el('div', 'screen menuscreen lesson'); stage.append(s); dress(s);
    const q = qs[k];
    s.append(el('div', 'proto', f(T('Field-trip exam · {n} / {t}', '현장 학습 시험 · {n} / {t}'), { n: k + 1, t: qs.length })), el('h3', 'question', tr(q.q)));
    const opts = el('div', 'options'); s.append(opts);
    q.choices.forEach((c, i) => {
      const b = el('button', 'btn option', tr(c));
      b.onclick = () => { if (i === q.answer) score++; reveal(s, opts, q, i, () => { k++; if (k < qs.length) show(); else { const ok = score >= 16; if (ok) complete('p3c9'); result(stage, ok, f(T('Score {s} / {t}. 16 to pass.', '점수 {s} / {t}. 16개 이상 통과.'), { s: score, t: qs.length }), back, () => fieldExam(stage, back)); } }); };
      opts.append(b);
    });
  }
  show();
}
