"""Original miniature penguin family, authored directly as editable Blender meshes.
Model axes in the construction tables use Y up, +Z forward; Blender uses Z up.
Run with Blender's Python, or the standalone bpy package.
"""
import sys, json, math, os
from pathlib import Path
from math import sin,cos,pi,radians
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
HERE=Path(__file__).resolve().parent
OUT=HERE/'export'
OUT.mkdir(exist_ok=True)
COMPACT=False
# This script is intended for a fresh background session only.
if not bpy.app.background:
    raise RuntimeError('Run with blender --background --factory-startup --python penguins.py')
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
# Material groups are kept as face assignments. A change of palette needs no bitmap texture.
palette={
  'Polar white':0xf5f8fa,'Snow':0xf2f6fa,'Glacier':0xe3ebf3,'Ice shadow':0xcbd7e3,
  'Graphite':0x20293b,'Slate':0x3e4a62,'Deep ink':0x1c273b,'Blue grey':0x778698,
  'Black':0x0c111d,'Bill':0x1a2231,'Bill light':0x2c3340,'Foot':0x2a3446,
  'Berry':0xe82c4c,'Rib':0xb2193e,'Seam':0xff6a69,'Stripe':0xffdbce,
}
names=list(palette)
def rgb(c):
    vals=[((c>>b)&255)/255 for b in (16,8,0)]
    return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in vals)
def material(name,c):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*rgb(c),1)
    m.roughness=.856
    m.metallic=0.
    bsdf=m.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value=(*rgb(c),1.)
    bsdf.inputs['Roughness'].default_value=.836
    bsdf.inputs['Specular IOR Level'].default_value=.165
    return m
mats=[material(k,v) for k,v in palette.items()]
def vec(p):return Vector((p[0],-p[2],p[1]))
def mix(a,b,t):return a+(b-a)*t
def radial(cx,y,cz,rx,rz,n):
    return [(cx+rx*sin(j*2*pi/n),y,cz+rz*cos(j*2*pi/n)) for j in range(n)]
class Part:
    def __init__(self,name,pivot=(0,0,0),bone=0):
        self.name=name;self.pivot=pivot;self.v=[];self.faces=[];self.colors=[];self.bone=bone
        self.flex=None
    def verts(self,points):
        k=len(self.v)
        self.v+=list(points)
        return list(range(k,len(self.v)))
    def face(self,indices,color):
        self.faces.append(list(indices))
        self.colors.append(names.index(color))
    def band(self,a,b,color,tri=False):
        for j in range(len(a)):
            l=(j+1)%len(a)
            mat=color(j) if callable(color) else color
            q=[a[j],a[l],b[l],b[j]]
            if tri:
                if j<len(a)//2:q=q[1:]+q[:1]
                self.face(q[:3],mat);self.face([q[0],q[2],q[3]],mat)
            else:self.face(q,mat)
    def cap(self,r,center,material,top=True):
        i=self.verts([center])[0]
        for j,v in enumerate(r):
            pair=[v,r[(j+1)%len(r)]]
            self.face([*pair,i] if top else [*pair[::-1],i],material)
    def round(self,times=1):
        # Apply a Blender subdivision surface and retain face materials.
        if COMPACT:
            # A cheaper silhouette for the mirrored and shadow passes.
            times=min(1,times)
            if self.bone in (3,4,5,6,7,9,10):
                times=0
        ob=self.object(scene.collection)
        bpy.context.view_layer.objects.active=ob
        if times:
            sub=ob.modifiers.new('Moulded edge','SUBSURF')
            sub.levels=times;sub.render_levels=times
            sub.use_limit_surface=True
            bpy.ops.object.modifier_apply(modifier=sub.name)
        mesh=ob.data
        if self.flex is not None:
            self.flex=[round(max(0,min(1,d.value)),6) for d in mesh.attributes['Flipper'].data]
        self.v=[tuple(round(v,7) for v in (p.co.x+self.pivot[0],p.co.z+self.pivot[1],-p.co.y+self.pivot[2])) for p in mesh.vertices]
        self.faces=[list(p.vertices) for p in mesh.polygons]
        self.colors=[names.index(mesh.materials[f.material_index].name) for f in mesh.polygons]
        self.n=[(round(p.normal.x,5),round(p.normal.z,5),round(-p.normal.y,5)) for p in mesh.vertices]
        bpy.data.objects.remove(ob,do_unlink=True)
        bpy.data.meshes.remove(mesh)
        return self
    def dump(self):
        data=dict(name=self.name,bone=self.bone,pivot=self.pivot,v=self.v,f=self.faces,c=self.colors,n=self.n)
        if self.flex is not None:data.update(flex=self.flex,shoulder=self.shoulder)
        return data
    def object(self,coll,offset=(0,0,0)):
        me=bpy.data.meshes.new(self.name)
        me.from_pydata([vec(p)-vec(self.pivot) for p in self.v],[],self.faces)
        if self.flex is not None:
            attr=me.attributes.new('Flipper','FLOAT','POINT')
            attr.data.foreach_set('value',self.flex)
        used=sorted(set(self.colors))
        for k in used:me.materials.append(mats[k])
        for q,c in zip(me.polygons,self.colors):
            q.material_index=used.index(c);q.use_smooth=True
        me.update()
        o=bpy.data.objects.new(self.name,me);coll.objects.link(o)
        o.location=vec(self.pivot)+vec(offset)
        return o

