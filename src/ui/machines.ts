// 기계 3종: 잭스 오어 베터 9/6 (25센트), 클래식 3릴 $1, 럭키 랜턴 페니 20라인.
// 실제 기계처럼 지폐를 넣어 크레딧으로 바꾸고, 캐시아웃하면 티켓이 나온다 (TITO).
import { Card, cardStr, Shoe } from '../core/cards';
import { Xoshiro128, cryptoSeed } from '../core/rng';
import { CLASSIC_BARS, ClassicSym, LanternSym, LINES, LUCKY_LANTERN, spinClassic, spinVideo, classicRtp, videoRtp } from '../games/slots';
import { DW_FULL, DW_ILLINOIS, DwHand, evalDeuces, evalJob, JOB_85, JOB_96, VpHand, VpOptimizer } from '../games/videopoker';
import ART from '../story/art_manifest.json';
import { el, sleep } from './dom';
import { money } from './i18n';
import { sfx } from './sound';
import { button, coachMode, cutin, L, receipt, tr, liveRail } from './tablekit';
import { burst, payoff, reelStops } from './juice';

const MANIFEST = ART as Record<string, string>;
/** 그림 파일이 실제로 있는지 한 번만 확인한다. 없으면 글자 자리표시를 쓴다 (매 스핀 404를 내지 않게) */
const HAVE = new Map<string, boolean>();
function probe(src: string | undefined): Promise<void> {
  if (!src || HAVE.has(src)) return Promise.resolve();
  return new Promise(res => { const i = new Image(); i.onload = () => { HAVE.set(src, true); res(); }; i.onerror = () => { HAVE.set(src, false); res(); }; i.src = src; });
}
const artOrText = (d: HTMLElement, src: string | undefined, text: string) => {
  if (src && HAVE.get(src)) { const img = el('img') as HTMLImageElement; img.src = src; d.append(img); } else d.textContent = text;
};
const f = (x: L, v: Record<string, string | number> = {}) => tr(x).replace(/\{(\w+)\}/g, (_, k) => String(v[k]));
const S = {
  insert: { en: 'Insert a bill', ko: '지폐 넣기' }, insertBody: { en: 'The machine turns your bill into credits. When you cash out, it prints a ticket you take to a kiosk or the cage.', ko: '기계가 지폐를 크레딧으로 바꿉니다. 캐시아웃하면 티켓이 나오고, 키오스크나 케이지에서 현금으로 바꿉니다.' },
  wallet: { en: 'Cash in your wallet: {w}', ko: '지갑의 현금: {w}' }, bill: { en: 'Insert {a}', ko: '{a} 넣기' },
  credits: { en: 'CREDITS', ko: '크레딧' }, bet: { en: 'BET', ko: '베팅' }, win: { en: 'WIN', ko: '당첨' },
  betOne: { en: 'Bet one', ko: '한 개씩' }, betMax: { en: 'Bet max', ko: '최대 베팅' }, deal: { en: 'Deal', ko: '딜' }, draw: { en: 'Draw', ko: '드로' },
  spin: { en: 'Spin', ko: '스핀' }, cashOut: { en: 'Cash out', ko: '캐시아웃' }, held: { en: 'HELD', ko: '홀드' },
  ticket: { en: 'Ticket printed: {a}. Take it to a kiosk or the cage.', ko: '티켓 출력: {a}. 키오스크나 케이지에서 바꾸세요.' },
  notEnough: { en: 'Not enough credits.', ko: '크레딧이 모자랍니다.' },
  building: { en: 'Nina is checking every possible draw… (one moment)', ko: '니나가 모든 드로 경우를 계산하는 중… (잠시만)' },
  coach: { en: 'Nina’s coaching', ko: '니나의 코칭' },
  best: { en: 'Best hold: {h} (expected {ev} coins per coin bet)', ko: '최선의 홀드: {h} (코인 1개당 기대 {ev}코인)' },
  yourHold: { en: 'Your hold returns {ev}. Cost of the difference: {c} coins.', ko: '당신의 홀드 기대값 {ev}. 차이로 잃은 값: {c}코인.' },
  nothingHeld: { en: 'nothing (draw five)', ko: '없음 (다섯 장 모두 바꿈)' },
  maxCoins: { en: 'Play 5 coins: a royal flush pays 4,000 coins at max coins, but only 250 per coin with fewer.', ko: '코인 5개를 거세요: 로열 플러시는 최대 베팅일 때만 4,000코인, 그보다 적으면 코인당 250입니다.' },
  vpTitle: { en: 'JACKS OR BETTER · 9/6 · 25¢', ko: '잭스 오어 베터 · 9/6 · 25센트' },
  vpNote: { en: 'Full house pays 9, flush pays 6: that is the “9/6” to look for. Return 99.54% with perfect play.', ko: '풀하우스 9, 플러시 6: 찾아야 할 “9/6”이다. 완벽하게 치면 환수율 99.54%.' },
  classicTitle: { en: 'CLASSIC BARS · $1', ko: '클래식 바 · $1' },
  classicNote: { en: 'Return {r}% on 1–2 coins, a little more on 3 (the top award jumps to 2500). Most spins are blanks: big reels of nothing make the 7s rare. If you play a machine like this, play max coins or a smaller denomination.', ko: '1~2코인 환수율 {r}%, 3코인은 조금 더 (최고 당첨이 2500으로 뛴다). 대부분 빈칸이 나온다: 빈칸이 많은 릴이 7을 드물게 만든다. 이런 기계를 친다면 최대 코인이나 더 낮은 단위로.' },
  lanternTitle: { en: 'LUCKY LANTERN · 1¢ · 20 LINES', ko: '럭키 랜턴 · 1센트 · 20라인' },
  lanternNote: { en: 'Return {r}%. Many “wins” pay back less than the bet: lights and music, still a loss.', ko: '환수율 {r}%. 많은 “당첨”이 베팅보다 적게 돌려준다: 불빛과 음악이 나와도 손해다.' },
  linesBet: { en: '{c}¢ per line × 20 = {t}', ko: '라인당 {c}센트 × 20 = {t}' },
  lossDisguised: { en: 'Win {w} on a {b} bet: a loss dressed up as a win.', ko: '{b}를 걸고 {w} 당첨: 이긴 척하는 손해.' },
  hands: { en: 'Hands', ko: '판 수' }, spins: { en: 'Spins', ko: '스핀 수' },
  theoNote: { en: 'Machines are rated at their real hold', ko: '기계는 실제 보유율로 계산' },
};

