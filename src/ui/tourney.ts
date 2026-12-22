// 블랙잭 토너먼트 화면 (7부 59장 예선, 63장 결승). 순위판, 베팅 퍽, 사람 한 자리 + AI 다섯 자리.
// 칩은 토너먼트 칩이라 지갑과 상관없다. 코치는 기본 전략과 "넘어야 할 사람"을 보여 준다.
import { Xoshiro128, cryptoSeed } from '../core/rng';
import { handTotal, type Action } from '../games/blackjack';
import { coachMode } from './tablekit';
import { TourneyRules, TourneyTable, Style, lastBetOk, lastBetAdvice, lastHandOdds } from '../games/tournament';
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
  onEnd: (rank: number, t: TourneyTable, lastBetGood: boolean | null, review?: { bet: number; coach: number; pMine: number; pCoach: number; k: number }) => void;
  onLeave: () => void;
}

const A: Record<Action, L> = { hit: T('Hit', '히트'), stand: T('Stand', '스탠드'), double: T('Double', '더블'), split: T('Split', '스플릿'), surrender: T('Surrender', '서렌더') };
const RES: Record<string, L> = { blackjack: T('Blackjack', '블랙잭'), win: T('Win', '승'), push: T('Push', '푸시'), lose: T('Lose', '패'), bust: T('Bust', '버스트'), surrender: T('Surrender', '서렌더') };

export function tourneyScreen(stage: HTMLElement, o: TourneyOpts) {
  let lastGood: boolean | null = null; let review: { bet: number; coach: number; pMine: number; pCoach: number; k: number } | undefined;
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
    const a = lastBetAdvice(t, me); if (a.kind === 'none') return '';
    const pct = (x: number) => Math.round(x * 100);
    const k = t.R.advance;
    if (a.kind === 'min') return f(T('Bet the minimum. Played out against this table, it finishes in the top {k} about {p}% of the time; nothing bigger does better.', '최소로 걸자. 이 테이블과 끝까지 그려 보면 약 {p}%로 {k}등 안에 든다. 더 크게 걸어도 나아지지 않는다.'), { k, p: pct(a.p) });
    return f(T('Bet {x}. Played out against this table, it finishes in the top {k} about {p}% of the time; the minimum would give {m}%.', '{x}를 걸자. 이 테이블과 끝까지 그려 보면 약 {p}%로 {k}등 안에 든다. 최소로 걸면 {m}%.'), { x: n0(a.bet), k, p: pct(a.p), m: pct(a.pMin) });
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
      const go = el('button', 'btn gold', tr(T('Bet', '베팅'))); go.onclick = () => { sfx('chip_bet'); if (t.lastHand) { const i = t.bettor!; lastGood = lastBetOk(t, i, pending); const a = lastBetAdvice(t, i); review = { bet: pending, coach: a.bet, pMine: lastHandOdds(t, i, [pending])[0], pCoach: a.p, k: t.R.advance }; } t.placeBet(pending); void flow(); }; ctrl.append(go);
      const already = t.order().slice(0, t.betTurn).map(i => `${t.players[i].name} ${n0(t.bets[i])}`);
      info.append(el('div', '', already.length ? tr(T('Already bet: ', '먼저 건 사람: ')) + already.join(' · ') : tr(T('You bet first this hand.', '이번 판은 내가 먼저 건다.'))));
      if (t.lastHand) { const RK = '23456789TJQKA'; const SU = '♣♦♥♠'; info.append(el('div', 'freenote', tr(T('Ties go to the higher seating card: ', '동점이면 자리에서 뽑은 카드가 높은 쪽: ')) + t.players.map((p, k) => `${p.name} ${RK[Math.floor(t.tieDraw[k] / 4)]}${SU[t.tieDraw[k] % 4]}`).join(' · '))); }
      if (coach) { info.append(el('div', 'coach', threatText())); const tip = coachMode.after ? '' : lastHandTip(); if (tip) info.append(el('div', 'coach', tip)); }
    } else if (t.phase === 'play' && t.seat === me) {
      const legal = t.legal(); const adv = t.advice();
      for (const a of legal) {
        const b = el('button', 'btn' + (coach && a === adv ? ' hint' : ''), tr(A[a])); b.onclick = () => { sfx('card_deal'); t.act(a); void flow(); }; ctrl.append(b);
      }
      if (coach) info.append(el('div', 'coach', f(T('Basic strategy: {a}', '기본 전략: {a}'), { a: tr(A[adv]) })));
      // 마지막 판: 기본 전략은 기대값이고, 대회는 자리다. 이 판의 결과별로 내가 끝나는 칩과, 넘어야(지켜야) 할 선을 숫자로 보여 준다
      if (coach && t.lastHand && !coachMode.after) {
        const mine = t.players[me].chips, bet = t.bets[me];
        const st = t.standings(); const k = t.R.advance; const myRank = st.indexOf(me) + 1;
        const rv = myRank <= k ? st[k] : st[k - 1];
        if (rv !== undefined) {
          const line = t.players[rv].chips + (t.bets[rv] || 0);
          const parts = [f(T('Win: {w}. Lose: {l}.', '이기면 {w}, 지면 {l}.'), { w: n0(mine + bet), l: n0(mine - bet) })];
          if (legal.includes('double')) parts.push(f(T('Double and win: {d}; double and lose: {dl}.', '더블해서 이기면 {d}, 지면 {dl}.'), { d: n0(mine + 2 * bet), dl: n0(mine - 2 * bet) }));
          parts.push(f(T('{n} ends on {x} if they win. Pick the play that keeps you on the right side of that number, not just the one with the best average.', '{n}은(는) 이기면 {x}. 평균이 가장 좋은 수가 아니라 그 숫자의 맞는 쪽에 남는 수를 고르자.'), { n: t.players[rv].name, x: n0(line) }));
          info.append(el('div', 'coach', parts.join(' ')));
        }
      }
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
      const b = el('button', 'btn gold', tr(T('Continue', '계속'))); b.onclick = () => o.onEnd(r, t, lastGood, review); ctrl.append(b);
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
