// 3부 게임 화면: 키노(라이브·비디오), 빙고 세션, 빅 식스 휠, 슬롯 토너먼트.
import { handPay, HAND_PAY } from './machines';
import { Xoshiro128, cryptoSeed } from '../core/rng';
import { BingoCard, BingoGame, BURRO_SESSION, ballName, completesAt, drawOrder, makeCard, positions, Session } from '../games/bingo';
import { SIX_PAYS, SIX_WHEEL, SixSpot, sixEdge, sixSpin } from '../games/bigsix';
import { KenoTable, kenoDraw, kenoEdge, kenoPay, LIVE_KENO, VIDEO_KENO } from '../games/keno';
import { LUCKY_LANTERN, spinVideo } from '../games/slots';
import { el, fast, sleep } from './dom';
import { money } from './i18n';
import { sfx } from './sound';
import { button, buyin, chipPile, cutin, L, makeSay, railSelector, receipt, tr, liveRail } from './tablekit';
import { payoff } from './juice';

const f = (x: L, v: Record<string, string | number> = {}) => tr(x).replace(/\{(\w+)\}/g, (_, k) => String(v[k]));
const pct = (x: number) => (x * 100).toFixed(2) + '%';

// ================================================================ 키노
export interface KenoVenue { mode: 'live' | 'video'; header: string; title: L; table: KenoTable; bets: number[]; minutesPerGame: number; }
export const BURRO_LIVE_KENO: KenoVenue = {
  mode: 'live', header: 'LUCKY BURRO · LIVE KENO', title: { en: 'LIVE KENO · $1 TICKETS · A GAME EVERY 6 MINUTES', ko: '라이브 키노 · $1 티켓 · 6분마다 한 게임' },
  table: LIVE_KENO, bets: [1, 2, 5], minutesPerGame: 6,
};
export const BURRO_VIDEO_KENO: KenoVenue = {
  mode: 'video', header: 'LUCKY BURRO · VIDEO KENO · 25¢', title: { en: 'VIDEO KENO · 25¢ – $1 · ABOUT 400 GAMES AN HOUR', ko: '비디오 키노 · 25센트~$1 · 시간당 약 400게임' },
  table: VIDEO_KENO, bets: [0.25, 0.5, 1], minutesPerGame: 0.15,
};
export interface KenoHooks { status?(): string; onGame?(info: { mode: 'live' | 'video'; bet: number; spots: number; pay: number }): void; }
const K = {
  pick: { en: 'Pick 1 to 10 numbers', ko: '숫자를 1~10개 고르세요' }, quick: { en: 'Quick pick', ko: '자동 선택' }, clear: { en: 'Clear', ko: '지우기' },
  play: { en: 'Play ticket', ko: '티켓 내기' }, playLive: { en: 'Buy ticket for the next game', ko: '다음 게임 티켓 사기' },
  leave: { en: 'Leave', ko: '나가기' }, spots: { en: '{n}-spot ticket', ko: '{n}스팟 티켓' }, catchPays: { en: 'Catch → pays (for 1)', ko: '맞힘 → 지급 (for 1)' },
  edge: { en: 'House edge on this ticket: {e}', ko: '이 티켓의 하우스 엣지: {e}' }, caught: { en: 'Caught {c} of {n}: {p}', ko: '{n}개 중 {c}개: {p}' },
  clock: { en: 'Time at the game: {m} min · cost per hour at this pace: {c}', ko: '게임한 시간: {m}분 · 이 속도의 시간당 비용: {c}' },
  wait: { en: 'Six minutes pass. Coffee. The board lights up…', ko: '6분이 지난다. 커피 한 잔. 전광판에 불이 들어온다…' },
  cash: { en: 'Wallet: {w}', ko: '지갑: {w}' }, games: { en: 'Games', ko: '게임 수' }, noCash: { en: 'Not enough cash for that ticket.', ko: '티켓 살 현금이 모자랍니다.' },
};
export async function kenoScreen(stage: HTMLElement, wallet: { cash: number }, onExit: () => void, V: KenoVenue = BURRO_LIVE_KENO, H: KenoHooks = {}) {
  stage.innerHTML = '';
  const root = el('div', 'screen keno ' + V.mode); stage.append(root);
  root.append(el('div', 'kenotitle', tr(V.title)));
  const grid = el('div', 'kenogrid'); const side = el('div', 'kenoside'); const msg = el('div', 'msg'); root.append(grid, side, msg);
  const say = makeSay(msg);
  const rng = new Xoshiro128(cryptoSeed());
  const picks = new Set<number>(); let drawn: number[] = []; let busy = false; let bet = V.bets[0];
  const stats = { rounds: 0, handle: 0, result: 0, expected: 0, minutes: 0 };
  const cells: HTMLElement[] = [];
  for (let n = 1; n <= 80; n++) {
    const c = el('div', 'kcell', String(n)); c.onclick = () => { if (busy) return; if (picks.has(n)) picks.delete(n); else if (picks.size < 10) picks.add(n); drawn = []; sfx('ui_click', 0.3); draw(); };
    cells.push(c); grid.append(c);
  }
  function draw() {
    cells.forEach((c, i) => { const n = i + 1; c.classList.toggle('pick', picks.has(n)); c.classList.toggle('hit', drawn.includes(n)); c.classList.toggle('catch', drawn.includes(n) && picks.has(n)); });
    side.innerHTML = '';
    side.append(el('div', 'kcash', f(K.cash, { w: money(wallet.cash) })));
    const n = picks.size;
    side.append(el('h4', '', n ? f(K.spots, { n }) : tr(K.pick)));
    if (n) {
      const t = el('table', 'kpay'); t.append(el('tr', '', tr(K.catchPays)));
      for (const [c, p] of Object.entries(V.table[n]).reverse()) { const r = el('tr'); r.append(el('td', '', c), el('td', '', money(p * bet))); t.append(r); }
      side.append(t, el('div', 'kedge', f(K.edge, { e: pct(kenoEdge(V.table, n)) })));
    }
    const betRow = el('div', 'row');
    for (const b of V.bets) betRow.append(button(money(b), b === bet ? 'gold' : '', () => { bet = b; draw(); }, !busy));
    side.append(betRow);
    const r2 = el('div', 'row');
    r2.append(button(tr(K.quick), '', () => { picks.clear(); while (picks.size < 6) picks.add(1 + rng.int(80)); drawn = []; draw(); }, !busy),
      button(tr(K.clear), '', () => { picks.clear(); drawn = []; draw(); }, !busy));
    side.append(r2);
    side.append(button(V.mode === 'live' ? tr(K.playLive) : tr(K.play), 'gold', () => void play(), !busy && n > 0));
    if (stats.rounds) {
      const perHour = stats.minutes ? stats.expected / (stats.minutes / 60) : 0;
      side.append(el('div', 'kclock', f(K.clock, { m: Math.round(stats.minutes), c: money(Math.round(perHour * 100) / 100) })));
    }
    if (H.status) side.append(el('div', 'missionbox inline', H.status()));
    side.append(button(tr(K.leave), 'red', leave, !busy));
  }
  async function play() {
    if (wallet.cash < bet) { say(tr(K.noCash)); return; }
    busy = true; wallet.cash -= bet; drawn = []; draw();
    const ps = [...picks];
    if (V.mode === 'live') { say(tr(K.wait), 1600); await sleep(1400); }
    const d = kenoDraw(rng);
    for (const x of d) { drawn.push(x); draw(); if (V.mode === 'live') { sfx('chip_bet', 0.15); await sleep(110); } }
    if (V.mode === 'video') await sleep(250);
    const { caught, pay } = kenoPay(V.table, ps, d);
    const won = pay * bet;
    // 키노: 티켓값을 뺀 당첨이 $2,000 이상이면 W-2G와 핸드페이 (2026년부터)
    if (won - bet >= HAND_PAY) await handPay(root, won, { en: 'The keno writer stops the next game and calls a supervisor.', ko: '키노 직원이 다음 게임을 멈추고 감독자를 부른다.' });
    wallet.cash += won;
    stats.rounds++; stats.handle += bet; stats.result += won - bet; stats.expected += bet * kenoEdge(V.table, ps.length); stats.minutes += V.minutesPerGame;
    payoff(root, won - bet, { bet, quiet: true, noChips: true });
    say(f(K.caught, { c: caught, n: ps.length, p: won ? money(won) : '—' }), 2000);
    H.onGame?.({ mode: V.mode, bet, spots: ps.length, pay: won });
    busy = false; draw();
  }
  function leave() {
    if (!stats.rounds) { onExit(); return; }
    receipt(root, {
      header: V.header, rounds: stats.rounds, perHour: Math.round(60 / V.minutesPerGame), roundsLabel: K.games,
      handle: stats.handle, result: stats.result, expected: stats.expected,
      expectedNote: tr({ en: 'edge of each ticket you played', ko: '낸 티켓마다의 엣지' }),
      theoEdge: stats.handle ? stats.expected / stats.handle : 0, compRate: 0.2, theoNote: { en: 'Keno is rated at its real edge', ko: '키노는 실제 엣지로 계산' },
    }, onExit);
  }
  draw();
}

