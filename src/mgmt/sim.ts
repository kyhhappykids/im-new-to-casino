// 실버 랜턴 경영 모델 (6부 미션과 경영 모드가 함께 쓴다).
// 정확한 부분: 게임별 하우스 엣지(엔진 계산값), 네바다 누진 게이밍 세금(NRS 463.370), 대출 상환 비율 계산.
// 추정한 부분(기획서에 “모델이지 예언이 아니다”라고 밝힌다): 손님 수가 평판·마케팅에 반응하는 정도, 방문당 예산.
// 손님은 방문마다 쓸 예산이 있다. 기대 손실은 이론 손실(theo)이 작을 땐 theo에 가깝고, 커질수록 예산에 붙는다:
//   L = B × (1 − e^(−theo / B)).  그래서 6:5처럼 엣지를 올리면 방문당 윈은 늘지만 비례해서 늘지는 않는다.
import { Rng } from '../core/rng';

export type BjPay = '3:2' | '6:5';
export interface Plan {
  bj: BjPay;
  crapsOdds: '3-4-5x' | '10x';
  vp: '9/6' | '8/5';
  /** 슬롯 이론 홀드 (기계 칩 설정) */
  slotHold: 0.06 | 0.08 | 0.1;
  comps: 'losses' | 'theo';
  promo: 'freeplay' | 'lessons' | 'none';
  priceTags: boolean;
  /** 감시: 주 3일 시간제 / 상근 */
  surveillance: 'parttime' | 'full';
  nightSupervisor: boolean;
  auditor: boolean;
  /** 월 마케팅비 */
  marketing: number;
  /** 이번 분기 한 번만 드는 비용 (리노베이션, 벌금, 수리) */
  oneOff: number;
  /** 8부 버스 관광: 받지 않음 / 띠오 기준 콤프로 25대 / 업체 요구대로 손실 콤프로 40대 */
  busTour?: 'none' | 'theo' | 'losses';
}
/** 버스 손님: 주당 방문, 방문당 예산, 쿠폰 */
export const BUS = { theo: 260, losses: 460, budget: 40, voucher: 10, lossComp: 0.3 };
export const OLD_PLAN: Plan = { bj: '3:2', crapsOdds: '3-4-5x', vp: '9/6', slotHold: 0.08, comps: 'losses', promo: 'freeplay', priceTags: false, surveillance: 'parttime', nightSupervisor: false, auditor: false, marketing: 10000, oneOff: 0 };
export const LOTTIE_PLAN: Plan = { bj: '3:2', crapsOdds: '10x', vp: '9/6', slotHold: 0.08, comps: 'theo', promo: 'lessons', priceTags: true, surveillance: 'full', nightSupervisor: true, auditor: true, marketing: 20000, oneOff: 70000 };

/** 게임별 엣지: 엔진에서 계산한 값 (블랙잭 2천만 판, 크랩스 정확 계산, 비디오 포커 정확 계산) */
export const EDGES = {
  bj32: 0.0043, bj65: 0.0203,
  craps345: 0.0037, craps10: 0.0018, // 오즈를 끝까지 건 패스 라인 합산
  roulette00: 0.0526,
  vp96: 0.0046, vp85: 0.0270,
};
export const LOAN_PAYMENT = 78000; // 월
export const COVENANT = 1.25;
export const WEEKS_PER_MONTH = 52 / 12;

/** 네바다 총 게이밍 수입세 (월): 3.5% / 4.5% / 6.75% */
export function nvGamingTax(monthlyWin: number): number {
  const w = Math.max(0, monthlyWin);
  return 0.035 * Math.min(w, 50000) + 0.045 * Math.max(0, Math.min(w, 134000) - 50000) + 0.0675 * Math.max(0, w - 134000);
}

/** 평판이 향하는 목표 (0~100). 동네 단골이 펠트와 기계를 읽는다 */
export function reputationTarget(p: Plan): number {
  let r = 50;
  if (p.bj === '6:5') r -= 28;
  if (p.crapsOdds === '10x') r += 5;
  if (p.vp === '8/5') r -= 10;
  // 0.06 → 0, 0.08 → −5, 0.10 → −10. 가격 스티커를 붙이면 슬롯 홀드도 손님 눈에 보이니 두 배로 반응한다
  r -= (p.slotHold - 0.06) * 250 * (p.priceTags ? 1.8 : 1); // 명판에 보유율이 적혀 있으면 손님이 알아본다: 조인 기계는 평판을 더 깎는다
  if (p.priceTags) r += 14;
  if (p.promo === 'lessons') r += 6;
  if (p.promo === 'freeplay') r += 3;
  if (p.comps === 'theo') r += 2;
  if (p.comps === 'losses') r -= 3; // 손실에 주는 콤프는 잃은 손님만 챙긴다: 이긴 단골은 서운하고, 큰 손실을 쫓게 만든다
  if (p.busTour === 'theo') r -= 1; // 금요일 오후 슬롯 줄이 길어진다
  if (p.busTour === 'losses') r -= 5; // 버스마다 “잃어야 받는다”는 말이 돈다: 단골도 듣는다
  return Math.max(0, Math.min(100, r));
}

