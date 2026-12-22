#!/usr/bin/env python3
"""8부 그림 목록과 키트: 알렉스 스탠딩 5, 배경 5, CG 10, 챕터 카드 9 = 29장.
python3 tools/art_kit_phase8.py  →  docs/art/phase8/image_list.csv (게임 목록) + docs/art/step9/ (그리는 사람용 키트)
납품은 WebP 또는 PNG. tools/art_intake.py가 WebP로 맞춘다.
"""
import csv, os, shutil
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P1 = {r['id']: r for r in csv.DictReader(open(os.path.join(ROOT, 'docs/art/phase1/image_list.csv'), encoding='utf-8-sig'))}
STYLE = P1['14_dusty-sheetA']['prompt'].split('#1E5E3A. ')[0] + '#1E5E3A. '
HANDS = ' Hands anatomically correct: five fingers each, thumb on the inner side of the hand; when a hand makes a fist, the thumb wraps across the front of the index and middle fingers.'
FACES = ' Every named character must match their attached reference sheet exactly: face, hair, outfit, colors, relative height. Ignore the hand close-ups on the sheets.'
CARDS = ' Cards lie flat on the felt; nobody touches the cards except the dealer, and only where described.'
BG = 'background art only, no people, wide establishing shot, 16:9, no readable text, no logos. '
S = lambda n, o='A': f'art/characters/{n}/sheet_{o}.png'
LOTTIE_C, LOTTIE_B = S('01_lottie', 'C'), S('01_lottie', 'B')

def desc(num):
    return P1[f'{num}-sheetA']['prompt'].split('#1E5E3A. ')[1].split('. character reference sheet')[0]

rows = []
def add(id_, cat, folder, ch, fn, size, refs, ko, prompt):
    rows.append(dict(id=id_, category=cat, folder=folder, chapter=ch, filename=fn, size=size, reference=' ; '.join(refs), desc_ko=ko, prompt=prompt))



LD = 'Lottie (young white American woman, honey-blonde hair in a neat low ponytail, green eyes, navy blazer, white blouse, black trousers, small silver lantern brooch)'
LB = 'Lottie (young white American woman, long wavy honey-blonde hair in a loose ponytail, green eyes, oversized vintage denim jacket, white t-shirt, black jeans)'
LE = 'Lottie (young white American woman, honey-blonde hair in a low updo with loose curls framing her face, green eyes, long-sleeved burgundy velvet midi dress, small gold lantern pendant)'
LOTTIE_D, LOTTIE_B, LOTTIE_E = S('01_lottie', 'D'), S('01_lottie', 'B'), S('01_lottie', 'E')
NINA = 'Nina (Italian-American woman, 27, dark brown hair in a low bun, hazel eyes, charcoal blazer, black turtleneck, small silver lantern brooch)'
VICTOR = 'Victor Crane (white man, 44, slicked dark hair with gray temples, tailored navy three-piece suit, gold pocket square)'
AMARA = 'Amara Okeke (Nigerian-American woman, 30, short natural hair, emerald green halter jumpsuit, gold hoop earrings)'
SYDNEY = 'Sydney Hartwell (white woman, 24, long platinum blonde straight hair, sunglasses on head, cream designer pantsuit)'
ROBERT = 'Robert Ashford (white man, 56, neat graying blond hair, charcoal suit, white shirt, no tie)'
ALEX = 'Alex Rivera (Hispanic young woman, 21, short wavy brown hair, big curious eyes, oversized college sweatshirt without text, leggings, sneakers)'
DUSTY = 'Dusty McCann (old white man, white handlebar mustache, cowboy hat, brown western suit, bolo tie)'
MEI = 'Mei Tan (Chinese-American woman, see sheet)'
PRIYA = 'Priya (young Indian-American woman dealer, see sheet, white dealer shirt and black vest)'
HELEN = 'Helen Park (Korean-American woman investigator, see sheet)'

for fc in ['neutral', 'smile', 'surprised', 'serious', 'excited']:
    extra = ', both fists raised by her shoulders in excitement, mouth open in a happy shout' if fc == 'excited' else ''
    arms = '' if fc == 'excited' else ' Arms relaxed at the sides.'
    add(f'27_alex-A-{fc}', '스탠딩', 'standing', '67', f'art/characters/27_alex/stand_A_{fc}.png', '1024x1536', [S('27_alex')], f'알렉스 {fc}',
        STYLE + desc('27_alex') + f', {fc} expression{extra}. full body standing sprite, facing slightly left, plain pure white background, even lighting, no ground shadow. Use the attached reference sheet; match face, hair, outfit, colors and height exactly, but ignore its hand close-ups.' + HANDS + arms)

