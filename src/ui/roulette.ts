// 실버 랜턴 더블 제로 룰렛. 칩 단위를 고르고 레이아웃을 눌러 건다: 숫자 한가운데는 스트레이트, 경계선은 스플릿,
// 교차점은 코너, 맨 아래 줄 아래쪽 경계는 스트리트(교차점이면 식스라인). 바깥 베팅은 각 칸.
import { Xoshiro128, cryptoSeed } from '../core/rng';
import { allowed, coverage, houseEdge, Pocket, RED, RouletteBet, spin, WheelType, WHEELS } from '../games/roulette';
import { el, sleep } from './dom';
import { money } from './i18n';
import { sfx } from './sound';
import { buyin, button, chipPile, cutin, L, makeSay, railSelector, receipt, tr, liveRail } from './tablekit';
import { payoff } from './juice';

const SPINS_PER_HOUR = 40;
export interface RouletteVenue {
  svg: string; wheel: WheelType; header: string;
  min: number; maxStraight: number; maxOutside: number;
  /** 손님 등급에 쓰는 엣지 = 그 휠의 실제 엣지 (게임 속 정책) */
  ratedEdge: number; compRate: number; buyins: number[];
  /** 시간당 스핀 (라이브 약 40, 스타디움 약 60) */
  perHour?: number;
}
export interface RouletteHooks { status?(): string; onSpin?(info: { wagered: number; net: number }): void; }
export const BIG_TOP_STADIUM: RouletteVenue = {
  svg: 'roulette_double_silver_lantern', wheel: 'double', header: 'THE BIG TOP · STADIUM ROULETTE 0/00 · $3 MIN',
  min: 3, maxStraight: 50, maxOutside: 500, ratedEdge: 0.0526, compRate: 0.2, buyins: [120, 200, 300], perHour: 60,
};
export const SILVER_LANTERN_ROULETTE: RouletteVenue = {
  svg: 'roulette_double_silver_lantern', wheel: 'double', header: 'SILVER LANTERN · ROULETTE 0/00 · $5 MIN',
  min: 5, maxStraight: 100, maxOutside: 1000, ratedEdge: 0.0526, compRate: 0.3, buyins: [200, 300, 500],
};

interface Zones { wheel: [number, number, number]; cell: [number, number]; grid: [number, number]; cells: Record<string, [number, number, number, number]>; }
interface Spot { key: string; bet: RouletteBet; x: number; y: number; amount: number; }

