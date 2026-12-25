import { open, btns, click, startRec, setRate, wait } from './lib.mjs';
import fs from 'node:fs';
const R = 0.5;
const { b, p } = await open({ seed: false, rng: 2 });
await click(p, /Start the story/); await p.waitForTimeout(2500);
await p.mouse.click(960, 900); await p.waitForTimeout(1500); // line 1 (narration)
await setRate(p, R);
const r = await startRec(p, 'raw/story');
await wait(p, 300);
await p.mouse.click(960, 900); // line 2: Lottie
await wait(p, 4200);
await p.mouse.click(960, 900); // line 3
await wait(p, 1200); await p.mouse.click(960, 900); await wait(p, 300); await p.mouse.click(960, 900); // skip typing, go on
await wait(p, 300); await p.mouse.click(960, 900); await wait(p, 3600);
await r.stop(); fs.writeFileSync('raw/story/rate.txt', String(R));
await b.close();
