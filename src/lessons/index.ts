import { INTRO_LESSONS } from './intro';
import { BJ_LESSONS } from './blackjack';
import { TABLE_LESSONS } from './tables';
import { PART3_LESSONS } from './part3';
import type { Lesson } from './types';
export const LESSONS: Lesson[] = [...INTRO_LESSONS, ...BJ_LESSONS, ...TABLE_LESSONS, ...PART3_LESSONS];
export const LESSON_BY_ID: Record<string, Lesson> = Object.fromEntries(LESSONS.map(l => [l.id, l]));
export * from './types';
export { HELPLINE } from './intro';