interface Segment { name: string; visits: number; budget: number; theoPerVisit: (p: Plan) => number; repSens: number; mktSens: number; table: boolean; }
// 방문당 이론 손실: 평균 베팅 × 시간당 결정 수 × 시간 × 엣지
const tableTheo = (bet: number, hands: number, hours: number) => (p: Plan) => {
  const bj = p.bj === '3:2' ? EDGES.bj32 : EDGES.bj65; const cr = p.crapsOdds === '10x' ? EDGES.craps10 : EDGES.craps345;
  // 테이블 손님의 시간: 블랙잭 60%, 크랩스 25%(시간당 결정 수가 적어 0.5배), 룰렛 15%
  return bet * hours * (0.6 * hands * bj + 0.25 * hands * 0.5 * cr * 3 + 0.15 * 40 * EDGES.roulette00);
};
const slotTheo = (coinInPerHour: number, hours: number, vpShare: number) => (p: Plan) =>
  coinInPerHour * hours * ((1 - vpShare) * p.slotHold + vpShare * (p.vp === '9/6' ? EDGES.vp96 : EDGES.vp85));
export const SEGMENTS: Segment[] = [
  { name: 'local_table', visits: 1150, budget: 160, theoPerVisit: tableTheo(15, 70, 2.5), repSens: 1.0, mktSens: 0.2, table: true },
  { name: 'tourist_table', visits: 900, budget: 220, theoPerVisit: tableTheo(20, 70, 1.5), repSens: 0.25, mktSens: 1.0, table: true },
  { name: 'local_slot', visits: 1700, budget: 90, theoPerVisit: slotTheo(500, 2.2, 0.35), repSens: 1.0, mktSens: 0.2, table: false },
  { name: 'tourist_slot', visits: 1560, budget: 70, theoPerVisit: slotTheo(400, 1.2, 0.15), repSens: 0.25, mktSens: 1.0, table: false },
];
export const expectedLoss = (theo: number, budget: number) => budget * (1 - Math.exp(-theo / budget));

export interface Week {
  week: number; reputation: number; visits: number; tableWin: number; slotWin: number; win: number; theo: number;
  /** 버스 손님 몫 (콤프·쿠폰을 따로 정산) */
  busVisits?: number; busWin?: number; busTheo?: number;
}
export interface Quarter {
  weeks: Week[]; months: number;
  win: number; tableWin: number; slotWin: number; tax: number; payroll: number; comps: number; promo: number; compliance: number; fixed: number; marketing: number; oneOff: number;
  cashFlow: number; debtService: number; dscr: number; findings: string[]; reputation: number;
}

