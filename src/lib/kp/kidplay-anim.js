// KidPlay animations: one set of moves for both the 2D SVG characters and the 3D characters.
// No dependencies. A move is a function of time t (seconds) that returns a pose:
//   x, y      body offset in 2D pixels (512 px canvas; y < 0 is up)
//   rot       body lean in degrees (positive = clockwise)
//   sx, sy    squash and stretch, anchored at the feet
//   yaw, tilt 3D only: turn around the vertical axis and pitch forward (radians)
//   armL/armR { raise } degrees: 0 = hanging down-out, 90 = straight out, 160 = above the head; { swing } 3D forward/back (rad)
//   legL/legR { lift } pixels, { rot } degrees outward, { swing } 3D forward/back (rad)
//   expr      optional face to show while the move plays (e.g. sleep shows closed eyes)
// Leave an arm out of a pose to keep the arm of the current expression.

const TAU = Math.PI * 2;
const sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max;
const ease = (u) => u * u * (3 - 2 * u);

export const ANIMATIONS = {
  idle: {
    vi: 'Đứng thở', en: 'Idle', loop: true,
    pose: (t) => { const b = sin(TAU * 0.7 * t); return { y: -abs(b) * 4, sy: 1 + b * 0.025, sx: 1 - b * 0.02, rot: sin(TAU * 0.35 * t) * 2 }; },
  },
  walk: {
    vi: 'Đi bộ', en: 'Walk', loop: true,
    pose: (t) => {
      const p = TAU * 1.6 * t, s = sin(p);
      return {
        y: -abs(s) * 10, rot: s * 4,
        armL: { raise: 15 + s * 22, swing: -s * 0.6 }, armR: { raise: 15 - s * 22, swing: s * 0.6 },
        legL: { lift: max(0, s) * 16, rot: s * 6, swing: s * 0.55 }, legR: { lift: max(0, -s) * 16, rot: -s * 6, swing: -s * 0.55 },
      };
    },
  },
  run: {
    vi: 'Chạy', en: 'Run', loop: true,
    pose: (t) => {
      const p = TAU * 2.8 * t, s = sin(p);
      return {
        y: -abs(s) * 22, rot: s * 6, sy: 1 + abs(s) * 0.04, tilt: 0.25,
        armL: { raise: 55 + s * 40, swing: -s * 1.1 }, armR: { raise: 55 - s * 40, swing: s * 1.1 },
        legL: { lift: max(0, s) * 30, rot: s * 12, swing: s * 1.0 }, legR: { lift: max(0, -s) * 30, rot: -s * 12, swing: -s * 1.0 },
      };
    },
  },
  jump: {
    vi: 'Nhảy', en: 'Jump', loop: true,
    pose: (t) => {
      const u = (t % 1.3) / 1.3;
      if (u < 0.2) { const k = ease(u / 0.2); return { sy: 1 - 0.16 * k, sx: 1 + 0.12 * k, armL: { raise: -10 * k }, armR: { raise: -10 * k }, legL: { rot: 8 * k }, legR: { rot: 8 * k } }; }
      if (u < 0.8) {
        const a = (u - 0.2) / 0.6, h = sin(Math.PI * a);
        return { y: -120 * h, sy: 1 + 0.1 * (1 - abs(a * 2 - 1)), sx: 1 - 0.06 * (1 - abs(a * 2 - 1)),
          armL: { raise: 150 * h + 20 }, armR: { raise: 150 * h + 20 }, legL: { lift: 14 * h, rot: 14 * h, swing: 0.5 * h }, legR: { lift: 14 * h, rot: 14 * h, swing: 0.5 * h }, expr: 'happy' };
      }
      const k = sin(Math.PI * (u - 0.8) / 0.2);
      return { sy: 1 - 0.14 * k, sx: 1 + 0.1 * k, armL: { raise: 20 - 20 * k }, armR: { raise: 20 - 20 * k }, legL: { rot: 6 * k }, legR: { rot: 6 * k } };
    },
  },
  fly: {
    vi: 'Bay', en: 'Fly', loop: true,
    pose: (t) => {
      const f = sin(TAU * 3 * t);
      return {
        y: -70 + sin(TAU * 0.6 * t) * 14, rot: sin(TAU * 0.3 * t) * 6, tilt: 0.35,
        armL: { raise: 100 + f * 45 }, armR: { raise: 100 + f * 45 },
        legL: { lift: 6, rot: 6 + sin(TAU * 0.9 * t) * 6, swing: -0.4 }, legR: { lift: 6, rot: 6 - sin(TAU * 0.9 * t) * 6, swing: -0.4 },
      };
    },
  },
  wave: {
    vi: 'Vẫy tay', en: 'Wave', loop: true,
    pose: (t) => ({ rot: sin(TAU * 0.8 * t) * 3, y: -abs(sin(TAU * 0.8 * t)) * 4, armL: { raise: 8 }, armR: { raise: 140 + sin(TAU * 2.5 * t) * 22 } }),
  },
  dance: {
    vi: 'Nhảy múa', en: 'Dance', loop: true,
    pose: (t) => {
      const p = TAU * 1.8 * t, s = sin(p), c = cos(p);
      return {
        x: s * 22, y: -abs(c) * 16, rot: s * 12, yaw: s * 0.4,
        armL: { raise: 90 + s * 70 }, armR: { raise: 90 - s * 70 },
        legL: { lift: max(0, c) * 22, rot: max(0, c) * 20 }, legR: { lift: max(0, -c) * 22, rot: max(0, -c) * 20 },
      };
    },
  },
  cheer: {
    vi: 'Ăn mừng', en: 'Cheer', loop: true,
    pose: (t) => {
      const h = abs(sin(TAU * 1.5 * t)), sh = sin(TAU * 6 * t);
      return { y: -h * 40, sy: 1 + h * 0.05, armL: { raise: 150 + sh * 12 }, armR: { raise: 150 - sh * 12 }, legL: { rot: h * 10 }, legR: { rot: h * 10 }, expr: 'happy' };
    },
  },
  spin: {
    vi: 'Xoay vòng', en: 'Spin', loop: true,
    pose: (t) => { const a = TAU * 0.8 * t; return { sx: cos(a), yaw: a, y: -abs(sin(a)) * 18, armL: { raise: 80 }, armR: { raise: 80 } }; },
  },
  sleep: {
    vi: 'Ngủ', en: 'Sleep', loop: true,
    pose: (t) => { const b = sin(TAU * 0.3 * t); return { rot: -8 + b * 1.5, sy: 1 + b * 0.03, sx: 1 - b * 0.02, armL: { raise: 0 }, armR: { raise: 0 }, expr: 'happy', sleeping: true }; },
  },
};