BGS = [
    ('lantern_rooftop', 64, '실버 랜턴 옥상', 'the flat rooftop of a small vintage casino on Fremont Street at night: gravel roof, an old air-conditioning unit, two folding chairs and a cooler, the back of a huge glowing silver lantern sign rising from the roof edge (no letters), the arched LED canopy of Fremont Street glowing beside it, downtown hotel towers and the distant Strip lights on the horizon.'),
    ('jade_pavilion', 70, '제이드 파빌리온 (아우렐리안 바카라 살롱)', 'an intimate private baccarat salon in a luxury Strip resort: jade-green silk wall panels with gold lattice, a single kidney-shaped baccarat table with green felt and a gold rail, a dealer shoe, a tall chair at each seat, a velvet rope at the entrance, a towel attendant cart with rolled warm towels, a small jade lantern on a pedestal, soft gold light. No readable text.'),
    ('boardwalk_morning', 72, '애틀랜틱시티 보드워크 아침', 'the Atlantic City Boardwalk on a cold gray morning: wide wooden boardwalk planks, a railing and the gray Atlantic ocean with white waves on the right, a few seagulls, a closed salt water taffy shop with blank sign, and an elegant fictional casino hotel tower with art deco details and no name on it on the left.'),
    ('ashford_dining', 72, '애시퍼드 가족 식당', 'a private family dining room high in an old art deco casino hotel on the Atlantic coast at evening: a long dark wood table set for ten with white linen and candles, high-backed chairs, a portrait of an old man on the wall (painted, no recognizable person), tall windows showing the dark ocean and the Boardwalk lights below.'),
    ('ashford_floor', 72, '애시퍼드 그랜드 카지노 플로어', 'the gaming floor of a classic old Atlantic City casino at night: blackjack tables with green felt, warm gold chandeliers, a carpet with an ocean-wave pattern, rows of slot machines in the background, a large window wall showing the Boardwalk and night ocean, elegant but a little old-fashioned. No readable text, no logos.'),
]
for name, ch, ko, body in BGS:
    add(f'BG-{name}', '배경', 'backgrounds', str(ch), f'art/bg/{name}.png', '1920x1080', [], ko, STYLE + BG + body)