const S = {
  placeBets: { en: 'Pick a chip, then tap the layout. Inside bets must total the table minimum; each outside bet must meet it.', ko: '칩을 고르고 레이아웃을 누르세요. 인사이드는 합계가, 아웃사이드는 하나하나가 테이블 최소 이상이어야 합니다.' },
  spin: { en: 'Spin', ko: '스핀' }, clear: { en: 'Clear', ko: '지우기' }, rebet: { en: 'Same bets', ko: '같은 베팅' },
  leave: { en: 'Color up & leave', ko: '칩 바꾸고 일어서기' }, topLine: { en: 'Top line 0-00-1-2-3', ko: '탑 라인 0-00-1-2-3' },
  firstFour: { en: 'First four 0-1-2-3', ko: '퍼스트 포 0-1-2-3' },
  noMore: { en: '“No more bets.”', ko: '“노 모어 벳.”' },
  insideMin: { en: 'Inside bets must total at least {m}.', ko: '인사이드 베팅은 합계 {m} 이상이어야 합니다.' },
  outsideMin: { en: 'Each outside bet must be at least {m}.', ko: '아웃사이드 베팅은 하나에 {m} 이상이어야 합니다.' },
  overMax: { en: 'That is over the table maximum.', ko: '테이블 최대 베팅을 넘습니다.' },
  topLineWarn: { en: 'Top line is the worst bet on this table: 7.89% house edge. Everything else here is 5.26%.', ko: '탑 라인은 이 테이블에서 가장 나쁜 베팅입니다: 하우스 엣지 7.89%. 나머지는 모두 5.26%.' },
  win: { en: 'Winner {n}! You win {amt}.', ko: '{n} 당첨! {amt}를 땄습니다.' },
  lose: { en: '{n}. You lose {amt}.', ko: '{n}. {amt}를 잃었습니다.' },
  even: { en: '{n}. You broke even.', ko: '{n}. 본전입니다.' },
  coach: { en: 'Nina’s coaching', ko: '니나의 코칭' },
  coachText: { en: 'Every bet on this wheel has the same edge, {e}%{x}. Betting more numbers does not make it safer; it just spreads the same loss around.', ko: '이 휠의 모든 베팅은 하우스 엣지가 {e}%로 같다{x}. 숫자를 많이 덮는다고 안전해지지 않는다. 같은 손실을 나눠 가질 뿐이다.' },
  rail: { en: 'Chips on the rail', ko: '레일 위 칩' }, onLayout: { en: 'On the layout', ko: '레이아웃 위' }, last: { en: 'Last numbers', ko: '지난 숫자' },
  spins: { en: 'Spins', ko: '스핀 수' },
  expectedNote: { en: 'Each bet at its exact edge for this wheel', ko: '베팅마다 이 휠의 정확한 엣지' },
  stays: { en: 'Winning bets stay up: take them down with Clear, or let them ride.', ko: '이긴 베팅은 그대로 남는다: 지우기로 내리거나, 그대로 두거나.' },
  theoNote: { en: 'Rated at the wheel’s real edge', ko: '휠의 실제 엣지로 계산' },
  lastNote: { en: 'Past numbers do not predict the next one. Every spin is new.', ko: '지난 숫자는 다음 숫자를 알려 주지 않는다. 스핀은 매번 새것이다.' },
};
const f = (x: L, v: Record<string, string | number> = {}) => tr(x).replace(/\{(\w+)\}/g, (_, k) => String(v[k]));

