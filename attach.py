import os,bpy,math,json,re
from math import sin,cos,pi
os.chdir(os.path.dirname(os.path.abspath(__file__)))
nums=json.loads('['+re.search(r'export const nums=\[([^\]]+)\]',open('src/run.js').read()).group(1)+']')
with bpy.data.libraries.load(os.path.abspath('art/SuitMatch.blend')) as (src,dst):
 dst.meshes=[m for m in src.meshes if m.startswith('Model ')]
dial=bpy.data.materials['Dial'].node_tree
next(n for n in dial.nodes if n.type=='TEX_IMAGE').image=bpy.data.images.load(os.path.abspath('art/blank.png'))
width={c:w for c,w,*_ in json.load(open('art/numbers.json'))}
# The imported face shares its base name with the cabinet's violet trim.
for material in {bpy.data.meshes['Model '+c].materials[0] for c in '0123456789'}:
 p=material.node_tree.nodes.get('Principled BSDF')
 p.inputs['Emission Color'].default_value=(1,.962,.82,1)
 p.inputs['Emission Strength'].default_value=.99
parent=bpy.data.objects['rotor']
for i,value in enumerate(nums):
 ch=str(value);a=i*pi/8;h=.489;w=sum(width[c]+.051 for c in ch)-.051
 f=min(.536,.715/w);x=-w*.5
 for c in ch:
  p=(x+width[c]/2)*f
  m=bpy.data.meshes['Model '+c]
  for shadow in [True,False]:
   o=bpy.data.objects.new((('Shadow ' if shadow else 'Score ')+c),m)
   o.parent=parent;bpy.context.scene.collection.objects.link(o)
   r=2.245-(.028 if shadow else 0)
   o.location=(p*cos(a)+r*sin(a),r*cos(a)-p*sin(a),.067 if shadow else .125);o.rotation_euler.z=-a
   o.scale=(f*1.095,h*1.09,.31) if shadow else (f,h,.383)
   if shadow:
    for slot in o.material_slots:slot.link='OBJECT';slot.material=bpy.data.materials['Berry']
  x+=width[c]+.051
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('art/BigWheel.blend'),compress=True)
