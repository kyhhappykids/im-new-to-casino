#!/usr/bin/env python3
"""10차 그림 키트: 엔딩 CG 15, 카드 그림 12 (J·Q·K, 조커는 지금 벡터 그대로), 스토어 그림 4 = 31장.
python3 tools/art_kit_step10.py  →  docs/art/phase9/image_list.csv (게임 목록) + docs/art/step10/ (그리는 사람용 키트)
- 엔딩 CG는 엔딩 화면 뒤에 깔린다 (없으면 그 장의 마지막 배경).
- 카드 그림은 tools/court_cards.py가 assets/cards/card_*.svg 안의 그림만 바꿔 끼운다 (테두리·숫자·무늬는 코드).
- 스토어 그림에는 글자를 넣지 않는다. 제목 로고는 코드로 얹는다 (tools/store_capsules.py).
"""
import csv, os, shutil, zipfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P1 = {r['id']: r for r in csv.DictReader(open(os.path.join(ROOT, 'docs/art/phase1/image_list.csv'), encoding='utf-8-sig'))}
STYLE = P1['14_dusty-sheetA']['prompt'].split('#1E5E3A. ')[0] + '#1E5E3A. '
HANDS = ' Hands anatomically correct: five fingers each, thumb on the inner side of the hand; when a hand makes a fist, the thumb wraps across the front of the index and middle fingers.'
FACES = ' Every named character must match their attached reference sheet exactly: face, hair, outfit, colors, relative height. Ignore the hand close-ups on the sheets.'
CARDS = ' Cards lie flat on the felt; nobody touches the cards except the dealer, and only where described.'
NOTEXT = ' No readable text, letters or numbers anywhere (papers, screens, signs, badges and cards are blank or shown as simple lines). No real casino names or logos.'
S = lambda n, o='A': f'art/characters/{n}/sheet_{o}.png'
LA, LB, LC, LD_, LE_ = (S('01_lottie', o) for o in 'ABCDE')

LB_D = 'Lottie (young white American woman, long wavy honey-blonde hair in a loose ponytail, green eyes, oversized vintage denim jacket, white t-shirt, black jeans)'
LC_D = 'Lottie (young white American woman, honey-blonde hair in a neat low bun, green eyes, Silver Lantern dealer uniform: white long-sleeve shirt, burgundy vest, black bow tie, black trousers)'
LD_D = 'Lottie (young white American woman, honey-blonde hair in a neat low ponytail, green eyes, navy blazer, white blouse, black trousers, small silver lantern brooch)'
LE_D = 'Lottie (young white American woman, honey-blonde hair in a low updo with loose curls framing her face, green eyes, long-sleeved burgundy velvet midi dress, small gold lantern pendant)'
NINA = 'Nina (Italian-American woman, 27, dark brown hair in a low bun, hazel eyes, charcoal blazer, black turtleneck, small silver lantern brooch)'
VICTOR = 'Victor Crane (white man, 44, slicked dark hair with gray temples, tailored navy three-piece suit, gold pocket square)'
SYDNEY = 'Sydney Hartwell (white woman, 24, long platinum blonde straight hair, sunglasses on head, cream designer pantsuit)'
ROBERT = 'Robert Ashford (white man, 56, neat graying blond hair, charcoal suit, white shirt, no tie)'
HELEN = 'Helen Park (Korean-American woman, 45, shoulder-length black hair, gray pantsuit, white shirt)'
DUSTY = 'Dusty McCann (old white man, white handlebar mustache, cowboy hat, brown western suit, bolo tie)'

rows = []
def add(id_, cat, folder, ch, fn, size, refs, ko, prompt):
    rows.append(dict(id=id_, category=cat, folder=folder, chapter=ch, filename=fn, size=size, reference=' ; '.join(refs), desc_ko=ko, prompt=prompt))

