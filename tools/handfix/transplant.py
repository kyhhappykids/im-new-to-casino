from PIL import Image
import numpy as np, json, cv2
from scipy import ndimage as ndi
import os
B=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'left_hand_boxes.json')))
def handmask(a, bx, sk=None):
    x0,y0,x1,y1=bx; c=a[y0:y1,x0:x1]; lab=cv2.cvtColor(np.ascontiguousarray(c[...,:3]),cv2.COLOR_RGB2LAB).astype(float)
    if sk is None:
        rgb=c[...,:3].astype(float)/255; R,G,Bc=rgb[...,0],rgb[...,1],rgb[...,2]
        s0=(R>G)&(G>Bc)&(R-Bc>0.12)&(c[...,3]>250); sk=np.median(lab[s0],0)
    d=np.sqrt((((lab-sk)*np.array([.4,1.3,1.3]))**2).sum(-1)); m=(d<18)&(c[...,3]>200)
    m=ndi.binary_opening(m,iterations=1); lb,n=ndi.label(m)
    if n==0: return m,sk
    sizes=ndi.sum(m,lb,range(1,n+1)); m=lb==(np.argmax(sizes)+1)
    m=ndi.binary_fill_holes(m); m=ndi.binary_dilation(m,iterations=4)   # 테두리 선까지
    return m,sk
def transplant(tf, df, wrist_frac=0.35, shift=None):
    T=np.array(Image.open(tf).convert('RGBA')); D=np.array(Image.open(df).convert('RGBA'))
    bx=B[tf]; x0,y0,x1,y1=bx
    tm,sk=handmask(T,bx)
    # 맞추기: 알파 채널 위상 상관
    ta=T[y0:y1,x0:x1,3].astype(np.float32); 
    best=None
    for dy in range(-30,31,1):
        pass
    if shift is None:
        win=cv2.createHanningWindow((x1-x0,y1-y0),cv2.CV_32F)
        da=D[y0:y1,x0:x1,3].astype(np.float32)
        (sx,sy),_=cv2.phaseCorrelate(da,ta,win); shift=(int(round(sx)),int(round(sy)))
    sx,sy=shift
    M=np.float32([[1,0,sx],[0,1,sy]]); Ds=cv2.warpAffine(D,M,(D.shape[1],D.shape[0]),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=(0,0,0,0))
    dm,_=handmask(Ds,bx,sk)
    m=(tm|dm).astype(np.float32)
    h=y1-y0; yw=int(h*wrist_frac)
    ramp=np.clip((np.arange(h)-yw)/12.0,0,1)[:,None]; m=m*ramp
    m=cv2.GaussianBlur(m,(0,0),1.6)[...,None]
    out=T.copy().astype(np.float32); reg=out[y0:y1,x0:x1]; dreg=Ds[y0:y1,x0:x1].astype(np.float32)
    # 미리 곱한 알파로 섞는다
    ra=reg[...,3:4]/255; da_=dreg[...,3:4]/255
    pa=ra*(1-m)+da_*m; pc=(reg[...,:3]*ra*(1-m)+dreg[...,:3]*da_*m)/np.maximum(pa,1e-6)
    out[y0:y1,x0:x1,:3]=pc; out[y0:y1,x0:x1,3:4]=pa*255
    return np.clip(out,0,255).astype(np.uint8), shift
