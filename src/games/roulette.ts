import { Rng } from '../core/rng';

/** 칸: 1..36, 0, '00', '000' */
export type Pocket = number | '00' | '000';
export type WheelType = 'single' | 'double' | 'triple';

// 실제 휠 숫자 배치 (시계 방향). 숫자 칸은 빨강·검정이 번갈아 나온다 (test/engines.test.ts에서 확인).
// 출처: 위키백과 Roulette "wheel number sequence". 트리플 제로는 유럽식 순서에 0·000·00을 붙여 놓은 배치
// (freeroulettedoc.com, roulette.team 일치. 2016년 베네시안이 처음 들였다). 현지 사진 대조는 아직.
const SINGLE: Pocket[] = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
const DOUBLE: Pocket[] = [0,28,9,26,30,11,7,20,32,17,5,22,34,15,3,24,36,13,1,'00',27,10,25,29,12,8,19,31,18,6,21,33,16,4,23,35,14,2];
const TRIPLE: Pocket[] = [0,'000','00',...SINGLE.slice(1)];

export const WHEELS: Record<WheelType, Pocket[]> = { single: SINGLE, double: DOUBLE, triple: TRIPLE };
export const RED = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);

export type RouletteBet =
  | { kind: 'straight'; n: Pocket }
  | { kind: 'split'; nums: [number, number] }
  | { kind: 'street'; row: number }           // 1..12 (1-2-3, 4-5-6 ...)
  | { kind: 'corner'; nums: [number, number, number, number] }
  | { kind: 'sixline'; row: number }          // 1..11, row와 row+1
  | { kind: 'dozen'; d: 1 | 2 | 3 }
  | { kind: 'column'; c: 1 | 2 | 3 }
  | { kind: 'red' } | { kind: 'black' } | { kind: 'odd' } | { kind: 'even' }
  | { kind: 'low' } | { kind: 'high' }
  | { kind: 'basket' }                         // 0,00,1,2,3 (더블 제로 전용, 6:1)
  | { kind: 'firstFour' };                     // 0,1,2,3 (싱글 제로 전용, 8:1)

export interface Placed { bet: RouletteBet; amount: number; }

/** 이 베팅이 이기는 칸 목록과 배당(몇 대 1) */
export function coverage(b: RouletteBet): { wins: Pocket[]; payout: number } {
  const range = (a: number, z: number) => Array.from({ length: z - a + 1 }, (_, i) => a + i);
  switch (b.kind) {
    case 'straight': return { wins: [b.n], payout: 35 };
    case 'split': return { wins: b.nums, payout: 17 };
    case 'street': return { wins: range(b.row * 3 - 2, b.row * 3), payout: 11 };
    case 'corner': return { wins: b.nums, payout: 8 };
    case 'sixline': return { wins: range(b.row * 3 - 2, b.row * 3 + 3), payout: 5 };
    case 'dozen': return { wins: range(b.d * 12 - 11, b.d * 12), payout: 2 };
    case 'column': return { wins: range(1, 36).filter(n => (n - b.c) % 3 === 0), payout: 2 };
    case 'red': return { wins: range(1, 36).filter(n => RED.has(n)), payout: 1 };
    case 'black': return { wins: range(1, 36).filter(n => !RED.has(n)), payout: 1 };
    case 'odd': return { wins: range(1, 36).filter(n => n % 2 === 1), payout: 1 };
    case 'even': return { wins: range(1, 36).filter(n => n % 2 === 0), payout: 1 };
    case 'low': return { wins: range(1, 18), payout: 1 };
    case 'high': return { wins: range(19, 36), payout: 1 };
    case 'basket': return { wins: [0, '00', 1, 2, 3], payout: 6 };
    case 'firstFour': return { wins: [0, 1, 2, 3], payout: 8 };
  }
}

export function allowed(b: RouletteBet, wheel: WheelType): boolean {
  if (b.kind === 'basket') return wheel === 'double';
  if (b.kind === 'firstFour') return wheel === 'single';
  if (b.kind === 'straight') return WHEELS[wheel].includes(b.n);
  return true;
}

export function spin(wheel: WheelType, rng: Rng): Pocket {
  const w = WHEELS[wheel];
  return w[rng.int(w.length)];
}

/** 정산: 이긴 베팅은 원금 + 배당을 돌려받는다. 반환값 = 순손익 */
export function settle(bets: Placed[], result: Pocket): number {
  let net = 0;
  for (const { bet, amount } of bets) {
    const { wins, payout } = coverage(bet);
    net += wins.includes(result) ? amount * payout : -amount;
  }
  return net;
}

/** 정확한 하우스 엣지 (1단위 베팅당 기대 손실) */
export function houseEdge(b: RouletteBet, wheel: WheelType): number {
  const n = WHEELS[wheel].length;
  const { wins, payout } = coverage(b);
  const k = wins.filter(p => WHEELS[wheel].includes(p)).length;
  return -((k * payout - (n - k)) / n);
}