interface MachineCtx { stage: HTMLElement; wallet: { cash: number }; onExit: () => void; }

/** 공통 캐비닛: 위 제목, 가운데 화면, 아래 미터와 버튼 */
function cabinet(ctx: MachineCtx, title: string, note: string) {
  ctx.stage.innerHTML = '';
  const root = el('div', 'screen machine'); ctx.stage.append(root);
  const cab = el('div', 'cabinet'); root.append(cab);
  cab.append(el('div', 'topper', title));
  const screen = el('div', 'mscreen'); cab.append(screen);
  const meters = el('div', 'meters'); cab.append(meters);
  const controls = el('div', 'controls'); cab.append(controls);
  const side = el('div', 'mside'); root.append(side);
  side.append(el('h4', '', tr(S.coach)), el('div', 'mnote', note));
  const coach = el('div', 'mcoach'); side.append(coach);
  const msg = el('div', 'msg'); root.append(msg);
  return { root, cab, screen, meters, controls, coach, msg };
}

function insertBill(root: HTMLElement, wallet: { cash: number }): Promise<number> {
  return new Promise(resolve => {
    const m = el('div', 'modal'); const p = el('div', 'panel');
    p.append(el('h3', '', tr(S.insert)), el('p', '', tr(S.insertBody)), el('p', '', f(S.wallet, { w: money(wallet.cash) })));
    const row = el('div', 'row');
    const all = Math.floor(wallet.cash);
    const bills = all > 0 && all < 20 ? [all, 20, 50, 100] : [20, 50, 100];
    for (const a of bills) row.append(button(f(S.bill, { a: money(a) }), a === 20 ? 'gold' : '', () => { wallet.cash -= a; m.remove(); sfx('bill_count'); resolve(a); }, wallet.cash >= a));
    p.append(row); m.append(p); root.append(m);
  });
}

function meterRow(meters: HTMLElement, cells: [string, string][]) {
  meters.innerHTML = '';
  for (const [k, v] of cells) { const d = el('div', 'meter'); d.append(el('span', '', k), el('b', '', v)); meters.append(d); }
}

