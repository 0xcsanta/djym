import numpy as np, json, os
# dossier des fichiers MakeHuman (voir README.md)
D=os.path.join(os.environ.get('MAKEHUMAN_DATA') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'mh'),'')
def obj():
    v=[];vt=[];q=[];qt=[];g=''
    for l in open(D+'base.obj'):
        p=l.split()
        if not p: continue
        if p[0]=='v': v.append([float(x) for x in p[1:4]])
        elif p[0]=='vt': vt.append([float(x) for x in p[1:3]])
        elif p[0]=='g': g=p[1]
        elif p[0]=='f' and g=='body':
            a=[x.split('/') for x in p[1:]]
            q.append([int(x[0])-1 for x in a]); qt.append([int(x[1])-1 for x in a])
    return np.array(v),np.array(vt),q,qt
def target(V,name,w):
    for l in open(D+name+'.target'):
        if l[0]=='#' or not l.strip(): continue
        i,x,y,z=l.split(); V[int(i)]+=w*np.array([float(x),float(y),float(z)])
def human(sex,muscle=.8,lean=.4,ideal=.8):
    V,vt,q,qt=obj()
    for e in ('african','asian','caucasian'): target(V,f'{e}-{sex}-young',1/3)
    for m,mw in (('maxmuscle',muscle),('averagemuscle',1-muscle)):
        for wn,ww in (('minweight',lean),('averageweight',1-lean)):
            target(V,f'universal-{sex}-young-{m}-{wn}',mw*ww)
            target(V,f'{sex}-young-{m}-{wn}-idealproportions',mw*ww*ideal)
    return V,vt,q,qt
SK=json.load(open(D+'default.mhskel')); WT=json.load(open(D+'default_weights.mhw'))['weights']
def joint(V,name): return V[SK['joints'][name]].mean(0)
def head(V,b): return joint(V,SK['bones'][b]['head'])
def tail(V,b): return joint(V,SK['bones'][b]['tail'])
def rot(axis,a):
    axis=np.asarray(axis,float);axis/=np.linalg.norm(axis);x,y,z=axis;c,s=np.cos(a),np.sin(a);C=1-c
    return np.array([[c+x*x*C,x*y*C-z*s,x*z*C+y*s],[y*x*C+z*s,c+y*y*C,y*z*C-x*s],[z*x*C-y*s,z*y*C+x*s,c+z*z*C]])
def pose(V,rots):
    """rots: os -> matrice de rotation dans le repere du monde, autour de la tete de l os, parents d abord"""
    order=[];bones=SK['bones']
    def add(b):
        if b in order: return
        if bones[b]['parent']: add(bones[b]['parent'])
        order.append(b)
    for b in bones: add(b)
    M={}
    for b in order:
        P=M[bones[b]['parent']] if bones[b]['parent'] else np.eye(4)
        L=np.eye(4)
        if b in rots: h=head(V,b); L[:3,:3]=rots[b]; L[:3,3]=h-rots[b]@h
        M[b]=P@L
    acc=np.zeros((len(V),4,4));tot=np.zeros(len(V))
    for b,l in WT.items():
        if b not in M: continue
        for i,w in l: acc[i]+=w*M[b]; tot[i]+=w
    z=tot<1e-6; acc[z]=np.eye(4); tot[z]=1
    acc/=tot[:,None,None]
    return np.einsum('nij,nj->ni',acc[:,:3,:3],V)+acc[:,:3,3]
