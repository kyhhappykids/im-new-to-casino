#!/usr/bin/env python3
"""11차 그림 키트: 검수판에 표시한 그림 고치기 + 로티 청자켓(B 의상) 디테일 통일.
python3 tools/art_kit_step11.py <검수 결과 json>  →  docs/art/phase10/image_list.csv + docs/art/step11/ + ../art_kit_step11.zip

- 1_edit    : 지금 그림을 바탕으로 부분만 고친다 (구도·인물 그대로). base/ 의 지금 그림을 올리고 프롬프트대로 고친다
- 2_redraw  : 구도부터 다시 그린다. base/ 는 무엇이 문제였는지 보는 참고용
- marked/   : 검수판에서 빨간 선으로 표시한 곳과 메모
- refs/     : 인물 시트(로티 B 시트는 청자켓을 단순하게 고친 새 판), 게임 카드 앞면·뒷면
청자켓: 다른 의상과 같은 평면 셀 채색. 무늬·결·물빠짐·점선 스티치 없이 평평한 파랑 1단 + 그림자 1단 + 솔기 선만.
"""
import csv, glob, json, os, shutil, sys, zipfile
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P1 = {r['id']: r for p in glob.glob(os.path.join(ROOT, 'docs/art/*/image_list.csv')) for r in csv.DictReader(open(p, encoding='utf-8-sig'))}
STYLE = P1['14_dusty-sheetA']['prompt'].split('#1E5E3A. ')[0] + '#1E5E3A. '
HANDS = ' Hands anatomically correct: five fingers each (count them), thumb on the inner side of the hand and clearly visible; a right hand is a right hand; when a hand makes a fist, the thumb wraps across the front of the index and middle fingers.'
FACES = ' Every named character must match their attached reference sheet exactly: face, hair, outfit, colors, relative height. Ignore the hand close-ups on the sheets.'
NOTEXT = ' No readable text, letters or numbers except the card indices described. No real casino names or logos.'
DENIM = (' Lottie\'s oversized denim jacket is drawn in the same flat cel style and the same low level of detail as every other outfit in the game: '
         'one flat mid-blue fill plus one darker blue shadow tone, collar, two chest pocket flaps, front placket and seams as simple dark lines, small copper buttons. '
         'NO denim texture, no fabric grain, no speckles, no fading or whiskering, no dashed stitching lines, no wash pattern. Match the attached simplified sheet_B exactly.')
CARDS = (' Cards: real standard playing cards, all exactly the same size, white with rounded corners, correct pip layout for their rank (an eight has eight pips), '
         'indices in the top-left and bottom-right corners, red hearts and diamonds, black spades and clubs, face-down cards show the burgundy back from the attached card refs. '
         'Every card lies flat on the felt in correct perspective; nobody but the dealer touches the cards unless described.')
EDIT = ('EDIT the attached base image. Keep the composition, camera, background, lighting and every character exactly as they are, and change ONLY what is listed: ')
S = lambda n, o='A': f'art/characters/{n}/sheet_{o}.png'
LB = S('01_lottie', 'B')
CARD = lambda *cs: [f'cards/{c}.png' for c in cs] + ['cards/back.png']

