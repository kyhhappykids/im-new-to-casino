// 손맛: 카드가 날아와 앉고, 뒤집히고, 칩이 떨어져 튀고, 이기면 반짝이고, 숫자가 올라간다.
// 화면마다 따로 손대지 않도록 무대(#stage)를 지켜보다가 새로 들어온 카드·칩·주사위·계기판 숫자를 알아서 움직인다.
// 승패 연출(payoff)은 정산하는 곳에서 직접 부른다.
import { sfx, Sfx } from './sound';

const osReduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
// 설정의 「움직임 줄이기」도 따른다 (html.calm)
const calm = () => osReduce || (typeof document !== 'undefined' && document.documentElement.classList.contains('calm'));
const BACK = /back_default|\bback\b/;

// ---------------------------------------------------------------- 자리 열쇠
/** 무대 안에서 요소의 자리: 조상 클래스 경로 + 같은 종류 형제 중 순서 */
function pathOf(e: Element, stop: Element): string {
  const parts: string[] = []; let n: Element | null = e.parentElement; let depth = 0;
  while (n && n !== stop && depth < 6) { parts.push(n.className && typeof n.className === 'string' ? n.className.split(' ')[0] : n.tagName); n = n.parentElement; depth++; }
  return parts.reverse().join('>');
}
function indexAmong(e: Element, sel: string): number {
  const p = e.parentElement; if (!p) return 0;
  let i = 0; for (const c of Array.from(p.children)) { if (c === e) return i; if (c.matches(sel)) i++; }
  return i;
}
const srcOf = (e: Element) => {
  if (e instanceof HTMLImageElement) return e.getAttribute('src') ?? '';
  const img = e.querySelector('img'); if (img) return img.getAttribute('src') ?? '';
  // 파이고우 타일: 앞뒷면과 점 배치만 본다 (고르기 표시는 무시)
  return (e.classList.contains('back') ? 'back' : 'face') + '|' + e.innerHTML.length;
};

const CARD_SEL = 'img.ccard, img.pcard, .vpcard, .tile:not(.casino)';
const CHIP_SEL = 'img.chip, .coin';
const DIE_SEL = '.die';
const NUM_SEL = '.hud b, .meter b, .tn-row .ch, .tn-seat .ch, .railtotal, .wallet b';

let stageEl: HTMLElement | null = null;
let cards = new Map<string, string>();     // 자리 → 그림
let chipKeys = new Set<string>();
let nums = new Map<string, number>();

function snapshotCards(): Map<string, string> {
  const m = new Map<string, string>();
  stageEl!.querySelectorAll(CARD_SEL).forEach(e => m.set(pathOf(e, stageEl!) + '#' + indexAmong(e, CARD_SEL), srcOf(e)));
  return m;
}
function chipKey(e: Element) { const s = (e as HTMLElement).style; return pathOf(e, stageEl!) + '@' + s.left + ',' + s.top + '|' + srcOf(e); }

// ---------------------------------------------------------------- 자동 연출
function dealIn(e: HTMLElement, i: number) {
  if (calm()) return;
  const delay = i * 85;
  const r = e.getBoundingClientRect();
  // 슈(오른쪽 위)에서 날아오는 느낌: 화면 오른쪽 위 방향으로 떨어진 곳에서 출발
  const dx = Math.max(120, window.innerWidth * 0.75 - r.left), dy = Math.min(-120, window.innerHeight * 0.12 - r.top);
  e.animate([
    { transform: `translate(${dx * 0.55}px, ${dy * 0.55}px) rotate(-14deg) scale(.82)`, opacity: 0 },
    { transform: 'translate(0,0) rotate(1.5deg) scale(1.03)', opacity: 1, offset: 0.78 },
    { transform: 'none', opacity: 1 },
  ], { duration: 300, delay, easing: 'cubic-bezier(.2,.8,.25,1)', fill: 'backwards' });
  sfx('card_deal', 0.5, { delay: delay / 1000 });
}
function flipIn(e: HTMLElement, i: number) {
  if (calm()) return;
  const delay = i * 70;
  e.animate([
    { transform: 'perspective(500px) rotateY(90deg) scale(1.06)' },
    { transform: 'perspective(500px) rotateY(0) scale(1.06)', offset: 0.7 },
    { transform: 'none' },
  ], { duration: 260, delay, easing: 'ease-out', fill: 'backwards' });
  sfx('card_flip', 0.55, { delay: delay / 1000 });
}
let chipSoundBudget = 0;
function chipDrop(e: HTMLElement, i: number) {
  if (calm()) return;
  const delay = Math.min(i, 8) * 28;
  e.animate([
    { transform: 'translateY(-26px) scale(1.18)', opacity: 0 },
    { transform: 'translateY(2px) scale(.96)', opacity: 1, offset: 0.65 },
    { transform: 'none', opacity: 1 },
  ], { duration: 220, delay, easing: 'cubic-bezier(.3,.7,.4,1.2)', fill: 'backwards' });
  if (chipSoundBudget-- > 0) sfx('chip_bet', 0.45, { delay: delay / 1000 });
}
function dieTumble(e: HTMLElement, i: number) {
  if (calm()) return;
  e.animate([
    { transform: `translate(${-40 - i * 10}px, -18px) rotate(${-200 - i * 60}deg) scale(.8)` },
    { transform: 'translate(4px, 2px) rotate(12deg) scale(1.05)', offset: 0.75 },
    { transform: 'none' },
  ], { duration: 380, easing: 'cubic-bezier(.2,.9,.3,1)' });
}

