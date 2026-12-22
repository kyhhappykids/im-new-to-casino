// 실버 랜턴 경영 화면: 계획(규칙·가격·직원·준법) → 13주(또는 52주) 돌리기 → 손익과 대출 상환 비율.
// 6부 미션 세 개(48·53·54장)와 나중의 경영 모드가 함께 쓴다.
import { Xoshiro128, cryptoSeed } from '../core/rng';
import { COVENANT, EDGES, Plan, Quarter, reputationTarget, runPlan, runSegments } from '../mgmt/sim';
import { el, fast, sleep } from './dom';
import { money } from './i18n';
import { sfx } from './sound';
import { button, L, tr } from './tablekit';

const T = (en: string, ko: string): L => ({ en, ko });
const f = (x: L, v: Record<string, string | number> = {}) => tr(x).replace(/\{(\w+)\}/g, (_, k) => String(v[k]));
const k$ = (n: number) => (n < 0 ? '−' : '') + '$' + Math.round(Math.abs(n) / 1000).toLocaleString('en-US') + 'k';

type Key = 'bj' | 'crapsOdds' | 'vp' | 'slotHold' | 'comps' | 'promo' | 'priceTags' | 'surveillance' | 'nightSupervisor' | 'auditor' | 'marketing' | 'renovation';
interface Opt { key: Key; label: L; values: { v: unknown; label: L; note?: L }[] }
const OPTS: Opt[] = [
  { key: 'bj', label: T('Blackjack pays', '블랙잭 배당'), values: [{ v: '3:2', label: T('3 to 2', '3 대 2'), note: T('edge 0.43%', '엣지 0.43%') }, { v: '6:5', label: T('6 to 5', '6 대 5'), note: T('edge 2.03%', '엣지 2.03%') }] },
  { key: 'crapsOdds', label: T('Craps odds', '크랩스 오즈'), values: [{ v: '3-4-5x', label: T('3-4-5x', '3-4-5배') }, { v: '10x', label: T('10x', '10배') }] },
  { key: 'vp', label: T('Jacks or Better', '잭스 오어 베터'), values: [{ v: '9/6', label: T('9/6 (99.54%)', '9/6 (99.54%)') }, { v: '8/5', label: T('8/5 (97.30%)', '8/5 (97.30%)') }] },
  { key: 'slotHold', label: T('Slot hold (par)', '슬롯 홀드(파)'), values: [{ v: 0.06, label: T('6%', '6%') }, { v: 0.08, label: T('8%', '8%') }, { v: 0.1, label: T('10%', '10%') }] },
  { key: 'comps', label: T('Comps based on', '콤프 기준'), values: [{ v: 'losses', label: T('actual losses', '실제 손실') }, { v: 'theo', label: T('theo', '이론 손실') }] },
  { key: 'promo', label: T('Tuesday promotion', '화요일 프로모션'), values: [{ v: 'freeplay', label: T('$50 free play', '프리 플레이 $50'), note: T('$41k/month', '월 $41k') }, { v: 'lessons', label: T('free lessons', '무료 레슨'), note: T('$8k/month', '월 $8k') }, { v: 'none', label: T('none', '없음') }] },
  { key: 'priceTags', label: T('Price plates', '가격 명판'), values: [{ v: true, label: T('on every game', '모든 게임에') }, { v: false, label: T('none', '없음') }] },
  { key: 'marketing', label: T('Marketing / month', '월 마케팅'), values: [{ v: 10000, label: T('$10k', '$10k') }, { v: 20000, label: T('$20k', '$20k') }, { v: 35000, label: T('$35k', '$35k') }] },
  { key: 'surveillance', label: T('Surveillance staff', '감시 인력'), values: [{ v: 'full', label: T('full time', '상근') }, { v: 'parttime', label: T('3 days a week', '주 3일') }] },
  { key: 'nightSupervisor', label: T('Night cage supervisor', '케이지 야간 감독관'), values: [{ v: true, label: T('yes', '있음') }, { v: false, label: T('no', '없음') }] },
  { key: 'auditor', label: T('Quarterly outside auditor', '분기 외부 감사'), values: [{ v: true, label: T('yes', '있음') }, { v: false, label: T('no', '없음') }] },
  { key: 'renovation', label: T('Paint, lamps, new carpet ($34k)', '페인트·조명·카펫 ($34k)'), values: [{ v: true, label: T('yes', '한다') }, { v: false, label: T('no', '안 한다') }] },
];
export interface MgmtState extends Plan { renovation: boolean; /** 가격 명판과 실제 보유율이 다르다 (8부 제안) */ platesOff?: boolean; }
/** 한 번만 드는 비용: 벌금 $20k와 카메라 $4k는 고정, 명판·스티커 $12k, 리노베이션 $34k */
export const oneOffOf = (s: MgmtState, withFine: boolean) => (withFine ? 24000 : 0) + (s.priceTags ? 12000 : 0) + (s.renovation ? 34000 : 0);
const renovationRep = (s: MgmtState) => (s.renovation ? 4 : 0);