# (그림 경로, 방식 edit|redraw, 참조, 한국어 메모, 영어 지시)
ITEMS = [
 ('art/cg/cg_004_ch0.webp', 'redraw', [S('01_lottie'), S('11_victor')], '로티 왼손: 엄지가 보이는 각도로',
  'The scene of the base image (Lottie signing the marker at the Aurelian high-limit roulette area, Victor and an older host behind). Lottie rests her chin on her LEFT hand: draw that hand from the side so the thumb is clearly visible under the jaw and the four fingers curl along the cheek.'),
 ('art/cg/cg_005_ch0.webp', 'edit', [S('01_lottie')], '드레스 치마가 너무 큼: 천을 줄이고 허벅지 뒤쪽이 보이게',
  'Lottie\'s champagne sequin dress: the skirt is far too long and voluminous. Shorten it to the same mid-thigh cocktail length as on her sheet A and remove the extra fabric pooled on the floor, so the backs of her thighs and her knees show as she sits on the floor hugging her knees.'),
 ('art/cg/cg_006_ch1.webp', 'redraw', [S('01_lottie'), S('02_nina', 'B')], '다리 각도 말이 안 됨, 캐리어에 앉는 자세도 불가능',
  'Dawn on Fremont Street under the canopy: Lottie (sequin cocktail dress, see sheet A) sits sideways on top of an upright hard-shell carry-on suitcase that stands on its wheels, both feet on the ground, knees together and bent at a natural 90 degrees, elbows on her knees, head hung; Nina (leather jacket outfit, sheet B) bends toward her holding out a paper coffee cup in her right hand and holding a second cup in her left. Correct sitting anatomy: hips on the suitcase top, thighs horizontal, shins vertical.'),
 ('art/cg/cg_007_ch2.webp', 'edit', [LB], '바닥의 금색 그릴 지우기 + 청자켓 단순화',
  'Remove the gold floor grate lying on the carpet at the left of the cage counter (marked in red) and continue the carpet pattern there.' + DENIM),
 ('art/cg/cg_009_ch4.webp', 'redraw', [LB, S('02_nina'), CARD('6c', '5d', '6s')][0:2] + CARD('6c', '5d', '6s'), '니나는 오른손으로 귓속말, 테이블을 짚는 손은 왼손',
  'The Silver Lantern blackjack table (base image): Lottie seated, thinking with her chin on her hand; Nina leans in behind her and whispers in her ear, cupping her mouth with her RIGHT hand, and steadies herself on the table rail with her LEFT hand; a friendly dealer at right. On the felt in front of Lottie: six of clubs and five of diamonds (eleven) and a red $10 chip; the dealer shows the six of spades face up and one card face down.' + DENIM + CARDS),
 ('art/cg/cg_010_ch5.webp', 'redraw', [LB] + CARD('8s', '8h', 'Tc'), '스페이드8 두 장 중복, 손이 너무 크고 오른손이 왼손으로 그려짐, 테이블이 끊김',
  'One continuous blackjack table seen from Lottie\'s seat, slightly above: Lottie (denim outfit) leans in, making a V sign with her LEFT hand and with her RIGHT hand slides a second stack of two chips next to her first bet; normal hand size. On the felt in front of her, the eight of spades and the eight of hearts split apart into two hands. Across the table the dealer\'s right hand rests near the shoe; the dealer shows the ten of clubs face up and one card face down. The table rail and felt are one unbroken curve.' + DENIM + CARDS),
 ('art/cg/cg_013_ch8.webp', 'edit', [LB] + CARD(), '탁자 위 카드 크기가 제각각',
  'On the small round side table, make all the playing cards the same size: one neat face-down deck with the burgundy back and two loose face-down cards of exactly the same size beside it.' + DENIM),
 ('art/cg/cg_014_ch8.webp', 'edit', [LB], '빛나는 효과 줄이기 + 옷 디테일 줄이기',
  'Remove the glowing light effects, bloom and lens glare (especially on the window and floor at left) so the shop is lit evenly and calmly; reduce the reflections on the floor and glass counter to soft matte reflections.' + DENIM),
 ('art/cg/cg_015_ch9.webp', 'edit', [LB], '옷 디테일 줄이기 (오른쪽 니나 옷 정도로)', 'Make Lottie\'s denim jacket as simple as Nina\'s blazer beside her.' + DENIM),
 ('art/cg/cg_017_ch10.webp', 'edit', [LB], '옷 디테일 줄이기', DENIM.strip()),
 ('art/cg/cg_020_ch16.webp', 'edit', [S('29_oscar')], '오스카가 주사위 든 손이 왼손으로 그려짐',
  'Oscar holds the two dice up to his eye with his RIGHT hand (the arm nearest the camera): redraw that hand as a correct right hand, thumb on the side toward the viewer, dice pinched between thumb and index and middle fingers. Keep his lucky-charm bracelet on the same wrist.' + DENIM),
 ('art/cg/cg_021_ch17.webp', 'edit', [S('02_nina')], '손가락이 붙어 있음',
  'Nina\'s hand at her chin (marked): separate the fingers clearly, five fingers, thumb under the chin.'),
 ('art/cg/cg_023_ch19.webp', 'edit', [LB] + CARD('Th', '7c', '9d', '9s', '6h'), '오른쪽 자리 카드가 그리다 맒',
  'Finish the cards on the felt: at the right player spot (marked) the nine of diamonds and nine of spades side by side, complete; at Lottie\'s spot the ten of hearts and seven of clubs; the dealer shows the six of hearts face up and one card face down. All cards the same size.' + DENIM + CARDS),
 ('art/cg/cg_024_ch20.webp', 'edit', [S('07_priya'), LB], '프리야 무릎 위 손 지우기',
  'Remove Priya\'s left hand resting on her knee (marked): her left hand goes into the front pocket of her maroon hoodie instead, so only the hoodie pocket and her jeans show there.' + DENIM),
 ('art/cg/cg_025_ch22.webp', 'edit', [S('08_dave'), LB], '로티 손이 뭉개짐',
  'Lottie\'s hand on the bar next to the laminated card (marked): redraw it as a clear relaxed hand, five fingers, resting flat. The laminated strategy card shows only colored blank cells.' + DENIM),
 ('art/cg/cg_026_ch23.webp', 'edit', [LB], '빙고 카드 방향이 거꾸로',
  'All the bingo cards in front of Lottie must face her: the colored header row along the edge FARTHEST from her and the number grid readable from her side (rotate every card 180 degrees). Use simple blank grids instead of numbers.' + DENIM),
 ('art/cg/cg_029_ch28.webp', 'edit', [S('23_bridget'), S('26_theodore')], '그림체가 다름: 그림체만 통일',
  'Redraw the marked people (the server at left with the tray, the swimmers by the pool, the woman in the sun hat at right) in exactly the same 2D anime cel style as Lottie and Theodore in the center: same line weight, flat colors, two-tone shading, no painterly or semi-realistic rendering.' + CARDS),
 ('art/cg/cg_030_ch29.webp', 'redraw', [S('01_lottie', 'C'), S('26_theodore')] + CARD('7d'), '스페인21 777 장면: 카드 배치가 말이 되게',
  'A Spanish 21 table at the Paradise: a retired schoolteacher from Ohio (white woman, 60s, gray curly hair, glasses, cardigan) gasps with both hands up; Theodore (stern pit boss) leans in behind her; Lottie (dealer uniform C) stands behind the table gesturing calmly; Priya at right. On the felt in front of the schoolteacher: three sevens of diamonds fanned slightly overlapping in a row, square to her betting circle; in front of Lottie, the dealer\'s upcard, also the seven of diamonds, and one face-down card; the chip tray between them.' + HANDS + CARDS),
 ('art/cg/cg_031_ch31.webp', 'redraw', [S('01_lottie', 'C')] + CARD('Jc', '5s', 'Qh', '7s', '3h', '2d', 'Ks'), '테이블이 공중에 뜬 것 같음: 바닥이 보이게',
  'An Ultimate Texas Hold\'em table seen from standing height, about 30 degrees down, so the carpeted casino floor, the table legs and the players\' chairs are clearly visible and the table sits on the floor: Lottie (dealer uniform C) behind the table; a loud man in a Hawaiian shirt at left clutching his head; a woman at right folding. On the felt: three community cards face up in the center (queen of hearts, seven of spades, three of hearts); the man\'s jack of clubs and five of spades; the woman\'s cards face down; ante and blind circles with chips.' + HANDS + CARDS),
 ('art/cg/cg_041_ch46.webp', 'edit', [LB], '장부를 짚는 손가락 이상',
  'Lottie\'s finger on the ledger (marked): a correct index finger pointing at a line, other fingers curled, thumb visible.' + DENIM),
 ('art/cg/cg_042_ch49.webp', 'edit', [S('01_lottie', 'D')], '의자를 잡은 손에 엄지가 있어야 함',
  'Lottie\'s hand on the chair back (marked): draw the thumb wrapping around the front of the chair back, five fingers.'),
 ('art/cg/cg_043_ch50.webp', 'edit', [], '술잔 든 손의 중지 이상',
  'The woman in red at the top left (marked): her hand holding the tipping glass has a correct middle finger; five fingers wrapped around the glass.'),
 ('art/cg/cg_045_ch53.webp', 'edit', [S('05_marisol'), S('14_dusty')], '손 오류 (쟁반 든 손, 박수 치는 손)',
  'Fix the marked hands: Marisol\'s hand holding the lemonade tray from below (five fingers, flat under the tray), and the clapping hands beside Dusty (two clear hands, palms together, five fingers each).'),
 ('art/cg/cg_048_ch57.webp', 'edit', [S('18_amara')], '칩을 만지는 아마라 손',
  'Amara\'s hand at her chips (marked): a correct right hand resting beside two neat chip stacks on her two betting spots, five fingers.' + CARDS),
 ('art/cg/cg_056_ch65.webp', 'redraw', [S('01_lottie', 'D'), S('14_dusty')], '테이블 배치와 구도가 이상함',
  'First-Timers\' Night classroom in a small casino: four blackjack tables arranged in two rows like school desks, all facing a whiteboard at the front right (whiteboard shows a chip icon, a clock, a percent sign and an hourglass with blank lines, no words); ten to twelve diverse first-time visitors sit on the player side of the tables facing the board, blank name tags; Lottie (navy blazer outfit D) stands at the whiteboard pointing at it; Dusty leans on the wall at the back. Camera from the back corner so we see the students\' backs and faces in three-quarter view and the tables in correct perspective.' + HANDS),
 ('art/cg/cg_058_ch67.webp', 'redraw', [LB, S('27_alex')], '알렉스 몸이 이상함, 엄지 필요, 차라리 가슴을 잡게, 로티 왼손도 이상',
  'A small downtown roulette table at night: Alex screams with joy, both hands clasped to her chest; Lottie (denim outfit) beside her laughing, her right hand on Alex\'s shoulder and her left hand resting on the table rail with the thumb visible; the ball rests in red nineteen; a smiling pit boss behind. One small chip stack on red.' + DENIM + HANDS),
 ('art/cg/cg_059_ch68.webp', 'edit', [S('01_lottie', 'E'), S('18_amara')] + CARD('Ts', 'Td', 'Kh', '5c', '6s'), '딜러 손가락 6개',
  'The dealer\'s hand at left (marked): five fingers. On the felt: Lottie\'s spot the ten of spades and ten of diamonds; the dealer\'s cards in a row: king of hearts, five of clubs, six of spades (twenty-one).' + CARDS),
 ('art/cg/cg_061_ch70.webp', 'edit', [S('11_victor'), S('01_lottie', 'E')], '가운데 남자가 빅터와 같은 사람처럼 보임',
  'The man squeezing the card at the center of the table must clearly be a stranger, not Victor: make him a heavyset East Asian businessman in his fifties with short gray hair, glasses and an open-collared white shirt, bending the corner of one card with both thumbs. Victor stays as he is, standing at the right.' + CARDS),
 ('art/cg/cg_063_ch72.webp', 'edit', [S('01_lottie', 'E')], '로티가 탁자 안으로 들어가 있음',
  'Lottie must stand beside the table, not inside it: move her so she stands at the near side of the table edge, her legs and dress in front of the tablecloth, leaning forward slightly to lay the documents on the table with her right hand.'),
 ('art/cg/cg_064_ch72.webp', 'edit', [S('01_lottie', 'E')], '딜러 손에 엄지가 없음',
  'The dealer\'s hand on the table (marked): draw the thumb; five fingers.'),
 ('art/cg/end_backed_off.webp', 'edit', [S('01_lottie', 'E')], '귀걸이 만지는 손가락 4개',
  'On the big monitor, Lottie\'s LEFT hand touching her left earring: five fingers, thumb visible.'),
 ('art/cg/end_casino_queen.webp', 'redraw', [S('01_lottie', 'D'), S('02_nina'), S('11_victor'), S('28_sydney')], '너무 AI 그림 같음: 인물을 오른쪽에 크게, 화면을 채우게',
  'True ending, joyful: a closer shot that fills the frame. From the right edge inward, large in the foreground: Lottie (navy blazer outfit D) in the doorway of the Silver Lantern, laughing, welcoming people with her left arm open; Nina right behind her shoulder; Victor holding a stack of blank name tags; Sydney arms crossed pretending to be bored but smiling. Left part of the frame: the line of first-time visitors and the glowing silver lantern sign above, Fremont Street canopy behind. Simple flat cel shading like the rest of the game, no glossy rendering, no bokeh.' + HANDS),
 ('art/cg/end_dealer_for_life.webp', 'redraw', [S('01_lottie', 'C')], '테이블을 현실적으로',
  'A dealer school classroom in a big Strip resort: real casino tables at correct size and perspective, each standing on the carpet on its base — three blackjack tables (kidney shape, padded rail, chip tray on the dealer side) and one roulette table with its wheel at one end; trainees in white shirts and black vests stand behind the tables practicing; Lottie (dealer uniform C) at the front table shows the class how to pay a bet by sliding a stack of chips with her right hand.' + HANDS + CARDS),
 ('art/cg/end_home.webp', 'redraw', [LB], '손이 반대, 서랍이 사선, 담요 지우고 가구 정리, 상황이 안 보임',
  'Lottie\'s bedroom in her family\'s Atlantic City house at dusk, window with the ocean and boardwalk lights: a simple room — a bed against the left wall with plain sheets (no blanket), a wooden desk against the right wall square to the room with a closed laptop. Lottie (denim outfit) sits on the edge of the bed facing the desk, leaning forward; with her RIGHT hand she has pulled open the top desk drawer straight out toward her, and she looks down at a small silver matchbook with a lantern on it (no text) lying in the drawer. Quiet, readable, nothing else on the floor.' + DENIM + HANDS),
 ('art/cg/end_hosts_pet.webp', 'redraw', [S('01_lottie', 'E'), S('11_victor')], '인물·소품 위치가 이상함',
  'The gold high-limit Gilded Room: Lottie (burgundy velvet dress E) sits at an empty blackjack table in the center facing the viewer, a champagne flute held by the stem in her right hand, a tall stack of chips on the felt in front of her inside her betting spot; Victor stands just behind her shoulder with one hand on the back of her chair; the dealer stands behind the table on the far side (not at another table); chandeliers and gold walls behind.' + HANDS + CARDS),
 ('art/cg/end_past_post.webp', 'redraw', [S('01_lottie', 'C')], '반사광 줄이고 차 형태가 이상함',
  'Night at the employee entrance behind the Silver Lantern: Lottie (dealer uniform C) by the steel door holding her blank work card in her right hand; two enforcement agents in dark windbreakers waiting calmly; at the right, a complete dark sedan seen from the side, whole car in frame with front and back wheels, a man in the back seat in shadow. Wet asphalt with only soft, dim reflections; no glare.' + HANDS),
 ('art/cg/end_the_hearing.webp', 'edit', [LB], '국선변호인 손가락 4개',
  'The public defender\'s hand turning the pages (marked): five fingers, thumb visible.' + DENIM),
 ('art/cg/end_the_heir.webp', 'edit', [S('01_lottie', 'D')], '손가락 이상, 여자가 어느 의자에 앉을지 모름',
  'Fix the dealer\'s hand at the right table (marked): five fingers on the chips. At the left table, the woman about to sit must have a clear empty chair pulled out in front of her; remove the extra chair overlapping her.'),
 ('art/chapters/ch08.webp', 'edit', [LB], '반사광 줄이기 (AI 같음)',
  'Reduce the glossy reflections and glare on the wet street and window glass to soft, matte, flat-colored reflections in the game\'s cel style; fewer sparkles and light streaks.' + DENIM),
 ('art/chapters/ch18.webp', 'edit', [], '딜러 손을 반대 손으로',
  'The dealer\'s hand reaching across the felt from the right must be a RIGHT hand seen from above (thumb on the side nearest the roulette wheel).'),
 ('art/characters/02_nina/sheet_B.webp', 'edit', [], '주먹 쥔 손의 엄지 모양 이상',
  'In the hand close-up at bottom right, the fist: the thumb wraps across the front of the index and middle fingers, correct size.'),
 ('art/characters/28_sydney/sheet_A.webp', 'edit', [], '주먹 쥔 손 이상',
  'In the hand close-up at bottom right, the fist with the ring: a correct closed fist, thumb wrapped across the front of the index and middle fingers, ring on the ring finger.'),
 ('art/cutin/lottie_bust.webp', 'edit', [LB] + CARD('Ks'), '날아가는 카드 이상',
  'The flying card (marked): a real playing card, the king of spades face up, normal proportions, tumbling toward the felt with a motion trail.' + DENIM),
 ('art/cutin/lottie_natural9.webp', 'edit', [LB] + CARD('9h'), '카드 든 손가락 4개',
  'Lottie holds up the nine of hearts (exactly nine pips in the correct layout) between her thumb and index and middle fingers: five fingers on the hand.' + DENIM),
]
# 표시는 없지만 청자켓이 나오는 그림: 자켓만 단순하게
DENIM_ONLY = ['art/cg/cg_008_ch3.webp', 'art/cg/cg_011_ch6.webp', 'art/cg/cg_012_ch7.webp', 'art/cg/cg_018_ch12.webp', 'art/cg/cg_019_ch14.webp',
              'art/cg/cg_027_ch24.webp', 'art/cg/cg_028_ch25.webp', 'art/cg/cg_034_ch36.webp', 'art/cg/cg_035_ch37.webp', 'art/cg/cg_040_ch45.webp',
              'art/chapters/ch01.webp', 'art/chapters/ch02.webp', 'art/chapters/ch03.webp', 'art/chapters/ch04.webp', 'art/chapters/ch05.webp',
              'art/chapters/ch06.webp', 'art/chapters/ch07.webp', 'art/cutin/lottie_blackjack.webp', 'art/cutin/lottie_hot_roll.webp',
              'art/cutin/lottie_jackpot.webp', 'art/cutin/lottie_roulette_hit.webp', 'art/cutin/lottie_royal.webp', 'art/cutin/lottie_seven_out.webp']