const MONEY = /(-?)\$?([\d,]+(?:\.\d+)?)/;
function parseNum(s: string): number | null { const m = MONEY.exec(s); if (!m) return null; const v = Number(m[2].replace(/,/g, '')); return m[1] ? -v : v; }
function countUp(e: HTMLElement, from: number, to: number) {
  const text = e.textContent ?? ''; const m = MONEY.exec(text); if (!m) return;
  const decimals = (m[2].split('.')[1] ?? '').length;
  const fmt = (v: number) => text.replace(MONEY, (_all, _sign, _n) => (v < 0 ? '-' : '') + (text.includes('$') ? '$' : '') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }));
  const up = to > from;
  e.classList.remove('num-up', 'num-down'); void e.offsetWidth; e.classList.add(up ? 'num-up' : 'num-down');
  if (calm() || Math.abs(to - from) < 1e-9) return;
  const t0 = performance.now(), dur = Math.min(700, 250 + Math.abs(to - from) * 2);
  const step = (now: number) => {
    const k = Math.min(1, (now - t0) / dur); const ease = 1 - (1 - k) ** 3;
    if (!e.isConnected) return;
    e.textContent = fmt(from + (to - from) * ease);
    if (k < 1) requestAnimationFrame(step); else e.textContent = text;
  };
  requestAnimationFrame(step);
}

function onMutations(records: MutationRecord[]) {
  if (!stageEl) return;
  const added = new Set<HTMLElement>();
  for (const r of records) r.addedNodes.forEach(n => { if (n instanceof HTMLElement) added.add(n); });
  if (!added.size) return;
  const inAdded = (e: Element) => { for (let n: Element | null = e; n; n = n.parentElement) if (added.has(n as HTMLElement)) return true; return false; };

  // 카드
  const now = snapshotCards();
  let di = 0, fi = 0;
  stageEl.querySelectorAll<HTMLElement>(CARD_SEL).forEach(e => {
    if (!inAdded(e)) return;
    const key = pathOf(e, stageEl!) + '#' + indexAmong(e, CARD_SEL); const was = cards.get(key); const is = srcOf(e);
    if (was === undefined) dealIn(e, di++);
    else if (was !== is) { if (BACK.test(was) && !BACK.test(is)) flipIn(e, fi++); else dealIn(e, di++); }
  });
  cards = now;

  // 칩
  const keys = new Set<string>(); let ci = 0; chipSoundBudget = 2;
  stageEl.querySelectorAll<HTMLElement>(CHIP_SEL).forEach(e => {
    const k = chipKey(e); keys.add(k);
    if (inAdded(e) && !chipKeys.has(k)) chipDrop(e, ci++);
  });
  chipKeys = keys;

  // 주사위: 굴리는 동안 여러 번 그려지므로 맨 마지막(최종) 그림에만 'final'이 붙었을 때 튀게 한다
  stageEl.querySelectorAll<HTMLElement>(DIE_SEL + '.final').forEach((e, i) => { if (inAdded(e)) dieTumble(e, i); });

  // 계기판 숫자
  const nn = new Map<string, number>();
  stageEl.querySelectorAll<HTMLElement>(NUM_SEL).forEach(e => {
    const key = pathOf(e, stageEl!) + '#' + indexAmong(e, NUM_SEL) + '|' + (e.previousSibling?.textContent ?? e.parentElement?.firstChild?.textContent ?? '');
    const v = parseNum(e.textContent ?? ''); if (v === null) return;
    nn.set(key, v);
    const was = nums.get(key);
    if (inAdded(e) && was !== undefined && Math.abs(was - v) > 1e-9) countUp(e, was, v);
  });
  nums = nn;
}

/** main.ts가 한 번 부른다 */
export function installJuice(stage: HTMLElement) {
  stageEl = stage;
  new MutationObserver(onMutations).observe(stage, { childList: true, subtree: true });
  // 버튼: 누르는 순간 틱 (실제 동작 소리는 각 화면이 낸다)
  stage.addEventListener('pointerdown', ev => {
    const b = (ev.target as HTMLElement).closest('button, .stack, .spot, .betspot');
    if (!b || (b as HTMLButtonElement).disabled) return;
    sfx('ui_tick', 0.35);
  }, { capture: true });
}

