// 5부 게임 화면 (팔라초 루멘): 바카라(미니·EZ·살롱 스퀴즈), 드래곤 타이거, 시크보, 파이고우 타일.
// 엣지는 모두 src/games의 정확 계산(바카라·드래곤 타이거·시크보)과 tools/sim_part5.ts(타일)에서 온다.
import { Card, Shoe } from '../core/cards';
import { Xoshiro128, cryptoSeed, shuffle } from '../core/rng';
import { BacHand, BacResult, bigRoad, currentStreak, dealBaccarat, exactEdges, isDragon7, isPanda8 } from '../games/baccarat';
import { dealDT, dtExact, DtBet, DtRound, LUMEN_DT, settleDT } from '../games/dragontiger';
import { betKey, Dice, PAYS, SbBet, sbEdge, sbMultiplier, TOTAL_PAYS } from '../games/sicbo';
import { newTileSet, settleTiles, Tile, tileFoul, tileHouseWay, TileSetting, value2 } from '../games/paigowtiles';
import { el, fast, sleep } from './dom';
import { lang, money } from './i18n';
import { cardImg, circle, hudLine, shell, Shell, W } from './part4games';
import { sfx } from './sound';
import { button, buyin, chipPile, L, railSelector, receipt, tr, liveRail } from './tablekit';
import { payoff } from './juice';

const T = (en: string, ko: string): L => ({ en, ko });
const f = (x: L, v: Record<string, string | number> = {}) => tr(x).replace(/\{(\w+)\}/g, (_, k) => String(v[k]));
const pct = (x: number) => (x * 100).toFixed(2) + '%';
const r2 = (n: number) => Math.round(n * 100) / 100;
const missionLine = (S: Shell, status?: () => string) => { if (status) { S.missionBox.style.display = ''; S.missionBox.textContent = status(); } };

// ================================================================ 점수판 (비드 플레이트 + 빅 로드)
/** 결과 기록을 화면에 그린다. 바카라·드래곤 타이거 공용: 'player'는 파랑, 'banker'는 빨강 */
function drawRoads(box: HTMLElement, results: BacResult[], labels: [string, string, string]) {
  box.innerHTML = '';
  const bead = el('div', 'road bead6'); const big = el('div', 'road big6');
  const beadCols = 10, start = Math.max(0, Math.ceil(results.length / 6) - beadCols) * 6;
  results.slice(start).forEach((r, i) => {
    const d = el('i', 'b ' + r[0], r === 'player' ? labels[0] : r === 'banker' ? labels[1] : labels[2]);
    d.style.gridColumn = String(Math.floor(i / 6) + 1); d.style.gridRow = String((i % 6) + 1); bead.append(d);
  });
  const { cells } = bigRoad(results); const cols = 26;
  const maxCol = cells.reduce((m, c) => Math.max(m, c.col), 0); const off = Math.max(0, maxCol - cols + 1);
  for (const c of cells) {
    if (c.col < off) continue;
    const d = el('i', 'r ' + c.side[0]); d.style.gridColumn = String(c.col - off + 1); d.style.gridRow = String(c.row + 1);
    if (c.ties) { d.classList.add('tie'); if (c.ties > 1) d.textContent = String(c.ties); }
    big.append(d);
  }
  box.append(bead, big);
}

