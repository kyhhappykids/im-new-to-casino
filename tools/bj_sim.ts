import { Xoshiro128 } from '../src/core/rng';
import { Shoe } from '../src/core/cards';
import { BjRules, LANTERN_RULES, SIX_FIVE_RULES, playRound } from '../src/games/blackjack';
import { basicStrategyDecider } from '../src/games/blackjackDecider';

export function simulate(rules: BjRules, rounds: number, seed = 1) {
  const rng = new Xoshiro128(seed);
  const shoe = new Shoe(rules.decks, rules.penetration, rng);
  const decide = basicStrategyDecider(rules);
  let sum = 0, sum2 = 0;
  for (let i = 0; i < rounds; i++) {
    if (shoe.needsShuffle) shoe.reshuffle();
    const { net } = playRound(shoe, rules, decide, 1);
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
}
