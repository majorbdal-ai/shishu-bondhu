# Blender 3.6+ / 4.x
# Procedural stylized child companion character.
# Run: Blender > Scripting > Open this file > Run Script.
# Exports: companion_character.blend and companion_character.glb
import bpy
import math
from mathutils import Vector

# -------------------- Reset scene --------------------
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

def material(name, color, roughness=0.55, metallic=0.0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    bs = m.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value = (*color, 1)
    bs.inputs["Roughness"].default_value = roughness
    bs.inputs["Metallic"].default_value = metallic
    return m

skin = material("Warm peach skin", (0.72, 0.39, 0.24))
skin_light = material("Ear and nose warmth", (0.82, 0.48, 0.32))
hair = material("Deep chestnut curls", (0.12, 0.045, 0.025))
hair_hi = material("Curl highlights", (0.22, 0.085, 0.035))
yellow = material("Sunny yellow hoodie", (1.0, 0.62, 0.035))
blue = material("Denim blue overalls", (0.055, 0.22, 0.48))
blue_light = material("Denim seams", (0.22, 0.48, 0.78))
white = material("Eye whites", (0.96, 0.94, 0.88))
iris = material("Hazel irises", (0.20, 0.085, 0.025))
black = material("Pupils", (0.012, 0.009, 0.008))
pink = material("Smile", (0.28, 0.035, 0.045))
shoe_red = material("Sneaker coral", (0.92, 0.12, 0.10))
sole = material("Sneaker soles", (0.92, 0.90, 0.80))

parts = {}
def remember(obj, bone=None):
    parts[obj.name] = (obj, bone)
    return obj

def uv(name, loc, scale, mat, bone=None, segments=32, rings=20):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat)
    return remember(o, bone)

def cube_bevel(name, loc, scale, mat, bevel=0.12, bone=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.dimensions = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(mat)
    mod = o.modifiers.new("Soft rounded edges", "BEVEL")
    mod.width = bevel
    mod.segments = 4
    o.modifiers.new("Weighted corner normals", "WEIGHTED_NORMAL")
    return remember(o, bone)

def cyl_between(name, a, b, radius, mat, bone=None, vertices=24):
    a, b = Vector(a), Vector(b)
    d = b-a
    mid = (a+b)/2
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=d.length, location=mid)
    o = bpy.context.object
    o.name = name
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = d.to_track_quat('Z', 'Y')
    o.data.materials.append(mat)
    bevel = o.modifiers.new("Rounded edges", "BEVEL")
    bevel.width = min(radius*0.35, 0.08)
    bevel.segments = 3
    o.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
    return remember(o, bone)

# -------------------- Body and outfit --------------------
uv("Torso hoodie", (0, 0, 2.05), (0.72, 0.43, 0.78), yellow, "spine")
uv("Hood behind neck", (0, 0.27, 2.63), (0.49, 0.28, 0.42), yellow, "spine")
uv("Neck", (0, 0, 2.88), (0.23, 0.22, 0.28), skin, "head")
uv("Head", (0, -0.015, 3.48), (0.68, 0.57, 0.73), skin, "head")
for side, x in (("L", -0.255), ("R", 0.255)):
    uv(f"{side} eye white", (x, -0.525, 3.60), (0.19, 0.095, 0.235), white, "head")
    uv(f"{side} iris", (x+0.015, -0.609, 3.59), (0.092, 0.045, 0.12), iris, "head")
    uv(f"{side} pupil", (x+0.02, -0.648, 3.59), (0.048, 0.025, 0.075), black, "head")
    uv(f"{side} eye sparkle", (x-0.012, -0.672, 3.64), (0.025, 0.012, 0.03), white, "head")
