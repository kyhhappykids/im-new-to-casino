#!/usr/bin/env python3
"""카드 그림 바꿔 끼우기: art/cards/court_<코드>.webp (10차 키트 CD-…) → assets/cards/card_<코드>.svg 안의 그림만 바꾼다.
테두리·숫자·무늬·아치 창은 그대로 둔다. 그림이 없는 카드는 건드리지 않는다.
python3 tools/court_cards.py
"""
import base64, io, os, re
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CODES = ['Ks', 'Kh', 'Kd', 'Kc', 'Qs', 'Qh', 'Qd', 'Qc', 'Js', 'Jh', 'Jd', 'Jc']
done = []
for c in CODES:
    src = next((os.path.join(ROOT, 'art/cards', f'court_{c}.{e}') for e in ('webp', 'png') if os.path.exists(os.path.join(ROOT, 'art/cards', f'court_{c}.{e}'))), None)
    if not src:
        continue
    svg_p = os.path.join(ROOT, 'assets/cards', f'card_{c}.svg')
    svg = open(svg_p, encoding='utf-8').read()
    m = re.search(r'<image[^>]*width="([\d.]+)"[^>]*height="([\d.]+)"', svg) or re.search(r'<image[^>]*height="([\d.]+)"[^>]*width="([\d.]+)"', svg)
    if not m:
        print('그림 자리 없음', c); continue
    im = Image.open(src).convert('RGBA')  # 투명 배경이면 카드 안쪽 무늬가 비친다
    # 창은 가로 2 : 세로 3, 위쪽 기준으로 잘린다 (xMidYMin slice). 화면 2배 해상도로 줄인다
    W = 260; H = 390
    s = max(W / im.width, H / im.height); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x = (im.width - W) // 2; im = im.crop((x, 0, x + W, H))
    b = io.BytesIO(); im.save(b, 'WEBP', quality=84, alpha_quality=90, method=6)
    uri = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
    svg = re.sub(r'(<image[^>]*href=")[^"]*(")', lambda k: k.group(1) + uri + k.group(2), svg, count=1)
    open(svg_p, 'w', encoding='utf-8').write(svg); done.append(c)
print('바꾼 카드', len(done), done)
