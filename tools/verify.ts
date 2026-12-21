// 하우스 엣지 검증: 정확 계산(룰렛·크랩스·바카라·슬롯·비디오 포커)과 시뮬레이션(블랙잭)
import { execFileSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { houseEdge } from '../src/games/roulette';
import { exactEdges as crapsEdges } from '../src/games/craps';
import { exactEdges as bacEdges } from '../src/games/baccarat';
import { classicRtp, CLASSIC_BARS, videoRtp, LUCKY_LANTERN } from '../src/games/slots';
import { LANTERN_RULES, SIX_FIVE_RULES } from '../src/games/blackjack';
import { simulate } from './bj_sim';

type Row = { game: string; measured: number; se?: number; ref: number; refSrc: string; tol: number };
const rows: Row[] = [];
const WOO = 'Wizard of Odds';
const add = (game: string, measured: number, ref: number, refSrc: string, tol = 0.0005, se?: number) => rows.push({ game, measured, ref, refSrc, tol, se });

add('룰렛 싱글 제로 (레드)', houseEdge({ kind: 'red' }, 'single'), 0.0270, WOO);
add('룰렛 더블 제로 (스트레이트)', houseEdge({ kind: 'straight', n: 17 }, 'double'), 0.0526, WOO);
add('룰렛 트리플 제로 (레드)', houseEdge({ kind: 'red' }, 'triple'), 0.0769, 'Las Vegas Direct');
const c = crapsEdges();
add('크랩스 패스', c.pass, 0.0141, WOO); add('크랩스 돈 패스', c.dontPass, 0.0136, WOO);
add('크랩스 플레이스 6', c.place6, 0.0152, WOO); add('크랩스 필드 (12에 3배)', c.field3x, 0.0278, WOO);
add('크랩스 애니 세븐', c.any7, 0.1667, WOO); add('크랩스 하드 6', c.hard6, 0.0909, WOO); add('크랩스 빅 6', c.big6, 0.0909, WOO);
const b = bacEdges(8);
add('바카라 뱅커 (8덱)', b.banker, 0.0106, WOO); add('바카라 플레이어', b.player, 0.0124, WOO); add('바카라 타이 8:1', b.tie, 0.1436, WOO);
add('슬롯 클래식 3릴 $1 (목표 92.5%)', 1 - classicRtp(CLASSIC_BARS), 0.075, '설계 목표', 0.001);
add('슬롯 럭키 랜턴 페니 (목표 89.2%)', 1 - videoRtp(LUCKY_LANTERN).rtp, 0.108, '설계 목표', 0.002);
const vp = (args: number[]) => JSON.parse(execFileSync('tools/vp_exact', args.map(String)).toString()).return as number;
if (!existsSync('tools/vp_exact')) execFileSync('gcc', ['-O3', '-o', 'tools/vp_exact', 'tools/vp_exact.c']);
add('잭스 오어 베터 9/6', 1 - vp([800, 50, 25, 9, 6, 4, 3, 2, 1]), 0.0046, WOO);
add('잭스 오어 베터 8/5', 1 - vp([800, 50, 25, 8, 5, 4, 3, 2, 1]), 0.0270, 'DeucesCracked (97.30%)');
const n = Number(process.argv[2] ?? 20_000_000);
const s1 = simulate(LANTERN_RULES, n, 11);
add(`블랙잭 6덱 3:2 S17 DAS (${n / 1e6}M판)`, s1.edge, 0.0041, 'Squawka 정확 계산 0.41%', 2.5 * s1.se, s1.se);
const s2 = simulate(SIX_FIVE_RULES, n, 12);
add(`블랙잭 6덱 6:5 H17 DAS (${n / 1e6}M판)`, s2.edge, 0.0200, 'Scores&Stats 시뮬레이션 2.00%', 2.5 * s2.se, s2.se);

const pct = (x: number) => (x * 100).toFixed(3) + '%';
let fail = 0;
const lines = ['| 게임 | 측정 | 기준 | 차이 | 결과 | 기준 출처 |', '| --- | --- | --- | --- | --- | --- |'];
for (const r of rows) {
  const ok = Math.abs(r.measured - r.ref) <= r.tol + 0.00005; if (!ok) fail++;
  lines.push(`| ${r.game} | ${pct(r.measured)}${r.se ? ' ±' + pct(r.se) : ''} | ${pct(r.ref)} | ${((r.measured - r.ref) * 100).toFixed(3)}%p | ${ok ? '통과' : '실패'} | ${r.refSrc} |`);
}
const out = lines.join('\n');
console.log(out);
writeFileSync('VERIFY_REPORT.md', `# 하우스 엣지 검증 결과\n\n${new Date().toISOString()}\n\n${out}\n`);
process.exit(fail ? 1 : 0);
