import random, networkx as nx
def build(seed,g,S,N=300,deg=5,R=10):
    rnd=random.Random(seed); G=nx.DiGraph()
    H=[f"h{i}" for i in range(N)]; Sy=[f"s{i}" for i in range(S)]
    for u in H:
        for v in rnd.sample([x for x in H if x!=u],deg): G.add_edge(u,v)
    for a in Sy:
        for b in Sy:
            if a!=b: G.add_edge(a,b)
    att=[(h,rnd.choice(Sy)) for h in rnd.sample(H,g)]
    G.add_edges_from(att); return G,H,Sy,rnd.sample(H,R),att
a=0.15  # restart prob; keep-fraction 1-a
print("g  S   sybil_pi   bound   ratio")
for g in [1,2,4,8]:
  for S in [10,60,600]:
    G,H,Sy,R,att=build(1,g,S)
    pers={v:(1/len(R) if v in R else 0) for v in G}
    pi=nx.pagerank(G,alpha=1-a,personalization=pers,dangling=pers,tol=1e-12,max_iter=1000)
    s=sum(pi[x] for x in Sy)
    b=(1-a)/a*sum(pi[u]/G.out_degree(u) for u,_ in att)
    print(g,S,f"{s:.5f}",f"{b:.5f}",f"{s/b:.3f}")