// ================================================================ 빙고
export interface BingoHooks { status?(): string; onSessionEnd?(info: { missed: number; won: number; paper: boolean }): void; }
const B = {
  buy: { en: 'Buy a pack', ko: '팩 사기' },
  paper: { en: 'Paper pack {p} · you daub', ko: '종이 팩 {p} · 직접 표시' }, hand: { en: 'Paper + handheld {p} · marks for you', ko: '종이 + 핸드헬드 {p} · 자동 표시' },
  players: { en: 'In the room today: about {n} players. Posted prizes: lines $40, corners $40, X $75, coverall $500 in 52 numbers ($150 after).', ko: '오늘 방에는 약 {n}명. 공지 상금: 한 줄 $40, 네 귀퉁이 $40, X자 $75, 커버올 52개 안에 $500 (넘으면 $150).' },
  bingo: { en: 'BINGO!', ko: '빙고!' }, called: { en: 'Called: {n}', ko: '부른 수: {n}' },
  won: { en: 'Bingo on {c} calls! Your share: {p}', ko: '{c}번째에 빙고! 당신 몫: {p}' },
  lost: { en: 'Somebody across the room called it on {c} calls.', ko: '방 건너편 누군가가 {c}번째에 빙고.' },
  split: { en: '{k} winners split the prize.', ko: '{k}명이 상금을 나눈다.' },
  bad: { en: 'Not a bingo yet. Check your card.', ko: '아직 빙고가 아니에요. 카드를 확인하세요.' },
  late: { en: 'Too late: the next number was already called.', ko: '늦었어요: 다음 숫자가 이미 불렸어요.' },
  missed: { en: 'Missed daubs this session: {m}', ko: '이번 세션 놓친 표시: {m}' },
  end: { en: 'Session over. Won {w} on a {p} pack.', ko: '세션 끝. {p} 팩으로 {w} 당첨.' }, leave: { en: 'Leave the hall', ko: '홀 나가기' },
};
export async function bingoScreen(stage: HTMLElement, wallet: { cash: number }, onExit: () => void, players = 60, S: Session = BURRO_SESSION, H: BingoHooks = {}) {
  stage.innerHTML = '';
  const root = el('div', 'screen bingo'); stage.append(root);
  const msg = el('div', 'msg'); root.append(msg); const say = makeSay(msg);
  const rng = new Xoshiro128(cryptoSeed());
  // 팩 고르기
  const paper = await new Promise<boolean>(res => {
    const m = el('div', 'modal'); const p = el('div', 'panel');
    p.append(el('h3', '', tr(B.buy)), el('p', '', f(B.players, { n: players })));
    const row = el('div', 'row');
    row.append(button(f(B.paper, { p: money(S.price) }), 'gold', () => { m.remove(); res(true); }, wallet.cash >= S.price),
      button(f(B.hand, { p: money(S.price + 10) }), '', () => { m.remove(); res(false); }, wallet.cash >= S.price + 10),
      button(tr(B.leave), 'red', () => { m.remove(); onExit(); }));
    p.append(row); m.append(p); root.append(m);
  });
  const price = paper ? S.price : S.price + 10;
  wallet.cash -= price; sfx('bill_count');
  const head = el('div', 'bingohead'); const cardsBox = el('div', 'bingocards'); const board = el('div', 'bingoboard'); root.append(head, cardsBox, board);
  let missed = 0, wonTotal = 0;
  const fieldCards = players * S.cardsPerGame - S.cardsPerGame;
  const pace = fast ? 5 : paper ? 1900 : 900;
  for (const g of S.games) {
    const mine: BingoCard[] = Array.from({ length: S.cardsPerGame }, () => makeCard(rng));
    const order = drawOrder(rng); const pos = positions(order);
    // 홀 나머지 카드 중 가장 빠른 완성 (그리고 같은 호출에 완성한 수)
    let fieldAt = 99, fieldTies = 0;
    for (let i = 0; i < fieldCards; i++) { const c = completesAt(makeCard(rng), g.pattern, pos); if (c < fieldAt) { fieldAt = c; fieldTies = 1; } else if (c === fieldAt) fieldTies++; }
    const myAt = Math.min(...mine.map(c => completesAt(c, g.pattern, pos)));
    const myWinners = mine.filter(c => completesAt(c, g.pattern, pos) === myAt).length;
    const daubed = mine.map(() => new Set<number>([0]));
    let call = 0; let claimedAt = -1; let done = false;
    head.innerHTML = ''; head.append(el('b', '', tr(g.name)), el('span', '', f(B.missed, { m: missed })));
    if (H.status) head.append(el('span', 'missionbox inline', H.status()));
    const bingoBtn = button(tr(B.bingo), 'gold big', () => {
      if (done) return;
      const ok = mine.some((c, k) => completesAt(c, g.pattern, pos) <= call && cellsOf(c, g).every(i => daubed[k].has(c[i])));
      if (!ok) { say(tr(B.bad)); return; }
      claimedAt = call;
    });
    function render() {
      cardsBox.innerHTML = '';
      mine.forEach((c, k) => {
        const cd = el('div', 'bcard'); cd.append(...'BINGO'.split('').map(x => el('div', 'bh', x)));
        c.forEach(n => {
          const sq = el('div', 'bsq' + (daubed[k].has(n) ? ' daub' : '') + (n === 0 ? ' free' : ''), n === 0 ? '★' : String(n));
          sq.onclick = () => { if (!paper || n === 0 || done) return; if (pos[n] <= call) { daubed[k].add(n); sfx('chip_bet', 0.2); render(); } };
          cd.append(sq);
        });
        cardsBox.append(cd);
      });
      board.innerHTML = '';
      board.append(el('div', 'ball', call ? ballName(order[call - 1]) : '—'), el('div', 'bcount', f(B.called, { n: call })));
      const recent = el('div', 'recent'); for (let i = Math.max(0, call - 6); i < call - 1; i++) recent.append(el('span', '', ballName(order[i]))); board.append(recent, bingoBtn);
    }
    while (!done) {
      call++;
      if (!paper) mine.forEach((c, k) => { if (c.includes(order[call - 1])) daubed[k].add(order[call - 1]); });
      sfx('bingo_ball', 0.4); render();
      if (!paper && myAt === call) claimedAt = call;
      await sleep(pace);
      const iWin = claimedAt >= 0 && myAt <= call && claimedAt <= myAt + 1;
      if (claimedAt >= 0 && claimedAt > myAt + 1) { say(tr(B.late)); claimedAt = -1; }
      if (iWin || fieldAt <= call) {
        done = true;
        const at = iWin ? Math.min(call, fieldAt) : fieldAt;
        const prize = g.within !== undefined && at > g.within ? g.consolation ?? 0 : g.prize;
        const mineWin = iWin && myAt <= fieldAt;
        const winners = (mineWin ? myWinners : 0) + (fieldAt <= Math.max(at, myAt) && fieldAt === at ? fieldTies : 0);
        if (mineWin) { const share = prize * myWinners / winners; wonTotal += share; wallet.cash += share; payoff(root, share, { noChips: true }); say(f(B.won, { c: at, p: money(Math.round(share * 100) / 100) }) + (winners > myWinners ? ' ' + f(B.split, { k: winners }) : ''), 2600); }
        else say(f(B.lost, { c: fieldAt }), 2200);
        // 종이: 게임이 끝날 때까지 불린 숫자 중 안 찍은 것
        if (paper) mine.forEach((c, k) => c.forEach(n => { if (n && pos[n] <= call && !daubed[k].has(n)) missed++; }));
        await sleep(fast ? 5 : 2400);
      }
    }
  }
  H.onSessionEnd?.({ missed, won: wonTotal, paper });
  head.innerHTML = ''; cardsBox.innerHTML = ''; board.innerHTML = '';
  const p = el('div', 'panel'); p.append(el('h3', '', f(B.end, { w: money(Math.round(wonTotal * 100) / 100), p: money(price) })), el('p', '', f(B.missed, { m: missed })));
  p.append(button(tr(B.leave), 'gold', onExit)); const m = el('div', 'modal'); m.append(p); root.append(m);
}
function cellsOf(c: BingoCard, g: BingoGame): number[] {
  if (g.pattern === 'line') {
    const lines: number[][] = [];
    for (let r = 0; r < 5; r++) lines.push([0, 1, 2, 3, 4].map(x => r * 5 + x));
    for (let x = 0; x < 5; x++) lines.push([0, 1, 2, 3, 4].map(r => r * 5 + x));
    lines.push([0, 6, 12, 18, 24], [4, 8, 12, 16, 20]);
    // 이미 불린 숫자로 완성된 줄 하나 (없으면 첫 줄)
    return lines.find(l => l.every(i => c[i] === 0 || c[i] > 0)) ?? lines[0];
  }
  return g.pattern === 'corners' ? [0, 4, 20, 24] : g.pattern === 'x' ? [0, 6, 12, 18, 24, 4, 8, 16, 20] : Array.from({ length: 25 }, (_, i) => i);
}

