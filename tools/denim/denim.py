import numpy as np, cv2
from scipy import ndimage as ndi
def denim_mask(rgb, box=None):
    hsv=cv2.cvtColor(rgb,cv2.COLOR_RGB2HSV).astype(int)  # H 0-179
    H,S,V=hsv[...,0],hsv[...,1],hsv[...,2]
    m=(H>=92)&(H<=125)&(S>=22)&(S<=190)&(V>=35)&(V<=240)
    if box is not None:
        bm=np.zeros_like(m); x0,y0,x1,y1=box; bm[y0:y1,x0:x1]=True; m&=bm
    m=ndi.binary_closing(m,iterations=2)
    lb,n=ndi.label(m); 
    if n==0: return m
    sizes=ndi.sum(m,lb,range(1,n+1)); big=1+np.where(sizes>=1500)[0]
    # 로티의 청자켓만: 금발(머리카락)에 닿아 있는 덩어리. 다른 사람의 파란 옷·바지·하늘은 남긴다
    hair=(H>=12)&(H<=28)&(S>=110)&(V>=150)
    hair_near=ndi.binary_dilation(hair,iterations=8)
    sel=[i for i in big if (hair_near&(lb==i)).sum()>=150]
    keep=np.isin(lb,sel)
    filled=ndi.binary_fill_holes(keep)
    # 구멍 메우기로 들어온 것 중 단추(구리색)·셔츠(흰색)·피부는 빼고, 데님 결(어둡거나 흐린 파랑·회색)만 넣는다
    extra=filled&~keep
    hue_ok=((H>=85)&(H<=130))|(S<45)
    extra&=hue_ok&(V<215)
    return keep|extra
def simplify(rgb, m, levels=2, sigma=7.0):
    out=rgb.copy()
    if m.sum()==0: return out
    lab=cv2.cvtColor(rgb,cv2.COLOR_RGB2LAB).astype(np.float32)
    Lc=lab[...,0]
    med=np.median(Lc[m])
    local=cv2.GaussianBlur(np.where(m,Lc,med).astype(np.float32),(0,0),4)
    dark=m&((Lc<min(75,med-35))|(Lc<local-28))
    lb,n=ndi.label(dark,structure=np.ones((3,3)))
    if n:
        sizes=ndi.sum(dark,lb,range(1,n+1))
        # 솔기·외곽선처럼 길게 이어진 것만 남긴다 (질감 점·얼룩은 지운다)
        objs=ndi.find_objects(lb)
        keep=np.zeros(n+1,bool)
        for i,sl in enumerate(objs):
            h=sl[0].stop-sl[0].start; w=sl[1].stop-sl[1].start
            if sizes[i]>=60 and max(h,w)>=18: keep[i+1]=True
        lines=keep[lb]
    else: lines=dark
    # 밝은 실선(스티치)·옅은 무늬: 데님 영역 안의 가늘고 밝은 선을 채우기에 넣는다. 단추(구리·금색 덩어리)는 뺀다
    hsv=cv2.cvtColor(rgb,cv2.COLOR_RGB2HSV).astype(int)
    hull=ndi.binary_closing(m,iterations=3)
    btn=(hsv[...,1]>70)&(hsv[...,0]>=5)&(hsv[...,0]<=35)
    bl,bn=ndi.label(btn)
    if bn:
        # 단추: 둥글고 꽉 찬 덩어리. 금색 실 스티치(가늘고 긴 선)는 단추가 아니다
        keepb=np.zeros(bn+1,bool)
        for i,sl in enumerate(ndi.find_objects(bl)):
            h=sl[0].stop-sl[0].start; w=sl[1].stop-sl[1].start; a=(bl[sl]==i+1).sum()
            if a>=40 and min(h,w)>=7 and a/(h*w)>=0.45 and max(h,w)<=3.0*min(h,w): keepb[i+1]=True
        btn=keepb[bl]
    btn=ndi.binary_dilation(btn,iterations=2)
    th=cv2.morphologyEx(Lc.astype(np.uint8),cv2.MORPH_TOPHAT,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
    stitch=hull&~btn&((th>14)|(((hsv[...,0]>=5)&(hsv[...,0]<=35)&(hsv[...,1]>60))&ndi.binary_dilation(m,iterations=2)))
    stitch_mask=stitch&~m
    m=(m|stitch)&~btn
    fill=m&~lines
    # 채우기 영역 안에서만 넓게 흐리게: 마스크 정규화 가우시안
    w=fill.astype(np.float32)
    Lf=np.where(fill,Lc,0).astype(np.float32)
    num=cv2.GaussianBlur(Lf,(0,0),sigma); den=cv2.GaussianBlur(w,(0,0),sigma)+1e-6
    Ls=num/den
    vals=Ls[fill]
    if levels==2:
        thr=np.quantile(vals,0.38)
        hi=np.median(Lc[fill&(Ls>thr)]); lo=np.median(Lc[fill&(Ls<=thr)])
        hi=max(hi,lo+14)
        Lq=np.where(Ls>thr,hi,lo).astype(np.float32)
    else:
        qs=np.quantile(vals,[0.3,0.75]); t=[np.median(Lc[fill&(Ls<=qs[0])]),np.median(Lc[fill&(Ls>qs[0])&(Ls<=qs[1])]),np.median(Lc[fill&(Ls>qs[1])])]
        Lq=np.where(Ls<=qs[0],t[0],np.where(Ls<=qs[1],t[1],t[2])).astype(np.float32)
    ab0=np.median(lab[fill&~stitch_mask][:,1:],0) if (fill&~stitch_mask).any() else np.median(lab[fill][:,1:],0)
    abs_=[]
    for c,ref in ((1,ab0[0]),(2,ab0[1])):
        ch=np.where(fill&~stitch_mask,lab[...,c],ref).astype(np.float32)
        abs_.append(cv2.GaussianBlur(ch*w,(0,0),sigma*3)/(cv2.GaussianBlur(w,(0,0),sigma*3)+1e-6))
    new=np.dstack([Lq,abs_[0],abs_[1]]).clip(0,255).astype(np.uint8)
    newrgb=cv2.cvtColor(new,cv2.COLOR_LAB2RGB).astype(np.float32)
    soft=cv2.GaussianBlur(fill.astype(np.float32),(0,0),0.7)[...,None]
    out=(newrgb*soft+rgb.astype(np.float32)*(1-soft)).clip(0,255).astype(np.uint8)
    return out
