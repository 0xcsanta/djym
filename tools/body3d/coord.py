from sub import *
TOR=('spine','neck','clavicle','shoulder01','pelvis','breast','root')
def parts(n):
    P={k:np.zeros(n) for k in ('torso','uarm','farm','hand','thigh','shank','foot','head')}
    for b,l in WT.items():
        k=('uarm' if b.startswith('upperarm') else 'farm' if b.startswith('lowerarm') else 'hand' if b.startswith(('wrist','metacarpal','finger')) else
           'thigh' if b.startswith('upperleg') else 'shank' if b.startswith('lowerleg') else 'foot' if b.startswith(('foot','toe')) else 'torso' if b.startswith(TOR) else 'head')
        for i,w in l:
            if i<n: P[k][i]+=w
    return P
def limb(X,a,b,front=(0,0,1)):
    """t le long de l os, angle (0 devant, + dehors), rayon ; cote gauche (x>0), points en miroir"""
    ax=b-a;L=np.linalg.norm(ax);ax/=L; f=np.array(front,float);f-=f@ax*ax;f/=np.linalg.norm(f); o=np.cross(f,ax)
    if o[0]<0 and abs(ax[0])<.6: o=-o
    if abs(ax[0])>=.6 and o[1]<0: o=-o
    d=X-a;t=d@ax/L;u=d@f;v=d@o
    return t,np.degrees(np.arctan2(v,u)),np.hypot(u,v),L
def coords(V,X):
    M=X.copy();M[:,0]=np.abs(M[:,0]);c={}
    c['ua']=limb(M,head(V,'upperarm01.L'),head(V,'lowerarm01.L'));c['fa']=limb(M,head(V,'lowerarm01.L'),head(V,'wrist.L'))
    c['th']=limb(M,head(V,'upperleg01.L'),head(V,'lowerleg01.L'));c['sh']=limb(M,head(V,'lowerleg01.L'),head(V,'foot.L'))
    return M,c