// ================================================================ 빅 식스
export interface SixHooks { status?(): string; onSpin?(info: { bets: Partial<Record<SixSpot, number>>; net: number }): void; }
const X = {
  spin: { en: 'Spin the wheel', ko: '바퀴 돌리기' }, leave: { en: 'Color up and leave', ko: '정리하고 나가기' }, clear: { en: 'Clear bets', ko: '베팅 지우기' },
  result: { en: 'The clapper stops on {s}.', ko: '딸깍이가 {s}에서 멈춘다.' }, rail: { en: 'Chips', ko: '칩' }, spins: { en: 'Spins', ko: '스핀 수' },
  logoA: { en: 'Clown', ko: '광대' }, logoB: { en: 'Big Top', ko: '빅 톱' },
};
export async function bigSixScreen(stage: HTMLElement, wallet: { cash: number }, onExit: () => void, H: SixHooks = {}) {
  stage.innerHTML = '';
  const root = el('div', 'screen bigsix'); stage.append(root);
  const wheel = el('div', 'sixwheel'); const strip = el('div', 'sixstrip'); wheel.append(strip, el('div', 'clapper'));
  const layout = el('div', 'sixlayout'); const hud = el('div', 'hud small'); const railBox = el('div', 'railchips'); const actions = el('div', 'actions low'); const msg = el('div', 'msg');
  const missionBox = el('div', 'missionbox'); missionBox.style.display = 'none';
  root.append(el('div', 'kenotitle', 'BIG SIX · $1 MIN · 54 SLOTS'), wheel, layout, hud, railBox, actions, msg, missionBox);
  const say = makeSay(msg);
  const rng = new Xoshiro128(cryptoSeed());
  let rail = await buyin(root, 1, wallet, [40, 100, 200], say);
  liveRail.get = () => rail;
  const sel = { value: 1 }; let busy = false; let last = 0;
  const bets: Partial<Record<SixSpot, number>> = {};
  const stats = { rounds: 0, handle: 0, result: 0, expected: 0 };
  const label = (s: SixSpot) => s === 'logoA' ? tr(X.logoA) : s === 'logoB' ? tr(X.logoB) : `$${s}`;
  const spotsEl = new Map<SixSpot, HTMLElement>();
  for (const s of ['1', '2', '5', '10', '20', 'logoA', 'logoB'] as SixSpot[]) {
    const b = el('div', 'sixspot s' + s); b.append(el('b', '', label(s)), el('span', '', `${SIX_PAYS[s]} : 1 · ${pct(sixEdge(s))}`));
    b.onclick = () => { if (busy || rail < sel.value) return; rail -= sel.value; bets[s] = (bets[s] ?? 0) + sel.value; sfx('chip_bet', 0.4); draw(); };
    spotsEl.set(s, b); layout.append(b);
  }
  function renderStrip(center: number) {
    strip.innerHTML = '';
    for (let k = -4; k <= 4; k++) { const s = SIX_WHEEL[(center + k + 54 * 10) % 54]; strip.append(el('div', 'slot s' + s + (k === 0 ? ' at' : ''), label(s))); }
  }
  const hist: SixSpot[] = [];
  function draw() {
    for (const [s, b] of spotsEl) { b.querySelector('.pile')?.remove(); const amt = bets[s]; if (amt) { const p = el('div', 'pile'); chipPile(p, 0, 0, amt, { size: 30 }); b.append(p); } }
    railSelector(railBox, sel, () => rail, () => !busy, draw);
    hud.innerHTML = ''; const d = el('div', '', tr(X.rail)); d.append(el('b', '', money(rail))); hud.append(d);
    if (hist.length) { const h = el('div', 'histstrip'); for (const x of hist.slice(-14)) h.append(el('span', '', label(x))); hud.append(h); }
    if (H.status) { missionBox.style.display = ''; missionBox.textContent = H.status(); }
    actions.innerHTML = '';
    const total = Object.values(bets).reduce((a, b) => a + (b ?? 0), 0);
    actions.append(button(tr(X.clear), '', () => { for (const k of Object.keys(bets) as SixSpot[]) { rail += bets[k] ?? 0; delete bets[k]; } draw(); }, !busy && total > 0),
      button(tr(X.spin), 'gold', () => void spin(), !busy && total > 0), button(tr(X.leave), 'red', leave, !busy));
  }
  async function spin() {
    busy = true; draw();
    const r = sixSpin(rng);
    const steps = fast ? 1 : 54 * 2 + ((r - last + 54) % 54);
    for (let i = 1; i <= steps; i++) { renderStrip((last + i) % 54); sfx('chip_bet', 0.08); await sleep(Math.min(160, 8 + i * i / 120)); }
    last = r; renderStrip(r);
    const s = SIX_WHEEL[r]; let net = 0;
    for (const [k, amt] of Object.entries(bets) as [SixSpot, number][]) {
      stats.handle += amt; stats.expected += amt * sixEdge(k);
      if (k === s) { net += amt * SIX_PAYS[k]; rail += amt * (SIX_PAYS[k] + 1); } else net -= amt;
    }
    stats.rounds++; stats.result += net;
    payoff(root, net);
    say(f(X.result, { s: label(s) }) + ' ' + (net >= 0 ? '+' : '−') + money(Math.abs(net)), 2400);
    hist.push(s);
    H.onSpin?.({ bets: { ...bets }, net });
    for (const k of Object.keys(bets) as SixSpot[]) delete bets[k];
    busy = false; draw();
  }
  function leave() {
    for (const k of Object.keys(bets) as SixSpot[]) { rail += bets[k] ?? 0; delete bets[k]; }
    receipt(root, {
      header: 'THE BIG TOP · BIG SIX WHEEL', rounds: stats.rounds, perHour: 100, roundsLabel: X.spins,
      handle: stats.handle, result: stats.result, expected: stats.expected, expectedNote: tr({ en: 'edge of each spot you bet', ko: '건 칸마다의 엣지' }),
      theoEdge: stats.handle ? stats.expected / stats.handle : 0.111, compRate: 0.2, theoNote: { en: 'Rated at the real edge', ko: '실제 엣지로 계산' },
    }, () => { wallet.cash += rail; onExit(); });
  }
  renderStrip(0); draw();
}

