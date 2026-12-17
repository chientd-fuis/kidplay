// KidPlay 3D character builder (three.js). Procedural, tiny, no model files to download.
// Usage (plain three):   const g = buildCharacter('apple', { expr: 'happy' }); scene.add(g);
// Usage (React Three Fiber): <primitive object={useMemo(() => buildCharacter('cat'), [])} />
// Numbers/letters need the font: await loadGlyphFont(urlOfTtf) once, then buildCharacter('A').
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { TTFLoader } from 'three/addons/loaders/TTFLoader.js';
import { Font } from 'three/addons/loaders/FontLoader.js';
import { pose, apply3D } from './kidplay-anim.js';
export { ANIMATIONS, pose, apply2D, apply3D, Animator2D } from './kidplay-anim.js';

export const EXPRESSIONS = ['smile', 'happy', 'wow', 'wink'];
const OUTLINE = 0x3b2a20;

// ---------------------------------------------------------------- materials
let gradientMap = null;
function gradient() {
  if (gradientMap) return gradientMap;
  const data = new Uint8Array([90, 170, 255]);
  gradientMap = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
  gradientMap.minFilter = gradientMap.magFilter = THREE.NearestFilter;
  gradientMap.needsUpdate = true;
  return gradientMap;
}
const matCache = new Map();
export function toon(color) {
  const key = 't' + color;
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshToonMaterial({ color, gradientMap: gradient() }));
  return matCache.get(key);
}
function flat(color) {
  const key = 'b' + color;
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshBasicMaterial({ color }));
  return matCache.get(key);
}
const outlineMat = (() => {
  const m = new THREE.MeshBasicMaterial({ color: OUTLINE, side: THREE.BackSide });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.035;');
  };
  return m;
})();

function mesh(geo, color, { outline = true, basic = false } = {}) {
  const m = new THREE.Mesh(geo, basic ? flat(color) : toon(color));
  m.castShadow = true;
  if (outline) {
    const o = new THREE.Mesh(geo, outlineMat);
    o.userData.outline = true;
    m.add(o);
  }
  return m;
}
function place(obj, p, s, r) {
  if (Array.isArray(p)) obj.position.set(...p);
  if (typeof s === 'number') obj.scale.setScalar(s); else if (Array.isArray(s)) obj.scale.set(...s);
  if (Array.isArray(r)) obj.rotation.set(...r);
  return obj;
}
const SPH = new THREE.SphereGeometry(1, 40, 28);
const SPH_LO = new THREE.SphereGeometry(1, 20, 14);
const sphere = (color, p, s, r, o) => place(mesh(SPH, color, o), p, s, r);
const cyl = (color, rt, rb, h, p, r, o, seg = 28) => place(mesh(new THREE.CylinderGeometry(rt, rb, h, seg), color, o), p, 1, r);
const cone = (color, rad, h, p, r, o) => place(mesh(new THREE.ConeGeometry(rad, h, 24), color, o), p, 1, r);
const box = (color, w, h, d, rad, p, r, o) => place(mesh(new RoundedBoxGeometry(w, h, d, 4, rad), color, o), p, 1, r);
const torus = (color, R, t, arc, p, r, o) => place(mesh(new THREE.TorusGeometry(R, t, 14, 40, arc), color, o), p, 1, r);
const tube = (color, pts, rad, o) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(...v))), 48, rad, 16, false), color, o);
const lathe = (color, prof, p, s, o) => place(mesh(new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 48), color, o), p, s);
function leaf(color = 0x4ade80, p = [0, 1.05, 0], r = [0, 0, -0.6], s = 1) {
  return sphere(color, p, [0.34 * s, 0.07 * s, 0.17 * s], r);
}
function fib(n, i) { // even points on a sphere
  const y = 1 - (i / (n - 1)) * 2, rr = Math.sqrt(1 - y * y), th = i * 2.39996;
  return [Math.cos(th) * rr, y, Math.sin(th) * rr];
}

