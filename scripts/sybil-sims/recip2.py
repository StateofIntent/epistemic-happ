import numpy as np
K4,K2,k,g,T = 1.0,0.2,1.0,0.4,0.5
def paired_chi(target,field,h=0.10,n=4_000_000,dt=2e-3,burn=5e5,seed=3):
    rng=np.random.default_rng(seed)
    rp=xp=rm=xm=0.0; sp=sm=0.0; m=0
    r1=x1=r2=x2=0.0
    for i in range(n):
        n1=rng.standard_normal(); n2=rng.standard_normal()      # shared noise
        # +h system
        hr,hx=(h,0) if field=='r' else (0,h)
        F1r=-(K4*r1**3+K2*r1+g*x1)+hr; F1x=-(k*x1+g*r1)+hx
        r1+=F1r*dt+np.sqrt(2*T*dt)*n1; x1+=F1x*dt+np.sqrt(2*T*dt)*n2
        # -h system, SAME noise
        F2r=-(K4*r2**3+K2*r2+g*x2)-hr; F2x=-(k*x2+g*r2)-hx
        r2+=F2r*dt+np.sqrt(2*T*dt)*n1; x2+=F2x*dt+np.sqrt(2*T*dt)*n2
        if i>=burn:
            sp += (r1-r2) if target=='r' else (x1-x2); m+=1
    return sp/m/(2*h)
for seed in [3,11]:
    a=paired_chi('r','x',seed=seed)   # d<r>/dh_x
    b=paired_chi('x','r',seed=seed)   # d<x>/dh_r
    print(f"seed {seed}:  d<r>/dh_x = {a:+.4f}   d<x>/dh_r = {b:+.4f}   ratio = {a/b:.4f}")
