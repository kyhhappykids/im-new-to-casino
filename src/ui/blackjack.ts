// 실버 랜턴 블랙잭 테이블 한 자리. 엔진(src/games/blackjack.ts)을 한 단계씩 움직이며 그린다.
// 흐름: 바이인 → 베팅 → 딜 → (인슈어런스) → 플레이어 행동 → 딜러 → 정산 → 다시 베팅 … → 컬러 업 → 현실 영수증
import { Card, cardStr } from '../core/cards';
import { Xoshiro128, cryptoSeed } from '../core/rng';
import {
  Action, actionEvs, BjRules, BlackjackRound, buildStrategy, handTotal, isBlackjack, LANTERN_RULES, makeShoe,
} from '../games/blackjack';
import { basicStrategyDecider } from '../games/blackjackDecider';
import { el, sleep } from './dom';
import { lang, money, t, Key } from './i18n';
import { sfx } from './sound';
import { coachMode, cutin, liveRail, logSession, railCounts } from './tablekit';
import { payoff } from './juice';

export interface BjVenue {
  svg: string;            // assets/tables/<svg>.svg 와 .zones.json
  header: string;         // 영수증 첫 줄
  rules: BjRules; min: number; max: number;
  /** 이 규칙의 하우스 엣지 (완벽한 기본 전략) */
  edge: number;
  /** 카지노가 손님 등급에 쓰는 가정 엣지와 콤프 환원율 (게임 속 정책) */
  ratedEdge: number; compRate: number;
  buyins: number[];
  /** 손 신호와 테이블 이름 문구에 쓰는 카지노 이름 */
  house: { en: string; ko: string };
}
/** 스토리 미션이 테이블에 거는 갈고리. 자유 모드에서는 비어 있다 */
export interface BjHooks {
  onDecision?(d: { soft: boolean; pair: boolean; total: number; best: Action; chosen: Action }): void;
  onRound?(r: { net: number; rounds: number; handle: number; result: number }): void;
  onTip?(kind: 'dealer' | 'drink' | 'ticket' | 'skip' | 'none'): void;
  /** 미션 진행 표시 */
  status?(): string;
  /** 딜러 팁 버튼과 칵테일 서버 */
  tips?: boolean;
  /** 앉기 전에 정하는 손실 한도와 시간(판 수) */
  budget?: { loss: number; rounds: number };
  onBudget?(e: 'limit' | 'time' | 'broke'): void;
  /** 이 판 수가 지나면 저절로 일어서 영수증을 보인다 (프롤로그) */
  endAfter?: number;
  /** 바이인 창 없이 이 금액으로 앉는다 */
  autoBuyin?: number;
  /** 코치를 꺼 둔 채 시작 */
  coachOff?: boolean;
  /** 앞면으로 보인 카드마다 (카운팅 미션) */
  onCard?(c: Card): void;
  /** 훈련 슈: 이번 판의 카드 [내 첫 장, 딜러 업카드, 내 둘째 장, 딜러 홀] (없으면 보통 슈) */
  rig?(hand: number): Card[] | null;
}
/** 실버 랜턴: 6덱 S17 DAS 3:2, 엣지 0.43% (4천만 판 시뮬레이션, VERIFY_REPORT.md) */
export const SILVER_LANTERN_BJ: BjVenue = {
  svg: 'blackjack_silver_lantern', header: 'SILVER LANTERN · BLACKJACK $5–$500 · 6D S17 DAS 3:2', rules: LANTERN_RULES, min: 5, max: 500,
  edge: 0.0043, ratedEdge: 0.02, compRate: 0.3, buyins: [200, 300, 500], house: { en: 'Silver Lantern', ko: '실버 랜턴' },
};
const DENOMS = [1000, 500, 100, 25, 5, 1, 0.5];
const DEAL_MS = 260;

interface Zones { seats: { seat: number; x: number; y: number; cards: [number, number] }[]; playerSeat: number; dealerCards: [number, number]; shoe: [number, number]; }

/** 칩 더미를 큰 칩부터 나눈다. 0.5는 반 달러 동전 */
export function breakdown(amount: number): number[] {
  const out: number[] = []; let left = Math.round(amount * 2) / 2;
  for (const d of DENOMS) while (left >= d - 1e-9) { out.push(d); left = Math.round((left - d) * 2) / 2; }
  return out;
}

interface Stats { rounds: number; handle: number; mistakes: number; missCost: number; result: number; }