// ---------------------------------------------------------------- face
export function buildFace(expr = 'smile', { s = 1, mouth = true, blush = true, eyes = null, eyeWhite = false } = {}) {
  const g = new THREE.Group();
  g.name = 'face';
  const ex = eyes || [[-0.24, 0.06], [0.24, 0.06]];
  const openEye = (x, y, big) => {
    const e = new THREE.Group();
    if (eyeWhite) e.add(sphere(0xffffff, [0, 0, -0.02], [0.13, 0.15, 0.05]));
    e.add(sphere(0x2a1d16, [0, 0, 0], big ? [0.09, 0.115, 0.06] : [0.075, 0.095, 0.05], [0, 0, 0], { outline: false, basic: true }));
    e.add(sphere(0xffffff, [0.03, 0.04, 0.05], 0.028, [0, 0, 0], { outline: false, basic: true }));
    return place(e, [x, y, 0]);
  };
  const closedEye = (x, y) => torus(0x2a1d16, 0.08, 0.018, Math.PI, [x, y - 0.02, 0.02], [0, 0, 0], { outline: false, basic: true });
  const [[lx, ly], [rx, ry]] = ex;
  if (expr === 'happy') g.add(closedEye(lx, ly), closedEye(rx, ry));
  else if (expr === 'wink') g.add(openEye(lx, ly), closedEye(rx, ry));
  else g.add(openEye(lx, ly, expr === 'wow'), openEye(rx, ry, expr === 'wow'));
  if (blush) for (const sx of [-1, 1]) g.add(sphere(0xff8fa3, [sx * 0.4, -0.1, -0.01], [0.1, 0.06, 0.02], [0, 0, 0], { outline: false, basic: true }));
  if (mouth) {
    if (expr === 'wow') g.add(sphere(0x8b2f2f, [0, -0.2, 0], [0.07, 0.09, 0.03], [0, 0, 0], { outline: false, basic: true }));
    else if (expr === 'happy') {
      g.add(place(mesh(new THREE.CircleGeometry(0.13, 24, Math.PI, Math.PI), 0x8b2f2f, { outline: false, basic: true }), [0, -0.13, 0.01]));
      g.add(sphere(0xff7b8a, [0, -0.22, 0.015], [0.06, 0.03, 0.01], [0, 0, 0], { outline: false, basic: true }));
    } else g.add(torus(0x2a1d16, 0.1, 0.016, Math.PI, [0, -0.1, 0.02], [0, 0, Math.PI], { outline: false, basic: true }));
  }
  g.scale.setScalar(s);
  return g;
}

// ---------------------------------------------------------------- limbs
// Limbs are built as pivots so animations can rotate them: rig.armL/armR at the shoulders, rig.legL/legR at the hips.
function limbs(g, expr, { shoulders, hips, color, glove = 0xffffff, shoe = 0xffffff, legLen = 0.45 }, rig = {}) {
  const arm = (x, y, side, up) => {
    const a = new THREE.Group();
    const len = 0.5;
    a.add(cyl(color, 0.06, 0.06, len, [0, -len / 2, 0], [0, 0, 0], { outline: true }, 12));
    a.add(sphere(glove, [0, -len - 0.05, 0], 0.12));
    a.position.set(x, y, 0);
    a.rotation.z = side * (up ? 2.4 : 0.6);
    a.userData.side = side;
    return a;
  };
  if (shoulders) {
    const [[xl, yl], [xr, yr]] = shoulders;
    const pose = { smile: [false, true], happy: [true, true], wow: [false, false], wink: [false, true] }[expr];
    const L = arm(xl, yl, -1, pose[0]), R = arm(xr, yr, 1, pose[1]);
    if (expr === 'wow') { L.rotation.z = -1.3; R.rotation.z = 1.3; }
    L.userData.baseZ = L.rotation.z; R.userData.baseZ = R.rotation.z;
    g.add(L, R);
    rig.armL = L; rig.armR = R;
  }
  if (hips) {
    hips.forEach(([x, y], i) => {
      const p = new THREE.Group();
      p.position.set(x, y, 0);
      p.add(cyl(color, 0.065, 0.065, legLen, [0, -legLen / 2, 0], [0, 0, 0], {}, 12));
      p.add(sphere(shoe, [Math.sign(x) * 0.04, -legLen - 0.02, 0.06], [0.16, 0.09, 0.2]));
      g.add(p);
      rig[i ? 'legR' : 'legL'] = p;
    });
  }
  return rig;
}

// ---------------------------------------------------------------- characters
// Each builder returns { parts:[Object3D], face:{pos:[x,y,z], ...faceOpts}, limbs:{...} }
const C = {};
const def = (id, cat, vi, en, color, fn) => { C[id] = { id, category: cat, name: { vi, en }, color, fn }; };
const stem = (p = [0, 1.0, 0], h = 0.3) => cyl(0x8b5a2b, 0.05, 0.06, h, p, [0, 0, -0.2]);
const STD = (color, extra = {}) => ({ shoulders: [[-0.95, -0.1], [0.95, -0.1]], hips: [[-0.32, -0.9], [0.32, -0.9]], color, ...extra });