def torso(chick):
    # Two eight-vertex shoulder loops belong to the body itself. Extruding
    # flippers from the loops keeps the whole silhouette watertight in motion.
    p=Part('Body and flippers')
    angles=[0,pi/6,pi/3,pi/2-.346,pi/2,pi/2+.346,pi*2/3,pi*5/6,pi]
    angles+=[2*pi-v for v in angles[-2:0:-1]]
    n=len(angles)
    material='Blue grey' if chick else 'Graphite'
    rows=[(.019,.116,.121,-.024),(.045,.211,.181,-.025),(.118,.275,.237,-.019),
          (.265,.319,.278,-.015),(.39,.319,.274,-.003),(.519,.252,.249,.0),
          (.594,.225,.225,.009),(.657,.198,.194,.014),(.707,.164,.155,.017),
          (.748,.105,.126,.017)]
    if chick:rows=[(y*.913,r*1.178,d*1.203,z) for y,r,d,z in rows]
    rings=[]
    for i,(y,r,d,z) in enumerate(rows):
        b=[]
        for j,t in enumerate(angles):
            if i==6 and j in (4,12):
                b.append(None)
                continue
            b+=p.verts([(r*sin(t),y,z+d*cos(t))])
        if i:
            for j in range(n):
                if i in (6,7) and j in (3,4,11,12):continue
                k=(j+1)%n
                color='Snow' if min(j,n-1-j)<2 else material
                p.face([a[j],a[k],b[k],b[j]],color)
        else:p.face(b[::-1],'Snow')
        rings.append(b);a=b
    p.face(a,'Snow')
    p.flex=[0.]*len(p.v)
    p.shoulder=(.271,.540,.006) if chick else (.226,.592,.005)
    # Cross sections: centre, direction towards the top edge, depth and
    # skinning influence. Weights are interpolated by the subdivision surface.
    profile=[
        (.266,.583,.013,.064,.093,.38),
        (.304,.537,.036,.054,.111,.84),
        (.351,.453,.052,.036,.117,1.),
        (.388,.361,.043,.024,.084,1.),
        (.416,.302,.025,.013,.046,1.),
        (.425,.281,.007,.006,.013,1.)]
    if chick:profile=[
        (.312,.532,.015,.059,.106,.38),
        (.350,.492,.04,.051,.121,.84),
        (.404,.409,.055,.033,.117,1.),
        (.443,.334,.043,.025,.083,1.),
        (.464,.285,.026,.013,.044,1.),
        (.477,.257,.007,.006,.013,1.)]
    for side,col in [(1,4),(-1,12)]:
        a=[rings[i][col+j] for i,j in [(7,0),(7,-1),(6,-1),(5,-1),(5,0),(5,1),(6,1),(7,1)]]
        for i,(cx,cy,dx,dy,depth,w) in enumerate(profile):
            cz=.006-.004*i
            b=p.verts([(side*(cx+dx*cos(j*pi/4)),cy+dy*cos(j*pi/4),cz+side*depth*sin(j*pi/4)) for j in range(8)])
            p.flex.extend([w]*8)
            p.band(a,b,material)
            a=b
        p.face(a,material)
    return p.round(2)

