// 토너먼트 마지막 판 몬테카를로용 결과표: 실제 엔진으로 여섯 자리가 같은 딜러를 상대한 결과(자리마다 베팅의 몇 배를 얻었나).
// 푸시, 블랙잭 3:2, 더블·스플릿까지 들어간다. 한 글자에 한 자리: (배수×2+8)번째 글자 'a'부터.
// npx tsx tools/gen_tourney_table.ts 24000 > src/games/tourney_outcomes.json
import { TourneyTable, QUALIFIER } from '../src/games/tournament';
import { Xoshiro128 } from '../src/core/rng';
const N = Number(process.argv[2] ?? 24000);
const rng = new Xoshiro128(20261223);
const names = [0, 1, 2, 3, 4, 5].map(k => ({ name: 'p' + k, style: 'steady' as const }));
const t = new TourneyTable({ ...QUALIFIER, hands: 1e9 }, names, rng, 0);
const rows: string[] = [];
for (let n = 0; n < N; n++) {
  if (t.phase === 'bet') t.runAiBets();
  while (t.phase === 'play') t.act(t.advice());
  rows.push(t.hands.map((hs, i) => { const m = hs.reduce((s, h) => s + (h.net ?? 0), 0) / t.bets[i]; const c = Math.max(0, Math.min(16, Math.round(m * 2 + 8))); return String.fromCharCode(97 + c); }).join(''));
  for (const p of t.players) p.chips = QUALIFIER.start;
  t.next();
}
process.stdout.write(JSON.stringify({ rows: rows.join('') }));