// ---------------------------------------------------------------- 잭스 오어 베터
const HAND_NAMES: Record<VpHand, L> = {
  royal: { en: 'Royal flush', ko: '로열 플러시' }, straightFlush: { en: 'Straight flush', ko: '스트레이트 플러시' }, quads: { en: 'Four of a kind', ko: '포카드' },
  fullHouse: { en: 'Full house', ko: '풀하우스' }, flush: { en: 'Flush', ko: '플러시' }, straight: { en: 'Straight', ko: '스트레이트' },
  trips: { en: 'Three of a kind', ko: '트리플' }, twoPair: { en: 'Two pair', ko: '투페어' }, jacksOrBetter: { en: 'Jacks or better', ko: '잭스 오어 베터' }, nothing: { en: '', ko: '' },
};
const DW_NAMES: Record<DwHand, L> = {
  naturalRoyal: { en: 'Natural royal', ko: '내추럴 로열' }, fourDeuces: { en: 'Four deuces', ko: '2 네 장' }, wildRoyal: { en: 'Wild royal', ko: '와일드 로열' },
  fiveKind: { en: 'Five of a kind', ko: '파이브 카드' }, straightFlush: { en: 'Straight flush', ko: '스트레이트 플러시' }, quads: { en: 'Four of a kind', ko: '포카드' },
  fullHouse: { en: 'Full house', ko: '풀하우스' }, flush: { en: 'Flush', ko: '플러시' }, straight: { en: 'Straight', ko: '스트레이트' }, trips: { en: 'Three of a kind', ko: '트리플' }, nothing: { en: '', ko: '' },
};
const GAMES = {
  job: { evaluate: evalJob as (c: Card[]) => string, names: HAND_NAMES as Record<string, L>, royal: 'royal', order: ['royal', 'straightFlush', 'quads', 'fullHouse', 'flush', 'straight', 'trips', 'twoPair', 'jacksOrBetter'] },
  deuces: { evaluate: evalDeuces as (c: Card[]) => string, names: DW_NAMES as Record<string, L>, royal: 'naturalRoyal', order: ['naturalRoyal', 'fourDeuces', 'wildRoyal', 'fiveKind', 'straightFlush', 'quads', 'fullHouse', 'flush', 'straight', 'trips'] },
};
const OPTS = new Map<Record<string, number>, VpOptimizer>();
/** 5코인 미만에서는 로열이 코인당 250: 홀드 계산도 그 배당표로 (같은 배당표 객체마다 한 번만 만든다) */
const LOW_PT = new Map<Record<string, number>, Record<string, number>>();
/** 미국 세법: 슬롯·비디오 포커 한 번의 당첨이 $2,000 이상이면 핸드페이와 W-2G (2026년 1월 1일부터, 그 전엔 $1,200) */
export const HAND_PAY = 2000;
export function handPay(root: HTMLElement, dollars: number, game: L = { en: 'The machine locks up and the candle on top flashes.', ko: '기계가 잠기고 위의 캔들이 깜박인다.' }): Promise<void> {
  return new Promise(resolve => {
    sfx('win_big');
    const m = el('div', 'modal'); const p = el('div', 'panel');
    p.append(el('h3', '', tr({ en: `Hand pay · ${money(dollars)}`, ko: `핸드페이 · ${money(dollars)}` })),
      el('p', '', tr(game) + ' ' + tr({ en: 'A win of $2,000 or more on one spin or hand (on keno, after subtracting the ticket price) is paid by hand and reported on a W-2G.', ko: '한 번의 스핀이나 판에서 $2,000 이상(키노는 티켓값을 뺀 금액)이면 손으로 지급하고 W-2G로 보고한다.' })),
      el('p', '', tr({ en: 'An attendant and a supervisor arrive, check your photo ID and Social Security number, and fill in IRS Form W-2G. You sign it and get a copy. With your SSN nothing is withheld; the win goes on your tax return. Losses offset it only if you itemize and keep records, and from 2026 only 90% of your losses count.', ko: '직원과 감독자가 와서 사진 신분증과 사회보장번호를 확인하고 IRS 양식 W-2G를 작성한다. 서명하고 사본을 받는다. 사회보장번호를 주면 원천징수는 없다. 당첨은 세금 신고에 들어간다. 손실은 항목별 공제를 하고 기록을 남겼을 때만 상계되고, 2026년부터는 손실의 90%만 인정된다.' })),
      el('p', 'freenote', tr({ en: 'The cash is counted out to you in front of the machine. A tip for the attendant is customary, never required.', ko: '현금은 기계 앞에서 세어 준다. 직원 팁은 관례일 뿐, 의무는 아니다.' })));
    const b = button(tr({ en: 'Sign the W-2G and take the cash', ko: 'W-2G에 서명하고 현금 받기' }), 'gold', () => { m.remove(); sfx('cash_register'); resolve(); });
    p.append(b); m.append(p); root.append(m);
  });
}
export interface VpVenue { title: L; note: L; header: string; paytable: Record<string, number>; denom: number; edge: number; game?: keyof typeof GAMES; }
/** 장 미션용 갈고리: 손마다 홀드 실수 비용(코인 1개당 기대값 차이)을 알려 준다 */
export interface VpHooks { status?(): string; onHand?(info: { cost: number; best: number; coins: number }): void; }
export const SILVER_LANTERN_VP: VpVenue = {
  title: S.vpTitle, note: S.vpNote, header: 'SILVER LANTERN BAR · JACKS OR BETTER 9/6 · 25¢', paytable: JOB_96, denom: 0.25, edge: 0.0046,
};
export const AURELIAN_VP: VpVenue = {
  title: { en: 'JACKS OR BETTER · 8/5 · $1', ko: '잭스 오어 베터 · 8/5 · $1' },
  note: { en: 'Full house 8, flush 5: the “8/5” version. Return 97.30% with perfect play, 2.2 points worse than 9/6. Same game, different sticker.', ko: '풀하우스 8, 플러시 5: “8/5” 버전. 완벽하게 쳐도 환수율 97.30%, 9/6보다 2.2%p 낮다. 같은 게임, 다른 스티커.' },
  header: 'THE AURELIAN · JACKS OR BETTER 8/5 · $1', paytable: JOB_85, denom: 1, edge: 0.0270,
};

