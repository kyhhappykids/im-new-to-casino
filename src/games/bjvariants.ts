// 블랙잭 변형의 기본 전략 (무한 덱 근사). 스패니시 21과 프리 벳.
// 일반 블랙잭과 다른 점만 따로 계산한다:
//   스패니시 21: 10이 빠진 덱(10 값 카드 비율 3/12), 플레이어 21은 언제나 이긴다. 보너스는 결정에 넣지 않는다(영향이 작다).
//   프리 벳: 딜러 22는 살아 있는 손을 모두 푸시, 하드 9~11 더블은 공짜(이기면 +2, 지면 -1), 10이 아닌 페어 스플릿은 공짜.
import type { BjRules, StrategyTables } from './blackjack';

const VALS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

function add(t: number, soft: boolean, v: number): [number, boolean] {
  if (v === 11) {
    if (t + 11 <= 21) return [t + 11, true];
    const nt = t + 1;
    return nt > 21 && soft ? [nt - 10, false] : [nt, soft];
  }
  const nt = t + v;
  return nt > 21 && soft ? [nt - 10, false] : [nt, soft];
}

/** 딜러 최종 분포 [17, 18, 19, 20, 21, 22, 23 이상] */
export function dealerDist7(u: number, rules: BjRules, PV: (v: number) => number): number[] {
  const memo = new Map<string, number[]>();
  const play = (t: number, soft: boolean): number[] => {
    const key = t + (soft ? 's' : 'h'); const m = memo.get(key); if (m) return m;
    let res = [0, 0, 0, 0, 0, 0, 0];
    if (t > 22) res[6] = 1;
    else if (t === 22) res[5] = 1;
    else if (t >= 18 || (t === 17 && (!soft || !rules.hitSoft17))) res[t - 17] = 1;
    else for (const v of VALS) { const [nt, ns] = add(t, soft, v); const r = play(nt, ns); for (let i = 0; i < 7; i++) res[i] += PV(v) * r[i]; }
    memo.set(key, res); return res;
  };
  const res = [0, 0, 0, 0, 0, 0, 0]; let norm = 0;
  for (const v of VALS) {
    if (rules.peek && ((u === 11 && v === 10) || (u === 10 && v === 11))) continue;
    norm += PV(v);
    const [t, s] = add(u, u === 11, v);
    const r = play(t, s); for (let i = 0; i < 7; i++) res[i] += PV(v) * r[i];
  }
  return res.map(x => x / norm);
}

interface Out { ev: number; pw: number; }

export function buildVariantStrategy(rules: BjRules): StrategyTables {
  const sp = rules.variant === 'spanish21', fb = rules.variant === 'freebet';
  const PV = sp ? (v: number) => (v === 10 ? 3 / 12 : 1 / 12) : (v: number) => (v === 10 ? 4 / 13 : 1 / 13);
  const dd: Record<number, number[]> = {};
  for (const u of VALS) dd[u] = dealerDist7(u, rules, PV);
  /** 스탠드했을 때 이길·질 확률 */
  const stand = (u: number, t: number): { w: number; l: number } => {
    if (t > 21) return { w: 0, l: 1 };
    if (sp && t === 21) return { w: 1, l: 0 };
    const d = dd[u];
    const bust = fb ? d[6] : d[5] + d[6];
    let w = bust, l = 0;
    for (let i = 0; i < 5; i++) { const dt = 17 + i; if (dt < t) w += d[i]; else if (dt > t) l += d[i]; }
    if (t < 17) { w = bust; l = 1 - bust - (fb ? d[5] : 0); }
    return { w, l };
  };
  const memo = new Map<string, Out>();
  /** 스탠드와 히트 중 기대값이 큰 쪽으로 치고, 그때의 승리 확률도 함께 */
  const play = (u: number, t: number, soft: boolean): Out => {
    if (t > 21) return { ev: -1, pw: 0 };
    const k = `${u}|${t}|${soft}`; const m = memo.get(k); if (m) return m;
    const s = stand(u, t); let best: Out = { ev: s.w - s.l, pw: s.w };
    if (t < 21) {
      let ev = 0, pw = 0;
      for (const v of VALS) { const [nt, ns] = add(t, soft, v); const o = play(u, nt, ns); ev += PV(v) * o.ev; pw += PV(v) * o.pw; }
      if (ev > best.ev) best = { ev, pw };
    }
    memo.set(k, best); return best;
  };
  const hitEv = (u: number, t: number, soft: boolean) => { let e = 0; for (const v of VALS) { const [nt, ns] = add(t, soft, v); e += PV(v) * play(u, nt, ns).ev; } return e; };
  const isFreeDouble = (t: number, soft: boolean) => fb && !soft && t >= 9 && t <= 11;
  const dblEv = (u: number, t: number, soft: boolean) => {
    let e = 0;
    for (const v of VALS) { const [nt] = add(t, soft, v); const s = stand(u, nt); e += PV(v) * (isFreeDouble(t, soft) ? 2 * s.w - s.l : 2 * (s.w - s.l)); }
    return e;
  };
  /** 스플릿한 한 손: 기대값과 승리 확률 */
  const oneSplitHand = (u: number, x: number): Out => {
    let ev = 0, pw = 0;
    for (const v of VALS) {
      const [t, s] = add(x, x === 11, v);
      if (x === 11 && !rules.hitSplitAces) { const st = stand(u, t); ev += PV(v) * (st.w - st.l); pw += PV(v) * st.w; continue; }
      let o = play(u, t, s);
      if (rules.das) { const d = dblEv(u, t, s); if (d > o.ev) { let w = 0; for (const c of VALS) { const [nt] = add(t, s, c); w += PV(c) * stand(u, nt).w; } o = { ev: d, pw: w }; } }
      ev += PV(v) * o.ev; pw += PV(v) * o.pw;
    }
    return { ev, pw };
  };
  return {
    rules,
    ev: (u, t, soft, a) => a === 'stand' ? (() => { const s = stand(u, t); return s.w - s.l; })() : a === 'hit' ? hitEv(u, t, soft) : dblEv(u, t, soft),
    splitEv: (u, x) => {
      const o = oneSplitHand(u, x);
      // 프리 벳의 공짜 스플릿: 둘째 손은 하우스 돈이라 이기면 +1, 지면 0
      return fb && x !== 10 ? o.ev + o.pw : 2 * o.ev;
    },
  };
}
