// 테이블 화면들이 같이 쓰는 조각: 칩 더미, 레일 칩 고르기, 바이인, 현실 영수증.
import { el, fast, sleep } from './dom';
import MANIFEST_CUT from '../story/art_manifest.json';
import { lang, money, t } from './i18n';
import { sfx } from './sound';
import { burst, flash, shake } from './juice';

export type L = { en: string; ko: string };
/** 미션 중에는 코치가 답을 미리 보여 주지 않고, 판단한 뒤에 돌아본다 (missions.ts가 켜고 끈다) */
export const coachMode = { after: false };
/** 테이블에서 일어설 때 세션 기록을 받는 곳 (자유 모드의 플레이어스 카드) */
export interface SessionLog { theo: number; comp: number; minutes: number; result: number; handle: number; /** 기계 플레이 (등급 자격에 덜 쳐 준다) */ machine?: boolean; /** 실제 기대 손실 (규칙·실수 포함) */ expected?: number; }
export const sessionSink: { fn: ((s: SessionLog) => void) | null } = { fn: null };
/** 지금 테이블 레일의 칩 (앱을 닫을 때 자유 모드가 지갑에 저장한다). 화면이 바이인 뒤에 등록한다 */
export const liveRail: { get: (() => number) | null } = { get: null };
export function logSession(s: SessionLog) { try { sessionSink.fn?.(s); } catch { /* ignore */ } }
export const tr = (x: L) => (lang === 'ko' ? x.ko : x.en);

const DENOMS = [1000, 500, 100, 25, 5, 1, 0.5];
export function breakdown(amount: number): number[] {
  const out: number[] = []; let left = Math.round(amount * 2) / 2;
  for (const d of DENOMS) while (left >= d - 1e-9) { out.push(d); left = Math.round((left - d) * 2) / 2; }
  return out;
}

/** 레일에 보일 칩: $1,000 칩 없이, 딜러가 바꿔 주듯 테이블에 맞는 색으로 (최소 × 5 또는 레일의 1/10을 넘는 칩은 안 쓴다) */
export function railCounts(rail: number, min = 5): Map<number, number> {
  const counts = new Map<number, number>();
  const cap = [500, 100, 25, 5, 1].find(d => d <= Math.max(min * 5, rail / 10)) ?? 1;
  // 섞어서: 큰 칩으로 절반쯤, 나머지는 아래 칩으로 (딜러가 “색을 섞어” 바꿔 주듯) — 작은 칩도 늘 몇 개 보인다
  const floorD = [500, 100, 25, 5, 1].find(d => d <= Math.max(1, min)) ?? 1;
  const ds = [500, 100, 25, 5, 1].filter(d => d <= cap && d >= Math.min(cap, floorD)).slice(0, 3);
  let left = Math.round(rail * 100) / 100;
  ds.forEach((d, k) => {
    const last = k === ds.length - 1;
    let n = last ? Math.floor(left / d + 1e-9) : Math.floor((left * (k === 0 ? 0.55 : 0.6)) / d + 1e-9);
    if (!last && n === 0 && left >= d * 2) n = 1;
    if (n) { counts.set(d, n); left = Math.round((left - n * d) * 100) / 100; }
  });
  for (const d of [1, 0.5]) { const n = Math.floor(left / d + 1e-9); if (n) { counts.set(d, (counts.get(d) ?? 0) + n); left = Math.round((left - n * d) * 100) / 100; } }
  return counts;
}
/** (x, y)에 칩 더미를 그리고 금액 라벨을 단다 */
export function chipPile(layer: HTMLElement, x: number, y: number, amount: number, opts: { label?: boolean; size?: number } = {}) {
  if (amount <= 0) return;
  const size = opts.size ?? 40;
  const pieces = breakdown(amount).reverse();
  pieces.slice(0, 12).forEach((d, i) => {
    if (d === 0.5) { const c = el('div', 'coin'); c.style.left = `${x + size * 0.6}px`; c.style.top = `${y + 4}px`; layer.append(c); return; }
    const img = el('img', 'chip') as HTMLImageElement; img.src = `assets/chips/sl_${d}.svg`;
    img.style.width = img.style.height = `${size}px`; img.style.margin = `${-size / 2}px 0 0 ${-size / 2}px`;
    img.style.left = `${x}px`; img.style.top = `${y - i * 4}px`;
    layer.append(img);
  });
  if (opts.label !== false) {
    const lab = el('div', 'betlabel', money(amount)); lab.style.left = `${x}px`; lab.style.top = `${y + size / 2}px`;
    layer.append(lab);
  }
}

