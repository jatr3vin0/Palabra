import * as T from "three";
import { Builder, land } from "./bake";
import type { Run } from "./run";
const palettes = [
  [0x1280cc, 0xf0ffff, 0x0679a0, 0x1defc6, 0xffcc71],
  [0x704278, 0xffd499, 0x394a82, 0xff8f67, 0xffe654],
  [0x397ea7, 0xebfbff, 0x5879aa, 0xd4ffff, 0x96faff],
  [0x477fad, 0xfbe2c7, 0x20557a, 0x31aeb8, 0xffb730],
  [0x5786ef, 0xfffaf2, 0x527ad7, 0xfdecdc, 0xffcd5d],
  [0x531b36, 0xf7853e, 0x231627, 0xf54919, 0xffad30],
  [0x23114d, 0x953dc0, 0x160d3f, 0x441198, 0x20e9ff],
  [0x06a1db, 0xfaffbb, 0x1c716a, 0x76e6b4, 0xffdd66],
  [0x122146, 0x339ca2, 0x143068, 0x16dae4, 0xb2faff],
  [0x36125d, 0xffbadd, 0x222071, 0x05c9cd, 0xffbd72],
  [0x08676c, 0xfbf7bf, 0x07495b, 0x139578, 0xbfff97],
  [0x391127, 0xfc7131, 0x251421, 0xe53514, 0xffc536],
  [0x068fc3, 0xffd99b, 0xa75132, 0xffbf76, 0xffc671],
  [0x19223e, 0xbe6262, 0x232738, 0x837391, 0xffb734],
  [0x090728, 0x733cc6, 0x0a0b35, 0x6f3ba7, 0x35f9ff],
];
export function palette(s: Run) {
  return palettes[s.map.land];
}
// A single full-screen pass. No screen copies or reflection maps.
// Intersect the same ground plane as the scenery for motion parallax.
export function floor(s: Run) {
  const [sky, haze, deep, surf, lit] = palette(s).map((n) => new T.Color(n).convertLinearToSRGB());
  const sea = [0, 1, 2, 3, 7, 8, 9, 10].includes(s.map.land);
  const space = ["meteoros", "escuadron", "neon", "tunel", "flipper"].includes(s.id);
  const mode =
    s.id === "aventura"
      ? 8
      : s.id === "laberinto"
        ? 9
        : s.id === "selva"
          ? 10
          : s.id === "tunel"
            ? 4
            : s.id === "carrera"
              ? 2
              : s.id === "calle"
                ? 3
                : s.id === "carriles"
                  ? 6
                  : space
                    ? 5
                    : s.map.land === 11 || s.map.land === 5
                      ? 1
                      : sea
                        ? 0
                        : 7;
  let seed = 97;
  const a = new Uint8Array(256 * 256 * 4);
  for (let j = 0; j < a.length; j++) {
    seed = (1664525 * seed + 1013904223) >>> 0;
    a[j] = seed >>> 24;
  }
  const noise = new T.DataTexture(a, 256, 256);
  noise.magFilter = noise.minFilter = T.LinearFilter;
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.needsUpdate = true;
  const mat = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      sky: { value: sky },
      haze: { value: haze },
      deep: { value: deep },
      surf: { value: surf },
      lit: { value: lit },
      noise: { value: noise },
      time: { value: 0 },
      lens: { value: new T.Vector4() },
      bends: { value: new T.Vector4() },
      drive: { value: 0 },
      wide: { value: 1 },
      simple: { value: 0 },
    },
    vertexShader: "varying vec2 p; void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `
 #define MODE ${mode}
 #define LAND ${s.map.land}
 varying vec2 p;
 uniform vec3 sky,haze,deep,surf,lit;
 uniform vec4 lens,bends;
 uniform float time,drive,wide,simple;
 uniform sampler2D noise;
 float cloud(vec2 u){
   float a=texture2D(noise,u).r*.5+texture2D(noise,u*2.26).g*.26;
   if(simple<.5)a+=texture2D(noise,u*5.1).b*.15+texture2D(noise,u*12.25).a*.09;
   return a;
 }
 void main(){
 float c=lens.x,s=lens.y,asp=lens.z,f=lens.w;
 vec2 nd=(p-.5)*vec2(asp,1.)*f;
 float v=s-nd.y*c;
 vec2 q=vec2(nd.x,-c-nd.y*s)*9./max(.001,v);
 float h=1.-smoothstep(0.,.61,v);
 vec3 col=mix(sky,haze,1.-smoothstep(0.,.36,-v));
 vec2 sun=(p-vec2(.71,.887))*vec2(asp,1.);
 float gl=length(sun);
 #if MODE == 10
 vec2 uv=vec2((p.x-.5)*wide,p.y);
 float x=uv.x+drive*.023;
 float mist=cloud(vec2(x*.014,p.y*.016));
 vec3 forest=mix(vec3(.025,.27,.31),vec3(.45,.91,.69),p.y);
 forest=mix(forest,haze,.08*mist);
 float ridge=.65+sin(x*6.)*.09+cos(x*32.)*.03+mist*.23;
 forest+=vec3(.28,.22,.095)*smoothstep(ridge-.14,ridge+.14,p.y);
 float farTree=abs(fract(x*4.6+.055*sin(uv.y*4.))-.5);
 forest*=.76+.24*smoothstep(.07,.12,farTree);
 float fall=fract(x*1.66+.72);
 float spray=texture2D(noise,vec2(x*.7,p.y*.018+time*.088)).g;
 forest=mix(forest,vec3(.5,.93,.96)+.14*spray,(1.-smoothstep(.07,.083,abs(fall-.56)))*(.33+spray*.34));
 forest+=vec3(1.,.93,.57)*pow(max(0.,sin(52.*x+p.y*12.+time*.18)),10.)*.11*p.y;
 float surface=.198+.013*sin(uv.x*31.+time*2.)+.008*spray;
 vec3 river=mix(vec3(.015,.135,.255),vec3(.04,.69,.7),smoothstep(.01,.2,p.y));
 river+=vec3(.21,.47,.4)*smoothstep(.71,.94,texture2D(noise,vec2(uv.x*.048+time*.006,p.y*.62)).g);
 col=mix(river,forest,smoothstep(surface-.01,surface,p.y));
 col+=vec3(.36,.64,.43)*(1.-smoothstep(0.,.013,abs(surface-p.y)));
 #elif MODE == 9
 vec2 tile=vec2((p.x-.5)*wide*11.,(1.-p.y-bends.z)/bends.w);
 vec2 grout=abs(fract(tile*vec2(1.4,1.7))-.5);
 float grain=texture2D(noise,tile*.064).r;
 col=mix(vec3(.048,.112,.21),vec3(.18,.40,.43),.52+.31*sin(tile.x*.42+tile.y*.3)+.19*grain);
 col=mix(col,deep,.15);
 col*=1.-.27*smoothstep(.42,.51,max(grout.x,grout.y));
 col*=1.-.56*smoothstep(4.76,5.01,max(abs(tile.x),abs(tile.y-6.)*.88));
 #elif MODE == 4 || MODE == 5
 vec2 u=(p-vec2(.5,.52))*vec2(asp,1.);
 float r=max(.015,length(u));float a=atan(u.y,u.x);
 float w=cloud(u*.023+time*.001);
 col=mix(deep*.6,surf*.86,w*w);
 float star=texture2D(noise,u*.53+vec2(0.,drive*.0008)).r;
 col+=smoothstep(.914,.99,star)*vec3(.96,.89,.79);
 #if MODE == 4
 float sides=3.+mod(float(LAND),7.);
 float tunnelRadius=r*(1.+.13*cos(sides*a+time*.33));
 float b=fract(.71/tunnelRadius+time*.54);
 col+=lit*.47*(1.-smoothstep(0.,.042,b))+surf*.39*smoothstep(.966,.998,cos(a*sides+.9/tunnelRadius+time));
 col*=smoothstep(.015,.16,r);
 #else
 float k=float(LAND);
 vec2 orb=u-vec2(.32*cos(k*2.4),.26*sin(k*2.4));
 float radius=.17+.09*sin(k*.79);
 float d=length(orb);
 float sphere=sqrt(max(0.,radius*radius-d*d));
 float stripes=.52+.1*sin(orb.y*107.+sphere*8.+w*11.);
 float shade=clamp(dot(vec3(orb,sphere)/radius,vec3(-.71,.64,.24)),0.,1.);
 col=mix(col,mix(deep*.41,haze,stripes*shade),1.-smoothstep(radius-.002,radius+.002,d));
 col+=lit*.44*pow(max(0.,1.-abs(d-radius)*22.),5.);
 #endif
 #else
 if(v<=0.){
 float m=cloud(vec2(nd.x*.049,1./(.4-v)*.025+time*.00041));
 col=mix(sky,haze,1.-smoothstep(0.,.21,-v));
 col=mix(col,vec3(1.),smoothstep(.42,.7,m)*.77);
 col+=vec3(1.,.75,.25)*(.73*(1.-smoothstep(.018,.023,gl))+.62*exp(-gl*10.));
 float ridge=.034+.026*sin(nd.x*19.+.5)+.015*cos(nd.x*44.)+m*.042;
 col=mix(col,mix(deep,haze,.55+m*.18),smoothstep(-ridge-.004,-ridge,v));
 col=mix(col,haze,smoothstep(-.028,.0,v));
 } else{
 q.y-=drive;
 float n=cloud(q*.0023);
 col=mix(deep,surf,smoothstep(.18,.81,n));
 #if MODE == 0 || MODE == 6
 float wake=cloud(q*vec2(.004,.022)+time*.0016);
 float br=sin(wake*28.+q.y*1.6+time*1.8);
 col+=vec3(.12,.32,.33)*br*.19+vec3(.8,.94,1.)*smoothstep(.73,.9,wake);
 col+=vec3(1.,.93,.6)*exp(-abs(sun.x)*14.)*max(0.,br)*.25;
 #if LAND == 2
 float floe=abs(texture2D(noise,q*.00072).r-.51);
 col=mix(col,vec3(.72,.92,1.),smoothstep(.025,.09,floe)*.74);
 col+=vec3(.73,.91,.98)*(1.-smoothstep(.0,.012,abs(floe-.039)))*.52;
 #elif LAND == 9
 vec2 rip=q*.29;
 rip+=.24*sin(rip.yx+time*.5);
 float arch=abs(cos(rip.x)+cos(rip.y*.74+time*.26));
 col+=vec3(.2,.82,.83)*(1.-smoothstep(.0,.12,arch))*.25;
 #elif LAND == 7
 col=mix(col,vec3(.09,.33,.37),.54*smoothstep(4.,9.,abs(q.x+sin(q.y*.19)*2.)));
 #endif
 #if MODE == 6
 col+=vec3(.84,.9,1.)*(1.-smoothstep(.018,.044,abs(abs((p.x-.5)*wide)-.145)))*.55;
 #endif
 #elif MODE == 1
 col=mix(deep,surf,(1.-smoothstep(.0,.022,abs(n-.52)))*.89+n*.37);
 col+=lit*(1.-smoothstep(.001,.009,abs(n-.52)))*.79;
 col+=vec3(.41,.15,0.)*max(0.,sin(3.*q.y+time*3.))*.16;
 #elif MODE == 7
 #if LAND == 14
 float radius=length((p-vec2(.5,.54))*vec2(asp,1.));
 col=mix(deep,vec3(.78,.32,.86),.76*exp(-abs(radius-.26)*39.));
 col+=lit*exp(-abs(radius-.225)*89.)*.65;
 col+=smoothstep(.9,.97,texture2D(noise,p*.66).r)*vec3(.82,.72,1.);
 #elif LAND == 6
 vec2 cell=abs(fract(q*.084)-.5);
 col+=lit*.32*smoothstep(.47,.50,max(cell.x,cell.y));
 #elif LAND == 13
 vec2 brick=q*vec2(.16,.36);
 brick.x+=.5*mod(floor(brick.y),2.);
 col*=.68+.32*step(.036,min(fract(brick.x),fract(brick.y)));
 #endif
 col+=.06*sin(q.x*5.)+.037*sin(q.y*7.)+n*.073;
 #endif
 #if MODE == 2 || MODE == 3
 vec2 uv=vec2((p.x-.5)*wide,p.y);
 float edge=abs(uv.x);
 #if MODE == 2
 float top=clamp((10.-(1.-p.y-bends.z)/bends.w)*.1,0.,1.);
 edge=abs(uv.x-top*(top*bends.x+4.*(1.-top)*bends.y)/11.)/(1.-.57*top);
 float track=(1.-p.y-bends.z)/bends.w-drive*.38;
 float grass=floor(track*.65);
 col=mix(vec3(.13,.38,.225),vec3(.37,.64,.235),.32+.26*mod(grass,2.)+.22*n);
 col=mix(col,deep,.22);
 float back=.73+.023*sin(uv.x*15.+drive*.004)+.017*cos(uv.x*32.);
 col=mix(col,mix(deep,vec3(.05,.30,.27),.5),smoothstep(back-.01,back,p.y));
 col=mix(col,mix(sky,haze,.71),smoothstep(back+.028,back+.043,p.y));

 #endif
 vec3 road=vec3(.098,.132,.18)+texture2D(noise,q*.037).rgb*.075;
 #if MODE == 2
 float line=(1.-smoothstep(.003,.008,abs(edge-.147)))*step(.45,fract(track*.35));
 road+=vec3(.55)*line+vec3(.11)*smoothstep(.31,.43,edge);
 road-=.04*smoothstep(.48,.92,sin(edge*87.));
 col=mix(road,col,max(smoothstep(.423,.44,edge),smoothstep(.708,.765,p.y)));
 col+=vec3(.96,.89,.65)*(1.-smoothstep(.002,.01,abs(edge-.403)))*(1.-smoothstep(.62,.7,p.y));
 #else
 float line=1.-smoothstep(.002,.006,abs(edge-.147));
 float border=1.-smoothstep(.008,.023,abs(edge-.435));
 col=mix(road+.5*line*step(.51,fract(q.y*.12)),col,smoothstep(.439,.463,edge));
 col+=border*mix(lit,vec3(.84),step(.5,fract(q.y*.24)));
 #endif
 #endif
 #if MODE == 8
 // Worn ochre steps on a narrow shelf with sheer strata at the edge.
 float ledge=abs((p.x-.5)*wide);
 vec2 stone=q*vec2(.72,.94);
 stone.x+=floor(stone.y)*.5;
 vec2 lip=abs(fract(stone)-.5);
 float grout=smoothstep(.44,.5,max(lip.x,lip.y));
 vec3 path=mix(vec3(.45,.22,.14),vec3(.87,.67,.38),texture2D(noise,q*.057).g);
 path*=1.-.28*grout;
 path+=vec3(.18,.15,.11)*smoothstep(.41,.44,ledge);
 col=mix(path,col,smoothstep(.44,.46,ledge));
 #endif
 #if MODE == 2
 col=mix(col,haze,max(h*.33,smoothstep(.714,.804,p.y)));
 #else
 col=mix(col,haze,h*.85);
 #endif
 }
 #endif
 gl_FragColor=vec4(col*(1.-.22*dot(p-.5,p-.5)),1.);
 }`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), mat);
  mesh.renderOrder = -100;
  mesh.frustumCulled = false;
  return mesh;
}
export function landmark(s: Run, index: number, light = false) {
  const b = new Builder(),
    k = s.map.land;
  b.detail = !light;
  const [, , dark, , lit] = palette(s);
  const metal = 0x36435a,
    iron = 0x14253b,
    gold = 0xffb432,
    sand = 0xe1b875,
    white = 0xe6e1cf;
  let r = (index + 4) * 311 + s.map.index * 214;
  const dice = () => ((r = Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296;
  const h = 2 + dice() * 3;
  const steel = (x: number, z: number, height: number) => {
    b.tube(iron, x, height * 0.5, z, 0.67, height, 0.83);
    for (let j = 0; j <= 4; j++)
      b.tube(j % 2 ? metal : lit, x, 0.2 + ((height - 0.4) * j) / 4, z, 0.715 - j * 0.022, 0.12);
    b.tube(metal, x, height, z, 0.76, 0.24);
    b.tube(iron, x, height + 0.14, z, 0.56, 0.15);
    b.tube(lit, x, height + 0.229, z, 0.42, 0.04);
  };
  const palm = (x: number, z: number, f: number) => {
    b.tube(0x986138, x, 0.94 * f, z, 0.11, 2.15 * f, 0.56, 0, 0.13);
    for (let j = 0; j < 7; j++) {
      const a = (j * 6.28) / 7;
      b.piece(
        j % 2 ? 0x359357 : 0x72c841,
        x - 0.13 + Math.cos(a) * 0.46 * f,
        1.97 * f,
        z - Math.sin(a) * 0.46 * f,
        0.79 * f,
        0.088,
        0.24,
        0,
        a,
        0.19,
      );
    }
  };
  const tower = (x: number, z: number, height: number) => {
    b.tube(0xb99165, x, height / 2, z, 0.84, height, 0.79);
    for (let j = 0; j < 4; j++) b.tube(white, x, (height * j) / 3, z, 0.86 - 0.04 * j, 0.12);
    b.tube(0xac3e27, x, height + 0.56, z, 0.95, 1.24, 0.03);
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      b.box(iron, x + Math.cos(a) * 0.696, height - 0.5, z - Math.sin(a) * 0.696, 0.036, 0.494, 0.235, 0, a);
    }
  };
  if (k === 9) {
    // Emerald pool, coral fans and a ring of broken arches around the water.
    b.piece(0x147c98, 0, -0.22, 0, 2.39, 0.46, 1.63);
    for (const a of [-1, 1]) {
      b.tube(0xd6f7e2, 1.14 * a, h * 0.42, 0, 0.24, h * 0.85);
      for (const f of [0.08, 0.71, 0.81]) b.tube(f === 0.71 ? gold : white, 1.14 * a, h * f, 0, 0.35, 0.16);
      for (let j = 0; j < 5; j++) {
        const rad = j * 0.26;
        b.box(
          j % 2 ? 0xffce97 : white,
          1.14 * a * Math.cos(rad),
          h * 0.84 + 1.14 * Math.sin(rad),
          0,
          0.47,
          0.308,
          0.49,
          0,
          0,
          -rad * a,
        );
      }
    }
    for (let j = 0; j < 7; j++) {
      const a = j * 0.995;
      b.piece(
        j % 2 ? 0xff6985 : 0xfb9d78,
        Math.cos(a) * 1.6,
        0.48,
        Math.sin(a) * 1.12,
        0.21,
        0.42 + dice() * 0.52,
        0.22,
        0.29,
        0,
        Math.sin(a) * 0.57,
      );
    }
  } else if (k === 13) {
    b.box(0x343144, 0, h * 0.51, 0, 2.8, h, 4.48);
    for (let j = 0; j < 6; j++) {
      const z = j * 0.81 - 2;
      for (const a of [-1, 1]) {
        b.box(metal, 1.31 * a, h + 0.24, z, 0.42, 0.56, 0.49);
        b.box(iron, 1.4 * a, h * 0.69, z, 0.067, 0.63, 0.29);
        if (j % 2 === 0) b.box(0xff8844, 1.45 * a, h * 0.69, z, 0.071, 0.45, 0.117);
      }
    }
    b.box(0x6d6075, 0, h * 0.48, 0, 3.06, 0.22, 4.77);
    b.box(0x9e1928, 0, h + 1.19, -0.31, 0.072, 1.32, 1.28);
    b.tube(gold, 0, h + 1.18, 0.34, 0.069, 2.65);
    b.oval(gold, 0, h + 2.58, 0.34, 0.14, 0.14, 0.14);
  } else if (k === 0 || k === 10) {
    b.piece(0x30d6c1, 0, -0.42, 0, 3.52, 0.52, 2.59);
    b.piece(sand, 0, -0.28, 0, 3, 0.68, 2.03);
    b.piece(0x53a230, 0, 0, 0, 1.67, 0.5, 1.6);
    for (let j = 0; j < (light ? 2 : 4); j++) palm(dice() * 2.6 - 1.25, dice() * 2 - 1, 0.68 + dice() * 0.8);
    if (k === 10)
      for (let j = 0; j < 7; j++) {
        const x = dice() * 3 - 1.5;
        b.tube(0x663b20, x, 2, 0, 0.28, 4);
        b.piece(j % 2 ? 0x63bb3d : 0x006452, x, 3 + dice() * 2, dice(), 1.35, 1.11, 1.21);
      }
  } else if (k === 1 || k === 2 || k === 8 || k === 5 || k === 12) {
    for (let j = 0; j < 5; j++) {
      const x = dice() * 3 - 1.5,
        z = dice() * 2 - 1,
        v = h * (0.43 + dice());
      if (k === 12) {
        b.tube(0xbc522f, x, v * 0.5, z, 1.38, v, 0.66);
        b.tube(sand, x, v * 0.81, z, 1.04, 0.24);
        b.tube(0xec814e, x, v, z, 1, 0.44);
      } else if (k === 8) {
        b.tube(j % 2 ? 0x199cd7 : 0x7c7bff, x, v * 0.5, z, 0.52, v, 0.7, 0.25, x * 0.21);
        b.piece(lit, x - 0.23, v, z, 0.43, 1.02, 0.43);
      } else if (k === 2) {
        b.piece(0x50bddf, x, 0.48 * v, z, 1.13, v * 0.59, 1.02);
        b.piece(white, x, v * 0.92, z, 1.04, v * 0.23, 1.03);
        b.tri(
          0xb4f6ff,
          [x - 0.6, v * 0.81, z + 0.43],
          [x + 0.3, v * 1.46, z],
          [x + 0.89, v * 0.64, z + 0.31],
        );
        b.tri(
          0x87bfeb,
          [x + 0.3, v * 1.46, z],
          [x - 0.6, v * 0.81, z + 0.43],
          [x - 0.16, v * 0.58, z - 0.99],
        );
      } else if (k === 5) {
        b.tube(0x361f2e, x, v * 0.43, z, 1.3, v * 0.92, 0.48);
        b.tube(0xf55714, x, v * 0.89, z, 0.61, 0.24, 1.05);
        b.tube(lit, x, v * 0.94, z, 0.49, 0.17);
        for (let f = 0; f < 3; f++)
          b.piece(f ? 0xef7035 : lit, x + 0.27 * Math.sin(f), v + 0.38 * f, z, 0.1, 0.15, 0.11);
      } else {
        b.tube(0xad6540, x, v * 0.48, z, 0.89, v, 0.085, 0.12, x * 0.14);
        b.tube(sand, x - v * 0.077 * x, v * 0.82, z + 0.11 * v, 0.29, v * 0.41, 0.023, 0.12, x * 0.14);
      }
    }
  } else if (k === 3 || k === 11) {
    b.box(metal, 0, 0.086, 0, 4, 0.31, 4.8);
    if (k === 3) {
      for (let j = 0; j < 4; j++)
        b.box(j % 2 ? 0xef6b2e : 0x237da5, j % 2, 0.62 + Math.floor(j / 2) * 0.84, 0, 0.96, 0.85, 2.7);
      b.box(gold, -1, 2, 0, 0.33, 4, 0.33);
      b.box(gold, 0, 4, 0, 3.64, 0.29, 0.48);
      b.box(iron, 1.38, 3.26, 0, 0.11, 1.63, 0.1);
    } else {
      steel(-0.7, -0.5, h * 1.4);
      steel(0.87, 0.8, h * 0.78);
      for (let j = 0; j < 5; j++) b.box(j % 2 ? iron : lit, 0, 0.63 + j * 0.31, 1.76, 3.9, 0.19, 0.24);
      b.box(metal, 0, h * 0.65, 0, 3, 0.51, 0.56);
      b.box(lit, 0, h * 0.65, 0, 3.2, 0.21, 0.57);
    }
  } else if (k === 6) {
    for (let j = 0; j < 4; j++) {
      const v = h * (0.56 + dice()),
        x = dice() * 3 - 1.5,
        z = dice() * 2 - 1;
      b.box(dark, x, v * 0.5, z, 1.46, v, 1.41);
      for (let f = 1; f < v * 2.7; f++)
        b.box(f % 5 === 0 ? lit : 0x5744a4, x, f * 0.36, z, 1.48, 0.066, 1.43);
      b.box(lit, x + 0.66, v * 0.5, z + 0.66, 0.082, v, 0.084);
    }
  } else if (k === 14) {
    for (let j = 0; j < 9; j++) {
      const a = j * 0.698;
      b.box(j % 3 ? 0x632cae : lit, 1.5 * Math.cos(a), 2 + 1.5 * Math.sin(a), 0, 0.63, 0.91, 0.63, 0, 0, a);
    }
    b.oval(iron, 0, 2, 0, 1.16, 1.16, 1.16);
    b.tube(lit, 0, 2, 0, 1.41, 0.085, 1, 0.4);
  } else if (k === 4) {
    for (let j = 0; j < 6; j++) {
      b.box(white, 0, j * 0.72, 0, 3 - j * 0.28, 0.62, 3 - j * 0.28);
      b.box(0xbb4825, 0, j * 0.72 + 0.34, 0, 3.5 - j * 0.28, 0.19, 3.5 - j * 0.28);
    }
    b.tube(gold, 0, 4.68, 0, 0.46, 1.66, 0);
  } else {
    tower(-1.27, 0, h);
    tower(1.27, 0, h);
    b.box(sand, 0, h * 0.52, 0, 2.43, 0.65, 0.84);
    for (let j = 0; j < 6; j++) b.box(white, 0, h * 0.52 + 0.64, j * 0.6 - 1.65, 0.48, 0.52, 0.39);
  }
  return b.mesh(land);
}
