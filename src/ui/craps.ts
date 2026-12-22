// 실버 랜턴 크랩스 한 자리 ($5, 3-4-5배 오즈). 엔진 CrapsTable이 판정하고, 화면은 칩과 퍽과 주사위만 그린다.
import { Xoshiro128, cryptoSeed } from '../core/rng';
import { betEdge, BetKind, CrapsBet, CrapsRules, CrapsTable, exactEdges, rollDice, RULES_345 } from '../games/craps';
import { el, sleep } from './dom';
import { money } from './i18n';
import { sfx } from './sound';
import { buyin, button, chipPile, cutin, L, makeSay, railSelector, receipt, tr, liveRail } from './tablekit';
import { payoff } from './juice';

const ROLLS_PER_HOUR = 100;
export interface CrapsVenue { svg: string; header: string; rules: CrapsRules; min: number; max: number; ratedEdge: number; compRate: number; buyins: number[]; oddsText: L; }
/** 실버 랜턴: $5, 3-4-5배 오즈. 크랩스는 1.5%로 평가 (라인 + 약간의 플레이스 가정, 게임 속 정책) */
/** 장 미션용 갈고리. 블랙잭의 BjHooks와 같은 방식 */
export interface CrapsHooks {
  status?(): string;
  /** 놓기 전에 불린다. false면 놓지 않는다 */
  onPlace?(kind: BetKind, amount: number): boolean | void;
  /** 매 롤이 정산된 뒤. before/after는 퍽 상태, bets는 롤 직전에 걸려 있던 베팅 */
  onRoll?(info: { roll: [number, number]; before: number | null; after: number | null; bets: CrapsBet[]; net: number; maxOdds: (b: CrapsBet) => number }): void;
}
export const SILVER_LANTERN_CRAPS: CrapsVenue = {
  svg: 'craps_silver_lantern', header: 'SILVER LANTERN · CRAPS $5 · 3-4-5x ODDS', rules: { ...RULES_345, breakage: 1 }, min: 5, max: 1000, ratedEdge: 0.015, compRate: 0.3, buyins: [200, 300, 500],
  oddsText: { en: 'Max 3x on 4/10, 4x on 5/9, 5x on 6/8.', ko: '4·10은 3배, 5·9는 4배, 6·8은 5배까지.' },
};

type Zone = [number, number, number, number];
export const GOLDEN_SPUR_CRAPS: CrapsVenue = {
  svg: 'craps_golden_spur', header: 'GOLDEN SPUR · CRAPS $5 · 10x ODDS', rules: { ...RULES_345, breakage: 1, maxOdds: { 4: 10, 5: 10, 6: 10, 8: 10, 9: 10, 10: 10 } }, min: 5, max: 2000, ratedEdge: 0.015, compRate: 0.3, buyins: [200, 500, 1000],
  oddsText: { en: 'Golden Spur allows 10x odds on every point.', ko: '골든 스퍼는 모든 포인트에 10배 오즈까지.' },
};
interface Zones { [k: string]: Zone | unknown; puck: Record<string, [number, number]>; }

