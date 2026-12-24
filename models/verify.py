import bpy
if not bpy.app.background:raise RuntimeError('Use a background session')
import json, struct
from pathlib import Path
root=Path(__file__).resolve().parent/'export'
bpy.ops.wm.open_mainfile(filepath=str(root/'Penguins.blend'))
scene=bpy.context.scene
def blink(who,side):
    return bpy.data.objects[who+' | Eye '+side].data.shape_keys.key_blocks['Blink'].value
names=['Mother','Pip','Momo']
for t,active in [(1,''),(26,'Pip'),(36,'Pip'),(49,'Mother'),(77,'Momo'),(95,'')]:
    scene.frame_set(t)
    vals=[round(blink(who,'L'),4) for who in names]
    print('Frame',t,vals)
    assert all(abs(blink(who,'L')-blink(who,'R'))<1e-6 for who in names)
    assert [who for who,v in zip(names,vals) if v>.75]==([active] if active else [])
for key in ['mother','chick']:
    b=(root/(key+'.glb')).read_bytes()
    assert b[:4]==b'glTF'
    l=struct.unpack_from('<I',b,12)[0]
    gltf=json.loads(b[20:l+20])
    meshes=gltf['meshes']
    morphs=[m for m in meshes if 'targets' in m['primitives'][0]]
    print(key,len(meshes),'meshes',len(morphs),'morphs',[(m['name'],m.get('extras')) for m in morphs])
    assert len(morphs)==2
    assert len(gltf['skins'])==1 and len(gltf['skins'][0]['joints'])==3
    assert all('Blink' in m.get('extras',{}).get('targetNames',[]) for m in morphs)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(root/(key+'.glb')))
    eyes=[o for o in bpy.data.objects if 'Eye ' in o.name]
    rig=[o for o in bpy.data.objects if o.type=='ARMATURE']
    assert len(rig)==1 and {'Torso','Flipper.L','Flipper.R'}==set(rig[0].data.bones.keys())
    assert len(eyes)==2 and all(o.parent.name.endswith('Head') and o.data.shape_keys for o in eyes)
print('OK')