def head(chick):
    bottom=.493 if chick else .593
    rx=.276 if chick else .217
    h=1-bottom
    rz=rx*.996
    mid=.051 if chick else .044
    pivot=(0,bottom+h*.162,mid*.68)
    p=Part('Hood',pivot,1)
    dark='Slate' if chick else 'Graphite'
    # The black and white patches follow the curvature of the head.
    # These rows draw two soft white cheek fields under a dark cap.
    sections=[
      (.0,.48,.11,1.12),(.096,.731,.12,1.17),(.244,.942,.112,1.237),
      (.425,1.014,.085,1.25),(.524,1.027,.122,1.229),
      (.609,.997,.219,1.206),(.728,.919,.319,1.134),
      (.791,.844,.443,1.057),(.842,.762,.643,.919),
      (.915,.607,.468,1.057),(.98,.329,.42,1.05)
    ]
    for i,(t,r,inner,outer) in enumerate(sections):
        ring=[]
        angles=[0,inner,mix(inner,outer,.34),mix(inner,outer,.68),outer,1.533,2.063,2.612,pi]
        angles+= [2*pi-v for v in angles[-2:0:-1]]
        n=len(angles)
        for j,angle in enumerate(angles):
            k=min(j,n-j);val=t;phi=angle;radius=r
            if i in (5,6,7,8) and k in (1,4):val-=.042 if i==8 else .011
            if i==8 and k in (2,3):val+=.004
            if i in (3,4) and k==0:val-=.022
            if i==8 and k in (1,4):radius+=.048
            ring.append((rx*radius*sin(phi),bottom+val*h,mid+rz*radius*cos(phi)-.012*(val-.4)))
        b=p.verts(ring)
        if i:
            def mat(j):
                k=min(j,n-1-j)
                return dark if k>=4 or i>8 or (i>4 and k==0) else 'Polar white'
            p.band(a,b,mat)
        else:p.face(b[::-1],dark)
        a=b
    p.cap(a,(0,1.009,mid-.012),dark)
    p.round(2)
    bvh=BVHTree.FromPolygons(p.v,p.faces)
    def zf(x,y):
        hit=bvh.ray_cast(Vector((x,y,1)),Vector((0,0,-1)))[0]
        return hit.z
    eyes=[]
    for s in (-1,1):
        cx,cy=rx*s*(.559 if chick else .586),bottom+h*.588
        eye=Part('Eye '+('L' if s<0 else 'R'),pivot,2)
        w=rx*(.085 if chick else .083)
        for j,(scale,d) in enumerate([(1.,.0027),(.92,.0047),(.54,.0061)]):
            ring=[]
            for k in range(14):
                phi=2*pi*k/14
                x=cx+cos(phi)*w*scale
                y=cy+sin(phi)*w*1.092*scale
                ring.append((x,y,zf(x,y)+d))
            b=eye.verts(ring)
            if j:eye.band(a,b,'Black')
            else:eye.face(b[::-1],'Black')
            a=b
        eye.cap(a,(cx,cy,zf(cx,cy)+.0058),'Black')
        eye.round(0)
        eyes.append(eye)
    bill=Part('Beak',pivot,3)
    cy=bottom+h*.514
    # A closed pebble-shaped bill with a shallow central ridge.
    for j,(width,dx) in enumerate([(1.,-.008),(.953,.005),(.747,.023),(.33,.049)]):
        ring=[]
        for k in range(10):
            a0=k*2*pi/10
            x=math.copysign(abs(cos(a0))**1.45,cos(a0))*rx*width*.347
            y=cy+math.copysign(abs(sin(a0))**1.53,sin(a0))*width*.098*h-.081*dx
            ring.append((x,y,zf(x,y)+dx))
        b=bill.verts(ring)
        if j:bill.band(a,b,lambda k:'Bill light' if k<5 else 'Bill')
        else:bill.face(b[::-1],'Bill')
        a=b
    bill.cap(a,(0,cy-.007,zf(0,cy)+.056),'Bill')
    return [p,*eyes,bill.round(1)],cy

