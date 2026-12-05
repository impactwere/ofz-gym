# OFZ Gym · piezas 3D para la web, renderizadas en segundo plano:
#   blender -b --factory-startup --python ofz3d.py -- <pieza> <salida> [frames] [tam] [muestras]
# piezas: mancuerna (giro de 'frames' fotogramas), pesa, discos, pin
import bpy, sys, math, os
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:]
PIEZA, SALIDA = args[0], args[1]
FRAMES = int(args[2]) if len(args) > 2 else 1
TAM = int(args[3]) if len(args) > 3 else 1000
MUESTRAS = int(args[4]) if len(args) > 4 else 96
AQUI = os.path.dirname(os.path.abspath(__file__))

bpy.ops.wm.read_factory_settings(use_empty=True)
esc = bpy.context.scene

# ---------------------------------------------------------------- materiales
def principled(m):
    return next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')

def mat(nombre, color, rugosidad=0.5, metal=0.0, coat=0.0):
    m = bpy.data.materials.new(nombre); m.use_nodes = True
    p = principled(m)
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Roughness'].default_value = rugosidad
    p.inputs['Metallic'].default_value = metal
    if coat:
        for k in ('Coat Weight', 'Clearcoat'):
            if k in p.inputs: p.inputs[k].default_value = coat; break
    return m

NARANJA = mat('naranja', (1.0, 0.105, 0.013), 0.32, coat=0.4)
GOMA = mat('goma', (0.008, 0.008, 0.009), 0.55)
GOMA_BRILLO = mat('goma_brillo', (0.012, 0.012, 0.014), 0.3, coat=0.35)
CROMO = mat('cromo', (0.9, 0.9, 0.92), 0.12, metal=1.0)
CROMO_MATE = mat('cromo_mate', (0.75, 0.75, 0.78), 0.32, metal=1.0)
BLANCO = mat('blanco', (0.9, 0.88, 0.85), 0.4)

def pon(o, m):
    o.data.materials.clear(); o.data.materials.append(m)
    return o

def suave(o, bisel=0.006, segs=3):
    b = o.modifiers.new('bisel', 'BEVEL'); b.width = bisel; b.segments = segs; b.limit_method = 'ANGLE'
    try: bpy.context.view_layer.objects.active = o; bpy.ops.object.shade_smooth_by_angle()
    except Exception:
        try: bpy.ops.object.shade_smooth()
        except Exception: pass
    return o

def cil(r, prof, loc, rot=(0, math.radians(90), 0), v=96, m=None, bisel=0.006):
    bpy.ops.mesh.primitive_cylinder_add(vertices=v, radius=r, depth=prof, location=loc, rotation=rot)
    o = bpy.context.object
    if m: pon(o, m)
    return suave(o, bisel)

def toro(R, r, loc, rot=(0, math.radians(90), 0), m=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=96, minor_segments=24, location=loc, rotation=rot)
    o = bpy.context.object
    if m: pon(o, m)
    try: bpy.ops.object.shade_smooth()
    except Exception: pass
    return o

FUENTE = bpy.data.fonts.load(os.path.join(AQUI, 'barlow-800i.ttf'))
def texto(cuerpo, tam, loc, rot, m, extr=0.008):
    c = bpy.data.curves.new('t', 'FONT'); c.body = cuerpo; c.font = FUENTE; c.size = tam
    c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.extrude = extr; c.bevel_depth = 0.0015; c.bevel_resolution = 2
    o = bpy.data.objects.new('texto', c); bpy.context.collection.objects.link(o)
    o.location = loc; o.rotation_euler = rot
    o.data.materials.append(m)
    return o

def agrupar(objs, nombre):
    e = bpy.data.objects.new(nombre, None); bpy.context.collection.objects.link(e)
    for o in objs: o.parent = e
    return e

# ---------------------------------------------------------------- piezas
def disco(x, r, grosor, lado, rotulo=None):
    """Disco de goma negra con aro naranja y rótulo en la cara exterior (lado = +1 / -1)."""
    objs = [cil(r, grosor, (x, 0, 0), m=GOMA, bisel=0.012)]
    cara = x + lado * grosor / 2
    objs.append(toro(r * 0.83, 0.008, (cara, 0, 0), m=NARANJA))
    objs.append(cil(r * 0.3, 0.012, (cara, 0, 0), m=GOMA_BRILLO, bisel=0.003))
    if rotulo:
        rot = (math.radians(90), 0, math.radians(90 if lado > 0 else -90))
        objs.append(texto(rotulo, r * 0.5, (cara + lado * 0.004, 0, r * 0.56), rot, NARANJA))
        objs.append(texto('GYM', r * 0.22, (cara + lado * 0.004, 0, -r * 0.55), rot, NARANJA, extr=0.005))
    return objs

