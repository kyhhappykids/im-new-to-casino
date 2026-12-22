import { TourneyTable, QUALIFIER, FINAL_TABLE, aiBet, lastBetOk } from '../src/games/tournament';
import { Xoshiro128 as Rng } from '../src/core/rng';
const setups: any = {
  qual: { R: QUALIFIER, need: 2, seat: 4, riv: ['steady','bold','bold','careful','steady'] },
  final: { R: FINAL_TABLE, need: 2, seat: 2, riv: ['steady','careful','bold','bold','steady'] },
  circuit: { R: FINAL_TABLE, need: 3, seat: 2, riv: ['steady','careful','careful','bold','steady'] },
};
const strats: any = {
  minbet: (t: TourneyTable, i: number, r: Rng) => t.R.min,
  maxbet: (t: TourneyTable, i: number, r: Rng) => t.maxBet(i),
  ai_smart: (t: TourneyTable, i: number, r: Rng) => aiBet(t, i, r),
  min_then_smart: (t: TourneyTable, i: number, r: Rng) => t.handsLeft > 3 ? t.R.min : aiBet(t, i, r),
  taught: (t: TourneyTable, i: number, r: Rng) => {
    if (t.handsLeft > 3) return t.R.min;
    const a = aiBet(t, i, r); if (!t.lastHand || lastBetOk(t, i, a)) return a;
    for (let b = t.minBet(i); b <= t.maxBet(i); b += t.R.min) if (lastBetOk(t, i, b)) return b;
    return t.maxBet(i);
  },
  allin_last_only: (t: TourneyTable, i: number, r: Rng) => t.lastHand ? t.maxBet(i) : t.R.min,
};
for (const [sn, S] of Object.entries<any>(setups)) for (const [name, st] of Object.entries<any>(strats)) {
  let pass = 0, adv = 0; const N = Number(process.argv[2] ?? 2000); const rng = new Rng(999);
  for (let n = 0; n < N; n++) {
    const names = S.riv.map((s: string, k: number) => ({ name: 'r' + k, style: s }));
    names.splice(S.seat, 0, { name: 'me', human: true });
    const t = new TourneyTable(S.R, names, rng, n % 6);
    t.runAiBets();
    let guard = 0; let graded = true;
    while (t.phase !== 'over' && guard++ < 10000) {
      if (t.phase === 'bet') { const i = t.bettor!; const b = st(t, i, rng); if (t.lastHand && t.players[i].human) graded = lastBetOk(t, i, b); t.placeBet(b); }
      else if (t.phase === 'play') { t.act(t.advice()); }
      else if (t.phase === 'settled') t.next();
    }
    const me = names.findIndex((x: any) => x.human);
    if (t.rankOf(me) <= S.need) { adv++; if (graded) pass++; }
  }
  console.log(sn.padEnd(8), name.padEnd(16), 'advance', (100 * adv / N).toFixed(1) + '%', 'pass', (100 * pass / N).toFixed(1) + '%');
}