// ================================================================ 슬롯 토너먼트
const TT = {
  title: { en: 'RIVERBEND SLOT TOURNAMENT · $20 ENTRY', ko: '리버벤드 슬롯 토너먼트 · 참가비 $20' },
  rules: { en: 'Everyone gets the same 1,000 tournament credits and the same time (shortened here to 60 seconds). Each spin costs 10 credits. Highest total wins. Credits have no cash value.', ko: '모두 똑같이 토너먼트 크레딧 1,000과 같은 시간(여기선 60초로 줄임)을 받는다. 한 번에 10크레딧. 합계가 가장 높은 사람이 이긴다. 크레딧은 현금 가치가 없다.' },
  enter: { en: 'Pay {e} and sit down', ko: '{e} 내고 앉기' }, skip: { en: 'Not today', ko: '오늘은 안 할래' },
  spin: { en: 'SPIN', ko: '스핀' }, time: { en: '{s}s', ko: '{s}초' }, score: { en: 'Score {s}', ko: '점수 {s}' },
  place: { en: 'You finished #{p} of {n} with {s} points.', ko: '{n}명 중 {p}등, {s}점.' },
  prize: { en: 'Prize: {m}', ko: '상금: {m}' }, noPrize: { en: 'No prize this time.', ko: '이번엔 상금 없음.' },
  math: { en: 'Entries {in} · prizes {out} · the house keeps {keep} ({pct} of entries).', ko: '참가비 {in} · 상금 {out} · 하우스 몫 {keep} (참가비의 {pct}).' },
  done: { en: 'Back to the floor', ko: '플로어로 돌아가기' },
};
const PRIZES = [1000, 500, 300, 100, 100, 100, 100, 100, 100, 100];
export async function slotTournamentScreen(stage: HTMLElement, wallet: { cash: number }, onExit: (r: { place: number; prize: number } | null) => void, entrants = 200, fee = 20) {
  stage.innerHTML = '';
  const root = el('div', 'screen tourney'); stage.append(root);
  root.append(el('div', 'kenotitle', tr(TT.title)));
  const go = await new Promise<boolean>(res => {
    const m = el('div', 'modal'); const p = el('div', 'panel'); p.append(el('h3', '', tr(TT.title)), el('p', '', tr(TT.rules)));
    const row = el('div', 'row'); row.append(button(f(TT.enter, { e: money(fee) }), 'gold', () => { m.remove(); res(true); }, wallet.cash >= fee), button(tr(TT.skip), '', () => { m.remove(); res(false); }));
    p.append(row); m.append(p); root.append(m);
  });
  if (!go) { onExit(null); return; }
  wallet.cash -= fee;
  const rng = new Xoshiro128(cryptoSeed());
  const screen = el('div', 'tscreen'); const meter = el('div', 'tmeter'); const btn = el('button', 'btn gold huge', tr(TT.spin)) as HTMLButtonElement;
  root.append(screen, meter, btn);
  let credits = 1000, score = 0, left = fast ? 1 : 60, spins = 0;
  const show = () => { meter.textContent = `${f(TT.time, { s: left })} · ${credits} cr · ${f(TT.score, { s: score })}`; };
  btn.onclick = () => {
    if (left <= 0 || credits < 10) return;
    credits -= 10; spins++;
    const r = spinVideo(LUCKY_LANTERN, rng, 0.5); // 라인당 0.5 × 20라인 = 10크레딧
    score += r.win; score = Math.round(score * 10) / 10; screen.textContent = r.win ? `+${Math.round(r.win * 10) / 10}` : '—'; sfx(r.win ? 'chip_pot' : 'slot_spin', 0.3); show();
  };
  show();
  if (fast) { for (let i = 0; i < 100; i++) btn.click(); }
  while (left > 0) { await sleep(fast ? 1 : 1000); left--; show(); }
  btn.disabled = true;
  // 다른 참가자: 같은 기계로 60~140번 돌린 점수
  const others: number[] = [];
  for (let k = 0; k < entrants - 1; k++) { let s = 0; const n = 60 + rng.int(81); for (let i = 0; i < n && i < 100; i++) s += spinVideo(LUCKY_LANTERN, rng, 0.5).win; others.push(s); }
  const place = 1 + others.filter(s => s > score).length;
  const prize = PRIZES[place - 1] ?? 0; wallet.cash += prize;
  const inn = entrants * fee, out = PRIZES.reduce((a, b) => a + b, 0);
  const m = el('div', 'modal'); const p = el('div', 'panel');
  p.append(el('h3', '', f(TT.place, { p: place, n: entrants, s: score })), el('p', '', prize ? f(TT.prize, { m: money(prize) }) : tr(TT.noPrize)),
    el('p', '', f(TT.math, { in: money(inn), out: money(out), keep: money(inn - out), pct: Math.round((inn - out) / inn * 100) + '%' })));
  if (place === 1) void cutin(root, 'jackpot');
  p.append(button(tr(TT.done), 'gold', () => onExit({ place, prize }))); m.append(p); root.append(m);
}