// fruits
def('apple', 'fruits', 'Táo', 'Apple', 0xef4444, () => ({
  parts: [sphere(0xef4444, [0, 0, 0], [1.05, 0.95, 1]), stem([0.05, 1.0, 0]), leaf(0x4ade80, [0.28, 1.08, 0], [0, 0, 0.5])],
  face: { pos: [0, -0.05, 0.98] }, limbs: STD(0xb91c1c),
}));
def('orange', 'fruits', 'Cam', 'Orange', 0xfb923c, () => ({
  parts: [sphere(0xfb923c), stem([0, 1.0, 0], 0.2), leaf(0x4ade80, [0.22, 1.02, 0], [0, 0, 0.4])],
  face: { pos: [0, -0.05, 0.99] }, limbs: STD(0xc2410c),
}));
def('banana', 'fruits', 'Chuối', 'Banana', 0xfde047, () => {
  const pts = [[-0.55, 1.2, 0], [-0.75, 0.3, 0.1], [-0.5, -0.5, 0.2], [0.2, -0.9, 0.2], [0.95, -0.75, 0]];
  return {
    parts: [tube(0xfde047, pts, 0.42), sphere(0x5b3a1a, [-0.55, 1.25, 0], 0.12), sphere(0x5b3a1a, [0.98, -0.74, 0], 0.12)],
    face: { pos: [-0.62, 0.05, 0.5], s: 0.75 }, limbs: { shoulders: [[-1.05, 0.0], [-0.2, -0.3]], hips: [[-0.1, -1.2], [0.45, -1.2]], color: 0xca8a04, legLen: 0.3 },
  };
});
def('strawberry', 'fruits', 'Dâu tây', 'Strawberry', 0xf43f5e, () => {
  const prof = [[0, -1.05], [0.35, -0.9], [0.75, -0.4], [0.98, 0.25], [0.9, 0.7], [0.5, 0.92], [0, 0.95]];
  const parts = [lathe(0xf43f5e, prof)];
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39996, y = -0.75 + (i / 26) * 1.4, r = y < 0 ? 0.55 + (y + 0.75) * 0.55 : 0.95 - y * 0.25;
    if (Math.cos(a) > -0.2 && Math.abs(Math.sin(a)) < 0.95 && Math.abs(y - 0.0) > 0.18 || i % 3 === 0)
      parts.push(sphere(0xfde68a, [Math.sin(a) * r, y, Math.cos(a) * r], 0.04, [0, 0, 0], { outline: false }));
  }
  for (let i = 0; i < 5; i++) parts.push(place(cone(0x22c55e, 0.14, 0.55), [Math.sin(i * 1.26) * 0.25, 0.98, Math.cos(i * 1.26) * 0.25], 1, [Math.cos(i * 1.26) * 1.3, 0, -Math.sin(i * 1.26) * 1.3]));
  parts.push(stem([0, 1.1, 0], 0.25));
  return { parts, face: { pos: [0, 0.05, 0.97] }, limbs: STD(0xbe123c, { hips: [[-0.25, -0.85], [0.25, -0.85]] }) };
});
def('watermelon', 'fruits', 'Dưa hấu', 'Watermelon', 0x22c55e, () => {
  const sh = new THREE.Shape(); sh.moveTo(-1.25, 0.45); sh.absarc(0, 0.45, 1.25, Math.PI, 2 * Math.PI, false); sh.lineTo(-1.25, 0.45);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, curveSegments: 32 });
  geo.translate(0, 0, -0.25);
  const m = new THREE.Mesh(geo, [toon(0xfb7185), toon(0x22c55e)]);
  const o = new THREE.Mesh(geo, outlineMat); o.userData.outline = true; m.add(o);
  const seeds = [[-0.55, 0.05], [0.55, 0.05], [-0.3, -0.35], [0.3, -0.35], [0, -0.55]].map(([x, y]) => sphere(0x3b2a20, [x, y, 0.3], [0.05, 0.08, 0.02], [0, 0, x * 0.4], { outline: false }));
  return { parts: [m, ...seeds], face: { pos: [0, 0.1, 0.3], s: 0.95 }, limbs: { shoulders: [[-1.1, 0.25], [1.1, 0.25]], hips: [[-0.3, -0.75], [0.3, -0.75]], color: 0x15803d } };
});
def('pineapple', 'fruits', 'Dứa', 'Pineapple', 0xfacc15, () => {
  const parts = [sphere(0xfacc15, [0, 0, 0], [0.85, 1.05, 0.85])];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    parts.push(place(cone(0x22c55e, 0.13, 0.75 + (i % 2) * 0.2), [Math.sin(a) * 0.12, 1.3, Math.cos(a) * 0.12], 1, [Math.cos(a) * 0.45, 0, -Math.sin(a) * 0.45]));
  }
  for (let i = 0; i < 30; i++) { const [x, y, z] = fib(30, i); if (z > -0.2 && Math.abs(y) < 0.85) parts.push(sphere(0xca8a04, [x * 0.86, y * 1.05, z * 0.86], 0.035, [0, 0, 0], { outline: false })); }
  return { parts, face: { pos: [0, -0.05, 0.84] }, limbs: STD(0xa16207, { shoulders: [[-0.8, -0.1], [0.8, -0.1]], hips: [[-0.28, -0.95], [0.28, -0.95]] }) };
});
def('durian', 'fruits', 'Sầu riêng', 'Durian', 0x84cc16, () => {
  const parts = [sphere(0x84cc16)];
  for (let i = 0; i < 60; i++) { const [x, y, z] = fib(60, i); const sp = cone(0x84cc16, 0.12, 0.3, [x * 1.0, y * 1.0, z * 1.0]); sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, y, z)); if (!(z > 0.55 && Math.abs(y) < 0.6)) parts.push(sp); }
  parts.push(sphere(0xfcd34d, [0, -0.02, 0.62], [0.72, 0.68, 0.45]));
  parts.push(stem([0, 1.15, 0], 0.3));
  return { parts, face: { pos: [0, -0.02, 1.02] }, limbs: STD(0x65a30d, { shoulders: [[-1.05, -0.15], [1.05, -0.15]], hips: [[-0.32, -0.98], [0.32, -0.98]] }) };
});
def('pear', 'fruits', 'Lê', 'Pear', 0xa3e635, () => ({
  parts: [lathe(0xa3e635, [[0, -0.95], [0.6, -0.88], [0.95, -0.5], [0.9, -0.05], [0.55, 0.35], [0.42, 0.75], [0.25, 0.98], [0, 1.0]]), stem([0, 1.08, 0], 0.25), leaf(0x4ade80, [0.25, 1.1, 0], [0, 0, 0.5], 0.8)],
  face: { pos: [0, -0.3, 0.9] }, limbs: STD(0x4d7c0f, { shoulders: [[-0.9, -0.35], [0.9, -0.35]], hips: [[-0.3, -0.88], [0.3, -0.88]] }),
}));
def('lemon', 'fruits', 'Chanh vàng', 'Lemon', 0xfde047, () => ({
  parts: [sphere(0xfde047, [0, 0, 0], [1.15, 0.88, 0.88]), sphere(0xfde047, [-1.15, 0, 0], [0.16, 0.12, 0.12]), sphere(0xfde047, [1.15, 0, 0], [0.16, 0.12, 0.12]), leaf(0x4ade80, [0.1, 0.9, 0], [0, 0, 0.3], 0.8)],
  face: { pos: [0, -0.02, 0.87] }, limbs: STD(0xca8a04, { shoulders: [[-0.9, -0.3], [0.9, -0.3]], hips: [[-0.3, -0.8], [0.3, -0.8]] }),
}));
def('grape', 'fruits', 'Nho', 'Grape', 0xa855f7, () => {
  const parts = [sphere(0xa855f7, [0, -0.05, 0.25], 0.85)];
  for (const [x, y] of [[-0.75, 0.45], [0.75, 0.45], [-0.95, -0.25], [0.95, -0.25], [-0.35, 0.95], [0.35, 0.95], [0, 0.6]]) parts.push(sphere(0x9333ea, [x, y, -0.3], 0.45));
  parts.push(stem([0, 1.45, -0.2], 0.3), leaf(0x4ade80, [0.3, 1.5, -0.2], [0, 0, 0.4]));
  return { parts, face: { pos: [0, -0.05, 1.08] }, limbs: STD(0x6b21a8, { shoulders: [[-0.8, -0.3], [0.8, -0.3]], hips: [[-0.3, -0.82], [0.3, -0.82]] }) };
});

