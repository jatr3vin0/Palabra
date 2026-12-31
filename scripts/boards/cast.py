"""Original miniature game pieces. From the repo root run
blender -b --factory-startup -P scripts/boards/cast.py
The camera looks down -Z. Each local root tips the model toward the player.
One orthographic bake keeps refraction, bevels and lighting off the phone.
"""
import bpy as b, math, os
from math import sin,cos,pi
from mathutils import Euler
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=16
s.cycles.use_denoising=True
s.cycles.max_bounces=3
s.render.film_transparent=True
s.render.resolution_x=s.render.resolution_y=1536
s.render.resolution_percentage=100
s.view_settings.view_transform='AgX'
s.view_settings.exposure=-.36
s.view_settings.look='AgX - Medium High Contrast'
s.world=b.data.worlds.new('Cool fill')
s.world.color=(.36,.46,.65)
b.ops.object.camera_add(location=(0,0,24))
cam=s.camera=b.context.object
cam.data.type='ORTHO'
cam.data.ortho_scale=16
def sun(angle,energy,c):
 b.ops.object.light_add(type='SUN',rotation=angle)
 o=b.context.object.data;o.energy=energy;o.angle=.36;o.color=c
sun((.35,-.55,0),3.6,(1,.87,.73))
sun((-.24,.96,0),1.45,(.52,.75,1))
sun((1.76,.8,0),3,(.67,.95,1))
for x,y,w in [(-6,9,800),(6,2,420)]:
 b.ops.object.light_add(type='AREA',location=(x,y,10));a=b.context.object.data;a.shape='DISK';a.size=8;a.energy=w
mats={}
def mat(c):
 if c not in mats:
  m=b.data.materials.new(c);m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF')
  rgb=[(int(c[i:i+2],16)/255)**2.2 for i in [0,2,4]]+[1]
  bs.inputs['Base Color'].default_value=rgb
  bs.inputs['Roughness'].default_value=.23 if c!=wood else .43
  bs.inputs['Metallic'].default_value=.64 if c in (gold,iron,steel) else .1
  if c in (cyan,hot):
   bs.inputs['Emission Color'].default_value=rgb;bs.inputs['Emission Strength'].default_value=1.7
  mats[c]=m
 return mats[c]