// ================================================================ 바카라 (팔라초 루멘)
export interface BacVenue {
  header: string; title: string; sign: string[]; min: number; max: number; tieMin: number; buyins: number[];
  ez: boolean; squeeze: boolean; perHour: number; ratedEdge: number; cls: string;
}
export const LUMEN_MINI: BacVenue = {
  header: 'PALAZZO LUMEN · MINI BACCARAT $25–$5,000 · 8 DECKS · 5% COMMISSION', title: 'MINI BACCARAT', cls: 'bac',
  sign: ['MINI BACCARAT', '$25 – $5,000', 'BANKER PAYS 1 TO 1 LESS 5% COMMISSION', 'PLAYER PAYS 1 TO 1', 'TIE PAYS 8 TO 1'],
  min: 25, max: 5000, tieMin: 5, buyins: [500, 1000, 2000], ez: false, squeeze: false, perHour: 70, ratedEdge: 0.012,
};
export const LUMEN_EZ: BacVenue = {
  header: 'PALAZZO LUMEN · EZ BACCARAT $25–$5,000 · 8 DECKS · NO COMMISSION', title: 'EZ BACCARAT', cls: 'bac ez',
  sign: ['EZ BACCARAT', '$25 – $5,000 · NO COMMISSION', 'BANKER WIN WITH 3-CARD 7 PUSHES', 'TIE PAYS 8 TO 1', 'DRAGON 7 PAYS 40 TO 1 · PANDA 8 PAYS 25 TO 1'],
  min: 25, max: 5000, tieMin: 5, buyins: [500, 1000, 2000], ez: true, squeeze: false, perHour: 70, ratedEdge: 0.012,
};
export const LUMEN_SALON: BacVenue = {
  header: 'PALAZZO LUMEN SALON · BACCARAT $100–$50,000 · 8 DECKS · SQUEEZE', title: 'LUMEN SALON', cls: 'bac salon',
  sign: ['LUMEN SALON BACCARAT', '$100 – $50,000', 'BANKER PAYS 1 TO 1 LESS 5% COMMISSION', 'TIE PAYS 8 TO 1', 'HIGHEST BET MAY SQUEEZE'],
  min: 100, max: 50000, tieMin: 25, buyins: [4000, 6000, 10000], ez: false, squeeze: true, perHour: 45, ratedEdge: 0.012,
};
type BacBet = BacResult | 'dragon7' | 'panda8';
export interface BacHooks {
  status?(): string;
  onHand?(i: { bets: Record<BacBet, number>; hand: BacHand; net: number; road: BacResult[]; streak: { side: BacResult | null; n: number } }): void;
  /** 손님이 일어설 때 (true를 돌려주면 영수증 없이 끝낸다) */
  onLeave?(i: { hands: number; rail: number }): boolean | void;
}
const B = {
  player: T('PLAYER', '플레이어'), banker: T('BANKER', '뱅커'), tie: T('TIE', '타이'), d7: T('DRAGON 7', '드래곤 7'), p8: T('PANDA 8', '판다 8'),
  pw: T('Player wins, {p} over {b}.', '플레이어 승, {p} 대 {b}.'), bw: T('Banker wins, {b} over {p}.', '뱅커 승, {b} 대 {p}.'), tw: T('Tie, {p} to {b}.', '타이, {p} 대 {b}.'),
  natural: T('Natural {n}. ', '내추럴 {n}. '), ezPush: T('Banker wins with a three-card 7: Banker bets push.', '뱅커가 세 장 7로 이겼다: 뱅커 베팅은 푸시.'),
  min: T('Player and Banker need at least {m}; Tie at least {t}.', '플레이어·뱅커는 최소 {m}, 타이는 최소 {t}.'),
  shuffle: T('New shoe. Eight decks, burned and cut.', '새 슈. 8덱, 번하고 컷.'),
  squeeze: T('Your Player cards are face down. Tap each one to squeeze it.', '플레이어 카드가 엎어져 있다. 한 장씩 눌러 스퀴즈하세요.'),
  coach: T('No decisions after the bet: printed rules decide every third card. Banker {b}, Player {p}, Tie {t}. The roads show the past only.', '베팅한 뒤엔 결정할 것이 없다. 세 번째 카드는 인쇄된 규칙이 정한다. 뱅커 {b}, 플레이어 {p}, 타이 {t}. 로드는 지난 결과일 뿐이다.'),
  coachEz: T('No commission, but a three-card Banker 7 pushes: Banker {e}. Dragon 7 {d}, Panda 8 {pa}: side bets cost seven to ten times more.', '수수료 없음. 대신 뱅커 세 장 7은 푸시: 뱅커 {e}. 드래곤 7 {d}, 판다 8 {pa}: 사이드 베팅은 일곱~열 배 비싸다.'),
  streak: T('Road: {s} {n} in a row. The next hand does not know.', '로드: {s} {n}연속. 다음 판은 모른다.'),
};
export async function lumenBaccaratScreen(stage: HTMLElement, wallet: { cash: number }, onExit: () => void, V: BacVenue = LUMEN_MINI, H: BacHooks = {}) {
  const S = shell(stage, V.cls, V.title, V.sign);
  const roads = el('div', 'roads'); S.boardRow.append(roads);
  const rng = new Xoshiro128(cryptoSeed());
  const E = exactEdges(8);
  let shoe = new Shoe(8, 0.86, rng);
  let rail = await buyin(S.root, V.min, wallet, V.buyins, S.say);
  liveRail.get = () => rail;
  const sel = { value: V.min >= 100 ? 100 : 25 };
  const empty = (): Record<BacBet, number> => ({ player: 0, banker: 0, tie: 0, dragon7: 0, panda8: 0 });
  let bets = empty(), last = empty(); let busy = false; let hand: BacHand | null = null; let hidden = new Set<number>(); let waiting = new Set<number>();
  // 뱅커 수수료: 승리는 1 대 1로 주고 5%는 자리 번호 칸(커미션 박스)에 적어 두었다가 슈가 끝날 때나 일어설 때 걷는다
  let owed = 0;
  const collect = () => { const c = r2(Math.min(owed, rail)); rail = r2(rail - c); owed = 0; return c; };
  const road: BacResult[] = []; const stats = { rounds: 0, handle: 0, result: 0, expected: 0 };
  const edgeOf = (k: BacBet) => k === 'banker' ? (V.ez ? E.ezBanker : E.banker) : k === 'player' ? E.player : k === 'tie' ? E.tie : k === 'dragon7' ? E.dragon7 : E.panda8;
  const sum = (b: Record<BacBet, number>) => b.player + b.banker + b.tie + b.dragon7 + b.panda8;
  const lbl = (k: BacBet) => tr(k === 'player' ? B.player : k === 'banker' ? B.banker : k === 'tie' ? B.tie : k === 'dragon7' ? B.d7 : B.p8);
  const show = (h: Card[], side: 'p' | 'b') => {
    const g = el('div', 'bacside ' + side); g.append(el('b', '', side === 'p' ? tr(B.player) : tr(B.banker)));
    h.forEach((c, i) => {
      const id = (side === 'p' ? 0 : 10) + i; const down = hidden.has(id); const wait = waiting.has(id);
      const im = cardImg(down || wait ? null : c, 'ccard' + (i === 2 ? ' third' : '') + (down ? ' squeeze' : ''));
      if (down) im.onclick = () => void peel(id, im, c);
      g.append(im);
    });
    return g;
  };
  async function peel(id: number, im: HTMLImageElement, c: Card) {
    im.classList.add('peeling'); sfx('card_flip', 0.4); await sleep(fast ? 0 : 900);
    hidden.delete(id); im.src = cardImg(c).src; im.classList.remove('peeling', 'squeeze'); im.onclick = null;
    if (!hidden.size) resolveSqueeze?.();
  }
  let resolveSqueeze: (() => void) | null = null;
  function draw() {
    S.dealerRow.innerHTML = '';
    if (hand) S.dealerRow.append(show(hand.player, 'p'), show(hand.banker, 'b'));
    drawRoads(roads, road, ['P', 'B', 'T']);
    S.circles.innerHTML = '';
    const add = (k: BacBet) => () => {
      if (busy || rail < sel.value) return;
      if ((k === 'player' || k === 'banker') && bets[k] + sel.value > V.max) return;
      if ((k === 'dragon7' || k === 'panda8') && bets[k] + sel.value > 100) { S.say(tr(T('Side bets: $100 maximum.', '사이드 베팅 최대 $100.')), 1600); return; }
      rail -= sel.value; bets[k] += sel.value; sfx('chip_bet', 0.4); draw();
    };
    const keys: BacBet[] = V.ez ? ['panda8', 'player', 'tie', 'banker', 'dragon7'] : ['player', 'tie', 'banker'];
    for (const k of keys) {
      const c = circle(lbl(k), bets[k], busy ? null : add(k), pct(edgeOf(k)));
      c.classList.add('bc-' + k); S.circles.append(c);
    }
    railSelector(S.railBox, sel, () => rail, () => !busy, draw);
    S.hud.innerHTML = ''; hudLine(S.hud, tr(W.rail), money(r2(rail))); hudLine(S.hud, tr(W.hands), String(stats.rounds));
    if (!V.ez) hudLine(S.hud, tr(T('Commission box', '커미션 박스')), money(r2(owed)));
    const st = currentStreak(road); if (st.side && st.side !== 'tie' && st.n >= 3) hudLine(S.hud, tr(T('Streak', '연속')), `${lbl(st.side)} × ${st.n}`);
    S.actions.innerHTML = '';
    S.actions.append(
      button(tr(W.clear), '', () => { rail += sum(bets); bets = empty(); draw(); }, !busy && sum(bets) > 0),
      button(tr(W.rebet), '', () => { const need = sum(last) - sum(bets); if (rail < need) return; rail -= need; bets = { ...last }; draw(); }, !busy && sum(bets) === 0 && sum(last) > 0 && rail >= sum(last)),
      button(tr(W.deal), 'gold', () => void deal(), !busy && sum(bets) > 0),
      button(tr(W.leave), 'red', leave, !busy));
    S.coach.innerHTML = ''; S.coach.append(el('h4', '', tr(W.coach)));
    S.coach.append(el('div', '', V.ez ? f(B.coachEz, { e: pct(E.ezBanker), d: pct(E.dragon7), pa: pct(E.panda8) }) : f(B.coach, { b: pct(E.banker), p: pct(E.player), t: pct(E.tie) })));
    if (st.side && st.side !== 'tie' && st.n >= 4) S.coach.append(el('div', 'note', f(B.streak, { s: lbl(st.side), n: st.n })));
    missionLine(S, H.status);
  }
  async function deal() {
    if ((bets.player && bets.player < V.min) || (bets.banker && bets.banker < V.min) || (bets.tie && bets.tie < V.tieMin)) { S.say(f(B.min, { m: money(V.min), t: money(V.tieMin) }), 2200); return; }
    busy = true; last = { ...bets };
    if (shoe.needsShuffle) { const c = collect(); S.say(tr(B.shuffle) + (c ? ' ' + f(T('Commission collected: {c}.', '커미션 {c}를 걷었다.'), { c: money(c) }) : ''), 1800); sfx('card_shuffle'); await sleep(fast ? 0 : 1400); shoe = new Shoe(8, 0.86, rng); road.length = 0; }
    const h = dealBaccarat(shoe);
    // 처음 네 장 → (스퀴즈) → 세 번째 카드
    hand = { ...h, player: h.player.slice(0, 2), banker: h.banker.slice(0, 2) };
    const mineP = bets.player >= bets.banker;
    hidden = new Set(V.squeeze && !fast ? (mineP ? [0, 1] : [10, 11]) : []);
    // 스퀴즈 테이블: 다른 쪽 카드도 엎어 둔다. 손님 스퀴즈가 끝나면 딜러가 뒤집는다
    waiting = new Set(hidden.size ? (mineP ? [10, 11] : [0, 1]) : []);
    draw(); sfx('card_deal', 0.5); await sleep(fast ? 0 : 500);
    if (hidden.size) { S.say(tr(B.squeeze), 0); await new Promise<void>(res => { resolveSqueeze = res; }); resolveSqueeze = null; await sleep(500); waiting.clear(); draw(); sfx('card_flip', 0.5); await sleep(700); }
    hidden.clear(); waiting.clear();
    if (h.player.length === 3) { hand = { ...hand, player: h.player }; draw(); sfx('card_flip', 0.5); await sleep(fast ? 0 : 450); }
    if (h.banker.length === 3) { hand = { ...hand, banker: h.banker }; draw(); sfx('card_flip', 0.5); await sleep(fast ? 0 : 450); }
    hand = h;
    let net = 0; const lines: string[] = [];
    const ezPush = V.ez && isDragon7(h);
    for (const k of Object.keys(bets) as BacBet[]) {
      const a = bets[k]; if (!a) continue;
      stats.handle += a; stats.expected += a * edgeOf(k);
      let n: number;
      if (k === 'dragon7') n = isDragon7(h) ? a * 40 : -a;
      else if (k === 'panda8') n = isPanda8(h) ? a * 25 : -a;
      else if (h.result === 'tie') n = k === 'tie' ? a * 8 : 0;
      else if (k === 'tie') n = -a;
      else if (k !== h.result) n = -a;
      else if (k === 'banker') n = ezPush ? 0 : V.ez ? a : r2(a * 0.95);
      else n = a;
      net += n;
      if (k === 'banker' && !V.ez && n > 0) { rail += a * 2; owed = r2(owed + a * 0.05); } else rail += a + n;
    }
    const nat = h.player.length === 2 && h.banker.length === 2 && (h.pScore >= 8 || h.bScore >= 8) ? f(B.natural, { n: Math.max(h.pScore, h.bScore) }) : '';
    lines.push(nat + f(h.result === 'player' ? B.pw : h.result === 'banker' ? B.bw : B.tw, { p: h.pScore, b: h.bScore }));
    if (ezPush && bets.banker) lines.push(tr(B.ezPush));
    if (V.ez && isDragon7(h)) lines.push(tr(T('Dragon 7!', '드래곤 7!')));
    if (V.ez && isPanda8(h)) lines.push(tr(T('Panda 8!', '판다 8!')));
    road.push(h.result); stats.rounds++; stats.result += net;
    S.say(lines.join(' ') + `  (${net >= 0 ? '+' : '−'}${money(Math.abs(r2(net)))})`, 2800);
    payoff(S.root, net);
    H.onHand?.({ bets: { ...bets }, hand: h, net, road: [...road], streak: currentStreak(road) });
    bets = empty(); busy = false; draw();
  }
  function leave() {
    rail += sum(bets); bets = empty(); collect();
    if (H.onLeave?.({ hands: stats.rounds, rail })) return;
    receipt(S.root, {
      header: V.header, rounds: stats.rounds, perHour: V.perHour, roundsLabel: W.hands, handle: stats.handle, result: stats.result, expected: stats.expected,
      expectedNote: tr(V.ez ? T('EZ Banker 1.02% · Player 1.24% · Tie 14.36% · Dragon 7 7.61% · Panda 8 10.19%', 'EZ 뱅커 1.02% · 플레이어 1.24% · 타이 14.36% · 드래곤 7 7.61% · 판다 8 10.19%') : T('Banker 1.06% · Player 1.24% · Tie 14.36% (8 decks)', '뱅커 1.06% · 플레이어 1.24% · 타이 14.36% (8덱)')),
      theoEdge: V.ratedEdge, compRate: 0.3, theoNote: T('Palazzo Lumen rates baccarat at 1.2% of total bets', '팔라초 루멘은 바카라를 총 베팅의 1.2%로 계산'),
    }, () => { wallet.cash += r2(rail); rail = 0; onExit(); });
  }
  draw();
}