const S = {
  placeBets: { en: 'Pick a chip, tap a betting area, then roll. New to craps? Start with the pass line only.', ko: '칩을 고르고 베팅 칸을 누른 뒤 굴리세요. 크랩스가 처음이면 패스 라인만 거세요.' },
  roll: { en: 'Roll', ko: '굴리기' }, odds: { en: 'Add odds', ko: '오즈 얹기' }, leave: { en: 'Color up & leave', ko: '칩 바꾸고 일어서기' },
  comeOut: { en: 'Come-out roll', ko: '컴아웃 롤' }, point: { en: 'Point is {p}', ko: '포인트 {p}' },
  rail: { en: 'Chips on the rail', ko: '레일 위 칩' }, onTable: { en: 'On the table', ko: '테이블 위' },
  lineOnlyComeOut: { en: 'Pass and don’t pass go down on the come-out roll. Use come or don’t come now.', ko: '패스·돈 패스는 컴아웃 때만 걸 수 있습니다. 지금은 컴·돈 컴을 쓰세요.' },
  comeNeedsPoint: { en: 'Come bets need a point first. Use the pass line now.', ko: '컴 베팅은 포인트가 선 다음에만 됩니다. 지금은 패스 라인.' },
  oddsHow: { en: 'Odds go behind a line or come bet that has a point.', ko: '오즈는 포인트가 선 라인·컴 베팅 뒤에 얹습니다.' },
  oddsMax: { en: 'Odds are at the table maximum.', ko: '오즈가 최대입니다.' },
  takeDown: { en: 'Take down', ko: '베팅 내리기' }, takeHow: { en: 'Tap a bet to take it back.', ko: '내릴 베팅을 누르세요.' },
  contract: { en: 'A line bet with a point is a contract: it stays until it wins or loses. Odds behind it can come down.', ko: '포인트가 선 라인 베팅은 계약이다: 이기거나 질 때까지 남는다. 뒤의 오즈는 내릴 수 있다.' },
  oddsWhich: { en: 'Tap the line or come bet that should get the odds.', ko: '오즈를 얹을 라인이나 컴 베팅을 누르세요.' },
  placeUnit: { en: 'Place 6 and 8 in $6 units so they pay $7.', ko: '플레이스 6·8은 $6 단위로 걸어야 $7을 받습니다.' },
  overMax: { en: 'That is over the table maximum.', ko: '테이블 최대 베팅을 넘습니다.' },
  noBets: { en: 'Put a bet down first.', ko: '먼저 베팅하세요.' },
  more: { en: 'Buy · lay · props', ko: '바이 · 레이 · 프롭' },
  moreTitle: { en: 'Call it to the dealer', ko: '딜러에게 말로 거는 베팅' },
  moreBody: { en: 'These bets are called out and the dealer books them. Buy 4/10: true odds, 5% commission on a win only (1.67%). Lay: you bet the 7 comes first, true odds, 5% of the win (1.67–2.27%). Horn, C&E and hops are one-roll bets at 11–14%. Payouts are in whole dollars: the cents stay with the house, so bet $6 on 6/8 and even amounts of odds on 5/9.', ko: '말로 부르면 딜러가 놓아 주는 베팅. 바이 4·10: 진짜 배당, 이길 때만 5% 커미션 (1.67%). 레이: 7이 먼저 나온다에 건다, 진짜 배당, 이긴 금액의 5% (1.67~2.27%). 혼, C&E, 홉은 한 번 굴림 베팅 11~14%. 지급은 1달러 단위: 센트는 하우스 몫이니 6·8은 $6, 5·9 오즈는 짝수로.' },
  offOn: { en: 'Place & buy: {s}', ko: '플레이스·바이: {s}' }, sOff: { en: 'off this roll', ko: '이번 굴림 꺼짐' }, sNorm: { en: 'normal (off on the come-out)', ko: '보통 (컴아웃엔 꺼짐)' }, sOn: { en: 'working on the come-out', ko: '컴아웃에도 켜짐' },
  downXtra: { en: 'Take down buys and lays', ko: '바이·레이 내리기' },
  hopPick: { en: 'Hop: pick two dice', ko: '홉: 주사위 두 개 고르기' },
  unit4: { en: 'A horn bet goes in units of $4 (one dollar on each number).', ko: '혼은 $4 단위 (숫자마다 1달러).' },
  unit2: { en: 'C&E goes in units of $2.', ko: 'C&E는 $2 단위.' },
  coach: { en: 'Nina’s coaching', ko: '니나의 코칭' },
  coachText: { en: 'Pass line 1.41%. Odds behind it: 0%, the only bet in the casino with no house edge. Place 6/8 1.52%, field 2.78%. Everything in the middle is 9–17%: that is where the table makes its money.', ko: '패스 라인 1.41%. 그 뒤에 얹는 오즈는 0%, 카지노에서 하우스 엣지가 없는 유일한 베팅이다. 플레이스 6·8 1.52%, 필드 2.78%. 가운데 프로포지션은 9~17%: 테이블은 거기서 돈을 번다.' },
  rolls: { en: 'Rolls', ko: '굴린 횟수' },
  expectedNote: { en: 'Each bet at its exact edge; odds at 0%', ko: '베팅마다 정확한 엣지, 오즈는 0%' },
  theoNote: { en: 'Rated at 1.5% of every bet except free odds (odds have no edge, so the pit does not rate them)', ko: '프리 오즈를 뺀 모든 베팅의 1.5%로 계산 (오즈는 엣지가 없어 피트가 레이팅하지 않는다)' },
};
const f = (x: L, v: Record<string, string | number> = {}) => tr(x).replace(/\{(\w+)\}/g, (_, k) => String(v[k]));

