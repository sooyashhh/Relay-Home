"""Build the Relay flat from metres, render offline light passes, export real geometry.
Run with Blender 5.1 bpy. No external models or texture downloads.
"""
import bpy, random, math, sys, json
from pathlib import Path
from math import sin, cos, pi
from mathutils import Vector
random.seed(24)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
out=Path('apps/web/src/home')
out.mkdir(exist_ok=True)
scene.render.engine='CYCLES'
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.render.resolution_percentage=100
scene.cycles.samples=12 if '--quick' in sys.argv else 42
scene.cycles.use_denoising=True
scene.cycles.max_bounces=5
scene.cycles.transparent_max_bounces=4
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
prefs=bpy.context.preferences.addons['cycles'].preferences
try:
    prefs.compute_device_type='CUDA'
    devices=prefs.get_devices_for_type('CUDA')
    for d in devices: d.use=d.type=='CUDA'
    if any(d.use for d in devices):scene.cycles.device='GPU'
except Exception as e: print(e)
print('Render device',scene.cycles.device,flush=True)
world=bpy.data.worlds.new('Sky')
world.use_nodes=True
scene.world=world
sky=world.node_tree.nodes.get('Background')
materials={}
def rgb(color):
    return [((int(color[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4)]+[1]
def mat(color,kind=''):
    key=color+kind
    if key in materials:return materials[key]
    m=bpy.data.materials.new(key)
    m.use_nodes=True
    ns=m.node_tree.nodes
    link=m.node_tree.links.new
    p=ns.get('Principled BSDF')
    p.inputs['Base Color'].default_value=rgb(color)
    p.inputs['Roughness'].default_value=.28 if kind in ('metal','china') else .69
    if kind=='metal':p.inputs['Metallic'].default_value=.67
    if kind=='lamp':
        p.inputs['Emission Color'].default_value=rgb(color)
        p.inputs['Emission Strength'].default_value=2.5
    if kind in ('oak','linen','stone'):
        coord=ns.new('ShaderNodeTexCoord')
        scale=ns.new('ShaderNodeVectorMath')
        scale.operation='MULTIPLY'
        scale.inputs[1].default_value=(1.7,35,19) if kind=='oak' else ((134,134,70) if kind=='linen' else (4,4,4))
        link(coord.outputs['Object'],scale.inputs[0])
        n=ns.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value=1
        n.inputs['Detail'].default_value=4
        link(scale.outputs[0],n.inputs[0])
        ramp=ns.new('ShaderNodeValToRGB')
        for v,f in zip(ramp.color_ramp.elements,(.44,1.34)):
            v.color=[c*f for c in rgb(color)[:3]]+[1]
        link(n.outputs['Fac'],ramp.inputs[0])
        link(ramp.outputs[0],p.inputs['Base Color'])
        bump=ns.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value=.32
        bump.inputs['Distance'].default_value=.008 if kind=='linen' else .003
        link(n.outputs['Fac'],bump.inputs['Height'])
        link(bump.outputs[0],p.inputs['Normal'])
    materials[key]=m
    return m
# Small reusable meshes. Local coordinates use x to the right, z towards the entrance side of the page.
shapes={}
instances=[]
def mesh(name,v,f):
    me=bpy.data.meshes.new(name)
    me.from_pydata(v,[],f)
    me.update()
    me.materials.append(None)
    return me
def put(key,x,z,b,w,d,h,c,k='',a=0,r=0,tilt=0):
    o=bpy.data.objects.new('piece',shapes[key])
    scene.collection.objects.link(o)
    o.location=(x,-z,b+h/2)
    o.scale=(w,d,h)
    o.rotation_euler=(0,tilt,a)
    o.material_slots[0].link='OBJECT'
    o.material_slots[0].material=mat(c,k)
    if r:
        # A size-specific bevel keeps the moulding round even on long boards.
        o.scale=(1,1,1)
        s=(w,d,h,r)
        if s not in shapes:
            me=shapes['box'].copy()
            for v in me.vertices:
                v.co.x*=w;v.co.y*=d;v.co.z*=h
            shapes[s]=me
        o.data=shapes[s]
        o.material_slots[0].link='OBJECT'
        o.material_slots[0].material=mat(c,k)
        mod=o.modifiers.new('Rounded edges','BEVEL')
        mod.width=min(r,min(w,d,h)*.48)
        mod.segments=4
        mod.harden_normals=True
    instances.append([key,x,z,b,w,d,h,c,k,a,r,tilt])
    return o
shapes['box']=mesh('cabinet',[(i*.5,j*.5,l*.5) for l in [-1,1] for j in [-1,1] for i in [-1,1]],
    [(0,2,3,1),(4,5,7,6),(0,1,5,4),(3,2,6,7),(1,3,7,5),(2,0,4,6)])
def lathe(name,profile,n=28):
    vs=[(.5*r*cos(i*2*pi/n),.5*r*sin(i*2*pi/n),z-.5) for r,z in profile for i in range(n)]
    fs=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(profile)-1) for i in range(n)]
    fs+=[tuple(reversed(range(n))),tuple(range(len(vs)-n,len(vs)))]
    shapes[name]=mesh(name,vs,fs)
    for p in list(shapes[name].polygons)[:-2]:p.use_smooth=True
lathe('round',[(.95,0),(1,.04),(1,.96),(.95,1)])
lathe('plate',[(.57,0),(.99,.83),(1,1),(.92,.96),(.69,.4),(.56,.35)])
lathe('pot',[(.7,0),(1,.95),(.99,1),(.84,1),(.84,.91)])
lathe('ball',[(max(.01,sin(i*pi/14)),(1-cos(i*pi/14))/2) for i in range(15)],16)
def box(x,z,b,w,d,h,c,k='',r=0,a=0):
    return put('box',x,z,b,w,d,h,c,k,a,r)
def disc(x,z,b,r,h,c,k='',s='round'):
    return put(s,x,z,b,r*2,r*2,h,c,k)
def soft(x,z,b,w,d,h,c,a=0):return box(x,z,b,w,d,h,c,'linen',min(h*.45,.11),a)
def light(x,z,h,energy,color,size,kind='AREA'):
    data=bpy.data.lights.new('light',kind)
    data.energy=energy
    data.color=rgb(color)[:3]
    if kind=='AREA': data.size=size
    else: data.shadow_soft_size=size
    o=bpy.data.objects.new('source',data)
    scene.collection.objects.link(o)
    o.location=(x,-z,h)
    return o
def plant(x,z,b,r):
    disc(x,z,b,r*.5,r*.72,'B47A57','', 'pot')
    disc(x,z,b+r*.7,r*.41,.012,'422E23')
    for i in range(24):
        a=i*2.4
        l=r*(.6+random.random()*.71)
        put('ball',x+l*.38*cos(a),z-l*.38*sin(a),b+r*(.8+i*.014),l,l*.38,r*.14,random.choice(['486B35','54763B','294627','84A755','245645']),'',a,0,-.25-i*.022)
oak='A56940';cream='F3E9D9';coal='2D3230';brass='C8A162';white='FCF9F2'
def books(x,z,b,a=0):
    for j,col in enumerate(['A5512C',cream,'2C544E']):
        box(x,z,b+j*.032,.29,.196,.032,col,'',.006,a+j*.11)
        box(x,z,b+j*.032+.005,.286,.19,.021,cream,'',0,a+j*.11)
def rug(x,z,w,d,c,trim):
    soft(x,z,.012,w,d,.024,c)
    for m in (.065,.105):
        for s in (-1,1):
            box(x,z+s*(d/2-m),.036,w-2*m,.013,.002,trim)
            box(x+s*(w/2-m),z,.036,.013,d-2*m,.002,trim)
    for j in range(1,int(d*20)):
        for s in [-1,1]:
            box(x+s*(w/2+.025),z-d/2+j*.05,.015,.055,.023,.008,c,'',0,random.uniform(-.14,.14))
# Solid base, individually jointed oak boards and honed stone tiles
box(4.65,3.6,-.24,9.58,7.48,.21,'554336','',.035)
for i in range(37):
    z=i*7.2/37
    x=-random.random()*2.2
    while x<9.3:
        right=min(x+2.28,9.3)
        lo=max(0,x)
        if right-lo>.004:box((lo+right)/2,z+.097,-.032,right-lo-.003,.192,.032,random.choice(['C59870','D2AB82','CCA077','C3956C','D7AF80','BF9069']),'oak',.0015)
        x=right
for x,z,w,d,n,m in [(3.6,0,1.9,3.44,4,7),(5.79,3.4,3.51,3.8,6,6)]:
    for i in range(n):
        for j in range(m):box(x+(i+.5)*w/n,z+(j+.5)*d/m,0,w/n-.011,d/m-.011,.012,random.choice(['D9D1C3','CFC7B9','C8C1B4']),'stone',.004)
def wall(x,z,w,d,h=.89):
    box(x+w/2,z+d/2,-.05,w,d,h,cream,'',.012)
    box(x+w/2,z+d/2,h-.05,w+.014,d+.014,.045,'414544','',.008)
for seg in [(-.13,-.13,9.56,.15),(-.13,7.18,9.56,.15),(-.13,0,.15,3.5),(-.13,4.48,.15,2.72),(9.28,0,.15,7.2),
            (3.55,0,.12,3.45),(5.45,0,.12,3.45),(0,3.35,2.6,.13),(3.55,3.35,1.07,.13),(5.45,3.35,.4,.13),(6.78,3.35,2.55,.13),(5.74,4.46,.13,2.76)]:
    wall(*seg)
box(.41,3.54,.02,.93,.06,.75,'74472C','oak',.01)
disc(.8,3.56,.76,.03,.035,brass,'metal')
rug(.46,4,.77,.58,'84664F','C3AD83')
# Linen drapes, lamp tables, layered mattresses and quilts
for x,col,accent in [(1.48,'8D9E82','AD653E'),(7.41,'667D87','D4A05D')]:
    rug(x,1.8,2.63,2.56,'DFCCAC','A38265')
    for j in range(26):
        box(x-1.03+j*.082,.095,.08,.081,.12,.93,'91603E','oak',.009)
    box(x,1.35,.07,1.91,2.31,.32,'745239','oak',.042)
    soft(x,1.35,.39,1.86,2.27,.24,cream)
    soft(x,1.68,.606,1.98,1.72,.215,col)
    soft(x,1,.754,1.99,.32,.103,'F3E9D9')
    for i in range(40):
        soft(x-.975+.05*i,2.17+.012*sin(i*.39),.787,.056,.52,.068+.009*sin(i*.71),accent if i%15!=2 else 'DEC69F')
    for p in (-1,1):
        for i in range(20):
            box(x-.949+i*.1,2.17+p*.285,.817,.026,.073,.013,'E2CDA8','linen',.006,.12*sin(i))
    for j in [-1,1]:
        soft(x+j*.446,.55,.60,.86,.56,.24,white,.035*j)
        soft(x+j*.392,.735,.748,.71,.414,.16,'E6D8BF',-.06*j)
        off=x+j*1.25
        box(off,.47,.02,.49,.6,.46,'865133','oak',.027)
        disc(off,.46,.48,.107,.02,brass,'metal')
        disc(off,.46,.50,.018,.23,brass,'metal')
        disc(off,.46,.71,.164,.2,'FFE0A2','lamp','pot')
        disc(off,.46,.915,.096,.01,'FFF1D1','lamp')
    soft(x,.89,.88,.7,.24,.13,accent,.023)
    plant(x+1.49,2.85,.043,.32)
    for i in range(17):
        z=1.02+i*.112
        box(.075 if x<4 else 9.205,z,.032,.1+(i%3)*.035,.13,.83,white,'linen',.05)
# Bath and vanity
box(4.54,.60,.02,1.6,.94,.5,white,'china',.11)
box(4.54,.60,.52,1.38,.74,.04,'8BADA8','china',.018)
box(4.54,.60,.56,1.32,.67,.015,'B3D5CD','china')
disc(4.02,.59,.58,.066,.014,coal,'metal')
box(3.98,.31,.58,.042,.37,.06,brass,'metal',.01)
box(3.96,2.25,.02,.50,1.04,.63,'987053','oak',.018)
box(3.96,2.25,.65,.52,1.06,.045,cream,'stone')
disc(3.98,2.35,.70,.22,.10,white,'china','plate')
disc(3.98,2.35,.745,.023,.012,coal)
plant(3.95,1.91,.695,.128)
box(5.27,1.97,.04,.25,.51,.57,white,'china',.07)
put('ball',5.01,1.97,.08,.64,.49,.43,white,'china')
put('ball',4.97,1.97,.43,.51,.42,.066,'F4F2E8','china')
rug(4.58,1.36,1.12,.47,'70948D',cream)
# Living area, display shelf and reading nook
rug(2.22,5.61,3.15,2.54,'D8C7A4','987658')
for n in range(7):
    for j in range(3):
        box(1.7+j*.85,4.84+n*.258,.039,.127,.127,.004,'BDA481','linen',0,pi/4)
sofa='426259'
soft(.95,5.62,.08,1.04,2.35,.29,sofa)
soft(.52,5.62,.25,.26,2.36,.57,sofa)
for z in (4.55,6.69):soft(1.05,z,.27,.89,.22,.39,sofa)
for z in (4.98,5.62,6.26):
    soft(1.12,z,.355,.8,.645,.186,'648073')
    soft(.768,z,.51,.27,.64,.31,'4E7068')
for z,c,a in [(4.9,cream,.32),(5.14,'B96B40',-.18),(6.31,'E3C793',-.24)]:
    soft(.944,z,.64,.42,.421,.21,c,a)
plant(.36,6.92,.01,.39)
disc(2.59,5.63,.043,.33,.32,'644028','oak')
disc(2.59,5.63,.363,.54,.072,'9A6740','oak')
books(2.49,5.75,.438,-.4)
plant(2.7,5.46,.439,.16)
disc(2.32,5.5,.44,.065,.094,cream,'china')
disc(2.32,5.5,.536,.051,.008,'44281F')
box(2.68,6.94,.035,1.91,.395,.37,'9E6F4D','oak',.023)
books(2.05,6.94,.41)
plant(3.41,6.94,.41,.18)
box(2.7,6.99,.42,1.06,.065,.67,coal,'',.014)
box(.18,2.55,.012,.31,1.32,.56,'795137','oak',.018)
books(.19,2.72,.58,pi/2)
plant(.18,2.15,.58,.136)
# Four place settings, turned chair legs and linen seats
for x in (4.28,5.13):
    for z in (4.56,5.94):disc(x,z,.02,.05,.69,'7B5032','oak')
box(4.71,5.25,.70,1.11,1.64,.087,'B17D50','oak',.04)
for s in (-1,1):
    for z in (4.85,5.65):
        x=4.71+s*.776
        for dx in (-.18,.18):
            for dz in (-.176,.176):disc(x+dx,z+dz,.01,.024,.4,'583F2F')
        soft(x,z,.405,.5,.525,.108,'937662')
        box(x+s*.23,z,.453,.062,.52,.41,'5C4431','oak',.03)
        x=4.71+s*.319
        disc(x,z,.79,.198,.01,'735238','linen')
        disc(x,z,.801,.166,.048,white,'china','plate')
        disc(x,z,.829,.118,.018,'F5EADB','china','plate')
        for dz in (-.215,.215):box(x,z+dz,.79,.2,.017,.015,brass,'metal',.005)
        disc(x-s*.15,z+.2,.795,.058,.104,'576864','china','pot')
disc(4.71,5.25,.79,.169,.099,cream,'china','plate')
for i in range(5):
    disc(4.71+.085*cos(i*2.4),5.25+.085*sin(i*2.4),.845+i*.015,.067,.13,['C95A21','D6922C','848832'][i%3],'','ball')
# Kitchen with brushed fittings, cupboard reveals, induction rings and chopping board
for j in range(5):
    box(6.39+j*.615,6.85,.04,.61,.59,.78,'718075','',.01)
    box(8.92,3.96+j*.576,.04,.62,.57,.78,'718075','',.01)
box(7.66,6.84,.82,3.18,.667,.065,'EAE3D5','stone',.016)
box(8.916,5.03,.82,.67,2.993,.065,'EAE3D5','stone',.018)
box(7.81,3.89,.02,.88,.8,1.41,'99A09E','metal',.045)
box(7.81,4.31,1.30,.73,.04,.041,coal,'metal',.01)
box(6.87,6.798,.888,.88,.525,.029,'1C2122','china',.016)
for x in [6.67,7.07]:
    disc(x,6.76,.92,.156,.01,'7B8383','metal')
    disc(x,6.76,.931,.144,.006,'262D30')
    disc(x,6.76,.938,.02,.004,'969D99')
box(8.88,4.65,.89,.497,.84,.032,'898D8E','metal',.014)
box(8.88,4.65,.924,.42,.754,.022,'505D61','metal',.01)
disc(8.89,4.65,.95,.052,.014,'B7BCBF','metal')
box(9.043,4.66,.96,.22,.027,.035,brass,'metal',.012)
box(9.144,4.66,.88,.03,.03,.13,brass,'metal')
plant(8.9,6.76,.886,.272)
plant(8.92,3.82,.89,.186)
box(7.95,6.82,.89,.584,.34,.045,'B17948','oak',.019,.17)
for i in range(3):disc(7.84+i*.09,6.81+sin(i*3)*.1,.936,.049,.09,'A6321C','','ball')
for j in range(3):
    disc(8.996,5.46+j*.22,.886,.084,.19,'D0BB97','china')
    disc(8.996,5.46+j*.22,1.08,.087,.023,oak,'oak')
rug(7.44,5.99,1.74,.57,'A95C3E','EBD9B1')
# Export the same 3-D pieces for the freely orbiting WebGL view.
(out/'pieces.json').write_text(json.dumps([[round(v,5) if isinstance(v,float) else v for v in row] for row in instances],separators=(',',':')))
camera=bpy.data.objects.new('Camera',bpy.data.cameras.new('Lens'))
scene.collection.objects.link(camera)
scene.camera=camera
camera.data.type='ORTHO'
camera.data.ortho_scale=10.35
camera.location=(4.65,-3.6,14)
camera.rotation_euler=(0,0,0)
sun_data=bpy.data.lights.new('Sun','SUN')
sun_data.angle=.09
sun=bpy.data.objects.new('Sun',sun_data)
scene.collection.objects.link(sun)
sun.rotation_euler=(.61,-.72,-.08)
sun_data.color=rgb('FFE1BB')[:3]
for dark in [False,True]:
    if dark:
        for x,z,h,pw,r in [(1.55,1.35,2.4,59,1.7),(7.52,1.1,2.4,56,1.7),(4.6,1.2,2,34,.9),(2.38,5.72,2.3,96,1.5),(4.73,5.2,2.2,91,1),(7.84,5.7,2.7,137,1.6)]:
            light(x,z,h,pw,'FFD89D',r)
        for x in (.23,2.73,6.16,8.66):light(x,.475,1.16,7,'FFAF56',.113,'POINT')
    sky.inputs[0].default_value=rgb('93B9F0' if dark else 'E6EDFF')
    sky.inputs[1].default_value=.43 if dark else 1.08
    sun_data.energy=.15 if dark else 3.05
    scene.render.resolution_x,scene.render.resolution_y=(828,652) if '--quick' in sys.argv else (1656,1304)
    tag='night' if dark else 'day'
    scene.render.filepath=str((out/(tag+'.png')).resolve())
    bpy.ops.render.render(write_still=True)
    print('Rendered',tag,flush=True)
    if '--quick' in sys.argv:break
    # A second camera for the initial three-quarter cutaway before orbit interaction.
    camera.location=(11.4,-16.5,14.8)
    camera.rotation_euler=(Vector((4.65,-3.6,.32))-camera.location).to_track_quat('-Z','Y').to_euler()
    camera.data.ortho_scale=12.55
    scene.render.resolution_x,scene.render.resolution_y=(1800,1260)
    scene.render.filepath=str((out/('angle-'+tag+'.png')).resolve())
    bpy.ops.render.render(write_still=True)
    camera.data.ortho_scale=10.35
    camera.location=(4.65,-3.6,14)
    camera.rotation_euler=(0,0,0)
