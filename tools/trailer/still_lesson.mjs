import { open, btns, click } from './lib.mjs';
const { b, p } = await open({ rng: 3 });
await click(p, /^Academy$/); await p.waitForTimeout(800);
await click(p, /^Free Odds/); await p.waitForTimeout(1000);
await click(p, /Start the test/); await p.waitForTimeout(1200);
await click(p, /You must make a line bet/); await p.waitForTimeout(1500);
await p.screenshot({ path: 'still_lesson.jpg', quality: 92, type: 'jpeg' });
await b.close();
