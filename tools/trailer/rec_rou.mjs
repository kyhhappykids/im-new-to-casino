import { open, btns, click, startRec, setRate, wait, center, chipXY } from './lib.mjs';
import fs from 'node:fs';
const R = 0.35, seed = +(process.argv[2] || 1);
const { b, p } = await open({ rng: seed });
await click(p, /Vegas free mode/); await p.waitForTimeout(600);
await click(p, /The Aurelian/); await p.waitForTimeout(600);
await click(p, /^Roulette/); await p.waitForTimeout(900);
await click(p, /Lay down \$1,000/); await p.waitForTimeout(3500);
await setRate(p, R);
const r = await startRec(p, 'raw/rou');
await wait(p, 500);
const c25 = await chipXY(p, '$25'); console.log('chip', c25);
await p.mouse.click(...c25); await wait(p, 400);
for (const n of ['17', '20', '33', '6']) { const xy = await center(p, n, { minX: 600 }); console.log(n, xy); if (xy) { await p.mouse.click(...xy); await wait(p, 380); } }
const red = await center(p, 'EVEN', { minX: 600 }); if (red) { await p.mouse.click(...red); await wait(p, 400); }
await wait(p, 500);
await click(p, /^Spin$/);
await wait(p, 12000);
await r.stop(); fs.writeFileSync('raw/rou/rate.txt', String(R));
await b.close();
