# Blender orthographic plates for computers with hardware acceleration disabled.
import bpy,os
sc=bpy.context.scene
sc.camera.location=(0,0,14);sc.camera.rotation_euler=(0,0,0)
sc.camera.data.type='ORTHO';sc.camera.data.ortho_scale=7.36
sc.render.resolution_x=sc.render.resolution_y=1560;sc.cycles.samples=12
for group in ('cabinet','rotor','hub','flipper'):
 for obj in bpy.data.objects:
  if obj.parent:obj.hide_render=obj.parent.name!=group
 sc.render.filepath=os.path.abspath('art/'+group+'.png')
 bpy.ops.render.render(write_still=True)
