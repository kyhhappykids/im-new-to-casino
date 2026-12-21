// 장 끝 미션. 스토리는 미션에 막히지 않는다 (기획서: "니나의 장면 후 다음 장"). 미션마다 니나가 수업료 $200을 준다.
// 블랙잭 미션은 실버 랜턴 테이블에 갈고리(BjHooks)를 걸어 판정하고, 나머지는 짧은 미니게임이다.
import { Xoshiro128, cryptoSeed } from '../core/rng';
import { BJ_LESSONS } from '../lessons/blackjack';
import { makeTest } from '../lessons';
import type { Question } from '../lessons';
import { blackjackScreen, BjHooks, SILVER_LANTERN_BJ } from './blackjack';
import { el } from './dom';
import { lang, money } from './i18n';
import { loadProgress, saveProgress } from './progress';
import { sfx } from './sound';
import { L, tr } from './tablekit';

const T = (en: string, ko: string): L => ({ en, ko });
const f = (x: L, v: Record<string, string | number>) => tr(x).replace(/\{(\w+)\}/g, (_, k) => String(v[k]));
/** 이미 고른 언어로 만든 문장도 받는다 */
type Txt = L | string;
const tt = (x: Txt) => (typeof x === 'string' ? x : tr(x));

export function missionDone(chapterId: string) { return loadProgress().missions?.includes(chapterId) ?? false; }
function complete(chapterId: string) {
  const p = loadProgress(); p.missions = p.missions ?? [];
  if (!p.missions.includes(chapterId)) { p.missions.push(chapterId); saveProgress(p); }
}

/** 미션 결과 화면 */
function result(stage: HTMLElement, ok: boolean, text: Txt, back: () => void, retry: () => void) {
  stage.innerHTML = '';
  const s = el('div', 'screen menuscreen'); stage.append(s);
  s.append(el('h2', '', ok ? tr(T('Mission complete', '미션 완료')) : tr(T('Mission not complete', '미션 실패'))), el('p', 'freenote', tt(text)));
  const row = el('div', 'row');
  const r = el('button', 'btn', tr(T('Try again', '다시 하기'))); r.onclick = retry;
  const b = el('button', 'btn gold', tr(T('Back', '돌아가기'))); b.onclick = back;
  row.append(r, b); s.append(row);
  if (ok) sfx('chip_pot');
}

export function hasMission(chapterId: string) { return chapterId in RUNNERS; }

export function startMission(stage: HTMLElement, chapterId: string, back: () => void) {
  RUNNERS[chapterId]?.(stage, back);
}

// ---------------------------------------------------------------- 블랙잭 미션들
function bjMission(stage: HTMLElement, back: () => void, id: string, hooks: (finish: (ok: boolean, text: Txt) => void) => BjHooks) {
  const wallet = { cash: 200 };
  let ended = false;
  const retry = () => bjMission(stage, back, id, hooks);
  const finish = (ok: boolean, text: Txt) => { if (ended) return; ended = true; if (ok) complete(id); result(stage, ok, text, back, retry); };
  const h = hooks(finish);
  void blackjackScreen(stage, wallet, () => { if (!ended) finish(false, T('You left the table before finishing.', '끝내기 전에 일어섰다.')); }, { ...SILVER_LANTERN_BJ, buyins: [200] }, h);
}