uv("Small nose", (0, -0.585, 3.38), (0.085, 0.10, 0.075), skin_light, "head")
curve = bpy.data.curves.new("Gentle smile curve", 'CURVE')
curve.dimensions = '3D'
curve.bevel_depth = 0.018
curve.bevel_resolution = 4
sp = curve.splines.new('BEZIER')
sp.bezier_points.add(2)
for bp, co in zip(sp.bezier_points, [(-0.19,-0.552,3.23),(0,-0.59,3.18),(0.19,-0.552,3.23)]):
    bp.co = co
    bp.handle_left_type = 'AUTO'
    bp.handle_right_type = 'AUTO'
mouth = bpy.data.objects.new("Warm friendly smile", curve)
bpy.context.collection.objects.link(mouth)
mouth.data.materials.append(pink)
remember(mouth, "head")

uv("Hair cap", (0, 0.025, 4.02), (0.68, 0.55, 0.34), hair, "head")
for row, z in enumerate((3.99, 4.15, 4.27)):
    count = 9 if row < 2 else 7
    for i in range(count):
        x = (i-(count-1)/2)*0.145
        y = -0.30 + 0.035*(i%2)
        uv(f"Hair curl {row}-{i}", (x, y, z + 0.025*math.sin(i*2)), (0.12,0.12,0.13), hair_hi if i%3==0 else hair, "head", 20, 12)
cube_bevel("Overall bib", (0,-0.405,2.30), (0.72,0.16,0.53), blue, 0.09, "spine")
cube_bevel("Overall left strap", (-0.26,-0.405,2.66), (0.16,0.14,0.48), blue, 0.06, "spine")
cube_bevel("Overall right strap", (0.26,-0.405,2.66), (0.16,0.14,0.48), blue, 0.06, "spine")
for x in (-0.26,0.26):
    uv("Overall brass button", (x,-0.50,2.83), (0.055,0.025,0.055), yellow, "spine")
cube_bevel("Overall pocket", (0,-0.505,2.27), (0.30,0.035,0.20), blue_light, 0.035, "spine")

for side, s in (("L",-1),("R",1)):
    shoulder=(s*0.58,0,2.48)
    elbow=(s*0.88,-0.015,2.12)
    wrist=(s*1.00,-0.10,1.82)
    cyl_between(f"{side} upper hoodie sleeve", shoulder, elbow, 0.22, yellow, f"{side.lower()}_upper_arm")
    uv(f"{side} elbow", elbow, (0.20,0.20,0.20), yellow, f"{side.lower()}_upper_arm")
    cyl_between(f"{side} lower sleeve", elbow, wrist, 0.16, yellow, f"{side.lower()}_forearm")
    uv(f"{side} hand", (s*1.02,-0.12,1.69), (0.16,0.13,0.18), skin, f"{side.lower()}_hand")
    for j in range(4):
        fx=s*(0.91+j*0.07)
        uv(f"{side} finger {j}", (fx,-0.15,1.57+0.015*(j%2)), (0.045,0.055,0.10), skin, f"{side.lower()}_hand", 16, 10)
for side, x in (("L",-0.29),("R",0.29)):
    cyl_between(f"{side} overall trouser", (x,0,1.72), (x,-0.015,0.78), 0.22, blue, f"{side.lower()}_leg")
    uv(f"{side} sneaker sole", (x,-0.16,0.28), (0.27,0.43,0.12), sole, f"{side.lower()}_foot")
    uv(f"{side} colorful sneaker", (x,-0.18,0.40), (0.25,0.39,0.19), shoe_red, f"{side.lower()}_foot")
    cube_bevel(f"{side} sneaker tongue", (x,-0.48,0.48), (0.16,0.045,0.16), white, 0.04, f"{side.lower()}_foot")

