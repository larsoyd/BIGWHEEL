# Rebuild the static fallback from the same raised score meshes as WebGL.
import bpy

# The cabinet and the imported font both have a material called Enamel.
# Get the front faces from their owners, regardless of Blender's .001 suffix.
faces = {obj.material_slots[0].material for obj in bpy.data.objects
         if obj.name.startswith('Score ') and obj.parent == bpy.data.objects['rotor']}
if not faces:
    raise RuntimeError('Open the wheel with its raised score meshes attached')
for face in faces:
    bsdf = face.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Emission Color'].default_value = (1, .962, .82, 1)
    bsdf.inputs['Emission Strength'].default_value = .99

exec(open('bake.py').read().replace("('cabinet','rotor','hub','flipper')","('rotor',)"))