/** 모델 돌리기. weeks주, 평판은 startRep에서 출발해 매주 목표 쪽으로 15%씩 움직인다 */
export function runPlan(p: Plan, rng: Rng | null, weeks = 13, startRep = 50): Quarter {
  return runSegments([[p, weeks]], rng, startRep);
}
/** 기간 중간에 계획이 바뀌는 운영 (8부: 분기마다 들어오는 제안). 평판과 단골 기반은 이어진다. 손익은 마지막 계획 기준 */
export function runSegments(segs: [Plan, number][], rng: Rng | null, startRep = 50): Quarter {
  const out: Week[] = []; let rep = startRep; let base = 1; let w = 0; const parts: Quarter[] = [];
  segs.forEach(([p, n], k) => { const seg: Week[] = []; const r = stepWeeks(p, rng, n, rep, base, w, seg); rep = r.rep; base = r.base; w += n; out.push(...seg); parts.push(settle(k === 0 ? p : { ...p, oneOff: 0 }, seg)); });
  if (parts.length === 1) return parts[0];
  // 구간마다 그 계획의 비용으로 정산하고 합친다 (나중 계획의 비용을 앞 주에 소급하지 않는다)
  const sum = (f: (q: Quarter) => number) => parts.reduce((a, q) => a + f(q), 0);
  const cashFlow = sum(q => q.cashFlow), debtService = sum(q => q.debtService);
  return { weeks: out, months: sum(q => q.months), win: sum(q => q.win), tableWin: sum(q => q.tableWin), slotWin: sum(q => q.slotWin), tax: sum(q => q.tax), payroll: sum(q => q.payroll), comps: sum(q => q.comps), promo: sum(q => q.promo), compliance: sum(q => q.compliance), fixed: sum(q => q.fixed), marketing: sum(q => q.marketing), oneOff: sum(q => q.oneOff), cashFlow, debtService, dscr: cashFlow / debtService, findings: [...new Set(parts.flatMap(q => q.findings))], reputation: out[out.length - 1]?.reputation ?? 50 };
}
function stepWeeks(p: Plan, rng: Rng | null, weeks: number, startRep: number, startBase: number, w0: number, out: Week[]): { rep: number; base: number } {
  let rep = startRep; const target = reputationTarget(p);
  // 단골 기반: 평판이 낮으면 떠난 단골은 돌아오지 않고(주마다 깎임), 높으면 입소문으로 천천히 는다
  let base = startBase;
  // rng가 없으면 운을 빼고 기대값만 (계획 화면의 예상치)
  const gauss = () => { if (!rng) return 0; let u = 0, v = 0; while (u === 0) u = rng.next(); while (v === 0) v = rng.next(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const mkt = (m: number) => 0.92 + 0.08 * Math.log1p(m / 10000) / Math.log(2); // 월 $10,000 → 1.0, 체감
  const promoBoost = p.promo === 'freeplay' ? 1.06 : p.promo === 'lessons' ? 1.03 : 1.0;
  for (let w = w0 + 1; w <= w0 + weeks; w++) {
    rep += (target - rep) * 0.15;
    // 평판 60 아래로는 단골이 주마다 떠난다: 슬롯을 조이고 손실에 콤프를 주는 계획은 긴 기간에 진다 (6부의 주장과 같은 방향)
    base *= 1 - Math.max(0, 60 - rep) * 0.0012 + Math.max(0, rep - 60) * 0.0004;
    let tableWin = 0, slotWin = 0, theoSum = 0, visits = 0;
    for (const s of SEGMENTS) {
      const repF = (1 + s.repSens * (rep - 50) / 100) * (1 + s.repSens * (base - 1));
      const mktF = 1 + s.mktSens * (mkt(p.marketing) - 1);
      const n = Math.max(0, s.visits * repF * mktF * promoBoost);
      const theo = s.theoPerVisit(p); const L = expectedLoss(theo, s.budget);
      const mean = n * L;
      // 분산: 테이블은 큰 베팅 손님 몇 명이 한 주를 흔든다(가끔 운 좋은 단체), 슬롯은 작다
      const sd = s.table ? 0.16 * mean + 2500 : 0.03 * mean;
      let x = mean + sd * gauss();
      if (s.table && rng && rng.next() < 0.08) x -= 0.6 * mean * rng.next(); // 운 좋은 단체가 온 주
      if (s.table && !rng) x -= 0.08 * 0.3 * mean; // 그 평균
      if (s.table) tableWin += x; else slotWin += x;
      theoSum += n * theo; visits += n;
    }
    let busVisits = 0, busWin = 0, busTheo = 0;
    if (p.busTour && p.busTour !== 'none') {
      busVisits = BUS[p.busTour]; const th = slotTheo(300, 1.5, 0.15)(p); busTheo = busVisits * th;
      const mean = busVisits * expectedLoss(th, BUS.budget); busWin = mean + 0.04 * mean * gauss();
      slotWin += busWin; visits += busVisits;
    }
    out.push({ week: w, reputation: rep, visits, tableWin, slotWin, win: tableWin + slotWin, theo: theoSum, busVisits, busWin, busTheo });
  }
  return { rep, base };
}

/** 주별 결과 → 분기 손익. 월 단위 세금은 주를 달에 고르게 나눠 계산한다 */
export function settle(p: Plan, weeks: Week[]): Quarter {
  const months = weeks.length / WEEKS_PER_MONTH;
  const sum = (f: (w: Week) => number) => weeks.reduce((a, w) => a + f(w), 0);
  const win = sum(w => w.win), tableWin = sum(w => w.tableWin), slotWin = sum(w => w.slotWin), theo = sum(w => w.theo);
  const tax = nvGamingTax(win / months) * months;
  const payroll = (300000 + (p.surveillance === 'full' ? 6000 : 0) + (p.nightSupervisor ? 6500 : 0)) * months + 0.11 * win;
  const busWin = sum(w => w.busWin ?? 0), busVisits = sum(w => w.busVisits ?? 0), busTheo = sum(w => w.busTheo ?? 0);
  const comps = (p.comps === 'losses' ? 0.10 * Math.max(0, win - busWin) : 0.065 * theo)
    + (p.busTour === 'losses' ? BUS.lossComp * Math.max(0, busWin) : 0.065 * busTheo);
  const promo = (p.promo === 'freeplay' ? 41000 : p.promo === 'lessons' ? 8000 : 0) * months + BUS.voucher * busVisits;
  const compliance = (p.auditor ? 5000 : 0) * months;
  const fixed = 85000 * months; const marketing = p.marketing * months; const oneOff = p.oneOff;
  const cashFlow = win - tax - payroll - comps - promo - compliance - fixed - marketing - oneOff;
  const debtService = LOAN_PAYMENT * months;
  const findings: string[] = [];
  if (!p.nightSupervisor) findings.push('cage');
  if (!p.auditor) findings.push('auditor');
  if (p.surveillance === 'parttime') findings.push('surveillance');
  return { weeks, months, win, tableWin, slotWin, tax, payroll, comps, promo, compliance, fixed, marketing, oneOff, cashFlow, debtService, dscr: cashFlow / debtService, findings, reputation: weeks[weeks.length - 1]?.reputation ?? 50 };
}