export interface MgmtOpts {
  title: L; brief: L; weeks: number; start: MgmtState; withFine: boolean;
  locked?: Key[];
  /** 한 번만 드는 비용 한도 (없으면 무제한) */
  budget?: number;
  /** 계획 확인만 하고 돌리지 않는다 (53장) */
  planOnly?: boolean;
  /** 일회성 비용은 이미 냈다 (8부: 나머지 한 해) */
  paidUp?: boolean;
  status?(): string;
  onRun?(q: Quarter, s: MgmtState): void;
  onPlan?(s: MgmtState, expected: Quarter): void;
  onExit(): void;
  /** 미션의 목표 비율 (초록 표시와 설명에 쓴다). 없으면 약정 1.25 */
  target?: number;
  /** 운영 미션: 돌리기 전에는 예상 비율을 숨긴다 (숫자를 맞춰 끄는 게 아니라, 배운 대로 계획하게) */
  hideExpected?: boolean;
  /** 운영 중간에 들어오는 제안: 그 주에서 멈추고 고르게 한다 */
  events?: { week: number; title: L; text: L; options: { label: L; change: Partial<MgmtState> }[] }[];
}
export function mgmtScreen(stage: HTMLElement, o: MgmtOpts) {
  stage.innerHTML = '';
  const s: MgmtState = { ...o.start };
  const root = el('div', 'screen mgmt'); stage.append(root);
  const head = el('div', 'mg-head'); head.append(el('h2', '', tr(o.title)), el('p', '', tr(o.brief)));
  const left = el('div', 'mg-plan'); const mid = el('div', 'mg-run'); const right = el('div', 'mg-side');
  root.append(head, left, mid, right);
  let last: Quarter | null = null; let busy = false;
  const plan = (): Plan => ({ ...s, oneOff: o.paidUp ? 0 : oneOffOf(s, o.withFine) });
  const expected = () => { const q = runPlan(plan(), null, o.weeks, 50 + renovationRep(s)); return q; };
  function drawPlan() {
    left.innerHTML = '';
    for (const op of OPTS) {
      const row = el('div', 'mg-opt'); row.append(el('b', '', tr(op.label)));
      const g = el('div', 'mg-vals');
      for (const v of op.values) {
        const on = (s as unknown as Record<string, unknown>)[op.key] === v.v; const locked = o.locked?.includes(op.key);
        const b = el('button', 'mg-v' + (on ? ' on' : ''), tr(v.label)); if (v.note) b.title = tr(v.note);
        b.disabled = busy || (locked && !on) || false;
        b.onclick = () => { (s as unknown as Record<string, unknown>)[op.key] = v.v; sfx('ui_click', 0.4); last = null; draw(); };
        g.append(b);
      }
      row.append(g); left.append(row);
    }
  }
  function pl(q: Quarter) {
    const t = el('table', 'mg-pl');
    const r = (a: L, v: number, cls = '') => { const tr_ = el('tr', cls); tr_.append(el('td', '', tr(a)), el('td', 'n', k$(v))); t.append(tr_); };
    r(T('Gaming win (table)', '게이밍 윈 (테이블)'), q.tableWin); r(T('Gaming win (slots and video poker)', '게이밍 윈 (슬롯·비디오 포커)'), q.slotWin);
    r(T('Nevada gaming tax', '네바다 게이밍 세금'), -q.tax); r(T('Payroll', '급여'), -q.payroll); r(T('Comps', '콤프'), -q.comps); r(T('Promotions', '프로모션'), -q.promo);
    r(T('Power, insurance, upkeep', '전기·보험·유지'), -q.fixed); r(T('Marketing', '마케팅'), -q.marketing); r(T('Auditor', '감사인'), -q.compliance); r(T('One-off costs', '일회성 비용'), -q.oneOff);
    r(T('Cash flow', '현금 흐름'), q.cashFlow, 'tot'); r(T('Loan payments', '대출 상환'), q.debtService, 'sub');
    return t;
  }
  function chart(q: Quarter) {
    const c = el('div', 'mg-chart'); const max = Math.max(...q.weeks.map(w => Math.abs(w.win))) || 1;
    for (const w of q.weeks) {
      const col = el('div', 'mg-bar'); const h = el('i'); h.style.height = `${Math.max(2, 100 * w.win / max)}%`;
      const t = el('i', 'tb'); t.style.height = `${Math.max(1, 100 * w.tableWin / max)}%`;
      col.title = `${tr(T('Week', '주'))} ${w.week}: ${k$(w.win)}`; col.append(h, t); c.append(col);
    }
    return c;
  }
  function side(q: Quarter, label: L) {
    right.innerHTML = '';
    const need = o.target ?? COVENANT; const hidden = o.hideExpected && !last;
    const ok = q.dscr >= need;
    right.append(el('h4', '', tr(label)));
    const big = el('div', 'mg-dscr ' + (hidden ? '' : ok ? 'ok' : 'bad'), hidden ? '?' : q.dscr.toFixed(2)); right.append(big);
    right.append(el('div', 'mg-cap', f(T('cash flow ÷ loan payments (needs {c})', '현금 흐름 ÷ 대출 상환 (필요 {c})'), { c: need.toFixed(2) })));
    if (hidden) right.append(el('div', 'mg-cap', tr(T('No preview here: plan the way Part 6 taught you, then run it.', '여기서는 미리 보기가 없다: 6부에서 배운 대로 계획하고 돌려 보자.'))));
    const rep = el('div', 'mg-rep'); rep.append(el('b', '', tr(T('Reputation', '평판'))), el('span', '', `${Math.round(q.reputation)} / 100`));
    const barr = el('div', 'mg-repbar'); const fill = el('i'); fill.style.width = `${q.reputation}%`; barr.append(fill); rep.append(barr); right.append(rep);
    if (q.findings.length) right.append(el('div', 'mg-find', f(T('Compliance findings: {n}', '준법 지적: {n}'), { n: q.findings.map(x => tr(FIND[x as keyof typeof FIND])).join(', ') })));
    else right.append(el('div', 'mg-clean', tr(T('No compliance findings', '준법 지적 없음'))));
  }
  const FIND = { cage: T('no night cage supervisor', '케이지 야간 감독관 없음'), auditor: T('no outside auditor', '외부 감사 없음'), surveillance: T('surveillance three days a week', '감시 주 3일') };
  function draw() {
    drawPlan();
    mid.innerHTML = '';
    const e = expected(); const oneOff = o.paidUp ? 0 : oneOffOf(s, o.withFine);
    const brief = el('div', 'mg-brief');
    if (o.hideExpected) brief.append(el('div', '', f(T('Target reputation for this plan: {r}. Below 60, regulars start leaving week by week.', '이 계획의 목표 평판: {r}. 60 아래면 단골이 주마다 떠난다.'), { r: Math.round(reputationTarget(plan()) + renovationRep(s)) })));
    else brief.append(el('div', '', f(T('Expected (no luck): win {w}/month · cash flow {c}/month · target reputation {r}', '예상(운 제외): 월 윈 {w} · 월 현금 흐름 {c} · 목표 평판 {r}'), { w: k$(e.win / e.months), c: k$(e.cashFlow / e.months), r: Math.round(reputationTarget(plan()) + renovationRep(s)) })));
    if (o.budget !== undefined) brief.append(el('div', oneOff > o.budget ? 'mg-over' : '', f(T('One-off costs {a} of {b} cash on hand', '일회성 비용 {a} / 보유 현금 {b}'), { a: k$(oneOff), b: k$(o.budget) })));
    brief.append(el('div', 'mg-edges', f(T('Edges used: blackjack {a} / {b}, craps with odds {c} / {d}, double-zero roulette {e}', '쓰는 엣지: 블랙잭 {a} / {b}, 오즈 포함 크랩스 {c} / {d}, 더블 제로 룰렛 {e}'), { a: '0.43%', b: '2.03%', c: (EDGES.craps345 * 100).toFixed(2) + '%', d: (EDGES.craps10 * 100).toFixed(2) + '%', e: '5.26%' })));
    mid.append(brief);
    const q = last ?? e;
    if (o.hideExpected && !last) mid.append(el('div', 'mg-cap', tr(T('The ledger fills in as the weeks run.', '장부는 주가 지나면서 채워진다.'))));
    else mid.append(chart(q), pl(q));
    side(q, last ? T(`Result: ${o.weeks} weeks`, `결과: ${o.weeks}주`) : T('Expected, no luck', '예상 (운 제외)'));
    if (o.status) right.append(el('div', 'mg-mission', o.status()));
    const acts = el('div', 'actions mg-acts');
    if (o.planOnly) acts.append(button(tr(T('Submit plan', '계획 제출')), 'gold', () => o.onPlan?.({ ...s }, e), !busy));
    else acts.append(button(f(T('Run {n} weeks', '{n}주 돌리기'), { n: o.weeks }), 'gold', () => void run(), !busy));
    acts.append(button(tr(T('Back', '돌아가기')), 'red', () => o.onExit(), !busy));
    right.append(acts);
  }
  async function run() {
    busy = true; sfx('card_shuffle', 0.4);
    const seed = cryptoSeed(); const rep0 = 50 + renovationRep(s);
    // 제안이 있으면 그 주까지 돌리고 멈춘다. 같은 시드로 다시 계산하므로 앞 주는 그대로다
    const segs: [Plan, number][] = []; let from = 0; const evs = [...(o.events ?? [])].sort((a, b) => a.week - b.week);
    let q: Quarter = runPlan(plan(), new Xoshiro128(seed), o.weeks, rep0);
    for (const ev of [...evs, null]) {
      const until = ev ? ev.week : o.weeks;
      const trial = runSegments([...segs, [plan(), until - from]], new Xoshiro128(seed), rep0);
      for (let i = from + 1; i <= until; i++) { last = { ...trial, weeks: trial.weeks.slice(0, i) }; if (!fast) { draw(); await sleep(o.weeks > 20 ? 40 : 110); } }
      segs.push([plan(), until - from]); from = until;
      if (ev) {
        last = { ...trial }; draw();
        const pickC = await new Promise<Partial<MgmtState>>(res => {
          const m = el('div', 'modal'); const p = el('div', 'panel'); p.append(el('h3', '', tr(ev.title)), el('p', '', tr(ev.text)));
          const row = el('div', 'options'); for (const op of ev.options) { const b = el('button', 'btn option', tr(op.label)); b.onclick = () => { m.remove(); res(op.change); }; row.append(b); }
          p.append(row); m.append(p); root.append(m);
        });
        Object.assign(s, pickC);
      } else q = trial;
    }
    last = q; busy = false; draw(); sfx(q.dscr >= (o.target ?? COVENANT) ? 'chip_pot' : 'ui_click', 0.6);
    o.onRun?.(q, { ...s });
  }
  draw();
}