// ---------------------------------------------------------------- 직접 부르는 연출
function layerOf(root: HTMLElement): HTMLElement {
  let fx = root.querySelector<HTMLElement>(':scope > .fxlayer');
  if (!fx) { fx = document.createElement('div'); fx.className = 'fxlayer'; root.append(fx); }
  return fx;
}
/** 떠오르는 글자 (+$25, −$10, PUSH) */
export function floatText(root: HTMLElement, text: string, kind: 'win' | 'lose' | 'push' | 'big', x = 0.5, y = 0.6) {
  const fx = layerOf(root); const d = document.createElement('div');
  d.className = 'floattext ' + kind; d.textContent = text; d.style.left = `${x * 100}%`; d.style.top = `${y * 100}%`;
  fx.append(d);
  const rise = kind === 'big' ? 110 : kind === 'win' ? 80 : 50;
  const a = d.animate([
    { transform: 'translate(-50%, 0) scale(.6)', opacity: 0 },
    { transform: 'translate(-50%, -14px) scale(1.15)', opacity: 1, offset: 0.18 },
    { transform: 'translate(-50%, -24px) scale(1)', opacity: 1, offset: 0.4 },
    { transform: `translate(-50%, -${rise}px) scale(1)`, opacity: 0 },
  ], { duration: kind === 'big' ? 1700 : 1200, easing: 'ease-out' });
  a.onfinish = () => d.remove();
}
/** 반짝이 터짐: n개 조각이 (x, y)에서 퍼진다 */
export function burst(root: HTMLElement, n = 18, x = 0.5, y = 0.6, colors = ['#f6d77a', '#e2b84a', '#fff4c4', '#ffd36b']) {
  if (calm()) return;
  const fx = layerOf(root);
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i'); p.className = 'spark';
    p.style.left = `${x * 100}%`; p.style.top = `${y * 100}%`; p.style.background = colors[i % colors.length];
    const size = 5 + Math.random() * 7; p.style.width = p.style.height = `${size}px`;
    fx.append(p);
    const ang = Math.random() * Math.PI * 2, dist = 60 + Math.random() * 160;
    const dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist - 40;
    const a = p.animate([
      { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.9)`, opacity: 1, offset: 0.6 },
      { transform: `translate(calc(-50% + ${dx * 1.1}px), calc(-50% + ${dy + 90}px)) scale(.3)`, opacity: 0 },
    ], { duration: 700 + Math.random() * 500, easing: 'cubic-bezier(.15,.7,.3,1)' });
    a.onfinish = () => p.remove();
  }
}
/** 화면 흔들기 */
export function shake(root: HTMLElement, power = 6) {
  if (calm()) return;
  root.animate([
    { transform: 'translate(0,0)' }, { transform: `translate(${-power}px, ${power / 2}px)` }, { transform: `translate(${power}px, ${-power / 2}px)` },
    { transform: `translate(${-power / 2}px, ${power / 3}px)` }, { transform: `translate(${power / 3}px, 0)` }, { transform: 'translate(0,0)' },
  ], { duration: 320, easing: 'ease-out' });
}
/** 화면 가장자리 빛 (금색: 승리, 어두움: 패배) */
export function flash(root: HTMLElement, kind: 'gold' | 'dim') {
  if (calm()) return;
  const fx = layerOf(root); const d = document.createElement('div'); d.className = 'edgeflash ' + kind; fx.append(d);
  const a = d.animate([{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 0 }], { duration: kind === 'gold' ? 900 : 600, easing: 'ease-out' });
  a.onfinish = () => d.remove();
}

/** 칩이 날아간다: 이기면 딜러 트레이(위)에서 내 자리로, 지면 내 자리에서 트레이로 */
export function chipFly(root: HTMLElement, n: number, from: [number, number], to: [number, number], denom = 25) {
  if (calm()) return;
  const fx = layerOf(root); const W = root.clientWidth, H = root.clientHeight;
  for (let i = 0; i < n; i++) {
    const c = document.createElement('img'); c.className = 'flychip'; c.src = `assets/chips/sl_${denom}.svg`;
    c.style.left = `${from[0] * 100}%`; c.style.top = `${from[1] * 100}%`; fx.append(c);
    const dx = (to[0] - from[0]) * W + (Math.random() - 0.5) * 30, dy = (to[1] - from[1]) * H + (Math.random() - 0.5) * 16;
    const lift = -60 - Math.random() * 40;
    const a = c.animate([
      { transform: 'translate(-50%,-50%) scale(.9) rotate(0deg)', opacity: 0 },
      { transform: `translate(calc(-50% + ${dx * 0.5}px), calc(-50% + ${dy * 0.5 + lift}px)) scale(1.1) rotate(180deg)`, opacity: 1, offset: 0.5 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1) rotate(360deg)`, opacity: 1, offset: 0.92 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1)`, opacity: 0 },
    ], { duration: 520, delay: i * 55, easing: 'cubic-bezier(.3,.6,.3,1)', fill: 'backwards' });
    a.onfinish = () => c.remove();
  }
}

const usd = (v: number) => '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: Math.abs(v) % 1 ? 2 : 0, maximumFractionDigits: 2 });
export interface PayoffOpts { bet?: number; x?: number; y?: number; unit?: (v: number) => string; quiet?: boolean; /** 칩이 날아가지 않는다 (기계, 티켓 게임) */ noChips?: boolean; }
/**
 * 정산 연출. net: 이번 판 손익(건 돈 기준), bet: 이번 판에 건 돈(큰 승리 판단).
 * 이긴 판만 축하한다. 건 돈보다 적게 돌려받은 슬롯 “당첨”은 진 판이다(손실 위장 승리).
 */
export function payoff(root: HTMLElement | null, net: number, o: PayoffOpts = {}) {
  if (!root) return;
  const fmt = o.unit ?? usd; const x = o.x ?? 0.5, y = o.y ?? 0.62;
  const ratio = o.bet ? net / o.bet : net > 0 ? 1 : 0;
  if (net > 0) {
    const big = ratio >= 10;
    sfx('chip_stack', 0.6);
    sfx(big ? 'win_big' : 'win_small', big ? 0.7 : 0.5, { delay: 0.08 });
    if (big) { if (!o.noChips) sfx('coin_shower', 0.5, { delay: 0.25 }); shake(root, 7); flash(root, 'gold'); }
    floatText(root, '+' + fmt(net), big ? 'big' : 'win', x, y);
    if (!o.noChips) chipFly(root, big ? 10 : Math.min(6, 2 + Math.round(ratio * 2)), [0.5, 0.08], [x, y + 0.02], big ? 100 : 25);
    else sfx('coin_shower', big ? 0.5 : 0.25, { delay: 0.05 });
    burst(root, big ? 46 : Math.min(28, 10 + Math.round(ratio * 4)), x, y);
  } else if (net < 0) {
    if (!o.quiet) sfx('lose_soft', 0.35);
    floatText(root, '−' + fmt(-net), 'lose', x, y);
    if (!o.quiet && !o.noChips) chipFly(root, 2, [x, y + 0.02], [0.5, 0.08], 5);
  } else {
    sfx('push_soft', 0.4);
    floatText(root, 'PUSH', 'push', x, y);
  }
}
/** 슬롯 릴이 왼쪽부터 하나씩 쿵 멈춘다. cols가 있으면 칸을 (순서 % cols)로 묶어 열 단위로 */
export function reelStops(container: HTMLElement, sel: string, cols?: number) {
  const items = Array.from(container.querySelectorAll<HTMLElement>(sel));
  const n = cols ?? items.length;
  for (let c = 0; c < n; c++) {
    const delay = c * 130;
    sfx('reel_stop', 0.55, { delay: delay / 1000 });
    if (calm()) continue;
    items.filter((_, i) => (cols ? i % cols : i) === c).forEach(e => e.animate([
      { transform: 'translateY(-34px)', filter: 'blur(3px)', opacity: 0.6 },
      { transform: 'translateY(5px)', filter: 'blur(0)', opacity: 1, offset: 0.7 },
      { transform: 'none', opacity: 1 },
    ], { duration: 200, delay, easing: 'cubic-bezier(.3,.7,.4,1.3)', fill: 'backwards' }));
  }
}
/** 문제 풀이: 맞으면 짧은 차임과 반짝, 틀리면 낮은 소리와 좌우 흔들림 */
export function answerFx(btn: HTMLElement | null, ok: boolean) {
  if (ok) { sfx('chip_bet', 0.4); sfx('win_small', 0.35, { delay: 0.04 }); } else sfx('lose_soft', 0.3);
  if (!btn || !btn.isConnected || calm()) return;
  if (ok) {
    btn.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)', offset: 0.35 }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' });
    const r = btn.getBoundingClientRect(); const root = (btn.closest('.screen') as HTMLElement | null); if (!root) return;
    const rr = root.getBoundingClientRect();
    burst(root, 14, (r.left + r.width / 2 - rr.left) / rr.width, (r.top + r.height / 2 - rr.top) / rr.height);
  } else btn.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' }], { duration: 300 });
}
/** 미션 결과 */
export function missionFx(root: HTMLElement, ok: boolean) {
  sfx(ok ? 'mission_pass' : 'mission_fail', ok ? 0.65 : 0.45);
  if (ok) { burst(root, 50, 0.5, 0.4); flash(root, 'gold'); }
}
export type { Sfx };