# -------------------- Armature --------------------
arm_data = bpy.data.armatures.new("Companion_Rig")
arm = bpy.data.objects.new("Companion_Rig", arm_data)
bpy.context.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm
arm.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
bones = [
    ("root",(0,0,0.15),(0,0,1.0),None),
    ("spine",(0,0,1.0),(0,0,2.85),"root"),
    ("head",(0,0,2.85),(0,0,3.85),"spine"),
    ("l_upper_arm",(-0.58,0,2.48),(-0.88,0,2.12),"spine"),
    ("l_forearm",(-0.88,0,2.12),(-1.0,-0.1,1.82),"l_upper_arm"),
    ("l_hand",(-1.0,-0.1,1.82),(-1.02,-0.12,1.58),"l_forearm"),
    ("r_upper_arm",(0.58,0,2.48),(0.88,0,2.12),"spine"),
    ("r_forearm",(0.88,0,2.12),(1.0,-0.1,1.82),"r_upper_arm"),
    ("r_hand",(1.0,-0.1,1.82),(1.02,-0.12,1.58),"r_forearm"),
    ("l_leg",(-0.29,0,1.72),(-0.29,0,0.78),"root"),
    ("r_leg",(0.29,0,1.72),(0.29,0,0.78),"root"),
    ("l_foot",(-0.29,0,0.78),(-0.29,-0.25,0.28),"l_leg"),
    ("r_foot",(0.29,0,0.78),(0.29,-0.25,0.28),"r_leg"),
]
for name, head, tail, parent in bones:
    b=arm_data.edit_bones.new(name)
    b.head=head; b.tail=tail
    if parent: b.parent=arm_data.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')

for obj, bone in parts.values():
    if bone and bone in arm.data.bones:
        world = obj.matrix_world.copy()
        obj.parent = arm
        obj.parent_type = 'BONE'
        obj.parent_bone = bone
        obj.matrix_world = world

def key_pose(frame, bone_name, rot):
    p=arm.pose.bones[bone_name]
    p.rotation_mode='XYZ'
    p.rotation_euler=rot
    p.keyframe_insert(data_path="rotation_euler", frame=frame, group=bone_name)

# -------------------- Simple idle + wave actions --------------------
scene=bpy.context.scene
scene.frame_start=1
scene.frame_end=48
for f, angle in ((1,0.0),(13,0.025),(25,0.0),(37,-0.025),(48,0.0)):
    key_pose(f,"head",(0,angle,0))
    key_pose(f,"spine",(0,0,angle*0.35))
idle=arm.animation_data.action if arm.animation_data else None
if idle:
    idle.name="Idle_Gentle_Sway"
bpy.ops.object.mode_set(mode='OBJECT')
if arm.animation_data:
    arm.animation_data.action=None
for f, rot in ((1,(0,0,0)),(12,(-0.35,0,-0.65)),(24,(-0.35,0,0.65)),(36,(-0.35,0,-0.65)),(48,(0,0,0))):
    key_pose(f,"r_upper_arm",rot)
    key_pose(f,"r_forearm",(-0.45,0,0))
wave=arm.animation_data.action
if wave:
    wave.name="Wave_Greeting"

# -------------------- Child-friendly touch reaction animations --------------------
def create_hit_action(name, target_rotations):
    """Create recoil -> held pose -> recovery keys instead of a static pose."""
    action = bpy.data.actions.new(name)
    arm.animation_data.action = action
    frames = (1, 4, 9, 15, 22, 28)
    strength = (0.0, 0.55, 1.0, 0.72, 0.28, 0.0)
    for frame, amount in zip(frames, strength):
        for pose_bone in arm.pose.bones:
            pose_bone.rotation_mode = 'XYZ'
            pose_bone.rotation_euler = (0.0, 0.0, 0.0)
        for bone_name, target in target_rotations.items():
            pose_bone = arm.pose.bones.get(bone_name)
            if pose_bone:
                pose_bone.rotation_mode = 'XYZ'
                pose_bone.rotation_euler = tuple(float(value) * amount for value in target)
        for pose_bone in arm.pose.bones:
            pose_bone.keyframe_insert(data_path="rotation_euler", frame=frame, group=pose_bone.name)
    for curve in getattr(action, "fcurves", []):
            for key in curve.keyframe_points:
                key.interpolation = 'BEZIER'
    return action

