import { Xoshiro128 } from '../src/core/rng';
import { BjRules, FREEBET_RULES, LANTERN_RULES, makeShoe, POOL_RULES, SIX_FIVE_RULES, SPANISH21_RULES, playRound } from '../src/games/blackjack';
import { basicStrategyDecider } from '../src/games/blackjackDecider';

export function simulate(rules: BjRules, rounds: number, seed = 1, bet = 1) {
  const rng = new Xoshiro128(seed);
  const shoe = makeShoe(rules, rng);
  const decide = basicStrategyDecider(rules);
  let sum = 0, sum2 = 0;
  for (let i = 0; i < rounds; i++) {
    if (shoe.needsShuffle || rules.csm) shoe.reshuffle();
    const net = playRound(shoe, rules, decide, bet).net / bet;
    sum += net; sum2 += net * net;
  }
  const mean = sum / rounds; const sd = Math.sqrt(sum2 / rounds - mean * mean);
  return { edge: -mean, se: sd / Math.sqrt(rounds) };
}
if (process.argv[1]?.endsWith('bj_sim.ts')) {
  const n = Number(process.argv[2] ?? 2_000_000);
  const t = Date.now();
  console.log('3:2 S17 DAS 6D', simulate(LANTERN_RULES, n, 7), (Date.now() - t) / 1000, 's');
  console.log('6:5 H17 DAS 6D', simulate(SIX_FIVE_RULES, n, 8));
  console.log('pool 6:5 H17 CSM', simulate(POOL_RULES, n, 9));
  console.log('Spanish 21 H17', simulate(SPANISH21_RULES, n, 10, 10));
  console.log('Free Bet H17', simulate(FREEBET_RULES, n, 11));
}
