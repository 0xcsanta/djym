from muscles import *
import sys
from scipy.sparse.linalg import spsolve
from scipy.sparse import identity
OFF=.075
def sph(d,deg=6):
    x,y,z=d.T; return np.stack([x**i*y**j*z**k for i in range(deg+1) for j in range(deg+1-i) for k in range(deg+1-i-j)],1)
def faceless(V,q):
    """visage lisse de mannequin : membrane tendue puis ramenee sur une tete ovale"""
    used,qq=compact(V,q);X=V[used].copy();A=adj(qq,len(used));N=vnorm(X,qq)
    P=parts(len(V))['head'][used]
    ye=head(V,'head')[1];C=np.array([0,ye+.75,.25]);d=X-C;r=np.linalg.norm(d,axis=1);u=d/r[:,None]
    top=X[:,1].max();H=(P>.5)&(X[:,1]>ye-.35)
    az=np.degrees(np.arctan2(np.abs(X[:,0]),X[:,2]-.1)); 
    chin=X[(np.abs(X[:,0])<.15)&(X[:,1]>ye-.9)&(X[:,1]<ye+.35)]
    face=(P>.35)&(az<64)&(X[:,1]<top-.62)&(X[:,2]>.35)&(X[:,1]>ye-1.05)
    # surface visee : rayon ajuste sur la peau exterieure seulement, sans nez ni creux
    ext=H&((N*u).sum(1)>.55)&~((az>66)&(az<118)&(X[:,1]<top-.8))
    nose=(np.abs(X[:,0])<.3)&(X[:,2]>X[ext][:,2].max()-.45)
    fit=ext&~nose
    B=sph(u,4);w=np.where(fit,1.,0);G=B.T@(B*w[:,None])+1e-3*np.eye(B.shape[1]);k=np.linalg.solve(G,B.T@(w*r))
    for _ in range(4):
        e=r-B@k;w=np.where(fit,1/(1+(np.minimum(e,0)/.05)**2+(np.maximum(e,0)/.12)**2),0);k=np.linalg.solve(B.T@(B*w[:,None])+1e-3*np.eye(B.shape[1]),B.T@(w*r))
    i=np.where(face)[0];o=np.where(~face)[0];L=(identity(len(X))-A).tocsr()
    S=X.copy();S[i]=np.stack([spsolve(L[i][:,i].tocsc(),-(L[i][:,o]@X[o])[:,c]) for c in range(3)],1)
    dd=S-C;rr=np.linalg.norm(dd,axis=1);uu=dd/rr[:,None];tr=sph(uu,4)@k
    # fondu vers les bords
    b=face.astype(float)
    for _ in range(6): b=np.where(face,np.minimum(b,A@b+.0),0)
    T=C+uu*tr[:,None];bl=np.clip((b-.3)/.6,0,1);bl=bl*bl*(3-2*bl)
    X[i]=(S*(1-bl[:,None])+T*bl[:,None])[i]
    # un soupcon de relief : arete du nez et arcades
    m=face.astype(float)
    for _ in range(26): X=X+.5*m[:,None]*(A@X-X)
    out=V.copy();out[used]=X;return out
