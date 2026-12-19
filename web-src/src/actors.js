// Moving characters and effects shared by several themes. The world is 10 units tall, y = -5 is the bottom edge.
import * as THREE from 'three';
import { rnd, pick, TAU } from './core.js';
import * as art from './art.js';
import * as shape from './shapes.js';

export const GROUND = -5;
export const uni = value => ({ value });
export const color = c => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace); // raw sRGB values, for our own shaders
const LIGHT = { transparent: true, premultipliedAlpha: true, depthWrite: false };
const FLAT_VS = 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const viewH = z => 5 * (13.74 - z) / 13.74;

export function glow(col, k, depthTest = true) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    ...LIGHT, depthTest, uniforms: { col: uni(col), k: uni(k * 0.5) }, vertexShader: FLAT_VS,
    fragmentShader: 'varying vec2 v; uniform vec3 col; uniform float k; void main(){ float d=length(v*2.-1.); float a=exp(-d*d*4.5)*smoothstep(1.,.6,d); gl_FragColor=vec4(col*a*k,0.); }',
  }));
  m.renderOrder = 1;
  return m;
}

/** A canvas drawing on a card whose two halves can flap. */
export function drawn(S, draw, px) {
  const m = S.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 2, 1), new THREE.ShaderMaterial({
    ...LIGHT, side: THREE.DoubleSide, uniforms: { m: uni(S.atlas([draw]).tex), f: uni(0) },
    vertexShader: 'uniform float f; varying vec2 v; void main(){ v=uv; vec3 p=position; p.z+=abs(p.x)*sin(f); p.x*=cos(f); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
    fragmentShader: 'uniform sampler2D m; varying vec2 v; void main(){ vec4 c=texture2D(m,v); if(c.a<.01) discard; gl_FragColor=c; }',
  })), 4);
  m.userData.s = S.px(px);
  m.scale.setScalar(m.userData.s);
  return m;
}

export function bats(S, n, px) {
  for (let i = 0; i < n; i++) {
    const m = drawn(S, art.bat, rnd(...px)), o = rnd(9), w = rnd(10, 16);
    S.cross(m, {
      dur: [7, 14], rest: [0, 6], y: () => rnd(-1, 4), z: () => rnd(-5, 2),
      pose: (b, p, t, dir) => {
        b.position.y += Math.sin(t * 1.7 + o) * 0.6 + Math.sin(t * 4.1 + o) * 0.15;
        b.material.uniforms.f.value = Math.sin(t * w + o) * 0.95;
        b.rotation.set(0.35, dir * 0.35, dir * Math.cos(t * 1.7 + o) * 0.3);
      },
    });
  }
}

export async function butterflies(S, n) {
  for (let i = 0; i < n; i++) {
    const m = await S.sprite(`butterfly${i % 2 + 1}`, { px: rnd(34, 52), flap: true }), o = rnd(9), w = rnd(9, 13);
    S.cross(m, {
      dur: [22, 38], rest: [0, 5], y: () => rnd(-3, 2), z: () => rnd(-2, 1.5),
      pose: (b, p, t, dir) => {
        b.position.y += Math.sin(t * 0.9 + o) * 0.9 + Math.sin(t * 2.7 + o) * 0.25;
        b.position.x += Math.sin(t * 0.6 + o) * 0.8;
        const glide = Math.max(0, Math.sin(t * 0.8 + o * 2) - 0.6) * 2;
        b.material.uniforms.uFlap.value = 0.35 + Math.sin(t * w + o) * 0.95 * (1 - glide);
        b.rotation.set(-0.5, 0, -dir * (0.7 + 0.25 * Math.cos(t * 0.9 + o)));
      },
    });
  }
}