# ── 1. 엔딩 CG 15 ── 엔딩 화면에서 글 뒤에 어둡게 깔린다: 인물은 화면 위쪽 절반에, 아래 1/3은 조용하게
ENDS = [
    ('home', 1, '노멀 — 집으로', [LB], f'Normal ending, quiet and bittersweet. A young woman\'s bedroom in an Atlantic City family house at dusk, a window with the gray ocean and boardwalk lights far below: {LB_D} sitting on the edge of her bed, one hand holding an open desk drawer, looking down at a small silver matchbook with a lantern on it (no text) resting inside; a laptop with a blank screen on the desk behind her.'),
    ('the_hearing', 8, '배드 — 법정', [LB], f'Bad ending, cold and somber. A plain county courtroom under flat fluorescent light: {LB_D} sitting at the defense table with her head lowered and both hands folded on the table, beside a tired middle-aged public defender in a rumpled brown suit flipping through a thick file of blank papers; the judge\'s bench empty and high in the background, a wooden rail behind them, a few people in the gallery.'),
    ('past_post', 18, '배드 — 패스트 포스트', [LC], f'Bad ending, tense, night. The employee entrance at the back of a small vintage casino, a steel door under one harsh yellow light, wet asphalt: {LC_D} standing just outside the door, holding her own blank work card in her right hand and staring at it; two state enforcement agents in dark windbreakers (no lettering) waiting for her, one man and one woman, calm and serious; in the background a dark sedan with a man in the back seat, face in shadow.'),
    ('closed', 48, '배드 — 폐업', [LD_, S('02_nina')], f'Bad ending, gray daylight. Fremont Street in Las Vegas on a Monday morning: a crane lowering a huge silver lantern sign (no letters) onto a flatbed truck in front of a small vintage casino with its doors chained shut; {NINA} standing on the sidewalk holding a single old light bulb in both hands, looking up; {LD_D} beside her with one hand on Nina\'s shoulder.'),
    ('ashford_money', 52, '배드 — 애시퍼드의 돈', [LD_, S('13_robert')], f'Bad ending, polished and hollow. A grand executive office high in an old art deco casino hotel on the Atlantic coast, tall windows over the ocean and boardwalk: {ROBERT} standing by the window with a satisfied look; {LD_D} standing at a big desk with perfect posture and a professional smile that does not reach her eyes, the silver lantern brooch gone from her blazer.'),
    ('hosts_pet', 56, '배드 — 호스트의 애완동물', [LE_, S('11_victor')], f'Bad ending, gilded and suffocating. A lavish high-limit room with gold walls and chandeliers: {LE_D} sitting at an empty blackjack table holding a champagne flute by its stem in her right hand, a tall stack of chips in front of her; {VICTOR} standing just behind her shoulder, smiling warmly, one hand resting on the back of her chair; a dealer waiting.' + CARDS),
    ('marker_again', 58, '배드 — 다시 마커', [S('12_helen')], f'Bad ending, quiet office at night. A state investigator\'s plain office with a desk lamp: {HELEN} sitting at her desk, closing a thick manila folder with both hands, expression disappointed; an open letter on official paper beside it (blank lines only); on the corner of the desk a large expensive bouquet of white flowers with a small blank card.'),
    ('backed_off', 60, '배드 — 퇴출', [LE_], f'Bad ending, dark and surveillance-cold. A casino surveillance room: a wall of monitors glowing blue, each showing an overhead view of casino tables; two men in dark suits watching from chairs, backs to us; the biggest monitor zoomed in on {LE_D} seated at a blackjack table, touching her left earring with her left hand.'),
    ('whale', 63, '배드 — 고래', [LE_], f'Bad ending, exhausted dawn. A private high-limit blackjack salon at five in the morning, empty except for her: {LE_D} alone at the table with her elbows on the felt and her face tired, a few chips left in front of her; a bored dealer standing across the table; a man folding towels by the wall; a tall window behind them where the sky over desert mountains is turning gray; her phone face up on the rail, lit with an incoming call (blank screen glow).' + CARDS),
    ('partners', 66, '노멀 — 동업자', [LD_, S('02_nina')], f'Normal ending, warm and ordinary. A small cluttered back office of a vintage downtown casino: {NINA} and {LD_D} shaking right hands across a wooden desk with an open ledger (blank lines) and two coffee mugs; both smiling, content; through the office window the modest casino floor with a few players.'),
    ('dealer_for_life', 69, '노멀 — 평생 딜러', [LC], f'Normal ending, bright and proud. A dealer school classroom in a big Strip resort: rows of practice blackjack and roulette tables with students in white shirts and black vests; {LC_D} at the front, showing the class how to pay a bet by sliding a stack of chips with her right hand, smiling; the students watching closely.'),
    ('one_more_shoe', 71, '배드 — 한 슈만 더', [LE_], f'Bad ending, devastating, four in the morning. A private jade-green baccarat salon with gold lattice walls: {LE_D} sitting slumped at the baccarat table with her face buried in both hands, no chips left in front of her; a crumpled paper napkin on the carpet under her chair (blank, no writing visible); the dealer shoe and an empty table; dim gold light.'),
    ('the_heir', 72, '노멀 — 상속자', [LD_], f'Normal ending, successful but wistful. The gaming floor of a classic old Atlantic City casino at night, warm gold chandeliers and an ocean-wave carpet: {LD_D} walking the pit as an executive, holding a tablet (blank screen) in her left hand; small blank price plates on the tables; in her right hand she holds a postcard of a downtown Las Vegas street, glancing at it.'),
    ('casino_queen', 72, '트루 — 카지노 퀸', [LD_, S('02_nina'), S('11_victor'), S('28_sydney')], f'True ending, joyful and triumphant, the brightest image of the game. Night on Fremont Street in Las Vegas, the huge silver lantern sign glowing gold above a small vintage casino: {LD_D} standing in the open doorway welcoming a long line of excited first-time visitors of all ages; {NINA} beside her laughing; {VICTOR} in the line of staff holding a stack of blank name tags; {SYDNEY} behind them pretending to be bored but smiling; the LED canopy overhead glowing.'),
    ('licensed_on_paper', 69, '노멀 — 서류 위의 면허', [LD_, S('02_nina')], f'Normal ending, thoughtful. A marble hallway outside a state hearing room, tall wooden doors behind: an older woman commissioner (white woman, 60s, gray bob, reading glasses, dark suit) has stopped {LD_D} and is speaking to her with a raised eyebrow, one hand holding a folder; Lottie listening, humbled; {NINA} a few steps behind reading a thick transcript (blank pages).'),
]
for eid, ch, ko, refs, body in ENDS:
    add(f'EN-{eid}', '엔딩 CG', 'endings', str(ch), f'art/cg/end_{eid}.png', '1920x1080', refs, ko,
        STYLE + '16:9 ending illustration; keep the characters in the upper two-thirds and the bottom third calm and simple (text is laid over it). ' + body + FACES + HANDS + NOTEXT)

