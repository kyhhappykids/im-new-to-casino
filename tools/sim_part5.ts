// 5부 확인: 바카라 정확 계산, 드래곤 타이거, 시크보, 파이고우 타일 시뮬레이션.
import { Xoshiro128, shuffle } from '../src/core/rng';
import { exactEdges } from '../src/games/baccarat';
import { dtExact } from '../src/games/dragontiger';
import { sbEdge } from '../src/games/sicbo';
import { newTileSet, settleTiles, tileHouseWay } from '../src/games/paigowtiles';

const e = exactEdges(8); const pct = (x: number) => (x * 100).toFixed(3) + '%';
console.log('baccarat', { banker: pct(e.banker), player: pct(e.player), tie: pct(e.tie), ez: pct(e.ezBanker), dragon7: pct(e.dragon7), panda8: pct(e.panda8) });
const d = dtExact(8); console.log('dragon tiger', { main: pct(d.main), tie11: pct(d.tie), suited50: pct(d.suitedTie) });
for (const b of [{ kind: 'small' }, { kind: 'odd' }, { kind: 'anyTriple' }, { kind: 'triple', n: 5 }, { kind: 'double', n: 2 }, { kind: 'combo', a: 1, b: 2 }, { kind: 'single', n: 3 }, ...[4, 5, 6, 7, 8, 9, 10].map(n => ({ kind: 'total', n }))] as any[])
  console.log('sicbo', JSON.stringify(b), pct(sbEdge(b)));
const N = Number(process.argv[2] ?? 2e6); const rng = new Xoshiro128(7);
let sum = 0, push = 0, sumB = 0, pushB = 0, sq = 0;
for (let i = 0; i < N; i++) {
  const t = shuffle(newTileSet(), rng);
  const p = tileHouseWay(t.slice(0, 4)), h = tileHouseWay(t.slice(4, 8));
  const r = settleTiles(p, h, 1); sum += r.net; sq += r.net * r.net; if (r.result === 'push') push++;
  const rb = settleTiles(p, h, 1, true); sumB += rb.net; if (rb.result === 'push') pushB++;
}
const sd = Math.sqrt(sq / N - (sum / N) ** 2) / Math.sqrt(N);
console.log('pai gow tiles (house way vs house way)', { edge: pct(-sum / N), se: pct(sd), push: pct(push / N), asBankerVsDealer: pct(-sumB / N), pushB: pct(pushB / N) });
