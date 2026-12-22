// 블랙잭 토너먼트 화면 (7부 59장 예선, 63장 결승). 순위판, 베팅 퍽, 사람 한 자리 + AI 다섯 자리.
// 칩은 토너먼트 칩이라 지갑과 상관없다. 코치는 기본 전략과 "넘어야 할 사람"을 보여 준다.
import { Xoshiro128, cryptoSeed } from '../core/rng';
import { handTotal, type Action } from '../games/blackjack';
import { coachMode } from './tablekit';
import { finishAbove, TourneyRules, TourneyTable, Style, lastBetOk } from '../games/tournament';
import { el, sleep } from './dom';
import { sfx } from './sound';
import { L, tr } from './tablekit';
import { cardImg } from './part4games';
import { payoff } from './juice';

const T = (en: string, ko: string): L => ({ en, ko });
const f = (x: L, v: Record<string, string | number> = {}) => tr(x).replace(/\{(\w+)\}/g, (_, k) => String(v[k]));
const n0 = (x: number) => Math.round(x).toLocaleString('en-US');

export interface TourneyOpts {
  rules: TourneyRules;
  title: string;
  sign: string[];
  /** AI 선수 이름과 성격 (다섯 명). 사람은 humanSeat 자리 */
  rivals: { name: string; style: Style }[];
  humanSeat: number;
  /** 미션 문구 */
  goal: L;
  onEnd: (rank: number, t: TourneyTable, lastBetGood: boolean | null) => void;
  onLeave: () => void;
}

const A: Record<Action, L> = { hit: T('Hit', '히트'), stand: T('Stand', '스탠드'), double: T('Double', '더블'), split: T('Split', '스플릿'), surrender: T('Surrender', '서렌더') };
const RES: Record<string, L> = { blackjack: T('Blackjack', '블랙잭'), win: T('Win', '승'), push: T('Push', '푸시'), lose: T('Lose', '패'), bust: T('Bust', '버스트'), surrender: T('Surrender', '서렌더') };

