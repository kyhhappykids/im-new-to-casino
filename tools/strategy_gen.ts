import { writeFileSync, mkdirSync } from 'node:fs';
import { buildStrategy, strategyChart, LANTERN_RULES, SIX_FIVE_RULES, BjRules } from '../src/games/blackjack';

const sets: Record<string, BjRules> = { lantern_3to2_s17_das: LANTERN_RULES, strip_6to5_h17_das: SIX_FIVE_RULES };
mkdirSync('rules/blackjack', { recursive: true });
for (const [name, r] of Object.entries(sets)) {
  const ch = strategyChart(buildStrategy(r));
  writeFileSync(`rules/blackjack/strategy_${name}.json`, JSON.stringify(ch, null, 1));
  const line = (label: string, row: string[]) => label.padEnd(6) + row.map(x => x.padStart(3)).join('');
  console.log(`\n== ${name} ==`);
  console.log(line('', ch.ups));
  for (const [t, row] of Object.entries(ch.hard)) console.log(line('H' + t, row));
  for (const [t, row] of Object.entries(ch.soft)) console.log(line('S' + t, row));
  for (const [p, row] of Object.entries(ch.pairs)) console.log(line(p + ',' + p, row));
}
