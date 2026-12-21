// 대본을 사람이 읽기 좋은 마크다운으로 뽑는다: npx tsx tools/script_md.ts > docs/script/prologue.md
import { NAMES, PROLOGUE } from '../src/story/prologue';
const out: string[] = ['# Prologue — Happy 21st', '', '원문(영어)과 한국어를 나란히 둔다. 게임 데이터는 `src/story/prologue.ts`. 이 파일은 `npx tsx tools/script_md.ts`로 다시 만든다.', ''];
PROLOGUE.forEach((l, i) => {
  if (l.bg) out.push('', `## ${l.bg}`, '');
  const who = l.who === 'narr' ? '' : `**${NAMES[l.who].en}**${l.face ? ` _(${l.face})_` : ''}: `;
  const whoKo = l.who === 'narr' ? '' : `**${NAMES[l.who].ko}**: `;
  out.push(`${i + 1}. ${who}${l.who === 'narr' ? `_${l.en}_` : l.en}`, `   ${whoKo}${l.who === 'narr' ? `_${l.ko}_` : l.ko}`);
  if (l.note) out.push(`   > **Nina’s note** ${l.note.en}`, `   > **니나의 주석** ${l.note.ko}`);
});
console.log(out.join('\n'));