# ── 2. 카드 그림 12 ── 아치 모양 창(가로 2 : 세로 3)에 잘려 들어간다. 머리는 위쪽, 허리 위까지
COURT = [
    ('Ks', '스페이드 킹 — 빅터', '11_victor', 'A', 'king of spades', 'black and navy'),
    ('Kh', '하트 킹 — 로버트 애시퍼드', '13_robert', 'A', 'king of hearts', 'burgundy red'),
    ('Kd', '다이아 킹 — 더스티', '14_dusty', 'A', 'king of diamonds', 'burgundy red'),
    ('Kc', '클럽 킹 — 라우', '31_lau', 'A', 'king of clubs', 'black and navy'),
    ('Qh', '하트 퀸 — 로티 (E 의상)', '01_lottie', 'E', 'queen of hearts', 'burgundy red'),
    ('Qs', '스페이드 퀸 — 시드니', '28_sydney', 'A', 'queen of spades', 'black and navy'),
    ('Qd', '다이아 퀸 — 아마라', '18_amara', 'A', 'queen of diamonds', 'burgundy red'),
    ('Qc', '클럽 퀸 — 니나', '02_nina', 'A', 'queen of clubs', 'black and navy'),
    ('Js', '스페이드 잭 — 엘리엇', '19_elliot', 'A', 'jack of spades', 'black and navy'),
    ('Jh', '하트 잭 — 테디', '09_teddy', 'A', 'jack of hearts', 'burgundy red'),
    ('Jd', '다이아 잭 — 다니엘', '20_daniel', 'A', 'jack of diamonds', 'burgundy red'),
    ('Jc', '클럽 잭 — 산티아고', '22_santiago', 'A', 'jack of clubs', 'black and navy'),
]
import glob
ALL = {r['id']: r for p in glob.glob(os.path.join(ROOT, 'docs/art/*/image_list.csv')) for r in csv.DictReader(open(p, encoding='utf-8-sig'))}
def sheet_desc(num, o):
    k = f'{num}-sheet{o}'
    return ALL[k]['prompt'].split('#1E5E3A. ')[1].split('. character reference sheet')[0].split('. Character reference sheet')[0]
