import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { CODAS } from '../src/ui/codas';

describe('codas', () => {
  it('every mission chapter has a bilingual coda', () => {
    const src = readFileSync('src/ui/missions.ts', 'utf8');
    const ids = [...src.matchAll(/\n  (p\dc\d): \(stage, back\)/g)].map(m => m[1]);
    expect(ids.length).toBeGreaterThan(60);
    for (const id of ids) { const c = CODAS[id]; expect(c, id).toBeTruthy(); const t = 'text' in c ? c.text : c; expect(t.en.length).toBeGreaterThan(10); expect(t.ko.length).toBeGreaterThan(5); }
  });
});
