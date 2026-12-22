// 아우렐리안 미니 바카라 ($25, 8덱). 뱅커가 이기면 1:1을 주고 5% 커미션은 자리 번호 칸에 적어 두었다가
// 일어설 때(또는 슈가 끝날 때) 걷는다. 미니 바카라 테이블의 실제 방식.
import { cardStr, Shoe } from '../core/cards';
import { Xoshiro128, cryptoSeed } from '../core/rng';
import { BacHand, BacResult, dealBaccarat, exactEdges } from '../games/baccarat';
import { el, sleep } from './dom';
import { money } from './i18n';
import { sfx } from './sound';
import { buyin, button, chipPile, cutin, L, makeSay, railSelector, receipt, tr, liveRail } from './tablekit';
import { payoff } from './juice';

const MIN = 25, MAX = 10000, TIE_MIN = 5;
interface Seat { seat: number; x: number; y: number; areas: Record<'player' | 'banker' | 'tie', [number, number]>; }
interface Zones { playerHand: [number, number]; bankerHand: [number, number]; shoe: [number, number]; seats: Seat[]; playerSeat: number; }

const S = {
  placeBets: { en: 'Pick a chip and tap PLAYER, BANKER or TIE in front of seat 5. $25 minimum on Player and Banker.', ko: '칩을 고르고 5번 자리 앞의 플레이어·뱅커·타이를 누르세요. 플레이어·뱅커 최소 $25.' },
  deal: { en: 'Deal', ko: '딜' }, clear: { en: 'Clear', ko: '지우기' }, rebet: { en: 'Same bets', ko: '같은 베팅' }, leave: { en: 'Pay commission & leave', ko: '커미션 내고 일어서기' },
  min: { en: 'Player and Banker bets need at least $25.', ko: '플레이어·뱅커 베팅은 최소 $25입니다.' },
  pw: { en: 'Player wins, {p} over {b}.', ko: '플레이어 승, {p} 대 {b}.' }, bw: { en: 'Banker wins, {b} over {p}.', ko: '뱅커 승, {b} 대 {p}.' }, tw: { en: 'Tie, {p} to {b}.', ko: '타이, {p} 대 {b}.' },
  natural: { en: 'Natural {n}!', ko: '내추럴 {n}!' },
  commission: { en: 'Commission owed', ko: '밀린 커미션' }, rail: { en: 'Chips on the rail', ko: '레일 위 칩' }, onTable: { en: 'On the table', ko: '테이블 위' },
  coach: { en: 'Banker 1.06%, Player 1.24%, Tie 14.4%. You make no decisions after betting: the drawing rules are fixed. The board only shows the past; it does not predict.', ko: '뱅커 1.06%, 플레이어 1.24%, 타이 14.4%. 베팅한 뒤에는 결정할 것이 없다: 카드를 더 받는 규칙은 정해져 있다. 기록판은 과거만 보여 줄 뿐, 다음을 알려 주지 않는다.' },
  hands: { en: 'Hands', ko: '판 수' },
  expectedNote: { en: 'Banker 1.06% · Player 1.24% · Tie 14.36% (8 decks)', ko: '뱅커 1.06% · 플레이어 1.24% · 타이 14.36% (8덱)' },
  theoNote: { en: 'The Aurelian rates baccarat at 1.2% of total bets', ko: '아우렐리안은 바카라를 총 베팅의 1.2%로 계산' },
  shuffle: { en: 'New shoe. Eight decks.', ko: '새 슈. 8덱.' },
};
const f = (x: L, v: Record<string, string | number> = {}) => tr(x).replace(/\{(\w+)\}/g, (_, k) => String(v[k]));

