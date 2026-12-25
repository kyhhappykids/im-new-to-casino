import { open, btns, click, startRec, setRate, wait } from './lib.mjs';
import fs from 'node:fs';
const seed = +(process.argv[2] || 1), R = 0.35;
const { b, p } = await open({ rng: seed });
await click(p, /Vegas free mode/); await p.waitForTimeout(600);
await click(p, /Silver Lantern/); await p.waitForTimeout(600);
await click(p, /^Lucky Lantern/); await p.waitForTimeout(900);
await click(p, /Insert \$50/); await p.waitForTimeout(2000);
await setRate(p, R);
const r = await startRec(p, 'raw/slot');
await wait(p, 400);
for (let i = 0; i < 3; i++) { await click(p, /^Spin$/); await wait(p, 3800); const w = await p.evaluate(() => document.getElementById('stage').innerText.match(/WIN\s*(\d+)/)?.[1]); console.log('spin', i, 'win', w); }
await wait(p, 800);
await r.stop(); fs.writeFileSync('raw/slot/rate.txt', String(R));
await b.close();