/** 레일: 칩 단위를 고르는 줄. 고른 단위는 sel.value */
export function railSelector(box: HTMLElement, sel: { value: number }, rail: () => number, enabled: () => boolean, onPick: () => void) {
  box.innerHTML = '';
  const counts = railCounts(rail(), sel.value);
  for (const d of [1, 5, 25, 100, 500]) {
    const n = counts.get(d) ?? 0;
    const ok = enabled() && rail() >= d;
    const s = el('div', 'stack' + (ok ? '' : ' off') + (sel.value === d ? ' picked' : ''));
    for (let i = 0; i < Math.min(Math.max(n, 1), 8); i++) {
      const img = el('img') as HTMLImageElement; img.src = `assets/chips/sl_${d}.svg`; img.style.bottom = `${18 + i * 5}px`;
      if (n === 0) img.style.opacity = '.25';
      s.append(img);
    }
    s.append(el('div', 'n', `$${d} × ${n}`));
    if (ok) s.onclick = () => { sel.value = d; sfx('ui_click'); onPick(); };
    box.append(s);
  }
}

export function button(label: string, cls: string, on: () => void, enabled = true): HTMLButtonElement {
  const b = el('button', 'btn ' + cls, label) as HTMLButtonElement;
  b.disabled = !enabled; b.onclick = on; return b;
}

/** 바이인: 니나의 40배 규칙을 보여 주고 금액을 고르게 한다 */
/** 미션이 직접 정한 바이인 규칙 (예: 냅킨). 있으면 40배 안내 대신 이 문장을 보인다 */
let buyinNote: L | null = null;
export function setBuyinNote(n: L | null) { buyinNote = n; }
export function buyin(ui: HTMLElement, min: number, wallet: { cash: number }, options: number[], say: (s: string, ms?: number) => void): Promise<number> {
  return new Promise(resolve => {
    const need = min * 40;
    const m = el('div', 'modal'); const p = el('div', 'panel');
    p.append(el('h3', '', t('buyinTitle')), el('p', '', t('buyinBody')), el('p', '', buyinNote ? tr(buyinNote) : t('buyinRule', { min: money(min), need: money(need) })), el('p', '', t('buyinWallet', { wallet: money(wallet.cash) })));
    const row = el('div', 'row');
    // 지갑이 가장 작은 바이인보다 적으면 가진 돈 전부를 고를 수 있게 한다 (40배 규칙을 끈 경우)
    const all = Math.floor(wallet.cash);
    if (all >= min && all < Math.min(...options)) options = [all, ...options];
    for (const amt of options) row.append(button(t('buyinBtn', { amt: money(amt) }), amt === need ? 'gold' : '', async () => {
      wallet.cash -= amt; m.remove(); sfx('bill_count');
      say(t('dealerChange', { amt: money(amt) }), 1200); await sleep(1100);
      say(t('pitOk'), 900); await sleep(800);
      sfx('chip_riffle'); resolve(amt);
    }, wallet.cash >= amt));
    p.append(row); m.append(p); ui.append(m);
  });
}

export interface ReceiptData {
  header: string;
  rounds: number; perHour: number; roundsLabel: L;
  handle: number; result: number;
  expected: number; expectedNote: string;
  theoEdge: number; compRate: number; theoNote: L;
  /** 나가기 버튼 문구 (기계는 티켓) */
  cashLabel?: string;
  machine?: boolean;
}

