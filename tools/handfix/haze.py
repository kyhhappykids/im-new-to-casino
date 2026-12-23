from PIL import Image
import numpy as np, json
from scipy import ndimage as ndi
import os
B=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'left_hand_boxes.json')))
def haze_mask(a, bx):
    x0,y0,x1,y1=bx; x0=max(0,x0-12); y0=max(0,y0); x1=min(a.shape[1],x1+12); y1=min(a.shape[0],y1+12)
    c=a[y0:y1,x0:x1]; A=c[...,3].astype(int); rgb=c[...,:3].astype(int); L=rgb.mean(-1); rng=rgb.max(-1)-rgb.min(-1)
    # 배경을 덜 지운 찌꺼기: 옅고 밝은 픽셀, 또는 반쯤 불투명한 무채색 밝은 픽셀
    haze=((A>0)&(A<130)&(L>95)) | ((A>0)&(A<235)&(L>165)&(rng<35))
    cand=haze|((A>0)&(A<40))
    lb,n=ndi.label(cand,structure=np.ones((3,3)))
    kill=np.zeros_like(haze)
    transp=A==0
    for k in range(1,n+1):
        m=lb==k
        if m.sum()<10: continue
        if ndi.binary_erosion(m).sum()<3: continue          # 테두리 1픽셀 안티앨리어싱만 있는 곳은 건드리지 않는다
        if not (ndi.binary_dilation(m,iterations=2)&transp).any(): continue   # 투명한 틈에 붙어 있어야 찌꺼기
        kill|=m&haze | (m&(A<40))
    # 틈 한가운데에 남은 반투명 회색 띠: 불투명한 그림에서 2픽셀 넘게 떨어진 반투명 무채색 픽셀 (테두리 1픽셀 안티앨리어싱은 남는다)
    opaque=A>=250
    dist=ndi.distance_transform_edt(~opaque)
    strip=(A>0)&(A<215)&(rng<45)&(dist>=2.0)
    lb2,n2=ndi.label(strip,structure=np.ones((3,3)))
    for k in range(1,n2+1):
        m=lb2==k
        if m.sum()<6: continue
        if not (ndi.binary_dilation(m,iterations=3)&transp).any(): continue
        kill|=m
    full=np.zeros(a.shape[:2],bool); full[y0:y1,x0:x1]=kill
    return full
def fix(a,bx):
    m=haze_mask(a,bx); a[...,3][m]=0; return int(m.sum())
