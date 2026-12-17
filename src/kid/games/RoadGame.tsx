'use client';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import Icon from '@/components/Icon';
import { charUrl, localXY, pick, sfx } from '@/lib/client/kid';
import type { GameProps } from '../types';

// Đường an toàn: ride a bicycle or drive a car down a 3-lane road in 3D. Move between lanes to miss the
// cones and catch coins; at traffic lights stop for red (and yellow), wait while friends cross, go on green.
const LANES = [-3.2, 0, 3.2];
const ROAD_W = 9.6;
const AHEAD = 125;
const TREE_SPAN = 132;

type Kind = 'cone' | 'rock' | 'box' | 'coin' | 'light' | 'finish';
type Sig = 'green' | 'yellow' | 'red';
interface Light { sig: Sig; turns: boolean; t: number; wait: number; ran: boolean; early: boolean; over: boolean; nag: number; bulbs: THREE.MeshBasicMaterial[]; walker: THREE.Sprite }
interface Thing { at: number; lane: number; kind: Kind; obj?: THREE.Object3D; gone?: boolean; hit?: boolean; light?: Light }

const BULB: Record<Sig, [string, string]> = { red: ['#EF4444', '#4C1D1D'], yellow: ['#FACC15', '#4A3B10'], green: ['#22C55E', '#123D1F'] };
const VI: Record<string, string> = {
  start: 'Tránh vật cản, dừng lại khi đèn đỏ nhé!', red: 'Đèn đỏ! Bấm nút Dừng', yellow: 'Đèn vàng: chạy chậm, chuẩn bị dừng', green: 'Đèn xanh rồi! Bấm nút Đi',
  ran: 'Ôi! Đèn đỏ phải dừng lại chứ!', early: 'Đèn còn đỏ, chờ đèn xanh nhé!', waitGreen: 'Đèn xanh thì được đi tiếp nhé', hit: 'Cẩn thận vật cản!', go: 'Đi thôi!', finish: 'Về đích rồi! Giỏi quá!',
};
const EN: Record<string, string> = {
  start: 'Miss the cones and stop at red lights!', red: 'Red light! Press Stop', yellow: 'Yellow light: slow down', green: 'Green light! Press Go',
  ran: 'Oh no! Red means stop!', early: 'Still red, wait for green!', waitGreen: 'Green means go', hit: 'Watch out!', go: "Let's go!", finish: 'Finish! Well done!',
};

function makeTrack(c: Record<string, any>) {
  const lights = Math.max(1, Math.min(8, c.lights || 2));
  const spacing = 85, first = 70;
  const lightAt = Array.from({ length: lights }, (_, i) => first + i * spacing);
  const goal = lightAt[lights - 1] + 65;
  const things: Thing[] = lightAt.map((at, i) => ({ at, lane: 1, kind: 'light' as Kind, turns: i === 0 || Math.random() < (c.redShare ?? 0.75) } as any));
  const gap = Math.max(10, c.gap || 22);
  for (let d = 26; d < goal - 12; d += gap * (0.75 + Math.random() * 0.5)) {
    if (lightAt.some((a) => d > a - 20 && d < a + 10)) continue;
    const lane = Math.floor(Math.random() * 3);
    things.push({ at: d, lane, kind: pick(['cone', 'cone', 'rock', 'box']) as Kind });
    if (c.double && Math.random() < 0.4) things.push({ at: d, lane: (lane + 1 + Math.floor(Math.random() * 2)) % 3, kind: 'cone' });
    const cd = d + gap * 0.5;
    if (!lightAt.some((a) => cd > a - 20 && cd < a + 10) && cd < goal - 8) things.push({ at: cd, lane: Math.floor(Math.random() * 3), kind: 'coin' });
  }
  things.push({ at: goal, lane: 1, kind: 'finish' });
  return { things: things.sort((a, b) => a.at - b.at), goal };
}

