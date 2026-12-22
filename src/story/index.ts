// 스토리 목록: 프롤로그 + 1부 + 2부. 장 카드(CC-00…)는 장이 시작할 때 화면이 띄운다.
import { Chapter } from './types';
import { PROLOGUE } from './prologue';
import { P1C1, P1C2, P1C3, ENDING_HOME } from './part1_a';
import { P1C4, P1C5, P1C6 } from './part1_b';
import { P1C7, P1C8, P1C9, ENDING_THE_HEARING } from './part1_c';
import { PART2, ENDING_PAST_POST } from './part2';
import { PART3 } from './part3';
import { PART4 } from './part4';
import { PART5 } from './part5';
import { ENDING_ASHFORD_MONEY, ENDING_CLOSED, PART6 } from './part6';
import { PART7, PART7_ENDINGS } from './part7';
import { ENDING_CASINO_QUEEN, ENDING_LICENSED_ON_PAPER, PART8, PART8_ENDINGS } from './part8';

export const P0: Chapter = {
  id: 'p0', part: 0, no: 0,
  title: { en: 'Happy 21st', ko: 'Happy 21st' },
  lessons: ['intro_id'],
  mission: { en: 'Read the prologue.', ko: '프롤로그 읽기.' },
  lines: PROLOGUE,
};
export const CHAPTERS: Chapter[] = [P0, P1C1, P1C2, P1C3, P1C4, P1C5, P1C6, P1C7, P1C8, P1C9, ...PART2, ...PART3, ...PART4, ...PART5, ...PART6, ...PART7, ...PART8];
export const ENDINGS = { [ENDING_HOME.id]: ENDING_HOME, [ENDING_THE_HEARING.id]: ENDING_THE_HEARING, [ENDING_PAST_POST.id]: ENDING_PAST_POST, [ENDING_CLOSED.id]: ENDING_CLOSED, [ENDING_ASHFORD_MONEY.id]: ENDING_ASHFORD_MONEY, ...Object.fromEntries([...PART7_ENDINGS, ...PART8_ENDINGS, ENDING_CASINO_QUEEN, ENDING_LICENSED_ON_PAPER].map(e => [e.id, e])) };
/** 의상: 로티는 프롤로그 드레스(A), 평소 캐주얼(B), 딜러 근무(C: 2부 오디션·첫 근무), 부총지배인(D: 6부 47장부터), 이브닝(E: 7부 56장부터). 니나는 일할 때 A */
export const DEALER_CHAPTERS = new Set(['p2c8', 'p2c9', 'p4c1', 'p4c2', 'p4c3', 'p4c4', 'p4c5', 'p4c6', 'p4c8', 'p5c2', 'p5c3', 'p5c4', 'p5c5', 'p5c6', 'p5c7', 'p5c8']);
export type Outfit = 'A' | 'B' | 'C' | 'D' | 'E';
export function outfit(ch: Chapter, who: string): Outfit {
  if (who === 'lottie') return ch.part === 0 ? 'A' : DEALER_CHAPTERS.has(ch.id) ? 'C' : ch.part === 6 && ch.id !== 'p6c1' ? 'D' : ch.part === 7 ? (ch.id === 'p7c1' ? 'D' : 'E') : ch.part === 8 ? (['p8c5', 'p8c7', 'p8c8', 'p8c9'].includes(ch.id) ? 'E' : ch.id === 'p8c4' ? 'B' : 'D') : 'B';
  return 'A';
}
/** 스탠딩 그림 id. 로티·니나의 B·C 의상은 따로 id를 쓴다 */
export function spriteId(num: string, who: string, o: Outfit, face: string): string {
  return o !== 'A' && (who === 'lottie' || who === 'nina') ? `${who}-${o}-${face}` : `${num}-A-${face}`;
}
export * from './types';
