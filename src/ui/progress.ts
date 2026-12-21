// 스토리 진행 저장: 끝낸 장, 통과한 레슨. 데스크톱은 파일, 브라우저는 localStorage (src/platform/storage.ts).
import { storage } from '../platform/storage';
export interface Progress { done: string[]; passed: string[]; }
export function loadProgress(): Progress {
  try { const p = JSON.parse(storage.getItem('story') ?? ''); if (Array.isArray(p.done)) return { done: p.done, passed: Array.isArray(p.passed) ? p.passed : [] }; } catch { /* new game */ }
  return { done: [], passed: [] };
}
export function saveProgress(p: Progress) { storage.setItem('story', JSON.stringify(p)); }
export function markLessonPassed(id: string) { const p = loadProgress(); if (!p.passed.includes(id)) { p.passed.push(id); saveProgress(p); } }
