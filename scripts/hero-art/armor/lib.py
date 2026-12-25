import os,json,math,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
R=os.environ['PALABRA'];A=R+'/src-art/hero-armor/';K=A+'bare/' # run.sh sets PALABRA
_s=open(R+'/scripts/hero-art/cut.py').read();exec(_s[_s.index('def key'):_s.index('out={}')])
SRC={'run':('side',0),'stand':('side',8),'reach':('act',0),'bend':('act',8),'back':('back',0),'backrun':('back',8)}
REF={'side':'1-side','act':'2-reach-and-bend','back':'3-back'}
_c={}
def cell(name,t): # t 1..8 → (dressed, bare) RGBA at 512
    n,o=SRC[name];i=o+t-1
    if n not in _c: _c[n]=(Image.open(A+n+'.jpg').convert('RGB').resize((2048,2048),Image.LANCZOS),Image.open(K+REF[n]+'.jpg').convert('RGB'))
    b=(i%4*512,i//4*512,i%4*512+512,i//4*512+512);return key(_c[n][0].crop(b)),key(_c[n][1].crop(b))
def worn(name,t): # what is not the bare body
    p,q=cell(name,t);P=p.astype(float);Q=q.astype(float);on=P[...,3]>110;bare=Q[...,3]>110
    d=np.sqrt(((nd.gaussian_filter(P[...,:3],(1,1,0))-nd.gaussian_filter(Q[...,:3],(1,1,0)))**2).sum(-1));m=on&((d>46)|~bare)
    return p,q,on,bare,m