def foot(chick,s):
    px=s*(.135 if chick else .119);z=.116
    p=Part('Foot '+('L' if s<0 else 'R'),(px,.049,z),6 if s>0 else 7)
    for j,(y,r,d) in enumerate([(.0,.08,.116),(.011,.091,.128),(.046,.092,.115),(.089,.048,.062)]):
        b=p.verts([(x+s*.289*(q-z),y-.014*j*(q-z),q) for x,y,q in radial(px,y,z,r,d,9)])
        if j:p.band(a,b,'Foot')
        else:p.face(b[::-1],'Foot')
        a=b
    p.face(a,'Foot')
    return p.round(1)

def tail(chick):
    t=Part('Tail')
    b=t.verts([(-.113,.171,-.209),(.113,.171,-.209),(.102,.049,-.129),(-.102,.049,-.129)])
    cap=t.verts([(0,.043,-(.489 if chick else .456))])[0]
    for i in range(4):t.face([b[i],b[(i+1)%4],cap],'Slate' if chick else 'Graphite')
    t.face(b[::-1],'Graphite')
    return t.round(2)
def scarf():
    c=Part('Wool collar',(0,.658,.013),8)
    for i,(h,w,d) in enumerate([(.591,.201,.203),(.608,.245,.246),(.653,.246,.247),(.688,.223,.225),(.692,.203,.213)]):
        b=c.verts([(x,h+.019*x+.01*(1.-math.cos(j*2*pi/12))-.016*math.cos(j*pi/6),z) for j,(x,y,z) in enumerate(radial(0,h,.012,w,d,12))])
        if i:c.band(a,b,['Rib','Rib','Berry','Berry','Seam'][i])
        else:c.face(b[::-1],'Rib')
        a=b
    c.face(a,'Berry')
    result=[c.round(1)]
    for k in range(2):
        origin=(-.187,.64,-.075)
        q=Part('Scarf '+str(k+1),origin,9+k)
        for i,(u,w) in enumerate([(0,.046),(.43,.049),(.75,.044),(.842,.045),(1,.047)]):
            x=-.191-(.125+.113*k)*u
            y=.636+(-.028-.105*k)*u+.038*sin(u*2*pi+k*.6)
            z=-.084-(.362-.115*k)*u
            b=q.verts([(x-.013,y+w,z),(x+.013,y+w,z),(x+.013,y-w,z),(x-.013,y-w,z)])
            if i:q.band(a,b,'Stripe' if i==3 else ('Rib' if k else 'Berry'))
            else:q.face(b[::-1],'Rib')
            a=b
        q.face(a,'Rib')
        result.append(q.round(1))
    return result

def build(chick):
    face,cy=head(chick)
    body=[torso(chick),*face,*[foot(chick,s) for s in (1,-1)],tail(chick)]
    if not chick:body+=scarf()
    data=dict(palette=list(palette.values()),names=names,parts=[p.dump() for p in body])
    return body,data