gold,iron,steel,wood,coal,white='ffaf24','203055','7992aa','b84d19','071531','effeff'
cyan,hot,red,jade,blue,pink,violet,lime,orange='3dffff','fff476','ed3047','16b597','1668de','e539ac','744adc','a3e62b','f9550c'
def start(i,ang=(.24,-.28,.01),scale=1):
 global root
 root=b.data.objects.new(str(i),None);s.collection.objects.link(root)
 root.location=(-7+2*(i%8),7-2*(i//8),0);root.rotation_euler=ang;root.scale=(scale,)*3
def finish(c,xyz,d,rot,bevel=0):
 o=b.context.object;o.parent=root;o.location=xyz;o.scale=d;o.rotation_euler=rot
 o.data.materials.append(mat(c))
 if bevel:
  for v in o.data.vertices:
   for k in range(3): v.co[k]*=d[k]
  o.scale=(1,1,1)
  mod=o.modifiers.new('lip','BEVEL');mod.width=bevel;mod.segments=4;mod.harden_normals=True
  o.modifiers.new('face','WEIGHTED_NORMAL')
 else:
  for p in o.data.polygons: p.use_smooth=True
def box(c,x,y,z,w,h,d,r=0,bevel=.055):
 b.ops.mesh.primitive_cube_add(size=1)
 finish(c,(x,y,z),(w,h,d),(0,0,r),bevel)
def orb(c,x,y,z,w,h=None,d=None,r=0):
 b.ops.mesh.primitive_uv_sphere_add(segments=28,ring_count=16)
 finish(c,(x,y,z),(w,h or w,d or w),(0,0,r))
def ring(c,x,y,z,r,t=.055,tilt=0):
 b.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=t,major_segments=40,minor_segments=10)
 finish(c,(x,y,z),(1,1,1),(tilt,0,0))
def drum(c,x,y,z,r,h,rt=0,small=1):
 b.ops.mesh.primitive_cone_add(vertices=40,radius1=r,radius2=r*small,depth=h)
 finish(c,(x,y,z),(1,1,1),(rt,0,0),.026)
def eyes(x,y,z,w=.145):
 for a in [-1,1]:
  orb(coal,x+a*w,y,z,.061,.104,.046)
  orb(white,x+a*w-.016,y+.044,z+.039,.023)
def wings(c,dx=.35,dy=.1):
 for a in [-1,1]:
  for j in range(3):
   orb(c,a*(dx+.08*j),dy+.12-j*.16,-.06,.145,.38-j*.04,.1,-a*(.79+j*.24))
# 00-07 freight, steel, keg, spark charge, spring, basket, clock, vault switch
for i,t in enumerate([wood,iron]):
 start(i,scale=.92)
 box(t,0,0,0,1.32,1.32,1.18,bevel=.1)
 for a in [-1,1]:
  box(gold,a*.54,0,0,.14,1.37,1.24)
  box(gold,0,a*.54,0,1.37,.14,1.24)
  box(steel if i else 'ffbe48',0,0,.625,1.4,.17,.14,.78*a)
  for j in [-1,1]:orb(iron,a*.54,j*.54,.628,.057)
 if i: box(cyan,0,0,.74,.39,.39,.09,.78)
start(2,(1.23,.14,.29))
drum(wood,0,0,0,.54,1.26);orb('ce601e',0,0,0,.635,.635,.91)
for a in [-1,1]:
 drum(iron,0,0,.44*a,.606,.15)
 for j in [-1,1]:ring(gold,0,0,.44*a+j*.08,.59,.034)
 drum(wood,0,0,.64*a,.51,.04)
start(3,(.3,-.3,-.36))
orb(iron,0,-.14,0,.67);ring(gold,0,-.14,0,.665,.04,1.56)
box(gold,0,.51,0,.43,.24,.43)
orb(hot,0,.8,0,.117)
box(orange,0,.68,0,.095,.22,.095)
orb(red,0,-.14,.58,.28,.28,.135);orb(hot,0,-.14,.7,.114)
start(4,(.4,.01,0))
for i in range(4):ring(steel,0,.22*i-.33,0,.37,.09,1.46)
for a in [-1,1]:
 drum(red,0,.52*a,0,.64,.2,1.57)
 ring(gold,0,.61*a,0,.61,.043,1.57)
start(5,(.42,-.16,0))
ring(wood,0,.06,0,.6,.058)
drum('ec842e',0,-.12,0,.76,.75,1.57,.7)
for y in [-.44,-.1,.235]: ring(gold,0,y,0,.65+y*.25,.057,1.57)
for i,c in enumerate([lime,red,orange]):orb(c,(i-1)*.35,.32+(i%2)*.09,.13,.255)
for i in [6,7]:
 start(i)
 drum(iron,0,0,0,.78,.45);drum(gold,0,0,.26,.72,.19)
 drum(white if i==6 else jade,0,0,.37,.61,.13)
 if i==6:
  box(red,.11,.11,.46,.37,.086,.081,.78)
  box(iron,0,.2,.48,.088,.45,.08)
 else:box(cyan,0,0,.46,.53,.53,.08,.785)
# polished glass spheres, distinct pip shapes survive colour blindness
for i,c in enumerate([red,blue,lime,gold,violet,jade,pink,'d5ecff']):
 start(8+i,(0,0,0));orb(c,0,0,0,.85)
 orb(white,-.29,.39,.692,.193,.084,.043,.49)
 for a in range(i%4+1):
  t=2*pi*a/(i%4+1);r=.175 if i%4 else 0
  orb(white if i<7 else cyan,r*cos(t),r*sin(t)-.05,.827,.075)
# 16-23 orchard and garden
start(16)
for a in [-1,1]: orb(red,a*.21,-.1,0,.49,.616,.51,-a*.22)
box(wood,0,.55,0,.114,.43,.115,-.25)
orb(lime,.25,.62,0,.33,.154,.114,.44)
for i,c in enumerate([jade,lime,violet,red]):
 start(17+i,(-.03,-.25,0))
 if i==1:
  orb(c,0,0,0,.765);orb(jade,0,0,.68,.41,.42,.14)
 elif i==0:
  orb(c,0,0,0,.78,.72,.68);orb('ffdf84',0,-.19,.5,.67,.41,.28)
  for a in [-1,1]:
   orb(white,a*.28,.28,.52,.245)
   orb(coal,a*.28,.3,.72,.143,.18,.085);orb(white,a*.28-.04,.38,.791,.052)
  orb(iron,0,-.22,.77,.175,.072,.034)
 else:
  orb('ffde96',0,-.29,0,.4,.49,.4);eyes(0,-.45,.36)
  orb(c,0,.19,0,.774,.52,.72)
  for a in [-1,0,1]:orb(white,a*.48,.29+.09*(a==0),.64-.13*abs(a),.143,.184,.053)
start(21)
drum(gold,0,0,0,.78,.32);ring(hot,0,0,.17,.61,.045)
for i in range(5):
 t=i*pi*.4;box(orange,.197*sin(t),.197*cos(t),.19,.22,.6,.053,-t)
start(22)
orb('ffffec',0,-.02,0,.55,.805,.55)
for x,y in [(.23,-.24),(-.2,.13),(.14,.38)]:orb(gold,x,y,.475,.124)
start(23)
for a in [-1,1]:
 box(gold,0,a*.47,0,1,.15,.95)
 for j in [-1,1]:box(iron,j*.36,0,a*.35,.111,.95,.11)
orb(hot,0,0,0,.45,.53,.46);ring(gold,0,.688,0,.18)
# 24-31 wingcraft
for i,c in enumerate([blue,violet,orange,red,iron,white,jade,'ff9a19']):
 start(24+i,(.26,-.12,0),.94)
 if i in (3,6):
  orb(c,0,0,0,.59,.57,.56)
  ring(gold,0,-.05,0,.64,.132,1.49)
  box(iron,0,.11,.5,.82,.33,.15,bevel=.12)
  for a in [-1,1]:
   orb(hot,a*.17,.13,.59,.079,.116,.05)
   box(steel,a*.4,.435,0,.093,.48,.09,-a*.59);orb(cyan,a*.52,.62,0,.1)
  continue
 if i==5:
  wings(white);orb(gold,0,0,0,.3,.56,.34);ring(hot,0,.58,0,.37,.04,1.13);continue
 for a in [-1,1]:
  box(iron,a*.44,-.12,0,.21,.95,.18)
  orb(cyan,a*.44,-.57,0,.096,.244,.09)
  box(c,a*.41,.02,.085,.91,.38,.17,-a*(.35+.09*i))
  box(gold,a*.56,-.24,.17,.127,.51,.13)
  box(white,a*.21,-.46,.02,.57,.18,.14,-a*.4)
  if i%2:orb(cyan,a*.54,.11,.14,.079,.41,.067)
 orb(white,0,0,.04,.255,.849,.29)
 orb(iron,0,.07,.24,.213,.43,.22);orb('17baf6',0,.11,.32,.16,.31,.163)
 orb(hot,0,-.69,0,.111,.24,.092)
# 32-39 bell, satellite, stinger, egg guardian, speaker, trap, cannon and meteor
start(32,(.16,-.18,-.14))
orb(orange,0,-.646,0,.213)
ring(gold,0,.591,0,.177,.077)
orb(gold,0,.18,0,.465)
drum(gold,0,-.167,0,.458,.59,1.57,1.39)
drum(gold,0,-.43,0,.717,.169,1.57);ring(orange,0,-.5,0,.663,.044,1.57)
ring(hot,0,-.27,0,.54,.044,1.57)
start(33)
orb(iron,0,0,0,.475);ring(gold,0,0,.35,.39);orb(cyan,0,0,.35,.313)
for a in [-1,1]:
 box(blue,.666*a,0,0,.321,.886,.25)
 for j in [-1,0,1]:box(cyan,.669*a,j*.249,.14,.19,.097,.08)
start(34)
orb(violet,0,0,0,.65,.73,.58)
for a in [-1,1]:
 for y in [-.4,0,.4]:box(gold,.61*a,y,0,.444,.145,.14,.321*a)
 orb(hot,a*.27,.24,.49,.136,.19,.08,-a*.36)
box(red,0,-.27,.542,.66,.12,.08)
start(35)
wings(white);orb(gold,0,0,.14,.477,.664,.45);eyes(0,.11,.566)
start(36)
box(iron,0,0,0,1.28,1.36,.89,bevel=.179)
for r,z,c in [(.56,.45,gold),(.47,.5,blue),(.293,.56,iron),(.185,.61,cyan)]:drum(c,0,0,z,r,.11)
start(37)
for i in range(8):
 a=i*pi/4;box(gold,.49*cos(a),.49*sin(a),0,.58,.195,.22,a)
orb(cyan,0,0,.061,.364)
start(38,(.3,-.3,0))
box(iron,0,-.34,0,1.43,.59,1.14,bevel=.19)
for x in [-.428,0,.428]:
 drum(steel,x,.14,0,.183,1.054,1.57);drum(gold,x,.593,0,.2,.175,1.57)
box(cyan,0,-.33,.55,.687,.141,.08)
start(39)
orb('4a2749',0,0,0,.675)
for i in range(10):
 a=i*2.4;r=.588*sin(i*5)
 orb(orange,cos(a)*r,sin(a)*r,.57-.185*abs(r),.164)
# 40-47 gems and snow
for i,c in enumerate([jade,blue,pink,gold,red,violet,cyan]):
 start(i+40,(.42,-.33,.16))
 for j in [-1,1]:
  b.ops.mesh.primitive_cone_add(vertices=7,radius1=.755,radius2=.46 if j>0 else .05,depth=.44 if j>0 else .841)
  finish(c,(0,0,.22 if j>0 else -.42),(1,1,1),(pi if j<0 else 0,0,0),.024)
start(47)
orb('e5faff',0,0,0,.775)
for i in range(12):
 t=i*2.39
 orb('cdeaff',.635*cos(t),.635*sin(t),.29,.159)
# 48-55 thermal, pepper, tool, ingot, brick, iceberg, shield, spark
start(48,(.18,-.05,.03))
for i in range(4):ring(cyan,0,i*.365-.6,0,.69-.101*i,.058,1.57)
start(49,(.17,-.35,.39))
orb(red,0,.16,0,.39,.54,.35);orb(red,.11,-.21,0,.249,.5,.22,.374)
orb(red,.29,-.526,0,.133,.33,.134,.821)
box(jade,0,.697,0,.14,.346,.145,.038)
start(50,(.19,.09,.65))
box(wood,0,-.133,0,.244,1.386,.24)
box(steel,0,.375,0,1.33,.529,.592,bevel=.117)
box(gold,0,.375,0,.46,.617,.623)
for i,c in enumerate([gold,wood,'51acfe']):
 start(51+i,(.48,-.21,0))
 box(c,0,0,0,1.433,1.008,1.144,bevel=.13)
 box('ffe992' if i==0 else 'ff9966' if i==1 else cyan,0,0,.557,1.25,.855,.08,bevel=.089)
start(54)
for i,c in enumerate([gold,blue]):
 orb(c,0,0,.167*i,.716-i*.12,.803-i*.13,.28)
box(cyan,0,0,.46,.87,.142,.128);box(cyan,0,0,.46,.142,.86,.128)
start(55)
orb(hot,0,0,0,.338)
for j in range(8):
 a=pi*j/4;box(gold,cos(a)*.484,sin(a)*.484,0,.58,.117,.154,a)
# 56-63 standing drums, moving light and curved bells
for i,c in enumerate([jade,blue,red,gold,violet,orange,iron,'62cff9']):
 start(56+i,(.47,-.16,.11))
 drum(c,0,0,0,.751,.56);ring(gold,0,0,.27,.693,.062)
 drum(iron,0,0,.309,.544,.084);orb(c,0,0,.376,.467,.467,.17)
 ring(cyan,0,0,.417,.468,.033)
s.render.image_settings.file_format='WEBP'
s.render.image_settings.color_mode='RGBA'
s.render.image_settings.quality=95
s.render.filepath=os.path.abspath('public/hero/art/board-cast-v1.webp')
b.ops.render.render(write_still=True)
