import { open, btns, click, startRec, setRate, wait, center, chipXY } from './lib.mjs';
import fs from 'node:fs';
const seed = +(process.argv[2] || 1), probe = process.argv[3] === 'probe', R = probe ? 1 : 0.35;
const { b, p } = await open({ rng: seed });
await click(p, /Vegas free mode/); await p.waitForTimeout(600);
await click(p, /Golden Spur/); await p.waitForTimeout(600);
await click(p, /craps|Craps/); await p.waitForTimeout(900);
await click(p, /Lay down \$1,000/); await p.waitForTimeout(3500);
await setRate(p, R);
const r = probe ? null : await startRec(p, 'raw/craps');
await wait(p, 500);
await p.mouse.click(...(await chipXY(p, '$25'))); await wait(p, 400);
const pl = await center(p, 'PASS LINE'); await p.mouse.click(...pl); await wait(p, 800);
const say = () => p.evaluate(() => [...document.querySelectorAll('#stage .banner, #stage .toast, #stage .msg, #stage [class*=say]')].map(e => e.innerText).join(' / ').replace(/\s+/g, ' ').slice(0, 200));
await click(p, /^Roll$/); await wait(p, 4500);
console.log('roll1', await say());
await p.screenshot({ path: `e_cr${seed}.jpg` });
if (!probe) { await wait(p, 2500); await r.stop(); fs.writeFileSync('raw/craps/rate.txt', String(R)); }
await b.close();
