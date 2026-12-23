from core import *
from scipy.sparse import coo_matrix, diags
def align(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);x=np.cross(a,b);n=np.linalg.norm(x)
    return np.eye(3) if n<1e-9 else rot(x/n,np.arctan2(n,a@b))
def frac(R,t):
    a=np.arccos(np.clip((np.trace(R)-1)/2,-1,1))
    if a<1e-9: return R
    ax=np.array([R[2,1]-R[1,2],R[0,2]-R[2,0],R[1,0]-R[0,1]])/(2*np.sin(a)); return rot(ax,a*t)
def stand(V,arm=(.16,-1,-.02),fore=(.10,-1,.16),leg=.62):
    r={}
    for s,k in (('L',1),('R',-1)):
        f=lambda d:np.array([d[0]*k,d[1],d[2]],float)
        sh,el,wr=head(V,'upperarm01.'+s),head(V,'lowerarm01.'+s),head(V,'wrist.'+s)
        A=align(el-sh,f(arm)); 
        sc=frac(A,.16); r['shoulder01.'+s]=sc
        r['upperarm01.'+s]=sc.T@A
        F=align(A@(wr-el),f(fore)); 
        # rotation de l avant-bras : paume vers la cuisse
        tw=rot(f(fore),np.radians(-20*k))
        r['lowerarm01.'+s]=A.T@(F@A)
        tot=F@A
        r['lowerarm02.'+s]=tot.T@tw@tot
        hd=align(tw@tot@(tail(V,'metacarpal3.'+s)-wr),f((.04,-1,.10))); tt=tw@tot
        r['wrist.'+s]=tt.T@hd@tt
        # doigts un peu plies
        # jambes : un peu resserrees
        hp,kn,an=head(V,'upperleg01.'+s),head(V,'lowerleg01.'+s),head(V,'foot.'+s)
        d=an-hp; t=d.copy(); t[0]*=1-leg
        r['upperleg01.'+s]=align(d,t); r['foot.'+s]=align(d,t).T
    return pose(V,r)
def tris(q): 
    q=np.array(q); return np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]])
def vnorm(V,q):
    T=tris(q);n=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);N=np.zeros_like(V)
    for k in range(3): np.add.at(N,T[:,k],n)
    l=np.linalg.norm(N,axis=1,keepdims=True); return N/np.where(l==0,1,l)
def adj(q,n):
    q=np.array(q);a=np.concatenate([q[:,k] for k in range(4)]);b=np.concatenate([q[:,(k+1)%4] for k in range(4)])
    A=coo_matrix((np.ones(len(a)),(a,b)),(n,n)).tocsr();A=((A+A.T)>0).astype(float)
    return diags(1/np.maximum(1,np.asarray(A.sum(1)).ravel()))@A
def dump(path,V,q,extra=None):
    used=np.unique(np.array(q));m=-np.ones(len(V),int);m[used]=range(len(used))
    d=dict(p=V[used].round(4).ravel().tolist(),n=vnorm(V,q)[used].round(3).ravel().tolist(),i=m[tris(q)].ravel().tolist())
    if extra: d.update({k:np.asarray(v)[used].round(3).ravel().tolist() for k,v in extra.items()})
    json.dump(d,open(path,'w'))
