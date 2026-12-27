"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

import { cn } from "@/lib/utils";

import type { IndustrySlug } from "./industries";

export type SceneKind = IndustrySlug | "index";

/*
 * One small three.js scene per page, built from primitives so nothing is
 * downloaded but the library itself. The canvas is transparent and sits over
 * the hero's own backdrop. It animates only while on screen and only when the
 * visitor has not asked for reduced motion; without WebGL it renders nothing
 * and the hero's glow stands in.
 */

const PALETTE: Record<SceneKind, { a: number; b: number; c: number }> = {
  restaurants: { a: 0xfb923c, b: 0xf43f5e, c: 0xd4d4d8 },
  salons: { a: 0xf43f5e, b: 0xfbcfe8, c: 0xfde68a },
  retail: { a: 0xf59e0b, b: 0xf97316, c: 0xe11d48 },
  clinics: { a: 0x0ea5e9, b: 0x06b6d4, c: 0xf8fafc },
  gyms: { a: 0x8b5cf6, b: 0xd946ef, c: 0x1e1b4b },
  coaching: { a: 0x10b981, b: 0x0d9488, c: 0xfbbf24 },
  index: { a: 0x6366f1, b: 0xf97362, c: 0xfbbf24 },
};

function mat(color: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.15, ...extra });
}

/** A steel thali: a shallow plate and four small bowls. */
function thali(p: (typeof PALETTE)[SceneKind]) {
  const g = new THREE.Group();
  const steel = mat(p.c, { metalness: 0.85, roughness: 0.25 });
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.35, 0.12, 64), steel);
  g.add(plate);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.06, 16, 64), steel);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.06;
  g.add(rim);
  const fills = [p.a, p.b, 0xfde68a, 0x84cc16];
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.28, 0.26, 32), steel);
    bowl.position.set(Math.cos(angle) * 0.95, 0.19, Math.sin(angle) * 0.95);
    g.add(bowl);
    const fill = new THREE.Mesh(
      new THREE.CylinderGeometry(0.33, 0.33, 0.05, 32),
      mat(fills[i] ?? p.a, { roughness: 0.8 }),
    );
    fill.position.set(Math.cos(angle) * 0.95, 0.31, Math.sin(angle) * 0.95);
    g.add(fill);
  }
  const roti = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.04, 32),
    mat(0xfcd9a6, { roughness: 0.9 }),
  );
  roti.position.set(0, 0.1, 0);
  g.add(roti);
  g.rotation.x = 0.55;
  return g;
}

/** A vanity mirror with a ring of warm bulbs. */
function mirror(p: (typeof PALETTE)[SceneKind]) {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(
    new THREE.TorusGeometry(1.25, 0.14, 24, 80),
    mat(p.a, { roughness: 0.35 }),
  );
  g.add(frame);
  const glass = new THREE.Mesh(
    new THREE.CircleGeometry(1.15, 64),
    new THREE.MeshStandardMaterial({ color: 0xe0f2fe, metalness: 0.9, roughness: 0.1 }),
  );
  g.add(glass);
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 20, 20),
      new THREE.MeshStandardMaterial({
        color: p.c,
        emissive: p.c,
        emissiveIntensity: 0.9,
        roughness: 0.3,
      }),
    );
    bulb.position.set(Math.cos(angle) * 1.25, Math.sin(angle) * 1.25, 0.16);
    g.add(bulb);
  }
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.6, 16), mat(p.a));
  stand.position.y = -1.6;
  g.add(stand);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.08, 32), mat(p.b));
  base.position.y = -1.92;
  g.add(base);
  g.rotation.y = -0.4;
  return g;
}

/** Three gift boxes with ribbons, stacked. */
function giftBoxes(p: (typeof PALETTE)[SceneKind]) {
  const g = new THREE.Group();
  const specs = [
    { size: 1.9, y: -0.9, color: p.a, ribbon: 0xffffff },
    { size: 1.35, y: 0.3, color: p.c, ribbon: 0xfde68a },
    { size: 0.9, y: 1.15, color: p.b, ribbon: 0xffffff },
  ];
  for (const s of specs) {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(s.size, s.size * 0.62, s.size),
      mat(s.color, { roughness: 0.6 }),
    );
    box.position.y = s.y;
    g.add(box);
    const r1 = new THREE.Mesh(
      new THREE.BoxGeometry(s.size * 1.02, s.size * 0.64, s.size * 0.16),
      mat(s.ribbon, { roughness: 0.5 }),
    );
    r1.position.y = s.y;
    g.add(r1);
    const r2 = new THREE.Mesh(
      new THREE.BoxGeometry(s.size * 0.16, s.size * 0.64, s.size * 1.02),
      mat(s.ribbon, { roughness: 0.5 }),
    );
    r2.position.y = s.y;
    g.add(r2);
  }
  const bow = new THREE.Mesh(new THREE.TorusKnotGeometry(0.16, 0.06, 64, 12), mat(0xffffff));
  bow.position.y = 1.5;
  g.add(bow);
  g.rotation.y = 0.6;
  g.rotation.x = 0.25;
  return g;
}