// animals
const head = (color) => sphere(color, [0, 0, 0], 1);
const muzzle = (color, y = -0.3) => sphere(color, [0, y, 0.82], [0.42, 0.3, 0.25]);
const noseB = (y = -0.18, color = 0x3b2a20) => sphere(color, [0, y, 1.02], [0.1, 0.07, 0.06]);
def('cat', 'animals', 'Mèo', 'Cat', 0xfdba74, () => ({
  parts: [head(0xfdba74), cone(0xfdba74, 0.28, 0.5, [-0.58, 0.85, 0], [0, 0, 0.45]), cone(0xfdba74, 0.28, 0.5, [0.58, 0.85, 0], [0, 0, -0.45]),
    cone(0xfda4af, 0.15, 0.3, [-0.56, 0.82, 0.12], [0, 0, 0.45], { outline: false }), cone(0xfda4af, 0.15, 0.3, [0.56, 0.82, 0.12], [0, 0, -0.45], { outline: false }),
    noseB(-0.17, 0xfb7185)],
  face: { pos: [0, 0.02, 0.98] }, limbs: STD(0xea8a3e),
}));
def('dog', 'animals', 'Chó', 'Dog', 0xe0b07c, () => ({
  parts: [head(0xe0b07c), sphere(0x92400e, [-0.92, 0.1, 0], [0.28, 0.55, 0.2], [0, 0, 0.35]), sphere(0x92400e, [0.92, 0.1, 0], [0.28, 0.55, 0.2], [0, 0, -0.35]), muzzle(0xfff7ed), noseB(-0.17)],
  face: { pos: [0, 0.1, 0.96] }, limbs: STD(0x92400e),
}));
def('bunny', 'animals', 'Thỏ', 'Bunny', 0xf5f5f4, () => ({
  parts: [head(0xf5f5f4), sphere(0xf5f5f4, [-0.35, 1.35, 0], [0.22, 0.6, 0.16], [0, 0, 0.15]), sphere(0xf5f5f4, [0.35, 1.35, 0], [0.22, 0.6, 0.16], [0, 0, -0.15]),
    sphere(0xfda4af, [-0.35, 1.35, 0.1], [0.11, 0.42, 0.08], [0, 0, 0.15], { outline: false }), sphere(0xfda4af, [0.35, 1.35, 0.1], [0.11, 0.42, 0.08], [0, 0, -0.15], { outline: false }), noseB(-0.15, 0xfb7185)],
  face: { pos: [0, 0.0, 0.98] }, limbs: STD(0xd6d3d1),
}));
def('bear', 'animals', 'Gấu', 'Bear', 0xb7793f, () => ({
  parts: [head(0xb7793f), sphere(0xb7793f, [-0.7, 0.75, 0], 0.32), sphere(0xb7793f, [0.7, 0.75, 0], 0.32), muzzle(0xe8c39e), noseB(-0.17)],
  face: { pos: [0, 0.1, 0.96] }, limbs: STD(0x7c4a1e),
}));
def('pig', 'animals', 'Heo', 'Pig', 0xf9a8d4, () => ({
  parts: [head(0xf9a8d4), cone(0xf9a8d4, 0.25, 0.4, [-0.6, 0.85, 0], [0, 0, 0.5]), cone(0xf9a8d4, 0.25, 0.4, [0.6, 0.85, 0], [0, 0, -0.5]),
    cyl(0xf472b6, 0.28, 0.28, 0.2, [0, -0.25, 0.95], [Math.PI / 2, 0, 0]), sphere(0x3b2a20, [-0.1, -0.25, 1.06], [0.05, 0.08, 0.02], 0, { outline: false }), sphere(0x3b2a20, [0.1, -0.25, 1.06], [0.05, 0.08, 0.02], 0, { outline: false })],
  face: { pos: [0, 0.15, 0.96], mouth: false }, limbs: STD(0xec4899),
}));
def('chick', 'animals', 'Gà con', 'Chick', 0xfde047, () => ({
  parts: [head(0xfde047), cone(0xfb923c, 0.14, 0.28, [0, -0.18, 1.05], [Math.PI / 2, 0, 0]), sphere(0xfde047, [-0.08, 1.05, 0], [0.08, 0.22, 0.08], [0, 0, 0.3]), sphere(0xfde047, [0.08, 1.08, 0], [0.08, 0.25, 0.08], [0, 0, -0.3])],
  face: { pos: [0, 0.05, 0.98], mouth: false }, limbs: STD(0xf97316, { shoe: 0xfb923c }),
}));
def('frog', 'animals', 'Ếch', 'Frog', 0x4ade80, () => ({
  parts: [sphere(0x4ade80, [0, 0, 0], [1.15, 0.88, 0.95]), sphere(0x4ade80, [-0.45, 0.78, 0.25], 0.33), sphere(0x4ade80, [0.45, 0.78, 0.25], 0.33), sphere(0xbbf7d0, [0, -0.35, 0.65], [0.6, 0.35, 0.3], 0, { outline: false })],
  face: { pos: [0, 0, 0.9], eyes: [[-0.45, 0.8], [0.45, 0.8]], eyeWhite: true, eyeZ: -0.32 }, limbs: STD(0x16a34a, { shoulders: [[-1.05, -0.2], [1.05, -0.2]], hips: [[-0.35, -0.8], [0.35, -0.8]] }),
}));
def('panda', 'animals', 'Gấu trúc', 'Panda', 0xffffff, () => ({
  parts: [head(0xffffff), sphere(0x1f2937, [-0.7, 0.75, 0], 0.3), sphere(0x1f2937, [0.7, 0.75, 0], 0.3), sphere(0x1f2937, [-0.27, 0.08, 0.92], [0.2, 0.25, 0.1], [0, 0, 0.5], { outline: false }), sphere(0x1f2937, [0.27, 0.08, 0.92], [0.2, 0.25, 0.1], [0, 0, -0.5], { outline: false }), noseB(-0.17)],
  face: { pos: [0, 0.02, 1.0], eyeWhite: true }, limbs: STD(0x1f2937),
}));
def('fox', 'animals', 'Cáo', 'Fox', 0xf97316, () => ({
  parts: [head(0xf97316), cone(0xf97316, 0.3, 0.65, [-0.6, 0.9, 0], [0, 0, 0.45]), cone(0xf97316, 0.3, 0.65, [0.6, 0.9, 0], [0, 0, -0.45]), sphere(0xfff7ed, [0, -0.4, 0.55], [0.75, 0.5, 0.5], 0, { outline: false }), noseB(-0.28)],
  face: { pos: [0, 0.05, 0.97] }, limbs: STD(0xc2410c),
}));
def('lion', 'animals', 'Sư tử', 'Lion', 0xfbbf24, () => {
  const parts = [head(0xfbbf24), muzzle(0xfef3c7), noseB(-0.17)];
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; parts.push(sphere(0xb45309, [Math.cos(a) * 1.0, Math.sin(a) * 1.0, -0.25], 0.35)); }
  return { parts, face: { pos: [0, 0.1, 0.96] }, limbs: STD(0xb45309, { shoulders: [[-1.15, -0.2], [1.15, -0.2]] }) };
});

