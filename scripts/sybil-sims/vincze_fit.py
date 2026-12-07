# vincze_fit.py — §11.304: own regressions on the raw 191-species zoo-mammal table
# (SupplementaryData.xls from the author's GitHub, OrsolyaVincze/VinczeEtal2021Nature).
# Results: CMR = k/n verified exactly for all 191 species; OLS log CMR ~ log(mass×ALE)
# over 144 nonzero species: slope −0.060, r = −0.177 → γ = 1.06 (Peto with our own
# hands). Binomial GLM (NO phylogenetic control — the published phylogenetic model
# stays authoritative): diet(mammal prey) b = 0.98, p ≈ 1e-12 survives a Carnivora
# dummy (b = 0.30, p = 0.02): write rate, not clade. Naked mole rat 2.3% [0.1,12.3];
# kowari 57.1% [37.2,75.5].
import pandas as pd, numpy as np, statsmodels.api as sm
from scipy.stats import beta as B
df = pd.ExcelFile('SupplementaryData.xls').parse('Data')
df = df.rename(columns={'Species body mass (kg)':'mass','Adult life expectancy':'ale',
    'No. neoplasia cases':'k','No. individuals with available postmortem pathological records':'n',
    'Diet (Mammals)':'dietM'})
d = df.dropna(subset=['mass','ale','k','n']).copy(); d = d[d['n']>0]
print('CMR identity max dev:', (d['k']/d['n']-d['CMR']).abs().max())
nz = d[d['k']>0]
s, i = np.polyfit(np.log10(nz['mass']*nz['ale']), np.log10(nz['k']/nz['n']), 1)
r = np.corrcoef(np.log10(nz['mass']*nz['ale']), np.log10(nz['k']/nz['n']))[0,1]
print(f'cross-species: slope={s:.3f} r={r:.3f} -> gamma={1-s:.2f}  (n={len(nz)})')
dd = d.dropna(subset=['dietM']).copy()
dd['lm']=np.log10(dd['mass']); dd['la']=np.log10(dd['ale']); dd['carn']=(dd['Order']=='Carnivora').astype(float)
y = np.column_stack([dd['k'], dd['n']-dd['k']])
m = sm.GLM(y, sm.add_constant(dd[['lm','la','dietM','carn']].to_numpy()), family=sm.families.Binomial()).fit()
for i_,c in enumerate(['log mass','log ALE','diet(mammals)','Carnivora']):
    print(f'  {c:14s} b={m.params[i_+1]:+.3f}  p={m.pvalues[i_+1]:.3g}')
for sp in ('Dasyuroides_byrnei','Heterocephalus_glaber'):
    rr = d[d['Species']==sp].iloc[0]
    lo = B.ppf(.025, rr['k'], rr['n']-rr['k']+1); hi = B.ppf(.975, rr['k']+1, rr['n']-rr['k'])
    print(f'  {sp}: CMR {rr["CMR"]:.3f} [{lo:.3f},{hi:.3f}] (k={int(rr["k"])} n={int(rr["n"])})')
