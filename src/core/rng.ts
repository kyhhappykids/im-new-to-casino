// 난수: 게임은 암호학적 시드, 시뮬레이션·재현은 고정 시드를 쓴다.
export interface Rng {
  /** [0,1) */
  next(): number;
  /** 0..n-1 균등 */
  int(n: number): number;
}

/** xoshiro128** — 빠르고 품질 좋은 32비트 생성기. 시드를 저장하면 한 판을 그대로 재현할 수 있다. */
export class Xoshiro128 implements Rng {
  private s = new Uint32Array(4);
  constructor(seed: number) {
    // splitmix32로 상태 초기화
    let x = seed >>> 0;
    for (let i = 0; i < 4; i++) {
      x = (x + 0x9e3779b9) >>> 0;
      let z = x;
      z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0;
      z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
      this.s[i] = (z ^ (z >>> 16)) >>> 0;
    }
  }
  nextU32(): number {
    const s = this.s;
    const result = Math.imul(rotl(Math.imul(s[1], 5) >>> 0, 7), 9) >>> 0;
    const t = (s[1] << 9) >>> 0;
    s[2] ^= s[0]; s[3] ^= s[1]; s[1] ^= s[2]; s[0] ^= s[3];
    s[2] ^= t; s[3] = rotl(s[3], 11);
    return result;
  }
  next(): number { return this.nextU32() / 4294967296; }
  int(n: number): number {
    // 거부 샘플링으로 치우침 제거
    const limit = 4294967296 - (4294967296 % n);
    let v: number;
    do { v = this.nextU32(); } while (v >= limit);
    return v % n;
  }
}
function rotl(x: number, k: number) { return ((x << k) | (x >>> (32 - k))) >>> 0; }

export function cryptoSeed(): number {
  const a = new Uint32Array(1);
  globalThis.crypto.getRandomValues(a);
  return a[0];
}

/** Fisher–Yates */
export function shuffle<T>(a: T[], rng: Rng): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}