export const DESERT_STAR_DW: VpVenue = {
  title: { en: 'DEUCES WILD · FULL PAY · 25¢', ko: '듀스 와일드 · 풀페이 · 25센트' },
  note: { en: 'All four 2s are wild. 25-15-9-5-3-2-2-1: 100.76% with perfect play. Never throw away a deuce; a pair pays nothing.', ko: '2 네 장이 와일드. 25-15-9-5-3-2-2-1: 완벽하게 치면 100.76%. 2는 절대 버리지 말 것. 원 페어는 안 준다.' },
  header: 'DESERT STAR BAR · DEUCES WILD 25-15-9-5-3 · 25¢', paytable: DW_FULL, denom: 0.25, edge: -0.0076, game: 'deuces',
};
export const DESERT_STAR_JOB: VpVenue = { ...SILVER_LANTERN_VP, header: 'DESERT STAR · JACKS OR BETTER 9/6 · 25¢' };
export const BIG_TOP_DW: VpVenue = {
  title: { en: 'DEUCES WILD · 25-15-9-4-4-3 · $1', ko: '듀스 와일드 · 25-15-9-4-4-3 · $1' },
  note: { en: 'Looks like Deuces, plays like Deuces, pays 98.91%: four of a kind dropped from 5 to 4. Read the glass.', ko: '듀스처럼 보이고 듀스처럼 치지만 98.91%: 포카드가 5에서 4로 줄었다. 유리판을 읽자.' },
  header: 'THE BIG TOP · DEUCES WILD 25-15-9-4-4-3 · $1', paytable: DW_ILLINOIS, denom: 1, edge: 0.0109, game: 'deuces',
};

