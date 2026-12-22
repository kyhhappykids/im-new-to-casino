// 4부 게임 화면: 파라다이스 블랙잭 3종(설정만), 쓰리 카드 포커, 얼티밋 텍사스 홀덤, 파이고우 포커.
import { Card, cardStr } from '../core/cards';
import { Xoshiro128, cryptoSeed, shuffle } from '../core/rng';
import { FREEBET_RULES, POOL_RULES, SPANISH21_RULES } from '../games/blackjack';
import { allHands3, ANTE_BONUS, cat3, dealerQualifies, PairPlusTable, pairPlusEdge, PP_COMMON, score3, settle3, shouldPlay, TC_NAMES } from '../games/threecard';
import { flopRaise, handName, preflopRaise, riverEv, score7, settleUth, UthHand } from '../games/uth';
import { houseWay, isJoker, JOKER, newDeck53, Setting, settlePg, valid } from '../games/paigow';
import type { BjVenue } from './blackjack';
import { el, fast, sleep } from './dom';
import { lang, money } from './i18n';
import { sfx } from './sound';
import { button, buyin, chipPile, coachMode, L, makeSay, railSelector, receipt, tr, liveRail } from './tablekit';
import { payoff } from './juice';

const T = (en: string, ko: string): L => ({ en, ko });
const f = (x: L, v: Record<string, string | number> = {}) => tr(x).replace(/\{(\w+)\}/g, (_, k) => String(v[k]));
const pct = (x: number) => (x * 100).toFixed(2) + '%';
const PARADISE = { en: 'Paradise', ko: '파라다이스' };

// ================================================================ 파라다이스 블랙잭 (엣지는 tools/bj_sim.ts, 코치 전략 2천만 판)
export const PARADISE_POOL_BJ: BjVenue = {
  svg: 'blackjack_paradise_pool', header: 'PARADISE · POOLSIDE BLACKJACK $25–$1,000 · 6D H17 6:5 · CONTINUOUS SHUFFLE', rules: POOL_RULES, min: 25, max: 1000,
  edge: 0.0199, ratedEdge: 0.02, compRate: 0.25, buyins: [1000, 1500, 2000], house: PARADISE,
};
export const PARADISE_S21: BjVenue = {
  svg: 'blackjack_paradise_spanish21', header: 'PARADISE · SPANISH 21 $15–$1,000 · 6 SPANISH DECKS H17 · LATE SURRENDER · REDOUBLE · DOUBLE DOWN RESCUE', rules: SPANISH21_RULES, min: 15, max: 1000,
  edge: 0.0091, ratedEdge: 0.02, compRate: 0.25, buyins: [600, 800, 1000], house: PARADISE,
};
export const PARADISE_FREEBET: BjVenue = {
  svg: 'blackjack_paradise_freebet', header: 'PARADISE · FREE BET BLACKJACK $15–$1,000 · 6D H17 · DEALER 22 PUSHES', rules: FREEBET_RULES, min: 15, max: 1000,
  edge: 0.0112, ratedEdge: 0.02, compRate: 0.25, buyins: [600, 800, 1000], house: PARADISE,
};

// ================================================================ 공용 조각
export const W = {
  rail: T('Rail', '레일'), deal: T('Deal', '딜'), clear: T('Clear', '지우기'), leave: T('Color up & leave', '칩 바꾸고 일어서기'), rebet: T('Same bet', '같은 베팅'),
  coach: T('Coach', '코치'), hands: T('Hands', '판 수'),
};
export function cardImg(c: Card | null, cls = 'ccard') {
  const i = el('img', cls) as HTMLImageElement;
  i.src = c === null ? 'assets/cards/back_default.svg' : `assets/cards/card_${isJoker(c) ? 'JK' : cardStr(c)}.svg`;
  return i;
}
const AFTER: L = { en: 'Your call. The coach reviews it after you choose.', ko: '판단은 내 몫. 코치는 고른 뒤에 돌아본다.' };
export interface Shell { root: HTMLElement; felt: HTMLElement; dealerRow: HTMLElement; boardRow: HTMLElement; playerRow: HTMLElement; circles: HTMLElement; actions: HTMLElement; coach: HTMLElement; hud: HTMLElement; railBox: HTMLElement; missionBox: HTMLElement; say: (s: string, ms?: number) => void; }
export function shell(stage: HTMLElement, cls: string, title: string, sign: string[]): Shell {
  stage.innerHTML = '';
  const root = el('div', 'screen ctable ' + cls); stage.append(root);
  const felt = el('div', 'cfelt'); root.append(felt);
  felt.append(el('div', 'ctitle', title));
  const s = el('div', 'csign'); for (const l of sign) s.append(el('div', '', l)); root.append(s);
  const dealerRow = el('div', 'crow cr-dealer'), boardRow = el('div', 'crow cr-board'), playerRow = el('div', 'crow cr-player'), circles = el('div', 'ccircles');
  felt.append(dealerRow, boardRow, playerRow, circles);
  const actions = el('div', 'actions'), coach = el('div', 'coachbox'), hud = el('div', 'hud small'), railBox = el('div', 'railchips'), msg = el('div', 'msg'), missionBox = el('div', 'missionbox');
  missionBox.style.display = 'none';
  root.append(actions, coach, hud, railBox, msg, missionBox);
  return { root, felt, dealerRow, boardRow, playerRow, circles, actions, coach, hud, railBox, missionBox, say: makeSay(msg) };
}
export function circle(label: string, amt: number, on: (() => void) | null, note = '') {
  const c = el('div', 'ccircle' + (on ? ' live' : ''));
  c.append(el('b', '', label)); if (note) c.append(el('span', '', note));
  const p = el('div', 'pile'); chipPile(p, 0, 0, amt, { size: 34 }); c.append(p);
  if (on) c.onclick = on;
  return c;
}
export function hudLine(box: HTMLElement, a: string, b: string) { const d = el('div', '', a); d.append(el('b', '', b)); box.append(d); }