export function pose(name, t) {
  const a = ANIMATIONS[name] || ANIMATIONS.idle;
  return { x: 0, y: 0, rot: 0, sx: 1, sy: 1, yaw: 0, tilt: 0, ...a.pose(t) };
}

// ---------------------------------------------------------------- 2D (rigged SVG from the pack)
const FEET = [256, 456], CENTER = [256, 300];
function rig2D(svg) {
  if (svg.__kp) return svg.__kp;
  const q = (c) => svg.querySelector('.kp-' + c);
  const piv = (el) => (el ? el.getAttribute('data-p').split(' ').map(Number) : null);
  const r = { root: q('root'), armL: q('arm-l'), armR: q('arm-r'), legL: q('leg-l'), legR: q('leg-r') };
  r.pArmL = piv(r.armL); r.pArmR = piv(r.armR); r.pLegL = piv(r.legL); r.pLegR = piv(r.legR);
  r.bArmL = r.armL ? +r.armL.getAttribute('data-b') : 0; r.bArmR = r.armR ? +r.armR.getAttribute('data-b') : 0;
  return (svg.__kp = r);
}
const n = (v) => +v.toFixed(2);
export function apply2D(svg, p) {
  const r = rig2D(svg);
  if (!r.root) return;
  const [fx, fy] = FEET, [cx, cy] = CENTER;
  r.root.setAttribute('transform',
    `translate(${n(p.x)} ${n(p.y)}) rotate(${n(p.rot)} ${cx} ${cy}) translate(${fx} ${fy}) scale(${n(p.sx)} ${n(p.sy)}) translate(${-fx} ${-fy})`);
  const arm = (el, pv, base, a, side) => {
    if (!el) return;
    if (!a || a.raise == null) { el.removeAttribute('transform'); return; }
    el.setAttribute('transform', `rotate(${n(side * (a.raise - base))} ${pv[0]} ${pv[1]})`);
  };
  arm(r.armL, r.pArmL, r.bArmL, p.armL, 1);
  arm(r.armR, r.pArmR, r.bArmR, p.armR, -1);
  const leg = (el, pv, l, side) => {
    if (!el) return;
    if (!l) { el.removeAttribute('transform'); return; }
    el.setAttribute('transform', `translate(0 ${n(-(l.lift || 0))}) rotate(${n(side * (l.rot || 0))} ${pv[0]} ${pv[1]})`);
  };
  leg(r.legL, r.pLegL, p.legL, 1);
  leg(r.legR, r.pLegR, p.legR, -1);
}