def mancuerna():
    o = [cil(0.032, 0.36, (0, 0, 0), m=CROMO_MATE, bisel=0.002)]           # empuñadura
    for i in range(-7, 8):                                                   # moleteado: anillos finos
        o.append(toro(0.0335, 0.0022, (i * 0.019, 0, 0), m=CROMO))
    for s in (-1, 1):
        o.append(cil(0.05, 0.03, (s * 0.195, 0, 0), m=NARANJA, bisel=0.008))  # tope
        o += disco(s * 0.245, 0.2, 0.07, s)
        o += disco(s * 0.31, 0.155, 0.06, s, rotulo='OFZ')
        o.append(cil(0.045, 0.05, (s * 0.365, 0, 0), m=NARANJA, bisel=0.01))  # cierre
        o.append(cil(0.034, 0.03, (s * 0.4, 0, 0), m=CROMO, bisel=0.006))     # punta
    return agrupar(o, 'pieza')

def pesa():
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=0.2, location=(0, 0, 0))
    cuerpo = bpy.context.object; cuerpo.scale = (1, 1, 0.96); pon(cuerpo, GOMA_BRILLO)
    bis = cuerpo.modifiers.new('corte', 'BOOLEAN')
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, -0.42)); caja = bpy.context.object; caja.scale = (1, 1, 0.5); caja.hide_render = True; caja.hide_viewport = True
    bis.object = caja; bis.operation = 'DIFFERENCE'
    for pol in cuerpo.data.polygons: pol.use_smooth = True
    # asa: curva con grosor
    cv = bpy.data.curves.new('asa', 'CURVE'); cv.dimensions = '3D'; cv.bevel_depth = 0.028; cv.bevel_resolution = 8
    sp = cv.splines.new('BEZIER'); pts = [(-0.11, 0, 0.12), (-0.13, 0, 0.3), (0, 0, 0.37), (0.13, 0, 0.3), (0.11, 0, 0.12)]
    sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts):
        bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    asa = bpy.data.objects.new('asa', cv); bpy.context.collection.objects.link(asa); asa.data.materials.append(GOMA_BRILLO)
    banda = toro(0.12, 0.014, (0, 0, -0.17), rot=(0, 0, 0), m=NARANJA)
    t = texto('OFZ', 0.13, (0, -0.2, -0.015), (math.radians(90), 0, 0), NARANJA, extr=0.012)
    return agrupar([cuerpo, asa, banda, t], 'pieza')

def discos():
    o = []
    for i, (r, g) in enumerate([(0.25, 0.06), (0.22, 0.055), (0.19, 0.05), (0.15, 0.045)]):
        z = sum(x[1] for x in [(0.25, 0.06), (0.22, 0.055), (0.19, 0.05), (0.15, 0.045)][:i]) + g / 2
        d = disco(0, r, g, 1, rotulo='OFZ' if i == 3 else None)
        e = agrupar(d, f'd{i}'); e.rotation_euler = (0, math.radians(-90), math.radians(i * 23)); e.location = (0, 0, z)
        o.append(e)
    return agrupar(o, 'pieza')

def pin():
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=0.16, location=(0, 0, 0.3)); a = pon(bpy.context.object, NARANJA)
    bpy.ops.mesh.primitive_cone_add(vertices=96, radius1=0.135, radius2=0.0, depth=0.3, location=(0, 0, 0.13), rotation=(math.radians(180), 0, 0)); b = pon(bpy.context.object, NARANJA)
    for x in (a, b):
        for pol in x.data.polygons: pol.use_smooth = True
    c = cil(0.065, 0.03, (0, -0.15, 0.31), rot=(math.radians(90), 0, 0), m=GOMA_BRILLO, bisel=0.008)
    return agrupar([a, b, c], 'pieza')

pieza = {'mancuerna': mancuerna, 'pesa': pesa, 'discos': discos, 'pin': pin}[PIEZA]()

# ---------------------------------------------------------------- luz y cámara
mundo = bpy.data.worlds.new('mundo'); esc.world = mundo; mundo.use_nodes = True
fondo = next(n for n in mundo.node_tree.nodes if n.type == 'BACKGROUND'); fondo.inputs[0].default_value = (0.012, 0.012, 0.014, 1); fondo.inputs[1].default_value = 1

def luz(nombre, tipo, energia, loc, color=(1, 1, 1), tam=1.0):
    d = bpy.data.lights.new(nombre, tipo); d.energy = energia; d.color = color
    if tipo == 'AREA': d.size = tam
    o = bpy.data.objects.new(nombre, d); bpy.context.collection.objects.link(o); o.location = loc
    t = o.constraints.new('TRACK_TO'); t.target = pieza; t.track_axis = 'TRACK_NEGATIVE_Z'; t.up_axis = 'UP_Y'
    return o

