import * as T from "three";
import { routes } from "./routes";
import { flagship, landmark } from "./arsenal";
import { FlightQuality } from "./performance";

function fleet(build: () => T.Mesh, count: number) {
  const first = build();
  return Array.from({ length: count }, (_, i) => (i ? first.clone() : first));
}
import { skiff, fortress, deck, drone, interceptor, island, leviathan } from "./models";

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(n, b));
const tau = Math.PI * 2;
const farLimits = [-182, -161, -139, -120];
const detailLimits = [-65, -53, -40, -34];
export const limit = (n: number) => clamp(n, 0, 1);
// One ocean and sky pass, with tiled waves, a moving sun path and reef shallows.
// No offscreen reflection buffers or dynamic shadow maps on a phone.
function backdrop() {
  let seed = 1357;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
  const pix = Uint8Array.from({ length: 256 * 256 * 4 }, () => random() * 256);
  // A seamless six-octave cloud field packed beside the water noise.
  // Generated once, then sampled like a painting instead of ray marching.
  for (let i = 0; i < 65536; i++) {
    let total = 0;
    for (let scale = 1; scale <= 32; scale *= 2) {
      const x = (i % 256) / scale,
        y = (i >> 8) / scale;
      const fx = x % 1,
        fy = y % 1,
        k = 256 / scale;
      const value = (dx: number, dy: number) => pix[4 * ((Math.floor(y + dy) % k) * 256 + (Math.floor(x + dx) % k))];
      const lo = value(0, 0) * (1 - fx) + value(1, 0) * fx,
        hi = value(0, 1) * (1 - fx) + value(1, 1) * fx;
      total += (lo * (1 - fy) + hi * fy - 127) * Math.pow(scale, 0.61);
    }
    pix[4 * i + 1] = clamp(127 + total * 0.138, 0, 255);
  }
  const map = new T.DataTexture(pix, 256, 256);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  const m = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      grain: { value: map },
      lens: { value: new T.Vector2() },
      time: { value: 0 },
      travel: { value: 0 },
      wind: { value: 0 },
      storm: { value: 0 },
      yaw: { value: 0 },
      light: { value: false },
      zenith: { value: new T.Color() },
      lagoon: { value: new T.Color() },
      season: { value: new T.Vector3() },
    },
    vertexShader: `varying vec2 uv0;
    void main(){uv0=position.xy;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader: `
    varying vec2 uv0;
    uniform vec2 lens;
    uniform float time,travel,wind,storm,yaw;
    uniform sampler2D grain;
    uniform bool light;
    uniform vec3 zenith,lagoon,season;
    float noise(vec2 p){return texture2D(grain,p/256.).x;}
    void main(){
      vec2 d=uv0*lens;
      vec3 ray=normalize(vec3(d.x+yaw, d.y*.976-.218, .976+.218*d.y));
      vec3 sun=normalize(vec3(.133,.136,1.));
      float shine=length(ray-sun);
      float dusk=wind;
      vec3 horizon=mix(vec3(1.,.926,.75),vec3(1.,.65,.45),dusk);
      vec3 top=mix(vec3(.035,.39,.84),vec3(.265,.175,.51),dusk);
      float night=season.x;
      top=mix(top,zenith*(.77-night*.60),season.y*.83);
      horizon=mix(horizon,zenith*.58+vec3(.084,.04,.09),night);
      vec3 c;
      if(ray.y>0.){
        c=mix(horizon,mix(vec3(.27,.825,1.),vec3(.64,.39,.69),dusk),smoothstep(.0,.156,ray.y));
        c=mix(c,top,smoothstep(.086,.4,ray.y));
        vec2 s=vec2(ray.x*.86+time*.0021,ray.y*1.64);
        float layer=texture2D(grain,s).g*.76+texture2D(grain,s*2.7).g*.24;
        float sh=texture2D(grain,s+vec2(.002,.027)).g;
        float cover=smoothstep(.45,.61,layer+.16*storm)*smoothstep(0.,.042,ray.y);
        vec3 lit=mix(vec3(.99,.976,.94),vec3(.49,.706,.943),smoothstep(.42,.84,sh));
        lit=mix(lit,lit*vec3(1.,.7,.68),dusk*.65);
        c=mix(c,zenith*(.88-night*.54),season.y*smoothstep(.01,.18,ray.y)*.54);
        c=mix(c,lit*(1.-night*.63),cover);
        if(night>.45) {
          float stars=texture2D(grain,floor(ray.xy*260.)/256.).r;
          c+=smoothstep(.985,1.,stars)*night*(1.-cover)*smoothstep(.02,.14,ray.y);
        }
        c=mix(c,vec3(.047,.114,.265)+.28*layer,storm*(.48+cover*.43));
        c+=vec3(1.,.63,.20)*pow(max(0.,1.-shine),8.)*(1.-storm*.82)
          +vec3(1.,.89,.61)*(1.-smoothstep(.028,.033,shine))*(1.-storm);
        // Overlapping, hazy ridges at the far end of the channel.
        for(int i=0;i<3;i++){
          float k=float(i);
          float hill=texture2D(grain,vec2(ray.x*.229+.003*time/(k+2.),.46*k)).g;
          float rim=hill*.167*min(1.,abs(ray.x)*3.+.21)-k*.014;
          c=mix(c,mix(vec3(.365,.639,.74),vec3(.356,.247,.491),dusk),(1.-smoothstep(rim-.004,rim+.002,ray.y))*(.33+.127*k));
        }
        if(season.z>.5) c=mix(c,vec3(.052,.025,.12),1.-smoothstep(.026,.029,shine));
        c=mix(mix(horizon,vec3(.23,.34,.49),storm),c,smoothstep(.0,.025,ray.y));
      } else {
        float t=13./max(.001,-ray.y);
        vec2 v=ray.xz*t;
        v.y+=travel;
        float near=1.-smoothstep(75.,210.,t);
        float n=texture2D(grain,v*.009).g;
        if(!light) n+=.16*noise(v*.22);
        vec2 a=v*vec2(1.85,4.5);
        float w=noise(a*.46+time*.46);
        if(light) w=w*.7+noise(a-vec2(time*.68,0.))*.3;
        else w=w*.57+noise(a-vec2(time*.68,0.))*.27+noise(a*1.8)*.16;
        c=mix(vec3(.008,.22,.51),vec3(.024,.819,.802),smoothstep(.29,.974,n));
        c=mix(c,vec3(.065,.45,.75),.37*smoothstep(-.3,-.028,ray.y));
        c=mix(c,lagoon*(.5+.56*n)*(.95-night*.44),season.y*.66);
        float ripple=light ? w : noise(a*2.7+time*.66);
        c+=near*(.175*w-.086+smoothstep(.81,.91,w+.099*ripple)*.53+.083*(ripple-.5));
        if(!light) c+=smoothstep(.745,.838,n)*vec3(.44,.248,.071)*near*smoothstep(.44,.79,texture2D(grain,a*.003).g);
        c=mix(c,vec3(.16,.16,.43)+w*.15,dusk*.77);
        float glint=max(0.,1.-abs(ray.x-.133+.46*(w-.5))*4.);
        c+=vec3(1.,.84,.56)*pow(glint,4.)*(smoothstep(.61,.75,w+.09*ripple)+.124)*smoothstep(-.85,-.05,ray.y);
        c=mix(c,vec3(.02,.16,.32)+.19*w+.065*ripple,storm*.7);
        c=mix(c,mix(horizon,vec3(.23,.34,.49),storm),1.-smoothstep(.015,.11,-ray.y));
      }
      c*=1.-.112*dot(uv0,uv0);
      gl_FragColor=vec4(c,1.);
    }`,
  });
  const sky = new T.Mesh(new T.PlaneGeometry(2, 2), m);
  sky.renderOrder = -100;
  sky.frustumCulled = false;
  return sky;
}
export class World {
  renderer: T.WebGLRenderer;
  scene = new T.Scene();
  cam = new T.PerspectiveCamera(58, 1, 0.1, 350);
  sky = backdrop();
  plane = interceptor();
  boss = leviathan();
  ship = deck();
  boats = fleet(skiff, 4);
  level = 0;
  frame = 0;
  marks: T.Mesh[] = [];
  configure(n: number, frame: number) {
    if (this.frame !== frame) {
      this.plane.geometry.dispose();
      this.plane.geometry = interceptor(frame).geometry;
      this.frame = frame;
    }
    if (this.level === n) return;
    this.level = n;
    const r = routes[n - 1],
      uniforms = this.sky.material.uniforms;
    uniforms.zenith.value.set(r.sky).convertLinearToSRGB();
    uniforms.lagoon.value.set(r.sea).convertLinearToSRGB();
    uniforms.season.value.set(r.night, n === 1 ? 0 : 1, r.terrain === "eclipse" ? 1 : 0);
    this.glow.set(0x9ce5fb).lerp(new T.Color(r.sky), r.night * 0.8);
    this.rose.set(0xffb19b).lerp(new T.Color(r.sky), r.night);
    if (n !== 1 || this.marks.length) {
      this.boss.geometry.dispose();
      this.boss.geometry = flagship(r).geometry;
    }
    this.marks[0]?.geometry.dispose();
    for (const m of this.marks) this.scene.remove(m);
    this.marks = fleet(() => landmark(r), 4);
    this.marks.forEach((m, i) => {
      m.position.set(i % 2 ? -9.5 : 9.5, 0, -48 - i * 68);
      m.scale.setScalar(0.55 + (i % 3) * 0.16);
      this.scene.add(m);
    });
  }
  // Force the one-time WebGL uploads off the first question and boss frame.
  warm() {
    this.reset();
    const renderer = this.renderer;
    for (const mesh of [this.boats[0], this.guns, this.boss, this.ship, this.plane, this.enemy[0]])
      this.place(mesh, 0.5, 0.5, 16, 40, 4);
    renderer.setScissor(0, 0, 1, 1);
    renderer.setScissorTest(true);
    try {
      this.render();
    } finally {
      renderer.setScissorTest(false);
      this.reset();
    }
  }
  guns = fortress();
  rain = 0;
  yaw = 0;
  enemy = fleet(drone, 6);
  islands: T.Mesh[] = [];
  private detail: T.BufferGeometry[] = [];
  private far: T.BufferGeometry[] = [];

  w = 0;
  h = 0;
  u = 0;
  distance = 0;
  time = 0;
  storm = 0;
  private dpi = 0;
  readonly quality = new FlightQuality();
  private temp = new T.Vector3();
  private fog = new T.FogExp2(0x9ce5fb, 0.0117);
  private glow = new T.Color(0x9ce5fb);
  private rose = new T.Color(0xffb19b);
  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new T.WebGLRenderer({ canvas, alpha: false, antialias: true, powerPreference: "default" });
    this.cam.position.y = 13;
    this.cam.rotation.x = -0.22;
    this.cam.updateMatrixWorld();
    this.scene.fog = this.fog;
    const sun = new T.DirectionalLight(0xffefcc, 2.32);
    sun.position.set(-45, 70, 20);
    const rim = new T.DirectionalLight(0x80e9ff, 1.22);
    rim.position.set(24, 5, -26);
    this.scene.add(this.sky, new T.HemisphereLight(0xfff7ef, 0x79bfff, 1.84), sun, rim);
    for (const m of [this.boss, this.ship, ...this.enemy, ...this.boats, this.guns, this.plane]) {
      m.visible = false;
      this.scene.add(m);
    }
    const forms = Array.from({ length: 6 }, (_, i) => island(i, i === 2));
    this.detail = forms.map((m) => m.geometry);
    this.far = forms.map((_, i) => island(i, i === 2, true).geometry);
    for (let i = 0; i < 16; i++) {
      const m = forms[i % 6].clone(),
        s = i % 2 ? -1 : 1;
      const radius = 6 + ((i * 23) % 9);
      m.userData.index = i % 6;
      m.scale.set(radius, radius * 0.89, radius * 1.17);
      m.position.set(s * (radius + 6 + ((i * 13) % 15)), 0, -21 - i * 17);
      m.rotation.y = i * 1.72;
      this.scene.add(m);
      this.islands.push(m);
    }
    // Triplanar-like local coordinates keep rock and foliage detail fixed on the island.
    const terrain = this.islands[0].material as T.Material;
    terrain.onBeforeCompile = (pass) => {
      pass.uniforms.grain = this.sky.material.uniforms.grain;
      pass.vertexShader =
        "varying vec3 localP;\n" +
        pass.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n localP=position;");
      pass.fragmentShader =
        "varying vec3 localP;uniform sampler2D grain;\n" +
        pass.fragmentShader.replace(
          "#include <color_fragment>",
          `
        #include <color_fragment>
        vec2 p=localP.xz+localP.y*vec2(.38,1.);
        float a=texture2D(grain,p*1.25).g, q=texture2D(grain,p*3.9).x;
        float mask=smoothstep(.02,.16,localP.y);
        diffuseColor.rgb*=mix(.88+a*.26,.35+.96*a+.39*q,mask);
        diffuseColor.rgb+=vec3(.049,.094,.009)*mask*smoothstep(.52,.86,a);
      `,
        );
    };
  }
  resize(w: number, h: number) {
    if (!w || !h) return;
    // Cut the pixels the phone actually renders, not an unused upper limit.
    const full = Math.min(2, devicePixelRatio, Math.sqrt(1480000 / (w * h)));
    const dpi = full * this.quality.scale;
    if (this.w === w && this.h === h && this.dpi === dpi) return;
    this.w = w;
    this.h = h;
    this.u = Math.min(w, h);
    this.dpi = dpi;
    this.sky.material.uniforms.light.value = this.quality.tier >= 2;
    this.renderer.setSize(Math.round(w * dpi), Math.round(h * dpi), false);
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
    this.sky.material.uniforms.lens.value.set(this.cam.aspect * 0.5543, 0.5543);
  }
  // Screen-space flight rails back-projected into the camera. Touch and render
  // use the same plane even when the address bar or display orientation changes.
  place(m: T.Mesh, x: number, y: number, depth: number, width: number, span: number) {
    this.temp
      .set((x - 0.5) * 1.1086 * this.cam.aspect, (0.5 - y) * 1.1086, -1)
      .multiplyScalar(depth)
      .applyQuaternion(this.cam.quaternion)
      .add(this.cam.position);
    m.position.copy(this.temp);
    m.scale.setScalar((width * depth * 1.1086) / this.h / span);
    m.visible = true;
  }
  project(m: T.Mesh, x: number, y: number, z: number) {
    m.updateMatrixWorld();
    const p = this.temp.set(x, y, z).applyMatrix4(m.matrixWorld).project(this.cam);
    p.x = ((1 + p.x) * this.w) / 2;
    p.y = ((1 - p.y) * this.h) / 2;
    return p;
  }
  step(dt: number, speed: number, wind: number, squall = false, steer = 0) {
    this.time += dt;
    this.distance = (this.distance + dt * speed) % 25600;
    this.storm += clamp(wind - this.storm, -dt * 0.21, dt * 0.21);
    this.rain += clamp(Number(squall) - this.rain, -dt * 0.32, dt * 0.32);
    this.yaw += clamp(-steer * 0.22 - this.yaw, -dt * 0.25, dt * 0.25);
    this.cam.rotation.y = this.yaw;
    this.cam.updateMatrixWorld();
    this.fog.color
      .copy(this.glow)
      .lerp(this.rose, this.storm)
      .multiplyScalar(1 - 0.64 * this.rain);
    const f = this.sky.material.uniforms;
    f.time.value = this.time;
    f.travel.value = this.distance;
    f.wind.value = this.storm;
    f.storm.value = this.rain;
    f.yaw.value = -this.yaw;
    const farZ = farLimits[this.quality.tier];
    const detailZ = detailLimits[this.quality.tier];
    for (const m of this.marks) {
      m.position.z += dt * speed;
      if (m.position.z > 14) m.position.z -= 272;
      m.visible = m.position.z > farZ && m.position.z < -3;
    }
    for (const m of this.islands) {
      m.position.z += dt * speed;
      m.visible =
        m.position.z > farZ &&
        m.position.z < 15 &&
        Math.abs(m.position.x - this.yaw * m.position.z) < m.scale.x * 2 - m.position.z * 0.64 * this.cam.aspect;
      m.geometry = (m.position.z < detailZ ? this.far : this.detail)[m.userData.index];
      if (m.position.z > 22) {
        m.position.z -= 272;
        m.position.x = Math.sign(m.position.x) * (m.scale.x + 6 + Math.random() * 27);
        m.rotation.y += 1.1;
      }
    }
  }
  render() {
    this.renderer.render(this.scene, this.cam);
  }
  attract(now: number) {
    const dt = Math.min(0.05, this.quality.frame(now) / 1000);
    this.resize(this.w, this.h);
    this.step(dt, 5, 0);
    const t = this.time;
    this.place(this.plane, 0.5, 0.535 + Math.sin(t) * 0.024, 8, this.u * 0.8, 6.3);
    this.plane.rotation.set(
      0.21 + Math.sin(t * 0.9) * 0.07,
      2.43 + Math.sin(t * 0.44) * 0.44,
      0.26 + Math.cos(t) * 0.1,
    );
    for (let i = 0; i < 2; i++) {
      const d = this.enemy[i];
      this.place(
        d,
        0.5 + ((i ? 1 : -1) * this.u * 0.33) / this.w,
        0.334 + Math.sin(t + i * 3) * 0.023,
        21,
        this.u * 0.116,
        3.5,
      );
      d.rotation.set(0.2, Math.PI, Math.sin(t + i * 2) * 0.31);
    }
    this.render();
  }
  reset() {
    this.quality.interrupt();
    for (const m of [this.plane, ...this.enemy, ...this.boats, this.guns, this.boss, this.ship]) m.visible = false;
  }
  dispose() {
    const geo = new Set<T.BufferGeometry>([...this.detail, ...this.far]);
    this.scene.traverse((m) => {
      if (m instanceof T.Mesh) geo.add(m.geometry);
    });
    geo.forEach((g) => g.dispose());
    this.sky.material.uniforms.grain.value.dispose();
    this.sky.material.dispose();
    this.renderer.dispose();
  }
}
export { tau, clamp };