/** A two-tone capsule and a rounded cross. */
function clinic(p: (typeof PALETTE)[SceneKind]) {
  const g = new THREE.Group();
  const capsule = new THREE.Group();
  const top = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.42, 0.9, 8, 24),
    mat(p.a, { roughness: 0.3 }),
  );
  capsule.add(top);
  const bottom = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.43, 0.9, 8, 24),
    mat(p.c, { roughness: 0.3 }),
  );
  bottom.position.y = -0.01;
  const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  bottom.material.clippingPlanes = [clip];
  top.material.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)];
  capsule.add(bottom);
  capsule.rotation.z = 0.9;
  capsule.position.set(-1.1, 0.2, 0);
  g.add(capsule);
  const cross = new THREE.Group();
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.5, 0.5), mat(p.b, { roughness: 0.35 }));
  const bar2 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.5, 0.5), mat(p.b, { roughness: 0.35 }));
  cross.add(bar, bar2);
  cross.position.set(1.0, -0.2, 0);
  cross.rotation.y = 0.5;
  g.add(cross);
  return g;
}

/** A dumbbell with four plates a side. */
function dumbbell(p: (typeof PALETTE)[SceneKind]) {
  const g = new THREE.Group();
  const bar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.1, 3.6, 24),
    mat(0xd4d4d8, { metalness: 0.9, roughness: 0.3 }),
  );
  bar.rotation.z = Math.PI / 2;
  g.add(bar);
  const sizes = [0.72, 0.6, 0.5, 0.4];
  for (const side of [-1, 1]) {
    let x = 1.0 * side;
    sizes.forEach((r, i) => {
      const plate = new THREE.Mesh(
        new THREE.CylinderGeometry(r, r, 0.22, 48),
        mat(i % 2 === 0 ? p.c : p.a, { roughness: 0.5, metalness: 0.2 }),
      );
      plate.rotation.z = Math.PI / 2;
      plate.position.x = x;
      g.add(plate);
      x += 0.26 * side;
    });
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.2, 24),
      mat(p.b, { metalness: 0.6 }),
    );
    collar.rotation.z = Math.PI / 2;
    collar.position.x = 0.75 * side;
    g.add(collar);
  }
  g.rotation.z = -0.35;
  g.rotation.x = 0.3;
  return g;
}

/** Three books and a graduation cap. */
function books(p: (typeof PALETTE)[SceneKind]) {
  const g = new THREE.Group();
  const specs = [
    { w: 2.2, d: 1.6, color: p.a, rot: 0.1 },
    { w: 2.0, d: 1.5, color: p.c, rot: -0.18 },
    { w: 1.9, d: 1.4, color: p.b, rot: 0.08 },
  ];
  let y = -1.0;
  for (const s of specs) {
    const book = new THREE.Group();
    const cover = new THREE.Mesh(
      new THREE.BoxGeometry(s.w, 0.34, s.d),
      mat(s.color, { roughness: 0.6 }),
    );
    book.add(cover);
    const pages = new THREE.Mesh(
      new THREE.BoxGeometry(s.w * 0.96, 0.26, s.d * 0.98),
      mat(0xfefce8, { roughness: 0.95 }),
    );
    pages.position.x = 0.04;
    book.add(pages);
    book.position.y = y;
    book.rotation.y = s.rot;
    g.add(book);
    y += 0.36;
  }
  const cap = new THREE.Group();
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.08, 1.7),
    mat(0x0f172a, { roughness: 0.5 }),
  );
  const crown = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.6, 0.5, 32),
    mat(0x0f172a, { roughness: 0.5 }),
  );
  crown.position.y = -0.28;
  const button = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 16), mat(p.c));
  button.position.y = 0.08;
  const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8), mat(p.c));
  tassel.position.set(0.8, -0.4, 0.5);
  cap.add(board, crown, button, tassel);
  cap.position.y = y + 0.25;
  cap.rotation.y = 0.5;
  cap.rotation.z = -0.08;
  g.add(cap);
  g.rotation.x = 0.25;
  g.rotation.y = -0.3;
  return g;
}