// objects
def('mug', 'objects', 'Cốc', 'Mug', 0x60a5fa, () => ({
  parts: [cyl(0x60a5fa, 0.9, 0.82, 1.7, [0, 0, 0]), cyl(0x93c5fd, 0.8, 0.8, 0.04, [0, 0.85, 0], 0, { outline: false }), torus(0x60a5fa, 0.42, 0.11, Math.PI * 2, [0.95, 0.05, 0], [0, 0, 0])],
  face: { pos: [0, -0.05, 0.89] }, limbs: STD(0x1d4ed8, { shoulders: [[-0.85, -0.1], [0.85, -0.1]], hips: [[-0.3, -0.85], [0.3, -0.85]] }),
}));
def('book', 'objects', 'Sách', 'Book', 0xf87171, () => ({
  parts: [box(0xf87171, 1.8, 2.1, 0.45, 0.06, [0, 0, 0]), box(0xffffff, 0.12, 1.95, 0.38, 0.03, [0.92, 0, 0]), box(0xdc2626, 0.14, 2.12, 0.47, 0.05, [-0.85, 0, 0])],
  face: { pos: [0.05, 0.0, 0.24] }, limbs: STD(0xb91c1c, { shoulders: [[-0.92, -0.1], [0.92, -0.1]], hips: [[-0.35, -1.04], [0.35, -1.04]] }),
}));
def('pencil', 'objects', 'Bút chì', 'Pencil', 0xfacc15, () => ({
  parts: [cyl(0xfacc15, 0.5, 0.5, 1.7, [0, 0.1, 0], 0, {}, 6), cyl(0xcbd5e1, 0.52, 0.52, 0.25, [0, 1.05, 0]), cyl(0xf9a8d4, 0.5, 0.5, 0.35, [0, 1.35, 0]), cone(0xfcd9a8, 0.5, 0.75, [0, -1.12, 0], [Math.PI, 0, 0]), cone(0x3b2a20, 0.16, 0.25, [0, -1.37, 0], [Math.PI, 0, 0])],
  face: { pos: [0, 0.3, 0.47], s: 0.8 }, limbs: { shoulders: [[-0.5, 0.0], [0.5, 0.0]], color: 0xca8a04 },
}));
def('clock', 'objects', 'Đồng hồ', 'Clock', 0xef4444, () => ({
  parts: [cyl(0xef4444, 1, 1, 0.6, [0, 0, 0], [Math.PI / 2, 0, 0], {}, 40), cyl(0xffffff, 0.8, 0.8, 0.05, [0, 0, 0.31], [Math.PI / 2, 0, 0], { outline: false }, 40),
    sphere(0xef4444, [-0.6, 0.85, 0], 0.32), sphere(0xef4444, [0.6, 0.85, 0], 0.32), sphere(0xfacc15, [0, 1.15, 0], 0.1)],
  face: { pos: [0, 0, 0.34] }, limbs: STD(0x991b1b),
}));
def('backpack', 'objects', 'Ba lô', 'Backpack', 0x22c55e, () => ({
  parts: [box(0x22c55e, 1.7, 2.0, 0.9, 0.3, [0, 0, 0]), box(0x4ade80, 1.2, 0.6, 0.3, 0.12, [0, -0.55, 0.48]), torus(0x16a34a, 0.3, 0.07, Math.PI, [0, 1.0, 0], [0, 0, 0])],
  face: { pos: [0, 0.25, 0.46] }, limbs: STD(0x15803d, { shoulders: [[-0.85, 0.1], [0.85, 0.1]], hips: [[-0.35, -1.0], [0.35, -1.0]] }),
}));
def('ball', 'objects', 'Bóng', 'Ball', 0xffffff, () => {
  const geo = new THREE.SphereGeometry(1, 48, 32);
  const cols = [0xef4444, 0xfacc15, 0x3b82f6, 0x22c55e, 0xef4444, 0xfacc15].map((c) => new THREE.Color(c));
  const pos = geo.attributes.position, colors = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const k = Math.floor(((Math.atan2(x, z) + Math.PI) / (Math.PI * 2)) * 6) % 6;
    const c = Math.abs(y) > 0.92 ? new THREE.Color(0xffffff) : cols[k];
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: gradient() }));
  const o = new THREE.Mesh(geo, outlineMat); o.userData.outline = true; m.add(o);
  return { parts: [m, sphere(0xffffff, [0, 0, 0.72], [0.55, 0.55, 0.32], 0, { outline: false })], face: { pos: [0, 0, 1.0] }, limbs: STD(0x1d4ed8) };
});
def('milk', 'objects', 'Hộp sữa', 'Milk carton', 0xffffff, () => {
  const sh = new THREE.Shape(); sh.moveTo(-0.8, 0); sh.lineTo(0.8, 0); sh.lineTo(0, 0.6); sh.lineTo(-0.8, 0);
  const roof = new THREE.ExtrudeGeometry(sh, { depth: 1.4, bevelEnabled: false }); roof.translate(0, 0.95, -0.7);
  return {
    parts: [box(0xffffff, 1.6, 1.9, 1.4, 0.06, [0, 0, 0]), box(0x38bdf8, 1.62, 0.55, 1.42, 0.06, [0, -0.7, 0]), mesh(roof, 0xe0f2fe), box(0xffffff, 0.5, 0.18, 1.0, 0.03, [0, 1.62, 0])],
    face: { pos: [0, 0.2, 0.71] }, limbs: STD(0x0284c7, { shoulders: [[-0.8, 0.0], [0.8, 0.0]], hips: [[-0.35, -0.95], [0.35, -0.95]] }),
  };
});
def('umbrella', 'objects', 'Ô', 'Umbrella', 0xa855f7, () => ({
  parts: [place(mesh(new THREE.SphereGeometry(1.4, 12, 16, 0, Math.PI * 2, 0, Math.PI / 2), 0xa855f7), [0, -0.1, 0], [1, 0.75, 1]),
    tube(0x8b5a2b, [[0, -0.1, 0], [0, -1.4, 0], [-0.1, -1.7, 0], [-0.35, -1.6, 0]], 0.06), cyl(0x3b2a20, 0.04, 0.04, 0.3, [0, 1.0, 0])],
  face: { pos: [0, 0.45, 0.95], s: 0.9 }, limbs: { shoulders: [[-1.3, 0.0], [1.3, 0.0]], color: 0x7e22ce },
}));