for f in DENIM_ONLY:
    ITEMS.append((f, 'edit', [LB], '청자켓 디테일만 단순하게', DENIM.strip()))

def ident(f):
    return os.path.basename(f)[:-5]

rows = []
for f, mode, refs, ko, body in ITEMS:
    size = '%dx%d' % Image.open(os.path.join(ROOT, f)).size
    pre = EDIT if mode == 'edit' else 'REDRAW from scratch, 16:9, using the base image only to see what went wrong. '
    if f.startswith('art/characters/'): pre = EDIT; size = size
    prompt = STYLE + pre + body + (FACES if any(r.startswith('art/') for r in refs) else '') + (HANDS if HANDS not in body else '') + (NOTEXT if 'cards' not in ' '.join(refs) else '')
    rows.append(dict(id='FIX-' + ident(f), category='수정' if mode == 'edit' else '다시 그리기', folder='1_edit' if mode == 'edit' else '2_redraw',
                     chapter='', filename=f.replace('.webp', '.png'), size=size, reference=' ; '.join(refs), desc_ko=ko, prompt=prompt, base=f))

OUT = os.path.join(ROOT, 'docs/art/step11')
if os.path.isdir(OUT): shutil.rmtree(OUT)
for d in ('1_edit', '2_redraw', 'base', 'marked', 'refs/cards'): os.makedirs(os.path.join(OUT, d))
# 검수판 표시를 겹친 그림
marks = {}
if len(sys.argv) > 1 and os.path.exists(sys.argv[1]):
    for d in json.load(open(sys.argv[1])): marks[d['id']] = d['data']
font = ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', 30)
for r in rows:
    f = r['base']; shutil.copy(os.path.join(ROOT, f), os.path.join(OUT, 'base', os.path.basename(f)))
    key = f.replace('art/', '', 1).rsplit('.', 1)[0].replace('/', '__')
    im = Image.open(os.path.join(ROOT, f)).convert('RGBA'); bg = Image.new('RGBA', im.size, (230, 222, 206, 255)); im = Image.alpha_composite(bg, im).convert('RGB')
    W, H = im.size; dr = ImageDraw.Draw(im)
    for sh in marks.get(key, {}).get('m', []):
        pts = [(x * W, y * H) for x, y in sh['p']]
        if sh['k'] == 'd': x, y = pts[0]; dr.ellipse([x - 30, y - 30, x + 30, y + 30], outline=(255, 0, 60), width=7)
        else: dr.line(pts, fill=(255, 0, 60), width=7)
    dr.rectangle([0, 0, W, 48], fill=(0, 0, 0)); dr.text((10, 6), r['desc_ko'], font=font, fill=(255, 230, 0))
    im.save(os.path.join(OUT, 'marked', ident(f) + '.jpg'), quality=85)
for folder in ('1_edit', '2_redraw'):
    with open(os.path.join(OUT, folder, 'Prompts.txt'), 'w', encoding='utf-8') as fp:
        for r in rows:
            if r['folder'] != folder: continue
            fp.write(f"[{r['id']}] {r['desc_ko']}  →  {r['base']}  ({r['size']})\n")
            fp.write(f"바탕 그림: base/{os.path.basename(r['base'])}   표시: marked/{ident(r['base'])}.jpg\n")
            if r['reference']:
                nice = ['refs/' + x if x.startswith('cards/') else 'refs/' + x.split('/')[-2] + '_' + os.path.basename(x).replace('.png', '.webp') for x in r['reference'].split(' ; ')]
                fp.write('참조: ' + ' ; '.join(nice))
            fp.write('\n' + r['prompt'] + '\n\n')