// ================================================================ 쓰리 카드 포커
export interface TcVenue { header: string; title: string; sign: string[]; min: number; max: number; pp: PairPlusTable; buyins: number[]; }
export const PARADISE_TCP: TcVenue = {
  header: 'PARADISE · THREE CARD POKER $10–$500', title: 'THREE CARD POKER',
  sign: ['THREE CARD POKER', '$10 – $500', 'DEALER QUALIFIES WITH QUEEN HIGH', 'ANTE BONUS 1 · 4 · 5', 'PAIR PLUS 1 · 3 · 6 · 30 · 40'],
  min: 10, max: 500, pp: PP_COMMON, buyins: [400, 600, 800],
};
export interface TcHooks { status?(): string; onHand?(i: { played: boolean; correct: boolean; pp: number; net: number }): void; }
const TC = {
  ante: T('ANTE', '앤티'), play: T('PLAY', '플레이'), pp: T('PAIR PLUS', '페어 플러스'),
  doPlay: T('Play (bet = Ante)', '플레이 (앤티만큼)'), fold: T('Fold', '폴드'),
  rule: T('Q-6-4 or better: play. Worse: fold.', 'Q-6-4 이상이면 플레이, 그보다 나쁘면 폴드.'),
  ev: T('Play is worth {p} per Ante; folding loses 1.00.', '플레이 기대값 앤티당 {p}, 폴드는 -1.00.'),
  noQ: T('Dealer does not qualify: Ante pays, Play pushes.', '딜러 자격 없음: 앤티 지급, 플레이 푸시.'),
  hand: { en: ['High card', 'Pair', 'Flush', 'Straight', 'Three of a kind', 'Straight flush'], ko: ['하이 카드', '페어', '플러시', '스트레이트', '트리플', '스트레이트 플러시'] },
  edgeNote: T('3.37% of each Ante with perfect play, Pair Plus at its own edge, plus your strategy mistakes', '완벽한 전략에서 앤티의 3.37%, 페어 플러스는 그 배당표의 엣지, 여기에 전략 실수'),
};
let TC_TABLE: { sc: Int32Array; lo: Int32Array; hi: Int32Array } | null = null;
/** 이 손으로 플레이할 때의 기대값 (앤티 1당, 앤티+플레이+보너스) */
export function tcPlayEv(hand: Card[]): number {
  if (!TC_TABLE) {
    const H = allHands3(); const n = H.length; const sc = new Int32Array(n), lo = new Int32Array(n), hi = new Int32Array(n);
    H.forEach((h, i) => { sc[i] = score3(h); for (const c of h) { if (c < 32) lo[i] |= 1 << c; else hi[i] |= 1 << (c - 32); } });
    TC_TABLE = { sc, lo, hi };
  }
  const { sc, lo, hi } = TC_TABLE; const s = score3(hand);
  let L = 0, Hh = 0; for (const c of hand) { if (c < 32) L |= 1 << c; else Hh |= 1 << (c - 32); }
  let sum = 0, n = 0;
  for (let j = 0; j < sc.length; j++) {
    if ((lo[j] & L) | (hi[j] & Hh)) continue; n++;
    if (!dealerQualifies(sc[j])) sum += 1; else sum += s > sc[j] ? 2 : s < sc[j] ? -2 : 0;
  }
  return sum / n + ANTE_BONUS[cat3(s)];
}