def eyelid(ob,p,chick):
    ob.shape_key_add(name='Basis',from_mix=False)
    key=ob.shape_key_add(name='Blink',from_mix=False)
    x0,cy,w=(.15428,.791116,.02346) if chick else (.12716,.832316,.018011)
    for index,(x,y,z) in enumerate(p.v):
        u=(abs(x)-x0)/w
        y=cy+(y-cy)*.119+(.0047-.0074*u*u)*.881
        key.data[index].co=vec((x,y,z+.004*.881))-vec(p.pivot)
    return key

def key_blinks(key,blinks):
    for sec in blinks:
        for delay,v in [(0,0),(.078,1),(.135,1),(.254,0)]:
            key.value=v
            key.keyframe_insert(data_path='value',frame=round((sec+delay)*30)+1)
    key.value=0.

def bind_wings(name,part,ob,collection,root,rs,ls):
    data=bpy.data.armatures.new(name+' | Wings')
    rig=bpy.data.objects.new(name+' | Wings',data)
    collection.objects.link(rig)
    rig.parent=root
    bpy.context.view_layer.objects.active=rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    base=data.edit_bones.new('Torso')
    base.head=(0,0,.05);base.tail=(0,0,.64)
    x,y,z=part.shoulder
    for side,label in [(1,'Flipper.R'),(-1,'Flipper.L')]:
        bone=data.edit_bones.new(label)
        bone.head=vec((side*x,y,z))
        bone.tail=bone.head+Vector((side*.193,0,-.29))
        bone.align_roll(Vector((0,1,0)))
        bone.parent=base
    bpy.ops.object.mode_set(mode='OBJECT')
    data.display_type='STICK'
    ob.parent=rig
    for label,deg in [('Flipper.R',-rs),('Flipper.L',ls)]:
        pose=rig.pose.bones[label]
        pose.rotation_mode='XYZ'
        pose.rotation_euler[2]=radians(deg)
    core=ob.vertex_groups.new(name='Torso')
    right=ob.vertex_groups.new(name='Flipper.R')
    left=ob.vertex_groups.new(name='Flipper.L')
    for j,w in enumerate(part.flex):
        if w<1:core.add([j],1-w,'REPLACE')
        if w>0:(right if part.v[j][0]>0 else left).add([j],w,'REPLACE')
    mod=ob.modifiers.new('Flexible shoulder','ARMATURE')
    mod.object=rig
    mod.use_deform_preserve_volume=True
    return rig

def arrange(name,chick,x,z,scale,yaw,tilt,rs,ls,output=False,blinks=()):
    parts,data=build(chick)
    collection=bpy.data.collections.new(name)
    scene.collection.children.link(collection)
    def control(label):
        node=bpy.data.objects.new(label,None)
        node.empty_display_size=.069;collection.objects.link(node)
        return node
    root=control(name)
    neck=control(name+' | Head')
    neck.parent=root;neck.location=vec(parts[1].pivot)
    neck.rotation_euler[1]=radians(tilt)
    for p in parts:
        o=p.object(collection)
        o.name=name+' | '+p.name
        o.parent=root
        if p.bone in (1,2,3):
            o.parent=neck
            o.location=(0.,0.,0.)
        if p.bone==2:
            o.visible_shadow=False
            key=eyelid(o,p,chick)
            key_blinks(key,blinks)
        if p.flex is not None:bind_wings(name,p,o,collection,root,rs,ls)
    root.scale=(scale,)*3;root.location=vec((x,0,z));root.rotation_euler[2]=radians(yaw)
    if output:
        filename='chick' if chick else 'mother'
        dump(filename,data)
        bpy.ops.object.select_all(action='DESELECT')
        for ob in collection.objects:ob.select_set(True)
        bpy.context.view_layer.objects.active=root
        bpy.ops.export_scene.gltf(filepath=str(OUT/(filename+'.glb')),export_format='GLB',
             use_selection=True,export_yup=True,export_normals=True,export_materials='EXPORT',
             export_morph=True,export_animations=False,export_texcoords=False)
    return collection,root

