// 3D geometry, centred on the origin and about one unit across.
import * as THREE from 'three';
import { TAU } from './core.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const curve = pts => new THREE.CatmullRomCurve3(pts.map(p => V(...p)));
const ring = n => Array.from({ length: n }, (_, i) => i * TAU / n);

export const lathe = (pts, seg = 28) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg);
export const at = (g, x, y, z = 0, rx = 0, ry = 0, rz = 0) =>
  g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1)));

/** Joins [geometry, colour] parts into one geometry with vertex colours. */
export const merge = parts => {
  const pos = [], nor = [], col = [];
  for (const [g0, c] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0, k = new THREE.Color(c);
    for (const v of g.attributes.position.array) pos.push(v);
    for (const v of g.attributes.normal.array) nor.push(v);
    for (let i = 0; i < g.attributes.position.count; i++) col.push(k.r, k.g, k.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
};

export const heart = low => {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5); s.bezierCurveTo(-0.75, 0, -0.5, 0.6, 0, 0.25); s.bezierCurveTo(0.5, 0.6, 0.75, 0, 0, -0.5);
  return new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelSize: 0.1, bevelThickness: 0.14, bevelSegments: low ? 2 : 6, curveSegments: low ? 8 : 18 }).center();
};

export const gift = () => {
  const gold = '#ffd98a', loop = s => at(new THREE.TorusGeometry(0.15, 0.045, 8, 16), s * 0.15, 0.56, 0, 0, 0.5, -s * 0.4);
  return merge([
    [new THREE.BoxGeometry(0.8, 0.66, 0.8), '#fff'], [at(new THREE.BoxGeometry(0.88, 0.16, 0.88), 0, 0.36), '#fff'],
    [new THREE.BoxGeometry(0.17, 0.9, 0.9), gold], [new THREE.BoxGeometry(0.9, 0.9, 0.17), gold], [loop(1), gold], [loop(-1), gold],
  ]);
};

export const bauble = () => merge([
  [new THREE.SphereGeometry(0.45, 28, 20), '#fff'], [at(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 14), 0, 0.48), '#ffcf5a'],
  [at(new THREE.TorusGeometry(0.07, 0.018, 6, 14), 0, 0.6), '#ffcf5a'],
]);

export const cane = () => new THREE.TubeGeometry(curve([[-0.15, -0.6], [-0.15, 0.2], [-0.08, 0.5], [0.12, 0.58], [0.28, 0.42], [0.28, 0.28]]), 40, 0.085, 12);

export const pretzel = low => new THREE.TubeGeometry(curve(
  [[-0.2, -0.3], [0.05, 0.02], [0.38, 0.3], [0.5, 0.05], [0.36, -0.3], [0, -0.5], [-0.36, -0.3], [-0.5, 0.05], [-0.38, 0.3], [-0.05, 0.02], [0.2, -0.3]]
    .map(([x, y], i) => [x, -y, (i - 5) * 0.012])), low ? 50 : 110, 0.095, low ? 8 : 14);

export const mug = () => merge([
  [new THREE.CylinderGeometry(0.34, 0.36, 0.8, 24), '#f0a010'], [at(new THREE.TorusGeometry(0.2, 0.05, 10, 20), 0.42, 0), '#ffe9b8'],
  [at(new THREE.SphereGeometry(0.26, 12, 10), 0, 0.42), '#fffdf2'],
  ...ring(6).map(a => [at(new THREE.SphereGeometry(0.17, 12, 10), Math.cos(a) * 0.22, 0.44, Math.sin(a) * 0.22), '#fffdf2']),
]);

export const balloon = () => merge([
  [lathe([[0, -0.52], [0.06, -0.5], [0.16, -0.4], [0.33, -0.15], [0.41, 0.1], [0.39, 0.3], [0.28, 0.47], [0.13, 0.55], [0, 0.57]].reduce((o, p, i, a) => {
    if (i) for (let k = 1; k <= 4; k++) o.push([a[i - 1][0] + (p[0] - a[i - 1][0]) * k / 4, a[i - 1][1] + (p[1] - a[i - 1][1]) * k / 4]); else o.push(p);
    return o;
  }, []).map(([x, y]) => { // snap to a smooth balloon profile
    const u = (y + 0.52) / 1.09; return [0.41 * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, Math.max(0, u)), 0.78)), 0.85) || 0, y];
  }), 36), '#fff'],
  [at(new THREE.ConeGeometry(0.06, 0.1, 12), 0, -0.55), '#fff'],
  [new THREE.TubeGeometry(curve([[0, -0.58], [0.05, -0.8], [-0.05, -1.05], [0.04, -1.3], [0, -1.5]]), 24, 0.008, 5), '#ddd'],
]);

