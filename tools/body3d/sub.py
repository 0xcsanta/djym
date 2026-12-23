from shape import *
def edges(q):
    """aretes uniques dans l ordre de premiere apparition (reproductible en JS)"""
    n={};E=[];Q=[]
    for f in q:
        r=[]
        for k in range(4):
            a,b=f[k],f[(k+1)%4]; key=(min(a,b),max(a,b))
            if key not in n: n[key]=len(E); E.append(key)
            r.append(n[key])
        Q.append(r)
    return np.array(E),np.array(Q)
class Sub:
    def __init__(s,q,nv):
        q=np.array(q); s.q=q; s.nv=nv; s.E,s.QE=edges(q.tolist()); ne=len(s.E); nf=len(q)
        a,b,c,d=q.T; eab,ebc,ecd,eda=(s.QE+nv).T; f=np.arange(nf)+nv+ne
        s.quads=np.concatenate([np.stack(x,1) for x in ((a,eab,f,eda),(b,ebc,f,eab),(c,ecd,f,ebc),(d,eda,f,ecd))])
        s.n=nv+ne+nf
        s.cnt=np.zeros(ne);np.add.at(s.cnt,s.QE.ravel(),1)
    def lin(s,A):
        return np.concatenate([A,A[s.E].mean(1),A[s.q].mean(1)])
    def cc(s,V):
        F=V[s.q].mean(1); M=V[s.E].mean(1); ne=len(s.E)
        fs=np.zeros((ne,3));np.add.at(fs,s.QE.ravel(),np.repeat(F,4,0)); inn=s.cnt==2
        EP=np.where(inn[:,None],(V[s.E].sum(1)+fs)/4,M)
        nf=np.zeros(s.nv);Fs=np.zeros((s.nv,3));np.add.at(nf,s.q.ravel(),1);np.add.at(Fs,s.q.ravel(),np.repeat(F,4,0))
        ev=np.zeros(s.nv);Ms=np.zeros((s.nv,3))
        for k in (0,1): np.add.at(ev,s.E[:,k],1);np.add.at(Ms,s.E[:,k],M)
        bd=np.zeros(s.nv,bool);bd[s.E[~inn].ravel()]=True
        k=np.maximum(nf,1)[:,None]; VP=(Fs/k+2*Ms/np.maximum(ev,1)[:,None]+(k-3)*V)/k
        be=~inn; Bs=np.zeros((s.nv,3));bn=np.zeros(s.nv)
        for j in (0,1): np.add.at(Bs,s.E[be][:,j],M[be]);np.add.at(bn,s.E[be][:,j],1)
        VP[bd]=(V[bd]*2+ Bs[bd]*2/np.maximum(bn[bd],1)[:,None])/4
        return np.concatenate([VP,EP,F])
def compact(V,q):
    used=np.unique(np.array(q));m=-np.ones(len(V),int);m[used]=range(len(used)); return used,m[np.array(q)]
