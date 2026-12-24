"""Check the closed torso mesh at the limits of the WebGL skin deformation."""
from pathlib import Path
import json, math
import bpy, bmesh
from math import sin,cos
from mathutils.bvhtree import BVHTree
from mathutils import Vector
base=Path(__file__).resolve().parent/'export'
if not (base/'mother.json').exists():
    base=base.parent.parent/'assets'/'characters'

def pose(data,arm,slide=0.):
    o=[]
    cx,cy,cz=data['shoulder']
    for (x,y,z),w in zip(data['v'],data['flex']):
        x0=x
        if w>0.:
            k=1 if x>0 else -1
            a=arm*k*w; b=(.127+.38*slide)*k*w
            x,y=x-cx*k,y-cy
            x,y=x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)
            z-=cz
            x,z=x*cos(b)+z*sin(b),-x*sin(b)+z*cos(b)
            x+=cx*k;y+=cy;z+=cz
        o.append((x,y,z))
    return o

for name in ['mother','chick','mother-lite','chick-lite']:
    data=json.loads((base/(name+'.json')).read_text())['parts'][0]
    bm=bmesh.new()
    for p in data['v']:bm.verts.new(p)
    bm.verts.ensure_lookup_table()
    for f in data['f']:bm.faces.new([bm.verts[i] for i in f])
    assert all(e.is_manifold and e.is_contiguous for e in bm.edges)
    assert all(v.is_manifold for v in bm.verts)
    print(name,'closed,',len(bm.verts),'vertices,',len(bm.faces),'polygons, Euler characteristic',len(bm.verts)-len(bm.edges)+len(bm.faces))
    assert len(bm.verts)-len(bm.edges)+len(bm.faces)==2
    bm.free()
    fs=data['f']
    faces=[set(f) for f in fs]
    failures=[]
    def check(angle,slide):
        v=pose(data,angle,slide)
        bvh=BVHTree.FromPolygons(v,fs)
        hits=[(i,j) for i,j in bvh.overlap(bvh) if i<j and not faces[i].intersection(faces[j])]
        if hits:failures.append((round(angle,3),slide,len(hits)))
    for i in range(0,33):
        check(i*.05,0)
    for slide in [.2,.5,.75,1.]:
        for arm in [.026,.35,1.,1.55]:check(arm+(min(1,max(arm,.78))-arm)*slide,slide)
    check(0.,-.127/.38)
    print('crossings',failures if failures else 'none')
    assert not failures

