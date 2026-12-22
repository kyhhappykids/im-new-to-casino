import { describe, it, expect } from 'vitest';
import { TourneyTable, QUALIFIER, FINAL_TABLE, aiBet, lastBetAdvice, lastBetOk } from '../src/games/tournament';
import { Xoshiro128 as Rng } from '../src/core/rng';

describe('tournament coach and last-bet grading agree', () => {
  for (const [name, R] of [['qualifier', QUALIFIER], ['final', FINAL_TABLE], ['circuit', { ...FINAL_TABLE, advance: 3 }]] as const) {
    it(`${name}: the coach's last-hand bet always grades as right`, () => {
      const rng = new Rng(5); let checked = 0;
      for (let n = 0; n < 400; n++) {
        const styles = ['careful', 'steady', 'steady', 'bold', 'bold'] as const;
        const names: any[] = styles.map((s, k) => ({ name: 'r' + k, style: s })); names.splice(n % 6, 0, { name: 'me', human: true });
        const t = new TourneyTable(R, names, rng, n % 6); t.runAiBets(); let g = 0;
        while (t.phase !== 'over' && g++ < 10000) {
          if (t.phase === 'bet') { const i = t.bettor!;
            if (t.lastHand && t.players[i].human) { const a = lastBetAdvice(t, i); if (a.kind !== 'none') { expect(lastBetOk(t, i, a.bet), JSON.stringify(a)).toBe(true); checked++; } t.placeBet(a.kind === 'none' ? t.minBet(i) : a.bet); }
            else t.placeBet(t.players[i].human ? t.R.min : aiBet(t, i, rng)); }
          else if (t.phase === 'play') t.act(t.advice()); else if (t.phase === 'settled') t.next();
        }
      }
      expect(checked).toBeGreaterThan(300);
    });
  }
});