def make(sex):
    V,vt,q,qt=human(sex);V=faceless(V,q)
    P=parts(len(V)); used,qq=compact(V,q)
    if sex=='female':
        # brassiere : poitrine lissee, comme maintenue par le tissu
        X=V[used];A=adj(qq,len(used));y=X[:,1];m=((y>2.0)&(y<4.5)&(X[:,2]>.35)&(P['torso'][used]>.6)).astype(float)
        for _ in range(3): m=np.minimum(m,A@m+.12)*1.0
        P0=P['torso'][used]>.5
        side=X[:,0]>0;cand=P0&side&(y>2)&(y<4)
        ap=X[np.where(cand)[0][X[cand][:,2].argmax()]]
        for sg in (1,-1):
            q2=np.stack([X[:,0]*sg-ap[0],y-ap[1]],1);rr=np.hypot(*q2.T);zone_=P0&(X[:,2]>.2)&(X[:,0]*sg>0)
            f=zone_&(rr>.42)&(rr<.95);B=lambda p:np.stack([np.ones(len(p)),p[:,0],p[:,1],p[:,0]**2,p[:,1]**2,p[:,0]*p[:,1]],1)
            k=np.linalg.lstsq(B(q2[f]),X[f][:,2],rcond=None)[0]
            bl=np.clip((.85-rr)/.45,0,1);bl=bl*bl*(3-2*bl)*zone_
            tgt=np.minimum(B(q2)@k,ap[2]-.13);X[:,2]=X[:,2]*(1-bl)+tgt*bl
        for _ in range(8): X=X+.55*m[:,None]*(A@X-X)
        V=V.copy();V[used]=X
    R=V[used];W=stand(V)[used]
    Sb=Sub(qq,len(used));X=Sb.cc(R);Y=Sb.cc(W);w={k:Sb.lin(P[k][used]) for k in P};n=Sb.n
    M,c=coords(V,X);NX=vnorm(X,Sb.quads)
    y0,y1=head(V,'upperleg01.L')[1],head(V,'clavicle.L')[1];y=1.11+(M[:,1]-y0)*(5.91-1.11)/(y1-y0)
    kx=2.05/head(V,'upperarm01.L')[0];x=M[:,0]*(1+(kx-1)*np.clip((y-3.2)/1.8,0,1)) if sex=='female' else M[:,0]
    zc=-.1 if sex=='male' else 0
    s=np.degrees(np.arctan2(M[:,0]/1.9,(M[:,2]-zc)/1.15))/90*2.2
    RG=regions(sex);D=np.full((len(RG),n),-9.)
    for k,(z,sp,poly,h) in enumerate(RG):
        pl=spline(poly)
        if sp in('front','back','ring'):
            p=np.stack([s if sp=='ring' else x,y],1)
            ok=(w['torso']+w['uarm']+w['thigh']+w['head']>.5)&(w['uarm']<.5)
            if z=='chest': ok=(w['uarm']<.75)&(w['hand']+w['farm']<.1)
            if z in('glutes','abductors'): ok=(w['shank']<.1)&(w['hand']+w['farm']<.1)
            if sp=='front': ok&=(M[:,2]>zc+(.1 if z!='traps' else -.05))
            if sp=='back': ok&=(M[:,2]<zc+(.3 if z=='traps' else .05))
        else:
            t,a,r,L=c[sp];mid=pl[:,1].mean();a2=(a-mid+180)%360-180+mid
            k2=np.pi/180*RREF[sp];p=np.stack([t*L,a2*k2],1);pl=pl*np.array([L,k2])
            ok={'ua':w['uarm']+w['torso'],'fa':w['farm']+w['uarm']+w['hand'],'th':w['thigh']+w['torso']+w['shank'],'sh':w['shank']+w['thigh']+w['foot']}[sp]>.6
            if sp=='ua': ok&=(t>-.35)&(r<1.35)
            if sp=='fa': ok&=t>-.2
            if sp=='sh': ok&=t>-.1
        D[k]=np.where(ok,sdf(p,pl),-9)
    o=np.argsort(-D,axis=0);reg=o[0];b1=np.take_along_axis(D,o[:1],0)[0];b2=np.take_along_axis(D,o[1:2],0)[0]
    sd=np.minimum(b1+OFF,(b1-b2)*.5-.004);gr=np.clip((b1-b2)*.5,0,.2)
    nm=np.array([r[0] or '' for r in RG]);U=np.stack([D[nm==z].max(0) for z in dict.fromkeys(nm)]);U=-np.sort(-U,axis=0)
    fill=np.minimum(b1+OFF,(U[0]-U[1])*.5)
    dm=np.maximum(D.max(1)+OFF,.05)[reg];hh=np.array([r[3] for r in RG])[reg]
    pr=np.clip(sd/dm,0,1);disp=hh*np.sqrt(1-(1-pr)**2);disp[sd<=0]=0;gr[b1+OFF<=0]=.2
    A2=adj(Sb.quads,n);disp=.5*disp+.5*(A2@disp)
    zone=np.array([ZONES.index(r[0]) if r[0] else 255 for r in RG])[reg]
    zone[b1<-1]=255
    # vetements : distance signee au bord du tissu
    t,a,r,L=c['th'];tt=np.where(w['thigh']>.3,t,0)
    gs=np.minimum(1.62-y+.12*np.cos(np.radians(s/2.2*90))*0,(.36-t)*L);gs[(w['hand']+w['farm']+w['uarm'])>.1]=-1;gs[y>2.4]=-1
    if sex=='female':
        lo=y-3.75;hi=5.3-y
        fr=np.where(M[:,2]>zc,1,0)
        neck=4.95+np.clip((x-.35)/.5,0,1)*.0
        top=np.minimum(lo,hi-.35*np.clip(1-np.abs(x)/.75,0,1)*fr)
        strap=np.minimum(.17-np.abs(x-1.02),y-4.6);strap[(M[:,1]<head(V,'upperleg01.L')[1])]=-1
        g2=np.maximum(top,strap);g2[(w['farm']+w['hand']>.02)|(w['uarm']>.42)|(w['head']>.5)|(y<3)]=-1
        gs=np.maximum(gs,g2)
    N=vnorm(Y,Sb.quads);gd=.05*np.clip(gs/.05,0,1)
    disp=1.35*disp*np.where(gs>0,.75,1)+gd
    Z=Y+N*disp[:,None]
    return dict(Sb=Sb,Z=Z,sd=fill,gr=gr,zone=zone,gs=gs,qq=qq,nv=len(used))
OUT=os.environ.get('BODY3D_OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/body3d/1')
if __name__=='__main__':
    for sex in ('male','female'):
        m=make(sex)
        import gzip
        q8=lambda a,k:np.clip(np.round(np.asarray(a)*k),-127,127).astype(np.int8)
        Z=np.round(m['Z']*1000).astype('<i2');q=m['qq'].astype('<i4')
        qd=np.diff(q.ravel(),prepend=0).astype('<i2')
        raw=np.array([m['nv'],len(q)],'<u4').tobytes()+Z.T.tobytes()+qd.tobytes()+q8(m['sd'],500).tobytes()+q8(m['gr'],500).tobytes()+q8(m['gs'],500).tobytes()+m['zone'].astype('u1').tobytes()
        assert (np.cumsum(qd.astype(int)).reshape(-1,4)==q).all()
        os.makedirs(OUT,exist_ok=True);open(os.path.join(OUT,f"body-{'m' if sex=='male' else 'f'}.bin"),'wb').write(gzip.compress(raw,9,mtime=0))