export function tourneyScreen(stage: HTMLElement, o: TourneyOpts) {
  let lastGood: boolean | null = null;
  const names = o.rivals.map(r => ({ name: r.name, style: r.style, human: false }));
  names.splice(o.humanSeat, 0, { name: tr(T('Lottie', '로티')), style: 'steady', human: true });
  const t = new TourneyTable(o.rules, names, new Xoshiro128(cryptoSeed()), Math.floor(Math.random() * 6));
  const me = o.humanSeat;
  let coach = true;
  let pending = 0;

  stage.innerHTML = '';
  const root = el('div', 'screen bjt'); stage.append(root);
  const top = el('div', 'tn-top');
  top.append(el('div', 'tn-title', o.title));
  const sign = el('div', 'tn-sign'); for (const l of o.sign) sign.append(el('div', '', l)); top.append(sign);
  const board = el('div', 'tn-board');
  const table = el('div', 'tn-table');
  const dealer = el('div', 'tn-dealer');
  const seats = el('div', 'tn-seats');
  table.append(dealer, seats);
  const ctrl = el('div', 'tn-ctrl');
  const info = el('div', 'tn-info');
  const goal = el('div', 'missionbox', tr(o.goal));
  root.append(top, board, table, ctrl, info, goal);

  const leave = el('button', 'btn small tn-leave', tr(T('Leave', '나가기'))); leave.onclick = o.onLeave; root.append(leave);
  const coachBtn = el('button', 'btn small tn-coach', tr(T('Coach', '코치'))); coachBtn.onclick = () => { coach = !coach; render(); }; root.append(coachBtn);

  function renderBoard() {
    board.innerHTML = '';
    board.append(el('div', 'tn-hand', f(T('Hand {h} of {n}', '{h} / {n}판'), { h: Math.min(t.hand + 1, t.R.hands), n: t.R.hands }) + (t.lastHand && t.phase !== 'over' ? ' · ' + tr(T('LAST HAND', '마지막 판')) : '')));
    const st = t.standings();
    st.forEach((i, r) => {
      const p = t.players[i];
      const row = el('div', 'tn-row' + (i === me ? ' me' : '') + (p.out ? ' out' : '') + (r < t.R.advance ? ' adv' : ''));
      row.append(el('span', 'rk', String(r + 1)), el('span', 'nm', p.name + (i === t.puck && t.phase !== 'over' ? ' ●' : '')), el('span', 'ch', p.out ? tr(T('out', '탈락')) : n0(p.chips)));
      board.append(row);
    });
  }

  function renderTable() {
    dealer.innerHTML = '';
    dealer.append(el('div', 'lbl', tr(T('Dealer', '딜러'))));
    const dc = el('div', 'cards');
    t.dealer.forEach((c, k) => dc.append(cardImg(k === 1 && !t.holeRevealed ? null : c, 'ccard sm')));
    if (t.holeRevealed && t.dealer.length) dc.append(el('b', 'tot', String(handTotal(t.dealer).total)));
    dealer.append(dc);
    seats.innerHTML = '';
    t.players.forEach((p, i) => {
      const s = el('div', 'tn-seat' + (i === me ? ' me' : '') + (p.out ? ' out' : '') + (t.phase === 'play' && t.seat === i ? ' turn' : '') + (t.bettor === i ? ' turn' : ''));
      s.append(el('div', 'nm', `${i + 1}. ${p.name}${i === t.puck ? ' ●' : ''}`), el('div', 'ch', p.out ? '—' : n0(p.chips)));
      const bet = t.hands[i].length ? t.hands[i].reduce((x, h) => x + h.bet, 0) : t.bets[i];
      if (bet) s.append(el('div', 'bet', f(T('bet {b}', '베팅 {b}'), { b: n0(bet) })));
      for (const h of t.hands[i]) {
        const hc = el('div', 'cards');
        h.cards.forEach(c => hc.append(cardImg(c, 'ccard xs')));
        hc.append(el('b', 'tot', String(handTotal(h.cards).total)));
        if (h.result) hc.append(el('span', 'res ' + h.result, tr(RES[h.result])));
        s.append(hc);
      }
      seats.append(s);
    });
  }

  function threatText() {
    const st = t.standings(); const myRank = st.indexOf(me) + 1; const k = t.R.advance;
    if (myRank <= k) {
      const below = st[k]; if (below === undefined) return '';
      return f(T('You are in a paying place. Closest threat: {n} with {c}.', '올라가는 자리에 있다. 가장 가까운 위협: {n}, {c}.'), { n: t.players[below].name, c: n0(t.players[below].chips) });
    }
    const target = st[k - 1];
    return f(T('To advance you must pass {n} ({c}). Gap: {g}.', '올라가려면 넘어야 할 사람: {n}({c}). 차이: {g}.'), { n: t.players[target].name, c: n0(t.players[target].chips), g: n0(t.players[target].chips - t.players[me].chips) });
  }

  /** 마지막 판 코치: 신경 쓸 상대 한 명을 두고 최소·덮기·올인 중 가장 많은 경우에 앞서는 베팅 */
  function lastHandTip(): string {
    if (!t.lastHand) {
      // 마지막 판 전: 시뮬레이션으로 가장 많이 올라가는 길은 "작게 버티다 마지막 판에 계산" (잠겨 있지 않다면)
      const st = t.standings(); const k = t.R.advance; const myRank = st.indexOf(me) + 1;
      const target = myRank <= k ? undefined : st[k - 1];
      const gap = target === undefined ? 0 : t.players[target].chips - t.players[me].chips;
      if (gap <= t.players[me].chips) return tr(T('Stay at the minimum. The last hand, all-in allowed, is where places are decided; chips you keep now are the bet you can make then.', '최소로 버티자. 올인이 되는 마지막 판에 자리가 정해진다. 지금 지킨 칩이 그때 걸 수 있는 베팅이다.'));
      return f(T('You are locked out of one last-hand double ({g} behind, more than your stack). Start catching up now, spread over the {h} hands left.', '마지막 판 한 번으로는 못 따라잡는다 ({g} 뒤, 내 칩보다 많다). 남은 {h}판에 나눠 지금부터 따라잡자.'), { g: n0(gap), h: t.handsLeft });
    }
    const st = t.standings(); const k = t.R.advance; const myRank = st.indexOf(me) + 1;
    const rival = myRank <= k ? st[k] : st[k - 1]; if (rival === undefined) return '';
    const mine = t.players[me].chips, theirs = t.players[rival].chips, step = t.R.min;
    const already = t.order().slice(0, t.betTurn).includes(rival);
    if (!already) {
      // 상대가 뒤에 건다: 그 사람이 할 수 있는 최선(최대로 걸어 이김)보다 내가 이겼을 때 위에 있으려면 얼마가 필요한지 숫자로
      const theirBest = theirs + Math.min(t.maxBet(rival), theirs);
      const need = Math.ceil((theirBest - mine + 1) / step) * step;
      if (myRank <= k && mine - t.minBet(me) > theirBest) return f(T('{n} bets after you but cannot catch you even with a max bet and a win. Bet the minimum.', '{n}이(가) 뒤에 걸지만 최대로 걸어 이겨도 나를 못 따라온다. 최소로 걸자.'), { n: t.players[rival].name });
      if (need <= t.maxBet(me) && need >= t.minBet(me)) return f(T('{n} bets after you and can end on {b} at best. Bet {x}: if you win, you finish above anything they can do.', '{n}은(는) 내 뒤에 걸고, 최선이면 {b}. {x}를 걸자: 이기면 그쪽이 뭘 해도 내가 위다.'), { n: t.players[rival].name, b: n0(theirBest), x: n0(need) });
      return f(T('{n} bets after you and can reach {b}, more than you can cover. Bet your stack and hope they lose: the one result they cannot control.', '{n}은(는) 내 뒤에 걸고 {b}까지 갈 수 있다. 덮을 수 없다. 전부 걸고 그쪽이 지길 바라자: 그쪽이 어쩔 수 없는 결과.'), { n: t.players[rival].name, b: n0(theirBest) });
    }
    const rb = t.bets[rival];
    const cover = Math.ceil((theirs + rb - mine + 1) / step) * step;
    const cands = [...new Set([t.minBet(me), Math.max(t.minBet(me), Math.min(t.maxBet(me), cover)), t.maxBet(me)])];
    const best = cands.map(b => ({ b, p: finishAbove(mine, b, theirs, rb).p })).sort((x, y) => y.p - x.p)[0];
    return f(T('{n} bet {rb}. Betting {b} keeps you above them in the most likely results.', '{n}의 베팅: {rb}. 내가 {b} 걸면 가장 흔한 결과들에서 그보다 위에 남는다.'), { n: t.players[rival].name, rb: n0(rb), b: n0(best.b) });
  }

  function renderCtrl() {
    ctrl.innerHTML = ''; info.innerHTML = '';
    if (t.phase === 'bet' && t.bettor === me) {
      const lo = t.minBet(me), hi = t.maxBet(me), step = t.R.min;
      if (pending < lo || pending > hi) pending = Math.min(hi, Math.max(lo, Math.round(t.players[me].chips * 0.1 / step) * step));
      const amt = el('div', 'tn-amt', n0(pending));
      const mk = (lbl: string, fn: () => void) => { const b = el('button', 'btn small', lbl); b.onclick = () => { fn(); pending = Math.min(hi, Math.max(lo, pending)); amt.textContent = n0(pending); }; return b; };
      ctrl.append(mk(tr(T('Min', '최소')), () => (pending = lo)), mk('−' + step * 4, () => (pending -= step * 4)), mk('−' + step, () => (pending -= step)), amt,
        mk('+' + step, () => (pending += step)), mk('+' + step * 4, () => (pending += step * 4)), mk(t.lastHand && t.R.lastAllIn ? tr(T('All in', '올인')) : tr(T('Max', '최대')), () => (pending = hi)));
      const go = el('button', 'btn gold', tr(T('Bet', '베팅'))); go.onclick = () => { sfx('chip_bet'); if (t.lastHand) lastGood = lastBetOk(t, t.bettor!, pending); t.placeBet(pending); void flow(); }; ctrl.append(go);
      const already = t.order().slice(0, t.betTurn).map(i => `${t.players[i].name} ${n0(t.bets[i])}`);
      info.append(el('div', '', already.length ? tr(T('Already bet: ', '먼저 건 사람: ')) + already.join(' · ') : tr(T('You bet first this hand.', '이번 판은 내가 먼저 건다.'))));
      if (coach) { info.append(el('div', 'coach', threatText())); const tip = coachMode.after ? '' : lastHandTip(); if (tip) info.append(el('div', 'coach', tip)); }
    } else if (t.phase === 'play' && t.seat === me) {
      const legal = t.legal(); const adv = t.advice();
      for (const a of legal) {
        const b = el('button', 'btn' + (coach && a === adv ? ' hint' : ''), tr(A[a])); b.onclick = () => { sfx('card_deal'); t.act(a); void flow(); }; ctrl.append(b);
      }
      if (coach) info.append(el('div', 'coach', f(T('Basic strategy: {a}', '기본 전략: {a}'), { a: tr(A[adv]) })));
    } else if (t.phase === 'settled' && t.players[me].out) {
      info.append(el('div', '', tr(T('Out of chips. The round plays on without you.', '칩이 다 떨어졌다. 라운드는 나 없이 계속된다.'))));
      const b = el('button', 'btn gold', tr(T('See the result', '결과 보기'))); b.onclick = () => { while (t.phase !== 'over') t.next(); void flow(); }; ctrl.append(b);
    } else if (t.phase === 'settled') {
      const b = el('button', 'btn gold', t.lastHand ? tr(T('Final standings', '최종 순위')) : tr(T('Next hand', '다음 판'))); b.onclick = () => { t.next(); void flow(); }; ctrl.append(b);
      const mine = t.hands[me].reduce((x, h) => x + (h.net ?? 0), 0);
      if (!t.players[me].out || mine) info.append(el('div', '', mine > 0 ? f(T('You won {n}.', '{n} 땄다.'), { n: n0(mine) }) : mine < 0 ? f(T('You lost {n}.', '{n} 잃었다.'), { n: n0(-mine) }) : tr(T('No change.', '변동 없음.'))));
      if (coach) info.append(el('div', 'coach', threatText()));
    } else if (t.phase === 'over') {
      const r = t.rankOf(me);
      info.append(el('div', 'tn-final', f(T('You finished #{r}.', '{r}위로 마쳤다.'), { r })));
      const b = el('button', 'btn gold', tr(T('Continue', '계속'))); b.onclick = () => o.onEnd(r, t, lastGood); ctrl.append(b);
    }
  }

  function render() { renderBoard(); renderTable(); renderCtrl(); }

  async function flow() {
    render();
    if (t.phase === 'settled' && t.hands[me].length) {
      const net = t.hands[me].reduce((x, h) => x + (h.net ?? 0), 0); const bet = t.hands[me].reduce((x, h) => x + h.bet, 0);
      payoff(root, net, { bet, unit: v => n0(Math.abs(v)), x: (me + 0.5) / 6 * 0.8 + 0.2, y: 0.55 });
      await sleep(200); render();
    }
  }

  t.runAiBets();
  void flow();
  return t;
}
