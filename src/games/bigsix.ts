import { Rng } from '../core/rng';

/**
 * 빅 식스(머니 휠). 표준 54칸: $1 24, $2 15, $5 7, $10 4, $20 2, 로고 2(각각 40 대 1).
 * 금액 칸에 걸면 그 숫자 대 1. 로고는 두 칸이 각각 다른 로고라, 하나에 걸면 그 칸만 맞는다.
 */
export type SixSpot = '1' | '2' | '5' | '10' | '20' | 'logoA' | 'logoB';
export const SIX_SLOTS: Record<SixSpot, number> = { '1': 24, '2': 15, '5': 7, '10': 4, '20': 2, logoA: 1, logoB: 1 };
export const SIX_PAYS: Record<SixSpot, number> = { '1': 1, '2': 2, '5': 5, '10': 10, '20': 20, logoA: 40, logoB: 40 };
export const SIX_TOTAL = 54;
/** 바퀴 위 칸 순서 (결정적). 실제 휠처럼 큰 금액이 고르게 흩어지게 놓는다 */
export const SIX_WHEEL: SixSpot[] = (() => {
  const rare: SixSpot[] = ['logoA', '5', '20', '10', '5', '10', '5', '20', '5', '10', '5', 'logoB', '5', '10', '5'];
  const common: SixSpot[] = [];
  for (let i = 0; i < 24; i++) common.push('1');
  for (let i = 0; i < 15; i++) common.splice(Math.round((i + 0.5) * 39 / 15) - 1 + i, 0, '2');
  const out: SixSpot[] = []; const step = 54 / rare.length; let r = 0;
  for (let i = 0; i < 54; i++) { if (r < rare.length && i >= Math.round(r * step)) out.push(rare[r++]); else out.push(common.shift()!); }
  return out;
})();
export function sixEdge(spot: SixSpot): number { const p = SIX_SLOTS[spot] / SIX_TOTAL; return 1 - p * (SIX_PAYS[spot] + 1); }
export function sixSpin(rng: Rng): number { return rng.int(SIX_TOTAL); }