// ================================================================ 드래곤 타이거
export const LUMEN_DT_VENUE = {
  header: 'PALAZZO LUMEN · DRAGON TIGER $10–$2,000 · 8 DECKS', min: 10, max: 2000, buyins: [300, 500, 800],
  sign: ['DRAGON TIGER', '$10 – $2,000', 'DRAGON / TIGER PAY 1 TO 1', 'TIE: DRAGON AND TIGER LOSE HALF', 'TIE PAYS 11 TO 1 · SUITED TIE 50 TO 1'],
};
export interface DtHooks { status?(): string; onRound?(i: { round: DtRound; bets: Record<DtBet, number>; net: number }): void; }
export async function dragonTigerScreen(stage: HTMLElement, wallet: { cash: number }, onExit: () => void, H: DtHooks = {}) {
  const V = LUMEN_DT_VENUE;
  const S = shell(stage, 'dt', 'DRAGON TIGER', V.sign);
  const roads = el('div', 'roads'); S.boardRow.append(roads);
  const rng = new Xoshiro128(cryptoSeed()); let shoe = new Shoe(8, 0.9, rng);
  const E = dtExact(8);
  let rail = await buyin(S.root, V.min, wallet, V.buyins, S.say);
  liveRail.get = () => rail;
  const sel = { value: 10 }; const empty = (): Record<DtBet, number> => ({ dragon: 0, tiger: 0, tie: 0, suitedTie: 0 });
  let bets = empty(), last = empty(); let busy = false; let round: DtRound | null = null;
  const road: BacResult[] = []; const stats = { rounds: 0, handle: 0, result: 0, expected: 0 };
  const sum = (b: Record<DtBet, number>) => b.dragon + b.tiger + b.tie + b.suitedTie;
  const edge = (k: DtBet) => k === 'tie' ? E.tie : k === 'suitedTie' ? E.suitedTie : E.main;
  const name = (k: DtBet) => tr(k === 'dragon' ? T('DRAGON', '드래곤') : k === 'tiger' ? T('TIGER', '타이거') : k === 'tie' ? T('TIE 11:1', '타이 11:1') : T('SUITED TIE 50:1', '수티드 타이 50:1'));
  function draw() {
    S.dealerRow.innerHTML = '';
    const side = (c: Card | null, k: 'dragon' | 'tiger') => { const g = el('div', 'bacside ' + (k === 'dragon' ? 'b' : 'p')); g.append(el('b', '', name(k)), cardImg(c)); return g; };
    S.dealerRow.append(side(round ? round.dragon : null, 'dragon'), side(round ? round.tiger : null, 'tiger'));
    drawRoads(roads, road, ['虎', '龍', '和']);
    S.circles.innerHTML = '';
    for (const k of ['dragon', 'tie', 'suitedTie', 'tiger'] as DtBet[]) {
      const c = circle(name(k), bets[k], busy ? null : () => { if (rail < sel.value || bets[k] + sel.value > V.max) return; rail -= sel.value; bets[k] += sel.value; sfx('chip_bet', 0.4); draw(); }, pct(edge(k)));
      c.classList.add('dt-' + k); S.circles.append(c);
    }
    railSelector(S.railBox, sel, () => rail, () => !busy, draw);
    S.hud.innerHTML = ''; hudLine(S.hud, tr(W.rail), money(r2(rail))); hudLine(S.hud, tr(W.hands), String(stats.rounds));
    hudLine(S.hud, tr(T('Cost per hour at this bet', '이 베팅의 시간당 비용')), money(r2((last.dragon + last.tiger) * E.main * 140 + (last.tie + last.suitedTie) * E.tie * 140)));
    S.actions.innerHTML = '';
    S.actions.append(
      button(tr(W.clear), '', () => { rail += sum(bets); bets = empty(); draw(); }, !busy && sum(bets) > 0),
      button(tr(W.rebet), '', () => { if (rail < sum(last)) return; rail -= sum(last); bets = { ...last }; draw(); }, !busy && sum(bets) === 0 && sum(last) > 0 && rail >= sum(last)),
      button(tr(W.deal), 'gold', () => void deal(), !busy && sum(bets) > 0 && (bets.dragon + bets.tiger === 0 || bets.dragon >= V.min || bets.tiger >= V.min)),
      button(tr(W.leave), 'red', leave, !busy));
    S.coach.innerHTML = ''; S.coach.append(el('h4', '', tr(W.coach)), el('div', '', f(T('One card each; king high, ace low. A tie takes half of every Dragon and Tiger bet: {m}. Tie at 11:1 {t}; at 8:1 it would be 32.77%. About 140 rounds an hour.', '한 장씩, 킹이 가장 높고 에이스가 가장 낮다. 비기면 드래곤·타이거 베팅의 절반을 가져간다: {m}. 11 대 1 타이 {t}, 8 대 1이면 32.77%. 시간당 약 140판.'), { m: pct(E.main), t: pct(E.tie) })));
    missionLine(S, H.status);
  }
  async function deal() {
    busy = true; last = { ...bets };
    if (shoe.needsShuffle) { sfx('card_shuffle'); shoe = new Shoe(8, 0.9, rng); road.length = 0; }
    round = dealDT(shoe); draw(); sfx('card_flip', 0.5); await sleep(fast ? 0 : 500);
    let net = 0;
    for (const k of Object.keys(bets) as DtBet[]) { const a = bets[k]; if (!a) continue; const n = settleDT(round, k, a, LUMEN_DT); stats.handle += a; stats.expected += a * edge(k); net += n; rail += a + n; }
    road.push(round.result === 'dragon' ? 'banker' : round.result === 'tiger' ? 'player' : 'tie');
    stats.rounds++; stats.result += net;
    S.say(tr(round.result === 'tie' ? (round.suited ? T('Suited tie!', '수티드 타이!') : T('Tie: Dragon and Tiger bets lose half.', '타이: 드래곤·타이거 베팅은 절반을 잃는다.')) : round.result === 'dragon' ? T('Dragon wins.', '드래곤 승.') : T('Tiger wins.', '타이거 승.')) + `  (${net >= 0 ? '+' : '−'}${money(Math.abs(r2(net)))})`, 2200);
    payoff(S.root, net);
    H.onRound?.({ round, bets: { ...bets }, net });
    bets = empty(); busy = false; draw();
  }
  function leave() {
    rail += sum(bets); bets = empty();
    receipt(S.root, {
      header: V.header, rounds: stats.rounds, perHour: 140, roundsLabel: W.hands, handle: stats.handle, result: stats.result, expected: stats.expected,
      expectedNote: tr(T('Dragon/Tiger 3.73% · Tie at 11:1 10.36% · Suited tie 13.98%', '드래곤·타이거 3.73% · 11 대 1 타이 10.36% · 수티드 타이 13.98%')),
      theoEdge: 0.0373, compRate: 0.25, theoNote: T('Rated at 3.73%', '3.73%로 계산'),
    }, () => { wallet.cash += r2(rail); onExit(); });
  }
  draw();
}

