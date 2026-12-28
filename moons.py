"""Nine real moon phases over the drawn night sky. Map and heights: NASA's CGI Moon Kit (LRO)."""
import sys,numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
Image.MAX_IMAGE_PIXELS=None; M=sys.argv[1]
sky=np.asarray(Image.open(M+'/sky.webp').convert('L'),np.float32)/255; n=sky.shape[0]; out=.03+.2*np.clip(sky-.04,0,1)**1.5+.55*np.clip(sky-np.asarray(Image.fromarray((sky*255).astype('uint8')).filter(__import__('PIL.ImageFilter',fromlist=['x']).GaussianBlur(24)),np.float32)/255,0,1)**1.3
al=np.asarray(Image.open(M+'/lroc_color_2k.jpg').convert('L'),np.float32)/255; al=al**2.2; ht=np.asarray(Image.open(M+'/ldem_16_uint.tif')).reshape(1440,2,2880,2).astype(np.float32).mean((1,3))*.5/1737400  # half-metre steps, as a fraction of the radius
def samp(a,u,v):
    h,w=a.shape; x=(u*w-.5)%w; y=np.clip(v*h-.5,0,h-1.001); i=x.astype(int); j=y.astype(int); f=x-i; g=y-j; k=(i+1)%w; return (a[j,i]*(1-f)+a[j,k]*f)*(1-g)+(a[j+1,i]*(1-f)+a[j+1,k]*f)*g
H,W=ht.shape; ang=2*np.pi/W; lat=(np.pi/2-(np.arange(H)+.5)*np.pi/H)[:,None]; gx=(np.roll(ht,-1,1)-np.roll(ht,1,1))/(2*ang*np.maximum(np.cos(lat),.05)); gy=-np.gradient(ht,axis=0)/ang
A=[(.0869,.7052),(.1597,.545),(.2325,.4121),(.3053,.3063),(.3781,.2277),(.4509,.1763),(.5237,.152),(.5965,.155),(.6693,.1852),(.7421,.2425),(.8148,.327),(.8876,.4387)]
t=np.linspace(0,1,400); px=np.interp(t,np.linspace(0,1,12),[a[0] for a in A]); py=np.interp(t,np.linspace(0,1,12),[a[1]+.03 for a in A]); s=np.r_[0,np.cumsum(np.hypot(np.diff(px),np.diff(py)))]; K=9; at=np.linspace(0,s[-1],K); X=np.interp(at,s,px); Y=np.interp(at,s,py); R=.061
yy,xx=np.mgrid[0:n,0:n].astype(np.float32); xx=(xx+.5)/n; yy=(yy+.5)/n
def one(i):
    u=.09+.82*i/(K-1); a=u*2*np.pi; L=np.array([np.sin(a),0.,-np.cos(a)]); cx,cy=X[i],Y[i]; b=int((R*4)*n); x0,x1=max(0,int(cx*n)-b),min(n,int(cx*n)+b); y0,y1=max(0,int(cy*n)-b),min(n,int(cy*n)+b)
    qx=(xx[y0:y1,x0:x1]-cx)/R; qy=(yy[y0:y1,x0:x1]-cy)/R; d=np.hypot(qx,qy); r=np.minimum(d,.9995); k=np.where(d>r,r/np.maximum(d,1e-6),1); th=(cx-.5)*1.3; c,sn=np.cos(th),np.sin(th); nx=(c*qx+sn*qy)*k; ny=-(-sn*qx+c*qy)*k; nz=np.sqrt(np.maximum(1-nx*nx-ny*ny,1e-6))
    lon=np.arctan2(nx,nz); la=np.arcsin(np.clip(ny,-1,1)); U=lon/(2*np.pi)+.5; V=.5-la/np.pi; ex,ey=samp(gx,U,V)*1.7*np.clip(nz*2.2,0,1),samp(gy,U,V)*1.7*np.clip(nz*2.2,0,1)
    E=np.stack([np.cos(lon),0*lon,-np.sin(lon)],-1); N=np.stack([-np.sin(la)*np.sin(lon),np.cos(la),-np.sin(la)*np.cos(lon)],-1); P=np.stack([nx,ny,nz],-1); B=P-E*ex[...,None]-N*ey[...,None]; B/=np.linalg.norm(B,axis=-1,keepdims=True)
    m0=(P@L); mu=np.maximum(B@L,0)*np.clip((m0+.06)/.09,0,1); lum=samp(al,U,V)*mu/(mu+nz+.02)*2; v=np.clip(lum*1.18*(1.25-.25*abs(-np.cos(a))),0,None); v=(v/(1+.12*v))**(1/2.0)
    m=np.clip((1-d)*R*n+.5,0,1); glow=.13*np.sin(u*np.pi)**2*np.exp(-np.maximum(d-1,0)*2.6); return y0,y1,x0,x1,m,np.clip(v,0,.97),glow
with ThreadPoolExecutor(5) as ex: Z=list(ex.map(one,range(K)))
for y0,y1,x0,x1,m,v,g in Z: o=out[y0:y1,x0:x1]; o[:]=1-(1-o)*(1-g*(1-m))
for y0,y1,x0,x1,m,v,g in Z: o=out[y0:y1,x0:x1]; o[:]=o*(1-m)+np.maximum(v,.022)*m
Image.fromarray((out*255).clip(0,255).astype('uint8')).convert('RGB').save(M+'/new.webp',quality=96,method=4); print('full moon at',X[4],Y[4],R)
Image.open(M+'/new.webp').resize((1000,1000),Image.LANCZOS).save(M+'/new.png'); q=Image.open(M+'/new.webp'); x,y=int(X[3]*n),int(Y[3]*n); q.crop((x-260,y-260,x+640,y+640)).save(M+'/newz.png')