export async function videoPokerScreen(stage: HTMLElement, wallet: { cash: number }, onExit: () => void, V: VpVenue = SILVER_LANTERN_VP, H: VpHooks = {}) {
  const DENOM = V.denom, PT = V.paytable, G = GAMES[V.game ?? 'job'];
  const ui = cabinet({ stage, wallet, onExit }, tr(V.title), tr(V.note) + ' ' + tr(S.maxCoins));
  // 페이테이블
  const pt = el('table', 'paytable'); ui.screen.append(pt);
  for (const h of G.order) {
    const tr2 = el('tr'); tr2.dataset.h = h; tr2.append(el('td', '', tr(G.names[h])));
    for (let c = 1; c <= 5; c++) tr2.append(el('td', '', String(h === G.royal ? (c === 5 ? 4000 : 250 * c) : PT[h] * c)));
    pt.append(tr2);
  }
  const cardsRow = el('div', 'vpcards'); ui.screen.append(cardsRow);
  const rng = new Xoshiro128(cryptoSeed());
  let credits = Math.round((await insertBill(ui.root, wallet)) / DENOM);
  liveRail.get = () => credits * DENOM;
  let coins = 5, win = 0, phase: 'bet' | 'held' = 'bet';
  let hand: Card[] = []; const held = [false, false, false, false, false];
  let shoe = new Shoe(1, 1, rng);
  const stats = { rounds: 0, handle: 0, result: 0, expected: 0, miss: 0 };
  if (!OPTS.has(PT)) { ui.msg.textContent = tr(S.building); ui.msg.classList.add('show'); await sleep(50); OPTS.set(PT, new VpOptimizer(PT, G.evaluate)); ui.msg.classList.remove('show'); }
  const OPT = OPTS.get(PT)!;
  async function optFor(c: number): Promise<VpOptimizer> {
    if (c === 5) return OPT;
    let low = LOW_PT.get(PT); if (!low) { low = { ...PT, [G.royal]: 250 }; LOW_PT.set(PT, low); }
    let o = OPTS.get(low); if (!o) { ui.msg.textContent = tr(S.building); ui.msg.classList.add('show'); await sleep(50); o = new VpOptimizer(low, G.evaluate); OPTS.set(low, o); ui.msg.classList.remove('show'); }
    return o;
  }

  function drawCards() {
    cardsRow.innerHTML = '';
    hand.forEach((c, i) => {
      const box = el('div', 'vpcard' + (held[i] ? ' held' : ''));
      const img = el('img') as HTMLImageElement; img.src = `assets/cards/card_${cardStr(c)}.svg`; box.append(img, el('div', 'heldtag', held[i] ? tr(S.held) : ''));
      box.onclick = () => { if (phase !== 'held') return; held[i] = !held[i]; sfx('ui_click', 0.4); drawCards(); };
      cardsRow.append(box);
    });
    if (!hand.length) for (let i = 0; i < 5; i++) { const b = el('div', 'vpcard'); const img = el('img') as HTMLImageElement; img.src = 'assets/cards/back_default.svg'; b.append(img); cardsRow.append(b); }
  }
  function draw() {
    meterRow(ui.meters, [[tr(S.credits), String(credits)], [tr(S.bet), String(coins)], [tr(S.win), String(win)]]);
    pt.querySelectorAll('td').forEach(td => td.classList.remove('col'));
    pt.querySelectorAll('tr').forEach(r => r.children[coins]?.classList.add('col'));
    ui.controls.innerHTML = '';
    ui.controls.append(
      button(tr(S.betOne), '', () => { coins = coins % 5 + 1; draw(); }, phase === 'bet'),
      button(tr(S.betMax), '', () => { coins = 5; draw(); }, phase === 'bet'),
      button(phase === 'bet' ? tr(S.deal) : tr(S.draw), 'gold', () => void (phase === 'bet' ? deal() : drawPhase())),
      button(tr(S.cashOut), 'red', () => cashOut(), phase === 'bet'),
    );
  }
  let holdBestText = '';
  async function deal() {
    if (credits < coins) { say(tr(S.notEnough)); return; }
    credits -= coins; win = 0; stats.handle += coins * DENOM; stats.rounds++;
    shoe = new Shoe(1, 1, rng); hand = [0, 1, 2, 3, 4].map(() => shoe.draw()); held.fill(false);
    phase = 'held'; sfx('card_deal'); drawCards(); draw();
    const O = await optFor(coins);
    const best = O.best(hand);
    ui.coach.innerHTML = '';
    if (coachMode.after) ui.coach.append(el('div', '', tr({ en: 'Pick your holds. The coach reviews them after the draw.', ko: '홀드는 내가 고른다. 코치는 드로 뒤에 돌아본다.' })));
    else ui.coach.append(el('div', '', f(S.best, { h: holdText(best.mask), ev: best.ev.toFixed(3) })));
    holdBestText = holdText(best.mask);
  }
  function holdText(mask: number) {
    const parts = hand.filter((_, i) => mask >> i & 1).map(c => cardStr(c).replace('T', '10'));
    return parts.length ? parts.join(' ') : tr(S.nothingHeld);
  }
  async function drawPhase() {
    const mask = held.reduce((m, h, i) => m | (h ? 1 << i : 0), 0);
    const evs = (await optFor(coins)).holdEvs(hand); const best = Math.max(...evs);
    const cost = best - evs[mask];
    stats.expected += coins * DENOM * (1 - evs[mask]); // 이번 손의 실제 기대 손실 (전략 실수 포함)
    stats.miss += cost * coins * DENOM;
    for (let i = 0; i < 5; i++) if (!held[i]) hand[i] = shoe.draw();
    sfx('card_flip');
    const h = G.evaluate(hand);
    const pay = h === G.royal ? (coins === 5 ? 4000 : 250 * coins) : (PT[h] ?? 0) * coins;
    H.onHand?.({ cost, best, coins });
    win = pay; stats.result += (pay - coins) * DENOM;
    if (pay * DENOM >= HAND_PAY) { drawCards(); await handPay(ui.root, pay * DENOM); wallet.cash += pay * DENOM; } else credits += pay;
    phase = 'bet'; held.fill(false); drawCards(); draw();
    pt.querySelectorAll('tr').forEach(r => r.classList.toggle('hit', (r as HTMLElement).dataset.h === h));
    payoff(ui.root, (pay - coins) * DENOM, { bet: coins * DENOM, quiet: true, noChips: true, x: 0.42, y: 0.45 });
    if (coachMode.after) { ui.coach.innerHTML = ''; ui.coach.append(el('div', '', f(S.best, { h: holdBestText, ev: best.toFixed(3) }))); }
    ui.coach.append(el('div', cost > 1e-9 ? 'bad' : 'good', cost > 1e-9 ? f(S.yourHold, { ev: evs[mask].toFixed(3), c: cost.toFixed(3) }) : '✓'));
    if (pay) say(`${tr(G.names[h])}: ${pay}`, 1600);
    if (h === G.royal) void cutin(stage, 'royal');
    if (H.status) ui.coach.append(el('div', 'mission', H.status()));
  }
  function cashOut() {
    const amt = credits * DENOM; credits = 0; draw();
    say(f(S.ticket, { a: money(amt) }), 2500); sfx('cash_register');
    receipt(ui.root, {
      header: V.header,
      rounds: stats.rounds, perHour: 600, roundsLabel: S.hands,
      handle: stats.handle, result: stats.result, expected: stats.expected,
      expectedNote: tr({ en: `${(V.edge * 100).toFixed(2)}% with perfect play, plus ${money(Math.round(stats.miss * 100) / 100)} from imperfect holds`, ko: `완벽하게 치면 ${(V.edge * 100).toFixed(2)}%, 더하기 홀드 실수 ${money(Math.round(stats.miss * 100) / 100)}` }),
      theoEdge: Math.max(V.edge, 0.005), compRate: 0.2, theoNote: S.theoNote, cashLabel: tr({ en: 'Take your ticket to the cage', ko: '티켓을 케이지로 가져가기' }), machine: true, // 손님 쪽 엣지인 기계도 클럽은 최소 0.5%로 적립
    }, () => { wallet.cash += amt; onExit(); });
  }
  const say = (s: string, ms = 1800) => { ui.msg.textContent = s; ui.msg.classList.add('show'); setTimeout(() => ui.msg.classList.remove('show'), ms); };
  drawCards(); draw();
}

