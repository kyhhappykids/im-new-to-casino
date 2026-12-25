import json,sys
from PIL import Image, ImageDraw
d=sys.argv[1]; step=float(sys.argv[2])
m=json.load(open(d+'/meta.json'))['frames']; R=float(open(d+'/rate.txt').read())
t0=m[0]['t']; vs=[(f['t']-t0)*R for f in m]
T=vs[-1]; n=int(T/step)+1
W,H=384,216; cols=6
s=Image.new('RGB',(cols*W,((n+cols-1)//cols)*H)); dr=ImageDraw.Draw(s)
for k in range(n):
    v=k*step; i=max(j for j in range(len(vs)) if vs[j]<=v)
    x,y=(k%cols)*W,(k//cols)*H
    s.paste(Image.open(d+'/'+m[i]['name']).resize((W,H)),(x,y))
    dr.rectangle([x,y,x+60,y+16],fill='black'); dr.text((x+3,y+2),f'{v:.1f}',fill='yellow')
s.save(d+'_t.jpg',quality=75); print(T)
