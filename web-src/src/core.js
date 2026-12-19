import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import SHEETS from './sprites.json';

export const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const TAU = Math.PI * 2;
const FOV = 40;
const CAM = 5 / Math.tan((FOV / 2) * Math.PI / 180); // z = 0 plane is exactly 10 units tall

/* ---------- Shared GLSL ---------- */

const NOISE = /* glsl */`
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<OCT;i++){ s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
`;

// One motion model for every particle: position is a pure function of time, so the CPU does nothing per particle.
const MOTION = /* glsl */`
attribute vec4 aSeed; attribute vec4 aMot; attribute float aSize; attribute vec3 aCol;
uniform float uTime, uPx, uWind; uniform vec3 uView, uPointer; uniform vec2 uZ;
vec3 place(){
  float z=mix(uZ.x,uZ.y,aSeed.z), k=(uView.z-z)/uView.z;
  float hw=uView.x*k+1., hh=uView.y*k+1.;
  float ph=aSeed.y+uTime*aMot.x/(2.*hh);
  vec2 p=vec2((fract(aSeed.x+floor(ph)*.618+uWind*uTime/(2.*hw))*2.-1.)*hw,(fract(ph)*2.-1.)*hh);
  p.x+=aMot.y*(sin(uTime*aMot.z+aSeed.w*40.)+.3*sin(uTime*aMot.z*2.3+aSeed.x*20.));
  vec2 d=p-uPointer.xy*k; p+=d*exp(-dot(d,d)*.7)*uPointer.z;
  return vec3(p,z);
}
mat3 rotAxis(vec3 a,float t){ float c=cos(t),s=sin(t),o=1.-c; a=normalize(a);
  return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*s,o*a.z*a.x-a.y*s, o*a.x*a.y-a.z*s,o*a.y*a.y+c,o*a.y*a.z+a.x*s, o*a.z*a.x+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+c); }
`;

const PREMUL = { transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide };

export class Stage {
  constructor(host, q) {
    this.q = q;
    this.host = host;
    this.time = 0;
    this.updates = [];
    this.trash = [];
    this.dom = [];
    this.alive = true;
    this.mobile = matchMedia('only screen and (max-width: 768px)').matches;

    const r = this.renderer = new THREE.WebGLRenderer({
      alpha: true, antialias: !q.low, stencil: false, powerPreference: q.low ? 'low-power' : 'default',
    });
    r.setClearColor(0, 0);
    r.autoClear = false;
    r.toneMapping = THREE.NeutralToneMapping;
    r.debug.checkShaderErrors = !!window.SEASONALS_DEBUG;
    host.appendChild(r.domElement);

    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 60);
    this.camera.position.z = CAM;
    this.scene = new THREE.Scene();
    this.fxScene = new THREE.Scene();
    this.fxCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.u = {
      uTime: { value: 0 }, uPx: { value: 0.01 }, uView: { value: new THREE.Vector3(8, 5, CAM) },
      uPointer: { value: new THREE.Vector3(99, 99, 0) }, uDpr: { value: 1 }, uRes: { value: new THREE.Vector2(1, 1) },
    };
    this.pointer = new THREE.Vector3(99, 99, 0);
    this.resize();
  }

  /* ---------- Sizes ---------- */
  get hw() { return this.u.uView.value.x; }
  px(n) { return n * this.u.uPx.value; }
  halfW(z) { return this.hw * (CAM - z) / CAM; }
  n(desktop, mobile = desktop) { return Math.max(1, Math.round((this.mobile ? mobile : desktop) * (this.q.low ? 0.5 : 1))); }

  resize() {
    const w = innerWidth, h = innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, this.q.dpr);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.u.uView.value.set(5 * w / h, 5, CAM);
    this.u.uPx.value = 10 / h;
    this.u.uDpr.value = dpr;
    this.u.uRes.value.set(w, h);
    this.rt?.setSize(Math.ceil(w * this.q.fx), Math.ceil(h * this.q.fx));
  }

  /* ---------- Lifecycle ---------- */
  keep(o) { this.trash.push(o); return o; }
  update(fn) { this.updates.push(fn); }

  render(dt) {
    this.time += dt;
    this.u.uTime.value = this.time;
    const p = this.u.uPointer.value;
    p.lerp(this.pointer, Math.min(1, dt * 6));
    for (const f of this.updates) f(this.time, dt);
    const r = this.renderer;
    if (this.rt) { r.setRenderTarget(this.rt); r.clear(); r.render(this.fxScene, this.fxCam); r.setRenderTarget(null); }
    r.clear();
    r.render(this.scene, this.camera);
  }

  destroy() {
    this.alive = false;
    this.scene.traverse(o => { o.geometry?.dispose(); [].concat(o.material || []).forEach(m => m.dispose()); });
    this.fxScene.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
    this.trash.forEach(o => o.dispose());
    this.rt?.dispose();
    this.dom.forEach(e => e.remove());
    this.renderer.dispose();
    this.renderer.forceContextLoss(); // hand the GPU memory back now, not at the next GC
    this.renderer.domElement.remove();
    this.updates = [];
  }

  /* ---------- Textures ---------- */
  async image(path) {
    const img = new Image();
    await new Promise((ok, fail) => { // not decode(): it can hang while the page is not being painted
      img.onload = ok;
      img.onerror = () => fail(new Error(`cannot load ${path}`));
      img.src = this.q.base + path;
    });
    return this.texture(img);
  }

  texture(img) {
    const t = this.keep(new THREE.Texture(img));
    t.premultiplyAlpha = true;
    t.anisotropy = this.q.low ? 1 : 4;
    t.needsUpdate = true;
    return t;
  }

  /** Draws each function into a cell of one canvas texture. Functions draw in a -1..1 box, y down. */
  atlas(draws, cell = 256) {
    if (this.q.low) cell /= 2;
    const cols = Math.ceil(Math.sqrt(draws.length)), rows = Math.ceil(draws.length / cols);
    const c = document.createElement('canvas');
    c.width = cols * cell; c.height = rows * cell;
    const g = c.getContext('2d');
    draws.forEach((d, i) => {
      g.save();
      g.translate((i % cols + 0.5) * cell, (Math.floor(i / cols) + 0.5) * cell);
      g.scale(cell * 0.45, cell * 0.45);
      g.lineCap = g.lineJoin = 'round';
      d(g);
      g.restore();
    });
    return { tex: this.texture(c), cols, rows, n: draws.length };
  }

  env() {
    if (this.scene.environment) return;
    const gen = new THREE.PMREMGenerator(this.renderer), room = new RoomEnvironment();
    const target = this.keep(gen.fromScene(room, 0.04));
    this.scene.environment = target.texture;
    this.scene.environmentIntensity = 0.75;
    room.dispose(); gen.dispose();
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(-4, 7, 9);
    this.scene.add(sun);
  }

  /* ---------- Particles ---------- */
  instance(geo, n, o) {
    const g = new THREE.InstancedBufferGeometry().copy(geo);
    geo.dispose();
    g.instanceCount = n;
    const seed = [], mot = [], size = [], col = [], cell = [];
    const cols = (o.colors || ['#fff']).map(c => new THREE.Color().setStyle(c, o.linear ? THREE.SRGBColorSpace : THREE.LinearSRGBColorSpace));
    const zs = Array.from({ length: n }, () => Math.random()).sort((a, b) => a - b); // far to near, for blending
    for (let i = 0; i < n; i++) {
      seed.push(rnd(), rnd(), zs[i], rnd());
      mot.push(rnd(...(o.speed || [-1, -0.5])), rnd(...(o.sway || [0, 0])), rnd(...(o.freq || [0.4, 1])), rnd(...(o.tumble || [0, 0])) * pick([-1, 1]));
      size.push(rnd(...(o.px || [20, 30])));
      const c = pick(cols); col.push(c.r, c.g, c.b);
      cell.push(o.cells ? pick(o.cells) : Math.floor(rnd(o.atlas?.n || 1)));
    }
    const a = (name, d, s) => g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(d), s));
    a('aSeed', seed, 4); a('aMot', mot, 4); a('aSize', size, 1); a('aCol', col, 3); a('aCell', cell, 1);
    return g;
  }

  add(obj, order = 0) { obj.frustumCulled = false; obj.renderOrder = order; this.scene.add(obj); return obj; }

  motionUniforms(o) {
    return { ...this.u, uWind: { value: o.wind || 0 }, uZ: { value: new THREE.Vector2(...(o.z || [-6, 3])) } };
  }

  /** Textured cards tumbling in 3D: leaves, petals, confetti, snowflakes, notes... */
  cards(n, o) {
    const seg = o.bend || o.flap ? (this.q.low ? 4 : 8) : 1;
    const geo = this.instance(new THREE.PlaneGeometry(1, 1, seg, 1), n, o);
    const mat = new THREE.ShaderMaterial({
      ...PREMUL,
      uniforms: {
        ...this.motionUniforms(o), uMap: { value: o.atlas.tex }, uGrid: { value: new THREE.Vector2(o.atlas.cols, o.atlas.rows) },
        uBend: { value: o.bend || 0 }, uFlap: { value: o.flap || 0 }, uGloss: { value: o.gloss || 0 }, uGlow: { value: o.glow || 0 },
        uTilt: { value: o.tilt ?? -1 }, uSteady: { value: o.steady || o.flap ? 1 : 0 }, uAlpha: { value: o.alpha ?? 1 }, uLit: { value: o.lit ?? 1 }, uBlur: { value: o.blur ?? 2.5 },
      },
      vertexShader: MOTION + /* glsl */`
        attribute float aCell; uniform vec2 uGrid; uniform float uBend,uFlap,uTilt,uSteady;
        varying vec2 vUv; varying vec3 vCol,vPos; varying float vZ;
        void main(){
          vec3 p=position; float t=uTime*aMot.w+aSeed.w*40.;
          p.z+=uBend*(p.x*p.x*1.6+p.y*.35*sin(t*1.7+p.x*3.))*(.6+.6*sin(t*.9));
          if(uFlap>0.){ float a=sin(uTime*uFlap*(.8+aSeed.w*.5)+aSeed.x*30.)*.95+.15; p=vec3(p.x*cos(a),p.y,abs(p.x)*sin(a)); }
          p*=aSize*uPx;
          if(uTilt<0.) p=rotAxis(aSeed.wzx-.45,t)*p;                                   // free tumble
          else p=rotAxis(vec3(0,0,1),sin(uTime*aMot.z*1.3+aSeed.w*40.)*uTilt)*rotAxis(vec3(.15,1,0),uSteady>0.?sin(t*.5+aSeed.x*9.+uTime*.5)*.45:t)*p; // stays upright
          vPos=place()+p; vZ=vPos.z; vCol=aCol;
          vUv=(uv+vec2(mod(aCell,uGrid.x),uGrid.y-1.-floor(aCell/uGrid.x)))/uGrid;
          gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uMap; uniform float uGloss,uGlow,uAlpha,uLit,uBlur;
        varying vec2 vUv; varying vec3 vCol,vPos; varying float vZ;
        void main(){
          float dof=smoothstep(.5,3.5,vZ)+smoothstep(-3.,-8.,vZ)*.6;
          vec4 c=texture2D(uMap,vUv,dof*uBlur); if(c.a<.01) discard;
          c.rgb*=vCol;
          vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos))); if(!gl_FrontFacing) c.rgb*=mix(1.,.82,uLit);
          vec3 L=normalize(vec3(-.4,.7,.6)), H=normalize(L+vec3(0,0,1));
          c.rgb*=mix(1.,.5+.62*abs(dot(n,L)),uLit);
          c.rgb+=c.a*uGloss*pow(abs(dot(n,H)),40.);
          gl_FragColor=vec4(c.rgb,c.a*(1.-uGlow))*uAlpha*(1.-smoothstep(-4.,-9.,vZ)*.5);
        }`,
    });
    return this.add(new THREE.Mesh(geo, mat), o.order ?? 2);
  }

  /** Round point sprites: snow, dust, stars, bubbles, bokeh. By far the cheapest layer. */
  points(n, o) {
    const geo = new THREE.BufferGeometry();
    const inst = this.instance(new THREE.PlaneGeometry(1, 1), n, o);
    for (const k of ['aSeed', 'aMot', 'aSize', 'aCol']) geo.setAttribute(k, new THREE.BufferAttribute(inst.attributes[k].array, inst.attributes[k].itemSize));
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    inst.dispose();
    const SHAPES = {
      soft: 'a=exp(-d*d*5.)-.0067;',
      dot: 'a=smoothstep(1.,.55,d);',
      star: 'a=exp(-d*d*28.)+.35*exp(-abs(p.x*p.y)*130.)*exp(-d*3.5);',
      bubble: 'a=smoothstep(1.,.94,d)*(.08+.75*pow(d,7.)); c=mix(c,.6+.4*cos(6.28*(d*.8+p.y*.35+vSeed)+vec3(0,2.1,4.2)),.45*smoothstep(.5,1.,d)); a+=.9*smoothstep(.22,.05,length(p-vec2(-.4,.42)))+.35*smoothstep(.14,.02,length(p-vec2(.42,-.45)));',
      bokeh: 'a=smoothstep(1.,.9,d)*(.45+.55*pow(d,4.));',
    };
    const mat = new THREE.ShaderMaterial({
      ...PREMUL,
      uniforms: { ...this.motionUniforms(o), uGlow: { value: o.glow ?? 1 }, uTwinkle: { value: o.twinkle || 0 }, uAlpha: { value: o.alpha ?? 1 } },
      vertexShader: MOTION + /* glsl */`
        uniform float uDpr,uTwinkle,uAlpha; varying vec3 vCol; varying float vA,vSeed;
        void main(){
          vec3 p=place(); vCol=aCol; vSeed=aSeed.w;
          float k=uView.z/(uView.z-p.z);
          vA=uAlpha*mix(1.,.5+.5*sin(uTime*(1.+aSeed.w*3.)+aSeed.x*50.),uTwinkle)*(1.-smoothstep(1.5,4.,p.z)*.55);
          gl_PointSize=max(aSize*k*uDpr,1.5); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }`,
      fragmentShader: /* glsl */`
        uniform float uGlow; varying vec3 vCol; varying float vA,vSeed;
        void main(){ vec2 p=gl_PointCoord*2.-1.; p.y=-p.y; float d=length(p),a; vec3 c=vCol; ${SHAPES[o.shape || 'soft']}
          a*=vA; if(a<.004) discard; gl_FragColor=vec4(c*a,a*(1.-uGlow)); }`,
    });
    return this.add(new THREE.Points(geo, mat), o.order ?? 1);
  }

  /** Real 3D meshes lit by an environment map, sharing the particle motion. */
  solids(n, geo, matOpts, o) {
    this.env();
    const g = this.instance(geo, n, { ...o, linear: true });
    const U = this.motionUniforms(o);
    const Mat = matOpts.clearcoat ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
    const { inject, ...std } = matOpts;
    const mat = new Mat({ roughness: 0.4, ...std });
    const upright = o.tilt !== undefined;
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>\n${MOTION}\nvarying vec3 vTint,vObj;\nmat3 spin(){ float t=uTime*aMot.w+aSeed.w*40.; return ${upright
          ? `rotAxis(vec3(0,0,1),sin(uTime*aMot.z*1.3+aSeed.w*40.)*${o.tilt.toFixed(2)})*rotAxis(vec3(0,1,0),${o.steady ? 'sin(uTime*.5+aSeed.x*30.)*.5' : 't'})` : 'rotAxis(aSeed.wzx-.45,t)'}; }`)
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=spin()*normal;')
        .replace('#include <begin_vertex>', 'vTint=aCol; vObj=position; vec3 transformed=place()+spin()*position*aSize*uPx;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec3 vTint,vObj;')
        .replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb*=vTint;\n${inject?.color || ''}`)
        .replace('#include <emissivemap_fragment>', inject?.emissive || '');
    };
    mat.customProgramCacheKey = () => JSON.stringify([o.tilt, o.steady, inject]);
    return this.add(new THREE.Mesh(g, mat), o.order ?? 0);
  }

  /* ---------- Full-screen shaders, drawn at reduced resolution ---------- */
  /** `body` fills `vec3 c; float a;` (a = opacity, c = premultiplied light; a = 0 adds light). uv 0..1 y up, p aspect-corrected. */
  fx(body, uniforms = {}, { full = false, order = -10, helpers = '' } = {}) {
    const mat = new THREE.ShaderMaterial({
      ...PREMUL, depthTest: false,
      defines: { OCT: this.q.low ? 2 : 4 },
      uniforms: { ...this.u, ...uniforms },
      vertexShader: 'varying vec2 uvv; void main(){ uvv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: /* glsl */`uniform float uTime,uPx; uniform vec2 uRes; varying vec2 uvv;
        ${Object.entries(uniforms).map(([k, v]) => `uniform ${v.type || (v.value?.isTexture ? 'sampler2D' : v.value?.isColor || v.value?.isVector3 ? 'vec3' : v.value?.isVector2 ? 'vec2' : 'float')} ${k};`).join('')}
        ${NOISE}${helpers}
        void main(){ vec2 uv=uvv,p=(uv-.5)*vec2(uRes.x/uRes.y,1.); float t=uTime,a=0.; vec3 c=vec3(0);
          ${body}
          float dith=(hash(gl_FragCoord.xy+fract(t))-.5)/160.; gl_FragColor=vec4(max(c+dith*step(.002,c),0.),clamp(a,0.,1.)); }`,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    if (full) { this.scene.add(mesh); return mesh; }
    if (!this.rt) {
      this.rt = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
        depthTest: false, depthWrite: false, uniforms: { m: { value: this.rt.texture } }, // opaque pass: painted first, under the solid meshes
        vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
        fragmentShader: 'uniform sampler2D m; varying vec2 v; void main(){ gl_FragColor=texture2D(m,v); }',
      }));
      this.add(quad, -100);
      this.resize();
    }
    this.fxScene.add(mesh);
    return mesh;
  }

  /* ---------- Sprites ---------- */
  /** An image or a sprite sheet on a deformable card. Origin is its centre, or its feet with `foot`. */
  async sprite(name, o = {}) {
    const s = SHEETS[name];
    const tex = await (this.texCache ??= {}, this.texCache[name] ??= this.image(s ? `sprites/${name}.webp` : name));
    const [n, cols, rows, fps, w, h] = s || [1, 1, 1, 1, tex.image.width, tex.image.height];
    if (o.pixel) { tex.magFilter = THREE.NearestFilter; }
    const geo = new THREE.PlaneGeometry(w / h, 1, o.swim || o.flap ? 12 : 1, 1);
    if (o.foot) geo.translate(0, 0.5, 0);
    const mat = new THREE.ShaderMaterial({
      ...PREMUL,
      uniforms: {
        ...this.u, uMap: { value: tex }, uGrid: { value: new THREE.Vector2(cols, rows) }, uFrame: { value: 0 }, uPh: { value: rnd(50) },
        uSwim: { value: o.swim || 0 }, uFlap: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) }, uAlpha: { value: 1 }, uBlur: { value: o.blur || 0 },
      },
      vertexShader: /* glsl */`
        uniform float uTime,uFrame,uPh,uSwim,uFlap; uniform vec2 uGrid; varying vec2 vUv; varying float vL;
        void main(){ vec3 p=position; vL=1.;
          if(uSwim!=0.){ float q=uv.x*sign(uSwim)-min(sign(uSwim),0.); float w=(1.-q)*(1.-q); float b=sin(uTime*7.+uPh+q*4.)*w*abs(uSwim); p.z+=b*.9; p.x+=abs(b)*.2; vL=1.+b*.5; }
          if(uFlap!=0.){ p.z+=abs(p.x)*sin(uFlap); p.x*=cos(uFlap); vL=1.-.3*abs(sin(uFlap)); }
          vUv=(uv+vec2(mod(uFrame,uGrid.x),uGrid.y-1.-floor(uFrame/uGrid.x)))/uGrid;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uMap; uniform vec3 uTint; uniform float uAlpha,uBlur; varying vec2 vUv; varying float vL;
        void main(){ vec4 c=texture2D(uMap,vUv,uBlur); if(c.a<.01) discard; gl_FragColor=vec4(c.rgb*uTint*vL,c.a)*uAlpha; }`,
    });
    const m = this.add(new THREE.Mesh(geo, mat), o.order ?? 3);
    m.size = px => { m.userData.s = this.px(px); m.scale.setScalar(m.userData.s); return m; };
    m.size(o.px || 80);
    m.frame = f => { mat.uniforms.uFrame.value = Math.floor(f) % n; };
    const ph = rnd(n);
    if (n > 1 && !o.manual) this.update(t => { if (m.visible) m.frame(t * (o.fps || fps) + ph); });
    return m;
  }

  /** Sends an object across the screen again and again. `faces` is the side the artwork looks at (1 = right). */
  cross(m, { dur = [10, 14], rest = [1, 6], y = () => 0, z = () => 0, faces = 1, pose, start, margin = 2 }) {
    let t0, D, dir, y0, z0;
    const reset = (t, first) => {
      D = rnd(...dur); dir = pick([-1, 1]); y0 = y(); z0 = z();
      t0 = t + (first ? (start ?? -rnd(D)) : rnd(...rest));
      m.userData.run = (m.userData.run || 0) + 1;
    };
    this.update((t, dt) => {
      if (t0 === undefined) reset(t, true);
      if (t > t0 + D) reset(t);
      const p = (t - t0) / D;
      m.visible = p >= 0;
      if (!m.visible) return;
      m.position.set(dir * (p * 2 - 1) * (this.halfW(z0) + margin), y0, z0);
      const s = m.userData.s ?? (m.userData.s = m.scale.y);
      m.scale.x = s * dir * faces;
      pose?.(m, p, t, dir, dt);
    });
    return m;
  }

  /* ---------- Grass, flowers, seaweed ---------- */
  /** `layer` -1 draws behind the actors, 1 in front. */
  meadow(n, { px = [25, 70], width = 4, colors, sway = 0.25, speed = 1.4, flowers = 0, flowerColors, layer = -1, atlas, base = 0 }) {
    const make = (count, geo, isFlower, cols) => {
      const g = this.instance(geo, count, { px, colors: cols, atlas });
      const mat = new THREE.ShaderMaterial({
        ...PREMUL, uniforms: { ...this.u, uMap: { value: atlas?.tex || null }, uW: { value: width }, uSway: { value: sway }, uSp: { value: speed }, uBase: { value: base }, uN: { value: atlas?.cols || 1 } },
        vertexShader: /* glsl */`
          attribute vec4 aSeed; attribute float aSize,aCell; attribute vec3 aCol;
          uniform float uTime,uPx,uW,uSway,uSp,uBase,uN; uniform vec3 uView,uPointer; varying vec3 vCol; varying vec2 vUv;
          void main(){
            float h=${isFlower ? '1.' : 'uv.y'}, H=aSize*uPx, x=(aSeed.x*2.-1.)*(uView.x+.3);
            float gust=sin(uTime*uSp+x*.9)+.5*sin(uTime*uSp*2.1+x*2.3+aSeed.w*6.);
            float bend=(aSeed.w-.5)*.6+gust*uSway;
            float d=x-uPointer.x; bend+=sign(d)*exp(-d*d*1.5)*smoothstep(-2.5,-5.,uPointer.y)*uPointer.z*1.2;
            vec3 p=vec3(x+bend*H*h*h,-uView.y+(uBase*uPx)+H*h*(1.-.18*bend*bend*h),0.);
            ${isFlower ? 'p.xy+=position.xy*uPx*(9.+aSeed.z*9.); vUv=(uv+vec2(aCell,0.))/vec2(uN,1.); vCol=aCol;'
              : 'p.x+=position.x*uW*uPx*(1.-pow(h,1.6)*.92)*(.6+aSeed.z*.8); vUv=uv; vCol=aCol*(.45+.75*h)*(.8+.4*aSeed.z);'}
            gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
        fragmentShader: isFlower
          ? 'uniform sampler2D uMap; varying vec3 vCol; varying vec2 vUv; void main(){ vec4 c=texture2D(uMap,vUv); if(c.a<.02) discard; gl_FragColor=vec4(c.rgb*vCol,c.a); }'
          : 'varying vec3 vCol; varying vec2 vUv; void main(){ gl_FragColor=vec4(vCol*(.85+.3*abs(vUv.x-.5)),1.); }',
      });
      this.add(new THREE.Mesh(g, mat), layer < 0 ? -2 : 6);
    };
    make(n, new THREE.PlaneGeometry(1, 1, 1, 6), false, colors);
    if (flowers) make(flowers, new THREE.PlaneGeometry(2, 2), true, flowerColors);
  }

  /** Falling streaks with splashes on the bottom edge. */
  rain(n, { speed = 1, slant = 0.12, color = '#a9c8e8', alpha = 0.45 }) {
    const c = new THREE.Color().setStyle(color, THREE.LinearSRGBColorSpace);
    const mk = (count, geo, vs, fs) => {
      const g = this.instance(geo, count, {});
      this.add(new THREE.Mesh(g, new THREE.ShaderMaterial({
        ...PREMUL, uniforms: { ...this.u, uS: { value: speed }, uSl: { value: slant }, uC: { value: c }, uA: { value: alpha } },
        vertexShader: `attribute vec4 aSeed; uniform float uTime,uS,uSl,uPx; uniform vec3 uView; varying vec2 vUv; varying float vA; void main(){ vUv=uv; ${vs} gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
        fragmentShader: `uniform vec3 uC; uniform float uA; varying vec2 vUv; varying float vA; void main(){ float a; ${fs} a*=vA*uA; gl_FragColor=vec4(uC*a,a*.55); }`,
      })), 1);
    };
    mk(n, new THREE.PlaneGeometry(1, 1),
      `float z=mix(-9.,4.,aSeed.z),k=(uView.z-z)/uView.z,hh=uView.y*k+1.5,hw=uView.x*k+2.; float v=(16.+6.*aSeed.w)*uS;
       float ph=aSeed.y+uTime*v/(2.*hh); float y=hh-fract(ph)*2.*hh; float x=(fract(aSeed.x+floor(ph)*.618)*2.-1.)*hw;
       float L=(.5+.5*aSeed.w)*.9; y+=position.y*L; x+=y*uSl+position.x*uPx*mix(1.5,3.,aSeed.z); vA=.35+.65*aSeed.z; vec3 p=vec3(x,y,z);`,
      'a=smoothstep(0.,.2,vUv.y)*(1.-vUv.y)*1.6*smoothstep(.5,.1,abs(vUv.x-.5));');
    mk(Math.round(n / 4), new THREE.PlaneGeometry(2, 1),
      `float ph=aSeed.y*7.+uTime*(1.6+aSeed.w)*min(uS,2.); float f=fract(ph); float x=(fract(aSeed.x+floor(ph)*.618)*2.-1.)*uView.x;
       vA=1.-f; vec3 p=vec3(x+position.x*(.05+f*.22),-uView.y+(position.y+.5)*(.05+f*.2)+aSeed.z*.12,0.);`,
      'vec2 q=vec2((vUv.x-.5)*2.,vUv.y); float d=length(q); a=smoothstep(.25,.0,abs(d-.75))*step(d,1.);');
  }
}

export { THREE, SHEETS };
