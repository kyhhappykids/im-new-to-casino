import json,sys
from PIL import Image
d=sys.argv[1]; n=int(sys.argv[2]) if len(sys.argv)>2 else 12
m=json.load(open(d+'/meta.json'))['frames']
idx=[round(i*(len(m)-1)/(n-1)) for i in range(n)]
W,H=480,270; cols=4
s=Image.new('RGB',(cols*W,((n+cols-1)//cols)*H))
for k,i in enumerate(idx):
    s.paste(Image.open(d+'/'+m[i]['name']).resize((W,H)),((k%cols)*W,(k//cols)*H))
s.save(sys.argv[3] if len(sys.argv)>3 else d+'_sheet.jpg',quality=80)
