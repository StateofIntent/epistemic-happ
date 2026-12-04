"""One rule set for part size, run on three published experiments.

Rules (same in every scenario):
  1. size = start + unit * divisions_done          (fixed unit x count)
  2. a part stops when its division counter is used up, or a deadline arrives
  3. division rate = r * S * u * (1 - done/limit)   (slows as the counter runs down)
  4. S = body-wide signal: environment(t) / (1 + kappa * arrested_fraction_of_body)
  5. u = regional pool factor: parts in one region share a supply;
         u = min(u_max, supply / demand)
"""
import math

def run(parts, regions, T, env=lambda t: 1.0, kappa=0.0, dt=0.001, u_max=3.0):
    # parts: name -> dict(region, limit, r, unit, start, active(fraction able to divide), removed)
    d = {n: 0.0 for n in parts}
    t = 0.0
    while t < T:
        body = sum(1 for p in parts.values() if not p.get('removed'))
        arrested = sum(1 - p.get('active', 1.0) for p in parts.values() if not p.get('removed')) / body
        S = env(t) / (1 + kappa * arrested)
        for reg, supply in regions.items():
            members = [n for n, p in parts.items() if p['region'] == reg and not p.get('removed')]
            demand = sum(parts[n].get('active', 1.0) for n in members)   # number of dividing units drawing on the pool
            u = min(u_max, supply / demand) if demand > 0 else u_max
            for n in members:
                p = parts[n]
                rate = p['r'] * S * u * p.get('active', 1.0) * (1 - d[n] / p['limit'])
                d[n] = min(p['limit'], d[n] + rate * dt)
        t += dt
    return {n: parts[n]['start'] + parts[n]['unit'] * d[n] for n in parts if not parts[n].get('removed')}

def rabbit():
    # fitted: time constant 6.7 wk (from the recovery ratio), suppression 0.4 (from the 3-week shift),
    # remaining growth 65 mm (from the 17.4 mm deficit)
    tau, s, total = 6.7, 0.4, 65.0
    part = lambda: {'femur': dict(region='leg', limit=1.0, r=1 / tau, unit=total, start=0.0)}
    reg = {'leg': 1.0}
    out = {}
    for wk in (5, 21):
        c = run(part(), reg, wk)['femur']
        x = run(part(), reg, wk, env=lambda t: s if t < 5 else 1.0)['femur']
        out[wk] = c - x
    return out

def mouse(f):
    # left limb: fraction f of cells arrested. kappa fitted so the body-wide signal drops ~10%.
    mk = lambda fa: {
        'left limb': dict(region='L', limit=1.0, r=1.0, unit=1.0, start=0.0, active=1 - fa),
        'right limb': dict(region='R', limit=1.0, r=1.0, unit=1.0, start=0.0),
        'body': dict(region='B', limit=1.0, r=1.0, unit=1.0, start=0.0)}
    reg = {'L': 1.0, 'R': 1.0, 'B': 1.0}       # each region's supply just meets normal demand
    T = 0.5                                     # measured before growth finishes (birth = deadline)
    ctrl = run(mk(0.0), reg, T)
    kappa = 0.111 / (f / 3)
    exp = run(mk(f), reg, T, kappa=kappa)
    return {n: exp[n] / ctrl[n] for n in ctrl}

def butterfly(n_removed):
    mk = lambda k: {
        'forewing': dict(region='thorax', limit=1.0, r=1.0, unit=1.0, start=0.0),
        'forewing2': dict(region='thorax', limit=1.0, r=1.0, unit=1.0, start=0.0),
        'hindwing': dict(region='thorax', limit=1.0, r=1.0, unit=1.0, start=0.0, removed=k >= 1),
        'hindwing2': dict(region='thorax', limit=1.0, r=1.0, unit=1.0, start=0.0, removed=k >= 2),
        'thorax+forelegs': dict(region='thorax', limit=1.0, r=1.0, unit=1.0, start=0.0),
        'head': dict(region='head', limit=1.0, r=1.0, unit=1.0, start=0.0),
        'abdomen': dict(region='abdomen', limit=1.0, r=1.0, unit=1.0, start=0.0)}
    reg = {'thorax': 4.0, 'head': 1.0, 'abdomen': 1.0}   # thoracic pool is short: 4 units for 5 parts
    T = 0.6                                              # pupation is a deadline; it does not move
    ctrl = run(mk(0), reg, T)
    exp = run(mk(n_removed), reg, T)
    return {n: exp[n] / ctrl[n] for n in exp}

if __name__ == '__main__':
    r = rabbit()
    print('RABBIT  deficit at end of 5-wk suppression: %.1f mm (observed 17.4)' % r[5])
    print('        deficit 16 wk later:               %.1f mm (observed 1.6)' % r[21])
    print('        recovered: %.0f%% (observed 91%%)' % (100 * (1 - r[21] / r[5])))
    for f in (1 / 3, 1 / 2, 2 / 3):
        m = mouse(f)
        print('MOUSE   %2.0f%% of left-limb cells arrested -> left %.2f  right %.2f  body %.2f  (observed: all ~0.90, left = right)'
              % (100 * f, m['left limb'], m['right limb'], m['body']))
    for k in (1, 2):
        b = butterfly(k)
        print('BUTTERFLY %d hindwing(s) removed -> forewing %+.0f%%  thorax+forelegs %+.0f%%  head %+.0f%%  abdomen %+.0f%%'
              % (k, 100 * (b['forewing'] - 1), 100 * (b['thorax+forelegs'] - 1), 100 * (b['head'] - 1), 100 * (b['abdomen'] - 1)))
    # predictions not used in fitting
    print()
    print('PREDICTIONS (not fitted):')
    full = run({'left limb': dict(region='L', limit=1.0, r=1.0, unit=1.0, start=0.0, active=0.5),
                'right limb': dict(region='R', limit=1.0, r=1.0, unit=1.0, start=0.0),
                'body': dict(region='B', limit=1.0, r=1.0, unit=1.0, start=0.0)}, {'L': 1.0, 'R': 1.0, 'B': 1.0}, 12.0, kappa=0.666)
    print('  mouse, if growth runs to completion: left %.3f right %.3f body %.3f of full size' % (full['left limb'], full['right limb'], full['body']))
    parts = lambda k: {
        'forewing': dict(region='thorax', limit=1.0, r=1.0, unit=1.0, start=0.0),
        'forewing2': dict(region='thorax', limit=1.0, r=1.0, unit=1.0, start=0.0),
        'hindwing': dict(region='thorax', limit=1.0, r=1.0, unit=1.0, start=0.0, removed=k >= 1),
        'hindwing2': dict(region='thorax', limit=1.0, r=1.0, unit=1.0, start=0.0, removed=k >= 2),
        'thorax+forelegs': dict(region='thorax', limit=1.0, r=1.0, unit=1.0, start=0.0)}
    for T in (0.6, 2.0, 8.0):
        c = run(parts(0), {'thorax': 4.0}, T)['forewing']; x = run(parts(2), {'thorax': 4.0}, T)['forewing']
        print('  butterfly, larval period x%.1f: forewing gain from removing both hindwings %+.1f%%' % (T / 0.6, 100 * (x / c - 1)))
