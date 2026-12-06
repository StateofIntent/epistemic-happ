import random, statistics as st, networkx as nx
def ppr(G,R,a=0.15):
    p={v:(1/len(R) if v in R else 0) for v in G}
    return nx.pagerank(G,alpha=1-a,personalization=p,dangling=p,tol=1e-12,max_iter=2000)
print("g  in A's lens (targeted for A) | in B's lens (same attack) | B random baseline   [honest-voice units]")
for g in [1,4,8]:
  A_,B_,Br=[],[],[]
  for seed in range(5):
    rnd=random.Random(seed); G=nx.DiGraph(); H=[f"h{i}" for i in range(300)]
    for u in H:
        for v in rnd.sample([x for x in H if x!=u],5): G.add_edge(u,v)
    RA=rnd.sample(H,10); RB=rnd.sample([h for h in H if h not in RA],10)
    piA=ppr(G,RA)
    cand=[h for h in H if h not in RA+RB]
    tgt=sorted(cand,key=lambda u:-piA[u]/G.out_degree(u))[:g]
    rand=rnd.sample(cand,g)
    def swarm(us,R):
        G2=G.copy(); Sy=[f"s{i}" for i in range(60)]
        for x in Sy:
            for y in Sy:
                if x!=y: G2.add_edge(x,y)
        for u in us: G2.add_edge(u,Sy[0])
        pi=ppr(G2,R); return sum(pi[s] for s in Sy)/st.mean(pi[h] for h in H)
    A_.append(swarm(tgt,RA)); B_.append(swarm(tgt,RB)); Br.append(swarm(rand,RB))
  print(g, round(st.mean(A_),2), "|", round(st.mean(B_),2), "|", round(st.mean(Br),2))
