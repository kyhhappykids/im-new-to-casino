import { open, btns, click, startRec, setRate, wait } from './lib.mjs';
import fs from 'node:fs';
const R = 0.35, seed = +(process.argv[2] || 1);
const { b, p } = await open({ rng: seed });
await click(p, /Vegas free mode/); await p.waitForTimeout(600);
await click(p, /The Aurelian/); await p.waitForTimeout(600);
await click(p, /^Blackjack\s*3:2/); await p.waitForTimeout(900);
await click(p, /Lay down \$1,000/); await p.waitForTimeout(3500);
await setRate(p, R);
const r = await startRec(p, 'raw/bj');
await wait(p, 700);
await p.mouse.move(1068, 1008); await wait(p, 300);
await p.mouse.click(1068, 1008); await wait(p, 450);
await p.mouse.click(1068, 1008); await wait(p, 700);
await click(p, /^Deal$/);
for (let k = 0; k < 8; k++) {
  await wait(p, 1500);
  const t = await btns(p);
  if (!/Hit/.test(t)) break;
  const rec = await p.evaluate(() => (document.getElementById('stage').innerText.match(/Basic strategy says: (\w+)/) || [])[1]);
  console.log('coach', rec); await wait(p, 900);
  await click(p, new RegExp('^' + (rec || 'Stand')));
}
await wait(p, 3200);
await r.stop(); fs.writeFileSync('raw/bj/rate.txt', String(R));
await p.screenshot({ path: 'e_bjend.jpg' });
await b.close();
