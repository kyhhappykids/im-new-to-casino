import { describe, it, expect, vi } from 'vitest';
vi.mock('../src/ui/missions', () => ({}));
import { SCENES } from '../src/ui/scenedefs';

const run = (id: string, pick: (opts: { fx: Record<string, number>; foul?: unknown }[]) => number) => {
  const d = SCENES[id]; const m: Record<string, number> = Object.fromEntries(d.meters.map(x => [x.key, x.start]));
  for (const b of d.beats) { const o = b.options[pick(b.options)]; if (o.foul) return { ok: false }; for (const [k, v] of Object.entries(o.fx)) m[k] += v; }
  return d.judge(m);
};
const sum = (o: { fx: Record<string, number> }) => Object.values(o.fx).reduce((a, b) => a + b, 0);
describe('scene missions', () => {
  for (const id of Object.keys(SCENES)) {
    it(`${id}: the best path passes, the worst fails, every line is bilingual`, () => {
      expect(run(id, os => os.map(sum).indexOf(Math.max(...os.filter(o => !o.foul).map(sum)))).ok).toBe(true);
      expect(run(id, os => os.map(sum).indexOf(Math.min(...os.map(sum)))).ok).toBe(false);
      for (const b of SCENES[id].beats) { expect(b.text.en.length).toBeGreaterThan(20); expect(b.text.ko.length).toBeGreaterThan(10); expect(b.options.length).toBeGreaterThanOrEqual(3);
        for (const o of b.options) { expect(o.label.ko.length).toBeGreaterThan(2); if (!o.foul) expect(o.reply.ko.length).toBeGreaterThan(5); } }
    });
  }
});