/** 스틱맨이 외치는 말. 실제 크랩스 테이블의 관용 표현 */
function call(a: number, b: number, before: number | null): L {
  const s = a + b;
  if (before === null) {
    if (s === 7) return { en: 'Seven, winner! Pay the line.', ko: '세븐, 위너! 라인에 지급.' };
    if (s === 11) return { en: 'Yo-leven! Winner on the line.', ko: '요-레븐! 라인 승리.' };
    if (s === 2) return { en: 'Aces, craps! Line away.', ko: '에이시스, 크랩스! 라인 패배.' };
    if (s === 3) return { en: 'Ace-deuce, craps three!', ko: '에이스 듀스, 크랩스 3!' };
    if (s === 12) return { en: 'Twelve, craps! Don’t pass bars it.', ko: '12, 크랩스! 돈 패스는 비김.' };
    return { en: `The point is ${s}. Mark it!`, ko: `포인트는 ${s}. 퍽을 올려!` };
  }
  if (s === 7) return { en: 'Seven out! Pay the don’ts.', ko: '세븐 아웃! 돈 패스에 지급.' };
  if (s === before) return { en: `${s}, winner! Front line winner!`, ko: `${s}, 위너! 패스 라인 승리!` };
  const hard = a === b && [4, 6, 8, 10].includes(s) ? { en: ` the hard way`, ko: ' 하드웨이' } : { en: '', ko: '' };
  return { en: `${s}${hard.en}.`, ko: `${s}${hard.ko}.` };
}

