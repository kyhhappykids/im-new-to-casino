// 대본을 사람이 읽기 좋은 마크다운으로 뽑는다: npm run script:md → docs/script/*.md
import { writeFileSync, mkdirSync } from 'node:fs';
import { CHAPTERS, NAMES } from '../src/story';
import type { Line } from '../src/story';

function lines(ls: Line[], out: string[], depth = 0) {
  const pad = '   '.repeat(depth);
  for (const l of ls) {
    if (l.bg || l.cg) out.push('', `${pad}*[${[l.bg && 'bg: ' + l.bg, l.cg && 'cg: ' + l.cg].filter(Boolean).join(' · ')}]*`, '');
    if (l.sign) out.push(`${pad}> 표지판: ${l.sign.join(' / ')}`);
    const who = l.who === 'narr' ? '' : `**${NAMES[l.who].en}**${l.face ? ` _(${l.face})_` : ''}: `;
    const whoKo = l.who === 'narr' ? '' : `**${NAMES[l.who].ko}**: `;
    if (l.en) out.push(`${pad}- ${who}${l.who === 'narr' ? `_${l.en}_` : l.en}`, `${pad}  ${whoKo}${l.who === 'narr' ? `_${l.ko}_` : l.ko}`);
    if (l.note) out.push(`${pad}  > **Nina’s note** ${l.note.en}`, `${pad}  > **니나의 주석** ${l.note.ko}`);
    for (const c of l.choice ?? []) {
      out.push(`${pad}  - 선택: **${c.text.en}** / ${c.text.ko}${c.ending ? ` → 배드 엔딩 \`${c.ending}\`` : ''}`);
      lines(c.then, out, depth + 2);
    }
  }
}
mkdirSync('docs/script', { recursive: true });
const parts = new Map<number, string[]>();
for (const ch of CHAPTERS) {
  const out = parts.get(ch.part) ?? ['# ' + (ch.part === 0 ? 'Prologue' : `Part ${ch.part}`), '', '원문(영어)과 한국어를 나란히 둔다. 게임 데이터는 `src/story/`. `npm run script:md`로 다시 만든다.'];
  out.push('', `## ${ch.part === 0 ? 'Prologue' : `Chapter ${(ch.part - 1) * 9 + ch.no}`} — ${ch.title.en} / ${ch.title.ko}`, '', `레슨: ${ch.lessons.join(', ') || '없음'} · 미션: ${ch.mission.ko}`);
  lines(ch.lines, out);
  parts.set(ch.part, out);
}
for (const [p, out] of parts) writeFileSync(`docs/script/${p === 0 ? 'prologue' : 'part' + p}.md`, out.join('\n') + '\n');
console.log('written', [...parts.keys()].map(p => (p === 0 ? 'prologue' : 'part' + p) + '.md').join(', '));
