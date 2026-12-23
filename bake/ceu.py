# gera jogo/luz/ceu.webp (céu equiretangular com nuvens iluminadas pelo sol)
import numpy as np
from PIL import Image
W,H=2048,1024;rng=np.random.default_rng(7);N=64;G=rng.random((N,N,N)).astype('f4')
def noise(p):
    i=np.floor(p).astype(int);f=p-i;f=f*f*(3-2*f);r=0
    for c in range(8):
        o=np.array([c&1,c>>1&1,c>>2&1]);w=np.prod(np.where(o,f,1-f),-1);k=(i+o)%N;r=r+w*G[k[...,0],k[...,1],k[...,2]]
    return r
def fbm(p,oit=7):
    s=0;a=.5
    for _ in range(oit):s=s+a*noise(p);p=p*2.07+11.3;a*=.52
    return s
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
S=np.array([.54,.73,.42]);S/=np.linalg.norm(S)
y,x=np.mgrid[0:H,0:W];el=(.5-(y+.5)/H)*np.pi;az=((x+.5)/W-.5)*2*np.pi
D=np.stack([np.cos(el)*np.cos(az),np.sin(el),np.cos(el)*np.sin(az)],-1)
up=np.maximum(D[...,1],0)[...,None];mu=np.clip(D@S,-1,1)[...,None]
hor=np.array([150,196,244.]);zen=np.array([40,96,196.])
ceu=hor+(zen-hor)*up**.5+np.array([60,45,18.])*np.maximum(mu,0)**8
q=1/(up+.14);P=np.concatenate([D[...,0:1]*q,D[...,2:3]*q,np.zeros_like(q)],-1)*1.5
def dens(P):
    w=fbm(P*.8,4)[...,None]
    return sm(.50,.74,fbm(P+w*1.6))
def nuvens(P):
    grandes=sm(.52,.68,fbm(P*.55+3.1,5))
    return np.maximum(dens(P)*sm(.25,.55,fbm(P*.4+9)),grandes*sm(.30,.62,fbm(P*2.1)))
d=nuvens(P);sd=np.array([S[0],S[2],0])/(S[1]+.14)*1.5
sombra=(nuvens(P+(sd-P)*.04)+nuvens(P+(sd-P)*.1))/2
luz=np.exp(-2.2*sombra)[...,None];d=d[...,None]
nuv=np.array([132,148,172.])+(np.array([255,250,240.])-[132,148,172])*luz
nuv=nuv+np.array([110,90,55.])*np.maximum(mu,0)**12*(1-d)
a=d*sm(0,.14,up)
c=ceu+(nuv-ceu)*a
ang=np.arccos(mu);tapa=1-.85*a
c=c+tapa*(np.array([255,235,190.])*np.exp(-ang*14)*.75+np.array([255,252,235.])*sm(.028,.020,ang)*1.5)
c=np.where(D[...,1:2]<0,hor+(np.array([62,112,190.])-hor)*sm(0,.6,-D[...,1:2]),c)
c=c+rng.random((H,W,1))-.5
Image.fromarray(np.clip(c,0,255).astype('u1')).save('jogo/luz/ceu.webp',quality=90,method=6)
