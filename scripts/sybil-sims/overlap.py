import random, statistics as st, networkx as nx
def ppr(G,R,a=0.15):
    p={v:(1/len(R) if v in R else 0) for v in G}
    return nx.pagerank(G,alpha=1-a,personalization=p,dangling=p,tol=1e-10,max_iter=2000)
g=4
print("shared roots (of 10) | B-lens gain from A-targeted attack | B random | retained fraction of A's targeting advantage")
for k in [0,3,5,8,10]:
  A_,B_,Br=[],[],[]
  for seed in range(5):
    rnd=random.Random(seed); G=nx.DiGraph(); H=[f"h{i}" for i in range(300)]
    for u in H:
        for v in rnd.sample([x for x in H if x!=u],5): G.add_edge(u,v)
    RA=rnd.sample(H,10); rest=[h for h in H if h not in RA]
    RB=RA[:k]+rnd.sample(rest,10-k)
    piA=ppr(G,RA); cand=[h for h in H if h not in set(RA)|set(RB)]
    tgt=sorted(cand,key=lambda u:-piA[u]/G.out_degree(u))[:g]; rand=rnd.sample(cand,g)
    def sw(us,R):
        G2=G.copy(); Sy=[f"s{i}" for i in range(60)]
        for x in Sy:
            for y in Sy:
                if x!=y: G2.add_edge(x,y)
        for u in us: G2.add_edge(u,Sy[0])
        pi=ppr(G2,R); return sum(pi[s] for s in Sy)/st.mean(pi[h] for h in H)
    A_.append(sw(tgt,RA)); B_.append(sw(tgt,RB)); Br.append(sw(rand,RB))
  a,b,r=st.mean(A_),st.mean(B_),st.mean(Br)
  print(k,"|",round(b,2),"|",round(r,2),"|",round((b-r)/(a-r),2))
