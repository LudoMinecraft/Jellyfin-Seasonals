// Every theme is [config section, async (stage, readOption) => void, optional z-index]. Colours and counts come from the admin page.
import * as THREE from 'three';
import { World, Body, Sphere, Plane, Box, Vec3, Material, ContactMaterial } from 'cannon-es';
import { rnd, pick, TAU } from './core.js';
import * as art from './art.js';
import * as shape from './shapes.js';
import { GROUND, uni, color, glow, drawn, bats, butterflies, spider, eyes, shootingStars, sparkles, cannon, jellyfish, fighter, fireworks } from './actors.js';

const PARTY = ['#fce18a', '#ff726d', '#b48def', '#f4306d', '#36c5f0', '#2ccc5d', '#e9b31d', '#9b59b6', '#3498db', '#1abc9c', '#ff9f43'];
const BLOOMS = ['#ff69b4', '#ffd700', '#87cefa', '#ff6040', '#c070e0', '#ffa500', '#ffffff'];
const GRASS = ['#4caf50', '#8bc34a', '#3f9142', '#6aa83a', '#2e8b57'];
const FRONT = 1000; // above the page, for themes that walk along the bottom edge

const hex = c => c.trim().replace(/^(#[0-9a-f]{6})[0-9a-f]{2}$/i, '$1'); // configured colours may carry an alpha byte
const list = (s, d) => { const l = String(s || d).split(',').map(hex).filter(Boolean); return l.length ? l : d.split(','); };
const vary = (c, range) => (c('EnableDifferentDuration', true) ? range : [(range[0] + range[1]) / 2, (range[0] + range[1]) / 2]);
const shiny = (S, o) => (S.q.low ? {} : o);
const share = (n, part) => Math.max(1, Math.round(n * part));
const skin = (S, canvas) => { const t = S.texture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t; };

/* ---------- Shader snippets for Stage.fx ---------- */
const FOG = (rgb, height, strength) => `{ float f=fbm(vec2(p.x*2.2+t*.06,p.y*3.-t*.03)+fbm(p*2.+t*.05)*1.4); float m=clamp(smoothstep(${height},0.,uv.y)*f*${strength}*1.6,0.,1.); c=c*(1.-m)+vec3(${rgb})*m; a+=m*(1.-a); }`;
const RAYS = (rgb, strength, x = '-.5') => `{ vec2 d=p-vec2(${x}*uRes.x/uRes.y,.75); float an=atan(d.x,-d.y); float r=noise(vec2(an*7.+t*.07,t*.05))*.6+noise(vec2(an*17.-t*.1,3.+t*.04))*.4; c+=vec3(${rgb})*smoothstep(.42,.95,r)*exp(-length(d)*.95)*${strength}*2.2; }`;
/* Water running down glass: static beads plus sliding drops that leave a trail. */
const DROPS_FN = `vec2 drops(vec2 u,float t){ vec2 a=vec2(12.,2.); u.y+=t*.2; vec2 g=u*a; g.y+=hash(vec2(floor(g.x),1.)); vec2 id=floor(g),q=fract(g)-vec2(.5,0.); float n=hash(id),n2=hash(id+7.3),on=step(.6,n2);
  float x=(n-.5)*.6+sin(u.y*20.+n*9.)*.06, ti=fract(t*.22+n2), y=.5+.42*(smoothstep(0.,.85,ti)*smoothstep(1.,.85,ti)*2.-1.); float m=smoothstep(.34,0.,length((q-vec2(x,y))*a.yx*.5)*1.2)*on;
  float r=sqrt(smoothstep(1.,y,q.y)); return vec2(m,smoothstep(.1*r,.02*r,abs(q.x-x))*smoothstep(-.02,.02,q.y-y)*r*r*on*.35); }`;
const DROPS = `vec2 u=p*1.5,d=drops(u,t); float e=.003, hx=drops(u+vec2(e,0.),t).x-d.x, hy=drops(u+vec2(0.,e),t).x-d.x; vec2 st=p*34.,id=floor(st); float n=hash(id+3.);
  float b=smoothstep(.06+.2*n,.02+.07*n,length(fract(st)-.5-(vec2(n,hash(id))-.5)*.5))*step(.82,hash(id+9.))*smoothstep(0.,.1,fract(t*.06+n))*smoothstep(1.,.6,fract(t*.06+n));
  float l=clamp((hy-hx)*5.,0.,1.); a=(d.x+d.y)*.12+b*.12; c=vec3(.75,.85,.95)*((d.x+d.y)*.10+l*.5*step(.02,d.x)+b*.22);`;

/* ---------- Layers shared by several themes ---------- */
const confetti = (S, n, o = {}) => S.cards(n, { atlas: S.atlas(art.confetti, 64), colors: PARTY, px: [9, 20], speed: [-1.9, -0.8], sway: [0.1, 0.7], tumble: [1.5, 5], gloss: 0.9, bend: 0.25, blur: 1.5, z: [-6, 5], ...o });

const snow = (S, n, { speed = 3, wind = 0, sway = [0.1, 0.5] } = {}) => {
  const k = speed / 3, o = { shape: 'soft', glow: 0.15, sway };
  S.points(share(n, 0.75), { ...o, px: [4, 11], speed: [-1.5 * k, -0.6 * k], wind, z: [-12, 0], alpha: 0.95 });
  S.points(share(n, 0.2), { ...o, px: [9, 18], speed: [-2 * k, -1.2 * k], wind: wind * 1.3, z: [0, 5], alpha: 0.9 });
  S.points(share(n, 0.03), { ...o, px: [24, 48], speed: [-2.6 * k, -1.8 * k], wind: wind * 1.6, z: [5, 7], alpha: 0.6 });
};

const meadow = (S, flowers, colors = GRASS) => {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), w = S.hw / 8, n = art.flowers.length;
  cv.width = n * 128; cv.height = 128;
  art.flowers.forEach((draw, i) => { g.setTransform(58, 0, 0, 58, i * 128 + 64, 64); draw(g); });
  const atlas = { tex: S.texture(cv), cols: n, rows: 1, n };
  S.meadow(Math.round((S.q.low ? 350 : 1100) * w), { colors, px: [30, 85], flowers: Math.ceil(flowers * 0.6), flowerColors: BLOOMS, atlas, layer: -1 });
  S.meadow(Math.round((S.q.low ? 120 : 450) * w), { colors, px: [18, 50], flowers: Math.ceil(flowers * 0.4), flowerColors: BLOOMS, atlas, layer: 1 });
};

const motes = (S, n, colors, o = {}) => S.points(n, { shape: 'soft', colors, px: [3, 10], speed: [-0.1, 0.35], sway: [0.2, 0.8], twinkle: 0.9, alpha: 0.85, ...o });
const stars = (S, n, o = {}) => S.points(n, { shape: 'star', px: [8, 28], speed: [-0.1, 0.1], twinkle: 1, ...o });

/* ---------- Themes ---------- */
export const THEMES = {
  autumn: ['Autumn', async (S, c) => {
    S.cards(S.n(c('LeafCount', 35), c('LeafCountMobile', 10)) * 2, {
      atlas: S.atlas(art.leaves), colors: ['#e8542a', '#f08a24', '#f7b733', '#c43c1e', '#a8571f', '#d9a520', '#8f9a2c'], px: [26, 62],
      speed: vary(c, [-1.5, -0.6]), sway: [0.4, 1.3], freq: [0.4, 0.9], wind: 0.35, bend: 0.9, gloss: 0.12, tumble: c('EnableRotation', false) ? [0.8, 2] : [0.3, 0.8],
    });
    motes(S, S.n(40, 15), ['#ffcf7a', '#ffb060'], { wind: 0.3 });
    if (!S.q.low) S.fx(RAYS('1.,.62,.28', '.14'));
  }],

  birthday: ['Birthday', async (S, c) => {
    S.env();
    const geo = shape.balloon(), fire = cannon(S, 6, 46), v = new THREE.Vector3();
    for (let i = 0, n = S.n(c('SymbolCount', 12), c('SymbolCountMobile', 5)); i < n; i++) { // separate meshes, so the pointer can pop them
      const col = pick(['#2f6df0', '#27c95f', '#36c5f0', '#f27a1a', '#ff4fa0', '#ef3340', '#ffc21a', '#14c9c0', '#9040e0']), ph = rnd(9);
      const Mat = S.q.low ? THREE.MeshStandardMaterial : THREE.MeshPhysicalMaterial;
      const m = S.add(new THREE.Mesh(geo, new Mat({ color: col, vertexColors: true, roughness: 0.22, ...shiny(S, { clearcoat: 1, clearcoatRoughness: 0.08 }) })));
      let t0, D, x, z, sway;
      const reset = t => { t0 = t; D = rnd(...vary(c, [11, 20])); z = rnd(-5, 1.5); x = rnd(-1, 1); sway = rnd(0.2, 0.7); m.scale.setScalar(S.px(rnd(95, 135))); m.visible = true; };
      reset(0); t0 = -rnd(D);
      S.update(t => {
        if (t - t0 > D) reset(t);
        const k = (13.74 - z) / 13.74;
        m.position.set(x * S.halfW(z) + Math.sin(t * 0.6 + ph) * sway, ((t - t0) / D * 2 - 1) * (5 * k + 2.5), z);
        m.rotation.set(Math.cos(t * 0.8 + ph) * 0.08, t * 0.3 + ph, Math.sin(t * 0.6 + ph + 1.2) * 0.16);
        if (m.visible && S.pointer.z && Math.hypot(m.position.x - S.pointer.x * k, m.position.y - S.pointer.y * k) < m.scale.x * 0.45) {
          m.visible = false;
          fire(v.copy(m.position), [col, '#ffffff', ...PARTY.slice(0, 3)]);
        }
      });
    }
    if (c('ConfettiCount', 60) > 0) confetti(S, S.n(c('ConfettiCount', 60)) * 2);
  }],

  carnival: ['Carnival', async (S, c) => {
    const n = S.n(c('ObjectCount', 120), c('ObjectCountMobile', 60)), sway = c('EnableCarnivalSway', true);
    confetti(S, n * 2, { speed: vary(c, [-1.9, -0.8]), sway: sway ? [0.1, 0.7] : [0, 0] });
    S.solids(S.n(14, 6), shape.streamer(S.q.low), { roughness: 0.25, metalness: 0.35 }, { colors: PARTY, px: [45, 80], speed: [-1.1, -0.6], sway: sway ? [0.3, 0.8] : [0, 0], tumble: [0.4, 1.1] });
    const fire = cannon(S, 4, 70), v = new THREE.Vector3();
    let next = 2;
    S.update(t => { if (t > next) { next = t + rnd(4, 8); const s = pick([-1, 1]); fire(v.set(s * S.hw, GROUND, 0), PARTY, [-s * 8, 18]); } });
  }],

  cherryblossom: ['CherryBlossom', async (S, c) => {
    const n = S.n(c('PetalCount', 25), c('PetalCountMobile', 15)), o = { speed: vary(c, [-1.1, -0.45]), sway: [0.5, 1.4], freq: [0.4, 0.9], wind: 0.6 };
    S.cards(n * 4, { atlas: S.atlas(art.petals, 128), colors: ['#ffd3e2', '#ffb7d0', '#ff9cc0', '#fff0f5'], px: [13, 28], tumble: [0.8, 2.2], bend: 1.2, gloss: 0.15, ...o });
    S.cards(Math.ceil(n / 3), { atlas: S.atlas([art.blossom]), colors: ['#ffe3ec', '#ffc4d8'], px: [32, 52], tumble: [0.3, 0.9], bend: 0.5, ...o });
    S.points(S.n(26, 10), { shape: 'bokeh', colors: ['#ffc3da', '#ffe2ee'], px: [14, 46], speed: [-0.2, 0.15], sway: [0.2, 0.5], alpha: 0.13, z: [-6, 2], twinkle: 0.6 });
  }],

  christmas: ['Christmas', async (S, c) => {
    const n = S.n(c('SymbolCount', 25), c('SymbolCountMobile', 10)), o = { speed: vary(c, [-1.4, -0.7]), sway: [0.2, 0.6], z: [-5, 2] };
    S.solids(share(n, 0.35), shape.bauble(), { vertexColors: true, metalness: 0.85, roughness: 0.14, ...shiny(S, { clearcoat: 1 }) }, { ...o, colors: ['#e0182d', '#1f9d4d', '#f2b632', '#2f6fe0', '#f4f4f8', '#b51fb0'], px: [38, 62], tilt: 0.35, tumble: [0.3, 0.9] });
    S.solids(share(n, 0.3), shape.gift(), { vertexColors: true, roughness: 0.35, metalness: 0.1 }, { ...o, colors: ['#e5263a', '#1c9a50', '#2f74e6', '#8b3fd0', '#f4f1ea'], px: [40, 64], tumble: [0.4, 1] });
    S.solids(share(n, 0.2), shape.cane(), { roughness: 0.2, inject: { color: 'diffuseColor.rgb=mix(vec3(.95),vec3(.72,.01,.03),smoothstep(.42,.5,abs(fract(vObj.y*4.5+vObj.x*3.5)-.5)*2.));' }, ...shiny(S, { clearcoat: 1 }) }, { ...o, px: [44, 66], tumble: [0.4, 1] });
    S.cards(share(n, 0.8), { atlas: S.atlas(art.snowflakes), px: [18, 46], ...o, tumble: [0.3, 1], gloss: 0.5, lit: 0.3 });
    snow(S, S.n(160, 70));
    // Fairy lights along the top edge
    const wire = x => 4.86 - 0.24 * Math.abs(Math.sin(x * 1.1)), across = (n, dy) => Array.from({ length: n }, (_, i) => { const x = (i / (n - 1) * 2 - 1) * S.hw; return new THREE.Vector3(x, wire(x) + dy, i); });
    const bulbs = new THREE.BufferGeometry().setFromPoints(across(Math.round(S.hw * 4), -0.07));
    S.add(new THREE.Points(bulbs, new THREE.ShaderMaterial({
      transparent: true, premultipliedAlpha: true, depthWrite: false, uniforms: S.u, // position.z carries the bulb number
      vertexShader: 'uniform float uTime,uDpr; varying vec3 c; void main(){ float k=mod(position.z,5.); c=k<1.?vec3(1,.15,.12):k<2.?vec3(1,.75,.15):k<3.?vec3(.15,.9,.35):k<4.?vec3(.2,.5,1):vec3(.95,.25,.9); c*=.45+.55*smoothstep(-.2,.6,sin(uTime*1.6+k*1.256)); gl_Position=projectionMatrix*viewMatrix*vec4(position.xy,0.,1.); gl_PointSize=34.*uDpr; }',
      fragmentShader: 'varying vec3 c; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=max(0.,exp(-d*d*9.)*.8-.001), b=smoothstep(.22,.14,d); gl_FragColor=vec4(c*a+b*(c*.6+.35),b); }',
    })), 4);
    S.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(across(200, 0).map(p => p.setZ(0))), new THREE.LineBasicMaterial({ color: '#1d3b25' })), 3);
  }],

  earthday: ['EarthDay', async (S, c) => {
    meadow(S, S.n(Math.max(5, c('FlowersCount', 60)), Math.max(5, c('FlowersCountMobile', 20))), ['#2e8b57', '#3cb371', '#57c26b', '#257a48']);
    S.env();
    const globe = S.add(new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), new THREE.MeshStandardMaterial({ roughness: 0.65 })));
    globe.material.onBeforeCompile = s => { // continents, ice caps, drifting clouds and an atmosphere rim, all procedural
      s.uniforms.uTime = S.u.uTime;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vO; uniform float uTime;
        float h3(vec3 p){ p=fract(p*.3183+.1)*17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); vec2 e=vec2(0,1); return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y),mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+1.),f.x),f.y),f.z); }
        float f3(vec3 p){ return n3(p)*.5+n3(p*2.1)*.27+n3(p*4.3)*.14+n3(p*8.7)*.08; }`)
        .replace('#include <color_fragment>', `float la=f3(vO*1.9+3.); vec3 sea=mix(vec3(.02,.12,.42),vec3(.05,.38,.62),smoothstep(.38,.5,la)), land=mix(vec3(.12,.42,.1),vec3(.55,.46,.22),smoothstep(.55,.68,la));
          diffuseColor.rgb=mix(mix(sea,land,smoothstep(.49,.51,la)),vec3(.95),smoothstep(.78,.9,abs(vO.y)+la*.12));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1),smoothstep(.5,.72,f3(vO*2.6+vec3(uTime*.03,0,uTime*.02)))*.85);`)
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(.15,.45,1.)*pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.)*1.1;');
    };
    S.update(t => { const r = S.px(S.mobile ? 34 : 52); globe.scale.setScalar(r); globe.position.set(S.hw - r * 1.7, 3.1 + Math.sin(t * 0.5) * 0.12, -0.5); globe.rotation.set(0.35, t * 0.14, 0.2); });
    motes(S, S.n(50, 20), ['#d8ff9a', '#fff6b0'], { speed: [0.1, 0.4] });
    await butterflies(S, S.n(3, 2));
  }, FRONT],

  easter: ['Easter', async (S, c) => {
    meadow(S, 40);
    S.env();
    const count = c('EggCount', 15), geo = shape.egg();
    const skins = Array.from({ length: Math.min(count, 6) }, () => new THREE.MeshPhysicalMaterial({ map: skin(S, art.eggSkin()), roughness: 0.25, clearcoat: S.q.low ? 0 : 0.8 }));
    for (let i = 0; i < count; i++) {
      const e = S.add(new THREE.Mesh(geo, skins[i % skins.length]), -1), x = rnd(-0.97, 0.97), s = rnd(26, 44), lean = rnd(-0.5, 0.5), ph = rnd(9);
      e.rotation.y = rnd(TAU);
      S.update(t => { // now and then an egg gives a little shake
        const k = Math.max(0, Math.sin(t * 0.7 + ph) - 0.85) * 6.6;
        e.scale.setScalar(S.px(s)); e.position.set(x * S.hw, GROUND + S.px(s * 0.45), 0); e.rotation.z = lean + Math.sin(t * 22) * 0.16 * k;
      });
    }
    await butterflies(S, 2);
    motes(S, S.n(34, 14), ['#fff3a8', '#ffe0f0']);
    if (c('EnableBunny', true)) {
      const jumps = 24, rest = [c('MinBunnyRestTime', 2000) / 1000, c('MaxBunnyRestTime', 5000) / 1000];
      S.cross(await S.sprite('bunny', { px: 120, foot: true, manual: true }), {
        dur: [jumps * 0.887, jumps * 0.887], rest, start: 1, faces: -1, margin: 1.2, y: () => GROUND - S.px(6),
        pose: (m, p, t, dir) => { // moves while airborne, pauses on landing; the sheet holds three hops
          const j = p * jumps, q = Math.min(1, (j % 1) / 0.868);
          m.position.x = dir * ((Math.floor(j) + q) / jumps * 2 - 1) * (S.hw + 1.2);
          m.frame(j * 38 / 3);
        },
      });
    }
  }, FRONT],

  eid: ['Eid', async (S, c) => {
    S.env();
    const geo = shape.lantern(), rope = new THREE.CylinderGeometry(0.012, 0.012, 1, 5), brass = new THREE.MeshStandardMaterial({ color: '#c9973a', metalness: 0.8, roughness: 0.4 });
    for (let i = 0, n = S.n(c('LanternCount', 8), c('LanternCountMobile', 3)); i < n; i++) {
      const col = new THREE.Color(pick(['#ffb13b', '#ff7a3c', '#35c9c0', '#a86bff', '#ff5d8f'])), x = ((i + rnd(0.2, 0.8)) / n * 2 - 1) * 0.96, len = rnd(1.2, 3), ph = rnd(9), z = rnd(-2, 0.6), px = rnd(72, 108);
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.75, roughness: 0.3 });
      mat.onBeforeCompile = s => {
        Object.assign(s.uniforms, { uGlass: uni(col), uTime: S.u.uTime, uPh: uni(ph) });
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uGlass; uniform float uTime,uPh;')
          .replace('#include <emissivemap_fragment>', 'float w=step(.9,vColor.b); diffuseColor.rgb*=1.-w*.8; totalEmissiveRadiance+=w*uGlass*(1.25+.2*sin(uTime*7.+uPh)+.12*sin(uTime*17.+uPh));');
      };
      const pivot = S.add(new THREE.Group()), body = new THREE.Mesh(geo, mat), line = new THREE.Mesh(rope, brass), halo = glow(col, 1.3);
      pivot.add(line, body, halo);
      S.update(t => {
        const s = S.px(px);
        pivot.position.set(x * S.halfW(z), 5 * (13.74 - z) / 13.74 + 0.1, z);
        pivot.rotation.set(Math.sin(t * 0.63 + ph) * 0.08, 0, Math.sin(t * 0.8 + ph) * 0.1);
        line.scale.y = len; line.position.y = -len / 2;
        body.scale.setScalar(s); body.position.y = halo.position.y = -len - s * 0.55; body.rotation.y = Math.sin(t * 0.4 + ph) * 1.2;
        halo.scale.setScalar(s * 3.4 * (1 + 0.05 * Math.sin(t * 7 + ph)));
      });
    }
    S.cards(S.n(16, 8), { atlas: S.atlas([art.star, art.star, art.moon]), px: [16, 34], speed: [-0.25, 0.25], sway: [0.1, 0.4], tilt: 0.3, tumble: [0.2, 0.7], gloss: 1, z: [-5, 1] });
    stars(S, S.n(90, 40), { colors: ['#ffe9a8', '#ffd166', '#ffffff'], z: [-9, 0] });
  }],

  eurovision: ['Eurovision', async (S, c) => {
    const colors = c('EnableColorfulNotes', true) ? list(c('EurovisionColors'), '#ff0026,#17a6ff,#32d432,#ffd700,#f0821b,#f826f8') : ['#ffffff'], blur = 6 * c('EurovisionGlowSize', 2);
    const atlas = S.atlas(['♪', '♫', '♬', '♩', '𝄞', '𝄢'].map(ch => g => { g.shadowColor = '#fff'; g.shadowBlur = blur; art.glyph(ch)(g); }));
    S.cards(S.n(c('SymbolCount', 25)), { atlas, colors, px: [34, 66], speed: vary(c, [0.5, 1.3]), sway: [0.3, 1], tilt: 0.35, tumble: [0.2, 0.6], lit: 0.2, glow: 0.25 });
    S.fx(`for(int i=0;i<5;i++){ float f=float(i),an=sin(t*(.35+f*.07)+f*1.7)*.55; vec2 d=p-vec2((f/4.*2.-1.)*.42*uRes.x/uRes.y,.56); d=mat2(cos(an),-sin(an),sin(an),cos(an))*d; float w=abs(d.x)/(.012-d.y*.16);
        float b=step(d.y,0.)*exp(-w*w*1.6)*smoothstep(1.05,0.,-d.y); c+=(.55+.45*cos(6.283*(f*.2+t*.03)+vec3(0,2.1,4.2)))*b*.2*(.75+.4*noise(p*5.+t*.3)); }
      float x=floor(uv.x*64.),h=.02+.10*pow(noise(vec2(x*.35,t*2.4)),1.6)+.03*abs(sin(t*4.+x*.3)); float bar=step(fract(uv.x*64.),.72)*step(uv.y,h)*step(.25,fract(uv.y*90.)); c+=(.55+.45*cos(6.283*(uv.x+t*.05)+vec3(0,2.1,4.2)))*bar*.5; a=bar*.35;`);
    stars(S, S.n(60, 25), { colors, speed: [-0.2, 0.5], sway: [0.1, 0.5] });
  }],

  filmnoir: ['FilmNoir', async S => {
    const tint = document.createElement('div'); // turning the page sepia needs the browser's own blending
    tint.className = 'seasonals-noir';
    tint.setAttribute('aria-hidden', 'true');
    document.body.appendChild(tint);
    S.dom.push(tint);
    S.fx(`float s=floor(t*${S.q.low ? '12.' : '18.'}),g=fract(sin(dot(floor(gl_FragCoord.xy)+mod(s,61.)*7.,vec2(12.9898,78.233)))*43758.5453)-.5,v=smoothstep(.45,1.15,length(p*vec2(.8,1.1)));
      a=v*.72+.03*noise(vec2(t*9.,2.))+max(-g,0.)*.2; c+=max(g,0.)*.16;
      for(int i=0;i<3;i++){ float f=float(i),q=floor(t*1.3+f*.37),x=hash(vec2(q,f+9.))+.002*sin(uv.y*9.+t*30.); c+=step(.72,hash(vec2(q,f)))*smoothstep(.0011,0.,abs(uv.x-x))*.3*noise(vec2(uv.y*22.,s)); }
      for(int i=0;i<4;i++){ float f=float(i); vec2 q=vec2(hash(vec2(s,f)),hash(vec2(f,s+3.))); float d=length((uv-q)*vec2(uRes.x/uRes.y,1.))+.004*noise(uv*180.); a=max(a,step(.55,hash(vec2(s*.5,f+1.)))*smoothstep(.007,.004,d)*.75); }
      float cue=step(.97,fract(t/24.))*smoothstep(.024,.02,length(p-vec2(uRes.x/uRes.y*.5-.1,.41))); c+=cue*.8; a=max(a,cue);`, {}, { full: true, order: 5 });
    motes(S, S.n(40, 18), ['#ffffff'], { alpha: 0.4, px: [2, 7] });
  }, 1140],

  fireworks: ['Fireworks', async (S, c) => fireworks(S, c)],

  friday13: ['Friday13', async S => {
    S.fx(`${FOG('.10,.11,.16', '.42', '.75')} { vec2 m=p-vec2(uRes.x/uRes.y*.5-.16,.36); float d=length(m),disc=smoothstep(.078,.074,d); c=mix(c,vec3(.86,.45,.29)*(.72+.4*fbm(m*26.+4.)),disc); a=max(a,disc);
      c+=vec3(.8,.25,.1)*exp(-d*9.)*.3*(1.-disc); c=mix(c,vec3(.05,.04,.07),disc*smoothstep(.42,.7,fbm(vec2(p.x*3.+t*.05,p.y*9.)))*.85); }`);
    S.cross(await S.sprite('cat', { px: 135, foot: true }), { dur: [20, 20], rest: [5, 25], start: rnd(1, 4), faces: -1, y: () => GROUND - S.px(10) });
    eyes(S, S.n(5, 3));
    bats(S, 4, [30, 52]);
  }],

  frost: ['Frost', async S => {
    // Ice grows in from the edges of the screen over the first seconds
    S.fx(`float g=1.-exp(-t*.22); vec2 e=min(uv,1.-uv)*vec2(uRes.x/uRes.y,1.); float ed=mix(min(e.x,e.y),length(min(e,vec2(.3))),.35); vec2 w=p*6.+uSeed; w+=vec2(fbm(w*1.3),fbm(w*1.3+9.))*2.2;
      float cr=ridge(w)*.6+ridge(w*2.7+3.)*.35, fea=ridge(vec2(w.x+w.y,w.x-w.y)*1.4), m=smoothstep(.30*g,0.,ed-cr*.11*g); a=clamp(m*(.22+.6*cr+.4*fea*m),0.,.86); c=mix(vec3(.62,.8,.95),vec3(1),cr)*a;
      c+=pow(noise(gl_FragCoord.xy*.33),14.)*(.5+.5*sin(t*2.+noise(p*30.)*40.))*m*.9; c+=exp(-pow((p.x+p.y*.5-mod(t*.22,4.)+2.)*5.,2.))*m*cr*.35;`,
    { uSeed: uni(new THREE.Vector2(rnd(100), rnd(100))) },
    { full: !S.q.low, helpers: 'float ridge(vec2 p){ float s=0.,k=.55; for(int i=0;i<OCT;i++){ s+=k*pow(1.-abs(noise(p)*2.-1.),5.); p=mat2(1.5,1.3,-1.3,1.5)*p; k*=.55; } return s; }' });
    stars(S, S.n(70, 30), { colors: ['#dff3ff', '#ffffff'], px: [6, 20], speed: [-0.5, -0.15], sway: [0.2, 0.6] });
  }],

  halloween: ['Halloween', async (S, c) => {
    const n = S.n(c('SymbolCount', 25), c('SymbolCountMobile', 10)), up = vary(c, [0.5, 1.2]), down = up.map(v => -v);
    S.fx(FOG('.20,.14,.30', '.45', '.7') + FOG('.12,.26,.14', '.2', '.35'));
    S.solids(share(n, 0.35), shape.pumpkin(S.q.low), { vertexColors: true, roughness: 0.5, inject: shape.PUMPKIN_FACE }, { speed: down, sway: [0.2, 0.6], px: [42, 70], tilt: 0.3, steady: true, z: [-4, 1.5] });
    S.cards(share(n, 0.35), { atlas: S.atlas([art.ghost(0), art.ghost(1)]), px: [40, 74], speed: up, sway: [0.4, 1.2], tilt: 0.28, steady: true, bend: 0.5, lit: 0.15, alpha: 0.85 });
    bats(S, share(n, 0.3), [28, 56]);
    motes(S, S.n(50, 20), ['#ff8a2a', '#ffb04a', '#7dff8a'], { speed: [0.3, 1] });
    if (c('EnableSpiders', true)) for (let i = S.mobile ? 2 : 4; i--;) spider(S);
    if (c('EnableMice', true)) for (let i = 3; i--;) {
      S.cross(drawn(S, art.mouse, 46), { dur: [2.5, 5], rest: [2, 7], start: rnd(4), y: () => GROUND + S.px(15), margin: 0.6, pose: (m, p, t) => { m.position.y += Math.abs(Math.sin(t * 22)) * S.px(3); m.rotation.z = Math.sin(t * 22) * 0.06; } });
    }
  }],

  hearts: ['Hearts', async (S, c) => {
    const n = S.n(c('SymbolCount', 25), c('SymbolCountMobile', 10)), speed = vary(c, [0.5, 1.2]);
    S.solids(n, shape.heart(S.q.low), { roughness: 0.18, ...shiny(S, { clearcoat: 1, clearcoatRoughness: 0.1 }) }, { colors: ['#e8123c', '#ff3d6e', '#ff7aa8', '#c3093a', '#ffb3cb'], px: [28, 68], speed, sway: [0.3, 0.9], tilt: 0.3, tumble: [0.4, 1.1] });
    S.cards(n, { atlas: S.atlas([art.heart], 128), colors: ['#ff5c8a', '#ff9ebb', '#ffd0de'], px: [9, 18], speed, sway: [0.3, 1], tilt: 0.4, steady: true, lit: 0.2, glow: 0.4 });
    S.points(S.n(26, 10), { shape: 'bokeh', colors: ['#ff6f9c', '#ffb6cc'], px: [18, 60], speed: [0.1, 0.35], sway: [0.1, 0.4], alpha: 0.14, twinkle: 0.7 });
  }],

  marioday: ['MarioDay', async (S, c) => {
    S.env();
    const px = n => S.px(n), jump = c('LetMarioJump', true), per = S.mobile ? 2 : 4, coins = [], geo = shape.coin();
    const cv = document.createElement('canvas'), g = cv.getContext('2d'), dot = (col, ...r) => { g.fillStyle = col; g.fillRect(...r); };
    cv.width = cv.height = 16;
    dot('#7a3c06', 0, 0, 16, 16); dot('#e8961e', 1, 1, 14, 14);
    [[2, 2], [13, 2], [2, 13], [13, 13]].forEach(q => dot('#7a3c06', ...q, 1, 1));
    ['.####.', '##..##', '##..##', '...##.', '..##..', '......', '..##..'].forEach((r, y) => [...r].forEach((k, x) => { if (k === '#') { dot('#7a3c06', x + 6, y + 5, 1, 1); dot('#fff3d0', x + 5, y + 4, 1, 1); } }));
    const map = skin(S, cv); map.magFilter = THREE.NearestFilter;
    const boxGeo = new THREE.BoxGeometry(1, 1, 1), boxMat = new THREE.MeshStandardMaterial({ map, roughness: 0.6 }), gold = new THREE.MeshStandardMaterial({ color: '#ffc21a', metalness: 1, roughness: 0.18, vertexColors: true });
    const blocks = Array.from({ length: per }, (_, i) => ({ m: S.add(new THREE.Mesh(boxGeo, boxMat)), x: (i + 0.5) / per * 2 - 1, hit: -9, paid: -9 }));
    for (let i = 0; i < 6; i++) { const m = S.add(new THREE.Mesh(geo, gold)); m.visible = false; coins.push({ m, t: -9, x: 0 }); }
    let leap = -9, idx = 0;
    S.cross(await S.sprite('mario', { px: 92, foot: true, pixel: true, order: 4 }), {
      dur: [9, 9], rest: [0.2, 0.2], margin: 1, y: () => GROUND + px(4),
      pose: (m, p, t, dir) => {
        if (jump && t - leap > 1) for (const b of blocks) { // take off just before a block, hit it at the top of the arc
          const gap = (b.x * S.hw - m.position.x) * dir, run = 2 * (S.hw + 1) / 9 * 0.35;
          if (gap > 0 && gap < run && t - b.hit > 4) { leap = t; b.hit = t + 0.35; break; }
        }
        const q = (t - leap) / 0.7;
        if (q < 1) m.position.y += 4 * q * (1 - q) * px(108);
      },
    });
    S.update(t => {
      for (const b of blocks) {
        const d = t - b.hit;
        b.m.scale.setScalar(px(46));
        b.m.position.set(b.x * S.hw, GROUND + px(225 + (d > 0 && d < 0.22 ? Math.sin(d / 0.22 * Math.PI) * 16 : 0)), 0);
        b.m.rotation.y = -0.35 * b.x;
        if (d > 0 && b.paid !== b.hit) { b.paid = b.hit; Object.assign(coins[idx++ % coins.length], { t, x: b.x }); }
      }
      for (const k of coins) {
        const d = t - k.t;
        k.m.visible = d < 0.9;
        if (!k.m.visible) continue;
        k.m.scale.setScalar(px(40)); k.m.position.set(k.x * S.hw, GROUND + px(258 + 4 * d * (1 - d) * 120), 0); k.m.rotation.y = t * 16;
      }
    });
  }, FRONT],

  matrix: ['Matrix', async (S, c) => {
    const chars = [...(c('MatrixChars', '') || '0123456789')].slice(0, 64), n = chars.length, cv = document.createElement('canvas'), g = cv.getContext('2d');
    cv.width = n * 32; cv.height = 32;
    g.font = 'bold 28px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
    chars.forEach((ch, i) => g.fillText(ch, i * 32 + 16, 17));
    const tex = S.texture(cv); tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    // Glyph columns at up to three depths; the share of lit columns follows the configured trail count
    S.fx(`for(int i=0;i<${S.q.low ? 1 : 3};i++){ float f=float(i),z=1.+f*.55; vec2 cell=vec2(18.,20.7)/z, q=vec2(uv.x,1.-uv.y)*uRes/cell, id=floor(q), gv=fract(q); float h=hash(vec2(id.x,f+1.)), cols=uRes.x/cell.x, rows=uRes.y/cell.y, len=10.+h*20.;
      float on=step(hash(vec2(id.x,f+31.)),clamp(uN*1.6/cols,0.,1.)), d=mod(t*(9.+h*13.)/(1.+f*.3)+h*400.,rows+len*1.4)-id.y, lit=on*step(0.,d)*pow(max(0.,1.-d/len),1.4);
      float k=floor(hash(vec2(id.x+f*71.,id.y)+floor(t*(d<2.?9.:1.2)+h*9.)*.37)*${n}.), gl=texture2D(uM,vec2((k+gv.x)/${n}.,1.-gv.y)).a, hd=smoothstep(1.2,0.,abs(d-.5)), v=gl*lit/(1.+f*.9);
      c+=mix(vec3(.05,.9,.25),vec3(.85,1.,.9),hd)*v; a=max(a,v*.75); c+=vec3(0.,.35,.1)*lit*exp(-dot(gv-.5,gv-.5)*7.)*(.1+.3*hd)/(1.+f); }`,
    { uM: uni(tex), uN: uni(S.n(c('SymbolCount', 25))) }, { full: true });
  }, c => (c('EnableMatrixBackground', false) ? 5 : 10)],

  nightsky: ['NightSky', async S => {
    S.fx(`for(int i=0;i<${S.q.low ? 2 : 3};i++){ float f=float(i),x=p.x*1.1; float y=.16+f*.1+.11*sin(x*2.1+t*.11+f*2.)+.07*noise(vec2(x*3.+t*.14,f*7.+t*.05)),d=p.y-y,ray=.5+.7*noise(vec2(x*26.+f*9.+noise(vec2(x*4.,t*.2))*5.,t*.35));
        float b=smoothstep(-.02,.02,d)*exp(-max(d,0.)*(7.+f*2.))*ray*noise(vec2(x*1.4-t*.06+f*3.,t*.04)); c+=mix(vec3(.1,1.,.55),vec3(.55,.2,1.),smoothstep(0.,.28,d))*b*.62; }
      float nb=fbm(p*4.+3.); c+=mix(vec3(.16,.2,.5),vec3(.5,.28,.45),nb)*exp(-pow((p.y-p.x*.45+.05)*4.2,2.))*nb*.26+vec3(.008,.012,.04); a=.16*(1.-uv.y*.4);`);
    S.points(S.n(420, 180), { shape: 'soft', colors: ['#ffffff', '#cfe0ff', '#ffe8cf'], px: [3, 6], speed: [-0.06, -0.02], twinkle: 0.6, z: [-12, -6] });
    stars(S, S.n(40, 18), { colors: ['#ffffff', '#bcd6ff', '#ffdcb8'], px: [18, 44], speed: [-0.06, -0.03], z: [-8, -3] });
    shootingStars(S, S.mobile ? 2 : 4);
  }],

  oktoberfest: ['Oktoberfest', async (S, c) => {
    const n = S.n(c('SymbolCount', 25), c('SymbolCountMobile', 10)), o = { speed: vary(c, [-1.4, -0.7]), sway: [0.2, 0.6], z: [-5, 2] };
    const salt = 'float sl=step(.93,fract(sin(dot(floor(vObj*46.),vec3(12.9,78.2,37.7)))*43758.5))*step(.02,vObj.z); diffuseColor.rgb=mix(mix(vec3(.42,.13,.02),vec3(.78,.36,.08),smoothstep(-.1,.1,vObj.z)),vec3(1.,.98,.92),sl);';
    S.solids(share(n, 0.55), shape.pretzel(S.q.low), { roughness: 0.32, inject: { color: salt }, ...shiny(S, { clearcoat: 0.6 }) }, { ...o, px: [48, 84], tumble: [0.4, 1.1] });
    S.solids(share(n, 0.35), shape.mug(), { vertexColors: true, roughness: 0.16, ...shiny(S, { clearcoat: 1 }) }, { ...o, px: [46, 72], tilt: 0.45, tumble: [0.2, 0.7] });
    confetti(S, n * 2, { colors: ['#0098d4', '#ffffff', '#7fd0ee'], px: [8, 16] });
    // Bavarian lozenge bunting along the top
    S.fx('float y=.97-.035*abs(sin(uv.x*uRes.x/uRes.y*3.4+.02*sin(t))),m=smoothstep(y-.03,y-.028,uv.y+.004*sin(uv.x*30.+t*1.5)); vec2 q=mat2(.9,.45,-.9,.45)*vec2(uv.x*uRes.x/uRes.y,uv.y)*34.; c=mix(vec3(.96),vec3(0.,.52,.78),mod(floor(q.x)+floor(q.y),2.))*m*(.8+.2*sin(uv.x*40.+t*2.)); a=m;', {}, { full: true, order: 6 });
  }],

  olympia: ['Olympia', async (S, c) => {
    const n = S.n(c('SymbolCount', 25), c('SymbolCountMobile', 10)), o = { speed: vary(c, [-1.4, -0.7]), sway: [0.2, 0.6], z: [-5, 2] }, rings = ['#0081c8', '#fcb131', '#1a1a1a', '#00a651', '#ee334e'];
    S.solids(share(n, 0.6), new THREE.TorusGeometry(0.4, 0.07, S.q.low ? 8 : 14, S.q.low ? 28 : 48), { roughness: 0.2, metalness: 0.2, ...shiny(S, { clearcoat: 1 }) }, { ...o, colors: rings, px: [52, 86], tumble: [0.5, 1.4] });
    S.solids(share(n, 0.4), shape.coin(), { vertexColors: true, metalness: 1, roughness: 0.22 }, { ...o, colors: ['#ffc12e', '#d9dde2', '#c77b3f'], px: [42, 62], tumble: [0.8, 1.8] });
    confetti(S, S.n(120, 60), { colors: rings });
    for (const s of [-1, 1]) {
      const torch = await S.sprite('torch', { foot: true, order: 4 }), halo = S.add(glow(color('#ff9a30'), 1), 3), emit = sparkles(S, S.n(18, 8), ['#ffb040', '#ff7a20', '#ffe08a']);
      S.update(t => {
        const x = s * (S.hw - 0.9), tip = x - s * 0.48;
        torch.scale.set(-s * 2.4, 2.4, 1); torch.position.set(x, GROUND - 0.15, 0); torch.rotation.z = s * 0.22;
        halo.position.set(tip, GROUND + 1.95, 0.1); halo.scale.setScalar(2.6 + 0.2 * Math.sin(t * 11 + s) + 0.12 * Math.sin(t * 23));
        emit([tip, GROUND + 2.1], t);
      });
    }
  }],

  oscar: ['Oscar', async S => {
    S.fx(`for(int i=0;i<4;i++){ float f=float(i),an=sin(t*(.28+f*.06)+f*2.1)*.5; vec2 d=p-vec2((f/3.*2.-1.)*.4*uRes.x/uRes.y,-.56); d=mat2(cos(an),-sin(an),sin(an),cos(an))*d; float w=abs(d.x)/(.015+d.y*.11); c+=vec3(1.,.9,.65)*step(0.,d.y)*exp(-w*w*1.5-d.y*1.1)*.3*(.7+.5*noise(p*4.+t*.2)); }
      { float k=smoothstep(.085,.06,uv.y),per=1./(uv.y*3.+.12),w=step(abs(p.x)*per*.2,1.)*k; c=mix(c,vec3(.62,.02,.06)*(.65+.35*noise(vec2(p.x*per*30.,per*9.))),w*.95); a=w*.95; }
      for(int i=0;i<6;i++){ float f=float(i),s=t*(1.1+f*.17)+f*.4,q=floor(s); vec2 o=vec2(hash(vec2(q,f)),hash(vec2(f,q))*.5); float e=exp(-fract(s)*16.)*step(.45,hash(vec2(q,f+4.))); vec2 d=(uv-o)*vec2(uRes.x/uRes.y,1.); float l=length(d); c+=vec3(1.,.97,.9)*e*(exp(-l*38.)*2.+.5*exp(-abs(d.y)*320.-abs(d.x)*14.)+.1*exp(-l*5.)); }`);
    stars(S, S.n(150, 60), { colors: ['#ffe08a', '#ffc94a', '#fff6d6'], speed: [-0.7, -0.2], sway: [0.1, 0.5] });
    S.cards(S.n(50, 22), { atlas: S.atlas([art.confetti[0], art.star], 128), colors: ['#ffcf4a', '#f5b51e', '#fff0b0'], px: [9, 22], speed: [-1.1, -0.5], sway: [0.3, 0.8], tumble: [1.2, 3.5], gloss: 1.6, bend: 0.3 });
  }],

  pride: ['Pride', async (S, c) => {
    if (c('ColorHeader', true)) {
      document.body.classList.add('pride-active');
      S.dom.push({ remove: () => document.body.classList.remove('pride-active') });
    }
    const rainbow = ['#e40303', '#ff8c00', '#ffed00', '#008026', '#3558c8', '#a030b0'], s = 16 * c('HeartSize', 1.5), n = S.n(c('HeartCount', 20));
    S.solids(n, shape.heart(S.q.low), { roughness: 0.16, ...shiny(S, { clearcoat: 1 }) }, { colors: rainbow, px: [s * 1.1, s * 2.1], speed: [0.8, 1.6], sway: [0.2, 0.8], tilt: 0.3, tumble: [0.4, 1.1] });
    confetti(S, n * 3, { colors: rainbow, speed: [-1.2, -0.5], px: [7, 15] });
    // A silk rainbow ribbon rippling along the bottom
    S.fx('float b=(uv.y-.07-.035*sin(p.x*2.4+t*.5)-.018*sin(p.x*5.1-t*.8))/.11,i=floor(b*6.); vec3 rb=i<1.?vec3(.45,.16,.51):i<2.?vec3(.14,.3,.7):i<3.?vec3(0.,.55,.16):i<4.?vec3(1.,.9,0.):i<5.?vec3(1.,.5,0.):vec3(.9,.02,.02); a=smoothstep(0.,.08,b)*smoothstep(1.,.92,b)*.4; c=rb*(.75+.35*sin(p.x*7.+t*1.2+b*1.5))*a;');
  }],

  rain: ['Rain', async (S, c) => {
    S.rain(S.n(c('RaindropCount', 300), c('RaindropCountMobile', 150)) * 2, { speed: c('RainSpeed', 1) || 1 });
    S.fx(FOG('.45,.55,.66', '.3', '.3'));
    if (!S.q.low) S.fx(DROPS, {}, { full: true, helpers: DROPS_FN, order: 4 });
  }],

  resurrection: ['Resurrection', async (S, c) => {
    const imgs = ['crosses', 'palm-branch', 'draped-cross', 'empty-tomb', 'he-is-risen', 'crown-of-thorns', 'risen-lord', 'dove'], n = Math.max(S.n(c('SymbolCount', 12), c('SymbolCountMobile', 5)), S.mobile ? 5 : imgs.length);
    S.fx(RAYS('1.,.82,.45', '.26', '0.'));
    for (let i = 0; i < n; i++) {
      const m = await S.sprite(`resurrection_images/${imgs[i % imgs.length]}.png`, { px: rnd(110, 160) }), ph = rnd(9), x = ((i + rnd(0.2, 0.8)) / n * 2 - 1) * 0.95, D = rnd(...vary(c, [16, 28])), o = rnd(), z = rnd(-4, 0.5);
      S.update(t => {
        m.position.set(x * S.halfW(z) + Math.sin(t * 0.5 + ph) * 0.4, (1 - (o + t / D) % 1 * 2) * (5 * (13.74 - z) / 13.74 + 1.2), z);
        m.rotation.set(0, Math.sin(t * 0.6 + ph) * 0.45, Math.sin(t * 0.45 + ph) * 0.12);
      });
    }
    stars(S, S.n(120, 50), { colors: ['#fff2c4', '#ffd98a', '#ffffff'], speed: [0.1, 0.5], sway: [0.1, 0.4] });
  }],

  santa: ['Santa', async (S, c) => {
    snow(S, S.n(c('SnowflakesCount', 500), c('SnowflakesCountMobile', 250)), { speed: c('SnowFallSpeed', 3) });
    S.env();
    // Presents are rigid bodies: they tumble out of the sleigh, land on the bottom edge, pile up, then shrink away
    const world = new World({ gravity: new Vec3(0, -9, 0), allowSleep: true }), floor = new Body({ mass: 0, shape: new Plane() });
    world.defaultContactMaterial.restitution = 0.35; world.defaultContactMaterial.friction = 0.5;
    floor.quaternion.setFromEuler(-TAU / 4, 0, 0); floor.position.y = GROUND; world.addBody(floor);
    const half = S.px(20), box = new Box(new Vec3(half * 0.88, half * 0.88, half * 0.88)), geo = shape.gift();
    const mats = ['#e5263a', '#1c9a50', '#2f74e6', '#8b3fd0', '#f0ece0'].map(k => new THREE.MeshStandardMaterial({ color: k, vertexColors: true, roughness: 0.35 }));
    const gifts = Array.from({ length: S.q.low ? 8 : 18 }, () => { const m = S.add(new THREE.Mesh(geo, pick(mats)), 2); m.visible = false; return { m, b: new Body({ mass: 1, shape: box, sleepSpeedLimit: 0.3 }), t: 0 }; });
    const fall = [c('MinPresentFallSpeed', 2), c('MaxPresentFallSpeed', 5)], D = S.mobile ? c('SantaSpeedMobile', 8) : c('SantaSpeed', 10);
    const emit = sparkles(S, S.q.low ? 60 : 160, ['#fff1b8', '#ffd35e', '#ffffff']);
    let next = 0, idx = 0, y1;
    S.cross(await S.sprite('santa', { px: S.mobile ? 74 : 110, fps: 14, order: 4 }), {
      dur: [D, D], rest: [c('MinSantaRestTime', 3), c('MaxSantaRestTime', 8)], start: 0.5, faces: -1, margin: 2.6, y: () => { y1 = rnd(2, 3.6); return rnd(2, 3.6); },
      pose: (m, p, t, dir) => {
        m.position.y += (y1 - m.position.y) * p + Math.sin(p * Math.PI) * 0.7 + Math.sin(t * 3) * 0.06;
        m.rotation.z = dir * (Math.cos(p * Math.PI) * 0.12 + Math.sin(t * 3 + 0.8) * 0.025);
        const tail = [m.position.x - dir * m.scale.y * 1.35, m.position.y - m.scale.y * 0.1];
        emit(tail, t);
        if (t < next || p < 0.1 || p > 0.9) return;
        next = t + rnd(0.35, 1.1);
        const { b, m: gm } = Object.assign(gifts[idx++ % gifts.length], { t });
        world.removeBody(b);
        b.position.set(...tail, rnd(-0.3, 0.3)); b.velocity.set(dir * rnd(1, 3), rnd(0, 1.5), 0); b.angularVelocity.set(rnd(-5, 5), rnd(-5, 5), rnd(-5, 5));
        b.linearDamping = Math.min(0.9, rnd(...fall) * 0.12); // the configured fall time, as air drag
        b.wakeUp(); world.addBody(b); gm.visible = true;
      },
    });
    S.update((t, dt) => {
      if (!gifts.some(g => g.m.visible)) return;
      world.step(1 / 60, dt, 3);
      for (const g of gifts) {
        if (!g.m.visible) continue;
        const age = t - g.t;
        g.m.position.copy(g.b.position); g.m.quaternion.copy(g.b.quaternion);
        g.m.scale.setScalar(half * 2 * Math.min(1, Math.max(0.001, (12 - age) * 2)));
        if (age > 12) { g.m.visible = false; world.removeBody(g.b); }
      }
    });
  }],

  snowfall: ['Snowfall', async (S, c) => snow(S, S.n(c('SnowflakesCount', 500), c('SnowflakesCountMobile', 250)), { speed: c('Speed', 3) })],

  snowflakes: ['Snowflakes', async (S, c) => {
    const n = S.n(c('SnowflakeCount', 25), c('SnowflakeCountMobile', 10));
    S.cards(n * 2, { atlas: S.atlas(art.snowflakes), colors: c('EnableColoredSnowflakes', true) ? ['#ffffff', '#bfe6ff', '#8fd0ff', '#d9d2ff'] : ['#ffffff'], px: [18, 58], speed: vary(c, [-1, -0.4]), sway: [0.2, 0.8], tumble: [0.3, 1], gloss: 0.7, lit: 0.35, z: [-7, 3] });
    snow(S, n * 4, { speed: 1.8 });
  }],

  snowstorm: ['Snowstorm', async (S, c) => {
    const wind = c('HorizontalWind', 4);
    snow(S, S.n(c('SnowflakesCount', 500), c('SnowflakesCountMobile', 250)) * 2, { speed: c('Speed', 6) * 1.4, wind: wind * 1.1, sway: [0.1, 0.1 + 0.18 * c('VerticalVariation', 2)] });
    S.fx('vec2 q=vec2(p.x*1.2-t*uWind*.16,p.y*3.+p.x*.5+t*.25); float f=smoothstep(.38,.95,fbm(q+fbm(q*1.7))*(.7+.3*sin(t*.4)))*.65,d=smoothstep(.14,0.,uv.y-.06*noise(vec2(p.x*3.-t,1.)))*.85; a=max(f,d); c=max(vec3(.88,.93,1.)*f,vec3(.95,.97,1.)*d);', { uWind: uni(wind) });
  }],

  space: ['Space', async (S, c) => {
    const div = S.mobile ? Math.max(1, c('SymbolCountMobile', 2)) : 1, k = (n, d) => Math.floor(c(n, d) / div), dur = vary(c, [35, 70]);
    const drift = (m, o) => S.cross(m, { dur, rest: [0, 4], y: () => rnd(-3.6, 3.8), z: () => rnd(-5, 1), margin: 1.5, ...o });
    S.fx('vec2 q=p*1.6+vec2(t*.008,0.); float f=fbm(q+fbm(q*2.+t*.015)*1.5),g=fbm(q*1.4+7.); c=(vec3(.28,.1,.5)*pow(f,2.5)+vec3(.05,.22,.5)*pow(g,3.))*.9; a=.18;');
    S.points(S.n(380, 160), { shape: 'soft', colors: ['#ffffff', '#cfe0ff', '#ffe3c4'], px: [3, 6], speed: [-0.07, -0.02], twinkle: 0.6, z: [-14, -7] });
    stars(S, S.n(26, 12), { px: [18, 42], speed: [-0.06, -0.03], z: [-9, -6] });
    shootingStars(S, S.mobile ? 1 : 3);
    S.env();
    S.scene.environmentIntensity = 0.12; // one sun, deep shadows
    const PLANETS = [['#d99a5b,#f2d3a0,#a8622e', true, true], ['#2f6fd0,#8fc3ff,#1a3f94', true], ['#c1440e,#e07a4a,#7d2a08'], ['#3fa0a8,#a8efe8,#1c5f70', true], ['#8c8c92,#c9c9cf,#55555c'], ['#2a62c8,#3f9a4a,#f2f6ff'], ['#b06ad0,#f0b8ff,#6a2f92', true, true], ['#e8c050,#fff0b0,#b07a1a', true]];
    const sphere = new THREE.SphereGeometry(0.5, 40, 28);
    for (let i = 0; i < k('PlanetCount', 6); i++) {
      const [cols, bands, ringed] = PLANETS[i % PLANETS.length], rgb = cols.split(','), g = S.add(new THREE.Group()), spin = rnd(0.08, 0.25);
      const ball = new THREE.Mesh(sphere, new THREE.MeshStandardMaterial({ map: skin(S, art.planetSkin(rgb, bands, bands)), roughness: 0.85 })), air = glow(color(rgb[1]), 0.35);
      air.scale.setScalar(1.7); air.position.z = -0.5;
      g.add(ball, air);
      if (ringed) {
        const r = new THREE.Mesh(new THREE.RingGeometry(0.64, 1.05, 72), new THREE.ShaderMaterial({
          transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { k: uni(color(rgb[1])) },
          vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
          fragmentShader: 'varying vec2 v; uniform vec3 k; void main(){ float r=length(v),a=(.35+.65*fract(sin(floor(r*46.)*91.7)*437.5))*smoothstep(.64,.68,r)*smoothstep(1.05,1.,r)*.75; gl_FragColor=vec4(k*a,a); }',
        }));
        r.rotation.x = 1.25; g.add(r);
      }
      g.rotation.z = rnd(-0.5, 0.5);
      g.scale.setScalar(S.px(rnd(60, 150)));
      drift(g, { dur: dur.map(v => v * 1.6), z: () => rnd(-6, -1), pose: (m, p, t) => { m.scale.x = m.scale.y; ball.rotation.y = t * spin; } });
    }
    for (const [opt, d, px, names] of [['AstronautCount', 1, 84, ['astronaut']], ['SatelliteCount', 4, 84, ['satellite1', 'satellite2']], ['IssCount', 1, 150, ['space_assets/iss.png', 'space_assets/orion.png']]]) for (let i = 0; i < k(opt, d); i++) {
      const w = rnd(0.05, 0.2) * pick([-1, 1]), o = rnd(TAU);
      drift(await S.sprite(names[i % names.length], { px: px * rnd(0.85, 1.2) }), { pose: (m, p, t) => { m.rotation.z = o + t * w; m.position.y += Math.sin(t * 0.3 + o) * 0.3; } });
    }
    for (let i = 0; i < k('RocketCount', 1); i++) {
      const emit = sparkles(S, S.q.low ? 40 : 110, ['#ffd27a', '#ff8a3a', '#ffffff']), shuttle = i % 2, len = shuttle ? 0.9 : 0.5;
      S.cross(await S.sprite(shuttle ? 'space_assets/space-shuttle.png' : 'rocket', { px: shuttle ? 70 : 105 }), {
        dur: [9, 14], rest: [6, 16], start: rnd(2, 6), y: () => rnd(-3, 1), faces: shuttle ? -1 : 1,
        pose: (m, p, t, dir) => { // a shallow arc, nose along the flight path
          m.position.y += Math.sin(p * Math.PI) * 2.6;
          const a = Math.atan2(Math.cos(p * Math.PI) * Math.PI * 2.6, 2 * (S.hw + 2)), e = m.scale.y * len;
          m.rotation.z = shuttle ? a * dir : dir * (a - TAU / 4);
          emit([m.position.x - dir * Math.cos(a) * e, m.position.y - Math.sin(a) * e], t);
        },
      });
    }
  }],

  spooky: ['Spooky', async (S, c) => {
    const n = S.n(c('SymbolCount', 25) + 12), s = c('SpookySize', 20) / 20, speed = vary(c, [-1.2, -0.5]), on = c('EnableSpookySway', true) ? 1 : 0, blur = c('SpookyGlowSize', 2) * 8;
    const halo = draw => g => { if (blur > 0) { g.shadowColor = 'rgba(255,120,0,.8)'; g.shadowBlur = blur; } draw(g); };
    S.fx(FOG('.16,.12,.24', '.4', '.6'));
    S.cards(share(n, 0.36), { atlas: S.atlas([halo(art.ghost(0)), halo(art.ghost(1))]), px: [34 * s, 62 * s], speed, sway: [0.3 * on, on], tilt: 0.28, steady: true, bend: 0.5, lit: 0.15, alpha: 0.88 });
    S.cards(share(n, 0.3), { atlas: S.atlas([halo(art.bat)]), px: [34 * s, 60 * s], speed, sway: [0.45 * on, 1.5 * on], tilt: 0.3, flap: 13, lit: 0.6 });
    S.solids(share(n, 0.34), shape.pumpkin(S.q.low), { vertexColors: true, roughness: 0.5, inject: shape.PUMPKIN_FACE }, { speed, sway: [0.3 * on, on], px: [34 * s, 58 * s], tilt: 0.3, steady: true, z: [-4, 1.5] });
    eyes(S, S.n(4, 2));
  }],

  sports: ['Sports', async (S, c) => {
    S.env();
    S.fx('float k=smoothstep(.13,0.,uv.y); a=k*.8; c=uTurf*(.7+.22*step(.5,fract((uv.x-.5)*uRes.x/uRes.y*2.2*(1.-uv.y*2.)))+.35*noise(vec2(uv.x*uRes.x*.35,uv.y*uRes.y*.08)))*a;', { uTurf: uni(color(hex(c('TurfColor', '#228b22')))) });
    // radius in px, bounciness, mass, roughness
    const SPEC = { football: [27, 0.72, 0.45, 0.45], basketball: [30, 0.78, 0.6, 0.75], tennis: [14, 0.74, 0.08, 0.95], volleyball: [26, 0.75, 0.28, 0.5], waterball: [36, 0.7, 0.12, 0.3], baseball: [15, 0.5, 0.15, 0.7], bowling: [30, 0.18, 4, 0.12], golf: [10, 0.75, 0.05, 0.3], table_tennis: [9, 0.86, 0.02, 0.4], billiard: [14, 0.45, 0.3, 0.08], rugby: [26, 0.6, 0.45, 0.6], badminton: [26, 0.2, 0.03, 0.8] };
    const world = new World({ gravity: new Vec3(0, -9.8, 0), allowSleep: true }), solid = new Material();
    const wall = (x, y, z, rx, ry) => { const b = new Body({ mass: 0, shape: new Plane(), material: solid }); b.quaternion.setFromEuler(rx, ry, 0); b.position.set(x, y, z); world.addBody(b); return b; };
    wall(0, GROUND + 0.12, 0, -TAU / 4, 0); wall(0, 0, -1.6, 0, 0); wall(0, 0, 1, 0, TAU / 2);
    const left = wall(-S.hw, 0, 0, 0, TAU / 4), right = wall(S.hw, 0, 0, 0, -TAU / 4), balls = [], per = S.n(c('SymbolCount', 5), Math.min(3, c('SymbolCount', 5))), sphere = new THREE.SphereGeometry(1, 36, 24);
    for (const kind of list(c('SportsBalls'), 'football,basketball,tennis,volleyball')) for (let i = 0; i < per; i++) {
      const [px, bounce, mass, roughness] = SPEC[kind] || SPEC.football, R = S.px(px), mt = new Material();
      world.addContactMaterial(new ContactMaterial(solid, mt, { restitution: bounce, friction: 0.35 }));
      let m;
      if (kind === 'badminton') m = await S.sprite(`sport_assets/badminton_${i % 2 + 1}.png`, { px: px * 2 });
      else {
        m = S.add(new THREE.Mesh(sphere, new THREE.MeshPhysicalMaterial({ map: skin(S, art.ballSkin(kind)), roughness, clearcoat: roughness < 0.2 ? 1 : 0 })));
        m.scale.set(...(kind === 'rugby' ? [1.45, 0.9, 0.9] : [1, 1, 1]).map(v => v * R));
      }
      const b = new Body({ mass, shape: new Sphere(R), material: mt, linearDamping: 0.06, angularDamping: 0.25, sleepSpeedLimit: 0.15, sleepTimeLimit: 1.5 });
      b.position.set(rnd(-0.9, 0.9) * S.hw, rnd(1, 14), rnd(-1.2, 0.6)); b.velocity.set(rnd(-2, 2), 0, 0); b.angularVelocity.set(rnd(-4, 4), rnd(-4, 4), rnd(-6, 6));
      world.addBody(b); balls.push({ b, m, R });
    }
    let kick = 6;
    S.update((t, dt) => {
      left.position.x = -S.hw; right.position.x = S.hw;
      if (t > kick) { kick = t + rnd(1.2, 3.2); const { b } = pick(balls); b.wakeUp(); b.velocity.set(rnd(-4, 4), rnd(7, 12.5), rnd(-1, 1)); b.angularVelocity.set(rnd(-8, 8), rnd(-8, 8), rnd(-10, 10)); }
      if (S.pointer.z) for (const { b, R } of balls) { // the pointer juggles
        const dx = b.position.x - S.pointer.x, dy = b.position.y - S.pointer.y, d = Math.hypot(dx, dy) || 1;
        if (d < R * 1.3) { b.wakeUp(); b.velocity.set(dx / d * 5, 5 + dy / d * 3, b.velocity.z); }
      }
      world.step(1 / 60, dt, 3);
      for (const { b, m } of balls) { m.position.copy(b.position); m.quaternion.copy(b.quaternion); }
    });
    confetti(S, S.n(100, 45), { colors: list(c('ConfettiColors'), '#000000,#ff0000,#ffcc00') });
    if (c('EnableTrophy', false)) S.cross(await S.sprite('trophy', { px: 130, fps: 12 }), { dur: [6, 8], rest: [10, 30], start: rnd(2, 6), y: () => -2, pose: (m, p) => { m.position.y += Math.sin(p * Math.PI) * 4.5; m.scale.x = m.scale.y; } });
  }],

  spring: ['Spring', async (S, c) => {
    const div = S.mobile ? Math.max(1, c('SymbolCountMobile', 2)) : 1, k = (n, d) => Math.floor(c(n, d) / div);
    if (c('EnableSpringSunbeams', true)) S.fx(RAYS('1.,.93,.62', (0.05 * Math.min(8, c('SunbeamCount', 5))).toFixed(3)));
    meadow(S, Math.round(S.hw * 6));
    if (k('PollenCount', 30)) motes(S, S.n(k('PollenCount', 30)) * 2, ['#fff3a8', '#ffffff', '#f7ffcf'], { wind: 0.15 });
    S.cards(S.n(14, 6), { atlas: S.atlas(art.petals, 128), colors: ['#ffd3e2', '#ffffff', '#ffb7d0'], px: [10, 20], speed: [-0.8, -0.35], sway: [0.5, 1.2], tumble: [0.8, 2], bend: 1.2, wind: 0.5 });
    for (let i = 0; i < k('BirdCount', 3); i++) {
      const o = rnd(9); let y1;
      S.cross(await S.sprite(`bird${i % 3 + 1}`, { px: rnd(46, 66), fps: 30 }), {
        dur: [10, 15], rest: [0.5, 5], faces: -1, z: () => rnd(-3, 1), y: () => { y1 = rnd(-0.5, 4); return rnd(-0.5, 4); },
        pose: (m, p, t, dir) => { m.position.y += (y1 - m.position.y) * p + Math.sin(t * 1.3 + o) * 0.35; m.rotation.z = dir * Math.cos(t * 1.3 + o) * 0.14; },
      });
    }
    await butterflies(S, k('ButterflyCount', 4));
    for (let i = 0; i < k('BeeCount', 2); i++) {
      const o = rnd(9);
      S.cross(await S.sprite('bee', { px: 44, fps: 24 }), {
        dur: [15, 25], rest: [0.5, 4], y: () => rnd(-3.6, 2),
        pose: (m, p, t) => { m.position.y += Math.sin(t * 2.2 + o) * 0.3 + Math.sin(t * 5.1 + o) * 0.1; m.position.x += Math.sin(t * 1.4 + o) * 0.5; m.rotation.z = Math.sin(t * 2.2 + o) * 0.12; },
      });
    }
    for (let i = 0; i < k('LadybugCount', 2); i++) S.cross(await S.sprite('ladybug', { px: 30, foot: true, order: 7 }), { dur: [30, 50], rest: [1, 5], y: () => GROUND + S.px(4), pose: (m, p, t) => { m.position.y += Math.abs(Math.sin(t * 1.1)) * S.px(8); m.rotation.z = Math.sin(t * 1.1) * 0.1; } });
  }, FRONT],

  starwars: ['StarWars', async S => {
    // Cruise, then jump to hyperspace, every 26 seconds. Stars stretch into streaks in the vertex shader.
    const n = S.n(420, 200), g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1));
    g.instanceCount = n;
    g.setAttribute('s', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, () => rnd()), 4));
    S.add(new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide, uniforms: S.u,
      vertexShader: `attribute vec4 s; uniform float uTime; uniform vec3 uView; varying vec2 v; varying vec3 c; varying float k;
        void main(){ v=uv; float cyc=mod(uTime,26.),warp=smoothstep(3.,5.,cyc)*(1.-smoothstep(21.,22.5,cyc)),run=uTime*1.2+floor(uTime/26.)*432.+24.*(max(cyc-4.,0.)-max(cyc-22.,0.));
          float z=-52.+mod(s.y*52.+run,52.+uView.z),an=s.x*6.2831,r=1.1+s.z*9.; vec3 q=vec3(cos(an)*r,sin(an)*r,min(z+position.y*(.12+warp*(5.+4.*s.w)),uView.z-.6));
          q+=vec3(-sin(an),cos(an),0.)*position.x*(.028+.02*s.w)*(1.+warp*.5); c=mix(vec3(1.),mix(vec3(.45,.68,1.),vec3(.85,.93,1.),s.w),.4+warp*.6); k=smoothstep(-52.,-32.,z)*(.5+.5*warp);
          gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`,
      fragmentShader: 'varying vec2 v; varying vec3 c; varying float k; void main(){ float a=smoothstep(.5,0.,abs(v.x-.5))*smoothstep(0.,.35,v.y)*smoothstep(1.,.8,v.y)*k; gl_FragColor=vec4(c*a,a*.1); }',
    })));
    S.fx(`float cyc=mod(t,26.),w=smoothstep(3.,5.,cyc)*(1.-smoothstep(21.,22.5,cyc)),r=length(p),l=log(r+.02); vec2 d=p/(r+.001); float tn=noise(vec2(d*4.+l*3.-t*5.))*noise(vec2(d*9.+l*5.-t*8.));
      c=vec3(.2,.45,1.)*(tn*.55*smoothstep(0.,.5,r)+exp(-r*7.)*.5)*w+vec3(.7,.85,1.)*exp(-pow((cyc-4.)*3.,2.))*.3;`);
    fighter(S);
  }],

  storm: ['Storm', async (S, c) => {
    const flash = uni(0), x = uni(0), seed = uni(0);
    S.rain(S.n(c('RaindropCount', 300), c('RaindropCountMobile', 150)) * 3, { speed: 1.25 * (c('RainSpeed', 1) || 1), slant: 0.3, alpha: 0.5 });
    S.fx(`${FOG('.20,.24,.32', '.35', '.55')} { float cl=smoothstep(.62,1.05,uv.y+.16*fbm(vec2(p.x*2.-t*.12,p.y*3.+t*.03)))*.85; c=mix(c,vec3(.10,.12,.17)+vec3(.55,.6,.85)*uF*fbm(p*3.+2.)*1.4,cl); a=max(a,cl); }
      if(uF>.01){ float y=.5-p.y,x=p.x-uX*uRes.x/uRes.y*.5-(noise(vec2(p.y*4.,uS))-.5)*.35*smoothstep(0.,.5,y)-(noise(vec2(p.y*13.,uS+3.))-.5)*.1-(noise(vec2(p.y*40.,uS+7.))-.5)*.02; float b=.0016/(abs(x)+.0006)*smoothstep(.95,.7,y);
        for(int i=0;i<2;i++){ float f=float(i),y0=.22+f*.2; b+=.0006/(abs(x-(f<.5?1.:-1.)*(y-y0)*.75-(noise(vec2(p.y*16.,uS+20.+f))-.5)*.06)+.0006)*step(y0,y)*smoothstep(y0+.33,y0,y); } c+=(vec3(.72,.8,1.)*min(b,1.6)+vec3(.06,.07,.1))*uF; }`, { uF: flash, uX: x, uS: seed });
    if (!S.q.low) S.fx(DROPS, {}, { full: true, helpers: DROPS_FN, order: 4 });
    if (!c('EnableLightning', true)) return;
    let next = rnd(2, 5), hit = -9;
    S.update(t => { // one soft decay per strike, never a strobe
      if (t > next) { hit = t; next = t + rnd(5, 14); x.value = rnd(-0.85, 0.85); seed.value = rnd(99); }
      flash.value = t - hit < 1 ? Math.exp((hit - t) * 5) : 0;
    });
  }],

  summer: ['Summer', async (S, c) => {
    const div = S.mobile ? Math.max(1, c('SymbolCountMobile', 2)) : 1;
    S.fx(`${RAYS('1.,.80,.42', '.2')} { vec2 sun=vec2(-.5*uRes.x/uRes.y,.5); float d=length(p-sun); c+=vec3(1.,.72,.3)*(exp(-d*5.)*.45+exp(-d*1.8)*.12);
      for(int i=1;i<5;i++){ float f=float(i),r=.03+.022*mod(f*2.3,3.),e=length(p-sun*(1.-f*.42)); c+=(.5+.5*cos(f*2.+vec3(0,2,4)))*smoothstep(r,r*.9,e)*(.02+.05*smoothstep(r*.6,r,e)); } }`);
    S.points(S.n(Math.floor(c('BubbleCount', 30) / div)), { shape: 'bubble', glow: 0.6, px: [22, 74], speed: vary(c, [0.4, 1.3]), sway: [0.2, 0.8], z: [-5, 2], alpha: 0.95 });
    motes(S, S.n(Math.floor(c('DustCount', 50) / div)) * 2, ['#ffe7a8', '#ffffff', '#ffd070'], { speed: vary(c, [-0.1, 0.4]) });
  }],

  underwater: ['Underwater', async (S, c) => {
    const div = S.mobile ? Math.max(1, c('SymbolCountMobile', 2)) : 1, k = (n, d) => Math.floor(c(n, d) / div);
    S.fx(`a=mix(.34,.1,uv.y); c=mix(vec3(0.,.07,.2),vec3(0.,.3,.42),uv.y)*a*1.5; { vec2 q=vec2(p.x*(1.2+.5*uv.y),p.y*2.6)*5.; float ca=0.; for(int i=0;i<3;i++){ float f=float(i); q+=vec2(sin(q.y+t*.5+f*2.),cos(q.x-t*.4+f))*.6; ca+=1./(abs(sin(q.x+t*.25)+cos(q.y*.8))*9.+.35); }
      c+=vec3(.25,.75,.8)*pow(ca*.28,2.)*(.07+.17*smoothstep(.5,1.,uv.y)+.14*smoothstep(.2,0.,uv.y)); } ${c('EnableLightRays', true) ? RAYS('.45,.9,1.', '.2', '.1') : ''}`);
    const weeds = { colors: ['#1f7a4a', '#2f9a5a', '#176048', '#6a8a2a', '#8a3a50'], base: -6 }, w = k('SeaweedCount', 50);
    if (w) {
      S.meadow(S.n(w) * 5, { ...weeds, px: [60, 190], width: 13, sway: 0.16, speed: 0.75, layer: -1 });
      S.meadow(S.n(w) * 2, { ...weeds, px: [30, 90], width: 15, sway: 0.2, speed: 0.8, layer: 1 });
    }
    const fish = ['fish1', 'fish2', 'fish3', ...[7, 8, 9, 10, 11, 12, 13, 14, 15].map(i => `underwater_assets/fish_${i}.png`)];
    const swim = async (count, names, px, o, anim = {}) => {
      for (let i = 0; i < count; i++) {
        const ph = rnd(9), { bob = 0.35, pace = 0.7, lean = 0.1, ...path } = o;
        S.cross(await S.sprite(pick(names), { px: rnd(...px), ...anim }), {
          faces: -1, ...path,
          pose: (m, p, t, dir) => { m.position.y += Math.sin(t * pace + ph) * bob; m.rotation.z = dir * Math.cos(t * pace + ph) * lean; m.material.uniforms.uTint.value.setScalar(1 + Math.min(0, m.position.z) * 0.1); }, // deeper is darker
        });
      }
    };
    await swim(k('FishCount', 15), fish, [36, 68], { dur: vary(c, [12, 30]), rest: [0, 5], y: () => rnd(-3.4, 4), z: () => rnd(-5, 1.5) }, { swim: -0.16 });
    await swim(k('TurtleCount', 1), ['turtle'], [140, 170], { dur: [32, 45], rest: [1, 8], y: () => rnd(-1.5, 3), z: () => rnd(-2, 0.5), bob: 0.6, pace: 0.5, lean: 0.14 }, { fps: 13 });
    await swim(k('SeahorseCount', 3), ['seahorse1'], [58, 80], { dur: [40, 60], rest: [0, 6], y: () => rnd(-2.5, 2), bob: 0.25, pace: 1.2 });
    jellyfish(S, k('JellyfishCount', 3));
    for (const [opt, names, px, walks] of [['CrabCount', ['crab1', 'crab2', 'crab3'], 34, 0.9], ['StarfishCount', ['starfish'], 44, 0], ['ShellCount', ['shell'], 44, 0]]) for (let i = 0; i < k(opt, 2); i++) {
      const m = await S.sprite(pick(names), { px: px * rnd(0.85, 1.25), foot: true, order: 5, pixel: walks > 0 }), x = rnd(-0.94, 0.94), o = rnd(9);
      S.update(t => m.position.set(x * S.hw + Math.sin(t * 0.25 + o) * walks, GROUND + S.px(3), 0.1));
    }
    S.points(S.n(60, 26), { shape: 'bubble', glow: 0.6, px: [5, 20], speed: [0.8, 2], sway: [0.05, 0.25], freq: [1.5, 3], colors: ['#cff4ff'], z: [-5, 3] });
    motes(S, S.n(90, 35), ['#bfeeff'], { px: [2, 5], speed: [-0.12, 0.05], alpha: 0.5 });
  }, c => (c('EnableSwimmersBehindCards', true) && c('EnableBackgroundBehindCards', true) ? 5 : FRONT)], // shortcut: one canvas is one layer, split it in two if someone needs the two options to differ
};