luz('clave', 'AREA', 320, (1.2, -1.6, 1.6), tam=1.4)
luz('relleno', 'AREA', 60, (-1.8, -1.0, 0.4), color=(0.85, 0.9, 1.0), tam=2.0)
luz('contra_naranja', 'AREA', 300, (-0.6, 1.6, 0.9), color=(1.0, 0.36, 0.08), tam=1.0)
luz('contra_ambar', 'AREA', 90, (1.4, 1.4, 0.5), color=(1.0, 0.6, 0.15), tam=0.8)

# placas que solo se ven en los reflejos del cromo
def placa(loc, tam, fuerza, color=(1, 1, 1)):
    bpy.ops.mesh.primitive_plane_add(size=tam, location=loc); p = bpy.context.object
    m = bpy.data.materials.new('placa'); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes):
        if n.type != 'OUTPUT_MATERIAL': nt.nodes.remove(n)
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value = (*color, 1); em.inputs[1].default_value = fuerza
    nt.links.new(em.outputs[0], next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL').inputs[0])
    p.data.materials.append(m); p.visible_camera = False; p.visible_shadow = False
    t = p.constraints.new('TRACK_TO'); t.target = pieza; t.track_axis = 'TRACK_Z'; t.up_axis = 'UP_Y'
placa((0, -1.2, 1.6), 1.6, 6)
placa((-1.6, 0.6, 0.6), 1.2, 4, (1.0, 0.4, 0.12))

cam_d = bpy.data.cameras.new('cam'); cam_d.lens = 70
cam = bpy.data.objects.new('cam', cam_d); bpy.context.collection.objects.link(cam); esc.camera = cam
pos = {'mancuerna': (0, -2.5, 0.62), 'pesa': (0.55, -2.0, 0.75), 'discos': (0.6, -1.25, 0.85), 'pin': (0.4, -1.8, 0.75)}[PIEZA]
cam.location = pos
mira = bpy.data.objects.new('mira', None); bpy.context.collection.objects.link(mira)
mira.location = {'mancuerna': (0, 0, 0), 'pesa': (0, 0, 0.06), 'discos': (0, 0, 0.1), 'pin': (0, 0, 0.18)}[PIEZA]
t = cam.constraints.new('TRACK_TO'); t.target = mira; t.track_axis = 'TRACK_NEGATIVE_Z'; t.up_axis = 'UP_Y'

if PIEZA == 'mancuerna':
    pieza.rotation_euler = (math.radians(-8), 0, 0)
    gira = bpy.data.objects.new('gira', None); bpy.context.collection.objects.link(gira); pieza.parent = gira
    A0 = math.radians(float(os.environ.get('ANGULO', '0')))
    gira.rotation_euler = (0, 0, A0); gira.keyframe_insert('rotation_euler', index=2, frame=1)
    gira.rotation_euler = (0, 0, A0 + 2 * math.pi); gira.keyframe_insert('rotation_euler', index=2, frame=FRAMES + 1)
    for fc in (gira.animation_data.action.fcurves if hasattr(gira.animation_data.action, 'fcurves') else []):
        for k in fc.keyframe_points: k.interpolation = 'LINEAR'
    try:  # Blender 5: acciones por capas
        for capa in gira.animation_data.action.layers:
            for tira in capa.strips:
                for cb in tira.channelbags:
                    for fc in cb.fcurves:
                        for k in fc.keyframe_points: k.interpolation = 'LINEAR'
    except Exception: pass
elif PIEZA == 'discos':
    pieza.rotation_euler = (0, 0, math.radians(12))

# ---------------------------------------------------------------- render
esc.render.engine = 'CYCLES'
esc.cycles.device = 'CPU'
esc.cycles.samples = MUESTRAS
esc.cycles.use_denoising = True
esc.render.film_transparent = True
esc.render.resolution_x = TAM; esc.render.resolution_y = int(TAM * (0.62 if PIEZA == 'mancuerna' else 1))
esc.render.image_settings.file_format = 'PNG'; esc.render.image_settings.color_mode = 'RGBA'
try: esc.view_settings.view_transform = 'AgX'; esc.view_settings.look = 'AgX - Punchy'
except Exception: pass
esc.frame_start = 1; esc.frame_end = FRAMES
if FRAMES == 1:
    esc.render.filepath = SALIDA; bpy.ops.render.render(write_still=True)
else:
    esc.render.filepath = SALIDA + '_'; bpy.ops.render.render(animation=True)
print('LISTO', PIEZA)