const RUNNERS: Record<string, (stage: HTMLElement, back: () => void) => void> = {
  // 4장: 하드 핸드 기본 전략 실수 없이 20판
  p1c4: (stage, back) => bjMission(stage, back, 'p1c4', finish => {
    let clean = 0, mistakeThisRound = false;
    return {
      status: () => f(T('Mission: 20 hands in a row, no mistakes on hard totals.\nClean hands: {n} / 20', '미션: 하드 핸드 실수 없이 20판 연속.\n깨끗한 판: {n} / 20'), { n: clean }),
      onDecision: d => { if (!d.soft && !d.pair && d.chosen !== d.best) mistakeThisRound = true; },
      onRound: () => { clean = mistakeThisRound ? 0 : clean + 1; mistakeThisRound = false; if (clean >= 20) finish(true, T('Twenty clean hands. Nina taps the felt twice: that means “good.”', '깨끗한 스무 판. 니나가 펠트를 두 번 두드린다: “잘했어”라는 뜻.')); },
    };
  }),
  // 5장: 더블·스플릿 자리에서 10번 연속 맞게
  p1c5: (stage, back) => bjMission(stage, back, 'p1c5', finish => {
    let streak = 0;
    return {
      status: () => f(T('Mission: 10 correct doubles or splits in a row.\nStreak: {n} / 10', '미션: 더블·스플릿 10번 연속 맞게.\n연속: {n} / 10'), { n: streak }),
      onDecision: d => {
        const moment = d.best === 'double' || d.best === 'split' || d.chosen === 'double' || d.chosen === 'split';
        if (!moment) return;
        streak = d.chosen === d.best ? streak + 1 : 0;
        if (streak >= 10) finish(true, T('Ten in a row. Otis nods without looking up.', '열 번 연속. 오티스가 고개도 안 들고 끄덕인다.'));
      },
    };
  }),
  // 6장: 한 시간(60판) 동안 딜러 몫 3번 이상, 음료마다 팁
  p1c6: (stage, back) => bjMission(stage, back, 'p1c6', finish => {
    let dealer = 0, drinksTipped = 0, drinksSkipped = 0, rounds = 0;
    return {
      tips: true,
      status: () => f(T('Mission: play an hour (60 hands), bet for the dealer 3+ times, tip every drink with a chip.\nHands {r}/60 · dealer bets {d}/3 · drinks tipped {t}{s}', '미션: 한 시간(60판) 동안 딜러 몫 3번 이상, 음료마다 칩으로 팁.\n판 {r}/60 · 딜러 몫 {d}/3 · 팁 준 음료 {t}{s}'), { r: rounds, d: dealer, t: drinksTipped, s: drinksSkipped ? (lang === 'ko' ? ` · 팁 빠진 음료 ${drinksSkipped}` : ` · untipped ${drinksSkipped}`) : '' }),
      onTip: k => { if (k === 'dealer') dealer++; if (k === 'drink') drinksTipped++; if (k === 'skip' || k === 'ticket') drinksSkipped++; },
      onRound: r => {
        rounds = r.rounds;
        if (rounds >= 60) finish(dealer >= 3 && drinksSkipped === 0,
          dealer >= 3 && drinksSkipped === 0 ? T('An hour, and the dealers and Marisol are smiling. Tips never changed a card.', '한 시간. 딜러들과 마리솔이 웃고 있다. 팁은 카드 한 장도 바꾸지 않았다.')
            : T('Marisol remembers the drinks without a tip, or the dealer bets were too few.', '마리솔은 팁 없이 받은 음료를 기억한다. 아니면 딜러 몫이 모자랐다.'));
      },
    };
  }),
  // 7장: 뷔페 콤프 $15 (띠오 × 30% ≥ $15)
  p1c7: (stage, back) => bjMission(stage, back, 'p1c7', finish => {
    let theo = 0, result = 0;
    return {
      status: () => f(T('Mission: earn a $15 buffet comp (theo × 30%).\nComp so far: {c} · your result {r}', '미션: $15 뷔페 콤프 받기 (띠오 × 30%).\n지금 콤프: {c} · 실제 결과 {r}'), { c: money(Math.round(theo * 0.3 * 100) / 100), r: money(Math.round(result * 100) / 100) }),
      onRound: r => {
        theo = r.handle * 0.02; result = r.result;
        if (theo * 0.3 >= 15) finish(true, f(T('Buffet comp earned. The math expected you to lose about {e}; you actually {w} {a}.', '뷔페 콤프 획득. 수학은 약 {e}를 잃을 거라 예상했고, 실제로는 {a} {w}.'), { e: money(Math.round(r.handle * 0.0043 * 100) / 100), w: r.result >= 0 ? (lang === 'ko' ? '땄다' : 'won') : (lang === 'ko' ? '잃었다' : 'lost'), a: money(Math.abs(Math.round(r.result * 100) / 100)) }));
      },
    };
  }),
  // 8장: 예산과 시간을 정하고 지키기
  p1c8: (stage, back) => budgetSetup(stage, back),
  // 1~3장, 9장: 미니게임
  p1c1: (stage, back) => zonesGame(stage, back),
  p1c2: (stage, back) => cageGame(stage, back),
  p1c3: (stage, back) => signsGame(stage, back),
  p1c9: (stage, back) => certQuiz(stage, back),
};