/** Drops on a thread, dangles, climbs back. Flees from the pointer. */
export function spider(S) {
  const m = drawn(S, art.spider, 58);
  const thread = S.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: '#cfd2dd', transparent: true, opacity: 0.45 })), 3);
  let t0 = rnd(5), D, x, depth, flee;
  const reset = t => { t0 = t; D = rnd(9, 15); x = rnd(-0.85, 0.85); depth = rnd(2.5, 7); flee = 0; };
  reset(t0);
  S.update((t, dt) => {
    const q = (t - t0) / D;
    m.visible = thread.visible = q >= 0 && q < 1;
    if (q >= 1) reset(t + rnd(1, 6));
    if (!m.visible) return;
    const e = q < 0.3 ? 1 - (1 - q / 0.3) ** 3 : q > 0.8 ? 1 - ((q - 0.8) / 0.2) ** 2 : 1;
    const sway = Math.sin(t * 0.9 + x * 9) * 0.07;
    if (S.pointer.z && Math.hypot(m.position.x - S.pointer.x, m.position.y - S.pointer.y) < 0.7) flee ||= 0.01;
    if (flee) flee += dt * 14;
    if (flee > depth + 1) { reset(t + rnd(2, 7)); m.visible = thread.visible = false; return; }
    const len = Math.max(0, depth * e + Math.sin(t * 2.2) * 0.12 * e - flee);
    m.position.set(x * S.hw + Math.sin(sway) * len, 5.3 - Math.cos(sway) * len, 0.2);
    m.rotation.z = sway + Math.sin(t * 9) * (q < 0.3 || q > 0.8 ? 0.04 : 0.008);
    thread.position.copy(m.position);
    thread.rotation.z = sway;
    thread.scale.set(S.px(1.2), len + 0.4, 1);
  });
}

/** Pairs of eyes blinking in the dark along the bottom edge. */
export function eyes(S, n) {
  const pos = [], ph = [];
  for (let i = 0; i < n; i++) { const x = rnd(-0.95, 0.95), y = rnd(-4.7, -3.6), p = rnd(60), z = rnd(0.7, 1.3); for (const s of [-1, 1]) { pos.push(x, y, s * z); ph.push(p, z); } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('p', new THREE.Float32BufferAttribute(ph, 2));
  S.add(new THREE.Points(g, new THREE.ShaderMaterial({
    ...LIGHT, uniforms: S.u,
    vertexShader: `attribute vec2 p; uniform float uTime,uPx,uDpr; uniform vec3 uView; varying float k;
      void main(){ float t=uTime*.16+p.x; k=smoothstep(.1,.2,fract(t))*smoothstep(.8,.7,fract(t))*(1.-smoothstep(.96,.985,sin(uTime*1.3+p.x*7.)));
        vec3 q=vec3(position.x*uView.x+position.z*11.*uPx+sin(floor(t)*9.)*.5,position.y,0.); gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); gl_PointSize=30.*p.y*uDpr; }`,
    fragmentShader: `varying float k; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=length(q*vec2(1.,1.5)); float b=smoothstep(.3,.22,d)*smoothstep(.03,.07,abs(q.x));
      float a=(b+exp(-d*d*7.)*.4)*k; gl_FragColor=vec4(vec3(1.,.72,.1)*a,b*k); }`,
  })), 1);
}

export function shootingStars(S, n) {
  for (let i = 0; i < n; i++) {
    const k = uni(0), m = S.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(-0.5, 0, 0), new THREE.ShaderMaterial({
      ...LIGHT, uniforms: { k }, vertexShader: FLAT_VS,
      fragmentShader: 'varying vec2 v; uniform float k; void main(){ float w=abs(v.y-.5)*2.; float a=pow(v.x,3.)*smoothstep(1.,0.,w/max(v.x,.05))*smoothstep(1.,.97,v.x); gl_FragColor=vec4(mix(vec3(.6,.8,1.),vec3(1.),v.x)*a*k,0.); }',
    })), 1);
    m.visible = false;
    let t0 = rnd(1, 9), D, from = null, dx, dy;
    S.update(t => {
      if (t < t0) return;
      if (!from) {
        const a = -rnd(0.25, 0.7); dx = Math.cos(a) * pick([-1, 1]); dy = Math.sin(a); D = rnd(0.7, 1.5);
        from = [rnd(-S.hw, S.hw) - dx * 3, rnd(1, 5)]; m.rotation.z = Math.atan2(dy, dx);
      }
      const q = (t - t0) / D;
      m.visible = q < 1;
      if (q >= 1) { from = null; t0 = t + rnd(3, 14); return; }
      m.position.set(from[0] + dx * q * 9, from[1] + dy * q * 9, -1);
      k.value = Math.sin(q * Math.PI);
      m.scale.set(k.value * 3.5 + 0.01, S.px(7), 1);
    });
  }
}