// ================================================================ 시크보
export const LUMEN_SB = {
  header: 'PALAZZO LUMEN · SIC BO $10–$3,000', min: 10, buyins: [300, 500, 800],
  sign: ['SIC BO', '$10 – $3,000', 'SMALL 4–10 · BIG 11–17 PAY 1 TO 1 (LOSE ON ANY TRIPLE)', 'ANY TRIPLE 30 TO 1', 'SPECIFIC TRIPLE 180 TO 1'],
};
export interface SbHooks { status?(): string; onRoll?(i: { dice: Dice; bets: { bet: SbBet; amount: number }[]; net: number }): void; }
function dieFace(n: number) {
  const d = el('div', 'die d' + n);
  const spots: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  for (let i = 0; i < 9; i++) d.append(el('i', spots[n].includes(i) ? (n === 1 || n === 4 ? 'red' : 'on') : ''));
  return d;
}
export async function sicBoScreen(stage: HTMLElement, wallet: { cash: number }, onExit: () => void, H: SbHooks = {}) {
  const V = LUMEN_SB;
  const S = shell(stage, 'sicbo', 'SIC BO', V.sign);
  const rng = new Xoshiro128(cryptoSeed());
  let rail = await buyin(S.root, V.min, wallet, V.buyins, S.say);
  liveRail.get = () => rail;
  const sel = { value: 10 }; let busy = false; let dice: Dice | null = null; const hist: Dice[] = [];
  const bets = new Map<string, { bet: SbBet; amount: number }>(); let last: { bet: SbBet; amount: number }[] = [];
  const stats = { rounds: 0, handle: 0, result: 0, expected: 0 };
  const total = () => [...bets.values()].reduce((a, b) => a + b.amount, 0);
  const board = el('div', 'sbboard'); S.boardRow.replaceWith(board);
  const cell = (bet: SbBet, label: string, pay: string, cls = '') => {
    const c = el('div', 'sbc ' + cls); const k = betKey(bet);
    c.append(el('b', '', label), el('span', '', pay));
    const b = bets.get(k); if (b) { const p = el('div', 'pile'); chipPile(p, 0, 0, b.amount, { size: 26 }); c.append(p); }
    if (dice && sbMultiplier(bet, dice) > 0) c.classList.add('lit');
    c.title = pct(sbEdge(bet));
    c.onclick = () => { if (busy || rail < sel.value) return; const e = bets.get(k) ?? { bet, amount: 0 }; e.amount += sel.value; bets.set(k, e); rail -= sel.value; sfx('chip_bet', 0.4); draw(); };
    return c;
  };
  function draw() {
    S.dealerRow.innerHTML = '';
    const dome = el('div', 'dome'); (dice ?? [0, 0, 0]).forEach(n => dome.append(n ? dieFace(n) : el('div', 'die blank'))); S.dealerRow.append(dome);
    // 지난 결과판: 실제 시크보 테이블처럼 (아무것도 예측하지 않는다)
    if (hist.length) { const h = el('div', 'histstrip'); for (const d of hist.slice(-16)) { const t = d[0] + d[1] + d[2]; const trip = d[0] === d[1] && d[1] === d[2]; h.append(el('span', trip ? 'trip' : t <= 10 ? 'small' : 'big', trip ? `${d[0]}${d[0]}${d[0]}` : String(t))); } S.dealerRow.append(h); }
    if (dice) S.dealerRow.append(el('div', 'chand', `${dice[0] + dice[1] + dice[2]}`));
    board.innerHTML = '';
    const r1 = el('div', 'sbrow');
    r1.append(cell({ kind: 'small' }, tr(T('SMALL 4–10', '스몰 4–10')), '1:1', 'wide'), cell({ kind: 'odd' }, tr(T('ODD', '홀')), '1:1'));
    for (let n = 1; n <= 6; n++) r1.append(cell({ kind: 'double', n }, `${n}${n}`, `${PAYS.double}:1`, 'sm'));
    r1.append(cell({ kind: 'even' }, tr(T('EVEN', '짝')), '1:1'), cell({ kind: 'big' }, tr(T('BIG 11–17', '빅 11–17')), '1:1', 'wide'));
    const r1b = el('div', 'sbrow');
    for (let n = 1; n <= 3; n++) r1b.append(cell({ kind: 'triple', n }, `${n}${n}${n}`, `${PAYS.triple}:1`, 'sm'));
    r1b.append(cell({ kind: 'anyTriple' }, tr(T('ANY TRIPLE', '애니 트리플')), `${PAYS.anyTriple}:1`, 'wide'));
    for (let n = 4; n <= 6; n++) r1b.append(cell({ kind: 'triple', n }, `${n}${n}${n}`, `${PAYS.triple}:1`, 'sm'));
    const r2r = el('div', 'sbrow');
    for (let n = 4; n <= 17; n++) r2r.append(cell({ kind: 'total', n }, String(n), `${TOTAL_PAYS[n]}:1`, 'sm'));
    const r3 = el('div', 'sbrow');
    for (let a = 1; a <= 6; a++) for (let b = a + 1; b <= 6; b++) r3.append(cell({ kind: 'combo', a, b }, `${a}·${b}`, '5:1', 'xs'));
    const r4 = el('div', 'sbrow');
    for (let n = 1; n <= 6; n++) r4.append(cell({ kind: 'single', n }, String(n), '1:1 · 2:1 · 3:1', 'single'));
    board.append(r1, r1b, r2r, r3, r4);
    railSelector(S.railBox, sel, () => rail, () => !busy, draw);
    S.hud.innerHTML = ''; hudLine(S.hud, tr(W.rail), money(r2(rail))); hudLine(S.hud, tr(T('Rolls', '굴린 횟수')), String(stats.rounds)); hudLine(S.hud, tr(T('On the layout', '레이아웃 위')), money(total()));
    S.actions.innerHTML = '';
    S.actions.append(
      button(tr(W.clear), '', () => { rail += total(); bets.clear(); draw(); }, !busy && total() > 0),
      button(tr(W.rebet), '', () => { const need = last.reduce((a, b) => a + b.amount, 0); if (rail < need) return; rail -= need; for (const b of last) bets.set(betKey(b.bet), { ...b }); draw(); }, !busy && total() === 0 && last.length > 0),
      button(tr(T('Shake', '흔들기')), 'gold', () => void roll(), !busy && total() >= V.min),
      button(tr(W.leave), 'red', leave, !busy));
    S.coach.innerHTML = ''; S.coach.append(el('h4', '', tr(W.coach)), el('div', '', tr(T('216 ways for three dice. Small, Big, Odd and Even lose to any triple: 2.78%. Single numbers 7.87%. Everything else 9.7% to 18.98%. Hover a square for its edge.', '주사위 셋은 216가지. 스몰·빅·홀·짝은 트리플에 진다: 2.78%. 단일 숫자 7.87%. 나머지는 9.7%~18.98%. 칸에 마우스를 올리면 엣지가 보인다.'))));
    missionLine(S, H.status);
  }
  async function roll() {
    busy = true; last = [...bets.values()].map(b => ({ ...b })); dice = null; draw(); sfx('dice_rattle');
    await sleep(fast ? 0 : 900);
    dice = [1 + Math.floor(rng.next() * 6), 1 + Math.floor(rng.next() * 6), 1 + Math.floor(rng.next() * 6)];
    hist.push(dice);
    let net = 0;
    for (const b of bets.values()) { const m = sbMultiplier(b.bet, dice); const n = m * b.amount; net += n; rail += b.amount + n; stats.handle += b.amount; stats.expected += b.amount * sbEdge(b.bet); }
    stats.rounds++; stats.result += net;
    const t = dice[0] + dice[1] + dice[2]; const trip = dice[0] === dice[1] && dice[1] === dice[2];
    S.say(f(T('{a}-{b}-{c}: {t}{x}', '{a}-{b}-{c}: {t}{x}'), { a: dice[0], b: dice[1], c: dice[2], t, x: trip ? tr(T(' · triple! Small and Big lose.', ' · 트리플! 스몰·빅은 진다.')) : '' }) + `  (${net >= 0 ? '+' : '−'}${money(Math.abs(r2(net)))})`, 2600);
    payoff(S.root, net);
    H.onRoll?.({ dice, bets: last, net });
    bets.clear(); busy = false; draw();
  }
  function leave() {
    rail += total(); bets.clear();
    receipt(S.root, {
      header: V.header, rounds: stats.rounds, perHour: 55, roundsLabel: T('Rolls', '굴린 횟수'), handle: stats.handle, result: stats.result, expected: stats.expected,
      expectedNote: tr(T('Exact edge of each bet you made, from the 216 outcomes', '216가지 결과로 계산한 각 베팅의 정확한 엣지')),
      theoEdge: 0.08, compRate: 0.25, theoNote: T('Rated at 8% of all Sic Bo action', '시크보 전체를 8%로 계산'),
    }, () => { wallet.cash += r2(rail); onExit(); });
  }
  draw();
}