export default function RoadGame({ game, lang, onDone, onProgress, setPrompt, say }: GameProps) {
  const c = game.config;
  const words = lang === 'vi' ? VI : EN;
  const box = useRef<HTMLDivElement>(null);
  const [stopped, setStopped] = useState(false);
  const [coins, setCoins] = useState(0);
  const [sig, setSig] = useState<Sig | null>(null);
  const api = useRef<{ lane: (d: number) => void; pedal: () => void } | null>(null);

  useEffect(() => {
    const el = box.current!;
    const bike = c.vehicle === 'bike';
    const S = { dist: 0, v: 0, vMax: Math.max(5, Math.min(26, c.speed || (bike ? 8 : 12))), x: LANES[1], lane: 1, stop: false, mistakes: 0, coins: 0, good: 0, wobble: 0, done: false, prog: -1, said: '' };
    const { things, goal } = makeTrack(c);
    const tell = (key: string) => { if (S.said === key) return; S.said = key; setPrompt(words[key], words[key]); };
    setPrompt(words.start);

    // ---------------------------------------------------------------- scene
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);
    Object.assign(renderer.domElement.style, { width: '100%', height: '100%', display: 'block', borderRadius: '28px' });
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#9EDCFB');
    scene.fog = new THREE.Fog('#CDEFFF', 55, 128);
    const camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 220);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x6b8e23, 1.7));
    const sun = new THREE.DirectionalLight(0xffffff, 1.7);
    sun.position.set(6, 12, 6);
    scene.add(sun);

    const mats = new Map<string, THREE.MeshLambertMaterial>();
    const mat = (color: string) => { let m = mats.get(color); if (!m) { m = new THREE.MeshLambertMaterial({ color }); mats.set(color, m); } return m; };
    const mesh = (g: THREE.BufferGeometry, color: string, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g, mat(color)); m.position.set(x, y, z); return m; };

    // ground, road (lane marks are a texture that slides as we move), kerbs
    const grass = mesh(new THREE.PlaneGeometry(260, 320), '#86EFAC', 0, -0.02, -140);
    grass.rotation.x = -Math.PI / 2;
    scene.add(grass);
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 256;
    const g2 = cv.getContext('2d')!;
    g2.fillStyle = '#4B5563'; g2.fillRect(0, 0, 128, 256);
    g2.fillStyle = '#F8FAFC'; g2.fillRect(3, 0, 6, 256); g2.fillRect(119, 0, 6, 256);
    g2.fillRect(41, 0, 4, 128); g2.fillRect(83, 0, 4, 128);
    const roadTex = new THREE.CanvasTexture(cv);
    roadTex.wrapS = roadTex.wrapT = THREE.RepeatWrapping;
    roadTex.repeat.set(1, 320 / 8);
    roadTex.anisotropy = 4;
    roadTex.colorSpace = THREE.SRGBColorSpace;
    const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W, 320), new THREE.MeshLambertMaterial({ map: roadTex }));
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -150);
    scene.add(road);
    for (const s of [-1, 1]) scene.add(mesh(new THREE.BoxGeometry(1.4, 0.22, 320), '#E5E7EB', s * (ROAD_W / 2 + 0.7), 0.11, -150));
    // clouds
    const cloudG = new THREE.SphereGeometry(1, 12, 8);
    for (let i = 0; i < 7; i++) {
      const cl = new THREE.Group();
      for (let k = 0; k < 3; k++) { const p = mesh(cloudG, '#FFFFFF', k * 1.6 - 1.6, Math.random() * 0.6, 0); p.scale.setScalar(1.2 + Math.random() * 0.8); cl.add(p); }
      cl.position.set((Math.random() - 0.5) * 120, 16 + Math.random() * 8, -60 - Math.random() * 60);
      scene.add(cl);
    }
    // trees and flowers that loop past
    const trunkG = new THREE.CylinderGeometry(0.2, 0.28, 1.4, 8), crownG = new THREE.SphereGeometry(1.2, 12, 10), coneG = new THREE.ConeGeometry(1.1, 2.4, 10), flowerG = new THREE.SphereGeometry(0.28, 8, 6);
    const scenery: THREE.Object3D[] = [];
    for (let i = 0; i < 22; i++) {
      const t = new THREE.Group();
      const side = i % 2 ? 1 : -1;
      t.add(mesh(trunkG, '#92400E', 0, 0.7, 0));
      t.add(Math.random() < 0.5 ? mesh(crownG, pick(['#16A34A', '#22C55E', '#15803D']), 0, 2.2, 0) : mesh(coneG, pick(['#15803D', '#166534']), 0, 2.4, 0));
      t.position.set(side * (7.4 + Math.random() * 6), 0, -i * (TREE_SPAN / 22));
      scenery.push(t);
      const f = mesh(flowerG, pick(['#F472B6', '#FDE047', '#FB923C', '#FFFFFF']), side * (6.2 + Math.random() * 1.2), 0.3, -i * (TREE_SPAN / 22) - 3);
      scenery.push(f);
    }
    scenery.forEach((o) => scene.add(o));

    // ---------------------------------------------------------------- the player
    const me = new THREE.Group();
    if (bike) {
      const wheelG = new THREE.TorusGeometry(0.52, 0.09, 10, 28);
      for (const z of [-0.85, 0.85]) { const w = mesh(wheelG, '#111827', 0, 0.6, z); w.rotation.y = Math.PI / 2; me.add(w); }
      me.add(mesh(new THREE.BoxGeometry(0.12, 0.12, 1.7), '#22C55E', 0, 1.0, 0));
      me.add(mesh(new THREE.BoxGeometry(0.12, 0.6, 0.12), '#22C55E', 0, 0.75, 0.1));
      me.add(mesh(new THREE.BoxGeometry(0.9, 0.1, 0.1), '#374151', 0, 1.45, -0.75));
      me.add(mesh(new THREE.BoxGeometry(0.32, 0.12, 0.45), '#1F2937', 0, 1.2, 0.45));
      me.add(mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.95, 12), '#3B82F6', 0, 1.75, 0.25)); // rider
      me.add(mesh(new THREE.SphereGeometry(0.34, 16, 12), '#FCD9B6', 0, 2.5, 0.2));
      me.add(mesh(new THREE.SphereGeometry(0.39, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#F59E0B', 0, 2.56, 0.2)); // helmet on!
      for (const s of [-1, 1]) { const arm = mesh(new THREE.BoxGeometry(0.13, 0.13, 0.85), '#3B82F6', s * 0.3, 1.75, -0.25); arm.rotation.x = 0.5; me.add(arm); }
    } else {
      me.add(mesh(new THREE.BoxGeometry(1.9, 0.72, 3.1), '#EF4444', 0, 0.68, 0));
      me.add(mesh(new THREE.BoxGeometry(1.55, 0.62, 1.6), '#BFDBFE', 0, 1.32, 0.25));
      me.add(mesh(new THREE.BoxGeometry(1.62, 0.12, 1.7), '#DC2626', 0, 1.68, 0.25));
      const wheelG = new THREE.CylinderGeometry(0.4, 0.4, 0.34, 18);
      for (const x of [-1, 1]) for (const z of [-1.05, 1.05]) { const w = mesh(wheelG, '#1F2937', x * 0.98, 0.4, z); w.rotation.z = Math.PI / 2; me.add(w); }
      for (const x of [-0.62, 0.62]) me.add(mesh(new THREE.BoxGeometry(0.36, 0.16, 0.06), '#FB7185', x, 0.82, 1.56));
    }
    scene.add(me);

    // ---------------------------------------------------------------- things on the road
    const coneG2 = new THREE.ConeGeometry(0.5, 1.25, 20), bandG = new THREE.CylinderGeometry(0.29, 0.36, 0.22, 20), baseG = new THREE.BoxGeometry(1.1, 0.14, 1.1);
    const rockG = new THREE.DodecahedronGeometry(0.8), crateG = new THREE.BoxGeometry(1.3, 1.3, 1.3), coinG = new THREE.CylinderGeometry(0.5, 0.5, 0.14, 24);
    const walkers = ['animals/chick', 'animals/bunny', 'animals/panda', 'animals/cat', 'animals/dog'].map((ch) => {
      const cvs = document.createElement('canvas');
      cvs.width = cvs.height = 256;
      const tex = new THREE.CanvasTexture(cvs);
      tex.colorSpace = THREE.SRGBColorSpace;
      const img = new Image();
      img.onload = () => { cvs.getContext('2d')!.drawImage(img, 0, 0, 256, 256); tex.needsUpdate = true; };
      img.src = charUrl(ch, 'happy');
      return tex;
    });

    function build(t: Thing): THREE.Object3D {
      const g = new THREE.Group();
      if (t.kind === 'cone') { g.add(mesh(coneG2, '#F97316', 0, 0.72, 0), mesh(bandG, '#FFFFFF', 0, 0.78, 0), mesh(baseG, '#EA580C', 0, 0.07, 0)); }
      else if (t.kind === 'rock') { const r = mesh(rockG, '#9CA3AF', 0, 0.5, 0); r.scale.y = 0.75; g.add(r); }
      else if (t.kind === 'box') { g.add(mesh(crateG, '#B45309', 0, 0.65, 0), mesh(new THREE.BoxGeometry(1.34, 0.22, 1.34), '#F59E0B', 0, 0.65, 0)); }
      else if (t.kind === 'coin') { const m = new THREE.Mesh(coinG, new THREE.MeshLambertMaterial({ color: '#FACC15', emissive: '#A16207' })); m.rotation.x = Math.PI / 2; m.position.y = 1.1; g.add(m); }
      else if (t.kind === 'finish') {
        for (const s of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 5, 10), '#F8FAFC', s * (ROAD_W / 2 + 0.4), 2.5, 0));
        const fc = document.createElement('canvas'); fc.width = 256; fc.height = 32;
        const f2 = fc.getContext('2d')!;
        for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { f2.fillStyle = (i + j) % 2 ? '#111827' : '#FFFFFF'; f2.fillRect(i * 16, j * 16, 16, 16); }
        const ft = new THREE.CanvasTexture(fc);
        ft.colorSpace = THREE.SRGBColorSpace;
        const banner = new THREE.Mesh(new THREE.BoxGeometry(ROAD_W + 1, 1, 0.2), new THREE.MeshLambertMaterial({ map: ft }));
        banner.position.y = 4.6;
        g.add(banner);
      } else if (t.kind === 'light') {
        g.add(mesh(new THREE.CylinderGeometry(0.13, 0.13, 5.8, 10), '#374151', ROAD_W / 2 + 0.8, 2.9, 0));
        g.add(mesh(new THREE.BoxGeometry(3.6, 0.2, 0.2), '#374151', ROAD_W / 2 - 0.9, 5.6, 0));
        g.add(mesh(new THREE.BoxGeometry(1.0, 2.7, 0.6), '#111827', 2.6, 4.7, 0));
        const bulbs = (['red', 'yellow', 'green'] as Sig[]).map((s, i) => {
          const m = new THREE.MeshBasicMaterial({ color: BULB[s][1] });
          const b = new THREE.Mesh(new THREE.CircleGeometry(0.36, 24), m);
          b.position.set(2.6, 5.55 - i * 0.85, 0.31);
          g.add(b);
          return m;
        });
        const line = mesh(new THREE.BoxGeometry(ROAD_W, 0.03, 0.55), '#FFFFFF', 0, 0.02, 0);
        g.add(line);
        for (let i = 0; i < 7; i++) g.add(mesh(new THREE.BoxGeometry(0.75, 0.03, 3), '#F8FAFC', -3.9 + i * 1.3, 0.02, -2.6));
        const walker = new THREE.Sprite(new THREE.SpriteMaterial({ map: pick(walkers), transparent: true }));
        walker.scale.set(2.1, 2.1, 1);
        walker.position.set(-7, 1.05, -2.6);
        walker.visible = false;
        g.add(walker);
        t.light = { sig: 'green', turns: (t as any).turns, t: 0, wait: 0, ran: false, early: false, over: false, nag: 0, bulbs, walker };
        paint(t.light);
      }
      return g;
    }
    function paint(L: Light) {
      (['red', 'yellow', 'green'] as Sig[]).forEach((s, i) => L.bulbs[i].color.set(BULB[s][L.sig === s ? 0 : 1]));
    }
    const nextLight = () => things.find((t) => t.kind === 'light' && !t.light?.over && t.at - S.dist > -1 && t.at - S.dist < 60);

    // ---------------------------------------------------------------- controls
    api.current = {
      lane: (d) => { if (S.done) return; const l = Math.max(0, Math.min(2, S.lane + d)); if (l !== S.lane) { S.lane = l; sfx.tap(); } },
      pedal: () => {
        if (S.done) return;
        if (!S.stop) { S.stop = true; setStopped(true); sfx.tap(); return; }
        const t = nextLight();
        if (t?.light && t.light.sig === 'red' && t.at - S.dist >= 0) {
          if (!t.light.early) { t.light.early = true; S.mistakes++; }
          sfx.bad(); say(words.early);
          return;
        }
        S.stop = false; setStopped(false); sfx.tap();
      },
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') api.current?.lane(-1);
      else if (e.key === 'ArrowRight') api.current?.lane(1);
      else if (e.key === ' ' || e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if ((e.key === 'ArrowUp') === S.stop || e.key === ' ') api.current?.pedal(); }
    };
    window.addEventListener('keydown', onKey);
    let sx = 0, sy = 0;
    const down = (e: PointerEvent) => { [sx, sy] = localXY(e, el); };
    const up = (e: PointerEvent) => { const [x, y] = localXY(e, el); if (Math.abs(x - sx) > 30 && Math.abs(x - sx) > Math.abs(y - sy)) api.current?.lane(x > sx ? 1 : -1); };
    renderer.domElement.addEventListener('pointerdown', down);
    renderer.domElement.addEventListener('pointerup', up);

    const resize = () => {
      const w = el.offsetWidth, h = el.offsetHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = w / h < 1.4 ? 66 : 55;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    // ---------------------------------------------------------------- the loop
    let raf = 0, last = performance.now(), live = true, shownSig: Sig | null = null;
    const frame = (now: number) => {
      if (!live) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t0 = nextLight();

      // speed: brake to the stop line if a red/yellow light is ahead, otherwise speed up again
      if (S.stop || S.done) {
        if (t0?.light && t0.light.sig !== 'green' && !S.done) {
          // roll on to the stop line at a speed that can still stop there, then stop on it
          const d = Math.max(0, t0.at - S.dist - 1.6);
          const want = Math.min(S.vMax, Math.sqrt(2 * 7 * d));
          S.v = S.v > want ? Math.max(want, S.v - 40 * dt) : Math.min(want, S.v + 6 * dt);
          if (d < 0.05) S.v = 0;
        } else S.v = Math.max(0, S.v - 14 * dt);
      } else S.v = Math.min(S.vMax, S.v + (S.v < S.vMax * 0.5 ? 9 : 5) * dt);
      const step = S.v * dt;
      S.dist += step;
      roadTex.offset.y += step / 8;
      for (const o of scenery) { o.position.z += step; if (o.position.z > 10) o.position.z -= TREE_SPAN; }

      // lane change and the player's little bounce
      S.x += (LANES[S.lane] - S.x) * Math.min(1, dt * 9);
      me.position.x = S.x;
      me.rotation.y = (LANES[S.lane] - S.x) * -0.08;
      S.wobble = Math.max(0, S.wobble - dt);
      me.rotation.z = S.wobble > 0 ? Math.sin(S.wobble * 40) * 0.12 : (bike ? Math.sin(now / 300) * 0.02 * (S.v > 0.2 ? 1 : 0) : 0);
      me.position.y = S.v > 0.2 && !bike ? Math.abs(Math.sin(now / 90)) * 0.03 : 0;
      camera.position.set(S.x * 0.5, bike ? 3.1 : 3.2, bike ? 5.6 : 6.4);
      camera.lookAt(S.x * 0.5, 1.3, -12);

      for (const t of things) {
        const d = t.at - S.dist;
        if (!t.obj && !t.gone && d < AHEAD) { t.obj = build(t); scene.add(t.obj); }
        if (!t.obj) continue;
        t.obj.position.set(t.kind === 'light' || t.kind === 'finish' ? 0 : LANES[t.lane], 0, -d);
        if (d < -14) { scene.remove(t.obj); t.obj = undefined; t.gone = true; continue; }
        if (t.kind === 'coin') t.obj.rotation.y += dt * 3;
        // bumping into things
        if ((t.kind === 'cone' || t.kind === 'rock' || t.kind === 'box' || t.kind === 'coin') && !t.hit && Math.abs(d) < 1.1 && Math.abs(LANES[t.lane] - S.x) < 1.5) {
          t.hit = true;
          if (t.kind === 'coin') { S.coins++; setCoins(S.coins); sfx.tap(); t.obj.visible = false; }
          else { S.mistakes++; S.v *= 0.35; S.wobble = 0.6; sfx.bad(); t.obj.rotation.z = 0.9; t.obj.position.y = 0.2; if (S.mistakes <= 3) say(words.hit); }
        }
        // traffic lights
        const L = t.light;
        if (L && !L.over) {
          if (L.sig === 'green' && L.turns && d < Math.max(42, S.vMax * 3.6) && d > 4) { L.sig = c.yellow ? 'yellow' : 'red'; L.t = 0; paint(L); tell(L.sig); }
          else if (L.sig === 'yellow') { L.t += dt; if (L.t > 1.6) { L.sig = 'red'; paint(L); tell('red'); } }
          else if (L.sig === 'red') {
            L.walker.visible = true;
            L.walker.position.x = -7 + ((L.wait * 4.2) % 14);
            L.walker.position.y = 1.05 + Math.abs(Math.sin(L.wait * 8)) * 0.15;
            if (d < -0.4 && !L.ran) { L.ran = true; S.mistakes++; sfx.bad(); tell('ran'); setTimeout(() => { L.sig = 'green'; L.over = true; paint(L); L.walker.visible = false; }, 800); }
            else if (S.v < 0.05 && d >= -0.4 && d < 70) {
              L.wait += dt;
              if (L.wait > (c.redWait || 3.2)) { L.sig = 'green'; paint(L); L.walker.visible = false; sfx.good(); if (!L.early) S.good++; tell('green'); L.nag = 0; }
            } else L.wait += dt * 0.5; // friends keep walking while you roll up
          } else if (L.sig === 'green' && S.stop && S.v < 0.05 && d > -1 && d < 70) {
            L.nag += dt;
            if (L.nag > (L.turns ? 5 : 1.5)) { L.nag = -6; tell(L.turns ? 'green' : 'waitGreen'); S.said = ''; }
          }
          if (d < -6 && L.sig === 'green') { L.over = true; if (L.turns) { S.said = ''; tell('go'); } }
        }
      }

      // the light widget in the corner shows the next light
      const s2 = t0?.light && t0.at - S.dist < 55 ? t0.light.sig : null;
      if (s2 !== shownSig) { shownSig = s2; setSig(s2); }
      const p = Math.min(20, Math.floor((S.dist / goal) * 20));
      if (p !== S.prog) { S.prog = p; onProgress(p, 20); }
      if (!S.done && S.dist >= goal) {
        S.done = true;
        S.stop = true;
        tell('finish');
        const stars = S.mistakes <= 1 ? 3 : S.mistakes <= 3 ? 2 : 1;
        setTimeout(() => live && onDone({ stars, correct: S.good + S.coins, total: S.good + S.coins + S.mistakes }), 1800);
      }
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      live = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('keydown', onKey);
      scene.traverse((o: any) => { o.geometry?.dispose?.(); const m = o.material; (Array.isArray(m) ? m : m ? [m] : []).forEach((x: any) => { x.map?.dispose?.(); x.dispose?.(); }); });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const arrow = (d: number) => (
    <button className="btn round rdl" aria-label={d < 0 ? 'Sang trái' : 'Sang phải'} onPointerDown={(e) => { e.preventDefault(); api.current?.lane(d); }}>
      <Icon name={d < 0 ? 'back' : 'next'} />
    </button>
  );
  return (
    <div style={{ position: 'relative', height: '100%', paddingBottom: '2cqh' }}>
      <div ref={box} style={{ position: 'absolute', inset: '0 0 2cqh 0', border: '5px solid var(--ink)', borderRadius: 32, overflow: 'hidden', background: '#9EDCFB', touchAction: 'none' }} />
      <div className="rdhud">
        <span className="pill" style={{ background: '#FEF08A' }}><span style={{ width: 22, height: 22, borderRadius: '50%', background: '#FACC15', border: '3px solid #A16207', display: 'inline-block' }} /> {coins}</span>
      </div>
      {sig && (
        <div className="rdsig" aria-label={sig}>
          {(['red', 'yellow', 'green'] as Sig[]).map((s) => <i key={s} style={{ background: BULB[s][sig === s ? 0 : 1], boxShadow: sig === s ? `0 0 16px ${BULB[s][0]}` : 'none' }} />)}
        </div>
      )}
      <div className="rdctl">
        <div className="row" style={{ gap: 12 }}>{arrow(-1)}{arrow(1)}</div>
        <button className={'btn rdpedal ' + (stopped ? 'go' : 'red')} onPointerDown={(e) => { e.preventDefault(); api.current?.pedal(); }}>
          {stopped ? (lang === 'vi' ? 'Đi' : 'Go') : (lang === 'vi' ? 'Dừng' : 'Stop')}
        </button>
      </div>
      <style>{`
        .rdhud { position: absolute; top: 12px; left: 14px; }
        .rdsig { position: absolute; top: 12px; right: 14px; display: flex; flex-direction: column; gap: 6px; padding: 8px; background: #111827; border: 4px solid var(--ink); border-radius: 18px; }
        .rdsig i { width: clamp(22px, 5cqh, 38px); height: clamp(22px, 5cqh, 38px); border-radius: 50%; display: block; transition: background .2s; }
        .rdctl { position: absolute; left: 0; right: 0; bottom: calc(2cqh + 12px); display: flex; justify-content: space-between; align-items: flex-end; padding: 0 16px; pointer-events: none; }
        .rdctl .btn { pointer-events: auto; touch-action: none; }
        .rdl { width: clamp(64px, 14cqh, 96px); height: clamp(64px, 14cqh, 96px); }
        .rdpedal { min-width: clamp(110px, 24cqh, 170px); height: clamp(64px, 14cqh, 96px); font-size: clamp(24px, 5.5cqh, 38px); font-weight: 800; }
      `}</style>
    </div>
  );
}