export async function threeCardScreen(stage: HTMLElement, wallet: { cash: number }, onExit: () => void, V: TcVenue = PARADISE_TCP, H: TcHooks = {}) {
  const S = shell(stage, 'tcp', V.title, V.sign);
  const rng = new Xoshiro128(cryptoSeed());
  let rail = await buyin(S.root, V.min, wallet, V.buyins, S.say);
  liveRail.get = () => rail;
  const sel = { value: 5 }; let ante = 0, pp = 0, last = { ante: 0, pp: 0 };
  let phase: 'bet' | 'decide' | 'done' = 'bet'; let busy = false;
  let player: Card[] = [], dealer: Card[] = []; let played = false; let note = '';
  const stats = { rounds: 0, handle: 0, result: 0, expected: 0 };
  const ppEdge = pairPlusEdge(V.pp);
  const hn = (s: number) => (lang === 'ko' ? TC.hand.ko : TC.hand.en)[cat3(s)];

  function draw() {
    S.dealerRow.innerHTML = ''; S.playerRow.innerHTML = ''; S.boardRow.innerHTML = '';
    if (dealer.length) dealer.forEach(c => S.dealerRow.append(cardImg(phase === 'done' ? c : null)));
    if (player.length) player.forEach(c => S.playerRow.append(cardImg(c)));
    if (phase === 'done' && dealer.length) S.dealerRow.append(el('div', 'chand', hn(score3(dealer))));
    if (player.length) S.playerRow.append(el('div', 'chand', hn(score3(player))));
    S.circles.innerHTML = '';
    const add = (k: 'ante' | 'pp') => () => { if (phase === 'done' && !busy) reset(); if (phase !== 'bet' || busy || rail < sel.value) return; if (k === 'ante' && ante + sel.value > V.max) return; rail -= sel.value; if (k === 'ante') ante += sel.value; else pp += sel.value; sfx('chip_bet', 0.4); draw(); };
    S.circles.append(circle(tr(TC.pp), pp, phase !== 'decide' ? add('pp') : null, `${pct(ppEdge)}`), circle(tr(TC.ante), ante, phase !== 'decide' ? add('ante') : null, `MIN $${V.min}`), circle(tr(TC.play), played ? ante : 0, null));
    railSelector(S.railBox, sel, () => rail, () => phase !== 'decide' && !busy, draw);
    S.hud.innerHTML = ''; hudLine(S.hud, tr(W.rail), money(rail)); hudLine(S.hud, tr(W.hands), String(stats.rounds));
    S.actions.innerHTML = '';
    if (phase === 'bet' || phase === 'done') {
      S.actions.append(button(tr(W.clear), '', () => { rail += ante + pp; ante = pp = 0; draw(); }, phase === 'bet' && ante + pp > 0),
        button(tr(W.rebet), '', () => { const need = last.ante + last.pp - ante - pp; if (rail < need) return; rail -= need; ante = last.ante; pp = last.pp; if (phase === 'done') reset(); draw(); }, !busy && last.ante > 0 && rail + ante + pp >= last.ante + last.pp),
        button(tr(W.deal), 'gold', () => void deal(), !busy && (phase === 'bet' ? ante >= V.min : ante >= V.min || (last.ante >= V.min && rail >= last.ante))),
        button(tr(W.leave), 'red', leave, !busy));
    } else if (phase === 'decide') {
      const good = shouldPlay(score3(player)); const hp = !coachMode.after;
      S.actions.append(button(tr(TC.doPlay), good && hp ? 'gold hint' : 'gold', () => void decide(true), !busy && rail >= ante), button(tr(TC.fold), good || !hp ? '' : 'hint', () => void decide(false), !busy));
    }
    S.coach.innerHTML = ''; S.coach.append(el('h4', '', tr(W.coach)), el('div', '', coachMode.after ? tr(AFTER) : tr(TC.rule)));
    if (phase === 'decide' && !coachMode.after) S.coach.append(el('div', 'note', f(TC.ev, { p: (tcPlayEv(player) >= 0 ? '+' : '') + tcPlayEv(player).toFixed(2) })));
    if (note) S.coach.append(el('div', 'note', note));
    if (H.status) { S.missionBox.style.display = ''; S.missionBox.textContent = H.status(); }
  }
  function reset() { player = []; dealer = []; played = false; phase = 'bet'; }
  async function deal() {
    if (phase === 'done') { reset(); if (ante < V.min && last.ante <= rail) { rail -= last.ante; ante = last.ante; } }
    busy = true; note = ''; last = { ante, pp };
    const deck: Card[] = []; for (let c = 0; c < 52; c++) deck.push(c); shuffle(deck, rng);
    player = []; dealer = [];
    for (let i = 0; i < 3; i++) { player.push(deck[i]); dealer.push(deck[3 + i]); draw(); sfx('card_deal', 0.5); await sleep(fast ? 0 : 160); }
    phase = 'decide'; busy = false; draw();
  }
  async function decide(play: boolean) {
    busy = true; played = play; if (play) { rail -= ante; sfx('chip_bet'); }
    const ev = tcPlayEv(player); const right = shouldPlay(score3(player)); const correct = play === right;
    const miss = correct ? 0 : Math.abs(ev - -1) * ante;
    note = correct ? tr(T('Right call.', '맞는 판단.')) : f(T('That decision cost about {m} on average.', '그 판단은 평균 약 {m}를 잃는다.'), { m: money(Math.round(miss * 100) / 100) });
    phase = 'done'; draw(); sfx('card_flip'); await sleep(fast ? 0 : 500);
    const r = settle3(player, dealer, play, pp, V.pp);
    const bonus = play ? r.bonus * ante : 0;
    const net = r.ante * ante + r.play * ante + bonus + r.pairPlus;
    rail += ante + (play ? ante : 0) + pp + net;
    stats.rounds++; stats.handle += ante + (play ? ante : 0) + pp; stats.result += net; stats.expected += ante * 0.0337 + pp * ppEdge + miss;
    const lines: string[] = [];
    if (!play) lines.push(tr(T('Folded: Ante lost.', '폴드: 앤티를 잃었다.')));
    else if (!r.dealerQualified) lines.push(tr(TC.noQ));
    else lines.push(r.ante > 0 ? tr(T('You win Ante and Play.', '앤티와 플레이 승리.')) : r.ante < 0 ? tr(T('Dealer wins.', '딜러 승리.')) : tr(T('Tie: push.', '같은 패: 푸시.')));
    if (bonus) lines.push(f(T('Ante bonus +{m}', '앤티 보너스 +{m}'), { m: money(bonus) }));
    if (pp) lines.push(r.pairPlus > 0 ? f(T('Pair Plus +{m}', '페어 플러스 +{m}'), { m: money(r.pairPlus) }) : tr(T('Pair Plus loses.', '페어 플러스 패배.')));
    S.say(lines.join(' · ') + `  (${net >= 0 ? '+' : '−'}${money(Math.abs(net))})`, 2800);
    payoff(S.root, net);
    H.onHand?.({ played: play, correct, pp, net });
    ante = pp = 0; busy = false; draw();
    // 카드는 다음 딜까지 그대로 둔다: 딜러 패를 볼 시간
  }
  function leave() {
    rail += ante + pp; ante = pp = 0;
    receipt(S.root, {
      header: V.header, rounds: stats.rounds, perHour: 35, roundsLabel: W.hands, handle: stats.handle, result: stats.result,
      expected: stats.expected, expectedNote: tr(TC.edgeNote), theoEdge: 0.0337, compRate: 0.25, theoNote: T('Rated at 3.37% of the Ante', '앤티의 3.37%로 계산'),
    }, () => { wallet.cash += rail; onExit(); });
  }
  draw();
}