// ---------------------------------------------------------------- 클래식 3릴
const CLASSIC_ART: Record<Exclude<ClassicSym, 'BLANK'>, string> = { BAR1: '01', BAR2: '02', BAR3: '03', R7: '04', CHERRY: '05', B7: '06' };
function classicSymbol(s: ClassicSym): HTMLElement {
  const d = el('div', 'sym classic ' + s.toLowerCase());
  if (s === 'BLANK') return d;
  artOrText(d, MANIFEST[`SL-classic_bars-${CLASSIC_ART[s]}`], { R7: '7', B7: '7', BAR3: 'BAR\nBAR\nBAR', BAR2: 'BAR\nBAR', BAR1: 'BAR', CHERRY: 'CHERRY' }[s]);
  return d;
}

export async function classicSlotScreen(stage: HTMLElement, wallet: { cash: number }, onExit: () => void) {
  const rtp = classicRtp(CLASSIC_BARS);
  await Promise.all(Object.values(CLASSIC_ART).map(n => probe(MANIFEST[`SL-classic_bars-${n}`])));
  const ui = cabinet({ stage, wallet, onExit }, tr(S.classicTitle), f(S.classicNote, { r: (rtp * 100).toFixed(1) }));
  const pay = el('div', 'classicpay'); ui.screen.append(pay);
  pay.append(el('span', 'top', tr({ en: '7 7 7 (red)  200 · 400 · 2500 at 3 coins', ko: '7 7 7 (빨강)  200 · 400 · 3코인이면 2500' })));
  for (const [k, v] of [['7 7 7 (blue)', 100], ['any 7 7 7', 25], ['BAR3 ×3', 40], ['BAR2 ×3', 20], ['BAR ×3', 10], ['any BAR ×3', 5], ['CHERRY ×3', 20], ['CHERRY ×2', 5], ['CHERRY ×1', 2]] as [string, number][]) pay.append(el('span', '', `${k}  ${v}`));
  const reels = el('div', 'reels classic3'); ui.screen.append(reels);
  const rng = new Xoshiro128(cryptoSeed());
  let credits = await insertBill(ui.root, wallet); let coins = 1, win = 0; let busy = false;
  liveRail.get = () => credits;
  const stats = { rounds: 0, handle: 0, result: 0 };
  let last: ClassicSym[] = ['BLANK', 'BLANK', 'BLANK'];
  const show = (s: ClassicSym[]) => { reels.innerHTML = ''; for (const x of s) { const r = el('div', 'reel'); r.append(classicSymbol(x)); reels.append(r); } reels.append(el('div', 'payline')); };
  function draw() {
    meterRow(ui.meters, [[tr(S.credits), String(credits)], [tr(S.bet), String(coins)], [tr(S.win), String(win)]]);
    ui.controls.innerHTML = '';
    ui.controls.append(
      button(tr(S.betOne), '', () => { coins = coins % 3 + 1; draw(); }, !busy),
      button(tr(S.spin), 'gold', () => void spin(), !busy),
      button(tr(S.cashOut), 'red', () => cashOut(), !busy),
    );
  }
  async function spin() {
    if (credits < coins) { say(tr(S.notEnough)); return; }
    busy = true; credits -= coins; win = 0; stats.rounds++; stats.handle += coins; draw();
    const res = spinClassic(CLASSIC_BARS, rng);
    sfx('slot_spin', 0.45);
    for (let k = 0; k < 8; k++) { show(last.map(() => (['R7', 'B7', 'BAR3', 'BAR2', 'BAR1', 'CHERRY', 'BLANK'] as ClassicSym[])[rng.int(7)])); await sleep(60); }
    last = res.symbols; show(last);
    // 최대 코인 보너스: 빨강 7 세 개는 3코인일 때만 2500 (1코인 200, 2코인 400). 그래서 이 기계는 3코인이 조금 낫다
    const top = res.symbols.every(x => x === 'R7');
    win = top && coins === 3 ? 2500 : res.win * coins; stats.result += win - coins;
    if (win >= HAND_PAY) { show(last); await handPay(ui.root, win); wallet.cash += win; } else credits += win;
    if (top && coins < 3) say(tr({ en: 'Three red sevens on fewer than 3 coins: 2500 was on the table.', ko: '3코인 미만의 빨강 7 세 개: 2500이 걸려 있었다.' }), 2600);
    if (win >= coins * 50) void cutin(stage, 'jackpot');
    reelStops(reels, '.reel');
    payoff(ui.root, win - coins, { bet: coins, quiet: true, noChips: true, x: 0.42, y: 0.45 });
    if (win) say(`${tr(S.win)} ${win}`);
    busy = false; draw();
  }
  function cashOut() {
    const amt = credits; credits = 0; draw();
    receipt(ui.root, {
      header: 'SILVER LANTERN · CLASSIC BARS $1',
      rounds: stats.rounds, perHour: 500, roundsLabel: S.spins,
      handle: stats.handle, result: stats.result, expected: stats.handle * (1 - rtp),
      expectedNote: tr({ en: `Machine hold ${((1 - rtp) * 100).toFixed(2)}% of every dollar played`, ko: `기계 보유율: 건 돈의 ${((1 - rtp) * 100).toFixed(2)}%` }),
      theoEdge: 1 - rtp, compRate: 0.2, theoNote: S.theoNote, cashLabel: tr({ en: 'Take your ticket to the cage', ko: '티켓을 케이지로 가져가기' }), machine: true,
    }, () => { wallet.cash += amt; onExit(); });
    say(f(S.ticket, { a: money(amt) }), 2500);
  }
  const say = (s: string, ms = 1800) => { ui.msg.textContent = s; ui.msg.classList.add('show'); setTimeout(() => ui.msg.classList.remove('show'), ms); };
  show(last); draw();
}