/** 현실 영수증. 버튼 두 개: 케이지로(나가기), 테이블로(계속) */
export function receipt(ui: HTMLElement, d: ReceiptData, onCashOut: () => void) {
  const m = el('div', 'modal'); const p = el('div', 'panel receipt');
  const avg = d.rounds ? d.handle / d.rounds : 0;
  const theo = d.handle * d.theoEdge;
  const r2 = (n: number) => Math.round(n * 100) / 100;
  const sign = (n: number) => (n >= 0 ? '+' : '') + money(r2(n));
  const L = (a: string, b: string, sub?: string) => { const x = el('div', 'line'); x.append(el('span', '', a), el('b', '', b)); p.append(x); if (sub) p.append(el('div', 'sub', sub)); };
  p.append(el('h3', '', '— ' + t('receipt').toUpperCase() + ' —'), el('div', 'sub', d.header), el('hr'));
  L(tr(d.roundsLabel), String(d.rounds));
  L(lang === 'ko' ? `테이블에 앉은 시간 (시간당 약 ${d.perHour}판)` : `Time at the table (about ${d.perHour} an hour)`, t('minutes', { n: Math.round((d.rounds / d.perHour) * 60) }));
  L(t('handle'), money(r2(d.handle)));
  L(t('avgBet'), money(r2(avg)));
  p.append(el('hr'));
  L(t('result'), sign(d.result));
  L(t('expected'), '−' + money(r2(d.expected)), d.expectedNote);
  L(t('luck'), sign(d.result + d.expected), t('luckNote'));
  p.append(el('hr'));
  L(t('theo'), money(r2(theo)), tr(d.theoNote));
  L(t('comp'), money(r2(theo * d.compRate)), t('compNote'));
  p.append(el('hr'));
  const row = el('div', 'row');
  row.append(button(d.cashLabel ?? t('cashOut'), 'gold', () => { m.remove(); logSession({ theo, comp: theo * d.compRate, minutes: (d.rounds / d.perHour) * 60, result: d.result, handle: d.handle, expected: d.expected, machine: d.machine }); onCashOut(); }), button(t('again'), '', () => m.remove()));
  p.append(row); m.append(p); ui.append(m);
}

export function makeSay(msg: HTMLElement) {
  let timer = 0;
  return (s: string, ms = 1800) => {
    msg.textContent = s; msg.classList.add('show');
    clearTimeout(timer);
    if (ms > 0) timer = window.setTimeout(() => msg.classList.remove('show'), ms);
  };
}

// ---------------------------------------------------------------- 컷인
const CUT_WORD: Record<string, L> = {
  blackjack: { en: 'BLACKJACK!', ko: '블랙잭!' }, bust: { en: 'BUST', ko: '버스트' },
  roulette_hit: { en: 'STRAIGHT UP!', ko: '스트레이트 적중!' }, hot_roll: { en: 'WINNER!', ko: '포인트 적중!' },
  seven_out: { en: 'SEVEN OUT', ko: '세븐 아웃' }, jackpot: { en: 'BIG WIN!', ko: '빅 윈!' },
  royal: { en: 'ROYAL FLUSH!', ko: '로열 플러시!' }, natural9: { en: 'NATURAL 9!', ko: '내추럴 9!' },
};
const lastCut: Record<string, number> = {};
/**
 * 결과 컷인. 같은 컷인은 90초에 한 번만 (버스트처럼 자주 나는 것이 지겹지 않게). ?fast면 건너뛴다.
 * 그림이 없으면 글자만 띠로 보인다.
 */
const GOOD_CUTS = new Set(['blackjack', 'roulette_hit', 'hot_roll', 'jackpot', 'royal', 'natural9']);
export async function cutin(ui: HTMLElement, key: keyof typeof CUT_WORD | string): Promise<void> {
  const root = (ui.closest('.screen') as HTMLElement | null) ?? ui;
  if (GOOD_CUTS.has(key)) { burst(root, 40, 0.5, 0.45); flash(root, 'gold'); shake(root, 5); } else { flash(root, 'dim'); }
  if (fast) return;
  const now = Date.now(); if (lastCut[key] && now - lastCut[key] < 90_000) return;
  lastCut[key] = now;
  const src = (MANIFEST_CUT as Record<string, string>)[`CUT-${key}`];
  const box = el('div', 'cutin');
  if (src) { const img = el('img') as HTMLImageElement; img.src = src; img.onerror = () => img.remove(); box.append(img); }
  box.append(el('div', 'cutword', tr(CUT_WORD[key] ?? { en: key, ko: key })));
  ui.append(box);
  box.onclick = () => box.remove();
  await new Promise(r => setTimeout(r, 1500));
  box.classList.add('out'); await new Promise(r => setTimeout(r, 300)); box.remove();
}