def dump(filename,data):
    (OUT/(filename+'.json')).write_text(json.dumps(data,separators=(',',':')),encoding='utf-8')
    print('exported',filename,'triangles',sum(len(f)-2 for p in data['parts'] for f in p['f']))

def make_assets():
    global COMPACT
    for chick,name in [(False,'Mother'),(True,'Chick')]:
        coll,_=arrange(name,chick,0,0,1,0,0,0,0,True)
        for item in list(coll.objects):
            me=item.data
            bpy.data.objects.remove(item,do_unlink=True)
            if isinstance(me,bpy.types.Mesh):bpy.data.meshes.remove(me)
            elif isinstance(me,bpy.types.Armature):bpy.data.armatures.remove(me)
        bpy.data.collections.remove(coll)
        COMPACT=True
        parts,data=build(chick)
        dump(name.lower()+'-lite',data)
        COMPACT=False

def studio():
    scene.world=bpy.data.worlds.new('Overcast')
    node=scene.world.node_tree.nodes.get('Background')
    node.inputs[0].default_value=(.815,.897,.995,1)
    node.inputs[1].default_value=.68
    def softbox(name,co,size,power,color):
        data=bpy.data.lights.new(name,'AREA')
        data.energy=power
        data.size=size
        data.color=color
        obj=bpy.data.objects.new(name,data)
        scene.collection.objects.link(obj)
        obj.location=vec(co)
        obj.rotation_euler=(vec((0,.46,0))-obj.location).to_track_quat('-Z','Y').to_euler()
    softbox('Key',(-2.6,3.5,2.32),3.32,114,(1.,.98,.954))
    softbox('Fill',(2.,1.76,2.9),2.756,28,(.9,.95,1.))
    softbox('Rim',(1.21,2.07,-2.94),1.65,97,(.774,.918,1.))
    bpy.ops.mesh.primitive_plane_add(size=200)
    floor=bpy.context.object;floor.name='Studio floor'
    floor.location.z=-.001
    floor.data.materials.append(material('Sea mist',0xc4dbe8))
    cam=bpy.data.cameras.new('Diorama')
    camera=bpy.data.objects.new('Lens',cam)
    scene.collection.objects.link(camera);scene.camera=camera
    cam.type='ORTHO';cam.ortho_scale=2.388
    camera.location=vec((0,1.133,4.52))
    camera.rotation_euler=(vec((0,.468,.0))-camera.location).to_track_quat('-Z','Y').to_euler()
    scene.render.engine='CYCLES'
    scene.cycles.device='CPU'
    scene.cycles.samples=24
    scene.cycles.max_bounces=3;scene.cycles.diffuse_bounces=2
    scene.cycles.use_denoising=True
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.render.resolution_x=1536;scene.render.resolution_y=968
    scene.view_settings.view_transform='Standard'
    return camera

def render(name):
    scene.render.filepath=str(OUT/(name+'.png'))
    bpy.ops.render.render(write_still=True)

if __name__=='__main__':
    make_assets()
    scene.render.fps=30
    scene.frame_start=1;scene.frame_end=360
    scene.render.film_transparent=False
    arrange('Mother',False,0,-.049,1.,-2,-2,46,4,blinks=(1.48,5.575,10.37))
    arrange('Pip',True,-.623,.135,.601,22,7,3,22,blinks=(.72,1.048,4.305,8.506,11.55))
    arrange('Momo',True,.661,.197,.536,-25,-13,14,4,blinks=(2.43,6.30,10.835,11.163))
    cam=studio()
    scene.frame_set(1)
    bpy.ops.object.select_all(action='DESELECT')
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.region_3d.view_perspective='CAMERA'
                space.shading.type='SOLID';space.shading.color_type='MATERIAL'
                space.overlay.show_overlays=False
    scene.render.filepath='//family.png'
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Penguins.blend'),compress=True)
    if '--mesh-only' not in sys.argv:
        render('family')

