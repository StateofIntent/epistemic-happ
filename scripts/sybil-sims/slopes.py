import numpy as np
rng = np.random.default_rng(7)

# Exposure law: risk ~ p * N (small-risk limit of 1-exp(-pN)), log risk = log p + log N + noise.
# OLS identity: regressing log risk on log N gives slope = 1 + cov(log p, log N)/var(log N).
# Gate compensation gamma: log p = -gamma * log N + indep part  =>  slope = 1 - gamma.
def observed_slope(gamma, n=31, sdN=1.5, sd_p=0.8, sd_eps=0.4, reps=4000):
    s = []
    for _ in range(reps):
        logN = rng.normal(0, sdN, n)
        logp = -gamma*logN + rng.normal(0, sd_p, n)
        logr = logp + logN + rng.normal(0, sd_eps, n)
        b = np.polyfit(logN, logr, 1)[0]
        s.append(b)
    return np.mean(s), np.std(s)/np.sqrt(reps)

for gamma in (0.0, 0.47, 1.0):
    m, se = observed_slope(gamma)
    print(f"gamma={gamma:4.2f}  predicted slope={1-gamma:5.2f}  simulated={m:6.3f} +- {3*se:.3f}")

# Inverting the published slopes into compensation coefficients:
for name, b in (("within-subset (Noble et al.)", 0.98), ("cross-tissue (T-V fit)", 0.533), ("cross-species (Vincze: mass ns, 0.78% var)", 0.0)):
    print(f"{name:45s} slope {b:5.2f}  ->  gamma = {1-b:5.2f}")