export async function crapsScreen(stage: HTMLElement, wallet: { cash: number }, onExit: () => void, V: CrapsVenue = SILVER_LANTERN_CRAPS, H: CrapsHooks = {}) {
  const MIN = V.min, MAX = V.max, RATED_EDGE = V.ratedEdge, COMP_RATE = V.compRate;
  stage.innerHTML = '';
  const root = el('div', 'screen felt'); stage.append(root);
  const [svgText, zones] = await Promise.all([
    fetch(`assets/tables/${V.svg}.svg`).then(r => r.text()),
    fetch(`assets/tables/${V.svg}.zones.json`).then(r => r.json() as Promise<Zones>),
  ]);
  root.innerHTML = svgText;
  const hit = el('div', 'layer hitlayer'); const chips = el('div', 'layer'); const ui = el('div', 'layer');
  root.append(hit, chips, ui);
  const hud = el('div', 'hud small craps'); const msg = el('div', 'msg'); const railBox = el('div', 'railchips'); const actions = el('div', 'actions craps');
  const dice = el('div', 'dicebox');
  const missionBox = el('div', 'missionbox craps');
  ui.append(hud, msg, railBox, actions, dice, missionBox);
  const say = makeSay(msg);

  const rng = new Xoshiro128(cryptoSeed());
  const table = new CrapsTable(V.rules);
  const edges = exactEdges() as unknown as Record<string, number>;
  let rail = 0; let busy = false; const sel = { value: 5 };
  const stats = { rounds: 0, handle: 0, result: 0, expected: 0, odds: 0 };
  const Z = (k: string) => zones[k] as Zone;

  const KINDS: BetKind[] = ['pass', 'dontPass', 'come', 'dontCome', 'field', 'place4', 'place5', 'place6', 'place8', 'place9', 'place10', 'big6', 'big8', 'any7', 'anyCraps', 'yo', 'aceDeuce', 'aces', 'boxcars', 'hard4', 'hard6', 'hard8', 'hard10'];
  /** 아직 굴리지 않은, 새로 놓은 베팅 */
  const pending = new Map<BetKind, number>();
  /** 말로 건 베팅 (버튼으로): 바이·레이·혼·C&E·홉 */
  const spoken: { kind: BetKind; amount: number; hop?: [number, number] }[] = [];
  /** 플레이스·바이 켜기/끄기: 0 보통, 1 이번 굴림 끔, 2 컴아웃에도 켬 */
  let placeMode = 0;

  hit.onclick = e => {
    if (busy) return;
    const r = root.getBoundingClientRect(); const sc = r.width / 1280;
    const x = (e.clientX - r.left) / sc, y = (e.clientY - r.top) / sc;
    for (const k of KINDS) {
      const zz = zones[k] as Zone | undefined; if (!zz) continue;
      const [cx, cy, w, h] = zz;
      if (Math.abs(x - cx) <= w / 2 && Math.abs(y - cy) <= h / 2) {
        if (mode === 'down') { takeDown(k); return; }
        if (mode === 'odds') { oddsOn(k); return; }
        addPending(k); return;
      }
    }
  };
  let mode: '' | 'down' | 'odds' = '';
  /** 내리기: 아직 안 굴린 베팅, 또는 계약이 아닌 베팅(플레이스·필드·프로포지션·하드웨이). 포인트가 선 라인·컴은 오즈만 */
  function takeDown(k: BetKind) {
    mode = '';
    if (pending.has(k)) { rail += pending.get(k)!; pending.delete(k); sfx('chip_bet'); draw(); return; }
    const contract = (b: CrapsBet) => (b.kind === 'pass' || b.kind === 'come') && b.point;
    const placeN = k.startsWith('place') ? Number(k.slice(5)) : 0;
    const comeHere = placeN ? table.bets.find(b => b.kind === 'come' && b.point === placeN && (b.odds ?? 0) > 0) : undefined;
    const line = k === 'pass' ? table.bets.find(b => b.kind === 'pass' && b.point && (b.odds ?? 0) > 0) : comeHere;
    const mine = table.bets.filter(b => b.kind === k && !contract(b) && b.kind !== 'pass' && b.kind !== 'dontPass' && b.kind !== 'come' && b.kind !== 'dontCome');
    if (mine.length) { for (const b of mine) rail += b.amount; table.bets = table.bets.filter(b => !mine.includes(b)); sfx('chip_bet'); draw(); return; }
    // 돈 패스·돈 컴은 언제든 내릴 수 있다 (손님에게 불리한 선택이지만 규칙상 허용)
    const dont = table.bets.find(b => (b.kind === k || (k.startsWith('place') && b.kind === 'dontCome' && b.point === placeN)) && (b.kind === 'dontPass' || b.kind === 'dontCome'));
    if (dont) { rail += dont.amount + (dont.odds ?? 0); table.bets = table.bets.filter(b => b !== dont); sfx('chip_bet'); draw(); return; }
    if (line) { rail += line.odds ?? 0; stats.odds -= line.odds ?? 0; stats.handle -= line.odds ?? 0; line.odds = 0; sfx('chip_bet'); draw(); return; }
    say(tr(S.contract), 3000); draw();
  }
  function oddsOn(k: BetKind) {
    mode = '';
    const placeN = k.startsWith('place') ? Number(k.slice(5)) : 0;
    const b = k === 'pass' || k === 'dontPass' ? table.bets.find(x => x.kind === k && x.point) : placeN ? table.bets.find(x => (x.kind === 'come' || x.kind === 'dontCome') && x.point === placeN) : undefined;
    if (!b) { say(tr(S.oddsWhich), 2400); draw(); return; }
    try { if (rail >= sel.value) { table.addOdds(b, (b.odds ?? 0) + sel.value); rail -= sel.value; stats.handle += sel.value; stats.odds += sel.value; sfx('chip_bet'); oddsTip(b); } } catch { say(tr(S.oddsMax), 2000); }
    draw();
  }
  function addPending(k: BetKind) {
    if (rail < sel.value) return;
    if ((k === 'pass' || k === 'dontPass') && table.point !== null) { say(tr(S.lineOnlyComeOut), 2500); return; }
    if ((k === 'come' || k === 'dontCome') && table.point === null) { say(tr(S.comeNeedsPoint), 2500); return; }
    const now = (pending.get(k) ?? 0) + sel.value + table.bets.filter(b => b.kind === k && !b.point).reduce((a, b) => a + b.amount, 0);
    if (now > MAX) { say(tr(S.overMax)); return; }
    if (H.onPlace?.(k, sel.value) === false) return;
    if ((k === 'place6' || k === 'place8') && (now % 6 !== 0)) say(tr(S.placeUnit), 2200);
    pending.set(k, (pending.get(k) ?? 0) + sel.value);
    rail -= sel.value; sfx('chip_bet'); draw();
  }
  /** 5·9 오즈는 짝수로, 6·8 오즈는 $5 단위로: 아니면 내림으로 센트를 잃는다 */
  function oddsTip(b: CrapsBet) {
    const p = b.point ?? 0, o = b.odds ?? 0; const dont = b.kind === 'dontPass' || b.kind === 'dontCome';
    const bad = dont ? ((p === 4 || p === 10) && o % 2) || ((p === 5 || p === 9) && o % 3) || ((p === 6 || p === 8) && o % 6) : ((p === 5 || p === 9) && o % 2) || ((p === 6 || p === 8) && o % 5);
    if (bad) say(tr(dont ? { en: 'Lay odds in units the true odds divide: 4/10 in $2, 5/9 in $3, 6/8 in $6. Otherwise the cents go to the house.', ko: '레이 오즈는 진짜 배당이 나눠지는 단위로: 4·10은 $2, 5·9는 $3, 6·8은 $6. 아니면 센트가 하우스로 간다.' } : { en: 'Odds on 5/9 go in even amounts and on 6/8 in $5 units, or the dealer rounds the payout down.', ko: '5·9 오즈는 짝수로, 6·8 오즈는 $5 단위로. 아니면 딜러가 지급을 내린다.' }), 3200);
  }
  function addOdds() {
    const lines = table.bets.filter(b => (b.kind === 'pass' || b.kind === 'come' || b.kind === 'dontPass' || b.kind === 'dontCome') && b.point);
    if (!lines.length) { say(tr(S.oddsHow) + ' ' + tr(V.oddsText), 3200); return; }
    if (lines.length > 1) { mode = 'odds'; say(tr(S.oddsWhich), 2600); draw(); return; } // 어느 베팅에 얹을지 직접 고른다
    for (const b of lines) {
      const want = (b.odds ?? 0) + sel.value;
      try { if (rail >= sel.value) { table.addOdds(b, want); rail -= sel.value; stats.handle += sel.value; stats.odds += sel.value; sfx('chip_bet'); oddsTip(b); draw(); return; } } catch { /* 이 베팅은 이미 최대 */ }
    }
    say(tr(S.oddsMax), 2000);
  }

  function speak(kind: BetKind, hop?: [number, number]) {
    let amt = sel.value;
    if (kind === 'horn' && amt % 4) { say(tr(S.unit4), 2600); amt = Math.max(4, Math.round(amt / 4) * 4); }
    if (kind === 'ce' && amt % 2) { say(tr(S.unit2), 2600); amt = Math.max(2, Math.round(amt / 2) * 2); }
    if (rail < amt) return;
    if (H.onPlace?.(kind, amt) === false) return;
    spoken.push({ kind, amount: amt, hop }); rail -= amt; sfx('chip_bet'); draw();
  }
  function moreBets() {
    const m = el('div', 'modal'); const p = el('div', 'panel wide crapsmore');
    p.append(el('h3', '', tr(S.moreTitle)), el('p', 'freenote', tr(S.moreBody)));
    const row = (items: [string, () => void][]) => { const r = el('div', 'row wrap'); for (const [l, fn] of items) r.append(button(l, 'small', () => { fn(); m.remove(); })); return r; };
    const pt = table.point;
    // 지금 고른 칩으로 건다면 실제 엣지: 작은 바이·레이는 $1 최소 커미션 때문에 비싸다
    const amtFor = (k: BetKind) => k === 'horn' ? Math.max(4, Math.round(sel.value / 4) * 4) : k === 'ce' ? Math.max(2, Math.round(sel.value / 2) * 2) : sel.value;
    const lab = (name: string, k: BetKind) => `${name} · ${(betEdge(k, amtFor(k), V.rules) * 100).toFixed(2)}%`;
    p.append(el('div', 'proto', f({ en: 'Edges below are for a {a} chip, after the $1 minimum commission and whole-dollar payouts. Buy 4/10 at $20+, lay 4/10 at $40, lay 5/9 at $30, lay 6/8 at $30 to get the posted price.', ko: '아래 엣지는 {a} 칩 기준, $1 최소 커미션과 1달러 단위 지급까지 넣은 값. 공지된 가격을 받으려면 바이 4·10은 $20 이상, 레이 4·10은 $40, 5·9는 $30, 6·8은 $30.' }, { a: money(sel.value) })));
    p.append(row([[lab('Buy 4', 'buy4'), () => speak('buy4')], [lab('Buy 10', 'buy10'), () => speak('buy10')], ...[4, 5, 6, 8, 9, 10].map((n): [string, () => void] => [lab(`Lay ${n}`, ('lay' + n) as BetKind), () => speak(('lay' + n) as BetKind)])]));
    p.append(row([[lab('Horn', 'horn'), () => speak('horn')], [lab('C&E', 'ce'), () => speak('ce')]]));
    p.append(el('div', 'freenote', tr({ en: 'Horn, C&E and hops are one-roll bets: win or lose, they come down after the next roll.', ko: '혼, C&E, 홉은 한 번 굴림 베팅: 이기든 지든 다음 굴림 뒤에 내려간다.' })));
    p.append(el('div', 'proto', tr(S.hopPick)));
    const hops: [string, () => void][] = [];
    for (let a = 1; a <= 6; a++) for (let b = a; b <= 6; b++) hops.push([`${a}-${b}`, () => speak('hop', [a, b])]);
    p.append(row(hops));
    const xtra = table.bets.filter(b => b.kind.startsWith('buy') || b.kind.startsWith('lay'));
    const tail = el('div', 'row');
    if (xtra.length || spoken.length) tail.append(button(tr(S.downXtra), '', () => { for (const b of xtra) rail += b.amount; table.bets = table.bets.filter(b => !xtra.includes(b)); for (const sp of spoken.splice(0)) rail += sp.amount; sfx('chip_bet'); m.remove(); draw(); }));
    tail.append(button(tr({ en: 'Close', ko: '닫기' }), 'gold', () => m.remove()));
    p.append(tail); m.append(p); ui.append(m); void pt;
  }

  // ---------------------------------------------------------------- 그리기
  function betPos(b: CrapsBet): [number, number] {
    if ((b.kind === 'come' || b.kind === 'dontCome') && b.point) { const [x, y, , h] = Z('place' + b.point); return [x + (b.kind === 'come' ? -26 : 26), y - h / 2 + 20]; }
    if (b.kind === 'pass') { const [x, y] = Z('pass'); return [x - 120, y + 4]; }
    if (b.kind === 'dontPass') { const [x, y] = Z('dontPass'); return [x + 120, y]; }
    return posOf(b.kind, b.hop);
  }
  function posOf(kind: BetKind, hop?: [number, number]): [number, number] {
    if (kind.startsWith('buy')) { const [x, y, , h] = Z('place' + kind.slice(3)); return [x, y - h / 2 + 8]; }
    if (kind.startsWith('lay')) { const [x, y, , h] = Z('place' + kind.slice(3)); return [x + 30, y - h / 2 + 8]; }
    if (kind === 'horn' || kind === 'ce' || kind === 'hop') { const [x, y] = Z('anyCraps'); return [x + (kind === 'horn' ? -60 : kind === 'ce' ? 0 : 60) + (hop ? (hop[0] - 3) * 6 : 0), y - 34]; }
    const [x, y] = Z(kind); return [x, y];
  }
  function draw() {
    chips.innerHTML = '';
    for (const sp of spoken) { const [x, y] = posOf(sp.kind, sp.hop); chipPile(chips, x, y, sp.amount, { size: 28 }); }
    for (const b of table.bets) {
      const [x, y] = betPos(b);
      chipPile(chips, x, y, b.amount, { size: 32 });
      if (b.odds) { const line = b.kind === 'pass' || b.kind === 'dontPass'; chipPile(chips, x + (line ? 52 : 0), y + (line ? 0 : 34), b.odds, { size: 28 }); } // 라인 오즈는 라인 베팅 옆(뒤), 컴 오즈는 그 위에
    }
    for (const [k, amt] of pending) { const [x, y] = k === 'pass' ? [Z('pass')[0] - 120, Z('pass')[1] + 4] : Z(k); chipPile(chips, x, y, amt, { size: 32 }); }
    // 퍽
    const pk = el('div', 'puck ' + (table.point ? 'on' : 'off'), table.point ? 'ON' : 'OFF');
    const [px, py] = table.point ? zones.puck[String(table.point)] : zones.puck.off;
    pk.style.left = `${px}px`; pk.style.top = `${py}px`; chips.append(pk);
    railSelector(railBox, sel, () => rail, () => !busy, draw);
    const onTable = table.bets.reduce((a, b) => a + b.amount + (b.odds ?? 0), 0) + [...pending.values()].reduce((a, v) => a + v, 0) + spoken.reduce((a, v) => a + v.amount, 0);
    hud.innerHTML = '';
    const line = (a: string, b: string) => { const d = el('div', '', a); d.append(el('b', '', b)); hud.append(d); };
    line(tr(S.rail), money(rail)); line(tr(S.onTable), money(onTable));
    hud.append(el('div', 'state', table.point ? f(S.point, { p: table.point }) : tr(S.comeOut)));
    actions.innerHTML = '';
    const r1 = el('div', 'row');
    r1.append(button('?', 'small', () => say(tr(S.coach) + ': ' + tr(S.coachText), 7000)), button(tr(S.odds), '', addOdds, !busy && table.point !== null), button(tr(S.takeDown), mode === 'down' ? 'gold' : '', () => { mode = mode === 'down' ? '' : 'down'; if (mode) say(tr(S.takeHow), 2400); draw(); }, !busy && (pending.size > 0 || table.bets.length > 0)), button(tr(S.roll), 'gold', () => void doRoll(), !busy), button(tr(S.leave), 'red', () => leave(), !busy && !table.bets.some(b => (b.kind === 'pass' || b.kind === 'come') && b.point)));
    const r2 = el('div', 'row');
    const hasPlace = table.bets.some(b => b.kind.startsWith('place') || b.kind.startsWith('buy')) || [...pending.keys()].some(k => k.startsWith('place'));
    r2.append(button(tr(S.more), '', () => moreBets(), !busy),
      button(f(S.offOn, { s: tr([S.sNorm, S.sOff, S.sOn][placeMode]) }), placeMode ? 'gold' : '', () => { placeMode = (placeMode + 1) % 3; draw(); }, !busy && hasPlace));
    actions.append(r1, r2);
    missionBox.style.display = H.status ? '' : 'none';
    if (H.status) missionBox.textContent = H.status();
  }

  function showDice(a: number, b: number, final = false) {
    dice.innerHTML = '';
    for (const v of [a, b]) {
      const d = el('div', 'die' + (final ? ' final' : '')); const pips: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
      for (let i = 0; i < 9; i++) d.append(el('i', pips[v].includes(i) ? 'p' : ''));
      dice.append(d);
    }
  }

  async function doRoll() {
    if (!table.bets.length && !pending.size && !spoken.length) { say(tr(S.noBets)); return; }
    busy = true;
    for (const [k, amt] of pending) { table.place(k, amt); stats.handle += amt; }
    pending.clear();
    for (const sp of spoken) { table.place(sp.kind, sp.amount, sp.hop); stats.handle += sp.amount; }
    spoken.length = 0;
    // 플레이스·바이 켜기/끄기는 이번 굴림에만
    for (const bt of table.bets) if (bt.kind.startsWith('place') || bt.kind.startsWith('buy')) { bt.off = placeMode === 1; bt.on = placeMode === 2; }
    draw();
    // 주사위 굴리는 연출
    sfx('dice_throw', 0.65);
    for (let i = 0; i < 6; i++) { showDice(1 + rng.int(6), 1 + rng.int(6)); await sleep(80); }
    const [a, b] = rollDice(rng); showDice(a, b, true);
    const before = table.point;
    // 이번 롤에서 걸려 있던 금액만큼 기대 손실을 더한다 (오즈는 0%)
    for (const bt of table.bets) {
      const pb = bt.kind.startsWith('place') || bt.kind.startsWith('buy');
      const live = !(pb && (bt.off || (table.point === null && !bt.on))) && !(bt.kind.startsWith('lay') && bt.off);
      if (!live) continue;
      // 실제 금액으로: $5 플레이스 6은 9.09%, 홉 하드는 13.9%, 레이 $5는 20%
      const real = betEdge(bt.kind, bt.amount, V.rules, bt.hop);
      stats.expected += bt.amount * (Number.isNaN(real) ? perRollEdge(bt.kind, edges) : real / rollsPer(bt.kind));
      if (bt.odds && bt.point) stats.expected += bt.odds * betEdge(bt.kind === 'pass' || bt.kind === 'come' ? 'passOdds' : 'dontPassOdds', bt.odds, V.rules, undefined, bt.point) / (36 / (WAYS7(bt.point)));
    }
    const snapshot = table.bets.map(b => ({ ...b }));
    const outs = table.roll([a, b]);
    stats.rounds++;
    let net = 0;
    for (const o of outs) {
      net += o.net;
      const stillUp = table.bets.includes(o.bet);
      // 이기고도 그대로 남는 베팅(플레이스·바이·레이·하드웨이)은 다시 건 것과 같다: 건 돈에 다시 센다 (피트도 결정마다 레이팅한다)
      if (o.result === 'win' && stillUp) stats.handle += o.bet.amount;
      if (o.result === 'win') rail += o.net + (stillUp ? 0 : o.bet.amount + (o.bet.odds ?? 0));
      else if (o.result === 'push' && !stillUp) rail += o.bet.amount;
      if (o.returned) rail += o.returned;
    }
    stats.result += net;
    if (outs.length) payoff(root, net);
    const passBet = snapshot.find(bt => bt.kind === 'pass');
    if (passBet && before !== null && a + b === before) void cutin(ui, 'hot_roll');
    else if (passBet && before !== null && a + b === 7) void cutin(ui, 'seven_out');
    H.onRoll?.({ roll: [a, b], before, after: table.point, bets: snapshot, net, maxOdds: bt => bt.amount * (V.rules.maxOdds[bt.point ?? 0] ?? 0) });
    if (placeMode === 1) placeMode = 0; // 끄기는 한 번만
    say(tr(call(a, b, before)) + (net ? `  ${net > 0 ? '+' : '−'}${money(Math.abs(net))}` : ''), 2400);
    await sleep(900);
    busy = false; draw();
  }

  function leave() {
    for (const [, amt] of pending) rail += amt; pending.clear();
    for (const sp of spoken.splice(0)) rail += sp.amount;
    // 컴아웃 상태에서만 일어선다. 남은 프로포지션·플레이스는 돌려받는다 (라인 베팅은 포인트가 없을 때만 남아 있다)
    for (const b of table.bets) rail += b.amount + (b.odds ?? 0);
    table.bets = [];
    draw();
    receipt(ui, {
      header: V.header,
      rounds: stats.rounds, perHour: ROLLS_PER_HOUR, roundsLabel: S.rolls,
      handle: stats.handle, result: stats.result, expected: stats.expected, expectedNote: tr(S.expectedNote),
      // 프리 오즈는 엣지가 0이라 피트가 레이팅하지 않는다
      theoEdge: stats.handle ? RATED_EDGE * (stats.handle - stats.odds) / stats.handle : RATED_EDGE, compRate: COMP_RATE, theoNote: S.theoNote,
    }, () => { wallet.cash += rail; rail = 0; sfx('bill_count'); onExit(); });
  }

  draw();
  say(tr(S.placeBets), 0);
  rail += await buyin(ui, MIN, wallet, V.buyins, say);
  liveRail.get = () => rail;
  say(tr(S.placeBets), 3500);
  draw();
}

