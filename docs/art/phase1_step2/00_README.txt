카지노 처음인데요! — 그림 키트 1단계 2차: 배경 20장 + 스탠딩 76장
================================================================

인물 시트 32장 검수 결과 (사용자 확인 반영)
--------------------------------------------
전체 32장 / 오류 3 / 같은 유형 의심 14 / 통과 15
배경 투명 처리는 깨끗하다(가장자리 반투명 2~4%, 떠다니는 점 없음).

오류 (확정)
  02_nina/sheet_A.png    오른쪽 손 클로즈업: 손가락이 꼬여 고리 모양
  10_wei/sheet_A.png     주먹: 엄지가 검지 위를 가로질러 덮음 (사용자 확정)
  20_daniel/sheet_A.png  주먹: 엄지가 새끼손가락 쪽에 다섯 번째 마디처럼 붙음 (사용자 확정)

같은 유형 의심 (주먹 바깥쪽에 다섯 번째 마디 같은 혹)
  03_sal 08_dave 09_teddy 11_victor 12_helen 13_robert 14_dusty 15_joy
  19_elliot 22_santiago 23_bridget 24_hassan 26_theodore 29_oscar 30_richard
  (낮음) 18_amara 펼친 손, 28_sydney 주먹의 손톱 위치

처리 방법
  시트를 다시 그리지 않는다. 손 클로즈업은 참조로만 쓰이는데, 오류가 손 칸에만 있고
  얼굴·의상·체형은 모두 맞기 때문이다. 대신 이번 키트의 스탠딩 프롬프트 76개 전부에
  "시트의 손 클로즈업은 무시, 손가락 다섯, 엄지는 손 안쪽"을 넣었다.
  스탠딩이 오면 손만 따로 잘라 다시 검수한다(주먹의 엄지 방향을 첫 번째 항목으로).

디자인 문제 (인체 오류는 아님)
  10_wei와 12_helen이 거의 같은 얼굴이다(검은 단발, 남색·회색 정장).
  헬렌은 6부, 웨이는 5부에 나와 1단계에는 영향 없음. 2단계 전에 웨이 시트를 아래 프롬프트로 다시 그린다.

다시 그릴 것 (1단계 진행을 막지 않음)
  1) 02_nina/sheet_A.png — 니나는 스탠딩이 가장 많아(16장) 시트를 다시 뽑아 두면 좋다. 막히지는 않는다:
     2D anime cel-shaded illustration, clean confident line art, flat colors with simple 2-tone shading, no gradients, no gloss, no 3D render, bright modern anime style matching the 'I'm New to Hold'em Poker!' series, adult body proportions, warm casino lighting, accents burgundy #63031B, ochre gold #F7B04D, cream #FCE8CB, felt green #1E5E3A. Italian-American white woman, dark brown hair in a low bun, sharp hazel eyes, small gold hoop earrings, street-smart casino owner, age 27, wearing charcoal blazer, black turtleneck, tailored black slacks, small silver lantern brooch, ankle boots. character reference sheet, front view, side view, back view, full body, 4 facial expressions (neutral, smile, surprised, serious), hand close-ups showing exactly two hands: one open palm facing up with five fingers and one closed fist, color palette swatches, plain light gray background.

  2) 10_wei/sheet_A.png — 얼굴이 헬렌과 겹치고 주먹도 틀려서, 2단계 전에 다시 그린다:
     2D anime cel-shaded illustration, clean confident line art, flat colors with simple 2-tone shading, no gradients, no gloss, no 3D render, bright modern anime style matching the 'I'm New to Hold'em Poker!' series, adult body proportions, warm casino lighting, accents burgundy #63031B, ochre gold #F7B04D, cream #FCE8CB, felt green #1E5E3A. Chinese-American woman, long straight black hair in a high sleek ponytail, soft round face, warm smile lines, age 35, wearing deep jade-green mandarin-collar jacket with gold piping, black tailored trousers, small jade pendant, low block heels. character reference sheet, front view, side view, back view, full body, 4 facial expressions (neutral, smile, surprised, serious), hand close-ups, color palette swatches, plain light gray background.

이번 키트
---------
  배경    20장  기존 17장 중 3장 수정 + 새로 3장
  스탠딩  76장  1단계 등장인물 64장 + 엑스트라 10명(+로티·니나 캐주얼 포함)

순서
  1. 배경 20장 (인물 없음).
  2. 스탠딩: 인물마다 image_list.csv의 reference 열에 적힌 시트를 참조 이미지로 붙여서 그린다.
     로티 8장 → 니나 8장 → 나머지. 한 인물의 표정은 한 번에 이어서 뽑아야 얼굴이 흔들리지 않는다.
     엑스트라 10명은 시트가 없다: 각자 처음 뽑은 neutral 한 장을 다음 장의 참조로 쓴다.
  3. 다 되면 zip으로 보낸다. 파일 이름은 신경 쓰지 않아도 된다.

대본에 맞춰 바뀐 배경
  lantern_pit      붉은 카펫에 작은 금색 등불 무늬, 딜러 쪽을 막는 로프 (1장 "피트 안으로 걷지 마")
  lantern_cage     케이지 위 큰 벽시계, 숫자 없이 눈금만 (1장 "카지노엔 시계가 없다"는 오해를 바로잡는 장면)
  lantern_exterior 간판 전구 두 개가 꺼져 있음 (프롤로그 마지막에 다시 켜지는 장면, 켜진 상태는 코드로 처리)
새로 넣은 배경
  lantern_exterior_day  1장 아침
  fremont_street_day    3장 낮 산책 앞부분
  gaming_control        1장 직원 등록(지문) 사무실. 국기·문장·글자 없음

모든 그림에 지킬 것 (그대로)
  전원 21세 이상, 성인 체형, 노출 없음. 실제 카지노·제조사 이름과 로고 없음.
  간판·표지판·카드·명찰에 글자 없음 (글자는 코드로 얹는다).
  스탠딩은 1024x1536, 순백 배경, 바닥 그림자 없음, 약간 왼쪽을 보는 정면.