CGS = [
    ('CG-055', 64, '옥상에서', [LOTTIE_D, S('02_nina')], f'The flat rooftop of a small vintage casino on Fremont Street at night: {LD} and {NINA} sitting side by side on folding chairs, feet up on a cooler, sharing a bag of popcorn; behind them the back of a huge glowing silver lantern sign; Lottie has one hand resting on her blazer over the inside pocket; the Fremont Street LED canopy glowing beside them.'),
    ('CG-056', 65, '처음 온 사람들의 밤', [LOTTIE_D, S('14_dusty')], f'A small casino classroom at night: {LD} standing at a whiteboard covered with four blank lines and simple icons (a chip, a clock, a percent sign, an hourglass; no readable words or numbers), smiling at a diverse group of about fifteen first-timers of all ages sitting in chairs with blank white name tags; in the front row an older man in a fishing hat raising his hand; {DUSTY} leaning in the back doorway laughing.'),
    ('CG-057', 66, '수업 시작', [LOTTIE_D, S('14_dusty'), S('21_mei'), S('07_priya')], f'A wide view of a small casino floor turned into a classroom: on the left {DUSTY} holding a long craps stick at a craps table, teaching three students; in the middle Mei Tan (see attached sheet) at a pai gow tiles table explaining tiles to two retired women; on the right Priya (see attached sheet, dealer uniform) dealing blackjack with all cards face up to four students; {LD} walking between the tables with a clipboard (blank).'),
    ('CG-058', 67, '레드 19', [LOTTIE_B, S('27_alex')], f'A small downtown roulette table at night: {ALEX} with both arms thrown up in a joyful scream as the ball rests in a red pocket of the wheel; {LB} beside her laughing with a hand on her shoulder; a paper napkin with handwritten lines (no readable words) tucked under a chip stack on the rail; a gray-haired pit boss in a suit smiling in the background; the dealer pointing at the winning number with an open palm.'),
    ('CG-059', 68, '서킷 파이널 3등', [LOTTIE_E, S('18_amara')], f'The final table of a blackjack tournament in a grand hotel ballroom under spotlights: {LE} standing up from her seat and laughing, shaking hands across the table with {AMARA} (both using their right hands); beside them an older silver-haired man in a gray suit holding a small gold trophy; a TV camera crane above; tournament chips on green felt.'),
    ('CG-060', 69, '라이선스 승인', [LOTTIE_D, S('02_nina'), S('12_helen')], f'A public state hearing room: five commissioners at a long curved wooden dais (two women, three men, diverse) each raising one hand to vote yes; at the counsel table {LD} standing very straight with tears of joy held back, {NINA} beside her gripping her arm; Helen Park (see attached sheet) standing at the side lectern with a slim folder, a small smile.'),
    ('CG-061', 70, '제이드 파빌리온의 냅킨', [LOTTIE_E, S('02_nina'), S('11_victor'), S('28_sydney')], f'A private jade-green baccarat salon: {LE} seated calmly at the baccarat table with a modest stack of chips, a folded paper napkin with handwritten lines (no readable words) under her water glass; the man next to her (middle-aged, open collar) dramatically squeezing a single card he holds bent in both hands; {NINA} standing behind Lottie with arms crossed; {VICTOR} at the velvet rope smiling; {SYDNEY} leaning in the doorway, watching with a small smirk. The dealer stands behind the shoe.'),
    ('CG-062', 71, '일어서기', [LOTTIE_E, S('11_victor')], f'A private jade-green baccarat salon seen from behind the table: {LE} walking away toward the gold-lit doorway, a few chips in her right hand, back straight, not looking back; her empty tall chair pushed in at the table, a napkin left folded on the felt in front of it; {VICTOR} standing beside the velvet rope watching her go with a complicated, almost respectful expression.'),
    ('CG-063', 72, '가족의 식탁', [LOTTIE_E, S('13_robert')], f'A private family dining room in an old art deco casino hotel at evening, ocean behind the tall windows: {LE} standing at the side of a long table, presenting four things laid on the white linen in front of her: a check (blank), a framed license certificate (blank), an old green cloth-bound ledger, and a neat stack of blank white name tags; {ROBERT} at the head of the table listening intently; an elegant mother (white woman, 50s, short honey-blonde bob, pearl earrings, navy dress); a very old grandfather with white hair and a cane, half smiling; a sharp-faced aunt (white woman, 50s, dark hair in a chignon, gray suit) with arms folded; two cousins in their twenties; a lawyer at the far end holding a black folder.'),
    ('CG-064', 72, '애시퍼드 그랜드의 한 판', [LOTTIE_E, S('13_robert')], f'The gaming floor of a classic Atlantic City casino at night: {LE} standing up from a blackjack table with a few chips in one hand, smiling, about to leave; the dealer (young Black woman, white shirt, black vest) smiling back with her hands flat on the felt; far in the background at the rail {ROBERT} watching her with his hands in his pockets and a proud smile; chandeliers and the night ocean through the window wall.'),
]
for cid, ch, ko, refs, body in CGS:
    add(cid, '이벤트 CG', 'cg', str(ch), f'art/cg/cg_{cid[3:]}_ch{ch}.png', '1920x1080', refs, ko, STYLE + '16:9 event illustration. ' + body + (FACES if refs else '') + HANDS + CARDS)

CC = [(64, 'Rooftop', 'the back of a glowing silver lantern sign against a night sky, a folding chair beside it'),
      (65, 'First-Timers’ Night', 'a row of blank white name tags and a marker pen on a classroom table under warm light'),
      (66, 'Class Is in Session', 'a whiteboard eraser and a pair of dice resting on green felt'),
      (67, 'Alex', 'a roulette ball resting in a red pocket, a paper napkin folded beside the wheel'),
      (68, 'Circuit Final', 'a small gold trophy beside a scattered stack of tournament chips under a spotlight'),
      (69, 'Invitation', 'three envelopes on a desk: cream with a gold border, white, and black with a jade-green wax seal'),
      (70, 'Jade Pavilion', 'a folded paper napkin under a water glass on jade-green baccarat felt'),
      (71, 'Walk Away', 'an empty tall chair pushed in at a baccarat table, gold light from a doorway'),
      (72, 'Casino Queen', 'a single casino chip standing on its edge on a wooden boardwalk plank at sunrise, ocean blurred behind')]