hit_anims = {
    "Flinch": {"head": (-0.28, 0.0, 0.16), "spine": (-0.16, 0.0, -0.08), "r_upper_arm": (-0.30, 0.0, 0.18)},
    "Tickle": {"head": (0.12, 0.0, -0.18), "spine": (0.08, 0.0, 0.12), "l_upper_arm": (-0.42, 0.0, -0.25), "r_upper_arm": (-0.42, 0.0, 0.25)},
    "Dizzy": {"head": (0.12, 0.0, 0.42), "spine": (0.04, 0.0, -0.18), "l_upper_arm": (-0.22, 0.0, -0.18), "r_upper_arm": (-0.22, 0.0, 0.18)},
    "Hide": {"head": (0.22, 0.0, 0.0), "spine": (0.14, 0.0, 0.0), "l_upper_arm": (-1.05, 0.0, -0.45), "r_upper_arm": (-1.05, 0.0, 0.45)},
    "Ouch": {"head": (-0.20, 0.0, 0.0), "spine": (-0.12, 0.0, 0.0), "l_upper_arm": (-0.32, 0.0, 0.22), "r_upper_arm": (-0.32, 0.0, -0.22)}
}
for name, rotations in hit_anims.items():
    create_hit_action(name, rotations)

# -------------------- Camera, lights, ground --------------------
def aim(obj, point):
    obj.rotation_euler=(Vector(point)-obj.location).to_track_quat('-Z','Y').to_euler()

bpy.ops.object.camera_add(location=(5.8,-9.5,4.2))
cam=bpy.context.object
cam.name="Presentation_Camera"
aim(cam,(0,-0.05,2.15))
cam.data.type='ORTHO'
cam.data.ortho_scale=5.25
scene.camera=cam

bpy.ops.object.light_add(type='AREA', location=(1.5,-4.5,7))
key=bpy.context.object; key.name="Large soft key"; key.data.energy=650; key.data.shape='DISK'; key.data.size=5
aim(key,(0,0,2))
bpy.ops.object.light_add(type='AREA', location=(-4,1,4.5))
fill=bpy.context.object; fill.name="Soft rim"; fill.data.energy=450; fill.data.size=4
aim(fill,(0,0,2.3))
bpy.ops.object.light_add(type='AREA', location=(4,3,3.5))
rim=bpy.context.object; rim.name="Warm rim"; rim.data.energy=500; rim.data.size=3
aim(rim,(0,0,2.5))

ground_mat=material("Studio floor", (0.055,0.075,0.12))
bpy.ops.mesh.primitive_plane_add(size=200, location=(0,0,0.08))
floor=bpy.context.object; floor.name="Studio floor"; floor.data.materials.append(ground_mat)

scene.render.engine='BLENDER_EEVEE_NEXT' if hasattr(bpy.types, "SceneEEVEE") else 'BLENDER_EEVEE'
scene.render.resolution_x=1024
scene.render.resolution_y=1024
scene.render.resolution_percentage=100
scene.world.color=(0.12,0.12,0.12)

# Select rig on open.
bpy.ops.object.select_all(action='DESELECT')
arm.select_set(True)
bpy.context.view_layer.objects.active=arm

# Save native project and export GLB.
out_dir=bpy.path.abspath("//")
blend_path=out_dir+"companion_character.blend"
glb_path=out_dir+"companion_character.glb"
bpy.ops.wm.save_as_mainfile(filepath=blend_path)
bpy.ops.export_scene.gltf(
    filepath=glb_path,
    export_format='GLB',
    export_animations=True,
    export_animation_mode='ACTIONS',  # সব Action (Idle/Wave/Flinch/Hide...) GLB-তে যায়
    export_skins=True,
    export_morph=True,
    export_materials='EXPORT',
)
print("Created:", blend_path, glb_path)
