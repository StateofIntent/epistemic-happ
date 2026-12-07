import numpy as np
# Double-well U = x^4/4 - b x^2/2 ; well x*=sqrt(b), curvature U''(x*)=2b.
# Claim 1 (basin stiffness = recovery rate): small perturbation decays as exp(-U'' t).
# Claim 2 (critical slowing): recovery time diverges as the basin shallows (b -> 0).
print("b     U''=2b   fitted decay rate   relative error   recovery time 1/rate")
for b in [1.0,0.5,0.25,0.12,0.06]:
    xs=np.sqrt(b); x=xs*1.05; dt=1e-4; ts=[]; ys=[]
    for i in range(int(8/ (2*b) /dt)):           # integrate ~8 relaxation times
        x += -(x**3-b*x)*dt
        if i%50==0 and abs(x-xs)>1e-9:
            ts.append(i*dt); ys.append(np.log(abs(x-xs)))
    ts=np.array(ts); ys=np.array(ys)
    sel=ys>ys[0]-4                                # fit early, clean exponential range
    rate=-np.polyfit(ts[sel],ys[sel],1)[0]
    print(f"{b:4.2f}  {2*b:6.2f}   {rate:9.4f}        {abs(rate-2*b)/(2*b)*100:6.2f}%        {1/rate:8.3f}")
