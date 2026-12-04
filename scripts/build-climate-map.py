# Builds district outlines for the Futels Climate map from the union polygons in src/data/bd-places.json:
# a district's border is every union edge that belongs to only one of its unions. Then simplify and project.
import json,sys,math,collections
# Usage: python scripts/build-climate-map.py src/data/bd-places.json out.json, then turn out.json into src/lib/climate/map-paths.ts.
src,out=sys.argv[1],sys.argv[2]
d=json.load(open(src)); scale=d['scale']
per=collections.defaultdict(collections.Counter)
for u in d['units']:
    for poly in u['p']:
        for ring in poly:
            pts=list(zip(ring[0::2],ring[1::2]))
            if pts[0]!=pts[-1]: pts.append(pts[0])
            for a,b in zip(pts,pts[1:]):
                if a!=b: per[u['d']][(a,b) if a<b else (b,a)]+=1
def chain(segs):
    adj=collections.defaultdict(list)
    for a,b in segs: adj[a].append(b); adj[b].append(a)
    used=set(); rings=[]
    for a,b in segs:
        k=(a,b) if a<b else (b,a)
        if k in used: continue
        used.add(k); ring=[a,b]; cur=b; prev=a
        while True:
            nxt=None
            for c in adj[cur]:
                kk=(cur,c) if cur<c else (c,cur)
                if kk not in used: nxt=c; break
            if nxt is None: break
            used.add((cur,nxt) if cur<nxt else (nxt,cur)); ring.append(nxt); prev,cur=cur,nxt
            if nxt==ring[0]: break
        rings.append(ring)
    return rings
def dp(pts,tol):
    if len(pts)<3: return pts
    a,b=pts[0],pts[-1]; dx,dy=b[0]-a[0],b[1]-a[1]; L=math.hypot(dx,dy)
    best,bi=-1,0
    for i in range(1,len(pts)-1):
        p=pts[i]
        dist=abs(dy*(p[0]-a[0])-dx*(p[1]-a[1]))/L if L else math.hypot(p[0]-a[0],p[1]-a[1])
        if dist>best: best,bi=dist,i
    if best>tol: return dp(pts[:bi+1],tol)[:-1]+dp(pts[bi:],tol)
    return [a,b]
def area(r): return abs(sum(r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1] for i in range(len(r)-1)))/2
TOL=0.01*scale
res={}
for dist,c in per.items():
    segs=[k for k,v in c.items() if v==1]
    rings=[]
    for r in chain(segs):
        if len(r)<4 or r[0]!=r[-1]: continue
        # split closed ring into two halves for DP so it keeps its shape
        h=len(r)//2; s=dp(r[:h+1],TOL)[:-1]+dp(r[h:],TOL)
        if len(s)>=4 and area(s)>(0.02*scale)**2: rings.append(s)
    res[dist]=rings
# projection
lons=[p[0] for rs in res.values() for r in rs for p in r]; lats=[p[1] for rs in res.values() for r in rs for p in r]
lon0,lon1,lat0,lat1=min(lons)/scale,max(lons)/scale,min(lats)/scale,max(lats)/scale
k=math.cos(math.radians((lat0+lat1)/2)); W=600; sx=W/((lon1-lon0)*k); H=round((lat1-lat0)*sx)
def P(lon,lat): return ((lon-lon0)*k*sx,(lat1-lat)*sx)
paths={}
for dist,rs in res.items():
    parts=[]
    for r in rs:
        pts=[P(x/scale,y/scale) for x,y in r[:-1]]
        parts.append('M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in pts)+'Z')
    paths[dist]=''.join(parts)
json.dump({'w':W,'h':H,'lon0':lon0,'lat1':lat1,'k':k,'sx':sx,'paths':paths},open(out,'w'))
print(W,H,len(paths),sum(len(p) for p in paths.values()), sorted(paths)[:5])
missing=[x for x,p in paths.items() if not p]; print('empty',missing)
