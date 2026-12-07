# tv_fit.py — §11.304: own regression on the 31-point lifetime-divisions/lifetime-risk
# table (independent public transcription, Jan 2015). Also the paired-row read of p
# at constant N. Results: slope 0.537 ± 0.075, r = 0.800 (all 31; published fit 0.533,
# r ≈ 0.8); baselines-only 0.440 ± 0.068, r = 0.804. Write-rate ×18.0/×10.0/×5.8;
# gate deletion ×20.8/×10.4/×116.7.
import numpy as np
rows = [
("ALL",0.0041,129.9e9),("BCC",0.3,3.55e12),("CLL",0.0052,129.9e9),
("Colorectal",0.048,1.168e12),("Colorectal_FAP",1,1.168e12),("Colorectal_Lynch",0.5,1.168e12),
("Duodenum",0.0003,7.796e9),("Duodenum_FAP",0.035,7.796e9),
("Esoph_SCC",0.001938,1.203e9),("Gallbladder",0.0028,78.4e6),("Glioblastoma",0.00219,270e6),
("HeadNeck",0.0138,31.86e9),("HeadNeck_HPV16",0.07935,31.86e9),
("HCC",0.0071,270.9e9),("HCC_HCV",0.071,270.9e9),
("Lung_nonsmoker",0.0045,9.272e9),("Lung_smoker",0.081,9.272e9),
("Medulloblastoma",0.00011,272e6),("Melanoma",0.0203,763.8e9),
("Osteosarcoma",0.00035,29.26e6),("Osteo_arms",0.00004,4.55e6),("Osteo_head",0.0000302,6.02e6),
("Osteo_legs",0.00022,11.13e6),("Osteo_pelvis",0.00003,3.15e6),
("Ovarian_germ",0.000411,22e6),("Panc_ductal",0.013589,342.8e9),("Panc_endocrine",0.000194,6.068e9),
("SmallIntestine",0.0007,292.2e9),("Testicular",0.0037,3.348e9),
("Thyroid_papfol",0.01026,558.5e6),("Thyroid_medullary",0.000324,558.5e6)]
name, risk, lscd = zip(*rows)
x, y = np.log10(lscd), np.log10(risk)
def reg(x, y, label):
    b, a = np.polyfit(x, y, 1); r = np.corrcoef(x, y)[0, 1]
    n = len(x); se = np.sqrt((1/(n-2))*np.sum((y-(a+b*x))**2)/np.sum((x-x.mean())**2))
    print(f"{label}: n={n}  slope={b:.3f} ± {se:.3f}  r={r:.3f}")
reg(x, y, "all 31 points")
variant = {"Colorectal_FAP","Colorectal_Lynch","Duodenum_FAP","HeadNeck_HPV16","HCC_HCV","Lung_smoker"}
mask = np.array([nm not in variant for nm in name])
reg(x[mask], y[mask], "25 baseline rows")
print("\np at constant N (paired rows):")
for a_, b_ in (("Lung_smoker","Lung_nonsmoker"),("HCC_HCV","HCC"),("HeadNeck_HPV16","HeadNeck"),
               ("Colorectal_FAP","Colorectal"),("Colorectal_Lynch","Colorectal"),("Duodenum_FAP","Duodenum")):
    print(f"  {a_:18s}/{b_:14s} = {risk[name.index(a_)]/risk[name.index(b_)]:6.1f}x")
