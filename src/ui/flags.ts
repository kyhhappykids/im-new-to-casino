// 이야기의 선택이 남기는 표시. 뒤의 대사와 코다가 읽는다 (브라우저 저장소 한 칸)
import { storage } from '../platform/storage';
const KEY = 'flags';
export type Flags = Record<string, string | number>;
export function loadFlags(): Flags { try { return JSON.parse(storage.getItem(KEY) ?? '{}') as Flags; } catch { return {}; } }
export function setFlag(k: string, v: string | number) { const f = loadFlags(); f[k] = v; try { storage.setItem(KEY, JSON.stringify(f)); } catch { /* 이번 실행만 */ } }
export function flag(k: string): string | number | undefined { return loadFlags()[k]; }
export function clearFlag(k: string) { const f = loadFlags(); delete f[k]; try { storage.setItem(KEY, JSON.stringify(f)); } catch { /* 이번 실행만 */ } }