for code, ko, num, o, role, col in COURT:
    who = sheet_desc(num, o)
    crown = {'K': 'a small simple gold crown', 'Q': 'a small simple gold tiara', 'J': 'a small gold feather pin on the collar'}.get(code[0], 'a jester\'s cap with four bells and a cheeky wink')
    add(f'CD-{code}', '카드 그림', 'cards', '-', f'art/cards/court_{code}.png', '1024x1536', [S(num, o)], ko,
        STYLE + f'playing card court figure for the {role}, portrait 2:3. Waist-up portrait of {who}, wearing {crown} as the only addition to their usual outfit, accent color {col}. Facing the viewer, head in the upper third and centered, shoulders filling the width, hands resting together at the bottom edge or out of frame. Plain flat cream background #F4E9D2, no frame, no border, no card corners, no suit symbols, no letters or numbers (those are added later).' + FACES + HANDS)

# ── 3. 스토어 그림 4 ── 글자 없이. 로고·제목은 코드로 얹는다
STORE = [
    ('ST-capsule', 'art/store/capsule_art.png', '3840x2160', [LA, S('02_nina')], '스토어 캡슐 (밝은 판)',
     f'Steam store capsule art 16:9, bright, inviting and fun, the game\'s main promotional image. Night in downtown Las Vegas inside a small vintage casino under a glowing silver lantern sign: Lottie (young white American woman, long wavy honey-blonde hair, bright green eyes, champagne-gold birthday cocktail dress, see sheet) leaning over a blackjack table with a delighted surprised smile, holding up a single casino chip between thumb and index finger of her right hand; {NINA} behind her with arms crossed and an amused smirk; chips, cards on the felt and warm lights. Characters on the right half; keep the LEFT 45% of the image simple (soft bokeh lights, felt) as empty space for the title logo.' + HANDS + CARDS),
    ('ST-vertical', 'art/store/vertical_art.png', '2000x3000', [LA, S('02_nina')], '세로 캡슐 (라이브러리)',
     f'Steam library capsule art, portrait 2:3, bright and inviting. Lottie (young white American woman, long wavy honey-blonde hair, bright green eyes, champagne-gold birthday cocktail dress, see sheet) standing in the middle of a small vintage downtown Las Vegas casino, looking up in wonder at a huge glowing silver lantern sign; {NINA} just behind her shoulder; chips and a roulette wheel glow in the foreground. Keep the TOP 25% simple (night sky and lantern glow) as space for the title logo.' + HANDS),
    ('ST-hero', 'art/store/hero_art.png', '3840x1240', [LA, S('02_nina'), S('11_victor'), S('14_dusty')], '라이브러리 히어로 (아주 넓은 판)',
     f'Steam library hero banner, ultra-wide 3.1:1. A panoramic night view of a glowing downtown Las Vegas street with a small vintage casino under a huge silver lantern sign in the center; Lottie (young white American woman, long wavy honey-blonde hair, champagne-gold cocktail dress, see sheet) and {NINA} small in the center doorway; {DUSTY} and {VICTOR} on either side at a distance; the LED canopy overhead. Nothing important in the left third or in the bottom 20%.' + HANDS),
    ('ST-icon', 'art/store/app_icon.png', '1024x1024', [], '앱 아이콘',
     'App icon 1:1, bold and readable at small sizes: a single burgundy and gold casino chip seen straight on, with a small glowing silver lantern in the center of the chip, on a deep felt green #1E5E3A background with a soft vignette. Flat cel-shaded style, thick clean outlines, no text, no letters, no transparency, no rounded corners (the platform rounds them).'),
]
for id_, fn, size, refs, ko, body in STORE:
    add(id_, '스토어', 'store', '-', fn, size, refs, ko, STYLE + body + (FACES if refs else '') + ' No text, no letters, no logo.')