// ================================================================ 얼티밋 텍사스 홀덤
export interface UthHooks { status?(): string; onHand?(i: { raise: 0 | 1 | 2 | 3 | 4; when: 'pre' | 'flop' | 'river' | 'fold'; shouldPre: boolean; net: number; misses: number }): void; }
export const PARADISE_UTH = {
  header: 'PARADISE · ULTIMATE TEXAS HOLD’EM $10–$500', min: 10, max: 500, buyins: [400, 600, 800],
  sign: ['ULTIMATE TEXAS HOLD’EM', '$10 – $500', 'ANTE = BLIND', 'DEALER QUALIFIES WITH A PAIR', 'BLIND: RF 500 · SF 50 · 4K 10 · FH 3 · FL 3:2 · ST 1'],
};
const U = {
  ante: T('ANTE', '앤티'), blind: T('BLIND', '블라인드'), play: T('PLAY', '플레이'), check: T('Check', '체크'), fold: T('Fold', '폴드'),
  bet: T('Bet {x}x', '{x}배 베팅'),
  pre: T('Before the flop: 4x with any pair of 3s or better, any ace, any suited king, K5+, Q6 suited / Q8+, J8 suited / J-T.', '플랍 전: 3 이상 페어, 에이스 전부, 킹 수티드, K5+, Q6 수티드·Q8+, J8 수티드·J-T면 4배.'),
  flop: T('After the flop: 2x with two pair or better, a pair that uses your card (not pocket 2s), or four to a flush with your 10 or better.', '플랍 후: 투 페어 이상, 내 카드가 들어간 페어(포켓 2 제외), 내 10 이상이 든 플러시 드로면 2배.'),
  river: T('After the river: call 1x if it is worth more than folding (−2.00). Here: {e}.', '리버 후: 폴드(−2.00)보다 나으면 1배 콜. 지금: {e}.'),
  hn: { royal: T('Royal flush', '로열 플러시'), straightFlush: T('Straight flush', '스트레이트 플러시'), quads: T('Four of a kind', '포카드'), fullHouse: T('Full house', '풀하우스'), flush: T('Flush', '플러시'), straight: T('Straight', '스트레이트'), trips: T('Three of a kind', '트리플'), twoPair: T('Two pair', '투 페어'), pair: T('Pair', '원 페어'), high: T('High card', '하이 카드') } as Record<UthHand, L>,
};
export async function uthScreen(stage: HTMLElement, wallet: { cash: number }, onExit: () => void, H: UthHooks = {}) {
  const V = PARADISE_UTH;
  const S = shell(stage, 'uth', 'ULTIMATE TEXAS HOLD’EM', V.sign);
  const rng = new Xoshiro128(cryptoSeed());
  let rail = await buyin(S.root, V.min, wallet, V.buyins, S.say);
  liveRail.get = () => rail;
  const sel = { value: 5 }; let ante = 0, play = 0, lastAnte = 0; let raise: 0 | 1 | 2 | 3 | 4 = 0;
  let phase: 'bet' | 'pre' | 'flop' | 'river' | 'done' = 'bet'; let busy = false; let note = '';
  let deck: Card[] = []; let shownBoard = 0;
  const hole = () => deck.slice(0, 2), dealer = () => deck.slice(2, 4), board = () => deck.slice(4, 9);
  const stats = { rounds: 0, handle: 0, result: 0, antes: 0 };
  function draw() {
    S.dealerRow.innerHTML = ''; S.boardRow.innerHTML = ''; S.playerRow.innerHTML = '';
    if (deck.length) {
      dealer().forEach(c => S.dealerRow.append(cardImg(phase === 'done' ? c : null)));
      board().forEach((c, i) => S.boardRow.append(cardImg(i < shownBoard ? c : null, 'ccard' + (i < shownBoard ? '' : ' dim'))));
      hole().forEach(c => S.playerRow.append(cardImg(c)));
      const known = [...hole(), ...board().slice(0, shownBoard)];
      if (known.length >= 5) S.playerRow.append(el('div', 'chand', tr(U.hn[handName(score7(known))])));
      if (phase === 'done') S.dealerRow.append(el('div', 'chand', tr(U.hn[handName(score7([...dealer(), ...board()]))])));
    }
    S.circles.innerHTML = '';
    const addAnte = () => { if (phase !== 'bet' || busy || rail < 2 * sel.value || ante + sel.value > V.max) return; rail -= 2 * sel.value; ante += sel.value; sfx('chip_bet', 0.4); draw(); };
    S.circles.append(circle(tr(U.ante), ante, phase === 'bet' ? addAnte : null, `MIN $${V.min}`), circle(tr(U.blind), ante, null, '= ANTE'), circle(tr(U.play), play, null));
    railSelector(S.railBox, sel, () => rail, () => phase === 'bet' && !busy, draw);
    S.hud.innerHTML = ''; hudLine(S.hud, tr(W.rail), money(rail)); hudLine(S.hud, tr(W.hands), String(stats.rounds));
    S.actions.innerHTML = '';
    const hp = !coachMode.after;
    const bet = (x: 1 | 2 | 3 | 4, hint: boolean) => button(f(U.bet, { x }), 'gold' + (hint && hp ? ' hint' : ''), () => void doRaise(x), !busy && rail >= x * ante);
    if (phase === 'bet' || phase === 'done') {
      S.actions.append(button(tr(W.clear), '', () => { rail += 2 * ante; ante = 0; draw(); }, phase === 'bet' && ante > 0),
        button(tr(W.deal), 'gold', () => void deal(), !busy && phase === 'bet' && ante >= V.min), button(tr(W.leave), 'red', leave, !busy));
    } else if (phase === 'pre') { const g = preflopRaise(hole()); S.actions.append(bet(4, g), bet(3, false), button(tr(U.check), g || !hp ? '' : 'hint', () => void next(), !busy)); }
    else if (phase === 'flop') { const g = flopRaise(hole(), board().slice(0, 3)); S.actions.append(bet(2, g), button(tr(U.check), g || !hp ? '' : 'hint', () => void next(), !busy)); }
    else if (phase === 'river') { const g = riverEv(hole(), board()) > -2; S.actions.append(bet(1, g), button(tr(U.fold), g || !hp ? 'red' : 'red hint', () => { if (g) missNote(T('That river was a 1x call: you had enough of the outs.', '그 리버는 1배 콜 자리였다.')); void finish(true); }, !busy)); }
    S.coach.innerHTML = ''; S.coach.append(el('h4', '', tr(W.coach)));
    if (coachMode.after && phase !== 'bet' && phase !== 'done') S.coach.append(el('div', '', tr(AFTER)));
    else if (phase === 'pre' || phase === 'bet') S.coach.append(el('div', '', tr(U.pre)));
    if (coachMode.after) { /* 판단 뒤 note만 */ } else if (phase === 'flop') S.coach.append(el('div', '', tr(U.flop)));
    if (phase === 'river' && !coachMode.after) { const e = riverEv(hole(), board()); S.coach.append(el('div', '', f(U.river, { e: (e >= 0 ? '+' : '') + e.toFixed(2) }))); }
    if (note) S.coach.append(el('div', 'note', note));
    if (H.status) { S.missionBox.style.display = ''; S.missionBox.textContent = H.status(); }
  }
  async function deal() {
    busy = true; note = ''; lastAnte = ante; play = 0; raise = 0; shownBoard = 0;
    deck = []; for (let c = 0; c < 52; c++) deck.push(c); shuffle(deck, rng); deck = deck.slice(0, 9);
    sfx('card_deal', 0.5); phase = 'pre'; busy = false; draw();
  }
  let misses = 0; // 이번 판 전략 실수 (플랍 전 4배, 플랍 2배, 리버 콜·폴드)
  const missNote = (m: L) => { misses++; note = (note ? note + ' ' : '') + tr(m); };
  async function doRaise(x: 1 | 2 | 3 | 4) {
    const pre = phase === 'pre';
    if (pre && !preflopRaise(hole())) missNote(T('That hand is a check before the flop: raising it costs more than it wins.', '그 손은 플랍 전 체크다. 레이즈하면 버는 것보다 잃는 게 많다.'));
    if (phase === 'flop' && !flopRaise(hole(), board().slice(0, 3))) missNote(T('On the flop, raise 2x only with two pair or better, a hidden pair (not 2s), or four to a flush with a 10 or better in your hand.', '플랍에서 2배는 투 페어 이상, 숨은 페어(2 제외), 또는 손에 10 이상이 있는 플러시 드로일 때만.'));
    if (phase === 'river' && !(riverEv(hole(), board()) > -2)) missNote(T('That river call was worse than folding. Fold when the dealer beats you with more than about 20 of the outs.', '그 리버 콜은 폴드보다 나빴다. 딜러가 이기는 경우가 많으면 접는다.'));
    if (pre && x === 3 && preflopRaise(hole())) note = tr(T('Raise the maximum when you raise preflop: 4x earns more than 3x.', '플랍 전에 레이즈할 땐 최대로: 4배가 3배보다 더 번다.'));
    raise = x; play = x * ante; rail -= play; sfx('chip_bet');
    if (pre) preDecision = { shouldPre: preflopRaise(hole()), raise: x };
    shownBoard = 5; draw(); await sleep(fast ? 0 : 400); await finish(false);
  }
  let preDecision: { shouldPre: boolean; raise: number } | null = null;
  async function next() {
    if (phase === 'pre') { preDecision = { shouldPre: preflopRaise(hole()), raise: 0 }; if (preDecision.shouldPre) missNote(T('That hand is a 4x raise before the flop. Checking gives back a lot of value.', '그 손은 플랍 전 4배 레이즈다. 체크하면 가치를 많이 놓친다.')); phase = 'flop'; shownBoard = 3; sfx('card_deal', 0.5); }
    else if (phase === 'flop') { if (flopRaise(hole(), board().slice(0, 3))) missNote(T('That flop was a 2x raise.', '그 플랍은 2배 레이즈 자리였다.')); phase = 'river'; shownBoard = 5; sfx('card_deal', 0.5); }
    draw();
  }
  async function finish(folded: boolean) {
    busy = true; shownBoard = 5; phase = 'done'; draw(); sfx('card_flip');
    await sleep(fast ? 0 : 500);
    const r = settleUth(hole(), dealer(), board(), ante, folded ? 0 : play, folded);
    const staked = 2 * ante + (folded ? 0 : play);
    rail += staked + r.net;
    stats.rounds++; stats.handle += staked; stats.result += r.net; stats.antes += ante;
    const lines: string[] = [];
    if (folded) lines.push(tr(T('Folded: Ante and Blind lost.', '폴드: 앤티와 블라인드를 잃었다.')));
    else {
      if (!r.dealerQualified) lines.push(tr(T('Dealer does not open (no pair): Ante pushes.', '딜러 오픈 못 함(페어 없음): 앤티 푸시.')));
      lines.push(r.cmp > 0 ? tr(T('You win.', '승리.')) : r.cmp < 0 ? tr(T('Dealer wins.', '딜러 승리.')) : tr(T('Tie: everything pushes.', '같은 패: 전부 푸시.')));
      if (r.cmp > 0) lines.push(r.blind > 0 ? f(T('Blind pays {m}', '블라인드 {m} 지급'), { m: money(r.blind) }) : tr(T('Blind pushes (less than a straight).', '블라인드 푸시(스트레이트 미만).')));
    }
    S.say(lines.join(' · ') + `  (${r.net >= 0 ? '+' : '−'}${money(Math.abs(r.net))})`, 3000);
    payoff(S.root, r.net);
    const when = folded ? 'fold' : raise >= 3 ? 'pre' : raise === 2 ? 'flop' : 'river';
    H.onHand?.({ raise, when, shouldPre: preDecision?.shouldPre ?? preflopRaise(hole()), net: r.net, misses });
    misses = 0;
    preDecision = null; ante = 0; play = 0; busy = false; draw();
    await sleep(fast ? 0 : 1000);
    deck = []; shownBoard = 0; phase = 'bet'; if (2 * lastAnte <= rail) { rail -= 2 * lastAnte; ante = lastAnte; } draw();
  }
  function leave() {
    rail += 2 * ante; ante = 0;
    receipt(S.root, {
      header: V.header, rounds: stats.rounds, perHour: 30, roundsLabel: W.hands, handle: stats.handle, result: stats.result,
      expected: stats.antes * 0.0219,
      expectedNote: tr(T('about 2.19% of each Ante with perfect play', '완벽한 전략에서 앤티의 약 2.19%')), theoEdge: stats.handle ? stats.antes * 0.0219 / stats.handle : 0.009, compRate: 0.25, theoNote: T('Rated at 2.19% of your Antes', '앤티의 2.19%로 계산'),
    }, () => { wallet.cash += rail; onExit(); });
  }
  draw();
}

