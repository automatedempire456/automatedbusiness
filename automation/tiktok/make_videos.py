import sys,os,subprocess,numpy as np,cv2,wave
from PIL import Image,ImageDraw,ImageFont
from copy_data import *
W,H,FPS=1080,1920,30
SRC=open('/home/claude/reels/22-reel-15-miss-you.mp4','rb').read()
import struct
def atoms(d):
    p=0
    while p<len(d):
        n,t=struct.unpack('>I4s',d[p:p+8]);yield p,n,t;p+=n
UUID=next(SRC[p:p+n] for p,n,t in atoms(SRC) if t==b'uuid')
def img(n): return cv2.imread(f'/home/claude/tiktok/f/{n:02d}.png')
def ease(x): x=np.clip(x,0,1);return x*x*(3-2*x)
def cam(im,cx,cy,z,rot=0):
    M=cv2.getRotationMatrix2D((cx,cy),rot,z);vw,vh=W/z/2,H/z/2
    cx=min(max(cx,vw),W-vw);cy=min(max(cy,vh),H-vh)
    M=cv2.getRotationMatrix2D((cx,cy),rot,z);M[0,2]+=W/2-cx;M[1,2]+=H/2-cy
    return cv2.warpAffine(im,M,(W,H),flags=cv2.INTER_LINEAR if z<1.6 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def shake(rng,n,amp):
    t=np.arange(n)/FPS;o=[]
    for _ in range(3): o.append(sum(rng.uniform(.4,1)*np.sin(2*np.pi*f*t+rng.uniform(0,6)) for f in (.23,.51,.9,1.7))*amp/2.6)
    return o
def label(txt,y,size=58):
    F=ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Bold.otf',size);L=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(L)
    lines=[];c=''
    for w in txt.split():
        if d.textlength((c+' '+w).strip(),font=F)>880: lines.append(c);c=w
        else: c=(c+' '+w).strip()
    lines.append(c)
    for i,l in enumerate(lines): d.text((W/2,y+i*(size*1.22)),l,font=F,fill='white',stroke_width=5,stroke_fill='black',anchor='mm')
    a=np.array(L);return a[...,2::-1].astype(np.float32),(a[...,3:]/255).astype(np.float32)
def put(fr,lab):
    if lab is None: return fr
    c,a=lab;ys=np.where(a[...,0].any(1))[0];s=slice(ys[0],ys[-1]+1)
    fr[s]=(fr[s]*(1-a[s])+c[s]*a[s]).astype(np.uint8);return fr
def audio(seed,dur,peel=None,cuts=()):
    r=np.random.default_rng(seed);sr=44100;n=int(sr*dur);t=np.arange(n)/sr;x=np.zeros(n)
    root=r.choice([48,50,52,53,55,57]);prog=[[0,4,7,11],[-3,0,4,7],[-7,-3,0,4],[-5,-1,2,5]] if r.random()<.6 else [[0,3,7,10],[-4,0,3,7],[-9,-5,-2,2],[-2,2,5,9]]
    r.shuffle(prog);beat=r.uniform(.44,.58);arp=r.random()<.6;k=0;tt=0
    def note(m,at,l,v):
        i=int(at*sr);f=440*2**((m-69)/12);tn=np.arange(min(n-i,int(l*sr)))/sr
        if len(tn)<10:return
        e=np.minimum(tn/.012,1)*np.exp(-tn*1.9);s=np.sin(2*np.pi*f*tn+.9*np.exp(-tn*5)*np.sin(2*np.pi*2*f*tn))+.25*np.sin(2*np.pi*2*f*tn)*np.exp(-tn*4)
        x[i:i+len(tn)]+=s*e*v
    while tt<dur:
        ch=prog[k%4];note(root+ch[0]-12,tt,3,.35)
        for j,c in enumerate(ch): note(root+c+12,tt+(j*beat/2 if arp else j*.018),2.6,.2)
        if arp:
            for j in range(4,8): note(root+ch[r.integers(4)]+24,tt+j*beat/2,1.6,.1)
        tt+=beat*4;k+=1
    for d_,g in ((.031,.25),(.047,.2),(.073,.16),(.111,.12)): q=int(d_*sr);x[q:]+=g*x[:-q]
    nz=r.normal(0,1,n);x+=np.convolve(nz,np.ones(30)/30,'same')*.012
    if peel:
        i,j=int(peel[0]*sr),int(peel[1]*sr);m=j-i;s=nz[i:j]-np.convolve(nz[i:j],np.ones(8)/8,'same');x[i:j]+=s*np.sin(np.pi*np.arange(m)/m)**.7*(.6+.4*np.sin(2*np.pi*23*np.arange(m)/sr))*.16
    for c in cuts:
        i=int(c*sr);m=min(n-i,int(.05*sr));x[i:i+m]+=nz[:m]*np.exp(-np.arange(m)/sr*90)*.3
    f=int(.25*sr);x[-f:]*=np.linspace(1,0,f);x=np.tanh(x*1.1);x*=.8/np.abs(x).max();return (x*32767).astype(np.int16)
def run(name,frames,a):
    w=wave.open(f'/tmp/{name}.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(44100);w.writeframes(a.tobytes());w.close()
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',f'/tmp/{name}.wav','-c:v','libx264','-preset','medium','-crf','28','-maxrate','820k','-bufsize','1600k','-pix_fmt','yuv420p','-c:a','aac','-b:a','80k','-shortest','-movflags','+faststart','-map_metadata','-1',f'/tmp/{name}.mp4'],stdin=subprocess.PIPE)
    for f in frames: p.stdin.write(f.tobytes())
    p.stdin.close();assert p.wait()==0
    d=bytearray(open(f'/tmp/{name}.mp4','rb').read());m=next(q for q,_,t in atoms(d) if t==b'mdat');i=0
    while (i:=d.find(b'stco',i))!=-1 and i<m:
        for k in range(struct.unpack('>I',d[i+8:i+12])[0]): q=i+12+4*k;d[q:q+4]=struct.pack('>I',struct.unpack('>I',d[q:q+4])[0]+len(UUID))
        i+=4
    d[m:m]=UUID;open(f'/home/claude/tiktok/out/{name}.mp4','wb').write(d);os.remove(f'/tmp/{name}.wav');os.remove(f'/tmp/{name}.mp4')
def box(n): x0,y0,x1,y1=[v*7.2 for v in D[n][0]];return x0,y0,x1,y1
def fit(n,m=1.18): x0,y0,x1,y1=box(n);return (x0+x1)/2,(y0+y1)/2,max(1.0,min(2.3,W/((x1-x0)*m+60)))
def A(n,dur=6.0):
    im=img(n);N=int(dur*FPS);r=np.random.default_rng(n);sx,sy,sr_=shake(r,N,9);cx,cy,z=fit(n,1.35);z0=1.045;z1=max(1.12,min(z,1.35))
    if r.random()<.35 and z<1.2: z0,z1=z1,z0
    def g():
        for i in range(N):
            e=ease(i/N);z_=z0+(z1-z0)*e;yield cam(im,W/2+(cx-W/2)*e+sx[i],H/2+(cy-H/2)*e*.5+sy[i],z_,sr_[i]*.05)
    run(f'A{n:02d}',g(),audio(1000+n,dur))
def C(n,dur=6.5):
    im=img(n);N=int(dur*FPS);r=np.random.default_rng(200+n);sx,sy,sr_=shake(r,N,8);cx,cy,z=fit(n);z=max(z,1.1);zz=min(z,2.0);lab=label('POV: '+D[n][2],330)
    def g():
        for i in range(N):
            t=i/FPS;e=ease((t-1.5)/.35);z_=1.04+(zz*1.0-1.04)*e+.02*max(0,t-1.85)/4
            yield put(cam(im,W/2+(cx-W/2)*e+sx[i],H/2+(cy-H/2)*e+sy[i]+(-60*e if zz>1.3 else 0),z_,sr_[i]*.05),lab)
    run(f'C{n:02d}',g(),audio(3000+n,dur))
Y,X=np.mgrid[0:H,0:W].astype(np.float32)
def B(n,dur=7.0):
    im=img(n);N=int(dur*FPS);r=np.random.default_rng(100+n);sx,sy,sr_=shake(r,N,6);cx,cy,z=fit(n,1.25)
    base=cam(im,cx,cy,z) if z>1.02 else im
    vw,vh=W/z/2,H/z/2;ccx=min(max(cx,vw),W-vw);ccy=min(max(cy,vh),H-vh);x0,y0,x1,y1=box(n)
    px0,px1=(x0-ccx)*z+W/2-40,(x1-ccx)*z+W/2+40;py0,py1=(y0-ccy)*z+H/2-70,(y1-ccy)*z+H/2+70;px0=max(px0,12);px1=min(px1,W-12)
    ang=np.deg2rad(r.uniform(18,34))*(1 if r.random()<.5 else -1);nx,ny=(np.cos(ang),np.sin(ang)) if r.random()<.5 else (-np.cos(ang),np.sin(ang))
    U=X*nx+Y*ny;cor=[x*nx+y*ny for x in (px0,px1) for y in (py0,py1)];umin,umax=min(cor),max(cor)
    grain=cv2.GaussianBlur(r.normal(0,1,(H,W)).astype(np.float32),(0,0),1.1)*7+cv2.GaussianBlur(r.normal(0,1,(H//8,W//8)).astype(np.float32),(0,0),3).repeat(8,0).repeat(8,1)[:H,:W]*10
    col=np.array([[96,138,176],[228,232,236],[150,178,120],[120,120,205]][r.integers(4)],np.float32);pap=np.clip(col+grain[...,None],0,255);bk=np.clip(col*.78+grain[...,None]*.7,0,255)
    ins=lambda a,b:(a>=px0)&(a<=px1)&(b>=py0)&(b<=py1)
    cover=ins(X,Y);sh=cv2.GaussianBlur(cover.astype(np.float32),(0,0),14)
    words=D[n][1];lab=label('made this one for '+words,max(210,py0-170) if py0>420 else 250,56)
    S,E=1.5,3.1
    def g():
        for i in range(N):
            t=i/FPS;p=ease((t-S)/(E-S));c=umax+4-(umax-umin+8)*p
            if p<1:
                f=base.astype(np.float32);up=U<c;m=cover&up
                shd=(sh if p==0 else cv2.GaussianBlur(m.astype(np.float32),(0,0),14))[...,None];f*=1-.35*shd
                f[m]=pap[m]
                if p>0:
                    d=c-U;rx,ry=X+2*d*nx,Y+2*d*ny;fl=up&(d<(umax-umin)*.42)&ins(rx,ry)
                    fs=cv2.GaussianBlur(fl.astype(np.float32),(0,0),16)[...,None];f*=1-.4*fs*(~fl)[...,None]
                    k=np.clip(d/90,0,1);f[fl]=(bk*(0.72+.36*np.sin(np.pi*np.clip(k,0,1)*.5))[...,None])[fl]
                f=np.clip(f,0,255).astype(np.uint8)
            else: f=base
            yield put(cam(f,W/2+sx[i],H/2+sy[i],1.03+.05*ease((t-E)/3),sr_[i]*.05),lab)
    run(f'B{n:02d}',g(),audio(2000+n,dur,(S,E)))
def P(k,dur=7.5):
    T=[(k*5)%38+1,(k*5+11+k%3)%38+1,(k*5+24+k%5)%38+1]
    im=[img(n) for n in T];N=int(dur*FPS);r=np.random.default_rng(400+k);sx,sy,sr_=shake(r,N,7);hk=label(PICK[k%8],300,62);nums=[label(str(j+1),1560,120) for j in range(3)];q=N//3
    def g():
        for i in range(N):
            j=min(i//q,2);cx,cy,z=fit(T[j],1.3);u=(i-j*q)/q;z=max(1.04,min(z,2))+.05*u
            yield put(put(cam(im[j],cx+sx[i],cy+sy[i],z,sr_[i]*.05),hk),nums[j])
    run(f'P{k:02d}',g(),audio(4000+k,dur,None,(dur/3,2*dur/3)));return T
if __name__=='__main__':
    from multiprocessing import Pool
    jobs=sys.argv[1:]
    def one(j):
        o=f'/home/claude/tiktok/out/{j}.mp4'
        if os.path.exists(o): return
        cv2.setNumThreads(1);{'A':A,'B':B,'C':C,'P':P}[j[0]](int(j[1:]))
    with Pool(2) as p: p.map(one,jobs,chunksize=1)