refs = sorted({x.strip() for r in rows for x in r['reference'].split(';') if x.strip()})
for ref in refs:
    if ref.startswith('cards/'):
        src = os.path.join('/tmp/k11', ref)
        if os.path.exists(src): shutil.copy(src, os.path.join(OUT, 'refs', ref))
        continue
    src = os.path.join(ROOT, ref.replace('.png', '.webp'))
    if os.path.exists(src): shutil.copy(src, os.path.join(OUT, 'refs', ref.split('/')[-2] + '_' + os.path.basename(src)))
n_edit = sum(r['folder'] == '1_edit' for r in rows); n_re = len(rows) - n_edit
with open(os.path.join(OUT, '0_README.txt'), 'w', encoding='utf-8') as fp:
    fp.write(f'카지노 처음인데요 — 11차 그림 키트 (검수 수정 + 청자켓 통일), {len(rows)}장\n\n')
    fp.write(f'1_edit    {n_edit}장: 지금 그림(base/)을 올리고 표시한 곳만 고친다. 구도·인물·배경은 그대로\n')
    fp.write(f'2_redraw  {n_re}장: 구도부터 다시 그린다. base/와 marked/는 무엇이 문제였는지 보는 참고용\n')
    fp.write('marked/   검수판에서 빨간 선으로 표시한 곳과 메모\n')
    fp.write('refs/     인물 시트. 01_lottie_sheet_B는 청자켓을 단순하게 고친 새 기준판이다\n')
    fp.write('refs/cards  게임의 실제 카드 앞면·뒷면. 프롬프트에 적힌 카드만 그 모양 그대로 쓴다\n\n')
    fp.write('청자켓: 다른 의상과 같은 평면 셀 채색. 평평한 파랑 + 그림자 한 단 + 솔기 선. 데님 결·얼룩·물빠짐·점선 스티치 없음.\n')
    fp.write('카드: 모두 같은 크기, 숫자에 맞는 무늬 개수, 펠트 위에 원근에 맞게 평평하게. 딜러 말고는 카드를 만지지 않는다(스퀴즈 장면 제외).\n')
    fp.write('손: 손가락 다섯 개, 엄지가 보이게, 오른손·왼손이 맞게. 주먹이면 엄지가 검지·중지 앞을 감싼다.\n')
    fp.write('파일 이름: 화살표 뒤 경로 그대로 (지금 그림을 덮어쓴다). WebP 또는 PNG.\n')
os.makedirs(os.path.join(ROOT, 'docs/art/phase10'), exist_ok=True)
F = ['id', 'category', 'chapter', 'filename', 'size', 'reference', 'desc_ko', 'prompt']
for p in (os.path.join(ROOT, 'docs/art/phase10/image_list.csv'), os.path.join(OUT, 'image_list.csv')):
    with open(p, 'w', encoding='utf-8-sig', newline='') as fp:
        w = csv.DictWriter(fp, F, extrasaction='ignore'); w.writeheader(); w.writerows(rows)
z = os.path.join(os.path.dirname(ROOT), 'art_kit_step11.zip')
with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as zf:
    for base, _, files in os.walk(OUT):
        for fn in files: p = os.path.join(base, fn); zf.write(p, os.path.relpath(p, os.path.dirname(OUT)))
print(len(rows), 'edit', n_edit, 'redraw', n_re, 'refs', len(refs), os.path.getsize(z) // 1024 // 1024, 'MB')