// ================================================================ 파이고우 포커
export interface PgHooks { status?(): string; onHand?(i: { result: 'win' | 'lose' | 'push'; houseWay: boolean; fouls: number; net: number }): void; }
export const PARADISE_PAIGOW = {
  header: 'PARADISE · PAI GOW POKER $25–$2,000', min: 25, max: 2000, buyins: [1000, 1500, 2000],
  sign: ['PAI GOW POKER', '$25 – $2,000', '5% COMMISSION ON WINNING HANDS', 'COPIES GO TO THE BANKER', 'JOKER: ACE, OR FILLS A STRAIGHT OR FLUSH'],
};
const P = {
  bet: T('BET', '베팅'), front: T('Two-card hand', '두 장 손'), back: T('Five-card hand', '다섯 장 손'),
  pick: T('Tap two cards for the two-card hand.', '두 장 손에 넣을 카드 두 장을 누르세요.'), house: T('House way', '하우스 웨이로'), set: T('Set hand', '세팅 완료'),
  foul: T('Foul: the five-card hand must beat the two-card hand.', '파울: 다섯 장 손이 두 장 손보다 높아야 한다.'),
  hw: T('The house way for these cards is highlighted. The dealer must always set the house way; you may set your own.', '이 카드의 하우스 웨이를 표시했다. 딜러는 언제나 하우스 웨이로 세팅하고, 손님은 마음대로 해도 된다.'),
};
export async function paiGowScreen(stage: HTMLElement, wallet: { cash: number }, onExit: () => void, H: PgHooks = {}) {
  const V = PARADISE_PAIGOW;
  const S = shell(stage, 'paigow', 'PAI GOW POKER', V.sign);
  const rng = new Xoshiro128(cryptoSeed());
  let rail = await buyin(S.root, V.min, wallet, V.buyins, S.say);
  liveRail.get = () => rail;
  const sel = { value: 25 }; let bet = 0, lastBet = 0; let phase: 'bet' | 'set' | 'done' = 'bet'; let busy = false; let note = '';
  let mine: Card[] = [], banker: Card[] = []; let front = new Set<number>(); let mySet: Setting | null = null, bankSet: Setting | null = null; let fouls = 0;
  const stats = { rounds: 0, handle: 0, result: 0, pushes: 0 };
  const hw = () => houseWay(mine);
  function draw() {
    S.dealerRow.innerHTML = ''; S.boardRow.innerHTML = ''; S.playerRow.innerHTML = '';
    if (bankSet) { const g = el('div', 'pgset'); g.append(...bankSet.back.map(c => cardImg(c)), el('i'), ...bankSet.front.map(c => cardImg(c))); S.dealerRow.append(g); }
    else if (banker.length) banker.forEach(() => S.dealerRow.append(cardImg(null)));
    if (phase === 'set') {
      const hwFront = new Set(hw().front);
      mine.forEach((c, i) => { const im = cardImg(c, 'ccard pick' + (front.has(i) ? ' up' : '') + (hwFront.has(c) && !coachMode.after ? ' hw' : '')); im.onclick = () => { if (front.has(i)) front.delete(i); else if (front.size < 2) front.add(i); sfx('ui_click'); draw(); }; S.playerRow.append(im); });
    } else if (mySet) { const g = el('div', 'pgset'); g.append(...mySet.back.map(c => cardImg(c)), el('i'), ...mySet.front.map(c => cardImg(c))); S.playerRow.append(g); }
    S.circles.innerHTML = '';
    S.circles.append(circle(tr(P.bet), bet, phase === 'bet' ? () => { if (busy || rail < sel.value || bet + sel.value > V.max) return; rail -= sel.value; bet += sel.value; sfx('chip_bet', 0.4); draw(); } : null, `MIN $${V.min}`));
    railSelector(S.railBox, sel, () => rail, () => phase === 'bet' && !busy, draw);
    S.hud.innerHTML = ''; hudLine(S.hud, tr(W.rail), money(rail)); hudLine(S.hud, tr(W.hands), String(stats.rounds)); hudLine(S.hud, tr(T('Pushes', '푸시')), String(stats.pushes));
    S.actions.innerHTML = '';
    if (phase === 'bet' || phase === 'done') S.actions.append(button(tr(W.clear), '', () => { rail += bet; bet = 0; draw(); }, phase === 'bet' && bet > 0), button(tr(W.deal), 'gold', () => void deal(), !busy && phase === 'bet' && bet >= V.min), button(tr(W.leave), 'red', leave, !busy));
    else {
      if (!coachMode.after) S.actions.append(button(tr(P.house), '', () => { const h = hw(); front = new Set(h.front.map(c => mine.indexOf(c))); draw(); }, !busy));
      S.actions.append(button(tr(P.set), 'gold', () => void setHand(), !busy && front.size === 2));
    }
    S.coach.innerHTML = ''; S.coach.append(el('h4', '', tr(W.coach)), el('div', '', phase === 'set' ? tr(P.pick) : tr(T('Seven cards: a five-card hand that beats a two-card hand. Win both to win; one each is a push.', '일곱 장: 두 장 손보다 높은 다섯 장 손. 둘 다 이겨야 승리, 하나씩이면 푸시.'))));
    if (phase === 'set' && !coachMode.after) S.coach.append(el('div', 'note', tr(P.hw)));
    if (note) S.coach.append(el('div', 'note', note));
    if (H.status) { S.missionBox.style.display = ''; S.missionBox.textContent = H.status(); }
  }
  async function deal() {
    busy = true; note = ''; lastBet = bet; mySet = bankSet = null; front = new Set();
    const deck = newDeck53(); shuffle(deck, rng); mine = deck.slice(0, 7).sort((a, b) => sortKey(b) - sortKey(a)); banker = deck.slice(7, 14);
    sfx('card_deal', 0.5); phase = 'set'; busy = false; draw();
  }
  const sortKey = (c: Card) => (c === JOKER ? 15 : (c % 13) + 2) * 4 + Math.floor(c / 13);
  async function setHand() {
    const fr = [...front].map(i => mine[i]); const s: Setting = { front: fr, back: mine.filter(c => !fr.includes(c)) };
    if (!valid(s)) { fouls++; S.say(tr(P.foul), 2400); sfx('ui_click'); return; }
    busy = true; mySet = s; const h = hw(); const usedHw = h.front.every(c => fr.includes(c));
    note = usedHw ? tr(T('House way. ✓', '하우스 웨이. ✓')) : tr(T('Not the house way: the dealer’s book would set this hand differently. The first rule: keep the best pair in back, the next pair in front.', '하우스 웨이가 아니다. 딜러의 규칙표는 다르게 세팅한다. 첫 규칙: 가장 좋은 페어는 뒤, 그다음 페어는 앞.'));
    bankSet = houseWay(banker); phase = 'done'; draw(); sfx('card_flip'); await sleep(fast ? 0 : 600);
    const r = settlePg(mySet, bankSet, bet);
    rail += bet + r.net; stats.rounds++; stats.handle += bet; stats.result += r.net; if (r.result === 'push') stats.pushes++;
    const w = (x: number) => (x > 0 ? tr(T('win', '승')) : tr(T('lose', '패')));
    S.say(f(T('Five-card hand: {b} · Two-card hand: {f} → {r}', '다섯 장: {b} · 두 장: {f} → {r}'), { b: w(r.back), f: w(r.front), r: r.result === 'win' ? `+${money(r.net)} (${tr(T('after 5% commission', '수수료 5% 뗌'))})` : r.result === 'push' ? tr(T('push', '푸시')) : `−${money(bet)}` }), 3000);
    payoff(S.root, r.net, { bet });
    H.onHand?.({ result: r.result, houseWay: usedHw, fouls, net: r.net });
    bet = 0; busy = false; draw();
    await sleep(fast ? 0 : 1100);
    mine = []; banker = []; mySet = bankSet = null; phase = 'bet'; if (lastBet <= rail) { rail -= lastBet; bet = lastBet; } draw();
  }
  function leave() {
    rail += bet; bet = 0;
    receipt(S.root, {
      header: V.header, rounds: stats.rounds, perHour: 30, roundsLabel: W.hands, handle: stats.handle, result: stats.result,
      expected: stats.handle * 0.0273, expectedNote: tr(T('about 2.7% per hand with the house way; about 4 in 10 hands push', '하우스 웨이로 판당 약 2.7%, 열 판에 네 판쯤 푸시')),
      theoEdge: 0.0273, compRate: 0.25, theoNote: T('Rated at 2.7%', '2.7%로 계산'),
    }, () => { wallet.cash += rail; onExit(); });
  }
  draw();
}
export { TC_NAMES };