export async function rouletteScreen(stage: HTMLElement, wallet: { cash: number }, onExit: () => void, V: RouletteVenue = SILVER_LANTERN_ROULETTE, H: RouletteHooks = {}) {
  const WHEEL = V.wheel, MIN = V.min, MAX_STRAIGHT = V.maxStraight, MAX_OUTSIDE = V.maxOutside, RATED_EDGE = V.ratedEdge, COMP_RATE = V.compRate;
  stage.innerHTML = '';
  const root = el('div', 'screen felt'); stage.append(root);
  const [svgText, wheelText, z] = await Promise.all([
    fetch(`assets/tables/${V.svg}.svg`).then(r => r.text()),
    fetch(`assets/tables/wheel_${V.wheel}.svg`).then(r => r.text()),
    fetch(`assets/tables/${V.svg}.zones.json`).then(r => r.json() as Promise<Zones>),
  ]);
  root.innerHTML = svgText;
  const [wx, wy, wr] = z.wheel;
  const wheelBox = el('div', 'wheelbox'); wheelBox.innerHTML = wheelText;
  Object.assign(wheelBox.style, { left: `${wx - wr}px`, top: `${wy - wr}px`, width: `${wr * 2}px`, height: `${wr * 2}px` });
  const ball = el('div', 'ball'); Object.assign(ball.style, { left: `${wx}px`, top: `${wy - wr + 16}px` });
  const hit = el('div', 'layer hitlayer'); const chips = el('div', 'layer'); const ui = el('div', 'layer');
  root.append(wheelBox, ball, hit, chips, ui);
  const hud = el('div', 'hud small'); const msg = el('div', 'msg'); const railBox = el('div', 'railchips'); const actions = el('div', 'actions low');
  const coach = el('div', 'coachbox narrow'); const history = el('div', 'history');
  const missionBox = el('div', 'missionbox'); missionBox.style.display = 'none';
  ui.append(hud, msg, railBox, actions, coach, history, missionBox);
  const say = makeSay(msg);

  const rng = new Xoshiro128(cryptoSeed());
  let rail = 0; let busy = false;
  const sel = { value: 5 };
  let spots: Spot[] = []; let lastSpots: Spot[] = [];
  const past: Pocket[] = [];
  const stats = { rounds: 0, handle: 0, result: 0, expected: 0 };
  let rotation = 0;

  // ---------------------------------------------------------------- 좌표
  const [gx, gy] = z.grid; const [cw, ch] = z.cell;
  const numAt = (col: number, row: number) => col * 3 + (3 - row); // row 0 = 위(3,6,…)
  function placeAt(x: number, y: number): { key: string; bet: RouletteBet; x: number; y: number } | null {
    const fx = (x - gx) / cw, fy = (y - gy) / ch;
    if (fx >= 0 && fx < 12 && fy >= 0 && fy < 3.25) {
      const col = Math.floor(fx), row = Math.min(2, Math.floor(fy));
      const ex = fx - col, ey = fy - Math.floor(fy);
      const bottomEdge = fy >= 2.8; // 맨 아래 줄 아래 경계 → 스트리트·식스라인
      const nearL = ex < 0.2 && col > 0, nearR = ex > 0.8 && col < 11;
      if (bottomEdge) {
        if (nearL || nearR) { const c = nearL ? col - 1 : col; return { key: `six${c + 1}`, bet: { kind: 'sixline', row: c + 1 }, x: gx + (c + 1) * cw, y: gy + 3 * ch }; }
        return { key: `street${col + 1}`, bet: { kind: 'street', row: col + 1 }, x: gx + (col + 0.5) * cw, y: gy + 3 * ch };
      }
      const nearT = ey < 0.2 && row > 0, nearB = ey > 0.8 && row < 2;
      const n = numAt(col, row);
      if ((nearL || nearR) && (nearT || nearB)) {
        const c0 = nearL ? col - 1 : col, r0 = nearT ? row - 1 : row;
        const nums = [numAt(c0, r0), numAt(c0 + 1, r0), numAt(c0, r0 + 1), numAt(c0 + 1, r0 + 1)].sort((a, b) => a - b) as [number, number, number, number];
        return { key: 'c' + nums.join('-'), bet: { kind: 'corner', nums }, x: gx + (c0 + 1) * cw, y: gy + (r0 + 1) * ch };
      }
      if (nearL || nearR) { const m = numAt(nearL ? col - 1 : col + 1, row); const nums = [Math.min(n, m), Math.max(n, m)] as [number, number]; return { key: 's' + nums.join('-'), bet: { kind: 'split', nums }, x: gx + (nearL ? col : col + 1) * cw, y: gy + (row + 0.5) * ch }; }
      if (nearT || nearB) { const m = numAt(col, nearT ? row - 1 : row + 1); const nums = [Math.min(n, m), Math.max(n, m)] as [number, number]; return { key: 's' + nums.join('-'), bet: { kind: 'split', nums }, x: gx + (col + 0.5) * cw, y: gy + (nearT ? row : row + 1) * ch }; }
      return { key: 'n' + n, bet: { kind: 'straight', n }, x: gx + (col + 0.5) * cw, y: gy + (row + 0.5) * ch };
    }
    for (const [k, [cx, cy, w, h]] of Object.entries(z.cells)) {
      if (Math.abs(x - cx) > w / 2 || Math.abs(y - cy) > h / 2) continue;
      if (k === '0' || k === '00' || k === '000') return { key: 'n' + k, bet: { kind: 'straight', n: k === '0' ? 0 : k }, x: cx, y: cy };
      const m = /^(column|dozen)(\d)$/.exec(k);
      if (m) return m[1] === 'column' ? { key: k, bet: { kind: 'column', c: +m[2] as 1 | 2 | 3 }, x: cx, y: cy } : { key: k, bet: { kind: 'dozen', d: +m[2] as 1 | 2 | 3 }, x: cx, y: cy };
      if (['red', 'black', 'odd', 'even', 'low', 'high'].includes(k)) return { key: k, bet: { kind: k as 'red' }, x: cx, y: cy };
    }
    return null;
  }
  const isOutside = (b: RouletteBet) => ['dozen', 'column', 'red', 'black', 'odd', 'even', 'low', 'high'].includes(b.kind);
  /** 인사이드 최대는 덮는 숫자 수에 비례한다 (스트레이트 $100, 스플릿 $200, 코너 $400 …) */
  const maxFor = (b: RouletteBet) => (isOutside(b) ? MAX_OUTSIDE : MAX_STRAIGHT * coverage(b).wins.length);

  hit.onclick = e => {
    if (busy) return;
    const r = root.getBoundingClientRect(); const scale = r.width / 1280;
    const p = placeAt((e.clientX - r.left) / scale, (e.clientY - r.top) / scale);
    if (!p) return;
    addBet(p.key, p.bet, p.x, p.y, sel.value);
  };
  function addBet(key: string, bet: RouletteBet, x: number, y: number, amt: number) {
    if (!allowed(bet, WHEEL) || rail < amt) return;
    const s = spots.find(q => q.key === key);
    const now = (s?.amount ?? 0) + amt;
    if (now > maxFor(bet)) { say(tr(S.overMax)); return; }
    if (s) s.amount = now; else spots.push({ key, bet, x, y, amount: amt });
    rail -= amt; sfx('chip_bet'); draw();
  }

  // ---------------------------------------------------------------- 그리기
  function draw() {
    chips.innerHTML = '';
    if (H.status) { missionBox.style.display = ''; missionBox.textContent = H.status(); }
    for (const s of spots) chipPile(chips, s.x, s.y, s.amount, { size: 34 });
    railSelector(railBox, sel, () => rail, () => !busy, draw);
    const onLayout = spots.reduce((a, s) => a + s.amount, 0);
    hud.innerHTML = '';
    const line = (a: string, b: string) => { const d = el('div', '', a); d.append(el('b', '', b)); hud.append(d); };
    line(tr(S.rail), money(rail)); line(tr(S.onLayout), money(onLayout));
    history.innerHTML = '';
    history.append(el('div', 'h', tr(S.last)));
    for (const p of past.slice(-12).reverse()) {
      const n = typeof p === 'number' ? p : -1;
      history.append(el('span', 'pn ' + (p === 0 || p === '00' ? 'g' : RED.has(n) ? 'r' : 'k'), String(p)));
    }
    history.title = tr(S.lastNote);
    actions.innerHTML = '';
    const r1 = el('div', 'row');
    r1.append(button(tr(S.clear), '', () => { rail += onLayout; spots = []; sfx('chip_bet'); draw(); }, !busy && onLayout > 0),
      button(tr(S.rebet), '', () => rebet(), !busy && missing().length > 0 && rail >= missing().reduce((a, s) => a + s.amount, 0)));
    const r2 = el('div', 'row');
    if (WHEEL === 'double') r2.append(button(tr(S.topLine), 'small', () => { say(tr(S.topLineWarn), 3500); addBet('basket', { kind: 'basket' }, gx, gy, sel.value); }, !busy));
    if (WHEEL === 'single') r2.append(button(tr(S.firstFour), 'small', () => addBet('firstFour', { kind: 'firstFour' }, gx, gy + 3 * ch, sel.value), !busy));
    r2.append(button(tr(S.spin), 'gold', () => void doSpin(), !busy && onLayout > 0));
    const r3 = el('div', 'row'); r3.append(button(tr(S.leave), 'red', () => leave(), !busy));
    actions.append(r1, r2, r3);
    coach.innerHTML = ''; coach.append(el('h4', '', tr(S.coach)), el('div', '', f(S.coachText, { e: (houseEdge({ kind: 'red' }, WHEEL) * 100).toFixed(2), x: WHEEL === 'double' ? tr({ en: ', except the top line (7.89%)', ko: ' (탑 라인 7.89%만 예외)' }) : '' })));
  }
  /** 같은 베팅: 지난 스핀의 무늬 중 레이아웃에 없는 것만 다시 놓는다 (이긴 베팅은 이미 서 있다) */
  const missing = () => lastSpots.filter(p => !spots.some(x => x.key === p.key));
  function rebet() { for (const s of missing()) addBet(s.key, s.bet, s.x, s.y, s.amount); }

  function validate(): string | null {
    const inside = spots.filter(s => !isOutside(s.bet)).reduce((a, s) => a + s.amount, 0);
    if (inside > 0 && inside < MIN) return f(S.insideMin, { m: money(MIN) });
    if (spots.some(s => isOutside(s.bet) && s.amount < MIN)) return f(S.outsideMin, { m: money(MIN) });
    return null;
  }

  async function doSpin() {
    const bad = validate(); if (bad) { say(bad, 2500); return; }
    busy = true; draw();
    const result = spin(WHEEL, rng);
    const order = WHEELS[WHEEL]; const idx = order.indexOf(result); const step = 360 / order.length;
    // 휠은 시계 방향으로 돌고, 공이 멈춘 칸이 맨 위(공 자리)로 온다
    const target = -idx * step;
    rotation = rotation - (rotation % 360) + 360 * 5 + ((target % 360) + 360) % 360;
    (wheelBox.firstElementChild as HTMLElement).style.transition = 'transform 4.2s cubic-bezier(.12,.6,.2,1)';
    (wheelBox.firstElementChild as HTMLElement).style.transform = `rotate(${rotation}deg)`;
    sfx('roulette_spin', 0.55);
    await sleep(2200); say(tr(S.noMore), 1400); await sleep(2100);
    // 정산
    const pattern = spots.map(s => ({ ...s })); // 이번 스핀의 무늬 전체 (같은 베팅용)
    let net = 0;
    for (const s of spots) {
      const { wins, payout } = coverage(s.bet);
      stats.handle += s.amount;
      stats.expected += s.amount * houseEdge(s.bet, WHEEL);
      if (wins.includes(result)) { net += s.amount * payout; rail += s.amount * payout; } else net -= s.amount; // 이긴 베팅은 레이아웃에 남고, 지급만 손님 앞으로 (실제 룰렛 진행)
    }
    stats.rounds++; stats.result += net; past.push(result);
    payoff(root, net, { bet: spots.reduce((a, sp) => a + sp.amount, 0) });
    H.onSpin?.({ wagered: spots.reduce((a, sp) => a + sp.amount, 0), net });
    if (spots.some(sp => sp.bet.kind === 'straight' && coverage(sp.bet).wins.includes(result))) void cutin(ui, 'roulette_hit');
    say(net > 0 ? f(S.win, { n: String(result), amt: money(net) }) : net < 0 ? f(S.lose, { n: String(result), amt: money(-net) }) : f(S.even, { n: String(result) }), 2600);
    // 돌리 표시 후 지운다
    const cell = z.cells[String(result)];
    if (cell) { const d = el('div', 'dolly'); d.style.left = `${cell[0]}px`; d.style.top = `${cell[1]}px`; chips.append(d); }
    await sleep(1800);
    lastSpots = pattern;
    spots = spots.filter(sp => coverage(sp.bet).wins.includes(result)); // 진 칩은 딜러가 쓸어 가고, 이긴 베팅은 그대로 선다
    if (spots.length) say(tr(S.stays), 2200);
    busy = false; draw();
  }

  function leave() {
    rail += spots.reduce((a, s) => a + s.amount, 0); spots = []; draw();
    receipt(ui, {
      header: V.header,
      rounds: stats.rounds, perHour: V.perHour ?? SPINS_PER_HOUR, roundsLabel: S.spins,
      handle: stats.handle, result: stats.result, expected: stats.expected, expectedNote: tr(S.expectedNote),
      theoEdge: RATED_EDGE, compRate: COMP_RATE, theoNote: S.theoNote,
    }, () => { wallet.cash += rail; rail = 0; sfx('bill_count'); onExit(); });
  }

  draw();
  say(tr(S.placeBets), 0);
  rail += await buyin(ui, MIN, wallet, V.buyins, say);
  liveRail.get = () => rail;
  say(tr(S.placeBets), 3000);
  draw();
}
