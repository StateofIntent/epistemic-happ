import random, statistics as st, networkx as nx
def honest(seed,N=300,deg=5,R=10):
    rnd=random.Random(seed); G=nx.DiGraph(); H=[f"h{i}" for i in range(N)]
    for u in H:
        for v in rnd.sample([x for x in H if x!=u],deg): G.add_edge(u,v)
    return G,H,rnd.sample(H,R),rnd
def ppr(G,R,a):
    p={v:(1/len(R) if v in R else 0) for v in G}
    return nx.pagerank(G,alpha=1-a,personalization=p,dangling=p,tol=1e-12,max_iter=2000)
print("alpha  mode     g  swarm_voices  per_edge  theory(1-a)/(a*dbar)")
for a in [0.15,0.3,0.5]:
  for mode in ["random","targeted"]:
    for g in [1,4,8]:
      vals=[]
      for seed in range(5):
        G,H,R,rnd=honest(seed); pi0=ppr(G,R,a)
        cand=[h for h in H if h not in R]
        if mode=="random": us=rnd.sample(cand,g)
        else: us=sorted(cand,key=lambda u:-pi0[u]/G.out_degree(u))[:g]   # niche-picking
        Sy=[f"s{i}" for i in range(60)]
        for x in Sy:
            for y in Sy:
                if x!=y: G.add_edge(x,y)
        for u in us: G.add_edge(u,rnd.choice(Sy))
        pi=ppr(G,R,a); hon=[pi[h] for h in H]
        vals.append(sum(pi[s] for s in Sy)/st.mean(hon))   # in units of mean honest weight
      v=st.mean(vals); print(a,mode.ljust(8),g,round(v,2),round(v/g,2),round((1-a)/(a*6),2))