// heroes (original KidPlay heroes)
function emblemShape(kind) {
  const s = new THREE.Shape();
  if (kind === 'star') { for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.09 : 0.2, a = -Math.PI / 2 + (i * Math.PI) / 5; i ? s.lineTo(Math.cos(a) * r, -Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, -Math.sin(a) * r); } }
  else if (kind === 'bolt') { [[0.05, 0.22], [-0.12, -0.02], [0.0, -0.02], [-0.06, -0.22], [0.13, 0.04], [0.01, 0.04]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); }
  else if (kind === 'drop') { s.moveTo(0, 0.2); s.bezierCurveTo(0.05, 0.1, 0.16, 0.0, 0.16, -0.07); s.absarc(0, -0.07, 0.16, 0, Math.PI, true); s.bezierCurveTo(-0.16, 0.0, -0.05, 0.1, 0, 0.2); }
  else if (kind === 'moon') { s.absarc(0, 0, 0.18, Math.PI * 0.35, Math.PI * 1.65, false); s.absarc(0.08, 0, 0.14, Math.PI * 1.55, Math.PI * 0.45, true); }
  else if (kind === 'leaf') { s.moveTo(-0.16, -0.16); s.bezierCurveTo(-0.16, 0.12, 0.08, 0.2, 0.18, 0.18); s.bezierCurveTo(0.2, 0.0, 0.05, -0.2, -0.16, -0.16); }
  else { s.moveTo(0, -0.2); s.bezierCurveTo(-0.18, -0.2, -0.2, 0.0, -0.08, 0.1); s.bezierCurveTo(-0.06, 0.0, 0.0, 0.0, -0.02, 0.06); s.bezierCurveTo(0.0, 0.16, 0.06, 0.2, 0.1, 0.22); s.bezierCurveTo(0.08, 0.1, 0.2, 0.04, 0.16, -0.08); s.bezierCurveTo(0.14, -0.16, 0.08, -0.2, 0, -0.2); }
  return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false });
}
function hero(id, vi, en, suit, cape, mask, hair, emblem, ecol, style) {
  def(id, 'heroes', vi, en, suit, () => {
    const skin = 0xfcd9b6;
    const capeGeo = new THREE.CylinderGeometry(0.55, 0.95, 1.5, 24, 1, true, Math.PI * 0.6, Math.PI * 0.8);
    const parts = [
      sphere(skin, [0, 0.75, 0], 0.72),
      place(mesh(new THREE.SphereGeometry(0.76, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.45), hair), [0, 0.8, -0.02], 1, [-0.25, 0, 0]),
      cyl(mask, 0.74, 0.74, 0.2, [0, 0.82, 0], 0, {}, 40),
      box(suit, 0.95, 1.05, 0.7, 0.3, [0, -0.35, 0]),
      cyl(ecol, 0.52, 0.52, 0.1, [0, -0.62, 0], 0, {}, 32),
      place(mesh(capeGeo, cape), [0, -0.45, 0], 1, [0, 0, 0]),
      cyl(0xffffff, 0.24, 0.24, 0.05, [0, -0.28, 0.36], [Math.PI / 2, 0, 0], {}, 32),
      place(mesh(emblemShape(emblem), ecol, { outline: false }), [0, -0.28, 0.39]),
    ];
    if (style === 'spiky') for (let i = 0; i < 5; i++) parts.push(cone(hair, 0.14, 0.4, [-0.4 + i * 0.2, 1.42, -0.05], [-0.3, 0, 0.4 - i * 0.2]));
    if (style === 'ponytail') parts.push(sphere(hair, [0.55, 1.05, -0.45], [0.2, 0.42, 0.2], [0.4, 0, -0.6]));
    return {
      parts,
      face: { pos: [0, 0.72, 0.7], s: 0.85, eyes: [[-0.25, 0.12], [0.25, 0.12]], eyeWhite: true },
      limbs: { shoulders: [[-0.5, 0.05], [0.5, 0.05]], hips: [[-0.22, -0.85], [0.22, -0.85]], color: suit, glove: cape, shoe: cape, legLen: 0.4 },
    };
  });
}
hero('star-kid', 'Siêu Sao', 'Star Kid', 0xef4444, 0xfacc15, 0xfacc15, 0x3b2a20, 'star', 0xfacc15);
hero('bolt', 'Tia Chớp', 'Bolt', 0x8b5cf6, 0x14b8a6, 0x14b8a6, 0x1f2937, 'bolt', 0xfacc15, 'spiky');
hero('leafy', 'Lá Xanh', 'Leafy', 0x22c55e, 0xa3e635, 0x15803d, 0x92400e, 'leaf', 0x22c55e, 'ponytail');
hero('wave', 'Sóng Biển', 'Wave', 0x3b82f6, 0x22d3ee, 0x1d4ed8, 0x0f172a, 'drop', 0x38bdf8);
hero('little-flame', 'Lửa Nhỏ', 'Little Flame', 0xf97316, 0xdc2626, 0xdc2626, 0x7c2d12, 'flame', 0xf97316, 'spiky');
hero('moonlight', 'Trăng Đêm', 'Moonlight', 0x1e3a8a, 0x6366f1, 0x312e81, 0x111827, 'moon', 0xfde68a, 'ponytail');

