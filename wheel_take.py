"""Add a playable 24fps demonstration to the wheel scene while leaving the geometry unchanged."""
import bpy,math,os
s=bpy.context.scene
s.frame_start=1;s.frame_end=120;s.render.fps=24
rotor=bpy.data.objects['rotor'];hub=bpy.data.objects['hub'];pawl=bpy.data.objects['flipper']
for frame in range(1,121):
 t=(frame-1)/24;u=min(1,max(0,(t-.36)/3.45));angle=56*(1-(1-u)**3*(1+3*u))
 rotor.rotation_euler.z=angle*math.pi/8;rotor.keyframe_insert(data_path='rotation_euler',frame=frame)
 pawl.rotation_euler.z=-.162*math.exp(-((angle%1-.5)/.232)**2)*min(1,16*u,22*(1-u))
 pawl.keyframe_insert(data_path='rotation_euler',frame=frame)
 hub.rotation_euler.z=-math.sin(math.pi*u)*.27;hub.keyframe_insert(data_path='rotation_euler',frame=frame)
s.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('art/BigWheel.blend'),compress=True)
