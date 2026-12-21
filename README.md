# 카지노 처음인데요! (I'm New to the Casino!)

「포커 처음인데요!」의 시리즈 2편. 라스베이거스 카지노 게임 60종을 실제 규칙 그대로
배우는 비주얼 노벨이다. 실제 돈은 오가지 않는다.

- 기획: [docs/PLAN.md](docs/PLAN.md)
- 엔진 검증 결과: [VERIFY_REPORT.md](VERIFY_REPORT.md)

## 지금 들어 있는 것 (1차 엔진 v0.1)

| 폴더 | 내용 |
| --- | --- |
| `src/core` | 난수(xoshiro128**, 시드 재현), 카드·슈 |
| `src/games` | 블랙잭(기본 전략 계산 포함), 바카라, 크랩스, 룰렛 0/00/000, 잭스 오어 베터(최적 전략), 슬롯 2종 |
| `src/platform` | 저장, 빌드 대상 (전작에서 가져옴) |
| `rules/` | 카지노별 규칙 프리셋, 블랙잭 기본 전략표 |
| `tools/` | 하우스 엣지 검증, 비디오 포커 정확 계산(C), 전략표 생성 |
| `docs/art/phase1` | 1단계 그림 목록과 프롬프트 |

화면, 대본, 빌드·출시 도구는 전작(`im-new-to-poker`)에서 다음 단계에 옮겨 온다.

## 명령

```
npm install
npm test            # 단위 테스트
npm run typecheck
npm run verify      # 하우스 엣지 검증 (블랙잭 2천만 판, 약 40초)
npm run strategy    # 블랙잭 기본 전략표 출력
```