os.makedirs(os.path.join(ROOT, 'docs/art/phase9'), exist_ok=True)
F = ['id', 'category', 'chapter', 'filename', 'size', 'reference', 'desc_ko', 'prompt']
with open(os.path.join(ROOT, 'docs/art/phase9/image_list.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.DictWriter(f, F, extrasaction='ignore'); w.writeheader(); w.writerows(rows)
OUT = os.path.join(ROOT, 'docs/art/step10')
if os.path.isdir(OUT): shutil.rmtree(OUT)
os.makedirs(OUT)
order = ['endings', 'cards', 'store']
for i, folder in enumerate(order, 1):
    d = os.path.join(OUT, f'{i}_{folder}'); os.makedirs(d)
    with open(os.path.join(d, 'Prompts.txt'), 'w', encoding='utf-8') as f:
        for r in rows:
            if r['folder'] != folder: continue
            out = r['filename'] if r['filename'].startswith('art/store/') else r['filename'].replace('.png', '.webp')
            f.write(f"[{r['id']}] {r['desc_ko']}  →  {out}  ({r['size']})\n")
            if r['reference']: f.write(f"참조: {r['reference'].replace('.png', '.webp')}\n")
            f.write(r['prompt'] + '\n\n')
refs = sorted({x.strip() for r in rows for x in r['reference'].split(';') if x.strip()})
rd = os.path.join(OUT, 'refs'); os.makedirs(rd)
for ref in refs:
    src = os.path.join(ROOT, ref.replace('.png', '.webp'))
    if os.path.exists(src): shutil.copy(src, os.path.join(rd, ref.split('/')[-2] + '_' + os.path.basename(src)))
with open(os.path.join(OUT, '0_README.txt'), 'w', encoding='utf-8') as f:
    f.write('카지노 처음인데요 — 10차 그림 키트 (엔딩·카드·스토어), %d장\n\n' % len(rows))
    f.write('1_endings  엔딩 CG 15장 (EN-…). 엔딩 화면에서 글 뒤에 어둡게 깔린다: 인물은 위쪽 2/3에, 아래 1/3은 단순하게\n')
    f.write('           로티 의상: B(데님) 집으로·법정, C(딜러) 패스트 포스트·평생 딜러, D(남색 블레이저) 폐업·애시퍼드의 돈·동업자·상속자·카지노 퀸·서류 위의 면허, E(버건디 벨벳) 호스트·퇴출·고래·한 슈만 더\n')
    f.write('2_cards    카드 그림 12장 (J·Q·K). 지금 카드에는 전작 인물이 들어 있어서 이번 작품 인물로 바꾼다.\n')
    f.write('           허리 위 초상, 크림색 민무늬 배경. 테두리·숫자·무늬는 그리지 않는다(코드가 얹는다). 아치 창에 잘리니 머리는 위쪽 가운데\n')
    f.write('3_store    스토어 그림 4장: 캡슐(밝은 판, 왼쪽 비움), 세로 캡슐(위쪽 비움), 라이브러리 히어로(아주 넓게), 앱 아이콘. PNG로 보내 주면 좋다\n')
    f.write('           글자·로고는 넣지 않는다. 스팀 캡슐 6종 크기와 제목 로고는 받는 쪽에서 잘라 얹는다\n')
    f.write('refs/      참조 시트 (프롬프트의 「참조」에 적힌 그림)\n\n')
    f.write('파일 이름: Prompts.txt의 화살표 뒤 이름 그대로. 엔딩·카드는 WebP로 보내면 된다 (PNG도 받는다).\n')
    f.write('손: 손가락 다섯 개, 엄지는 안쪽, 주먹이면 엄지가 검지·중지 앞을 감싼다. 악수는 둘 다 오른손.\n')
    f.write('카드: 딜러 말고는 아무도 카드에 손대지 않는다.\n')
    f.write('서류·편지·화면·명찰·우편엽서에는 읽을 수 있는 글자와 숫자를 넣지 않는다(선이나 빈칸으로). 실제 카지노 이름·로고는 넣지 않는다.\n')
with open(os.path.join(OUT, 'image_list.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.DictWriter(f, F, extrasaction='ignore'); w.writeheader(); w.writerows(rows)
z = os.path.join(os.path.dirname(ROOT), 'art_kit_step10.zip')  # 저장소 밖
with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as zf:
    for base, _, files in os.walk(OUT):
        for fn in files: p = os.path.join(base, fn); zf.write(p, os.path.relpath(p, os.path.dirname(OUT)))
print(len(rows), {k: sum(r['folder'] == k for r in rows) for k in order}, 'refs', len(os.listdir(rd)), os.path.getsize(z) // 1024, 'KB')