/** 결정까지 평균 굴림 수 (플레이스·바이·레이는 그 숫자나 7까지) */
function rollsPer(kind: BetKind): number {
  const n = Number(kind.replace(/\D/g, ''));
  if (kind.startsWith('place') || kind.startsWith('buy') || kind.startsWith('lay')) return 36 / WAYS7(n);
  return 1;
}
/** 그 숫자 또는 7이 나오는 경우의 수 */
function WAYS7(n: number) { const W: Record<number, number> = { 4: 3, 5: 4, 6: 5, 8: 5, 9: 4, 10: 3 }; return (W[n] ?? 0) + 6; }
/**
 * 한 번 굴릴 때마다 걸린 금액에 곱하는 기대 손실률. 라인·플레이스처럼 여러 번 굴리는 베팅은 "결정당 엣지"를
 * 결정까지 걸리는 평균 굴림 수로 나눈다 (패스 라인 결정까지 평균 3.376번).
 */
function perRollEdge(kind: BetKind, e: Record<string, number>): number {
  const ROLLS_PER_DECISION: Record<string, number> = { buy4: 4, buy10: 4, lay4: 4, lay10: 4, lay5: 3.6, lay9: 3.6, lay6: 3.273, lay8: 3.273, pass: 3.376, dontPass: 3.376, come: 3.376, dontCome: 3.376, place4: 4, place10: 4, place5: 3.6, place9: 3.6, place6: 3.273, place8: 3.273, big6: 3.273, big8: 3.273, hard4: 4, hard10: 4, hard6: 3.273, hard8: 3.273 };
  const SAME: Record<string, string> = { buy10: 'buy4', lay10: 'lay4', lay9: 'lay5', lay8: 'lay6', come: 'pass', dontCome: 'dontPass', place8: 'place6', place9: 'place5', place10: 'place4', big8: 'big6', hard8: 'hard6', hard10: 'hard4', field: 'field3x' };
  // 엔진 표에 없는 한 번 굴림 베팅: 요·에이스듀스 15:1 → 11.11%, 에이시스·박스카 30:1 → 13.89%
  const EXTRA: Record<string, number> = { yo: 2 / 18, aceDeuce: 2 / 18, aces: 5 / 36, boxcars: 5 / 36 };
  const edge = e[SAME[kind] ?? kind] ?? EXTRA[kind] ?? 0;
  return edge / (ROLLS_PER_DECISION[kind] ?? 1);
}