/** Six shapes in a ring, one per industry colour. */
function ring() {
  const g = new THREE.Group();
  const colors = [0xf97316, 0xf43f5e, 0xf59e0b, 0x0ea5e9, 0x8b5cf6, 0x10b981];
  const geos = [
    new THREE.IcosahedronGeometry(0.42, 0),
    new THREE.TorusGeometry(0.32, 0.13, 16, 40),
    new THREE.BoxGeometry(0.62, 0.62, 0.62),
    new THREE.CapsuleGeometry(0.22, 0.5, 6, 16),
    new THREE.OctahedronGeometry(0.46, 0),
    new THREE.ConeGeometry(0.4, 0.75, 32),
  ];
  geos.forEach((geo, i) => {
    const angle = (i / 6) * Math.PI * 2;
    const m = new THREE.Mesh(geo, mat(colors[i] ?? 0xffffff, { roughness: 0.4 }));
    m.position.set(Math.cos(angle) * 1.5, Math.sin(angle * 2) * 0.25, Math.sin(angle) * 1.5);
    m.rotation.set(angle, angle * 0.7, 0);
    g.add(m);
  });
  g.rotation.x = 0.45;
  return g;
}

const BUILDERS: Record<SceneKind, (p: (typeof PALETTE)[SceneKind]) => THREE.Group> = {
  restaurants: thali,
  salons: mirror,
  retail: giftBoxes,
  clinics: clinic,
  gyms: dumbbell,
  coaching: books,
  index: () => ring(),
};

export function ThreeScene({
  kind,
  label,
  className,
}: {
  kind: SceneKind;
  label: string;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      });
    } catch {
      return; // No WebGL: the hero's glow stays as the visual.
    }
    // Phones get a 1× canvas: the object is small there and a 3× buffer is what
    // makes a mid-range handset drop frames.
    const narrow = window.matchMedia("(max-width: 767px)").matches;
    renderer.setPixelRatio(narrow ? 1 : Math.min(window.devicePixelRatio, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.localClippingEnabled = true;
    el.appendChild(renderer.domElement);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
    camera.position.set(0, 0.6, 7.2);
    camera.lookAt(0, 0, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 1.1));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(3, 5, 4);
    scene.add(key);
    const fill = new THREE.DirectionalLight(PALETTE[kind].b, 0.9);
    fill.position.set(-4, -2, 3);
    scene.add(fill);

    const object = BUILDERS[kind](PALETTE[kind]);
    scene.add(object);
    const baseY = object.rotation.y;
    const baseX = object.rotation.x;

    const resize = () => {
      const { width, height } = el.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
    });
    io.observe(el);

    // Pointer parallax: a few degrees toward the cursor, eased.
    let targetX = 0;
    let targetY = 0;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      targetY = ((e.clientX - r.left) / r.width - 0.5) * 0.6;
      targetX = ((e.clientY - r.top) / r.height - 0.5) * 0.35;
    };
    const onLeave = () => {
      targetX = 0;
      targetY = 0;
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);

    let frame = 0;
    let t = 0;
    let last = 0;
    const FRAME_MS = 1000 / 30; // 30 fps is plenty for a slow turn and halves the GPU time.
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (!visible || now - last < FRAME_MS) return;
      last = now;
      if (!reduced.matches) t += 0.016;
      object.rotation.y += (baseY + t * 1.2 + targetY - object.rotation.y) * 0.1;
      object.rotation.x += (baseX + Math.sin(t * 1.4) * 0.06 + targetX - object.rotation.x) * 0.1;
      object.position.y = Math.sin(t * 1.1) * 0.12;
      renderer.render(scene, camera);
    };
    if (reduced.matches) {
      // One still frame; the loop only starts if the preference changes.
      renderer.render(scene, camera);
      reduced.addEventListener("change", () => {
        if (!reduced.matches && !frame) frame = requestAnimationFrame(tick);
      });
    } else {
      frame = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      scene.traverse((node) => {
        if (!(node instanceof THREE.Mesh)) return;
        const mesh = node as THREE.Mesh;
        mesh.geometry.dispose();
        if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
        else mesh.material.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [kind]);

  return <div ref={host} role="img" aria-label={label} className={cn("size-full", className)} />;
}