/** Sparkles left behind a moving point. Returns emit([x, y], time). */
export function sparkles(S, n, colors) {
  const g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), B = new Float32Array(n * 2), cs = colors.map(color);
  for (let i = 0; i < n; i++) { B[i * 2] = -99; B[i * 2 + 1] = rnd(); }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('b', new THREE.BufferAttribute(B, 2).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('c', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => pick(cs).toArray()).flat(), 3));
  S.add(new THREE.Points(g, new THREE.ShaderMaterial({
    ...LIGHT, uniforms: S.u,
    vertexShader: `attribute vec2 b; attribute vec3 c; uniform float uTime,uDpr; varying vec3 vc; varying float k;
      void main(){ float a=(uTime-b.x)/(1.+b.y*1.2); k=a<0.||a>1.?0.:(1.-a)*(.5+.5*sin(uTime*20.*(.5+b.y)+b.y*40.)); vc=c;
        vec3 p=position+vec3(sin(b.y*60.)*.35*a,-a*a*1.3+cos(b.y*90.)*.2*a,0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); gl_PointSize=(8.+16.*b.y)*uDpr; }`,
    fragmentShader: 'varying vec3 vc; varying float k; void main(){ vec2 p=gl_PointCoord*2.-1.; float d=length(p); float a=exp(-d*d*20.)+.4*exp(-abs(p.x*p.y)*110.)*exp(-d*3.5); gl_FragColor=vec4(vc*a*k,0.); }',
  })), 3);
  const gap = 2.2 / n;
  let i = 0, last = 0;
  return ([x, y], t) => {
    if (t - last > 0.2) last = t - gap;
    while (last < t) { last += gap; P.set([x + rnd(-0.08, 0.08), y + rnd(-0.12, 0.12), 0], i * 3); B[i * 2] = t; i = (i + 1) % n; }
    g.attributes.position.needsUpdate = g.attributes.b.needsUpdate = true;
  };
}

/** Confetti cannon with `slots` simultaneous bursts. Returns fire(position, colours, [vx, vy]). */
export function cannon(S, slots, n) {
  if (S.q.low) { n = Math.round(n / 2); slots = Math.ceil(slots / 2); }
  const bursts = Array.from({ length: slots }, () => {
    const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1));
    g.instanceCount = n;
    g.setAttribute('s', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, () => rnd()), 4));
    g.setAttribute('c', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
    const m = S.add(new THREE.Mesh(g, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { ...S.u, t0: uni(0), o: uni(new THREE.Vector3()), v: uni(new THREE.Vector2()) },
      vertexShader: `attribute vec4 s; attribute vec3 c; uniform float uTime,t0,uPx; uniform vec3 o; uniform vec2 v; varying vec3 vc;
        void main(){ float t=uTime-t0, an=s.x*6.283; vec2 w=vec2(cos(an),sin(an))*(.3+s.y)*(length(v)>0.?1.6:3.2)+v*(.55+.5*s.z);
          float g=(1.-exp(-2.2*t))/2.2; vec2 p=w*g; p.y-=1.6*(t-g); p.x+=sin(t*3.+s.w*9.)*.12*min(t,1.);
          float a=t*(5.+s.z*8.)+s.x*9., b=t*(3.+s.w*6.)+s.y*9.; vec3 q=vec3(position.x*.6,position.y,0.)*uPx*(9.+s.w*9.)*smoothstep(4.5,3.2,t);
          q=vec3(q.x,q.y*cos(a),q.y*sin(a)); q=vec3(q.x*cos(b)-q.y*sin(b),q.x*sin(b)+q.y*cos(b),q.z); vc=c*(.65+.35*abs(cos(a)));
          gl_Position=projectionMatrix*viewMatrix*vec4(o+vec3(p,s.z*.6-.3)+q,1.); }`,
      fragmentShader: 'varying vec3 vc; void main(){ gl_FragColor=vec4(vc,1.); }',
    })), 4);
    m.visible = false;
    return m;
  });
  let i = 0;
  S.update(t => bursts.forEach(m => { if (m.visible && t - m.material.uniforms.t0.value > 4.5) m.visible = false; }));
  return (pos, colors, v = [0, 0]) => {
    const m = bursts[i++ % slots], u = m.material.uniforms, a = m.geometry.attributes.c, cs = colors.map(color);
    for (let k = 0; k < n; k++) a.setXYZ(k, ...pick(cs).toArray());
    a.needsUpdate = true;
    u.t0.value = S.time; u.o.value.copy(pos); u.v.value.set(...v);
    m.visible = true;
  };
}

