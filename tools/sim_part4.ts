// 4부 게임 시뮬레이션: 얼티밋 홀덤(간단 전략)과 파이고우 포커(하우스 웨이 대 하우스 웨이).
// npx tsx tools/sim_part4.ts [판 수]
import { Xoshiro128, shuffle } from '../src/core/rng';
import { playUth } from '../src/games/uth';
import { houseWay, newDeck53, settlePg } from '../src/games/paigow';

export function simUth(n: number, seed = 1) {
  const rng = new Xoshiro128(seed); const deck: number[] = []; for (let c = 0; c < 52; c++) deck.push(c);
  let sum = 0, sum2 = 0; const when: Record<string, number> = {};
  for (let i = 0; i < n; i++) { shuffle(deck, rng); const { r, when: w } = playUth(deck); sum += r.net; sum2 += r.net * r.net; when[w] = (when[w] ?? 0) + 1; }
  const m = sum / n; return { edge: -m, se: Math.sqrt(sum2 / n - m * m) / Math.sqrt(n), when };
}
export function simPaiGow(n: number, seed = 2) {
  const rng = new Xoshiro128(seed); const deck = newDeck53();
  let sum = 0, sum2 = 0, push = 0;
  for (let i = 0; i < n; i++) {
    shuffle(deck, rng);
    const r = settlePg(houseWay(deck.slice(0, 7)), houseWay(deck.slice(7, 14)), 1);
    sum += r.net; sum2 += r.net * r.net; if (r.result === 'push') push++;
  }
  const m = sum / n; return { edge: -m, se: Math.sqrt(sum2 / n - m * m) / Math.sqrt(n), push: push / n };
}
if (process.argv[1]?.endsWith('sim_part4.ts')) {
  const n = Number(process.argv[2] ?? 200000);
  let t = Date.now(); console.log('UTH', simUth(n), (Date.now() - t) / 1000, 's');
  t = Date.now(); console.log('Pai Gow', simPaiGow(n), (Date.now() - t) / 1000, 's');
}