for n, t, scene in CC:
    add(f'CC-{n}', '챕터 카드', 'chapter_cards', str(n), f'art/chapters/ch{n}.png', '1920x1080', [], f'{n}장 {t}',
        STYLE + f'16:9 chapter title card, no text, no people faces, moody close-up of {scene}, strong negative space in the center for a title.')

os.makedirs(os.path.join(ROOT, 'docs/art/phase8'), exist_ok=True)
F = ['id', 'category', 'chapter', 'filename', 'size', 'reference', 'desc_ko', 'prompt']
with open(os.path.join(ROOT, 'docs/art/phase8/image_list.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.DictWriter(f, F, extrasaction='ignore'); w.writeheader(); w.writerows(rows)
OUT = os.path.join(ROOT, 'docs/art/step9')
if os.path.isdir(OUT): shutil.rmtree(OUT)
os.makedirs(OUT)
order = ['standing', 'backgrounds', 'cg', 'chapter_cards']
for i, folder in enumerate(order, 1):
    d = os.path.join(OUT, f'{i}_{folder}'); os.makedirs(d)
    with open(os.path.join(d, 'Prompts.txt'), 'w', encoding='utf-8') as f:
        for r in rows:
            if r['folder'] != folder: continue
            f.write(f"[{r['id']}] {r['desc_ko']}  →  {r['filename'].replace('.png', '.webp')}  ({r['size']})\n")
            if r['reference']: f.write(f"참조: {r['reference'].replace('.png', '.webp')}\n")
            f.write(r['prompt'] + '\n\n')
# 참조 시트를 키트에 넣는다 (스탠딩·CG가 쓰는 인물 전부)
refs = sorted({x.strip() for r in rows for x in r['reference'].split(';') if x.strip()})
rd = os.path.join(OUT, 'refs'); os.makedirs(rd)
for ref in refs:
    src = os.path.join(ROOT, ref.replace('.png', '.webp'))
    if os.path.exists(src): shutil.copy(src, os.path.join(rd, ref.split('/')[-2] + '_' + os.path.basename(src)))
with open(os.path.join(OUT, '0_README.txt'), 'w', encoding='utf-8') as f:
    f.write('카지노 처음인데요 — 9차 그림 키트 (8부 64~72장, 마지막 부), %d장\n\n' % len(rows))
    f.write('1_standing      알렉스 리베라 스탠딩 5 (기본 시트 그대로: 대학 스웨트셔츠, 레깅스, 운동화)\n')
    f.write('2_backgrounds   배경 5장 (랜턴 옥상, 제이드 파빌리온, 애틀랜틱시티 보드워크, 애시퍼드 가족 식당, 애시퍼드 그랜드 플로어)\n')
    f.write('3_cg            CG 10장 (CG-055 ~ CG-064). 로티 의상: D(남색 블레이저) 055·056·057·060, B(데님) 058, E(버건디 벨벳) 059·061·062·063·064\n')
    f.write('4_chapter_cards 챕터 카드 9장 (CC-64 ~ CC-72)\n')
    f.write('refs/           참조 시트 (프롬프트의 「참조」에 적힌 그림)\n\n')
    f.write('파일 이름: Prompts.txt의 화살표 뒤 이름 그대로. WebP로 보내면 된다 (PNG도 받는다).\n')
    f.write('스탠딩은 흰 배경 그대로 보내면 된다 (배경 지우기는 받는 쪽에서 한다).\n')
    f.write('손: 손가락 다섯 개, 엄지는 안쪽, 주먹이면 엄지가 검지·중지 앞을 감싼다. 악수는 둘 다 오른손.\n')
    f.write('카드: 딜러 말고는 아무도 카드에 손대지 않는다. 바카라 스퀴즈는 예외(그 손님이 자기 카드를 쥔다).\n')
    f.write('화이트보드·이름표·서류·수표·라이선스 증서·냅킨에는 읽을 수 있는 글자와 숫자를 넣지 않는다(선이나 빈칸으로).\n')
    f.write('실제 카지노 이름·로고는 넣지 않는다. 애시퍼드 그랜드는 가상의 보드워크 카지노다.\n')
with open(os.path.join(OUT, 'image_list.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.DictWriter(f, F, extrasaction='ignore'); w.writeheader(); w.writerows(rows)
print(len(rows), {k: sum(r['folder'] == k for r in rows) for k in order}, 'refs', len(os.listdir(rd)))