export async function baccaratScreen(stage: HTMLElement, wallet: { cash: number }, onExit: () => void) {
  stage.innerHTML = '';
  const root = el('div', 'screen felt'); stage.append(root);
  const [svgText, z] = await Promise.all([
    fetch('assets/tables/mini_baccarat_aurelian.svg').then(r => r.text()),
    fetch('assets/tables/mini_baccarat_aurelian.zones.json').then(r => r.json() as Promise<Zones>),
  ]);
  root.innerHTML = svgText;
  const seat = z.seats.find(s => s.seat === z.playerSeat)!;
  const hit = el('div', 'layer hitlayer'); const chips = el('div', 'layer'); const cards = el('div', 'layer'); const ui = el('div', 'layer');
  root.append(hit, chips, cards, ui);
  const hud = el('div', 'hud small'); const msg = el('div', 'msg'); const railBox = el('div', 'railchips'); const actions = el('div', 'actions low');
  const board = el('div', 'beadroad'); const coach = el('div', 'coachbox narrow bac');
  ui.append(hud, msg, railBox, actions, board, coach);
  const say = makeSay(msg);

  const rng = new Xoshiro128(cryptoSeed());
  let shoe = new Shoe(8, 0.85, rng);
  const edges = exactEdges(8) as unknown as Record<string, number>;
  let rail = 0, owed = 0, busy = false; const sel = { value: 25 };
  let bets: Record<BacResult, number> = { player: 0, banker: 0, tie: 0 }; let last = { ...bets };
  const road: BacResult[] = [];
  const stats = { rounds: 0, handle: 0, result: 0, expected: 0 };

  hit.onclick = e => {
    if (busy) return;
    const r = root.getBoundingClientRect(); const sc = r.width / 1280;
    const x = (e.clientX - r.left) / sc, y = (e.clientY - r.top) / sc;
    let best: BacResult | null = null, bd = 1e9;
    for (const k of ['player', 'banker', 'tie'] as BacResult[]) { const [ax, ay] = seat.areas[k]; const d = Math.hypot(x - ax, y - ay); if (d < bd) { bd = d; best = k; } }
    if (!best || bd > 40 || rail < sel.value) return;
    if (bets[best] + sel.value > MAX) return;
    bets[best] += sel.value; rail -= sel.value; sfx('chip_bet'); draw();
  };

  function draw() {
    chips.innerHTML = '';
    for (const k of ['player', 'banker', 'tie'] as BacResult[]) if (bets[k]) chipPile(chips, seat.areas[k][0], seat.areas[k][1], bets[k], { size: 34 });
    railSelector(railBox, sel, () => rail, () => !busy, draw);
    hud.innerHTML = '';
    const line = (a: string, b: string) => { const d = el('div', '', a); d.append(el('b', '', b)); hud.append(d); };
    line(tr(S.rail), money(rail)); line(tr(S.onTable), money(bets.player + bets.banker + bets.tie)); line(tr(S.commission), money(Math.round(owed * 100) / 100));
    // 커미션 칸: 자리 번호 칸 위에 금액
    root.querySelectorAll('.vigbox').forEach(e => e.remove());
    if (owed > 0) { const v = el('div', 'vigbox', money(Math.round(owed * 100) / 100)); v.style.left = '640px'; v.style.top = '150px'; ui.append(v); } // 5번 자리 커미션 칸 바로 위
    board.innerHTML = '';
    for (const r of road.slice(-36)) board.append(el('span', 'bead ' + r[0], r === 'player' ? 'P' : r === 'banker' ? 'B' : 'T'));
    actions.innerHTML = '';
    const total = bets.player + bets.banker + bets.tie;
    const r1 = el('div', 'row'); r1.append(
      button(tr(S.clear), '', () => { rail += total; bets = { player: 0, banker: 0, tie: 0 }; draw(); }, !busy && total > 0),
      button(tr(S.rebet), '', () => { const need = last.player + last.banker + last.tie; if (rail + total >= need) { rail += total - need; bets = { ...last }; draw(); } }, !busy && total === 0 && last.player + last.banker + last.tie > 0));
    const r2 = el('div', 'row'); r2.append(button(tr(S.deal), 'gold', () => void deal(), !busy && total > 0));
    const r3 = el('div', 'row'); r3.append(button(tr(S.leave), 'red', () => leave(), !busy));
    actions.append(r1, r2, r3);
    coach.innerHTML = ''; coach.append(el('h4', '', 'Nina'), el('div', '', tr(S.coach)));
  }

  function place(c: number, x: number, y: number, side = false) {
    const d = el('div', 'card' + (side ? ' side' : ''));
    const img = el('img', 'face') as HTMLImageElement; img.src = `assets/cards/card_${cardStr(c)}.svg`; d.append(img);
    d.style.left = `${x}px`; d.style.top = `${y}px`; cards.append(d);
  }

  async function deal() {
    if ((bets.player > 0 && bets.player < MIN) || (bets.banker > 0 && bets.banker < MIN) || (bets.tie > 0 && bets.tie < TIE_MIN)) { say(tr(S.min), 2200); return; }
    busy = true; draw(); cards.innerHTML = '';
    if (shoe.needsShuffle) { say(tr(S.shuffle), 1400); sfx('card_shuffle'); await sleep(1400); shoe = new Shoe(8, 0.85, rng); road.length = 0; }
    const h: BacHand = dealBaccarat(shoe);
    const [px, py] = z.playerHand, [bx, by] = z.bankerHand;
    const order: [number, number, number, boolean][] = [[h.player[0], px - 50, py, false], [h.banker[0], bx - 50, by, false], [h.player[1], px, py, false], [h.banker[1], bx, by, false]];
    for (const [c, x, y] of order) { place(c, x, y); sfx('card_flip', 0.5); await sleep(380); }
    if (h.player[2] !== undefined) { await sleep(350); place(h.player[2], px + 56, py + 8, true); sfx('card_flip', 0.5); }
    if (h.banker[2] !== undefined) { await sleep(450); place(h.banker[2], bx + 56, by + 8, true); sfx('card_flip', 0.5); }
    await sleep(300);
    // 정산
    let net = 0;
    for (const k of ['player', 'banker', 'tie'] as BacResult[]) {
      const amt = bets[k]; if (!amt) continue;
      stats.handle += amt; stats.expected += amt * (k === 'tie' ? edges.tie : k === 'banker' ? edges.banker : edges.player);
      if (h.result === 'tie') { if (k === 'tie') { net += amt * 8; rail += amt * 9; } else rail += amt; continue; }
      if (k === h.result) { net += amt; rail += amt * 2; if (k === 'banker') { owed += amt * 0.05; net -= amt * 0.05; } }
      else net -= amt;
    }
    stats.rounds++; stats.result += net; road.push(h.result);
    const nat = h.player.length === 2 && h.banker.length === 2 && (h.pScore >= 8 || h.bScore >= 8) ? f(S.natural, { n: Math.max(h.pScore, h.bScore) }) + ' ' : '';
    say(nat + f(h.result === 'player' ? S.pw : h.result === 'banker' ? S.bw : S.tw, { p: h.pScore, b: h.bScore }), 2600);
    payoff(root, net);
    if (net > 0 && h.result !== 'tie' && (h.result === 'player' ? h.pScore : h.bScore) === 9 && h.player.length === 2 && h.banker.length === 2) await cutin(ui, 'natural9');
    last = { ...bets }; bets = { player: 0, banker: 0, tie: 0 };
    await sleep(1200);
    busy = false; draw();
  }

  function leave() {
    rail += bets.player + bets.banker + bets.tie; bets = { player: 0, banker: 0, tie: 0 };
    const vig = Math.round(owed * 100) / 100; rail -= vig; owed = 0; draw();
    receipt(ui, {
      header: 'THE AURELIAN · MINI BACCARAT $25 · 8 DECKS · 5% COMMISSION',
      rounds: stats.rounds, perHour: 70, roundsLabel: S.hands,
      handle: stats.handle, result: stats.result, expected: stats.expected, expectedNote: tr(S.expectedNote),
      theoEdge: 0.012, compRate: 0.3, theoNote: S.theoNote,
    }, () => { wallet.cash += rail; rail = 0; sfx('bill_count'); onExit(); });
  }

  draw();
  say(tr(S.placeBets), 0);
  rail += await buyin(ui, MIN, wallet, [500, 1000], say);
  liveRail.get = () => rail;
  say(tr(S.placeBets), 3000);
  draw();
}