export const coin = () => {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.1 : 0.24, a = i * TAU / 10 + TAU / 4; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  return merge([
    [at(new THREE.CylinderGeometry(0.46, 0.46, 0.07, 40), 0, 0, 0, TAU / 4), '#e8e8e8'], [new THREE.TorusGeometry(0.45, 0.05, 10, 40), '#fff'],
    [at(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }), 0, 0, -0.06), '#fff'],
  ]);
};

/** Pure white vertices are the glass; the theme makes those glow. */
export const lantern = () => {
  const brass = '#d9a441';
  return merge([
    [lathe([[0, 0.5], [0.06, 0.46], [0.2, 0.3], [0.26, 0.26]], 6), brass], [lathe([[0.24, -0.3], [0.34, 0], [0.24, 0.26]], 6), '#fff'],
    [lathe([[0, -0.5], [0.12, -0.42], [0.28, -0.36], [0.25, -0.3]], 6), brass], [at(new THREE.TorusGeometry(0.07, 0.018, 6, 14), 0, 0.56), brass],
    ...ring(6).flatMap(a => [1, -1].map(s => [at(new THREE.CylinderGeometry(0.014, 0.014, 0.3, 5), Math.sin(a) * 0.3, s * 0.135 - 0.02, Math.cos(a) * 0.3), brass])),
  ]);
};

export const pumpkin = low => {
  const g = new THREE.SphereGeometry(0.45, low ? 30 : 60, low ? 14 : 26), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1.1 * (1 - 0.11 * Math.pow(Math.abs(Math.sin(Math.atan2(z, x) * 5)), 0.6) * Math.cos(y * 1.6));
    p.setXYZ(i, x * k, y * 0.86 - 0.1 * Math.exp(-Math.hypot(x, z) * 14) * Math.sign(y), z * k);
  }
  g.computeVertexNormals();
  return merge([[g, '#f07a14'], [at(new THREE.CylinderGeometry(0.035, 0.07, 0.2, 7), 0.02, 0.44, 0, 0, 0, -0.25), '#4f7a2a']]);
};

/** Cuts a glowing jack-o'-lantern face into the front of the pumpkin. */
export const PUMPKIN_FACE = {
  emissive: `{ vec2 q=vObj.xy; float f=0.; if(vObj.z>0.){
    vec2 e=vec2(abs(q.x)-.17,q.y-.06); f=step(abs(e.x)*1.5+e.y,.1)*step(0.,e.y);
    vec2 n=vec2(abs(q.x),q.y+.06); f=max(f,step(n.x*1.6+n.y,.06)*step(0.,n.y));
    float m=q.y+.19-q.x*q.x*1.1; float teeth=step(.5,fract(q.x*6.+.25))*.04; f=max(f,step(abs(m),.055-teeth)*step(abs(q.x),.28)); }
    diffuseColor.rgb*=1.-f; totalEmissiveRadiance+=f*vec3(3.,1.5,.22)*(.85+.15*sin(uTime*9.+vObj.x*3.)); }`,
};

export const egg = () => lathe([[0, -0.5], [0.16, -0.47], [0.31, -0.33], [0.38, -0.12], [0.34, 0.14], [0.22, 0.36], [0.1, 0.47], [0, 0.5]], 32);

export const streamer = low => {
  const g = new THREE.TubeGeometry(curve(Array.from({ length: 40 }, (_, i) => [Math.cos(i * 0.75) * 0.22, i * 0.05 - 1, Math.sin(i * 0.75) * 0.22])), low ? 90 : 180, 0.035, 5);
  return g.scale(1, 0.8, 1);
};

/** An original little fighter, nose along +x. */
export const fighter = () => merge([
  [at(new THREE.ConeGeometry(0.13, 1, 10), 0, 0, 0, 0, 0, -TAU / 4), '#b9bec8'], [at(new THREE.BoxGeometry(0.4, 0.14, 0.2), -0.35, 0), '#3a3f4a'],
  ...[0.35, -0.35, Math.PI + 0.35, Math.PI - 0.35].flatMap(a => [
    [at(new THREE.BoxGeometry(0.22, 0.03, 0.62), -0.38, Math.sin(a) * 0.33, Math.cos(a) * 0.33, -a), '#b9bec8'],
    [at(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), -0.2, Math.sin(a) * 0.62, Math.cos(a) * 0.62, 0, 0, TAU / 4), '#d04a2a'],
  ]),
]);
