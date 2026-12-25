import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
export const DONE = ['p0', ...Array.from({length:8},(_,a)=>Array.from({length:9},(_,c)=>`p${a+1}c${c+1}`)).flat()];

const CLOCK = `(() => {
  const rp = performance.now.bind(performance);
  let baseReal = rp(), baseVirt = baseReal, R = 1;
  const vnow = () => baseVirt + (rp() - baseReal) * R;
  window.__setRate = (r) => { const v = vnow(); baseReal = rp(); baseVirt = v; R = r; };
  performance.now = vnow;
  const dn = Date.now.bind(Date); const d0 = dn(), p0 = rp();
  Date.now = () => d0 + (vnow() - p0);
  const st = window.setTimeout.bind(window), si = window.setInterval.bind(window);
  window.setTimeout = (fn, ms = 0, ...a) => st(fn, (+ms || 0) / R, ...a);
  window.setInterval = (fn, ms = 0, ...a) => si(fn, (+ms || 0) / R, ...a);
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (fn) => raf(() => fn(vnow()));
})();`;
export let RATE = 1;
export const wait = (p, ms) => p.waitForTimeout(ms / RATE);
export async function setRate(p, r) {
  RATE = r; await p.evaluate((x) => window.__setRate(x), r);
  const cdp = p.__cdp ?? (p.__cdp = await p.context().newCDPSession(p));
  await cdp.send('Animation.enable'); await cdp.send('Animation.setPlaybackRate', { playbackRate: r });
}
export async function open({ seed = true, free = 20000, url = 'http://localhost:8093/?lang=en', rng = 0 } = {}) {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox','--autoplay-policy=no-user-gesture-required'] });
  const p = await (await b.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.addInitScript(([seed, done, free]) => {
    if (sessionStorage.getItem('__i')) return; sessionStorage.setItem('__i','1');
    localStorage.clear();
    localStorage.setItem('lang', JSON.stringify('en'));
    if (seed) { localStorage.setItem('story', JSON.stringify({ done, passed: [], missions: [] }));
      localStorage.setItem('free', JSON.stringify({ cash: free, rule40: true, started: true })); }
  }, [seed, DONE, free]);
  if (rng) await p.addInitScript((sd) => { let x = sd >>> 0 || 1; const nx = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x; };
    crypto.getRandomValues = (a) => { for (let i = 0; i < a.length; i++) a[i] = a instanceof Uint8Array ? nx() & 255 : a instanceof Uint16Array ? nx() & 65535 : nx(); return a; };
    Math.random = () => nx() / 4294967296; }, rng);
  await p.addInitScript(CLOCK);
  await p.goto(url); await p.waitForTimeout(1200);
  return { b, p };
}
export const btns = async (p) => (await p.locator('#stage button:visible').allInnerTexts()).map(s=>s.replace(/\s+/g,' ').trim()).join(' | ');
export const click = async (p, re) => { const l = p.locator('#stage button:visible').filter({ hasText: re }).first(); await l.click(); };
import fs from 'node:fs';
export async function startRec(p, dir) {
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const cdp = await p.context().newCDPSession(p);
  const frames = []; let n = 0;
  cdp.on('Page.screencastFrame', (f) => {
    const name = `${String(n++).padStart(6,'0')}.jpg`;
    fs.writeFileSync(`${dir}/${name}`, Buffer.from(f.data, 'base64'));
    frames.push({ name, t: f.metadata.timestamp });
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
  return { stop: async () => { await cdp.send('Page.stopScreencast'); await new Promise(r=>setTimeout(r,300));
    fs.writeFileSync(`${dir}/meta.json`, JSON.stringify({ frames }));
    const span = frames.at(-1).t - frames[0].t; console.log(`frames ${frames.length} / ${span.toFixed(1)}s = ${(frames.length/span).toFixed(1)} fps`); } };
}
export async function center(p, text, { minY = 0, maxY = 2000, minX = 0, maxX = 4000 } = {}) {
  return p.evaluate(([text, minY, maxY, minX, maxX]) => {
    const els = [...document.querySelectorAll('#stage *')].filter(e => (e.children.length === 0 || e.tagName === 'BUTTON' || e.tagName === 'DIV') && (e.innerText || e.textContent || '').trim() === text);
    for (const e of els) { const r = e.getBoundingClientRect(); const x = r.x + r.width / 2, y = r.y + r.height / 2; if (r.width > 0 && y >= minY && y <= maxY && x >= minX && x <= maxX) return [x, y]; }
    return null;
  }, [text, minY, maxY, minX, maxX]);
}
export async function chipXY(p, label) {
  return p.evaluate((label) => { const e = [...document.querySelectorAll('.railchips > *')].find(e => e.innerText.startsWith(label + ' ')); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2 - 20]; }, label);
}