// ---------------------------------------------------------------- numbers & letters
let glyphFont = null;
export async function loadGlyphFont(url) {
  const json = await new TTFLoader().loadAsync(url);
  glyphFont = new Font(json);
  return glyphFont;
}
export function setGlyphFont(arrayBuffer) { glyphFont = new Font(new TTFLoader().parse(arrayBuffer)); }
const PALETTE = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x14b8a6, 0x3b82f6, 0x6366f1, 0xa855f7, 0xec4899, 0x84cc16];
const DARKEN = (c) => new THREE.Color(c).multiplyScalar(0.7).getHex();

export function buildGlyph(char, { expr = 'smile', color, anchor = { gx: 0.5, gy: 0.45, scale: 1 } } = {}) {
  if (!glyphFont) throw new Error('Call loadGlyphFont(url) before building numbers/letters');
  const geo = new TextGeometry(char, { font: glyphFont, size: 2.0, depth: 0.55, curveSegments: 10, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.03, bevelSegments: 3 });
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -(bb.min.y + bb.max.y) / 2, -(bb.min.z + bb.max.z) / 2);
  geo.computeBoundingBox();
  const b = geo.boundingBox, w = b.max.x - b.min.x, h = b.max.y - b.min.y;
  const col = color ?? PALETTE[(char.charCodeAt(0) * 7) % 10];
  const g = new THREE.Group();
  const body = new THREE.Group(); body.name = 'rig';
  g.add(body);
  body.add(mesh(geo, col));
  const fx = b.min.x + anchor.gx * w, fy = b.max.y - anchor.gy * h;
  const face = buildFace(expr, { s: 0.62 * anchor.scale });
  face.position.set(fx, fy, b.max.z + 0.005);
  body.add(face);
  const rig = limbs(body, expr, { shoulders: [[b.min.x + 0.05, fy - 0.1], [b.max.x - 0.05, fy - 0.1]], hips: [[-0.3, b.min.y + 0.05], [0.3, b.min.y + 0.05]], color: DARKEN(col) }, { root: body });
  rig.footY = b.min.y - 0.5;
  g.userData = { id: char, category: /\d/.test(char) ? 'numbers' : 'letters', anchor, rig };
  return g;
}

