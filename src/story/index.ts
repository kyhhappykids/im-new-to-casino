// 스토리 목록: 프롤로그 + 1부 + 2부. 장 카드(CC-00…)는 장이 시작할 때 화면이 띄운다.
import { Chapter } from './types';
import { PROLOGUE } from './prologue';
import { P1C1, P1C2, P1C3 } from './part1_a';
import { P1C4, P1C5, P1C6 } from './part1_b';
import { P1C7, P1C8, P1C9, ENDING_THE_HEARING } from './part1_c';
import { PART2 } from './part2';

export const P0: Chapter = {
  id: 'p0', part: 0, no: 0,
  title: { en: 'Happy 21st', ko: 'Happy 21st' },
  lessons: ['intro_id'],
  mission: { en: 'Read the prologue.', ko: '프롤로그 읽기.' },
  lines: PROLOGUE,
};
export const CHAPTERS: Chapter[] = [P0, P1C1, P1C2, P1C3, P1C4, P1C5, P1C6, P1C7, P1C8, P1C9, ...PART2];
export const ENDINGS = { [ENDING_THE_HEARING.id]: ENDING_THE_HEARING };
/** 1부 의상: 프롤로그는 드레스(A), 1부는 캐주얼(B). 니나는 일할 때 A */
export function outfit(ch: Chapter, who: string): 'A' | 'B' {
  if (who === 'lottie') return ch.part === 0 ? 'A' : 'B';
  return 'A';
}
export * from './types';
