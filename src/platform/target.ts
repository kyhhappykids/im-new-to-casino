/**
 * 어떤 빌드인지. 빌드 도구가 esbuild의 `define`으로 정한다 (전작과 같은 방식).
 *   steam  — 스팀 데스크톱 앱
 *   mobile — 앱스토어: 종료·전체 화면 버튼 없음
 *   web    — 개발과 테스트
 * 이번 작품에는 라스트 핸드가 없으므로 빌드별 그림 차이는 없다.
 */
declare const __TARGET__: string | undefined;
export type Target = 'steam' | 'mobile' | 'web';
export const TARGET: Target = (typeof __TARGET__ !== 'undefined' ? __TARGET__ : 'web') as Target;
export const isMobile = TARGET === 'mobile';
/** iOS WebKit은 Ogg를 믿을 수 없어 모바일은 AAC(.m4a) */
export const AUDIO = isMobile ? 'm4a' : 'ogg';
