import asyncio, json
from playwright.async_api import async_playwright
F='file:///home/claude/im-new-to-casino/assets/fonts/'
CSS=f"""
@font-face{{font-family:PF;font-weight:900;src:url({F}playfair-display-latin-900-normal.woff2)}}
@font-face{{font-family:PF;font-weight:700;font-style:italic;src:url({F}playfair-display-latin-700-italic.woff2)}}
@font-face{{font-family:CZ;font-weight:700;src:url({F}cinzel-latin-700-normal.woff2)}}
@font-face{{font-family:NU;font-weight:700;src:url({F}nunito-latin-700-normal.woff2)}}
@font-face{{font-family:NU;font-weight:800;src:url({F}nunito-latin-800-normal.woff2)}}
html,body{{margin:0;width:1920px;height:1080px;background:transparent;overflow:hidden}}
.gold{{background:linear-gradient(180deg,#FFF1C7 0%,#F7B04D 50%,#C9822B 54%,#F2C46A 100%);-webkit-background-clip:text;background-clip:text;color:transparent;
 -webkit-text-stroke:.03em #3a0712;paint-order:stroke fill;filter:drop-shadow(0 4px 0 #1a0408) drop-shadow(0 8px 22px rgba(0,0,0,.85))}}
.band{{position:absolute;left:0;right:0;bottom:0;height:330px;background:linear-gradient(180deg,rgba(10,4,12,0) 0%,rgba(10,4,12,.82) 62%,rgba(10,4,12,.92) 100%)}}
.bandtop{{position:absolute;left:0;right:0;top:0;height:230px;background:linear-gradient(0deg,rgba(10,4,12,0) 0%,rgba(10,4,12,.80) 60%,rgba(10,4,12,.9) 100%)}}
.cap{{position:absolute;left:0;right:0;bottom:92px;text-align:center;font-family:PF;font-weight:900;font-size:84px;letter-spacing:.01em}}
.captop{{position:absolute;left:0;right:0;top:46px;text-align:center;font-family:PF;font-weight:900;font-size:76px}}
.sub{{position:absolute;left:0;right:0;bottom:44px;text-align:center;font-family:NU;font-weight:800;font-size:34px;color:#FCE8CB;letter-spacing:.06em;text-shadow:0 3px 10px #000}}
.tag{{position:absolute;left:0;right:0;top:150px;text-align:center;font-family:CZ;font-weight:700;font-size:30px;color:#FCE8CB;letter-spacing:.22em;text-shadow:0 2px 8px #000}}
.card{{position:absolute;inset:0;background:radial-gradient(ellipse at center,#3a1426 0%,#14070f 70%,#0a0408 100%)}}
.mid{{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);text-align:center}}
"""
OV={
 'cap_gone':    '<div class="band"></div><div class="cap gold">By sunrise, the Stake is gone.</div>',
 'cap_call':    '<div class="band"></div><div class="cap gold">One phone call. One tiny casino.</div><div class="sub">WORK OFF THE DEBT · LEARN EVERY GAME</div>',
 'card_learn':  '<div class="card"></div><div class="mid"><div class="gold" style="font-family:PF;font-weight:900;font-size:120px;line-height:1.1">25 real casino games</div><div style="font-family:CZ;font-weight:700;font-size:40px;color:#FCE8CB;letter-spacing:.2em;margin-top:26px">REAL RULES · REAL PAYOUTS · REAL HOUSE EDGE</div></div>',
 'tag_bj':      '<div class="bandtop"></div><div class="captop gold">Blackjack</div><div class="tag">A COACH SHOWS THE RIGHT PLAY</div>',
 'tag_rou':     '<div class="bandtop"></div><div class="captop gold">Roulette</div><div class="tag">SINGLE · DOUBLE · TRIPLE ZERO</div>',
 'tag_craps':   '<div class="bandtop"></div><div class="captop gold">Craps</div><div class="tag">PASS LINE · ODDS · PROPS</div>',
 'tag_bac':     '<div class="bandtop"></div><div class="captop gold">Baccarat</div><div class="tag">MINI · EZ · SQUEEZE</div>',
 'tag_slot':    '<div class="bandtop"></div><div class="captop gold">Slots</div><div class="tag">AND WHAT THEY REALLY PAY BACK</div>',
 'cap_lesson':  '<div class="band"></div><div class="cap gold">75 lessons. No guesswork.</div><div class="sub">FROM TABLE MANNERS TO CARD COUNTING</div>',
 'cap_story':   '<div class="band"></div><div class="cap gold">72 chapters · 15 endings</div><div class="sub">DEALER SCHOOL · THE STRIP · THE HIGH-LIMIT ROOM</div>',
 'cap_queen':   '<div class="band"></div><div class="cap gold" style="font-family:PF;font-style:italic;font-weight:700">From First Bet to Casino Queen</div>',
 'end_text':    '<div style="position:absolute;left:0;right:0;top:770px;text-align:center;font-family:CZ;font-weight:700;font-size:54px;color:#FCE8CB;letter-spacing:.18em;text-shadow:0 3px 12px #000">WISHLIST NOW ON STEAM</div><div style="position:absolute;left:0;right:0;top:860px;text-align:center;font-family:NU;font-weight:700;font-size:32px;color:#d9c3a5;letter-spacing:.05em;text-shadow:0 2px 8px #000">English · 한국어 &nbsp;·&nbsp; No real money. In-game chips only.</div>',
}
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':1920,'height':1080})
        for k,v in OV.items():
            await pg.set_content(f'<html><head><style>{CSS}</style></head><body>{v}</body></html>')
            await pg.evaluate('document.fonts.ready'); await pg.wait_for_timeout(120)
            await pg.screenshot(path=f'ovl/{k}.png',omit_background=True)
        await b.close()
asyncio.run(main())
