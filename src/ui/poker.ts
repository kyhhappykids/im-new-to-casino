// 아우렐리안 포커룸: $1/$2 노리밋 홀덤 캐시, 9인 테이블. 엔진과 AI는 전작 「포커 처음인데요!」 것을 그대로 쓴다 (src/poker).
// 하우스는 판돈의 일부(레이크)를 가져간다: 10%를 $1 단위로 최대 $5, 팟이 $20이 되면 잭팟 적립 $1, 플랍이 안 열리면 안 걷는다.
// 근거: PokerNews 라스베이거스 포커룸 레이크 비교, 캐시 게임 $1/$2 바이인 $100~$300.
import { CharacterBot, viewFor } from '../poker/ai/bot.ts';
import { equity } from '../poker/ai/equity.ts';
import { ROOM, ROOM_MIX } from '../poker/ai/profile.ts';
import { cardToString, type Card } from '../poker/cards.ts';
import { describeScore, evaluate } from '../poker/evaluator.ts';
import type { Action, Hand } from '../poker/hand.ts';
import { Rng } from '../poker/rng.ts';
import { Table } from '../poker/table.ts';
import { cryptoSeed } from '../core/rng';
import { el, fast, sleep } from './dom';
import { lang, money } from './i18n';
import { sfx } from './sound';
import { button, L, liveRail, receipt, tr } from './tablekit';
import { burst } from './juice';

const SB = 1, BB = 2, BUYIN_MIN = 100; // 바이인 $100~$300
const RAKE_PCT = 0.1, RAKE_CAP = 5, JACKPOT_DROP = 1, JACKPOT_AT = 20;
const HANDS_PER_HOUR = 30, COMP_PER_HOUR = 2;
const HERO = 5;
const NAMES = ['Gary', 'Linh', 'Big Mike', 'Rosa', 'Teddy K.', 'Priyanka', 'Earl', 'Junho', 'Doc', 'Marcy', 'Sven', 'Tasha'];
// 카지노 1/2 단골 (tools/poker_sim.ts: 단순 타이트·공격 전략이 약 +18bb/100, 콜만 하면 크게 진다)
const STYLES = ROOM_MIX;

const S = {
  title: { en: 'The Aurelian poker room · $1/$2 No-Limit Hold’em', ko: '아우렐리안 포커룸 · $1/$2 노리밋 홀덤' },
  list: { en: 'You put your name on the list for 1/2 No-Limit. “Lottie, table 4, seat 5.” Buy-in is $100 to $300.', ko: '1/2 노리밋 대기 명단에 이름을 올렸다. “로티 님, 4번 테이블 5번 자리.” 바이인은 $100~$300.' },
  rakeNote: { en: 'Here you play against the other players, not the house. The house takes a rake from each pot instead: 10% up to $5, plus $1 for the jackpot once the pot reaches $20. No flop, no drop.', ko: '여기서는 하우스가 아니라 다른 손님과 겨룬다. 대신 하우스는 팟마다 레이크를 가져간다: 10%, 최대 $5, 팟이 $20이 되면 잭팟 적립 $1. 플랍이 안 열리면 안 걷는다.' },
  fold: { en: 'Fold', ko: '폴드' }, check: { en: 'Check', ko: '체크' }, call: { en: 'Call {a}', ko: '콜 {a}' }, bet: { en: 'Bet {a}', ko: '벳 {a}' }, raise: { en: 'Raise to {a}', ko: '{a}로 레이즈' },
  allin: { en: 'All in', ko: '올인' }, half: { en: '½ pot', ko: '팟 ½' }, pot: { en: 'Pot', ko: '팟' }, min: { en: 'Min', ko: '최소' },
  leave: { en: 'Rack up & leave', ko: '칩 챙겨 일어서기' }, next: { en: 'Next hand', ko: '다음 판' }, tip: { en: 'Tip $1 when I win a pot', ko: '팟을 이기면 딜러에게 $1 팁' },
  wins: { en: '{n} wins {a}', ko: '{n}, {a} 획득' }, rake: { en: 'rake {r}', ko: '레이크 {r}' },
  coach: { en: 'Nina’s coaching', ko: '니나의 코칭' },
  eq: { en: 'Your chance against {n} random hands: about {e}%.', ko: '무작위 패 {n}개를 상대로 이길 확률: 약 {e}%.' },
  price: { en: 'Price to call: {p}% of the pot you would win.', ko: '콜 가격: 이기면 받을 팟의 {p}%.' },
  made: { en: 'You have: {h}', ko: '지금 패: {h}' },
  priceGood: { en: 'Your chance is above the price: calling pays in the long run (if their hands were random).', ko: '확률이 가격보다 높다: 길게 보면 콜이 이득이다(상대 패가 무작위라면).' },
  priceBad: { en: 'Your chance is below the price: folding loses less.', ko: '확률이 가격보다 낮다: 폴드가 덜 잃는다.' },
  hands: { en: 'Hands', ko: '판 수' },
  expectedNote: { en: 'You paid {r} in rake and jackpot drops on pots you won', ko: '이긴 팟에서 낸 레이크와 잭팟 적립 {r}' },
  theoNote: { en: 'Poker rooms comp by the hour, not by theo: about $2 an hour here', ko: '포커룸은 띠오가 아니라 시간으로 콤프를 준다: 여기선 시간당 약 $2' },
};
const f = (x: L, v: Record<string, string | number> = {}) => tr(x).replace(/\{(\w+)\}/g, (_, k) => String(v[k]));

