# -*- coding: utf-8 -*-
"""Shared deterministic terrain utilities, new tile generation only; old digests immutable."""
from collections import defaultdict
def line(a,b):
 n=max(abs(b[0]-a[0]),abs(b[1]-a[1]),1);return [(round(a[0]+(b[0]-a[0])*i/n),round(a[1]+(b[1]-a[1])*i/n)) for i in range(n+1)]
def neighbors(x,z):return ((x-1,z),(x+1,z),(x,z-1),(x,z+1))
def relax(h,water,base=-61):
 for _ in range(64):
  changed=False
  for (x,z),y in h.items():
   if (x,z) in water:continue
   v=min(y,*[h.get(q,base)+1 for q in neighbors(x,z)])
   if v!=y:h[x,z]=v;changed=True
  if not changed:break
 assert all(abs(y-h.get(q,base))<=1 for (x,z),y in h.items() for q in neighbors(x,z))
def routes(h,paths,radius=1):
 result=set();centers=[]
 for route in paths:
  seq=[]
  for a,b in zip(route,route[1:]):seq+=line(a,b)
  seq=list(dict.fromkeys(seq));centers.append(seq)
  for x,z in seq:
   for dx in range(-radius,radius+1):
    for dz in range(-radius,radius+1):
     if (x+dx,z+dz) in h:result.add((x+dx,z+dz))
 return result,centers
def volumes(cells):
 # X run, then merge equivalent rows in Z, never across chunk boundaries.
 rows=defaultdict(list)
 for (x,z,y,Y),t in cells.items():rows[(z,y,Y,t,x//16)].append(x)
 cols=defaultdict(list)
 for (z,y,Y,t,ch),xs in sorted(rows.items()):
  xs=sorted(xs);a=b=xs[0]
  for x in xs[1:]:
   if x==b+1:b=x
   else:cols[(a,b,y,Y,t,z//16)].append(z);a=b=x
  cols[(a,b,y,Y,t,z//16)].append(z)
 out=[]
 for (x,X,y,Y,t,ch),zs in sorted(cols.items()):
  zs=sorted(zs);a=b=zs[0]
  for z in zs[1:]:
   if z==b+1:b=z
   else:out.append([x,y,a,X,Y,b,t]);a=b=z
  out.append([x,y,a,X,Y,b,t])
 return out
def assert_exact(cells,result):
 expected={(x,y,z):t for (x,z,a,b),t in cells.items() for y in range(a,b+1)}
 assert sum(b-a+1 for x,z,a,b in cells)==len(expected),'source overlap'
 actual={}
 for x,y,z,X,Y,Z,t in result:
  assert x//16==X//16 and z//16==Z//16
  for a in range(x,X+1):
   for b in range(y,Y+1):
    for c in range(z,Z+1):
     k=(a,b,c);assert k not in actual,'volume overlap';actual[k]=t
 assert actual==expected
