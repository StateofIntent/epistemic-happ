import numpy as np
rng=np.random.default_rng(1)
# Overdamped Langevin, unit friction. H = K/2 (r-r0)^2 + k/2 x^2 + g x r
# dr = [-K(r-r0) - g x]dt + sqrt(2T)dW ;  dx = [-k x - g r + b]dt + sqrt(2T)dW
def run(K,g,k=1.0,b=0.0,r0=1.0,T=0.5,dt=2e-3,n=4_000_000):
    r=r0; x=0.0; sr=sx=0.0; s=int(2e5)
    for i in range(n):
        r += (-K*(r-r0)-g*x)*dt + np.sqrt(2*T*dt)*rng.standard_normal()
        x += (-k*x-g*r+b)*dt   + np.sqrt(2*T*dt)*rng.standard_normal()
        if i>=s: sr+=r; sx+=x
    m=n-s; return sr/m, sx/m

k=1.0; g=0.5; r0=1.0
print("K    | <r> sim / theory (b=1)      | dx/dr0 sim / theory   | backaction/readability = 1/K")
for K in [1.0,10.0,100.0]:
    D=k*K-g*g
    r_b,_ = run(K,g,b=1.0)                    # back-action: r moved by organism bias b
    th_r=(k*K*r0-g*1.0)/D
    _,x0 = run(K,g,b=0.0,r0=1.0)
    _,x1 = run(K,g,b=0.0,r0=2.0)              # readability: x responds to reference value
    sens=(x1-x0)/1.0; th_s=-g*K/D
    ba = r_b-r0; th_ba=(k*K*r0-g)/D - r0      # shift of r from its unbiased mean
    print(f"{K:5.0f}| {ba:+.4f} / {th_ba:+.4f}           | {sens:+.4f} / {th_s:+.4f}     | {abs(ba/sens):.4f} vs {1/K:.4f}")

# Integrator reference (K=0, a count/tally): back-action accumulates linearly in time
print("\nIntegrator (K=0): drift of r vs time under organism bias b=1, g=0.1")
for n in [200_000, 400_000, 800_000]:
    r=1.0; x=0.0; dt=2e-3
    for i in range(n):
        x += (-k*x - 0.1*r + 1.0)*dt + np.sqrt(2*0.5*dt)*rng.standard_normal()
        r += (-0.1*x)*dt + np.sqrt(2*0.5*dt)*rng.standard_normal()
    print(f"  t={n*dt:7.0f}:  r-r0 = {r-1.0:+.3f}   (prediction: drift ∝ t)")
