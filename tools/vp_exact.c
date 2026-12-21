// 비디오 포커 정확 환수율: 모든 시작 패 2,598,960개 × 잡기 32가지를 포함-배제로 계산한다.
// 사용법: vp_exact RF SF 4K FH FL ST 3K 2P JB   (1코인당 배당, 로열은 최대 베팅 기준 800)
//        vp_exact deuces NR 4D WR 5K SF 4K FH FL ST 3K   (듀스 와일드: 2 네 장이 와일드)
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
static double C[53][6];
static double *T[6];
static int pay[10];
static int eval5(const int *c) {
  int r[5], s[5];
  for (int i = 0; i < 5; i++) { r[i] = c[i] % 13; s[i] = c[i] / 13; }
  for (int i = 1; i < 5; i++) { int x = r[i], j = i - 1; while (j >= 0 && r[j] > x) { r[j + 1] = r[j]; j--; } r[j + 1] = x; }
  int flush = s[0] == s[1] && s[1] == s[2] && s[2] == s[3] && s[3] == s[4];
  int uniq = 1; for (int i = 1; i < 5; i++) if (r[i] != r[i - 1]) uniq++;
  int straight = uniq == 5 && (r[4] - r[0] == 4 || (r[0] == 0 && r[1] == 1 && r[2] == 2 && r[3] == 3 && r[4] == 12));
  if (straight && flush) return r[0] == 8 ? pay[0] : pay[1];
  int cnt[13] = {0}; for (int i = 0; i < 5; i++) cnt[r[i]]++;
  int g4 = 0, g3 = 0, g2 = 0, hiPair = 0;
  for (int k = 0; k < 13; k++) { if (cnt[k] == 4) g4++; if (cnt[k] == 3) g3++; if (cnt[k] == 2) { g2++; if (k >= 9) hiPair = 1; } }
  if (g4) return pay[2];
  if (g3 && g2) return pay[3];
  if (flush) return pay[4];
  if (straight) return pay[5];
  if (g3) return pay[6];
  if (g2 == 2) return pay[7];
  if (g2 == 1 && hiPair) return pay[8];
  return 0;
}
// 듀스 와일드: 순위 0(=2)이 와일드. pay[] 순서는 NR 4D WR 5K SF 4K FH FL ST 3K
static int deuces = 0;
static int eval_deuces(const int *c) {
  int w = 0, n = 0, r[5], s[5];
  for (int i = 0; i < 5; i++) { if (c[i] % 13 == 0) w++; else { r[n] = c[i] % 13; s[n] = c[i] / 13; n++; } }
  if (w == 4) return pay[1];
  int flush = 1; for (int i = 1; i < n; i++) if (s[i] != s[0]) flush = 0;
  int cnt[13] = {0}, m = 0, pairs = 0; for (int i = 0; i < n; i++) cnt[r[i]]++;
  for (int k = 0; k < 13; k++) { if (cnt[k] > m) m = cnt[k]; if (cnt[k] == 2) pairs++; }
  int distinct = (m <= 1);
  int lo = 13, hi = -1; for (int i = 0; i < n; i++) { if (r[i] < lo) lo = r[i]; if (r[i] > hi) hi = r[i]; }
  int span = distinct && (n == 0 || hi - lo <= 4);
  if (!span && distinct) { int lo2 = 13, hi2 = -1; for (int i = 0; i < n; i++) { int v = r[i] == 12 ? -1 : r[i]; if (v < lo2) lo2 = v; if (v > hi2) hi2 = v; } if (hi2 - lo2 <= 4) span = 1; }
  int royalRanks = 1; for (int i = 0; i < n; i++) if (r[i] < 8) royalRanks = 0;
  if (w == 0 && flush && distinct && royalRanks && n == 5) return pay[0];
  if (w > 0 && flush && distinct && royalRanks) return pay[2];
  if (m + w >= 5) return pay[3];
  if (flush && span) return pay[4];
  if (m + w >= 4) return pay[5];
  if ((w == 0 && m == 3 && pairs == 1) || (w == 1 && pairs == 2)) return pay[6];
  if (flush) return pay[7];
  if (span) return pay[8];
  if (m + w >= 3) return pay[9];
  return 0;
}
static long idx(const int *c, int k) { long x = 0; for (int i = 0; i < k; i++) x += (long)C[c[i]][i + 1]; return x; }
int main(int argc, char **argv) {
  if (argc == 12 && !strcmp(argv[1], "deuces")) { deuces = 1; for (int i = 0; i < 10; i++) pay[i] = atoi(argv[i + 2]); }
  else if (argc == 10) { for (int i = 0; i < 9; i++) pay[i] = atoi(argv[i + 1]); }
  else { fprintf(stderr, "args: RF SF 4K FH FL ST 3K 2P JB | deuces NR 4D WR 5K SF 4K FH FL ST 3K\n"); return 1; }
  for (int n = 0; n <= 52; n++) for (int k = 0; k <= 5; k++) C[n][k] = (k == 0) ? 1 : (n == 0 ? 0 : C[n - 1][k - 1] + C[n - 1][k]);
  for (int k = 0; k <= 5; k++) T[k] = calloc((size_t)C[52][k] + 1, sizeof(double));
  int h[5], sub[5];
  // 1단계: 최종 패마다 배당을 그 패의 모든 부분집합에 더한다
  for (h[0] = 0; h[0] < 52; h[0]++) for (h[1] = h[0] + 1; h[1] < 52; h[1]++) for (h[2] = h[1] + 1; h[2] < 52; h[2]++)
  for (h[3] = h[2] + 1; h[3] < 52; h[3]++) for (h[4] = h[3] + 1; h[4] < 52; h[4]++) {
    int p = deuces ? eval_deuces(h) : eval5(h); if (!p) continue;
    for (int m = 0; m < 32; m++) { int k = 0; for (int i = 0; i < 5; i++) if (m >> i & 1) sub[k++] = h[i]; T[k][idx(sub, k)] += p; }
  }
  // 2단계: 시작 패마다 32가지 잡기의 기대값, 그중 최대
  double total = 0; long hands = 0;
  for (h[0] = 0; h[0] < 52; h[0]++) for (h[1] = h[0] + 1; h[1] < 52; h[1]++) for (h[2] = h[1] + 1; h[2] < 52; h[2]++)
  for (h[3] = h[2] + 1; h[3] < 52; h[3]++) for (h[4] = h[3] + 1; h[4] < 52; h[4]++) {
    double val[32]; int pc[32];
    for (int m = 0; m < 32; m++) { int k = 0; for (int i = 0; i < 5; i++) if (m >> i & 1) sub[k++] = h[i]; val[m] = T[k][idx(sub, k)]; pc[m] = k; }
    double best = -1;
    for (int m = 0; m < 32; m++) {
      int D = 31 & ~m; double s = 0;
      for (int e = D;; e = (e - 1) & D) { s += (pc[e] & 1 ? -1 : 1) * val[m | e]; if (e == 0) break; }
      double ev = s / C[47][5 - pc[m]];
      if (ev > best) best = ev;
    }
    total += best; hands++;
  }
  printf("{\"hands\":%ld,\"return\":%.6f}\n", hands, total / hands);
  return 0;
}
