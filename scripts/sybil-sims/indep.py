import random, statistics as st, networkx as nx
from networkx.algorithms.connectivity import local_node_connectivity
def build(seed,g,N=300,deg=5,R=10,S=60):
    rnd=random.Random(seed); G=nx.DiGraph()
    H=[f"h{i}" for i in range(N)]; Sy=[f"s{i}" for i in range(S)]
    for u in H:
        for v in rnd.sample([x for x in H if x!=u],deg): G.add_edge(u,v)  # u attests v
    for a in Sy:
        for b in Sy:
            if a!=b: G.add_edge(a,b)
    for h in rnd.sample(H,g): G.add_edge(h,rnd.choice(Sy))   # g attack edges, distinct honest
    roots=rnd.sample(H,R)
    for r in roots: G.add_edge("ROOT",r)
    return G,H,Sy,roots
def scores(G,nodes,roots):
    reach=nx.descendants(G,"ROOT")
    idom=nx.immediate_dominators(G,"ROOT")
    def dominates(x,y):
        while y!="ROOT":
            if y==x: return True
            y=idom[y]
        return False
    def lineage(y):
        while idom[y]!="ROOT": y=idom[y]
        return y
    out={}
    for v in nodes:
        if v not in reach: out[v]=(0,0,0,0); continue
        att=[y for y in G.predecessors(v) if y in reach and y!="ROOT"]
        base=len(att)
        naive=sum(1 for y in att if not dominates(v,y))
        lin=len({lineage(y) for y in att if not dominates(v,y)})
        disj=0 if v in roots else local_node_connectivity(G,"ROOT",v)
        out[v]=(base,naive,lin,disj)
    return out
T=3
print("g | sybil median: base naive lineage disjoint | sybils passing>=3 (lineage, disjoint) | honest passing>=3 (lineage, disjoint)")
for g in [0,1,2,3,4,6,8]:
    rows=[]
    for seed in range(5):
        G,H,Sy,roots=build(seed,g); sc=scores(G,H+Sy,roots)
        s=[sc[x] for x in Sy]; h=[sc[x] for x in H if x not in roots]
        rows.append(( [st.median(c[i] for c in s) for i in range(4)],
                      sum(c[2]>=T for c in s), sum(c[3]>=T for c in s),
                      sum(c[2]>=T for c in h)/len(h), sum(c[3]>=T for c in h)/len(h)))
    m=[st.mean(r[0][i] for r in rows) for i in range(4)]
    print(g,"|",*[round(x,1) for x in m],"|",st.mean(r[1] for r in rows),st.mean(r[2] for r in rows),"|",round(st.mean(r[3] for r in rows),2),round(st.mean(r[4] for r in rows),2))
