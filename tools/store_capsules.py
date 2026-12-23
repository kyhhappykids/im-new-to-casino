#!/usr/bin/env python3
"""스팀·앱스토어 그림 만들기: art/store의 글자 없는 그림을 규격대로 자르고 제목 로고를 얹는다.
python3 tools/store_capsules.py  →  art/store/steam/{en,ko}/*.png, art/store/steam/library_hero.png, art/store/ios/app_icon_1024.png
로고는 HTML·CSS(게임과 같은 Playfair Display·Cinzel, 한국어는 Noto Sans CJK KR Black)로 그려 Chrome으로 찍는다.
"""
import asyncio, os
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ST = os.path.join(ROOT, 'art/store')
FONTS = 'file://' + os.path.join(ROOT, 'assets/fonts')
U = lambda f: 'file://' + os.path.join(ST, f)

CSS = f"""
@font-face {{ font-family: PF; src: url({FONTS}/playfair-display-latin-900-normal.woff2); font-weight: 900; }}
@font-face {{ font-family: CZ; src: url({FONTS}/cinzel-latin-700-normal.woff2); font-weight: 700; }}
html, body {{ margin: 0; padding: 0; background: transparent; overflow: hidden; }}
.cap {{ position: relative; overflow: hidden; }}
.cap > img.bg {{ position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }}
.shade {{ position: absolute; inset: 0; }}
.logo {{ position: absolute; display: flex; flex-direction: column; align-items: center; text-align: center; }}
.logo .row {{ display: flex; align-items: center; gap: .18em; }}
.logo .chip {{ width: 1.15em; height: 1.15em; border-radius: 50%; background: url({U('app_icon.png')}) center/123% no-repeat; box-shadow: 0 .04em .12em rgba(0,0,0,.6), 0 0 0 .035em #F7B04D; }}
.logo .top {{ font-family: CZ; font-weight: 700; color: #FCE8CB; letter-spacing: .14em; text-shadow: 0 .06em .18em rgba(0,0,0,.85), 0 0 .05em #63031B; }}
.logo .big {{ font-family: PF; font-weight: 900; line-height: .9; letter-spacing: .01em;
  background: linear-gradient(180deg, #FFF1C7 0%, #F7B04D 48%, #C9822B 52%, #F2C46A 100%); -webkit-background-clip: text; background-clip: text; color: transparent;
  -webkit-text-stroke: .045em #63031B; paint-order: stroke fill; filter: drop-shadow(0 .05em .0em #2a0510) drop-shadow(0 .06em .16em rgba(0,0,0,.7)); }}
.logo .ko {{ font-family: 'Noto Sans CJK KR', sans-serif; font-weight: 900; letter-spacing: -.02em; }}
.logo .sub {{ font-family: 'Noto Sans CJK KR', sans-serif; font-weight: 900; color: #FCE8CB; letter-spacing: .02em; text-shadow: 0 .06em .18em rgba(0,0,0,.9), 0 0 .06em #63031B; }}
"""

def logo(lang, size):
    """size = 큰 글자의 px 크기"""
    if lang == 'en':
        size *= .66  # 영어 제목은 한 줄이 길다
        return (f'<div class="top" style="font-size:{size*.30:.0f}px">I&#8217;M NEW TO THE</div>'
                f'<div class="row" style="font-size:{size}px"><span class="chip"></span><span class="big">CASINO!</span></div>')
    return (f'<div class="row" style="font-size:{size}px"><span class="chip"></span><span class="big ko">카지노</span></div>'
            f'<div class="big ko" style="font-size:{size*.62:.0f}px;margin-top:{size*.06:.0f}px">처음인데요!</div>')

# (이름, 가로, 세로, 그림, object-position, 로고 위치 css, 큰 글자 크기, 덧칠)
LEFT = 'linear-gradient(90deg, rgba(20,6,10,.55) 0%, rgba(20,6,10,.25) 38%, rgba(0,0,0,0) 55%)'
TOP = 'linear-gradient(180deg, rgba(10,6,20,.45) 0%, rgba(0,0,0,0) 35%)'
SPECS = [
    ('header_capsule', 920, 430, 'capsule_art.png', '50% 38%', 'left:3%;top:50%;transform:translateY(-50%);width:46%', 104, LEFT),
    ('small_capsule', 462, 174, 'capsule_art.png', '50% 36%', 'left:2%;top:50%;transform:translateY(-50%);width:52%', 58, LEFT),
    ('main_capsule', 1232, 706, 'capsule_art.png', '50% 40%', 'left:3%;top:50%;transform:translateY(-50%);width:46%', 140, LEFT),
    ('vertical_capsule', 748, 896, 'vertical_art.png', '50% 22%', 'left:0;right:0;top:4%', 120, TOP),
    ('library_capsule', 600, 900, 'vertical_art.png', '50% 0%', 'left:0;right:0;top:5%', 108, TOP),
    ('page_background', 1438, 810, 'hero_art.png', '50% 40%', None, 0, 'linear-gradient(rgba(12,6,14,.55), rgba(12,6,14,.7))'),
]

async def shot(pg, html, w, h, out, transparent=False):
    path = '/tmp/_cap.html'
    open(path, 'w', encoding='utf-8').write(f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>{html}</body></html>')
    await pg.set_viewport_size({'width': w, 'height': h})
    await pg.goto('file://' + path); await pg.evaluate('document.fonts.ready'); await pg.wait_for_timeout(150)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    await pg.screenshot(path=out, omit_background=transparent, clip={'x': 0, 'y': 0, 'width': w, 'height': h})

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
        pg = await b.new_page()
        made = []
        for lang in ('en', 'ko'):
            for name, w, h, src, pos, lpos, size, shade in SPECS:
                lg = f'<div class="logo" style="{lpos}">{logo(lang, size)}</div>' if lpos else ''
                html = f'<div class="cap" style="width:{w}px;height:{h}px"><img class="bg" src="{U(src)}" style="object-position:{pos}"><div class="shade" style="background:{shade}"></div>{lg}</div>'
                out = os.path.join(ST, 'steam', lang, f'{name}.png'); await shot(pg, html, w, h, out); made.append(out)
            # 라이브러리 로고: 투명 배경, 로고만 (히어로 위에 스팀이 얹는다)
            html = f'<div style="width:1280px;height:720px;position:relative"><div class="logo" style="left:0;right:0;top:50%;transform:translateY(-50%)">{logo(lang, 300)}</div></div>'
            out = os.path.join(ST, 'steam', lang, 'library_logo.png'); await shot(pg, html, 1280, 720, out, transparent=True); made.append(out)
        # 언어와 상관없는 것: 라이브러리 히어로(글자 없음), 커뮤니티 아이콘, iOS 아이콘
        await shot(pg, f'<img src="{U("hero_art.png")}" style="width:3840px;height:1240px;display:block">', 3840, 1240, os.path.join(ST, 'steam/library_hero.png')); made.append('library_hero')
        await shot(pg, f'<img src="{U("app_icon.png")}" style="width:184px;height:184px;display:block">', 184, 184, os.path.join(ST, 'steam/community_icon.png')); made.append('community_icon')
        await shot(pg, f'<img src="{U("app_icon.png")}" style="width:1024px;height:1024px;display:block">', 1024, 1024, os.path.join(ST, 'ios/app_icon_1024.png')); made.append('ios icon')
        await b.close()
        print(len(made), '장')

asyncio.run(main())