// Push every face piece onto the body surface (so eyes and cheeks sit on curved bodies).
const _ray = new THREE.Raycaster();
function conformFace(root, face, targets) {
  root.updateMatrixWorld(true);
  const wp = new THREE.Vector3();
  for (const c of face.children) {
    c.getWorldPosition(wp);
    _ray.set(new THREE.Vector3(wp.x, wp.y, 6), new THREE.Vector3(0, 0, -1));
    const hit = _ray.intersectObjects(targets, true).find((h) => !h.object.userData.outline);
    if (hit) c.position.z = (hit.point.z - face.position.z) / face.scale.z + 0.025 / face.scale.z;
  }
}

// ---------------------------------------------------------------- public API
export const CHARACTERS = Object.values(C).map(({ id, category, name, color }) => ({ id, category, name, color }));

export function buildCharacter(id, { expr = 'smile', anchor } = {}) {
  if (!C[id]) return buildGlyph(id, { expr, anchor });
  const spec = C[id].fn();
  const g = new THREE.Group();
  const body = new THREE.Group(); body.name = 'rig';
  g.add(body);
  spec.parts.forEach((p) => body.add(p));
  const f = spec.face;
  const face = buildFace(expr, { s: f.s ?? 1, mouth: f.mouth ?? true, eyes: f.eyes, eyeWhite: f.eyeWhite });
  face.position.set(...f.pos);
  body.add(face);
  conformFace(g, face, spec.parts);
  const rig = spec.limbs ? limbs(body, expr, spec.limbs, { root: body }) : { root: body };
  const hy = spec.limbs?.hips ? spec.limbs.hips[0][1] - (spec.limbs.legLen ?? 0.45) - 0.1 : -1.0;
  rig.footY = hy;
  g.userData = { id, category: C[id].category, rig };
  return g;
}

// Swap only the face (cheap) when the expression changes during a game.
export function setExpression(group, expr) {
  const id = group.userData.id;
  const fresh = buildCharacter(id, { expr, anchor: group.userData.anchor });
  group.clear();
  [...fresh.children].forEach((c) => group.add(c));
  group.userData.rig = fresh.userData.rig;
}

// Play a named animation (see kidplay-anim.js): call every frame with elapsed seconds.
export function animate(group, name, t) { return apply3D(group.userData.rig, pose(name, t)); }
export function animateIdle(group, t) { return animate(group, 'idle', t); }

// Copy for GLB export without the outline shells (outlines are a shader trick).
export function exportableClone(group) {
  const c = group.clone(true);
  const kill = [];
  c.traverse((o) => { if (o.userData.outline) kill.push(o); });
  kill.forEach((o) => o.parent.remove(o));
  return c;
}