// ================================================================ 파이고우 타일
export const LUMEN_TILES = {
  header: 'PALAZZO LUMEN · PAI GOW TILES $25–$3,000 · 5% COMMISSION', min: 25, max: 3000, buyins: [600, 1000, 1500],
  sign: ['PAI GOW TILES', '$25 – $3,000', 'WIN BOTH HANDS TO WIN · 5% COMMISSION', 'COPIES AND 0–0 GO TO THE BANK', 'PLAYERS MAY BANK EVERY OTHER HAND'],
};
export interface TileHooks { status?(): string; onHand?(i: { result: 'win' | 'lose' | 'push'; banked: boolean; fouls: number; houseWay: boolean; net: number }): void; }
export function tileEl(t: Tile, cls = '') {
  const d = el('div', 'tile ' + cls);
  const half = (n: number, teen: boolean) => {
    const h = el('div', 'th n' + n);
    const spots: Record<number, number[]> = { 1: [4], 2: [3, 5], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
    for (let i = 0; i < 9; i++) {
      const on = spots[n].includes(i);
      // 1점·4점은 빨강, 6-6(틴)은 한 줄씩 빨강, 나머지는 흰색
      const red = n === 1 || n === 4 || (teen && on && i % 3 === 0);
      h.append(el('i', on ? (red ? 'red' : 'on') : ''));
    }
    return h;
  };
  const teen = t.a === 6 && t.b === 6;
  d.append(half(t.a, teen), half(t.b, teen));
  return d;
}
export async function paiGowTilesScreen(stage: HTMLElement, wallet: { cash: number }, onExit: () => void, H: TileHooks = {}) {
  const V = LUMEN_TILES;
  const S = shell(stage, 'tiles', 'PAI GOW TILES', V.sign);
  const rng = new Xoshiro128(cryptoSeed());
  let rail = await buyin(S.root, V.min, wallet, V.buyins, S.say);
  liveRail.get = () => rail;
  const sel = { value: 25 }; let bet = 0, lastBet = 0; let phase: 'bet' | 'set' | 'done' = 'bet'; let busy = false; let note = '';
  let mine: Tile[] = [], house: Tile[] = []; let pickHigh = new Set<number>(); let mySet: TileSetting | null = null, houseSet: TileSetting | null = null;
  let fouls = 0, handNo = 0; let bankNext = false;
  const stats = { rounds: 0, handle: 0, result: 0, pushes: 0, expected: 0 };
  const ko = lang === 'ko';
  const label = (s: [Tile, Tile]) => value2(...s).label[ko ? 1 : 0];
  function draw() {
    S.dealerRow.innerHTML = ''; S.boardRow.innerHTML = ''; S.playerRow.innerHTML = '';
    const showSet = (row: HTMLElement, s: TileSetting, who: string) => {
      const g = el('div', 'tset'); g.append(el('b', '', who));
      const hi = el('div', 'thand'); hi.append(...s.high.map(t => tileEl(t)), el('span', '', label(s.high)));
      const lo = el('div', 'thand'); lo.append(...s.low.map(t => tileEl(t)), el('span', '', label(s.low)));
      g.append(hi, lo); row.append(g);
    };
    if (houseSet) showSet(S.dealerRow, houseSet, tr(T('Dealer (house way)', '딜러 (하우스 웨이)')));
    else if (house.length) { const g = el('div', 'tset'); house.forEach(() => g.append(el('div', 'tile back'))); S.dealerRow.append(g); }
    if (phase === 'set') {
      const hw = tileHouseWay(mine); const hwIds = new Set(hw.high.map(t => t.id));
      const g = el('div', 'tset pick');
      mine.forEach((t, i) => { const e = tileEl(t, 'pick' + (pickHigh.has(i) ? ' up' : '') + (hwIds.has(t.id) ? ' hw' : '')); e.onclick = () => { if (pickHigh.has(i)) pickHigh.delete(i); else if (pickHigh.size < 2) pickHigh.add(i); sfx('ui_click'); draw(); }; g.append(e); });
      S.playerRow.append(g);
      if (pickHigh.size === 2) {
        const hi = [...pickHigh].map(i => mine[i]) as [Tile, Tile]; const lo = mine.filter((_, i) => !pickHigh.has(i)) as [Tile, Tile];
        S.boardRow.append(el('div', 'chand', f(T('High: {h} · Low: {l}', '높은 손: {h} · 낮은 손: {l}'), { h: label(hi), l: label(lo) })));
      }
    } else if (mySet) showSet(S.playerRow, mySet, bankNext ? tr(T('You (bank)', '나 (뱅커)')) : tr(T('You', '나')));
    S.circles.innerHTML = '';
    S.circles.append(circle(tr(T('BET', '베팅')), bet, phase === 'bet' && !busy ? () => { if (rail < sel.value || bet + sel.value > V.max) return; rail -= sel.value; bet += sel.value; sfx('chip_bet', 0.4); draw(); } : null, `MIN $${V.min}`));
    railSelector(S.railBox, sel, () => rail, () => phase === 'bet' && !busy, draw);
    S.hud.innerHTML = ''; hudLine(S.hud, tr(W.rail), money(r2(rail))); hudLine(S.hud, tr(W.hands), String(stats.rounds)); hudLine(S.hud, tr(T('Pushes', '푸시')), String(stats.pushes));
    hudLine(S.hud, tr(T('Bank', '뱅커')), bankNext ? tr(T('you', '나')) : tr(T('house', '하우스')));
    S.actions.innerHTML = '';
    if (phase !== 'set') {
      S.actions.append(
        button(tr(T('Bank this hand', '이번 판 뱅커 잡기')), bankNext ? 'gold' : '', () => { bankNext = !bankNext; draw(); }, phase === 'bet' && !busy && handNo % 2 === 1),
        button(tr(W.clear), '', () => { rail += bet; bet = 0; draw(); }, phase === 'bet' && bet > 0),
        button(tr(W.deal), 'gold', () => void deal(), !busy && phase === 'bet' && bet >= V.min),
        button(tr(W.leave), 'red', leave, !busy));
    } else {
      S.actions.append(button(tr(T('House way', '하우스 웨이로')), '', () => { const h = tileHouseWay(mine); pickHigh = new Set(h.high.map(t => mine.indexOf(t))); draw(); }, !busy),
        button(tr(T('Set hand', '세팅 완료')), 'gold', () => void setHand(), !busy && pickHigh.size === 2));
    }
    S.coach.innerHTML = ''; S.coach.append(el('h4', '', tr(W.coach)));
    S.coach.append(el('div', '', phase === 'set'
      ? tr(T('Tap two tiles for the HIGH hand. Pairs rank first (Gee Joon, Teen, Day…), then Wong and Gong, then points (last digit). The high hand may not rank below the low hand. Green: house way.', '높은 손에 넣을 타일 두 개를 누르세요. 페어가 먼저(지존, 틴, 데이…), 그다음 왕과 공, 그다음 점수(끝자리). 높은 손이 낮은 손보다 낮으면 안 된다. 초록 테두리: 하우스 웨이.'))
      : tr(T('Win both hands to win; lose both to lose; one each is a push. The bank wins copies and 0–0. Against the house way: about 2.5% per hand. Banking: about half a percent.', '두 손을 다 이겨야 이기고, 다 지면 지고, 하나씩이면 푸시. 뱅커가 카피와 0 대 0을 가져간다. 하우스 웨이 상대로 판당 약 2.5%, 뱅커를 잡으면 약 0.5%.'))));
    if (handNo % 2 === 1 && phase === 'bet') S.coach.append(el('div', 'note', tr(T('You may bank this hand: you win the copies, and pay 5% on what you win.', '이번 판은 뱅커를 잡을 수 있다: 카피를 가져가고, 딴 돈에 5%를 낸다.'))));
    if (note) S.coach.append(el('div', 'note', note));
    missionLine(S, H.status);
  }
  async function deal() {
    busy = true; note = ''; lastBet = bet; mySet = houseSet = null; pickHigh = new Set();
    const set = shuffle(newTileSet(), rng); mine = set.slice(0, 4); house = set.slice(4, 8);
    sfx('dice_rattle', 0.5); await sleep(fast ? 0 : 400); sfx('card_deal', 0.5);
    phase = 'set'; busy = false; draw();
  }
  async function setHand() {
    const hi = [...pickHigh].map(i => mine[i]) as [Tile, Tile]; const lo = mine.filter((_, i) => !pickHigh.has(i)) as [Tile, Tile];
    if (tileFoul(hi, lo)) { fouls++; S.say(tr(T('Foul: the high hand ranks below the low hand. Swap them or reset.', '파울: 높은 손이 낮은 손보다 낮다. 바꾸거나 다시 세팅하세요.')), 2600); sfx('ui_click'); missionLine(S, H.status); return; }
    busy = true; mySet = { high: hi, low: lo };
    const hw = tileHouseWay(mine); const usedHw = hw.high.every(t => hi.includes(t));
    houseSet = tileHouseWay(house); phase = 'done'; draw(); sfx('card_flip'); await sleep(fast ? 0 : 600);
    const banked = bankNext;
    const r = settleTiles(mySet, houseSet, bet, banked);
    rail += bet + r.net; stats.rounds++; stats.handle += bet; stats.result += r.net; stats.expected += bet * (banked ? 0.0053 : 0.025); if (r.result === 'push') stats.pushes++;
    const w = (x: number) => (x > 0 ? tr(T('win', '승')) : tr(T('lose', '패')));
    note = f(T('High {h}, low {l}.', '높은 손 {h}, 낮은 손 {l}.'), { h: w(r.high), l: w(r.low) });
    S.say(note + ' ' + (r.result === 'win' ? `+${money(r.net)} (${tr(T('after 5% commission', '수수료 5% 뗌'))})` : r.result === 'push' ? tr(T('Push.', '푸시.')) : `−${money(bet)}`), 3000);
    payoff(S.root, r.net, { bet });
    H.onHand?.({ result: r.result, banked, fouls, houseWay: usedHw, net: r.net });
    bet = 0; busy = false; handNo++; bankNext = false; draw();
    await sleep(fast ? 0 : 1300);
    mine = []; house = []; mySet = houseSet = null; phase = 'bet'; if (lastBet <= rail) { rail -= lastBet; bet = lastBet; } draw();
  }
  function leave() {
    rail += bet; bet = 0;
    receipt(S.root, {
      header: V.header, rounds: stats.rounds, perHour: 30, roundsLabel: W.hands, handle: stats.handle, result: stats.result, expected: stats.expected,
      expectedNote: tr(T('About 2.5% a hand against the house way, about 0.5% when you bank; roughly 4 hands in 10 push', '하우스 웨이 상대로 판당 약 2.5%, 뱅커를 잡으면 약 0.5%. 열 판에 네 판쯤 푸시')),
      theoEdge: 0.025, compRate: 0.25, theoNote: T('Rated at 2.5%', '2.5%로 계산'),
    }, () => { wallet.cash += r2(rail); onExit(); });
  }
  draw();
}