/** 레이크: 플랍이 열린 팟만, 10%를 $1 단위로 버림해 최대 $5. 팟이 $20 이상이면 잭팟 적립 $1을 따로 */
export function rakeFor(pot: number, sawFlop: boolean): { rake: number; drop: number } {
  if (!sawFlop) return { rake: 0, drop: 0 };
  return { rake: Math.min(RAKE_CAP, Math.floor(pot * RAKE_PCT)), drop: pot >= JACKPOT_AT ? JACKPOT_DROP : 0 };
}

export interface PokerOpts { logo?: string; header?: string; status?(): string; onHand?(i: { rounds: number; stack: number; buy: number; played: number; pots: number }): void; }
export async function pokerScreen(stage: HTMLElement, wallet: { cash: number }, onExit: () => void, o: PokerOpts = {}) {
  stage.innerHTML = '';
  const root = el('div', 'screen pokerroom'); stage.append(root);
  const felt = el('div', 'pokerfelt'); root.append(felt);
  felt.append(el('div', 'feltlogo', o.logo ?? 'THE AURELIAN'));
  const boardEl = el('div', 'board'); const potEl = el('div', 'pot'); felt.append(boardEl, potEl);
  const seatsEl: HTMLElement[] = [];
  const msg = el('div', 'msg'); const actions = el('div', 'pactions'); const coach = el('div', 'coachbox pcoach'); const hud = el('div', 'hud small'); const top = el('div', 'topbtns');
  const missionBox = el('div', 'missionbox'); missionBox.style.display = 'none';
  root.append(msg, actions, coach, hud, top, missionBox);
  const say = (s: string, ms = 1800) => { msg.textContent = s; msg.classList.add('show'); setTimeout(() => msg.classList.remove('show'), ms); };

  const seed = cryptoSeed(); const rng = new Rng(seed);
  const bots = new Map<number, { name: string; bot: CharacterBot }>();
  const pick = <T,>(a: T[]) => a[rng.nextInt(a.length)]!;
  for (let s = 1; s <= 9; s++) if (s !== HERO) bots.set(s, { name: NAMES[(s * 7 + seed) % NAMES.length]!, bot: new CharacterBot(ROOM[pick(STYLES)]!) });

  // 바이인
  const buy = await new Promise<number>(res => {
    const m = el('div', 'modal'); const p = el('div', 'panel');
    p.append(el('h3', '', tr(S.title)), el('p', '', tr(S.list)), el('p', '', tr(S.rakeNote)));
    const row = el('div', 'row');
    for (const a of [100, 200, 300]) row.append(button(money(a), a === 200 ? 'gold' : '', () => { wallet.cash -= a; m.remove(); sfx('bill_count'); res(a); }, wallet.cash >= a));
    p.append(row); m.append(p); root.append(m);
  });
  const table = new Table([...Array(9)].map((_, i) => ({ seat: i + 1, id: i + 1 === HERO ? 'hero' : `bot${i + 1}`, stack: i + 1 === HERO ? buy : BUYIN_MIN + rng.nextInt(5) * 50 })), [{ smallBlind: SB, bigBlind: BB, hands: 1e9 }], rng);
  liveRail.get = () => table.seats.find(x => x.seat === HERO)?.stack ?? 0;
  let vol = 0, potsWon = 0; // 미션: 자발적으로 참여한 판, 이긴 팟
  const stats = { rounds: 0, handle: 0, result: 0, rakePaid: 0 };
  let tipOn = true; let tipped = 0;
  const tipBtn = el('button', 'btn small gold') as HTMLButtonElement;
  const setTip = () => { tipBtn.textContent = (tipOn ? '✓ ' : '') + tr(S.tip); tipBtn.classList.toggle('gold', tipOn); };
  tipBtn.onclick = () => { tipOn = !tipOn; setTip(); }; setTip(); top.append(tipBtn);

  // 자리 위치: 타원 둘레, 5번(주인공)이 아래 가운데
  const pos = (seat: number) => {
    const a = Math.PI / 2 + (seat - HERO) * (2 * Math.PI / 9);
    return [640 + 470 * Math.cos(a), 330 + 230 * Math.sin(a)] as const;
  };
  for (let s = 1; s <= 9; s++) {
    const d = el('div', 'pseat'); const [x, y] = pos(s); d.style.left = `${x}px`; d.style.top = `${y}px`;
    seatsEl[s] = d; root.append(d);
  }
  const cardImg = (c: Card | null) => { const i = el('img', 'pcard') as HTMLImageElement; i.src = c === null ? 'assets/cards/back_default.svg' : `assets/cards/card_${cardToString(c)}.svg`; return i; };

  let hand: Hand | null = null; let reveal = false; let heroTurn: ((a: Action) => void) | null = null; let between = false;

  function drawSeats() {
    for (let s = 1; s <= 9; s++) {
      const d = seatsEl[s]!; d.innerHTML = '';
      const ts = table.seats.find(x => x.seat === s)!;
      const p = hand?.players.find(x => x.seat === s);
      const name = s === HERO ? (lang === 'ko' ? '로티 (나)' : 'Lottie (you)') : bots.get(s)!.name;
      d.className = 'pseat' + (p?.folded ? ' folded' : '') + (hand?.toAct === s ? ' acting' : '') + (s === HERO ? ' hero' : '');
      const cards = el('div', 'pcards');
      if (p && p.hole.length) for (const c of p.hole) cards.append(cardImg(s === HERO || (reveal && !p.folded) ? c : null));
      d.append(cards, el('div', 'pname', name), el('div', 'pstack', money(p ? p.stack : ts.stack)));
      if (p && p.bet > 0) { const b = el('div', 'pbet', money(p.bet)); d.append(b); }
      if (hand && table.button === s) d.append(el('div', 'dbutton', 'D'));
    }
  }
  function drawBoard() {
    boardEl.innerHTML = '';
    for (const c of hand?.board ?? []) boardEl.append(cardImg(c));
    potEl.textContent = hand ? `${lang === 'ko' ? '팟' : 'Pot'} ${money(hand.potTotal)}` : '';
    hud.innerHTML = '';
    const hero = table.seats.find(x => x.seat === HERO)!;
    const line = (a: string, b: string) => { const d = el('div', '', a); d.append(el('b', '', b)); hud.append(d); };
    line(lang === 'ko' ? '내 칩' : 'Your stack', money(hand?.players.find(p => p.seat === HERO)?.stack ?? hero.stack));
    line(lang === 'ko' ? '지갑' : 'Wallet', money(wallet.cash));
  }
  function drawCoach() {
    coach.innerHTML = ''; coach.append(el('h4', '', tr(S.coach)));
    if (!hand) { coach.append(el('div', '', tr(S.rakeNote))); return; }
    const me = hand.players.find(p => p.seat === HERO)!;
    if (me.folded || !me.hole.length) return;
    const opp = hand.players.filter(p => p.seat !== HERO && !p.folded).length;
    if (hand.board.length >= 3) coach.append(el('div', '', f(S.made, { h: describeScore(evaluate([...me.hole, ...hand.board]), lang) })));
    const e = equity(me.hole, hand.board, Math.max(1, opp), fast ? 60 : 400, rng);
    coach.append(el('div', '', f(S.eq, { n: opp, e: Math.round(e * 100) })));
    if (hand.toAct === HERO) {
      const l = hand.legal();
      if (l.callAmount > 0) {
        const price = l.callAmount / (hand.potTotal + l.callAmount);
        coach.append(el('div', '', f(S.price, { p: Math.round(price * 100) })), el('div', e > price ? 'good' : 'bad', tr(e > price ? S.priceGood : S.priceBad)));
      }
    }
  }
  function drawActions() {
    actions.innerHTML = '';
    if (between || !hand) {
      actions.append(button(tr(S.next), 'gold', () => void playHand(), !!between), button(tr(S.leave), 'red', () => leave(), !!between));
      return;
    }
    if (hand.toAct !== HERO || !heroTurn) return;
    const l = hand.legal(); const go = heroTurn;
    const row1 = el('div', 'row');
    if (l.canFold && !l.canCheck) row1.append(button(tr(S.fold), '', () => go({ type: 'fold' })));
    row1.append(l.canCheck ? button(tr(S.check), '', () => go({ type: 'check' })) : button(f(S.call, { a: money(l.callAmount) }), '', () => go({ type: 'call' })));
    actions.append(row1);
    if (l.raiseType) {
      let to = l.minTo;
      const label = () => f(l.raiseType === 'bet' ? S.bet : S.raise, { a: money(to) });
      const rb = button(label(), 'gold', () => go({ type: l.raiseType!, to }));
      const slider = el('input') as HTMLInputElement; slider.type = 'range'; slider.min = String(l.minTo); slider.max = String(l.maxTo); slider.step = '1'; slider.value = String(to);
      slider.oninput = () => { to = Number(slider.value); rb.textContent = label(); };
      const preset = (k: L, v: number) => button(tr(k), 'small', () => { to = Math.max(l.minTo, Math.min(l.maxTo, Math.round(v))); slider.value = String(to); rb.textContent = label(); });
      const potTo = hand.currentBetLevel + (hand.potTotal + l.callAmount);
      const row2 = el('div', 'row'); row2.append(preset(S.min, l.minTo), preset(S.half, hand.currentBetLevel + (hand.potTotal + l.callAmount) / 2), preset(S.pot, potTo), preset(S.allin, l.maxTo));
      actions.append(row2, slider, rb);
    }
  }
  function draw() { drawSeats(); drawBoard(); drawCoach(); drawActions(); }

  async function playHand() {
    between = false; reveal = false;
    // 칩이 떨어진 손님은 일어나고 새 손님이 앉는다
    for (const s of table.seats) if (s.seat !== HERO && s.stack < BB) { s.stack = BUYIN_MIN + rng.nextInt(5) * 50; bots.set(s.seat, { name: pick(NAMES), bot: new CharacterBot(ROOM[pick(STYLES)]!) }); }
    const heroSeat = table.seats.find(x => x.seat === HERO)!;
    if (heroSeat.stack < BB) { say(lang === 'ko' ? '칩이 떨어졌다.' : 'You are out of chips.', 2000); between = true; draw(); return; }
    hand = table.startHand();
    const start = heroSeat.stack;
    sfx('card_deal'); draw();
    while (!hand.isOver) {
      const s = hand.toAct!;
      if (s === HERO) {
        const a = await new Promise<Action>(res => { heroTurn = res; draw(); });
        heroTurn = null; hand.act(a);
      } else {
        await sleep(fast ? 5 : 420);
        const v = viewFor(hand, s); hand.act(bots.get(s)!.bot.decide(v, rng));
      }
      sfx('chip_bet', 0.3); draw();
    }
    // 정산: 레이크와 잭팟 적립은 가장 큰 팟을 가져간 손님 몫에서 뗀다
    reveal = !!hand.result?.showdown;
    const total = [...(hand.result?.payouts.values() ?? [])].reduce((a, b) => a + b, 0);
    const sawFlop = hand.board.length >= 3;
    const { rake, drop } = rakeFor(total, sawFlop);
    let topSeat = -1, topAmt = 0;
    for (const [seat, amt] of hand.result!.payouts) if (amt > topAmt) { topAmt = amt; topSeat = seat; }
    if (topSeat > 0 && rake + drop > 0) { const p = hand.players.find(x => x.seat === topSeat)!; p.stack -= rake + drop; if (topSeat === HERO) stats.rakePaid += rake + drop; }
    if (topSeat === HERO && tipOn && topAmt >= 20) { const p = hand.players.find(x => x.seat === HERO)!; p.stack -= 1; tipped += 1; }
    for (const [seat, b] of bots) b.bot.handEnded(hand, seat);
    const winners = [...hand.result!.payouts.entries()].filter(([, a]) => a > 0);
    const names = winners.map(([s, a]) => f(S.wins, { n: s === HERO ? (lang === 'ko' ? '로티' : 'Lottie') : bots.get(s)!.name, a: money(a) })).join(' · ');
    const hero = hand.players.find(x => x.seat === HERO)!;
    let shown = '';
    if (reveal) { const w = hand.players.find(x => x.seat === topSeat); if (w && !w.folded) shown = ' — ' + describeScore(evaluate([...w.hole, ...hand.board]), lang); }
    say(names + shown + (rake + drop ? ` (${f(S.rake, { r: money(rake + drop) })})` : ''), 3000);
    if (topSeat === HERO) { sfx('chip_pot'); sfx('win_small', 0.5, { delay: 0.1 }); burst(root, 22); }
    draw();
    table.finishHand();
    stats.rounds++; stats.result += hero.stack - start;
    { const paid = hand.result!.payouts.get(HERO) ?? 0; const put = start - hero.stack + paid; if (put > BB + 0.01) vol++; if (topSeat === HERO) potsWon++; }
    between = true; await sleep(fast ? 5 : 600); draw();
    hand = null;
    o.onHand?.({ rounds: stats.rounds, stack: hero.stack, buy, played: vol, pots: potsWon });
    if (o.status) { missionBox.style.display = ''; missionBox.textContent = o.status(); }
  }

  function leave() {
    const hero = table.seats.find(x => x.seat === HERO)!;
    const take = hero.stack;
    receipt(root, {
      header: o.header ?? 'THE AURELIAN POKER ROOM · $1/$2 NO-LIMIT HOLD’EM',
      rounds: stats.rounds, perHour: HANDS_PER_HOUR, roundsLabel: S.hands,
      handle: buy, result: stats.result, expected: stats.rakePaid, expectedNote: f(S.expectedNote, { r: money(stats.rakePaid) }) + (tipped ? (lang === 'ko' ? ` · 딜러 팁 ${money(tipped)}` : ` · dealer tips ${money(tipped)}`) : ''),
      theoEdge: (COMP_PER_HOUR * stats.rounds / HANDS_PER_HOUR) / Math.max(1, buy), compRate: 1, theoNote: S.theoNote,
    }, () => { wallet.cash += take; onExit(); });
  }
  between = true; draw();
  if (o.status) { missionBox.style.display = ''; missionBox.textContent = o.status(); }
}
