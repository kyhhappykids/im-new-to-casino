/** 작은 DOM 도우미. 프레임워크 없이 화면 몇 개를 만든다 (전작 방식). */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
export const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, fast ? Math.min(ms, 5) : ms));
/** ?fast: 자동 시험에서 애니메이션을 건너뛴다 */
export const fast = typeof location !== 'undefined' && location.search.includes('fast');

/** 1280×720 무대를 창에 맞춘다 */
export function fitStage(stage: HTMLElement) {
  const fit = () => {
    const s = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    stage.style.transform = `scale(${s}) translate(-50%, -50%)`;
    stage.style.transformOrigin = '0 0';
    stage.style.left = '50%'; stage.style.top = '50%';
  };
  window.addEventListener('resize', fit); fit();
}