export async function blackjackScreen(stage: HTMLElement, wallet: { cash: number }, onExit: () => void, V: BjVenue = SILVER_LANTERN_BJ, H: BjHooks = {}) {
  const RULES = V.rules, MIN = V.min, MAX = V.max, EDGE = V.edge, RATED_EDGE = V.ratedEdge, COMP_RATE = V.compRate;
  stage.innerHTML = '';
  const root = el('div', 'screen felt');
  stage.append(root);
  const [svgText, zones] = await Promise.all([
    fetch(`assets/tables/${V.svg}.svg`).then(r => r.text()),
    fetch(`assets/tables/${V.svg}.zones.json`).then(r => r.json() as Promise<Zones>),
  ]);
  root.innerHTML = svgText;
  const seat = zones.seats.find(s => s.seat === zones.playerSeat)!;
  const cardLayer = el('div', 'layer'); const chipLayer = el('div', 'layer'); const ui = el('div', 'layer');
  root.append(chipLayer, cardLayer, ui);

  const rng = new Xoshiro128(cryptoSeed());
  const shoe = makeShoe(RULES, rng);
  const SIZE = shoe.size;
  const S = buildStrategy(RULES);
  const coachPick = basicStrategyDecider(RULES);

  let rail = 0;          // 레일 위 칩 총액
  let bet = 0, lastBet = 0;
  let round: BlackjackRound | null = null; let lastRound: BlackjackRound | null = null;
  let busy = false;
  let coachOn = !H.coachOff;
  let coachNote = '';
  const stats: Stats = { rounds: 0, handle: 0, mistakes: 0, missCost: 0, result: 0 };
  const shown = new Map<string, HTMLElement>();   // 화면에 놓인 카드

  // ---------------------------------------------------------------- HUD
  const hud = el('div', 'hud'); ui.append(hud);
  const msg = el('div', 'msg'); ui.append(msg);
  const railBox = el('div', 'railchips'); ui.append(railBox);
  const actions = el('div', 'actions'); ui.append(actions);
  const coachBox = el('div', 'coachbox'); ui.append(coachBox);
  const top = el('div', 'topbtns'); ui.append(top);
  const coachBtn = el('button', 'btn small') as HTMLButtonElement;
  coachBtn.onclick = () => { coachOn = !coachOn; sfx('ui_click'); draw(); };
  top.append(coachBtn);
  const missionBox = el('div', 'missionbox'); ui.append(missionBox);
  let toke = 0; let tipped = 0; let startBank = 0; let budgetDone = false;
  const tokeBtn = el('button', 'btn small') as HTMLButtonElement;
  tokeBtn.onclick = () => { if (busy || round || rail < 1 || toke) return; toke = 1; rail -= 1; sfx('chip_bet'); H.onTip?.('dealer'); draw(); };
  if (H.tips) top.append(tokeBtn);

  let msgTimer = 0;
  function say(s: string, ms = 1800) {
    msg.textContent = s; msg.classList.add('show');
    clearTimeout(msgTimer);
    if (ms > 0) msgTimer = window.setTimeout(() => msg.classList.remove('show'), ms);
  }

  function drawHud() {
    const left = RULES.csm ? SIZE : Math.max(0, shoe.remaining - Math.round(SIZE * (1 - RULES.penetration)));
    hud.innerHTML = '';
    hud.append(
      line(t('rail'), money(rail)), line(t('wallet'), money(wallet.cash)), line(t('yourBet'), money(currentBetTotal())),
      el('div', '', RULES.csm ? (lang === 'ko' ? '연속 셔플 기계: 판마다 섞는다' : 'Continuous shuffler: every hand') : `${t('shoe')}: ${t('cardsLeft', { n: left })}`),
    );
    const bar = el('div', 'shoebar'); const fill = el('i');
    fill.style.width = RULES.csm ? '100%' : `${(100 * left) / (SIZE * RULES.penetration)}%`;
    bar.append(fill); hud.append(bar);
  }
  function line(a: string, b: string) { const d = el('div', '', a); d.append(el('b', '', b)); return d; }
  function currentBetTotal() { return round ? round.hands.reduce((s, h) => s + h.bet, 0) + round.insurance : bet; }
  const lammers: { x: number; y: number; amt: number }[] = [];

  function drawRail() {
    railBox.innerHTML = '';
    const counts = railCounts(rail, H.tips ? 1 : MIN); // 팁을 주는 미션은 $1 칩도 섞어 준다
    for (const d of [1, 5, 25, 100, 500]) {
      const n = counts.get(d) ?? 0;
      const canBet = !round && !busy && rail >= d && bet + d <= MAX;
      const s = el('div', 'stack' + (canBet ? '' : ' off'));
      const shownN = Math.min(Math.max(n, 1), 8);
      for (let i = 0; i < shownN; i++) {
        const img = el('img') as HTMLImageElement; img.src = `assets/chips/sl_${d}.svg`; img.style.bottom = `${18 + i * 5}px`;
        if (n === 0) img.style.opacity = '.25';
        s.append(img);
      }
      s.append(el('div', 'n', `$${d} × ${n}`));
      if (canBet) s.onclick = () => { rail -= d; bet += d; sfx('chip_bet'); draw(); };
      railBox.append(s);
    }
    const halves = counts.get(0.5) ?? 0;
    if (halves) { const s = el('div', 'stack off'); const c = el('div', 'coin'); c.style.left = '31px'; c.style.top = '40px'; s.append(c, el('div', 'n', `50¢ × ${halves}`)); railBox.append(s); }
  }

  function drawBetChips() {
    chipLayer.innerHTML = '';
    const spots: { amt: number; x: number; y: number }[] = [];
    if (!round) spots.push({ amt: bet, x: seat.x, y: seat.y });
    else {
      const n = round.hands.length;
      round.hands.forEach((h, i) => {
        const hx = handX(i, n);
        const paidDouble = h.doubled && h.bet > h.unit - 1e-9 && h.bet >= 2 * h.unit - 1e-9;
        spots.push({ amt: paidDouble ? h.bet - h.unit : h.bet, x: hx, y: seat.y });
        if (paidDouble) spots.push({ amt: h.unit, x: hx + 40, y: seat.y + 22 });
        if (h.free > 0) lammers.push({ x: hx + (h.bet > 0 ? 40 : 0), y: seat.y + (h.bet > 0 ? 22 : 0), amt: h.free });
      });
      if (round.insurance) spots.push({ amt: round.insurance, x: seat.x, y: 316 });
    }
    for (const lm of lammers.splice(0)) { // 프리 벳: 하우스가 대신 건 노란 래머
      const d = el('div', 'lammer', lang === 'ko' ? '공짜' : 'FREE'); d.style.left = `${lm.x}px`; d.style.top = `${lm.y}px`; chipLayer.append(d);
      const lab = el('div', 'betlabel', money(lm.amt)); lab.style.left = `${lm.x}px`; lab.style.top = `${lm.y + 26}px`; chipLayer.append(lab);
    }
    for (const sp of spots) {
      if (sp.amt <= 0) continue;
      const pieces = breakdown(sp.amt).reverse(); // 큰 칩이 아래
      pieces.slice(0, 14).forEach((d, i) => {
        if (d === 0.5) { const c = el('div', 'coin'); c.style.left = `${sp.x + 28}px`; c.style.top = `${sp.y + 6}px`; chipLayer.append(c); return; }
        const img = el('img', 'chip') as HTMLImageElement; img.src = `assets/chips/sl_${d}.svg`;
        img.style.left = `${sp.x}px`; img.style.top = `${sp.y - i * 5}px`;
        chipLayer.append(img);
      });
      const lab = el('div', 'betlabel', money(sp.amt)); lab.style.left = `${sp.x}px`; lab.style.top = `${sp.y + 26}px`;
      chipLayer.append(lab);
    }
  }

  // ---------------------------------------------------------------- cards
  function handX(i: number, n: number) { return seat.cards[0] + (i - (n - 1) / 2) * 150; }
  function playerPos(h: number, i: number, n: number): [number, number] { return [handX(h, n) + i * 22, seat.cards[1] - i * 24]; }
  function dealerPos(i: number): [number, number] { return [zones.dealerCards[0] - 40 + i * 50, zones.dealerCards[1]]; }

  function makeCard(key: string, c: Card, down: boolean): HTMLElement {
    const d = el('div', 'card' + (down ? ' down' : ''));
    const face = el('img', 'face') as HTMLImageElement; face.src = `assets/cards/card_${cardStr(c)}.svg`;
    const back = el('img', 'back') as HTMLImageElement; back.src = 'assets/cards/back_default.svg';
    d.append(face, back);
    d.style.left = `${zones.shoe[0]}px`; d.style.top = `${zones.shoe[1]}px`;
    d.dataset.key = key;
    cardLayer.append(d); shown.set(key, d);
    return d;
  }
  function place(d: HTMLElement, [x, y]: [number, number], z: number) { d.style.left = `${x}px`; d.style.top = `${y}px`; d.style.zIndex = String(z); }

  /** 아직 화면에 없는 카드를 순서대로 날려 보낸다. 첫 딜은 플레이어, 딜러, 플레이어, 딜러(홀 카드) 순 */
  async function dealNew(dealerVisible: number) {
    if (!round) return;
    const n = round.hands.length;
    const want: { key: string; c: Card; pos: [number, number]; down: boolean; z: number }[] = [];
    round.hands.forEach((h, hi) => h.cards.forEach((c, i) => want.push({ key: `p${hi}-${i}`, c, pos: playerPos(hi, i, n), down: false, z: 10 + i })));
    round.dealer.slice(0, dealerVisible).forEach((c, i) => want.push({ key: `d-${i}`, c, pos: dealerPos(i), down: i === 1 && !round!.holeRevealed, z: 10 + i }));
    const first = shown.size === 0;
    if (first) { const order = ['p0-0', 'd-0', 'p0-1', 'd-1']; want.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key)); }
    for (const w of want) {
      const have = shown.get(w.key);
      if (have) { place(have, w.pos, w.z); continue; }
      const d = makeCard(w.key, w.c, w.down);
      if (!w.down) H.onCard?.(w.c);
      sfx('card_deal', 0.6);
      requestAnimationFrame(() => requestAnimationFrame(() => place(d, w.pos, w.z)));
      await sleep(DEAL_MS);
    }
  }

  function drawTotals() {
    cardLayer.querySelectorAll('.total').forEach(e => e.remove());
    const rr = round ?? lastRound; if (!rr) return;
    const n = rr.hands.length;
    rr.hands.forEach((h, hi) => {
      const shownCards = h.cards.filter((_, i) => shown.has(`p${hi}-${i}`));
      if (shownCards.length < 2 && !h.fromSplit) return;
      const { total, soft } = handTotal(shownCards);
      let s = soft && total < 21 ? t('soft', { n: total }) : String(total);
      let cls = 'total';
      if (isBlackjack(h.cards) && !h.fromSplit && n === 1) { s = t('bj'); cls += ' good'; }
      else if (total > 21) { s = t('bust'); cls += ' bad'; }
      if (rr!.phase === 'player' && hi === rr!.active) cls += ' active';
      const tag = el('div', cls, s);
      const [x, y] = playerPos(hi, 0, n);
      tag.style.left = `${x}px`; tag.style.top = `${y + 62}px`;
      cardLayer.append(tag);
    });
    const dShown = rr.dealer.filter((_, i) => shown.has(`d-${i}`) && (i !== 1 || rr!.holeRevealed));
    if (dShown.length) {
      const { total, soft } = handTotal(dShown);
      const tag = el('div', 'total' + (total > 21 ? ' bad' : ''), total > 21 ? t('bust') : soft && total < 21 && rr.holeRevealed ? t('soft', { n: total }) : String(total));
      tag.style.left = `${zones.dealerCards[0]}px`; tag.style.top = `${zones.dealerCards[1] + 60}px`;
      cardLayer.append(tag);
    }
  }

  // ---------------------------------------------------------------- buttons
  function btn(label: string, cls: string, on: () => void, sig?: string, enabled = true) {
    const b = el('button', 'btn ' + cls) as HTMLButtonElement;
    b.append(document.createTextNode(label));
    if (sig) b.append(el('span', 'sig', sig));
    b.disabled = !enabled || busy;
    b.onclick = () => { if (!busy) on(); };
    return b;
  }
  function drawActions() {
    actions.innerHTML = '';
    if (!round) {
      const r1 = el('div', 'row');
      r1.append(btn(t('clear'), '', () => { rail += bet; bet = 0; sfx('chip_bet'); draw(); }, undefined, bet > 0),
        btn(t('rebet'), '', () => { const b = Math.min(lastBet, rail + bet); rail += bet - b; bet = b; sfx('chip_bet'); draw(); }, undefined, lastBet > 0 && rail + bet >= lastBet && bet !== lastBet));
      const r2 = el('div', 'row');
      r2.append(btn(t('deal'), 'gold', () => void startRound(), undefined, bet >= MIN && bet <= MAX));
      const r3 = el('div', 'row');
      r3.append(btn(t('leave'), 'red', () => void leave(), undefined, true));
      actions.append(r1, r2, r3);
      return;
    }
    if (round.phase === 'insurance') {
      const r = el('div', 'row');
      const cost = round.hands[0].bet / 2;
      r.append(btn(t('yes'), '', () => void insure(true), undefined, rail >= cost), btn(t('no'), 'gold' + (coachOn && !coachMode.after ? ' hint' : ''), () => void insure(false)));
      actions.append(r);
      return;
    }
    if (round.phase !== 'player') return;
    const legal = round.legal();
    const best = coachOn && !coachMode.after ? coachPick(round.context()) : null;
    const extra = round.current.doubled ? round.current.bet : round.current.unit;
    const can = (a: Action) => legal.includes(a) && (a === 'double' || a === 'split' ? round!.isFree(a) || rail >= (a === 'double' ? extra : round!.current.unit) : true);
    const ko = lang === 'ko';
    const mk = (a: Action, k: Key, sig: Key) => btn(t(k) + (round!.isFree(a) ? (ko ? ' (공짜)' : ' (free)') : ''), best === a ? 'hint' : '', () => void act(a), t(sig), can(a));
    const r1 = el('div', 'row'); r1.append(mk('hit', 'hit', 'sigHit'), mk('stand', 'stand', 'sigStand'));
    const r2 = el('div', 'row'); r2.append(mk('double', 'double', 'sigDouble'), mk('split', 'split', 'sigSplit'));
    actions.append(r1, r2);
    if (legal.includes('surrender')) { const resc = round.current.doubled; const r3 = el('div', 'row'); r3.append(btn(resc ? (ko ? '레스큐 (더블한 만큼 돌려받기)' : 'Rescue (take the double back)') : ko ? '항복 (절반 돌려받기)' : 'Surrender (half back)', best === 'surrender' ? 'hint' : '', () => void act('surrender'), ko ? '말로: “서렌더”' : 'say “surrender”', true)); actions.append(r3); }
  }

  function drawCoach() {
    coachBtn.textContent = coachOn ? t('coachOn') : t('coachOff');
    coachBox.style.display = coachOn ? '' : 'none';
    if (!coachOn) return;
    coachBox.innerHTML = '';
    coachBox.append(el('h4', '', t('coach')));
    if (coachMode.after && (round?.phase === 'insurance' || round?.phase === 'player')) coachBox.append(el('div', '', lang === 'ko' ? '판단은 내 몫. 코치는 고른 뒤에 돌아본다.' : 'Your call. The coach reviews it after you choose.'));
    else if (round?.phase === 'insurance') coachBox.append(el('div', '', t('coachInsurance')));
    else if (round?.phase === 'player') {
      const ctx = round.context();
      const evs = actionEvs(S, ctx);
      const best = coachPick(ctx);
      coachBox.append(el('div', '', t('coachBest', { a: t(best as Key) })));
      coachBox.append(el('div', 'note', t('coachEv')));
      const g = el('div', 'ev');
      for (const [a, v] of Object.entries(evs).sort((x, y) => (y[1] ?? 0) - (x[1] ?? 0))) {
        if (!round.legal().includes(a as Action)) continue;
        g.append(el('span', a === best ? 'best' : '', t(a as Key)), el('span', a === best ? 'best' : '', `${(v! >= 0 ? '+' : '')}${(v! * 100).toFixed(1)}¢`));
      }
      coachBox.append(g);
    } else coachBox.append(el('div', '', t('coachBet')));
    if (coachNote) coachBox.append(el('div', 'note', coachNote));
  }

  function draw() {
    drawHud(); drawRail(); drawBetChips(); drawActions(); drawCoach(); drawTotals();
    missionBox.style.display = H.status ? '' : 'none';
    if (H.status) missionBox.textContent = H.status();
    tokeBtn.textContent = lang === 'ko' ? '딜러 몫 $1 걸기' : 'Bet $1 for the dealer';
    tokeBtn.disabled = busy || !!round || !!toke || rail < 1;
    if (toke) { const img = el('img', 'chip') as HTMLImageElement; img.src = 'assets/chips/sl_1.svg'; img.style.left = `${seat.x}px`; img.style.top = `${seat.y + 58}px`; img.style.width = img.style.height = '30px'; img.style.margin = '-15px 0 0 -15px'; chipLayer.append(img); }
  }

  // ---------------------------------------------------------------- round flow
  let keepCards = false;
  async function startRound() {
    lastRound = null;
    if (keepCards) { keepCards = false; for (const d of shown.values()) { d.style.transition = 'opacity .2s'; d.style.opacity = '0'; } await sleep(200); cardLayer.innerHTML = ''; shown.clear(); }
    busy = true; coachNote = '';
    lastBet = bet;
    if (RULES.csm) shoe.reshuffle();
    else if (shoe.needsShuffle) { say(t('shuffle'), 1600); sfx('card_shuffle'); await sleep(1700); shoe.reshuffle(); }
    { const rc = H.rig?.(stats.rounds + 1); if (rc) shoe.preset(rc); }
    round = new BlackjackRound(shoe, RULES, bet);
    bet = 0;
    stats.rounds++;
    draw();
    await dealNew(2);
    drawTotals();
    busy = false;
    if (round.phase === 'insurance') {
      say(isBlackjack(round.hands[0].cards) ? t('evenMoneyQ') : t('insuranceQ', { amt: money(round.hands[0].bet / 2) }), 0);
      draw(); return;
    }
    await afterDealChecks();
  }

  async function insure(take: boolean) {
    if (!round) return;
    busy = true;
    msg.classList.remove('show');
    if (take) {
      rail -= round.hands[0].bet / 2; sfx('chip_bet');
      stats.mistakes++; stats.missCost += round.hands[0].bet / 2 / 13;
      coachNote = t('mistake', { amt: money(round2(round.hands[0].bet / 2 / 13)) });
    }
    round.insure(take);
    draw();
    await afterDealChecks();
  }

  async function afterDealChecks() {
    if (!round) return;
    const upV = handTotal([round.dealer[0]]).total;
    if (upV >= 10 && !isBlackjack(round.hands[0].cards)) {
      busy = true; draw();
      await sleep(500);
      if (!round.dealerBlackjack) say(t('peekNo'), 1300);
    }
    if (round.phase === 'settled') { await finishRound(); return; }
    busy = false; draw();
  }

  async function act(a: Action) {
    if (!round || round.phase !== 'player') return;
    busy = true;
    const ctx = round.context();
    const best = coachPick(ctx);
    { const ht = handTotal(ctx.cards); H.onDecision?.({ soft: ht.soft, pair: ctx.canSplit, total: ht.total, best, chosen: a }); }
    if (a !== best && (!ctx.doubled || S.doubledEvs)) { // 스패니시 21은 리더블·레스큐도 채점한다
      const evs = actionEvs(S, ctx);
      const loss = Math.max(0, (evs[best] ?? 0) - (evs[a] ?? 0)) * round.current.bet;
      stats.mistakes++; stats.missCost += loss;
      const ht = handTotal(ctx.cards); const uv = handTotal([round.dealer[0]]).total; const ko = lang === 'ko';
      const pv = ctx.canSplit && ctx.cards.length === 2 ? handTotal([ctx.cards[0]]).total : 0;
      const hand = pv ? (ko ? `페어 ${pv === 11 ? 'A' : pv}` : `a pair of ${pv === 11 ? 'aces' : pv + 's'}`) : (ko ? `${ht.soft ? '소프트' : '하드'} ${ht.total}` : `${ht.soft ? 'soft' : 'hard'} ${ht.total}`);
      const nm = (x: Action) => ctx.doubled && x === 'double' ? (ko ? '리더블' : 'redouble') : ctx.doubled && x === 'surrender' ? (ko ? '레스큐' : 'rescue') : t(x as Key);
      coachNote = t('mistake', { amt: money(round2(loss)), best: nm(best).toUpperCase(), you: nm(a).toLowerCase(), hand, up: uv === 11 ? (ko ? 'A' : 'ace') : String(uv) });
    } else coachNote = t('good');
    if ((a === 'double' || a === 'split') && !round.isFree(a)) { rail -= a === 'double' && round.current.doubled ? round.current.bet : round.current.unit; sfx('chip_bet'); } // 리더블은 지금 걸린 금액 전체를 한 번 더
    else if (a === 'double' || a === 'split') { sfx('chip_bet'); coachNote += (lang === 'ko' ? ' 하우스가 공짜 래머를 놓았다.' : ' The house puts down a free lammer.'); }
    if (a === 'split') {
      // 둘째 카드는 새 손으로 옮겨 간다: 화면의 카드도 이름을 바꿔 그대로 쓴다
      const hi = round.active; const n = round.hands.length;
      for (let h = n - 1; h > hi; h--) for (let i = 0; i < 12; i++) rename(`p${h}-${i}`, `p${h + 1}-${i}`);
      rename(`p${hi}-1`, `p${hi + 1}-0`);
    }
    round.act(a);
    draw();
    await dealNew(2);
    drawTotals();
    if ((round.phase as string) === 'settled') { await finishRound(); return; } // act()가 phase를 바꾼다
    busy = false; draw();
  }
  function rename(from: string, to: string) { const d = shown.get(from); if (d) { shown.delete(from); shown.set(to, d); d.dataset.key = to; } }

  async function finishRound() {
    if (!round) return;
    busy = true; draw();
    // 홀 카드를 뒤집고, 딜러가 더 받은 카드를 한 장씩
    const hole = shown.get('d-1');
    if (hole) { await sleep(350); hole.classList.remove('down'); sfx('card_flip'); H.onCard?.(round.dealer[1]); }
    drawTotals();
    for (let i = 2; i < round.dealer.length; i++) { await sleep(450); await dealNew(i + 1); drawTotals(); }
    await sleep(450);
    // 정산
    const lines: string[] = [];
    let back = 0;
    for (const h of round.hands) {
      stats.handle += h.bet;
      const net = h.net ?? 0;
      if (h.result === 'blackjack') lines.push(t('rBlackjack', { amt: money(net) }));
      else if (h.result === 'win' && h.bonus) lines.push((lang === 'ko' ? `보너스 21 (${h.bonus})! +` : `Bonus 21 (${h.bonus})! +`) + money(net));
      else if (h.result === 'win') lines.push(t('rWin', { amt: money(net) }));
      else if (h.result === 'push' && RULES.variant === 'freebet' && handTotal(round.dealer).total === 22) lines.push(lang === 'ko' ? '딜러 22: 푸시' : 'Dealer 22: push');
      else if (h.result === 'surrender') lines.push(lang === 'ko' ? `항복: −${money(-net)}` : `Surrender: −${money(-net)}`);
      else if (h.result === 'push') lines.push(t('rPush'));
      else if (h.result === 'bust') lines.push(t('rBust', { amt: money(-net) }));
      else lines.push(t('rLose', { amt: money(-net) }));
      back += h.bet + net;  // 이긴 손은 원금과 상금, 푸시는 원금
    }
    if (round.hands.some(h => h.result === 'blackjack')) await cutin(ui, 'blackjack');
    else if (round.hands.some(h => h.result === 'bust')) await cutin(ui, 'bust');
    if (round.insurance) {
      stats.handle += round.insurance;
      lines.push(round.insuranceNet > 0 ? t('rInsWin', { amt: money(round.insuranceNet) }) : t('rInsLose', { amt: money(round.insurance) }));
      if (round.insuranceNet > 0) back += round.insurance + round.insuranceNet;
    }
    if (round.dealerBlackjack) lines.unshift(t('dealerBj'));
    if (toke) { // 딜러 몫: 첫 손이 이기면 딜러가 가져가고(상금도 딜러 것), 지면 하우스가, 비기면 돌아온다
      const r0 = round.hands[0].result;
      if (r0 === 'push') rail += toke; else tipped += toke;
      if (r0 === 'win' || r0 === 'blackjack') lines.push(lang === 'ko' ? '딜러: “딜러들을 대신해 감사합니다.”' : 'Dealer: “Thank you for the dealers.”');
      toke = 0;
    }
    stats.result += round.net;
    say(lines.join('  ·  '), 2600);
    payoff(root, round.net, { bet: round.hands.reduce((s, h) => s + h.bet, 0) || undefined });
    rail += back;
    await sleep(500);
    // 카드는 다음 딜까지 그대로 둔다: 무엇에 졌는지 볼 수 있게. 치우는 건 startRound
    keepCards = true; lastRound = round;
    round = null;
    // 다음 베팅은 손님이 직접: 칩을 누르거나 “같은 베팅” (자동으로 올려 두면 칩을 누를 때 모르게 늘어난다)
    busy = false; draw();
    H.onRound?.({ net: round2(stats.result), rounds: stats.rounds, handle: stats.handle, result: stats.result });
    if (H.tips && stats.rounds % 8 === 6) await cocktail(); // 마리솔은 6판째, 14판째, …
    if (H.budget && !budgetDone) await checkBudget();
    if (H.endAfter && stats.rounds >= H.endAfter) { void leave(); return; }
    draw();
  }

  /** 칵테일 서버가 열 판마다 들른다. 팁은 결과에 영향이 없다 */
  function cocktail(): Promise<void> {
    return new Promise(res => {
      const ko = lang === 'ko';
      const m = el('div', 'modal'); const p = el('div', 'panel');
      p.append(el('h3', '', ko ? '마리솔' : 'Marisol'), el('p', '', ko ? '“뭐 좀 마실래요? 음료는 공짜예요.”' : '“Can I get you anything? Drinks are on the house.”'));
      const row = el('div', 'row');
      const pick = (kind: 'drink' | 'ticket' | 'skip' | 'none', cost: number) => () => { if (rail < cost) return; rail -= cost; tipped += cost; H.onTip?.(kind); m.remove(); draw(); res(); };
      row.append(btn(ko ? '커피, 팁 $1 칩' : 'Coffee, $1 chip tip', 'gold', pick('drink', 1), undefined, rail >= 1),
        btn(ko ? '커피, 40센트 슬롯 티켓으로 팁' : 'Coffee, tip a 40¢ slot ticket', '', pick('ticket', 0.4)),
        btn(ko ? '커피, 팁 없이' : 'Coffee, no tip', '', pick('skip', 0)),
        btn(ko ? '괜찮아요' : 'No thanks', '', pick('none', 0)));
      p.append(row); m.append(p); ui.append(m);
    });
  }

  /** 정한 손실 한도와 시간을 확인한다 */
  function checkBudget(): Promise<void> {
    const b = H.budget!; const ko = lang === 'ko';
    const lost = startBank - (rail + bet);
    const hitLimit = lost >= b.loss, timeUp = stats.rounds >= b.rounds;
    if (!hitLimit && !timeUp) return Promise.resolve();
    return new Promise(res => {
      const m = el('div', 'modal'); const p = el('div', 'panel');
      p.append(el('h3', '', hitLimit ? (ko ? '손실 한도에 닿았다' : 'You hit your loss limit') : (ko ? '정한 시간이 됐다' : 'Time is up')),
        el('p', '', hitLimit ? (ko ? `정한 한도 ${money(b.loss)}를 다 썼다.` : `You set ${money(b.loss)} and it is gone.`) : (ko ? `${b.rounds}판. 정한 만큼 쳤다.` : `${b.rounds} hands: the time you set.`)));
      const row = el('div', 'row');
      row.append(btn(ko ? '일어선다' : 'Stand up', 'gold', () => { budgetDone = true; m.remove(); H.onBudget?.(hitLimit ? 'limit' : 'time'); res(); void leave(); }),
        btn(ko ? '조금만 더' : 'Just a little more', 'red', () => { budgetDone = true; m.remove(); H.onBudget?.('broke'); res(); }));
      p.append(row); m.append(p); ui.append(m);
    });
  }

  // ---------------------------------------------------------------- buy-in and leaving
  function buyin(): Promise<void> {
    return new Promise(resolve => {
      const need = MIN * 40;
      const m = el('div', 'modal'); const p = el('div', 'panel');
      p.append(el('h3', '', t('buyinTitle')), el('p', '', t('buyinBody')), el('p', '', t('buyinRule', { min: money(MIN), need: money(need) })), el('p', '', t('buyinWallet', { wallet: money(wallet.cash) })));
      const row = el('div', 'row');
      for (const amt of V.buyins) {
        row.append(btn(t('buyinBtn', { amt: money(amt) }), amt === need ? 'gold' : '', async () => {
          wallet.cash -= amt; m.remove(); sfx('bill_count');
          say(t('dealerChange', { amt: money(amt) }), 1200); await sleep(1100);
          say(t('pitOk'), 900); await sleep(800);
          rail += amt; startBank = amt; liveRail.get = () => rail; sfx('chip_riffle'); draw(); resolve(); // 칩은 총액으로 들고, 보일 때만 나눈다
        }, undefined, wallet.cash >= amt));
      }
      p.append(row); m.append(p); ui.append(m);
    });
  }

  async function leave() {
    rail += bet; bet = 0; draw();
    const m = el('div', 'modal'); const p = el('div', 'panel receipt');
    const hours = stats.rounds / 60;
    const avg = stats.rounds ? stats.handle / stats.rounds : 0;
    const expected = stats.handle * EDGE + stats.missCost;
    // 피트는 실제 플레이를 본다: 엣지 + 실수 비용, 최소 1%. 완벽한 기본 전략은 콤프가 작다 (7부 노트)
    const rate = stats.handle ? Math.max(0.01, Math.min(RATED_EDGE, EDGE + stats.missCost / stats.handle)) : RATED_EDGE;
    const theo = avg * stats.rounds * rate;
    const L = (a: string, b: string, sub?: string) => { const d = el('div', 'line'); d.append(el('span', '', a), el('b', '', b)); p.append(d); if (sub) p.append(el('div', 'sub', sub)); };
    p.append(el('h3', '', '— ' + t('receipt').toUpperCase() + ' —'), el('div', 'sub', V.header), el('hr'));
    L(t('rounds'), String(stats.rounds));
    L(t('timeAt'), t('minutes', { n: Math.round(hours * 60) }));
    L(t('handle'), money(round2(stats.handle)));
    L(t('avgBet'), money(round2(avg)));
    p.append(el('hr'));
    L(t('result'), (stats.result >= 0 ? '+' : '') + money(round2(stats.result)));
    L(t('expected'), '−' + money(round2(expected)), t('expectedNote', { edge: (EDGE * 100).toFixed(2), miss: money(round2(stats.missCost)), n: stats.mistakes }));
    L(t('luck'), (stats.result + expected >= 0 ? '+' : '') + money(round2(stats.result + expected)), t('luckNote'));
    p.append(el('hr'));
    L(t('theo'), money(round2(theo)), t('theoNote', { house: lang === 'ko' ? V.house.ko : V.house.en, pct: (rate * 100).toFixed(2), max: (RATED_EDGE * 100).toFixed(1).replace(/\.0$/, '') }));
    L(t('comp'), money(round2(theo * COMP_RATE)), t('compNote'));
    if (tipped) L(lang === 'ko' ? '팁 (딜러·서버)' : 'Tips (dealers and server)', money(round2(tipped)));
    p.append(el('hr'));
    const row = el('div', 'row');
    row.append(btn(t('cashOut'), 'gold', () => { wallet.cash += rail; rail = 0; sfx('bill_count'); m.remove(); logSession({ theo, comp: theo * COMP_RATE, minutes: hours * 60, result: stats.result, handle: stats.handle, expected }); onExit(); }));
    // 정해진 판 수가 끝난 장면(프롤로그)에서는 테이블로 돌아가지 않는다
    if (!(H.endAfter && stats.rounds >= H.endAfter)) row.append(btn(t('again'), '', () => { m.remove(); draw(); }));
    p.append(row); m.append(p); ui.append(m);
  }

  draw();
  if (H.autoBuyin && wallet.cash >= H.autoBuyin) { wallet.cash -= H.autoBuyin; rail = startBank = H.autoBuyin; liveRail.get = () => rail; sfx('chip_riffle'); draw(); } else await buyin();
}

function round2(n: number) { return Math.round(n * 100) / 100; }