function budgetSetup(stage: HTMLElement, back: () => void) {
  stage.innerHTML = '';
  const s = el('div', 'screen menuscreen'); stage.append(s);
  s.append(el('h2', '', tr(T('Before you sit', '앉기 전에'))), el('p', 'freenote', tr(T('Nina hands you $200. Pick a loss limit. The time limit is two hours (about 120 hands).', '니나가 $200을 준다. 손실 한도를 고른다. 시간 한도는 두 시간(약 120판).'))));
  const row = el('div', 'row');
  for (const loss of [50, 100, 200]) {
    const b = el('button', 'btn' + (loss === 100 ? ' gold' : ''), f(T('Stop if I lose {l}', '{l} 잃으면 멈춘다'), { l: money(loss) }));
    b.onclick = () => bjMission(stage, back, 'p1c8', finish => ({
      budget: { loss, rounds: 120 },
      status: () => f(T('Mission: keep your limits.\nLoss limit {l} · 120 hands', '미션: 정한 한도를 지킨다.\n손실 한도 {l} · 120판'), { l: money(loss) }),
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
  const spots: { id: string; name: L; x: number; y: number; w: number; h: number }[] = [
    { id: 'slots', name: T('Slots', '슬롯'), x: 60, y: 120, w: 330, h: 380 },
    { id: 'pit', name: T('Table pit', '테이블 피트'), x: 430, y: 180, w: 420, h: 260 },
    { id: 'cage', name: T('Cage', '케이지'), x: 890, y: 120, w: 300, h: 130 },
    { id: 'club', name: T('Players club', '플레이어스 클럽'), x: 890, y: 270, w: 300, h: 100 },
    { id: 'bar', name: T('Bar', '바'), x: 890, y: 390, w: 300, h: 110 },
    { id: 'restroom', name: T('Restrooms', '화장실'), x: 1060, y: 520, w: 130, h: 80 },
    { id: 'door', name: T('Entrance', '입구'), x: 60, y: 520, w: 330, h: 80 },
  ];
  const ask = ['cage', 'club', 'restroom'];
  let k = 0, wrong = 0;
  const s = el('div', 'screen floormap'); stage.innerHTML = ''; stage.append(s);
  const q = el('div', 'maptask'); s.append(q);
  const ko = lang === 'ko';
  const nameOf = (id: string) => tr(spots.find(x => x.id === id)!.name);
  function render() {
    q.textContent = k < ask.length ? (ko ? `미션: ${nameOf(ask[k])}은(는) 어디? (${k + 1}/3)` : `Mission: where is the ${nameOf(ask[k]).toLowerCase()}? (${k + 1}/3)`) : '';
  }
  for (const sp of spots) {
    const d = el('div', 'zone'); Object.assign(d.style, { left: `${sp.x}px`, top: `${sp.y}px`, width: `${sp.w}px`, height: `${sp.h}px` });
    // 이름은 고른 뒤에만 보인다
    d.onclick = () => {
      if (k >= ask.length) return;
      d.textContent = tr(sp.name); d.classList.add('seen');
      if (sp.id === ask[k]) { sfx('chip_bet'); k++; render(); if (k >= ask.length) { complete('p1c1'); setTimeout(() => result(stage, true, T(wrong ? `Found all three, with ${wrong} wrong turns.` : 'Found all three without a wrong turn.', wrong ? `세 곳 모두 찾음. 헛걸음 ${wrong}번.` : '헛걸음 없이 세 곳 모두 찾음.'), back, () => zonesGame(stage, back)), 600); } }
      else { wrong++; sfx('ui_click'); }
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
    () => { const b = 1 + Math.floor(r() * 4), g = Math.floor(r() * 5), rd = Math.floor(r() * 8); const v = b * 100 + g * 25 + rd * 5; return { q: f(T('{b} black, {g} green, {r} red chips. Pay out:', '검정 {b}, 초록 {g}, 빨강 {r}. 지급액은?'), { b, g, r: rd }), opts: [T(money(v), money(v)), T(money(v + 20), money(v + 20)), T(money(b * 100 + g * 5 + rd * 25), money(b * 100 + g * 5 + rd * 25))], a: 0, why: T('Black $100, green $25, red $5.', '검정 $100, 초록 $25, 빨강 $5.') }; },
    () => ({ q: T('A man pushes six Aurelian chips across the counter.', '한 남자가 아우렐리안 칩 여섯 개를 내민다.'), opts: [T('Politely refuse: cash them at the Aurelian', '정중히 거절: 아우렐리안에서 바꾸세요'), T('Cash them at face value', '액면대로 바꿔 준다'), T('Cash them at half value', '반값에 바꿔 준다')], a: 0, why: T('A casino cashes only its own chips.', '카지노는 자기 칩만 바꿔 준다.') }),
    () => ({ q: T('Customer wants $9,500 now and $9,500 later “so nobody reports it.”', '손님이 “보고 안 되게” 지금 $9,500, 나중에 $9,500을 바꿔 달라고 한다.'), opts: [T('Explain you can’t help split cash to avoid reporting; call the supervisor', '보고를 피하려는 쪼개기는 도울 수 없다고 말하고 감독을 부른다'), T('Do it, it is legal', '해 준다. 합법이다'), T('Do it at two windows', '창구 두 곳에서 나눠 해 준다')], a: 0, why: T('Structuring cash to dodge a report is a crime itself.', '보고를 피하려는 현금 쪼개기는 그 자체로 범죄다.') }),
    () => { const amt = [200, 300, 500][Math.floor(r() * 3)]; return { q: f(T('A customer wants {a} in chips for the $5 tables. Best mix:', '손님이 $5 테이블용으로 {a}어치 칩을 원한다. 좋은 조합은?'), { a: money(amt) }), opts: [T('Mostly red, some green', '빨강 위주에 초록 약간'), T('All purple', '전부 보라'), T('All white', '전부 흰색')], a: 0, why: T('Give chips that match the bets they will make.', '손님이 걸 금액에 맞는 칩을 준다.') }; },
    () => ({ q: T('How do you count a customer’s cash?', '손님 현금은 어떻게 세나?'), opts: [T('Face up, out loud, in front of them and the camera', '앞면으로, 소리 내어, 손님과 카메라 앞에서'), T('In the back, then tell them', '뒤에서 센 다음 알려 준다'), T('Weigh the stack', '뭉치 무게를 잰다')], a: 0, why: T('Counting in view protects both sides.', '보이게 세는 것이 양쪽을 다 지킨다.') }),
  ];
  let k = 0, streak = 0;
  const order = cases.map((_, i) => i).sort(() => r() - 0.5);
  function show() {
    stage.innerHTML = '';
    const s = el('div', 'screen menuscreen lesson'); stage.append(s);
    const c = cases[order[k % order.length]]();
    s.append(el('div', 'proto', f(T('Cage · customer {n} · streak {s}/5', '케이지 · 손님 {n} · 연속 {s}/5'), { n: k + 1, s: streak })), el('h3', 'question', tt(c.q)));
    const opts = el('div', 'options'); s.append(opts);
    const idx = c.opts.map((_, i) => i).sort(() => r() - 0.5);
    for (const i of idx) {
      const b = el('button', 'btn option', tr(c.opts[i])) as HTMLButtonElement;
      b.onclick = () => {
        const ok = i === c.a; streak = ok ? streak + 1 : 0; k++;
        opts.querySelectorAll('button').forEach(x => ((x as HTMLButtonElement).disabled = true));
        b.classList.add(ok ? 'right' : 'wrongpick');
        const why = el('div', 'panel wide why'); why.append(el('h4', '', ok ? (lang === 'ko' ? '정답' : 'Right') : (lang === 'ko' ? '카르멘: “다시.”' : 'Carmen: “Again.”')), el('p', '', tr(c.why)));
        const nb = el('button', 'btn gold', lang === 'ko' ? '다음 손님' : 'Next customer');
        nb.onclick = () => { if (streak >= 5) { complete('p1c2'); result(stage, true, T('Five customers in a row, no mistakes. Carmen almost smiles.', '실수 없이 다섯 명 연속. 카르멘이 거의 웃는다.'), back, () => cageGame(stage, back)); } else show(); };
        why.append(nb); s.append(why);
      };
      opts.append(b);
    }
  }
  show();
}

// ---------------------------------------------------------------- 3장: 3:2 테이블 찾기
function signsGame(stage: HTMLElement, back: () => void) {
  const rng = new Xoshiro128(cryptoSeed()); const r = () => rng.next();
  let round = 0, good = 0;
  function show() {
    stage.innerHTML = '';
    const s = el('div', 'screen menuscreen'); stage.append(s);
    s.append(el('div', 'proto', f(T('Fremont Street · sign {n} of 3', '프리몬트 거리 · 표지판 {n} / 3'), { n: round + 1 })), el('h3', 'question', tr(T('Which table gives you the best blackjack rules?', '블랙잭 규칙이 가장 좋은 테이블은?'))));
    const mins = [5, 10, 15, 25];
    const signs = [0, 1, 2, 3].map(i => ({ min: mins[Math.floor(r() * 4)], pays: i === 0 ? '3 TO 2' : r() < 0.6 ? '6 TO 5' : '3 TO 2', h17: i === 0 ? false : r() < 0.7 }));
    // 정답은 3:2 + S17 하나뿐이 되게 한다
    for (let i = 1; i < 4; i++) if (signs[i].pays === '3 TO 2' && !signs[i].h17) signs[i].h17 = true;
    const order = [0, 1, 2, 3].sort(() => r() - 0.5);
    const row = el('div', 'signrow'); s.append(row);
    for (const i of order) {
      const g = signs[i]; const d = el('button', 'tablesign pick');
      for (const line of [`$${g.min} MIN`, `BLACKJACK PAYS ${g.pays}`, g.h17 ? 'DEALER HITS SOFT 17' : 'DEALER STANDS ON ALL 17s']) d.append(el('div', '', line));
      d.onclick = () => {
        if (i === 0) { good++; sfx('chip_bet'); } else sfx('ui_click');
        round++;
        if (round >= 3) { const ok = good === 3; if (ok) complete('p1c3'); result(stage, ok, ok ? T('Three for three. You read the price before you bought.', '셋 다 맞혔다. 사기 전에 가격을 읽었다.') : T('Look for two things: 3 to 2, and stands on all 17s.', '두 가지를 찾자: 3 대 2, 그리고 모든 17 스탠드.'), back, () => signsGame(stage, back)); }
        else show();
      };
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
    const s = el('div', 'screen menuscreen lesson'); stage.append(s);
    const q = qs[k];
    s.append(el('div', 'proto', f(T('Blackjack certification · {n} / 20', '블랙잭 인증 · {n} / 20'), { n: k + 1 })), el('h3', 'question', tr(q.q)));
    const opts = el('div', 'options'); s.append(opts);
    q.choices.forEach((c, i) => {
      const b = el('button', 'btn option', tr(c));
      b.onclick = () => {
        if (i === q.answer) score++;
        k++;
        if (k < qs.length) show();
        else { const ok = score >= 16; if (ok) complete('p1c9'); result(stage, ok, f(T('Score {s} / 20. Sixteen to pass.', '점수 {s} / 20. 16개 이상 통과.'), { s: score }), back, () => certQuiz(stage, back)); }
      };
      opts.append(b);
    });
  }
  show();
}
