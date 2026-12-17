'use client';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { buildCharacter, animate, CHARACTERS } from '@/lib/kp/kidplay3d.js';

// A 3D character celebrating. Returns false through onFail when WebGL is not available.
export default function Reward3D({ char, anim = 'cheer', onFail }: { char: string; anim?: string; onFail: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [ok, setOk] = useState(true);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch { setOk(false); onFail(); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.set(0, 0.8, 10);
    camera.lookAt(0, 0.2, 0);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xffe0a0, 1.7));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(3, 5, 6); scene.add(sun);
    const id = char.split('/')[1];
    const known = CHARACTERS.some((c: any) => c.id === id);
    const g = buildCharacter(known ? id : 'star-kid', { expr: 'happy' });
    const bb = new THREE.Box3().setFromObject(g), size = bb.getSize(new THREE.Vector3());
    const wrap = new THREE.Group();
    g.position.y = -(bb.min.y + bb.max.y) / 2;
    wrap.add(g);
    wrap.scale.setScalar(3.6 / Math.max(size.x, size.y));
    scene.add(wrap);
    const resize = () => { const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%'; camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix(); };
    const ro = new ResizeObserver(resize); ro.observe(el); resize();
    const clock = new THREE.Clock();
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    renderer.setAnimationLoop(() => {
      const t = clock.getElapsedTime();
      if (!still) { animate(g, anim, t); wrap.rotation.y = Math.sin(t * 0.7) * 0.5; }
      renderer.render(scene, camera);
    });
    return () => { renderer.setAnimationLoop(null); ro.disconnect(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); };
  }, [char, anim, onFail]);

  return ok ? <div ref={box} style={{ width: '100%', height: '100%' }} /> : null;
}