export function jellyfish(S, n) {
  for (let i = 0; i < n; i++) {
    const z = rnd(-3, 0.5), D = rnd(26, 44), o = rnd(), x = rnd(-0.85, 0.85), px = rnd(120, 190), ph = rnd(50);
    const m = S.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      ...LIGHT, uniforms: { uTime: S.u.uTime, k: uni(color(pick(['#ff7ad0', '#7ab8ff', '#9a7aff', '#5ff0d8']))), ph: uni(ph) },
      vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 v; uniform float uTime,ph; uniform vec3 k;
        void main(){ float t=uTime*1.9+ph, pu=sin(t)*.5+.5; vec2 q=vec2(v.x/(.46+.13*pu),(v.y-.42)/(.46-.1*pu)); float r=length(q); vec3 c=vec3(0); float a=0.;
          float bell=smoothstep(-.16,-.1,q.y+.07*cos(q.x*14.))*smoothstep(1.,.96,r), rim=pow(r,4.);
          a+=bell*(.16+.5*rim); c+=bell*(k*(.3+.8*rim)+vec3(.9)*.25*smoothstep(.5,0.,length(q-vec2(-.3,.45)))+k*.35*pow(abs(cos(atan(q.x,q.y+.3)*9.)),6.));
          float y=.38-v.y; if(y>0.&&y<1.3) for(int i=0;i<7;i++){ float f=float(i)-3.; float len=.8+.4*sin(f*5.); float x=f*.11*(1.+.25*pu*(1.-y))+sin(y*6.-t*1.1+f)*.07*y;
            float w=(abs(f)<1.5?.028:.011)*(1.2-y); float s=smoothstep(w,w*.2,abs(v.x-x))*smoothstep(len,len*.4,y)*(1.-bell); a+=s*.3; c+=k*s*.6; }
          vec2 g=v-vec2(0.,.45); c+=k*exp(-dot(g,g)*5.)*.16*smoothstep(1.,.7,max(abs(v.x),abs(v.y))); gl_FragColor=vec4(c,min(a,.8)); }`,
    })), 3);
    S.update(t => {
      const q = (o + t / D) % 1;
      m.scale.setScalar(S.px(px));
      m.position.set(x * S.halfW(z) + Math.sin(t * 0.3 + ph) * 0.8, (q * 2 - 1) * (viewH(z) + 1.6) - Math.sin(t * 1.9 + ph) * 0.12, z);
      m.rotation.z = Math.cos(t * 0.3 + ph) * -0.22;
    });
  }
}

/** Two bolts' worth of drama: an original fighter strafing across the screen. */
export function fighter(S) {
  S.env();
  const m = S.add(new THREE.Mesh(shape.fighter(), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.5, roughness: 0.45 })), 2);
  const engine = glow(color('#ff8a50'), 1.6);
  engine.position.x = -0.6; engine.scale.setScalar(0.7); m.add(engine);
  m.userData.s = S.px(88); m.scale.setScalar(m.userData.s);
  const bolts = Array.from({ length: 4 }, () => { const b = S.add(glow(color('#ff3a2a'), 3), 3); b.scale.set(1.1, 0.12, 1); return b; });
  S.cross(m, {
    dur: [5, 8], rest: [6, 14], start: 2, y: () => rnd(-3, 3), z: () => rnd(-3, 1),
    pose: (o, p, t, dir) => {
      o.scale.x = o.scale.y;
      o.position.y += Math.sin(p * 5) * 0.9;
      const climb = Math.cos(p * 5) * 0.16;
      o.rotation.set(Math.sin(t * 1.4) * 0.8, dir > 0 ? 0.25 : Math.PI - 0.25, climb);
      bolts.forEach((b, i) => { const q = ((t * 1.1 + i / 4) % 1) * 12 + 0.8; b.position.set(o.position.x + dir * q, o.position.y + climb * q, o.position.z); b.rotation.z = climb * dir; });
    },
  });
  S.update(() => bolts.forEach(b => { b.visible = m.visible && Math.abs(m.position.x) < S.hw * 0.7; }));
}

/** Shells are solved in closed form (drag + gravity); each spark draws its own recent past as a comet tail. */
export function fireworks(S, c) {
  const PAL = [['#ff3b30', '#ffb340'], ['#3d7bff', '#bfe0ff'], ['#3dff6a', '#d8ffb0'], ['#ffd34d', '#ffffff'], ['#ff4df0', '#ffc0f8'], ['#ff7a1a', '#ffe08a'], ['#f2f2ff', '#8fb8ff'], ['#a64dff', '#5ff0ff']];
  const per = Math.max(12, S.n(c('ParticleCount', 50)) * (S.q.low ? 1 : 3)), tail = S.q.low ? 5 : 12;
  const max = Math.max(1, c('MaxFireworks', 6)), min = Math.max(1, Math.min(c('MinFireworks', 3), max)), gap = Math.max(0.5, c('LaunchInterval', 3200) / 1000);
  const slots = Math.min(24, Math.ceil(max * (1 + 4.9 / gap))), root = S.add(new THREE.Group());
  const shells = Array.from({ length: slots }, () => {
    const N = per * tail, s = new Float32Array(N * 4), g = new THREE.BufferGeometry();
    for (let i = 0; i < per; i++) { const r = [rnd(), rnd(), rnd()]; for (let k = 0; k < tail; k++) s.set([...r, k / tail], (i * tail + k) * 4); }
    g.setAttribute('s', new THREE.BufferAttribute(s, 4));
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    const u = { ...S.u, t0: uni(0), o: uni(new THREE.Vector3()), c1: uni(new THREE.Color()), c2: uni(new THREE.Color()), kind: uni(0), R: uni(3) };
    const m = new THREE.Points(g, new THREE.ShaderMaterial({
      ...LIGHT, depthTest: false, uniforms: u, // kind: 0 peony, 1 ring, 2 heart, 3 willow
      vertexShader: `attribute vec4 s; uniform float uTime,t0,kind,R,uDpr; uniform vec3 o,c1,c2; varying vec3 c; varying float k;
        void main(){ float will=step(2.5,kind), t=uTime-t0-s.w*mix(.28,.55,will), z=s.x*2.-1., an=s.y*6.2831, sp=.75+.25*s.z; vec3 d=vec3(sqrt(1.-z*z)*vec2(cos(an),sin(an)),z);
          if(kind>.5&&kind<1.5){ d=vec3(cos(an),sin(an)*.35,sin(an)); d.xy=mat2(.8,.6,-.6,.8)*d.xy; sp=1.; }
          if(kind>1.5&&kind<2.5){ d=vec3(16.*pow(sin(an),3.),13.*cos(an)-5.*cos(2.*an)-2.*cos(3.*an)-cos(4.*an),0.)/17.; d.z=(s.x-.5)*.15; sp=1.; }
          float dr=mix(1.9,1.3,will), L=mix(2.3,3.3,will), q=max(t,0.); vec3 p=o+d*sp*R*(1.-exp(-dr*q)); p.y-=mix(.35,.55,will)*q*q; float f=q/L;
          k=t<0.?0.:pow(max(0.,1.-f),1.4)*(1.-s.w)*(f>.45?.45+.55*sin(uTime*34.+s.x*90.):1.);
          c=mix(vec3(1.),mix(c1,c2,smoothstep(.2,.7,s.z+f*.4)),smoothstep(0.,.12,f)); c=mix(c,vec3(1.,.72,.25),.6*will);
          vec4 v=viewMatrix*modelMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=k>0.?(11.-7.*s.w)*uDpr*13.7/-v.z:0.; }`,
      fragmentShader: 'varying vec3 c; varying float k; void main(){ float d=length(gl_PointCoord*2.-1.); float a=max(0.,exp(-d*d*5.)-.0067)*k; gl_FragColor=vec4((c+vec3(.5)*exp(-d*d*22.))*a*1.25,a*.15); }',
    }));
    const flash = glow(new THREE.Color(), 0, false), head = glow(color('#ffd9a0'), 2.4, false);
    const trail = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0), new THREE.ShaderMaterial({
      ...LIGHT, depthTest: false, uniforms: { uTime: S.u.uTime }, vertexShader: FLAT_VS,
      fragmentShader: 'varying vec2 v; uniform float uTime; void main(){ float w=abs(v.x-.5)*2.; float a=pow(v.y,2.2)*exp(-w*w*6.)*smoothstep(1.,.9,w)*(.7+.3*fract(sin(floor(v.y*40.)+floor(uTime*40.))*437.)); gl_FragColor=vec4(vec3(1.,.72,.38)*a,0.); }',
    }));
    head.scale.setScalar(0.32);
    trail.scale.set(0.09, 1.1, 1);
    for (const o of [m, flash, head, trail]) { o.frustumCulled = false; o.visible = false; o.renderOrder = 2; root.add(o); }
    return { m, u, flash, head, trail, t: -99, boom: -99, from: new THREE.Vector3(), to: u.o.value };
  });
  let next = 0.4, idx = 0, queue = [];
  const scroll = c('ScrollFireworks', true), y0 = window.scrollY;
  const launch = (s, t) => {
    s.t = t; s.boom = t + rnd(0.9, 1.25);
    s.from.set(rnd(-0.9, 0.9) * S.hw, GROUND - 0.3, 0);
    s.to.set(s.from.x + rnd(-0.8, 0.8), rnd(0, 3.6), 0);
    const [a, b] = pick(PAL);
    s.u.c1.value.copy(color(a)); s.u.c2.value.copy(color(b));
    s.u.kind.value = pick([0, 0, 0, 1, 2, 3, 3]); s.u.R.value = rnd(1.9, 3.2); s.u.t0.value = s.boom;
    s.flash.material.uniforms.col.value.copy(s.u.c1.value); s.flash.position.copy(s.to);
  };
  S.update(t => {
    if (scroll) root.position.y = Math.min(10, (window.scrollY - y0) * S.u.uPx.value);
    if (t > next) { next = t + gap; const n = Math.ceil(rnd(min, max) * (S.mobile ? 0.6 : 1)); for (let i = 0; i < n; i++) queue.push(t + i * 0.2 + rnd(0.15)); }
    queue = queue.filter(q => t < q || launch(shells[idx++ % slots], t));
    for (const s of shells) {
      const f = (t - s.t) / (s.boom - s.t), b = t - s.boom, up = f >= 0 && f < 1 && s.boom > 0;
      s.head.visible = s.trail.visible = up;
      if (up) {
        s.head.position.lerpVectors(s.from, s.to, 1 - (1 - f) ** 2);
        s.trail.position.copy(s.head.position);
        s.trail.rotation.z = Math.atan2(s.to.y - s.from.y, s.to.x - s.from.x) - TAU / 4;
      }
      s.m.visible = b > 0 && b < 3.9;
      s.flash.visible = b > 0 && b < 0.9;
      if (s.flash.visible) { s.flash.material.uniforms.k.value = Math.exp(-b * 6) * 0.65; s.flash.scale.setScalar(7 + b * 4); }
    }
  });
}