// ---------------------------------------------------------------- 럭키 랜턴
const LANTERN_ART: Record<LanternSym, string> = { LANTERN: '01', WILD: '02', COIN: '03', CAT: '04', CLOVER: '05', HORSESHOE: '06', SCATTER: '07', RUBY: '08', EMERALD: '09', SAPPHIRE: '10', BELL: '11', DICE: '12' };
const LANTERN_LABEL: Record<LanternSym, string> = { LANTERN: 'LANTERN', WILD: 'WILD', COIN: 'COIN', CAT: 'CAT', CLOVER: 'CLOVER', HORSESHOE: 'SHOE', SCATTER: 'BONUS', RUBY: 'RUBY', EMERALD: 'EMERALD', SAPPHIRE: 'SAPPHIRE', BELL: 'BELL', DICE: 'DICE' };
function lanternSymbol(s: LanternSym): HTMLElement {
  const d = el('div', 'sym lantern ' + s.toLowerCase());
  artOrText(d, MANIFEST[`SL-lucky_lantern-${LANTERN_ART[s]}`], LANTERN_LABEL[s]);
  return d;
}

export interface SlotHooks { status?(): string; onSpin?(info: { win: number; bet: number }): void;
  /** 미션용 추가 버튼 (예: “가짜 당첨!”) */
  extra?: { label: L; on: () => string | void };
  /** 진짜 기계처럼 손실 위장 당첨도 축하한다 (미션: 직접 알아보기) */
  honestOff?: boolean; }
