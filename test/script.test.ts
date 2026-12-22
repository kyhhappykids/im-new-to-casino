// 대본이 그림 목록에 있는 배경·CG·스탠딩 표정만 쓰는지 확인한다.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { CHAPTERS, outfit, spriteId } from '../src/story';
import type { Line } from '../src/story';

function csvIds(path: string): string[] {
  return readFileSync(path, 'utf8').split('\n').slice(1).map(l => l.split(',')[0].replace(/^\uFEFF/, '')).filter(Boolean);
}
const ids = new Set([...csvIds('docs/art/phase1/image_list.csv'), ...csvIds('docs/art/phase1_step2/image_list.csv'), ...csvIds('docs/art/phase2/image_list.csv'), ...csvIds('docs/art/step3/image_list.csv'), ...csvIds('docs/art/phase3/image_list.csv'), ...csvIds('docs/art/phase4/image_list.csv'), ...csvIds('docs/art/phase5/image_list.csv'), ...csvIds('docs/art/phase6/image_list.csv'), ...csvIds('docs/art/phase7/image_list.csv'), ...csvIds('docs/art/phase8/image_list.csv')]);
const NUM: Record<string, string> = { lottie: '01_lottie', nina: '02_nina', sal: '03_sal', otis: '04_otis', dusty: '14_dusty', priya: '07_priya', oscar: '29_oscar', joy: '15_joy', teddy: '09_teddy', santiago: '22_santiago', hassan: '24_hassan', lucia: '16_lucia', bernie: '17_bernie', dave: '08_dave', marisol: '05_marisol', carmen: '06_carmen', victor: '11_victor', robert: '13_robert', sydney: '28_sydney', theodore: '26_theodore', bridget: '23_bridget', grace: '25_grace', wei: '10_wei', daniel: '20_daniel', mei: '21_mei', lau: '31_lau', helen: '12_helen', richard: '30_richard', amara: '18_amara', elliot: '19_elliot', alexin: '27_alex' };
/** 스탠딩 그림이 없는 사람: 엑스트라 그림이나 목소리만 */
const EXTRA: Record<string, string> = { grandma: 'EX-grandma_slots', cashier: 'EX-cage_clerk', pit: 'EX-pitboss', dealer: 'EX-dealer_f', buyer: '', agent: '', alex: '', driver: 'EX-limo_driver', narr: '' };

function all(lines: Line[]): Line[] { return lines.flatMap(l => [l, ...(l.choice ?? []).flatMap(c => all(c.then))]); }

describe('script uses only listed art', () => {
  for (const ch of CHAPTERS) it(ch.id, () => {
    for (const l of all(ch.lines)) {
      if (l.bg) expect(ids.has('BG-' + l.bg), `${ch.id} bg ${l.bg}`).toBe(true);
      if (l.cg) expect(ids.has(l.cg), `${ch.id} cg ${l.cg}`).toBe(true);
      if (l.face && !(l.who in EXTRA)) {
        const o = outfit(ch, l.who);
        const id = spriteId(NUM[l.who], l.who, o, l.face);
        expect(ids.has(id), `${ch.id} ${l.who} face ${l.face} (${id})`).toBe(true);
      }
      expect(!!l.en === !!l.ko, `${ch.id}: en/ko pair`).toBe(true);
    }
  });
});

describe('sound effects named in the script exist', () => {
  it('every sfx is a known sound', async () => {
    const src = (await import('node:fs')).readFileSync('src/ui/sound.ts', 'utf8');
    const known = new Set([...src.matchAll(/(\w+): \d/g)].map(m => m[1]));
    for (const ch of CHAPTERS) for (const l of ch.lines) {
      const all = [l, ...(l.choice ?? []).flatMap(c => c.then)];
      for (const x of all) if (x.sfx) expect(known.has(x.sfx), `${ch.id} ${x.sfx}`).toBe(true);
    }
  });
});