// Plays a move on one or more SVG elements with requestAnimationFrame.
export class Animator2D {
  constructor(name = 'idle') { this.name = name; this.items = new Set(); this.t0 = performance.now(); this.raf = 0; }
  add(svg) { this.items.add(svg); this.start(); return this; }
  clear() { this.items.forEach((s) => apply2D(s, { x: 0, y: 0, rot: 0, sx: 1, sy: 1 })); this.items.clear(); }
  play(name) { this.name = name; this.t0 = performance.now(); this.start(); }
  start() { if (!this.raf) this.raf = requestAnimationFrame(this.tick); }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  tick = (now) => {
    const t = (now - this.t0) / 1000, p = pose(this.name, t);
    this.items.forEach((s) => (s.isConnected ? apply2D(s, p) : this.items.delete(s)));
    this.raf = this.items.size ? requestAnimationFrame(this.tick) : 0;
  };
}

// ---------------------------------------------------------------- 3D (rig from kidplay3d.js)
const U = 1 / 140; // 2D pixels -> 3D units (a body is about 280 px / 2 units across)
const rad = (d) => (d * Math.PI) / 180;
export function apply3D(rig, p) {
  if (!rig || !rig.root) return;
  const R = rig.root, foot = rig.footY ?? -1;
  const sx = p.yaw ? 1 : p.sx; // 3D turns with yaw, so the 2D flip (sx < 0) is not used
  R.scale.set(sx, p.sy, sx);
  R.position.set(p.x * U, -p.y * U + foot * (1 - p.sy), 0);
  R.rotation.set(p.tilt || 0, p.yaw || 0, -rad(p.rot || 0));
  const arm = (a, d, side) => {
    if (!a) return;
    a.rotation.x = d?.swing || 0;
    a.rotation.z = d && d.raise != null ? side * (0.6 + rad(d.raise)) : a.userData.baseZ;
  };
  arm(rig.armL, p.armL, -1);
  arm(rig.armR, p.armR, 1);
  const leg = (l, d, side) => {
    if (!l) return;
    if (l.userData.baseY == null) l.userData.baseY = l.position.y;
    l.position.y = l.userData.baseY + (d?.lift || 0) * U;
    l.rotation.x = d?.swing || 0;
    l.rotation.z = side * rad(d?.rot || 0);
  };
  leg(rig.legL, p.legL, -1);
  leg(rig.legR, p.legR, 1);
}