export async function lanternSlotScreen(stage: HTMLElement, wallet: { cash: number }, onExit: () => void, H: SlotHooks = {}) {
  const { rtp } = videoRtp(LUCKY_LANTERN);
  await Promise.all(Object.values(LANTERN_ART).map(n => probe(MANIFEST[`SL-lucky_lantern-${n}`])));
  const ui = cabinet({ stage, wallet, onExit }, tr(S.lanternTitle), f(S.lanternNote, { r: (rtp * 100).toFixed(1) }));
  const grid = el('div', 'reels lantern5'); ui.screen.append(grid);
  const lines = el('div', 'lineinfo'); ui.screen.append(lines);
  const rng = new Xoshiro128(cryptoSeed());
  let cents = (await insertBill(ui.root, wallet)) * 100; let perLine = 1, win = 0; let busy = false;
  liveRail.get = () => cents / 100;
  const stats = { rounds: 0, handle: 0, result: 0, hits: 0, ldw: 0 };
  const total = () => perLine * 20;
  function show(w: LanternSym[][], hitCells: Set<string> = new Set()) {
    grid.innerHTML = '';
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) { const cell = el('div', 'cell' + (hitCells.has(`${c},${r}`) ? ' hit' : '')); cell.append(lanternSymbol(w[c][r])); grid.append(cell); }
  }
  function draw() {
    meterRow(ui.meters, [[tr(S.credits), String(cents)], [tr(S.bet), String(total())], [tr(S.win), String(win)]]);
    lines.textContent = f(S.linesBet, { c: perLine, t: money(total() / 100) });
    ui.controls.innerHTML = '';
    ui.controls.append(
      button(tr(S.betOne), '', () => { perLine = perLine % 5 + 1; draw(); }, !busy),
      button(tr(S.spin), 'gold', () => void spin(), !busy),
      button(tr(S.cashOut), 'red', () => cashOut(), !busy),
    );
    if (H.extra) ui.controls.append(button(tr(H.extra.label), 'hint', () => { const m = H.extra!.on(); if (m) say(m, 1600); if (H.status) { ui.coach.querySelector('.mission')?.remove(); ui.coach.append(el('div', 'mission', H.status())); } }, !busy && stats.rounds > 0));
  }
  async function spin() {
    if (cents < total()) { say(tr(S.notEnough)); return; }
    busy = true; cents -= total(); win = 0; stats.rounds++; stats.handle += total() / 100; ui.msg.classList.remove('show'); draw();
    const res = spinVideo(LUCKY_LANTERN, rng, perLine);
    sfx('slot_spin', 0.45);
    for (let k = 0; k < 6; k++) { const rnd = res.window.map(col => col.map(() => (Object.keys(LANTERN_ART) as LanternSym[])[rng.int(12)])); show(rnd); await sleep(70); }
    const cells = new Set<string>();
    for (const lw of res.lineWins) LINES[lw.line].forEach((row, reel) => cells.add(`${reel},${row}`));
    show(res.window, cells);
    win = res.win; cents += win; stats.result += (win - total()) / 100;
    if (win >= total() * 50) void cutin(stage, 'jackpot');
    reelStops(grid, '.cell', 5);
    if (win > 0) stats.hits++;
    const fake = win > 0 && win < total();
    if (fake && H.honestOff) { sfx('win_small'); burst(ui.root, 10, 0.42, 0.45); }
    else payoff(ui.root, (win - total()) / 100, { bet: total() / 100, quiet: true, noChips: true, x: 0.42, y: 0.45 });
    H.onSpin?.({ win, bet: total() });
    if (H.status) { ui.coach.querySelector('.mission')?.remove(); ui.coach.append(el('div', 'mission', H.status())); }
    if (fake && H.honestOff) { stats.ldw++; say(`${tr(S.win)} ${money(win / 100)}!`, 1600); }
    else if (fake) { stats.ldw++; say(f(S.lossDisguised, { w: money(win / 100), b: money(total() / 100) }), 2000); }
    else if (win > 0) say(`${tr(S.win)} ${money(win / 100)}`, 1600);
    busy = false; draw();
  }
  function cashOut() {
    const amt = cents / 100; cents = 0; draw();
    receipt(ui.root, {
      header: 'SILVER LANTERN · LUCKY LANTERN 1¢ · 20 LINES',
      rounds: stats.rounds, perHour: 500, roundsLabel: S.spins,
      handle: stats.handle, result: stats.result, expected: stats.handle * (1 - rtp),
      expectedNote: tr({ en: `Machine hold ${((1 - rtp) * 100).toFixed(2)}%. ${stats.ldw} of your ${stats.hits} “wins” paid less than the bet.`, ko: `기계 보유율 ${((1 - rtp) * 100).toFixed(2)}%. “당첨” ${stats.hits}번 중 ${stats.ldw}번은 베팅보다 적게 받았다.` }),
      theoEdge: 1 - rtp, compRate: 0.2, theoNote: S.theoNote, cashLabel: tr({ en: 'Take your ticket to the cage', ko: '티켓을 케이지로 가져가기' }), machine: true,
    }, () => { wallet.cash += amt; onExit(); });
  }
  const say = (s: string, ms = 1800) => { ui.msg.textContent = s; ui.msg.classList.add('show'); setTimeout(() => ui.msg.classList.remove('show'), ms); };
  show([0, 1, 2, 3, 4].map(() => ['RUBY', 'EMERALD', 'SAPPHIRE'] as LanternSym[])); draw();
}
