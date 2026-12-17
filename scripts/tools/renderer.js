import * as THREE from 'three';

const SIZE = 1024;
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(SIZE, SIZE);
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const camera = new THREE.PerspectiveCamera(27, 1, 0.1, 60);
camera.position.set(2.9, 2.45, 4.0);
camera.lookAt(0, 0.85, 0);

function mat(color, options = {}) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: options.roughness ?? 0.58,
    metalness: options.metalness ?? 0.04,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1,
    side: options.side ?? THREE.FrontSide,
  });
}
function add(g, geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  return m;
}
function box(g, w, h, d, m, x=0, y=0, z=0, rx=0, ry=0, rz=0) { return add(g, new THREE.BoxGeometry(w, h, d), m, x, y, z, rx, ry, rz); }
function cyl(g, rt, rb, h, m, x=0, y=0, z=0, rx=0, ry=0, rz=0, seg=36) { return add(g, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z, rx, ry, rz); }
function sphere(g, r, m, x=0, y=0, z=0, sx=1, sy=1, sz=1) { const mesh = add(g, new THREE.SphereGeometry(r, 32, 24), m, x, y, z); mesh.scale.set(sx, sy, sz); return mesh; }
function torus(g, r, tube, m, x=0, y=0, z=0, rx=0, ry=0, rz=0, arc=Math.PI*2) { return add(g, new THREE.TorusGeometry(r, tube, 16, 48, arc), m, x, y, z, rx, ry, rz); }
function cone(g, r, h, m, x=0, y=0, z=0, rx=0, ry=0, rz=0, seg=36) { return add(g, new THREE.ConeGeometry(r, h, seg), m, x, y, z, rx, ry, rz); }
function lathe(g, pts, m, x=0, y=0, z=0) { return add(g, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 52), m, x, y, z); }
function shade(color, f) { return new THREE.Color(color).multiplyScalar(f); }
function light(color, f) { return new THREE.Color(color).lerp(new THREE.Color(0xffffff), f); }
const cream = mat(0xf2e8d8);
const dark = mat(0x2b2520);
const white = mat(0xf8f6ef);
const gold = mat(0xd7b46a, { metalness: 0.55, roughness: 0.32 });

function createScene() {
  const s = new THREE.Scene();
  s.add(new THREE.HemisphereLight(0xfff5e6, 0x5e4a3a, 1.35));
  const key = new THREE.DirectionalLight(0xffe4bd, 2.35);
  key.position.set(4.5, 7.5, 5.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -4.5; key.shadow.camera.right = 4.5; key.shadow.camera.top = 4.5; key.shadow.camera.bottom = -4.5;
  key.shadow.camera.near = 0.5; key.shadow.camera.far = 22; key.shadow.bias = -0.0004;
  s.add(key);
  const fill = new THREE.DirectionalLight(0xfffaf0, 0.8);
  fill.position.set(-5, 3.5, 4);
  s.add(fill);
  const rim = new THREE.DirectionalLight(0xffd2a0, 1.2);
  rim.position.set(-3, 3.5, -4.5);
  s.add(rim);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(3.8, 64), new THREE.ShadowMaterial({ color: 0x1d130e, opacity: 0.16 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
  return s;
}
function fitToFrame(g, target = 1.32) {
  g.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(g);
  const size = b.getSize(new THREE.Vector3());
  const c = b.getCenter(new THREE.Vector3());
  const scale = target / Math.max(size.x, size.y, size.z);
  g.scale.setScalar(scale);
  g.position.set(-c.x * scale, -b.min.y * scale, -c.z * scale);
}
function disposeScene(scene) {
  scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (!o.material) return; const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => m.dispose()); });
}

/* Helpers for batch 3 builders */
function tube(g, pts, radius, m, seg = 28) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  return add(g, new THREE.TubeGeometry(curve, seg, radius, 8, false), m);
}
function shapeMesh(g, shape, depth, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, bevel = 0.02) {
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 28 });
  geo.center();
  return add(g, geo, m, x, y, z, rx, ry, rz);
}
function physical(color, opacity = 0.58, extra = {}) {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: extra.roughness ?? 0.06,
    metalness: extra.metalness ?? 0,
    transparent: true,
    opacity,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}
function knob(g, x, y, z, r, bodyM, pointerM) {
  cyl(g, r, r, 0.17, bodyM, x, y, z, Math.PI / 2, 0, 0, 28);
  box(g, r * 0.16, r * 0.82, 0.03, pointerM, x, y + r * 0.32, z + 0.1);
}
function jack(g, x, y, z) {
  cyl(g, 0.075, 0.075, 0.06, mat(0x0d0e10, { roughness: 0.4 }), x, y, z, Math.PI / 2, 0, 0, 20);
  torus(g, 0.085, 0.022, mat(0xb9bdc1, { metalness: 0.7, roughness: 0.3 }), x, y, z + 0.02);
}
function fader(g, x, y, z, pos, trackM, capM) {
  box(g, 0.06, 0.64, 0.03, trackM, x, y, z);
  box(g, 0.16, 0.12, 0.09, capM, x, y + pos, z + 0.04);
}

/* 1. Loom & Line */
function rolledRug(g, main, accent, light, len = 2.0, r = 0.34, rotY = 0) {
  const sub = new THREE.Group();
  g.add(sub);
  cyl(sub, r, r, len, main, 0, r, 0, 0, 0, Math.PI / 2, 40);
  cyl(sub, r * 0.72, r * 0.72, len + 0.02, light, 0, r, 0, 0, 0, Math.PI / 2, 32);
  cyl(sub, r * 0.42, r * 0.42, len + 0.03, accent, 0, r, 0, 0, 0, Math.PI / 2, 28);
  cyl(sub, r * 0.16, r * 0.16, len + 0.04, mat(0x2a1f1a), 0, r, 0, 0, 0, Math.PI / 2, 20);
  for (const bx of [-len * 0.28, 0, len * 0.28]) {
    torus(sub, r + 0.008, 0.035, accent, bx, r, 0, 0, Math.PI / 2, 0, Math.PI * 2);
    torus(sub, r + 0.012, 0.018, light, bx + 0.06, r, 0, 0, Math.PI / 2, 0, Math.PI * 2);
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const f = cyl(sub, 0.018, 0.025, 0.26, light, len / 2 + 0.1, r + Math.cos(a) * r * 0.94, Math.sin(a) * r * 0.94, 0, 0, Math.PI / 2 - 0.15);
    f.castShadow = false;
  }
  sub.position.set(0, 0, 0);
  sub.rotation.y = rotY;
}
function buildLoom(g, v, color) {
  const c = mat(color, { roughness: 0.72 });
  const dark = mat(0x1c2b4a, { roughness: 0.7 });
  const lightM = mat(light(color, 0.45), { roughness: 0.78 });
  const cream = mat(0xefe5d2, { roughness: 0.82 });
  const wood = mat(0xb08a5e, { roughness: 0.65 });
  if (v === 0) {
    rolledRug(g, c, dark, cream, 2.15, 0.4, 0.16);
    g.rotation.y = -0.35;
    g.rotation.z = 0.06;
  } else if (v === 1) {
    // folded throw stack with fringe
    const cols = [c, cream, dark];
    for (let i = 0; i < 3; i++) {
      const m = i === 0 ? cols[2] : i === 1 ? c : lightM;
      box(g, 1.65 - i * 0.08, 0.26, 1.08 - i * 0.05, mat(m.color.getHex(), { roughness: 0.82 }), -i * 0.05, 0.14 + i * 0.27, 0, 0, (i - 1) * 0.08, 0);
      if (i === 2) box(g, 0.15, 0.27, 1.08, dark, 0.77, 0.14 + i * 0.27, 0, 0, 0, 0);
    }
    for (let i = 0; i < 12; i++) {
      cyl(g, 0.018, 0.025, 0.32, cream, -0.86, 0.12, -0.46 + i * 0.084, 0, 0, Math.PI / 2);
    }
    g.rotation.y = 0.4;
  } else if (v === 2) {
    // hanging table runner on dowel
    cyl(g, 0.06, 0.06, 2.2, wood, 0, 1.72, 0, 0, 0, Math.PI / 2, 20);
    box(g, 1.55, 1.42, 0.06, mat(0xeee4d0, { roughness: 0.8 }), 0, 0.82, 0, 0.02, 0, 0);
    box(g, 0.22, 1.42, 0.07, c, -0.35, 0.82, 0, 0.02, 0, 0);
    box(g, 0.22, 1.42, 0.07, c, 0.35, 0.82, 0, 0.02, 0, 0);
    box(g, 0.05, 1.42, 0.075, dark, 0, 0.82, 0, 0.02, 0, 0);
    for (let i = 0; i < 15; i++) cyl(g, 0.014, 0.02, 0.28, cream, -0.68 + i * 0.096, -0.04, 0.02, 0, 0, 0);
    torus(g, 0.07, 0.02, mat(0x6b5a3e), 0, 1.72, 0.27, 0, 0, 0);
    g.rotation.y = -0.25;
  } else if (v === 3) {
    // oat boucle cushion
    const cushion = sphere(g, 0.92, mat(0xe9dfca, { roughness: 0.95 }), 0, 0.42, 0, 1, 0.44, 1);
    cushion.rotation.y = 0.2;
    torus(g, 0.86, 0.055, mat(0xcabfa6, { roughness: 0.9 }), 0, 0.42, 0, Math.PI / 2, 0, 0);
    sphere(g, 0.11, mat(0xb5a78e, { roughness: 0.9 }), 0, 0.83, 0, 1, 0.5, 1);
    for (let i = 0; i < 28; i++) {
      const a = i * 2.399;
      const r = 0.2 + (i / 28) * 0.78;
      sphere(g, 0.075, i % 2 ? mat(0xd9ceb8, { roughness: 1 }) : mat(0xefe5d2, { roughness: 1 }), Math.cos(a) * r, 0.42 + 0.34 * Math.sqrt(Math.max(0, 1 - (r / 0.92) ** 2)), Math.sin(a) * r, 1, 0.8, 1);
    }
    g.rotation.y = 0.3;
  } else if (v === 4) {
    // pomegranate wall hanging with color blocks
    cyl(g, 0.055, 0.055, 2.0, wood, 0, 1.62, 0, 0, 0, Math.PI / 2, 20);
    const panel = box(g, 1.34, 1.9, 0.06, mat(0xf1e6d4, { roughness: 0.85 }), 0, 0.62, 0, 0, 0, 0);
    panel.castShadow = true;
    const blocks = [[-0.34, 1.22, 0.45, 0.42, 0xc96a6a], [0.2, 1.15, 0.4, 0.56, 0x7d2b3f], [-0.28, 0.66, 0.5, 0.44, 0xd99b9b], [0.24, 0.54, 0.42, 0.7, 0x9a3a4a], [-0.22, 0.05, 0.52, 0.4, 0x7d2b3f], [0.22, -0.18, 0.36, 0.45, 0xc96a6a]];
    for (const [bx, by, bw, bh, hex] of blocks) box(g, bw, bh, 0.03, mat(hex, { roughness: 0.85 }), bx, by - 0.25, 0.045);
    for (let i = 0; i < 18; i++) cyl(g, 0.014, 0.022, 0.34, i % 3 ? cream : dark, -0.67 + i * 0.079, -0.74, 0.02, 0, 0, 0);
    const cord = torus(g, 0.22, 0.025, wood, 0, 1.86, 0, 0, 0, Math.PI);
    g.rotation.y = 0.2;
  } else if (v === 5) {
    // undyed wool blanket folded thick
    const tones = [0xe7ddcb, 0xcabba3, 0xa99a82, 0x776b5b];
    for (let i = 0; i < 4; i++) {
      box(g, 1.48, 0.19, 1.05, mat(tones[i], { roughness: 0.95 }), (i - 1.5) * 0.05, 0.12 + i * 0.2, 0, 0, (i % 2 ? 0.06 : -0.05), 0);
    }
    for (let i = 0; i < 14; i++) cyl(g, 0.02, 0.028, 0.3, mat(tones[0], { roughness: 0.95 }), -0.74, 0.1, -0.42 + i * 0.065, 0, 0, Math.PI / 2);
    g.rotation.y = -0.35;
  } else if (v === 6) {
    // jute tote bag with indigo stripe
    const jute = mat(0xcdb58c, { roughness: 0.95 });
    box(g, 1.22, 1.16, 0.34, jute, 0, 0.68, 0);
    box(g, 0.3, 1.18, 0.36, mat(0x2c3f66, { roughness: 0.85 }), 0, 0.68, 0);
    box(g, 1.26, 0.1, 0.38, mat(0xb79f76, { roughness: 0.95 }), 0, 1.26, 0);
    const handleM = mat(0x7a5334, { roughness: 0.65 });
    const h1 = torus(g, 0.36, 0.055, handleM, -0.28, 1.5, 0.02, 0, 0, 0, Math.PI);
    const h2 = torus(g, 0.36, 0.055, handleM, 0.28, 1.5, -0.02, 0, 0, 0, Math.PI);
    h1.rotation.z = 0;
    g.rotation.y = 0.35;
  } else {
    // striped cotton rug partly unrolled
    const sheet = mat(0xeee3d1, { roughness: 0.88 });
    box(g, 1.95, 0.06, 1.15, sheet, -0.05, 0.03, 0);
    for (let i = 0; i < 5; i++) {
      box(g, 1.95, 0.02, 0.1 + (i % 2) * 0.04, mat(i % 2 ? 0x9a4a38 : 0x4f5668, { roughness: 0.9 }), -0.05, 0.065, -0.42 + i * 0.21);
    }
    cyl(g, 0.34, 0.34, 1.1, sheet, -1.05, 0.34, 0, 0, 0, Math.PI / 2, 32);
    cyl(g, 0.12, 0.12, 1.115, mat(0x9a4a38), -1.05, 0.34, 0, 0, 0, Math.PI / 2);
    for (let i = 0; i < 12; i++) cyl(g, 0.016, 0.022, 0.25, sheet, 0.93, 0.06, -0.47 + i * 0.085, 0, 0, Math.PI / 2);
    g.rotation.y = -0.2;
    g.rotation.x = 0.12;
  }
}

/* 2. Volta Supply */
function panelBase(g, w, h, color, accent = 0xff5a1f) {
  const dark = mat(0x17191c, { roughness: 0.45, metalness: 0.25 });
  box(g, w, h, 0.26, dark, 0, h / 2 + 0.08, 0);
  box(g, w + 0.03, 0.035, 0.28, mat(accent, { roughness: 0.40 }), 0, h * 0.92, 0);
  box(g, w + 0.03, 0.04, 0.28, mat(0x30343a), 0, 0.07, 0);
  for (const [sx, sy] of [[-w / 2 + 0.12, 0.2], [w / 2 - 0.12, 0.2], [-w / 2 + 0.12, h - 0.08], [w / 2 - 0.12, h - 0.08]]) {
    cyl(g, 0.04, 0.04, 0.04, mat(0xc9cccf, { metalness: 0.8, roughness: 0.3 }), sx, sy, 0.15, Math.PI / 2, 0, 0, 14);
  }
  return dark;
}
function buildVolta(g, v, color) {
  const accent = mat(0xff5a1f, { roughness: 0.45 });
  const cream = mat(0xf4f1e8, { roughness: 0.5 });
  const steel = mat(0xc9ccd0, { metalness: 0.75, roughness: 0.28 });
  const tick = mat(0xbfc2c5);
  if (v === 0) {
    panelBase(g, 1.35, 1.95, color);
    for (let i = 0; i < 3; i++) knob(g, -0.34 + i * 0.34, 1.36, 0.22, i === 1 ? 0.16 : 0.13, mat(0x272a2e), accent);
    box(g, 0.72, 0.08, 0.04, accent, 0, 1.02, 0.14);
    for (let i = 0; i < 4; i++) jack(g, -0.39 + i * 0.26, 0.56, 0.17);
    for (let i = 0; i < 5; i++) box(g, 0.025, 0.12, 0.02, cream, -0.44 + i * 0.22, 0.75, 0.14);
    sphere(g, 0.06, mat(0xff8a4c, { roughness: 0.3 }), 0.4, 0.84, 0.15, 1, 1, 0.6);
    cyl(g, 0.07, 0.07, 0.1, steel, 0, 0.34, 0.16, 0, 0, 0, 20);
  } else if (v === 1) {
    panelBase(g, 1.15, 1.95, color);
    for (let i = 0; i < 4; i++) knob(g, -0.36 + i * 0.24, 1.52, 0.22, 0.085, mat(0x272a2e), accent);
    knob(g, 0, 1.1, 0.25, 0.25, mat(0x272a2e), accent);
    torus(g, 0.31, 0.025, accent, 0, 1.1, 0.22);
    for (let i = 0; i < 3; i++) jack(g, -0.28 + i * 0.28, 0.46, 0.17);
    box(g, 0.62, 0.1, 0.05, cream, 0, 0.72, 0.13);
    sphere(g, 0.055, mat(0xff8a4c), -0.42, 0.72, 0.16, 1, 1, 0.6);
  } else if (v === 2) {
    panelBase(g, 1.9, 1.85, color);
    for (let i = 0; i < 8; i++) {
      const x = -0.76 + i * 0.217;
      box(g, 0.15, 0.54, 0.05, mat(0x24272b), x, 0.78, 0.15);
      box(g, 0.19, 0.35, 0.12, i % 2 ? accent : cream, x, 0.72 + (i % 3) * 0.045, 0.21);
      sphere(g, 0.045, mat(0xffb089), x, 0.41, 0.17, 1, 1, 0.6);
    }
    for (let i = 0; i < 3; i++) knob(g, -0.55 + i * 0.55, 1.38, 0.23, 0.13, mat(0x2a2d31), accent);
    box(g, 1.5, 0.08, 0.05, accent, 0, 1.58, 0.14);
  } else if (v === 3) {
    // spring tank echo: panel + spring tank cylinder behind/above
    cyl(g, 0.38, 0.38, 1.55, mat(0xc9a15a, { metalness: 0.65, roughness: 0.32 }), 0, 1.94, -0.25, 0, 0, Math.PI / 2, 32);
    for (let i = 0; i < 4; i++) torus(g, 0.395, 0.025, mat(0x8a6a35), -0.52 + i * 0.35, 1.94, -0.25, 0, Math.PI / 2, 0);
    panelBase(g, 1.32, 1.55, color);
    for (let i = 0; i < 3; i++) knob(g, -0.38 + i * 0.38, 1.18, 0.22, i === 1 ? 0.18 : 0.12, mat(0x272a2e), accent);
    for (let i = 0; i < 2; i++) jack(g, -0.22 + i * 0.44, 0.45, 0.17);
    box(g, 0.72, 0.07, 0.04, accent, 0, 0.84, 0.14);
    box(g, 0.45, 0.1, 0.05, cream, 0, 0.69, 0.14);
  } else if (v === 4) {
    panelBase(g, 0.78, 1.75, color);
    knob(g, 0, 1.25, 0.28, 0.24, mat(0x272a2e), accent);
    torus(g, 0.31, 0.025, accent, 0, 1.25, 0.25);
    knob(g, -0.17, 0.78, 0.22, 0.09, mat(0x272a2e), accent);
    knob(g, 0.17, 0.78, 0.22, 0.09, mat(0x272a2e), accent);
    jack(g, 0, 0.42, 0.17);
    sphere(g, 0.06, mat(0xff8a4c), 0.2, 1.62, 0.15, 1, 1, 0.6);
    box(g, 0.46, 0.06, 0.04, accent, 0, 0.58, 0.14);
  } else if (v === 5) {
    panelBase(g, 1.68, 1.75, color);
    for (let i = 0; i < 4; i++) {
      const x = -0.56 + i * 0.375;
      fader(g, x, 1.02, 0.15, 0.12 * (i - 1.5), mat(0x2c3034), i % 2 ? cream : accent);
      sphere(g, 0.045, mat(0xffb089), x, 1.48, 0.17, 1, 1, 0.6);
    }
    knob(g, -0.4, 0.45, 0.2, 0.11, mat(0x2a2d31), accent);
    knob(g, 0.4, 0.45, 0.2, 0.11, mat(0x2a2d31), accent);
    jack(g, -0.15, 0.32, 0.17); jack(g, 0.15, 0.32, 0.17);
    box(g, 1.32, 0.08, 0.05, accent, 0, 1.6, 0.14);
  } else if (v === 6) {
    panelBase(g, 1.2, 1.85, color);
    for (let i = 0; i < 2; i++) {
      cyl(g, 0.23, 0.23, 0.04, mat(0xf0e4c8, { roughness: 0.6 }), -0.28 + i * 0.56, 1.38, 0.15, Math.PI / 2, 0, 0, 28);
      torus(g, 0.24, 0.025, mat(0x272a2e), -0.28 + i * 0.56, 1.38, 0.18);
      box(g, 0.02, 0.2, 0.02, mat(0x8a2a1a), -0.28 + i * 0.56 + 0.05, 1.44, 0.19, 0, 0, -0.5);
    }
    knob(g, 0, 0.82, 0.26, 0.24, mat(0x272a2e), accent);
    torus(g, 0.32, 0.025, accent, 0, 0.82, 0.23);
    jack(g, -0.25, 0.39, 0.17); jack(g, 0.25, 0.39, 0.17);
    box(g, 0.52, 0.08, 0.04, cream, 0, 0.56, 0.14);
  } else {
    // headphone bench amp + headphones
    box(g, 1.55, 0.62, 1.02, mat(0x17191c, { roughness: 0.42, metalness: 0.2 }), 0, 0.31, 0);
    box(g, 1.58, 0.05, 1.05, accent, 0, 0.63, 0);
    knob(g, -0.38, 0.32, 0.54, 0.22, mat(0x2a2d31), accent);
    jack(g, 0.28, 0.34, 0.54); jack(g, 0.55, 0.34, 0.54);
    sphere(g, 0.05, mat(0xffa36a), 0.5, 0.53, 0.53, 1, 1, 0.6);
    const band = torus(g, 0.58, 0.075, mat(0x24272b, { roughness: 0.5 }), 0, 1.22, -0.1, 0, 0, 0, Math.PI);
    const cup1 = cyl(g, 0.28, 0.28, 0.2, mat(0x24272b), -0.58, 0.92, -0.1, 0, 0, Math.PI / 2, 32);
    const cup2 = cyl(g, 0.28, 0.28, 0.2, mat(0x24272b), 0.58, 0.92, -0.1, 0, 0, Math.PI / 2, 32);
    cyl(g, 0.19, 0.19, 0.215, accent, -0.58, 0.92, -0.1, 0, 0, Math.PI / 2, 28);
    cyl(g, 0.19, 0.19, 0.215, accent, 0.58, 0.92, -0.1, 0, 0, Math.PI / 2, 28);
    g.rotation.y = -0.4;
    g.rotation.x = 0.05;
  }
  if (v < 7) {
    g.rotation.y = -0.25;
    g.rotation.z = v === 2 ? -0.03 : 0.02;
  }
}

/* 3. Kora Spice House */
function spiceJar(g, color, opts = {}) {
  const w = opts.w ?? 0.62, h = opts.h ?? 1.05, jar = physical(0xf4ead8, 0.33, { roughness: 0.08 });
  lathe(g, [[0,0.08],[w*0.78,0.08],[w,0.22],[w, h*0.78],[w*0.82,h*0.9],[w*0.66,h*0.94],[0,h*0.94]], jar);
  const fillH = h * (opts.fill ?? 0.68);
  cyl(g, w * 0.8, w * 0.82, fillH, mat(color, { roughness: 0.85 }), 0, fillH / 2 + 0.1, 0, 0, 0, 0, 28);
  cyl(g, w * 0.66, w * 0.66, 0.12, opts.lid ?? mat(0x8a5a3c, { roughness: 0.55 }), 0, h * 0.98, 0, 0, 0, 0, 28);
  cyl(g, w * 0.74, w * 0.74, 0.09, mat(0xf5ecd9, { roughness: 0.8 }), 0, h * 0.5, 0.02, 0, 0, 0, 28);
  box(g, w * 0.7, 0.34, 0.02, mat(0xfbf3e4, { roughness: 0.8 }), 0, h * 0.5, w * 0.76);
  box(g, w * 0.52, 0.055, 0.022, mat(0xa52a36), 0, h * 0.56, w * 0.77);
  box(g, w * 0.42, 0.04, 0.022, mat(0x0f4c4b), 0, h * 0.46, w * 0.77);
}
function buildKora(g, v, color) {
  if (v === 0) {
    // saffron vial with threads
    const vial = physical(0xf3ecdc, 0.36, { roughness: 0.06 });
    lathe(g, [[0,0.08],[0.22,0.08],[0.25,0.22],[0.25,1.1],[0.16,1.32],[0.18,1.42],[0,1.42]], vial);
    for (let i = 0; i < 15; i++) {
      const a = i * 2.2;
      cyl(g, 0.012, 0.012, 0.36 + (i % 3) * 0.08, mat(0xb5361d, { roughness: 0.7 }), Math.cos(a) * 0.07, 0.62 + (i % 4) * 0.11, Math.sin(a) * 0.07, 0.2 * (i % 3 - 1), 0, 0.18 * (i % 2 ? 1 : -1), 8);
    }
    cyl(g, 0.225, 0.21, 0.2, mat(0x8a5a2a, { roughness: 0.55 }), 0, 1.52, 0, 0, 0, 0, 28);
    cyl(g, 0.23, 0.23, 0.045, mat(0xd0a154, { metalness: 0.55, roughness: 0.35 }), 0, 1.64, 0, 0, 0, 0, 28);
    box(g, 0.34, 0.42, 0.02, mat(0xf9efdc), 0, 0.62, 0.262);
    box(g, 0.24, 0.07, 0.022, mat(0xa52a36), 0, 0.72, 0.274);
    box(g, 0.18, 0.045, 0.022, mat(0x0f4c4b), 0, 0.63, 0.274);
    g.rotation.y = -0.2;
  } else if (v === 1) {
    // baharat tin
    const tin = mat(0x0f4c4b, { roughness: 0.45, metalness: 0.25 });
    cyl(g, 0.66, 0.66, 1.15, tin, 0, 0.66, 0, 0, 0, 0, 44);
    cyl(g, 0.69, 0.69, 0.12, mat(0xd9a21a, { roughness: 0.4, metalness: 0.3 }), 0, 1.28, 0, 0, 0, 0, 44);
    cyl(g, 0.585, 0.585, 0.72, mat(0xf6ebd4, { roughness: 0.8 }), 0, 0.7, 0, 0, 0, 0, 44);
    box(g, 0.9, 0.42, 0.03, mat(0xfbf4e5), 0, 0.86, 0.678);
    box(g, 0.68, 0.08, 0.035, mat(0xa52a36), 0, 0.98, 0.694);
    box(g, 0.5, 0.055, 0.035, mat(0xd9a21a), 0, 0.88, 0.694);
    box(g, 0.58, 0.045, 0.035, mat(0x0f4c4b), 0, 0.79, 0.694);
    torus(g, 0.6, 0.035, mat(0xd9a21a, { metalness: 0.4, roughness: 0.4 }), 0, 1.04, 0, Math.PI / 2, 0, 0);
    g.rotation.y = 0.25;
  } else if (v === 2) {
    // kashmiri chilli stand-up pouch
    const pouchM = mat(color, { roughness: 0.72 });
    lathe(g, [[0,0],[0.63,0],[0.72,0.16],[0.62,1.05],[0.48,1.34],[0,1.36]], pouchM);
    box(g, 0.86, 0.12, 0.09, mat(0x8a2318), 0, 1.4, 0);
    for (let i = 0; i < 8; i++) box(g, 0.02, 0.11, 0.1, mat(0xd9a21a), -0.35 + i * 0.1, 1.4, 0);
    box(g, 0.6, 0.42, 0.025, mat(0xfbf3e3), 0, 0.82, 0.664);
    box(g, 0.46, 0.075, 0.03, mat(0xa52a36), 0, 0.93, 0.678);
    box(g, 0.36, 0.05, 0.03, mat(0x0f4c4b), 0, 0.83, 0.678);
    const scoop = lathe(g, [[0,0],[0.12,0.02],[0.19,0.13],[0.14,0.15],[0.07,0.06],[0,0.05]], mat(0xd0a154, { metalness: 0.5, roughness: 0.35 }));
    scoop.position.set(0.78, 0.08, 0.26); scoop.rotation.z = -0.6;
    g.rotation.y = -0.22;
  } else if (v === 3) {
    // rose petal sugar jar
    const jar = physical(0xf5e8e1, 0.34, { roughness: 0.08 });
    lathe(g, [[0,0.06],[0.58,0.06],[0.72,0.2],[0.72,0.95],[0.56,1.06],[0.48,1.1],[0,1.1]], jar);
    cyl(g, 0.58, 0.6, 0.72, mat(color, { roughness: 0.9 }), 0, 0.55, 0, 0, 0, 0, 30);
    cyl(g, 0.5, 0.53, 0.15, mat(0x8a5a3c, { roughness: 0.6 }), 0, 1.16, 0, 0, 0, 0, 30);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.1;
      sphere(g, 0.11 + (i % 2) * 0.03, mat(0xd98a98, { roughness: 0.8 }), Math.cos(a) * 0.4, 0.2 + (i % 3) * 0.03, Math.sin(a) * 0.4, 1, 0.35, 1);
    }
    box(g, 0.58, 0.34, 0.03, mat(0xfbf2e2), 0, 0.7, 0.735);
    box(g, 0.42, 0.06, 0.035, mat(0xa52a36), 0, 0.79, 0.75);
    g.rotation.y = 0.2;
  } else if (v === 4) {
    // black lime jar with dried limes inside
    const jar = physical(0xe9e4d4, 0.38, { roughness: 0.08 });
    lathe(g, [[0,0.06],[0.62,0.06],[0.72,0.2],[0.72,1.05],[0.58,1.16],[0.5,1.18],[0,1.18]], jar);
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4;
      sphere(g, 0.25, mat(0x4f4a34, { roughness: 0.95 }), Math.cos(a) * 0.3, 0.32 + (i % 2) * 0.22, Math.sin(a) * 0.3, 1, 1.2, 1);
    }
    cyl(g, 0.56, 0.54, 0.16, mat(0x2a2824, { roughness: 0.5 }), 0, 1.24, 0, 0, 0, 0, 30);
    box(g, 0.6, 0.32, 0.03, mat(0xf8eedb), 0, 0.68, 0.735);
    box(g, 0.42, 0.055, 0.035, mat(0x0f4c4b), 0, 0.77, 0.75);
    g.rotation.y = -0.2;
  } else if (v === 5) {
    // garam masala rectangular tin
    const tinM = mat(0xd9a21a, { roughness: 0.42, metalness: 0.3 });
    box(g, 1.2, 1.28, 0.82, tinM, 0, 0.7, 0);
    box(g, 1.24, 0.13, 0.86, mat(0x0f4c4b, { roughness: 0.4, metalness: 0.2 }), 0, 1.38, 0);
    box(g, 0.92, 0.84, 0.03, mat(0xfbf3e3, { roughness: 0.82 }), 0, 0.72, 0.43);
    box(g, 0.76, 0.12, 0.035, mat(0xa52a36), 0, 0.96, 0.45);
    box(g, 0.56, 0.07, 0.035, mat(0x0f4c4b), 0, 0.8, 0.45);
    box(g, 0.4, 0.05, 0.035, mat(0x0f4c4b), 0, 0.62, 0.45);
    box(g, 0.24, 0.24, 0.04, mat(0xd9a21a), 0.28, 0.52, 0.45, 0, 0, 0.2);
    g.rotation.y = 0.24;
  } else if (v === 6) {
    // sumac bowl with mound and spoon
    const bowl = mat(0xefe4cb, { roughness: 0.6 });
    lathe(g, [[0,0.06],[0.42,0.06],[0.66,0.22],[0.92,0.46],[0.86,0.52],[0.62,0.34],[0.36,0.16],[0,0.16]], bowl);
    torus(g, 0.88, 0.035, mat(0x0f4c4b), 0, 0.5, 0, Math.PI / 2, 0, 0);
    sphere(g, 0.68, mat(color, { roughness: 0.95 }), 0, 0.44, 0, 1, 0.34, 1);
    const spoon = new THREE.Group(); g.add(spoon);
    cyl(spoon, 0.06, 0.075, 1.1, mat(0x7a5334, { roughness: 0.6 }), 0, 0, 0, 0, 0, Math.PI / 2, 16);
    sphere(spoon, 0.22, mat(0x7a5334, { roughness: 0.6 }), 0.58, 0, 0, 1, 0.35, 0.75);
    spoon.position.set(0.15, 0.74, 0.15); spoon.rotation.z = -0.52; spoon.rotation.y = 0.3;
    g.rotation.y = -0.2;
  } else {
    // cardamom jar with pods
    const jar = physical(0xe8ead9, 0.36, { roughness: 0.08 });
    lathe(g, [[0,0.06],[0.5,0.06],[0.65,0.2],[0.65,1.1],[0.5,1.24],[0.42,1.28],[0,1.28]], jar);
    for (let i = 0; i < 12; i++) {
      const a = i * 2.1, r = 0.18 + (i % 3) * 0.12;
      sphere(g, 0.12, mat(i % 3 ? 0x6f9a58 : 0x8ab36a, { roughness: 0.8 }), Math.cos(a) * r, 0.24 + (i % 4) * 0.16, Math.sin(a) * r, 0.8, 1.25, 0.8).rotation.z = 0.3 * (i % 2 ? 1 : -1);
    }
    cyl(g, 0.48, 0.46, 0.13, mat(0x8a5a3c, { roughness: 0.6 }), 0, 1.34, 0, 0, 0, 0, 30);
    box(g, 0.56, 0.3, 0.03, mat(0xf8eedb), 0, 0.68, 0.665);
    box(g, 0.42, 0.055, 0.035, mat(0xa52a36), 0, 0.77, 0.68);
    g.rotation.y = 0.2;
  }
}

/* 4. Tidewater Chart Co. */
function chartSheet(g, w, h, color, accent = 0xc24622) {
  const paper = mat(0xf4f2e4, { roughness: 0.85 });
  box(g, w, 0.045, h, paper, 0, 0.03, 0);
  box(g, w * 0.9, 0.012, h * 0.84, mat(0xdce9e3, { roughness: 0.9 }), 0, 0.056, 0);
  // coast blob
  const coast = new THREE.Shape();
  coast.moveTo(-w * 0.36, -h * 0.28);
  coast.bezierCurveTo(-w * 0.18, -h * 0.42, w * 0.05, -h * 0.26, w * 0.12, -h * 0.1);
  coast.bezierCurveTo(w * 0.2, h * 0.06, w * 0.1, h * 0.24, w * 0.3, h * 0.34);
  coast.lineTo(w * 0.42, h * 0.38);
  coast.lineTo(w * 0.42, -h * 0.42);
  coast.lineTo(-w * 0.42, -h * 0.42);
  coast.closePath();
  shapeMesh(g, coast, 0.012, mat(color, { roughness: 0.85 }), 0, 0.07, 0, -Math.PI / 2, 0, 0, 0.002);
  for (let i = 0; i < 7; i++) {
    torus(g, 0.1 + i * 0.11, 0.012, mat(0x2a6f8e, { roughness: 0.8 }), -w * 0.12, 0.07, -h * 0.05, Math.PI / 2, 0, 0, 1.8);
  }
  for (let i = 0; i < 14; i++) {
    const sx = -w * 0.38 + (i % 7) * w * 0.11, sz = -h * 0.3 + Math.floor(i / 7) * h * 0.44;
    sphere(g, 0.032, mat(0x0d2c3a), sx, 0.09, sz, 1, 0.5, 1);
  }
  box(g, w * 0.86, 0.015, 0.03, mat(accent), 0, 0.08, h * 0.36);
  box(g, w * 0.22, 0.02, 0.06, mat(accent), 0, 0.085, -h * 0.3);
}
function compass(g, x, y, z, s = 0.42) {
  cyl(g, s, s, 0.14, mat(0xc9a154, { metalness: 0.7, roughness: 0.3 }), x, y, z, 0, 0, 0, 32);
  cyl(g, s * 0.82, s * 0.82, 0.03, mat(0xf3eedc, { roughness: 0.5 }), x, y + 0.085, z, 0, 0, 0, 32);
  torus(g, s * 0.88, 0.035, mat(0x8a6a35, { metalness: 0.6, roughness: 0.35 }), x, y + 0.09, z, Math.PI / 2, 0, 0);
  box(g, s * 0.08, 0.03, s * 1.45, mat(0xc24622), x, y + 0.11, z, 0, 0.6, 0);
  box(g, s * 0.08, 0.03, s * 1.45, mat(0x0d2c3a), x, y + 0.105, z, 0, 0.6 + Math.PI / 2, 0);
  sphere(g, s * 0.12, mat(0xc9a154, { metalness: 0.7 }), x, y + 0.14, z, 1, 0.5, 1);
  torus(g, s * 0.45, 0.03, mat(0xc9a154, { metalness: 0.6 }), x, y, z - s - 0.08, 0, 0, 0);
}
function buildTidewater(g, v, color) {
  const paper = mat(0xf4f2e4, { roughness: 0.85 });
  const wood = mat(0x8a6a4a, { roughness: 0.7 });
  const blue = mat(0x1f6f8b, { roughness: 0.7 });
  const navy = mat(0x0d2c3a, { roughness: 0.65 });
  const brass = mat(0xc9a154, { metalness: 0.72, roughness: 0.3 });
  const accent = mat(0xc24622, { roughness: 0.65 });
  if (v === 0) {
    // rolled chart with compass
    cyl(g, 0.27, 0.27, 1.75, paper, -0.15, 0.42, 0, 0, 0, Math.PI / 2, 36);
    cyl(g, 0.12, 0.12, 1.88, mat(0xe9e2cf), -0.15, 0.42, 0, 0, 0, Math.PI / 2, 24);
    cyl(g, 0.06, 0.06, 1.92, navy, -0.15, 0.42, 0, 0, 0, Math.PI / 2, 16);
    for (const bx of [-0.62, 0.32]) torus(g, 0.278, 0.036, accent, bx, 0.42, 0, 0, Math.PI / 2, 0, Math.PI * 2);
    torus(g, 0.285, 0.028, blue, -0.15, 0.42, 0, 0, Math.PI / 2, 0, Math.PI * 2);
    box(g, 0.42, 0.3, 0.03, mat(0xbfe3df), 0.34, 0.42, 0.272, 0, 0, 0.05);
    box(g, 0.28, 0.07, 0.035, accent, 0.34, 0.47, 0.29, 0, 0, 0.05);
    compass(g, 0.82, 0.09, 0.62, 0.34);
    g.rotation.y = -0.28;
  } else if (v === 1) {
    // folded coastal chart standing accordion
    const chartG = new THREE.Group(); g.add(chartG);
    for (let i = 0; i < 3; i++) {
      const panel = new THREE.Group(); chartG.add(panel);
      box(panel, 0.66, 1.38, 0.05, paper, 0, 0.72, 0);
      box(panel, 0.54, 1.24, 0.02, mat(i === 1 ? 0xcfe4df : 0xdcebe7, { roughness: 0.9 }), 0, 0.72, 0.035);
      if (i === 0) {
        for (let k = 0; k < 3; k++) torus(panel, 0.1 + k * 0.07, 0.014, blue, 0.02, 0.55 + k * 0.17, 0.055, 0, 0, 0, Math.PI);
        sphere(panel, 0.055, accent, -0.1, 1.12, 0.06, 1, 0.5, 1);
        box(panel, 0.3, 0.035, 0.025, navy, 0.02, 1.24, 0.055);
      } else if (i === 1) {
        box(panel, 0.32, 0.055, 0.03, blue, -0.09, 0.84, 0.055, 0, 0, 0.32);
        box(panel, 0.22, 0.045, 0.03, navy, 0.12, 1.04, 0.055, 0, 0, 0.32);
        for (let k = 0; k < 4; k++) sphere(panel, 0.032, k % 2 ? accent : navy, 0.12 + Math.sin(k * 1.4) * 0.12, 0.5 + k * 0.12, 0.056, 1, 0.5, 1);
      } else {
        for (let k = 0; k < 4; k++) torus(panel, 0.07 + k * 0.055, 0.012, navy, -0.02, 0.68 + k * 0.11, 0.055, 0, 0, 0, 4.4);
        box(panel, 0.36, 0.04, 0.026, accent, 0, 1.28, 0.055, 0, 0, -0.16);
      }
      panel.position.set(-0.62 + i * 0.62, 0, i === 1 ? 0.12 : -0.04);
      panel.rotation.y = i === 1 ? -0.34 : 0.34;
    }
    chartG.rotation.x = 0.08;
    g.rotation.y = -0.18;
  } else if (v === 2) {
    // large passage chart with compass rose and weights
    box(g, 2.0, 0.05, 1.45, paper, 0, 0.04, 0);
    box(g, 1.82, 0.015, 1.26, mat(0xd4e7e1), 0, 0.07, 0);
    // stylized cape land mass
    box(g, 0.7, 0.02, 1.0, mat(0xbfd9cf), 0.56, 0.085, -0.02, 0, 0.2, 0);
    box(g, 0.22, 0.02, 0.5, mat(0xa8c9bc), 0.7, 0.09, 0.28, 0, -0.3, 0);
    for (let i = 0; i < 3; i++) torus(g, 0.26 + i * 0.16, 0.013, blue, -0.34, 0.09, 0.02, Math.PI / 2, 0, 0, 4.2);
    torus(g, 0.34, 0.02, accent, -0.34, 0.1, 0.02, Math.PI / 2, 0, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      box(g, 0.08, 0.02, 0.38, i % 2 ? accent : navy, -0.34 + Math.sin(a) * 0.2, 0.1, 0.02 + Math.cos(a) * 0.2, 0, a, 0);
    }
    sphere(g, 0.12, mat(0xd7b46a), -0.34, 0.17, 0.02, 1, 0.5, 1);
    // brass weights
    cyl(g, 0.18, 0.2, 0.16, brass, 0.82, 0.15, 0.55, 0, 0, 0, 24);
    sphere(g, 0.1, brass, 0.82, 0.27, 0.55, 1, 0.8, 1);
    cyl(g, 0.14, 0.16, 0.13, brass, -0.78, 0.13, -0.48, 0, 0, 0, 24);
    g.rotation.y = -0.16;
    g.rotation.x = 0.18;
  } else if (v === 3) {
    // polar chart in a standing frame on wooden feet
    const cg = new THREE.Group(); g.add(cg);
    box(cg, 1.62, 1.95, 0.12, navy, 0, 1.08, 0);
    box(cg, 1.42, 1.75, 0.06, paper, 0, 1.08, 0.07);
    box(cg, 1.24, 1.57, 0.03, mat(0xd7e8ee, { roughness: 0.9 }), 0, 1.08, 0.105);
    for (let i = 0; i < 5; i++) torus(cg, 0.17 + i * 0.11, 0.022, mat(i % 2 ? 0x3a7d98 : 0x1f6f8b), -0.1, 1.18 - i * 0.045, 0.135, 0, 0, 0, Math.PI * 2);
    sphere(cg, 0.17, mat(0xf4f2e4, { roughness: 0.85 }), -0.1, 1.18, 0.155, 1, 0.82, 0.3);
    for (let i = 0; i < 5; i++) sphere(cg, 0.03, accent, 0.34 - i * 0.16, 0.54 + i * 0.16, 0.14, 1, 1, 0.5);
    box(cg, 1.28, 0.045, 0.035, accent, 0, 0.47, 0.135);
    box(cg, 0.52, 0.14, 0.03, mat(0xc9a154, { metalness: 0.65, roughness: 0.3 }), 0.3, 1.8, 0.13);
    box(cg, 0.22, 0.12, 0.56, wood, -0.56, 0.06, 0.05);
    box(cg, 0.22, 0.12, 0.56, wood, 0.56, 0.06, 0.05);
    cg.rotation.x = -0.06;
    g.rotation.y = -0.22;
  } else if (v === 4) {
    // open bi-fold pocket chart with blue cover
    const cg = new THREE.Group(); g.add(cg);
    box(cg, 1.46, 1.14, 0.06, navy, 0, 0.78, -0.1);
    box(cg, 1.36, 1.04, 0.05, paper, -0.35, 0.78, 0.02);
    box(cg, 1.36, 1.04, 0.05, mat(0xf4f2e4), 0.35, 0.78, 0.03);
    box(cg, 1.16, 0.84, 0.02, mat(0xcfe4df), -0.35, 0.78, 0.055);
    box(cg, 1.16, 0.84, 0.02, mat(0xd9ebe6), 0.35, 0.78, 0.065);
    torus(cg, 0.24, 0.025, blue, -0.42, 0.82, 0.08, 0, 0, 0);
    torus(cg, 0.15, 0.02, blue, -0.42, 0.82, 0.085, 0, 0, 0);
    sphere(cg, 0.09, mat(0xbfd9cf), -0.08, 0.96, 0.08, 1, 0.7, 0.3);
    for (let k = 0; k < 4; k++) sphere(cg, 0.03, accent, 0.14 + k * 0.13, 0.6 + k * 0.12, 0.085, 1, 1, 0.5);
    box(cg, 0.025, 0.5, 0.02, accent, 0.08, 0.82, 0.095, 0, 0, 0.6);
    box(cg, 0.14, 0.88, 0.04, accent, -0.72, 0.78, 0.03);
    box(cg, 0.5, 0.14, 0.03, mat(0xfbf4e4), 0.38, 0.46, 0.095);
    sphere(cg, 0.06, brass, 0, 0.78, 0.11, 1, 0.4, 1);
    cg.rotation.x = 0.16;
    g.rotation.y = 0.2;
  } else if (v === 5) {
    // current study flat chart with arrows + parallel ruler
    box(g, 2.0, 0.05, 1.4, paper, 0, 0.03, 0);
    box(g, 1.82, 0.015, 1.22, mat(0xdcebe7), 0, 0.06, 0);
    for (let i = 0; i < 8; i++) {
      const x = -0.72 + (i % 4) * 0.48, z = -0.36 + Math.floor(i / 4) * 0.72;
      const arrow = new THREE.Group(); g.add(arrow);
      box(arrow, 0.34, 0.025, 0.045, mat(i % 2 ? 0x1f6f8b : 0x0d2c3a), 0, 0, 0);
      cone(arrow, 0.075, 0.18, mat(i % 2 ? 0x1f6f8b : 0x0d2c3a), 0.26, 0, 0, 0, 0, -Math.PI / 2);
      arrow.position.set(x, 0.09, z); arrow.rotation.y = 0.45 * (i % 3 - 1);
      // arrow slats
      arrow.children.forEach((c) => { c.scale.y = 0.4; });
    }
    // parallel ruler
    box(g, 1.5, 0.055, 0.16, brass, 0.08, 0.16, -0.46, 0, 0.12, 0);
    box(g, 1.5, 0.055, 0.16, brass, 0.08, 0.16, 0.46, 0, 0.12, 0);
    cyl(g, 0.05, 0.05, 0.82, brass, 0.72, 0.17, 0, 0, 0, 0, 16);
    g.rotation.y = -0.12;
    g.rotation.x = 0.2;
  } else if (v === 6) {
    // lighthouse road chart + compass + small lighthouse model
    box(g, 1.95, 0.05, 1.25, paper, 0, 0.03, 0);
    box(g, 1.78, 0.015, 1.08, mat(0xd8e7df), 0, 0.06, 0);
    for (let i = 0; i < 4; i++) {
      cyl(g, 0.12, 0.18, 0.5, i % 2 ? mat(0xf4f2e4) : mat(0xc24622), -0.68 + i * 0.45, 0.34, -0.2, 0, 0, 0, 20);
      cyl(g, 0.15, 0.15, 0.08, mat(0x0d2c3a), -0.68 + i * 0.45, 0.63, -0.2, 0, 0, 0, 20);
      sphere(g, 0.05, mat(0xf2b84b, { roughness: 0.3 }), -0.68 + i * 0.45, 0.7, -0.2, 1, 0.8, 1);
    }
    box(g, 1.42, 0.02, 0.05, accent, 0, 0.085, 0.16, 0, 0.05, 0);
    compass(g, 0.6, 0.17, 0.3, 0.27);
    g.rotation.y = -0.2;
    g.rotation.x = 0.16;
  } else {
    // soundings folio: four folded sheets in a portfolio with string tie
    for (let i = 0; i < 4; i++) {
      box(g, 1.4 - i * 0.02, 0.075, 1.02 - i * 0.015, i === 0 ? mat(0x1f6f8b) : i === 1 ? paper : i === 2 ? mat(0xd6e6e0) : paper, -0.06 + i * 0.04, 0.09 + i * 0.08, 0.02 - i * 0.015, 0, (i % 2 ? 0.07 : -0.06), 0);
    }
    box(g, 0.36, 0.32, 0.02, mat(0xfbf4e4), 0.26, 0.39, 0.52, 0, -0.06, 0);
    box(g, 0.24, 0.055, 0.025, accent, 0.26, 0.44, 0.535, 0, -0.06, 0);
    box(g, 0.18, 0.04, 0.025, navy, 0.26, 0.36, 0.535, 0, -0.06, 0);
    torus(g, 0.09, 0.022, mat(0xc24622), -0.22, 0.46, 0.25, Math.PI / 2, 0, 0);
    g.rotation.y = -0.18;
  }
}

/* 5. Aki Bonsai Studio */
function potLathe(g, pts, color, y = 0) { lathe(g, pts, mat(color, { roughness: 0.62 }), 0, y, 0); }
function foliagePad(g, x, y, z, r, m, sy = 0.48) { return sphere(g, r, m, x, y, z, 1.12, sy, 1.12); }
function trunk(g, pts, r, m) { return tube(g, pts, r, m, 26); }
function buildAki(g, v, color) {
  const bark = mat(0x6a5140, { roughness: 0.92 });
  const darkBark = mat(0x493a30, { roughness: 0.95 });
  const green = mat(color, { roughness: 0.82 });
  const deepGreen = mat(shade(color, 0.72).getHex(), { roughness: 0.85 });
  const lightGreen = mat(light(color, 0.28).getHex(), { roughness: 0.82 });
  const soil = mat(0x3b342b, { roughness: 1 });
  const stone = mat(0x878b84, { roughness: 0.9 });
  const moss = mat(0x71845a, { roughness: 1 });
  if (v === 0) {
    // cascade juniper in dark bowl, trunk arcs over edge
    potLathe(g, [[0,0.12],[0.52,0.12],[0.64,0.26],[0.72,0.62],[0.62,0.66],[0.56,0.36],[0,0.28]], 0x3d403d, 0.02);
    cyl(g, 0.54, 0.54, 0.06, soil, 0, 0.42, 0, 0, 0, 0, 32);
    trunk(g, [[-0.1,0.44,-0.05],[-0.16,0.86,0],[-0.04,1.22,0.04],[0.34,1.32,0.08],[0.72,1.1,0.1],[0.9,0.68,0.12]], 0.085, bark);
    trunk(g, [[0.36,1.32,0.08],[0.62,1.5,0.02],[0.88,1.42,-0.02]], 0.055, bark);
    foliagePad(g, -0.24, 1.08, 0, 0.3, deepGreen, 0.42);
    foliagePad(g, 0.06, 1.48, 0.02, 0.36, green, 0.4);
    foliagePad(g, 0.62, 1.58, 0.02, 0.34, deepGreen, 0.42);
    foliagePad(g, 0.82, 1.16, 0.1, 0.28, green, 0.46);
    foliagePad(g, 0.96, 0.68, 0.12, 0.25, deepGreen, 0.5);
    foliagePad(g, 0.82, 0.34, 0.14, 0.2, green, 0.5);
    for (let i = 0; i < 5; i++) sphere(g, 0.05, mat(0x6c7d8a), 0.9 - i * 0.05, 0.8 - i * 0.12, 0.25, 0.6, 1.3, 0.6);
    box(g, 0.85, 0.16, 0.72, mat(0x2c2e2b), 0, 0.12, 0);
    g.rotation.y = -0.25;
  } else if (v === 1) {
    // trident maple broom canopy in pale celadon oval pot
    const potM = mat(0xb9cdbf, { roughness: 0.45 });
    cyl(g, 0.78, 0.66, 0.46, potM, 0, 0.32, 0.24, 0, 0, 0, 40);
    cyl(g, 0.68, 0.68, 0.06, soil, 0, 0.57, 0.24, 0, 0, 0, 32);
    trunk(g, [[0,0.58,0.24],[-0.03,1.0,0.22],[0.02,1.42,0.2]], 0.1, bark);
    const tips = [[-0.62,1.72],[-0.4,1.9],[0.04,1.94],[0.46,1.88],[0.68,1.68],[-0.5,1.55],[0.5,1.52]];
    for (const [tx, ty] of tips) {
      tube(g, [[0, 1.36, 0.2], [tx * 0.45, 1.52, 0.2], [tx * 0.85, ty - 0.12, 0.21], [tx, ty, 0.22]], 0.03, bark, 16);
      for (let k = 0; k < 3; k++) {
        const a = k * 2.1 + tx;
        sphere(g, 0.23, k === 1 ? lightGreen : green, tx + Math.cos(a) * 0.14, ty + Math.sin(a) * 0.08, 0.22 + Math.sin(a) * 0.12, 1, 0.55, 1);
      }
    }
    sphere(g, 0.3, green, 0, 1.94, 0.22, 1.1, 0.5, 1.1);
    for (let i = 0; i < 8; i++) sphere(g, 0.055, mat(i % 2 ? 0xd07a3a : 0xb85a2a), Math.cos(i * 1.9) * 0.65, 1.78 + (i % 3) * 0.15, 0.22 + Math.sin(i * 1.9) * 0.36, 1, 0.55, 1);
    g.rotation.y = 0.25;
  } else if (v === 2) {
    // black pine in shallow rectangular pot with layered pads
    box(g, 1.55, 0.34, 1.0, mat(0x5f5a50, { roughness: 0.7 }), 0, 0.19, 0);
    box(g, 1.4, 0.08, 0.86, mat(0x2f2c26, { roughness: 0.75 }), 0, 0.36, 0);
    box(g, 1.4, 0.07, 0.86, soil, 0, 0.42, 0);
    trunk(g, [[0.1,0.44,0.05],[0.18,0.82,0.02],[-0.06,1.16,0.02],[-0.02,1.5,0], [0.08,1.78,0]], 0.11, darkBark);
    tube(g, [[0.12,0.88,0.02],[0.42,0.96,0],[0.72,1.04,0]], 0.05, darkBark, 16);
    tube(g, [[-0.02,1.22,0.02],[-0.36,1.32,0],[-0.62,1.44,0]], 0.045, darkBark, 16);
    tube(g, [[0.02,1.56,0],[0.3,1.64,0],[0.5,1.74,0]], 0.04, darkBark, 16);
    foliagePad(g, 0.68, 1.08, 0, 0.4, deepGreen, 0.34);
    foliagePad(g, -0.58, 1.48, 0, 0.38, deepGreen, 0.34);
    foliagePad(g, 0.44, 1.82, 0, 0.36, deepGreen, 0.32);
    foliagePad(g, -0.1, 2.02, 0, 0.44, green, 0.34);
    for (let i = 0; i < 8; i++) sphere(g, 0.16, i % 2 ? green : deepGreen, Math.cos(i * 1.7) * 0.55, 1.54 + (i % 4) * 0.12, Math.sin(i * 1.7) * 0.3, 1, 0.35, 1);
    g.rotation.y = 0.22;
  } else if (v === 3) {
    // cork bark elm in cream oval pot, rounded canopy
    const potM = mat(0xdcd4c0, { roughness: 0.5 });
    cyl(g, 0.7, 0.6, 0.4, potM, 0, 0.28, 0.16, 0, 0, 0, 40);
    cyl(g, 0.6, 0.6, 0.06, soil, 0, 0.5, 0.16, 0, 0, 0, 32);
    trunk(g, [[0.04,0.52,0.16],[0.14,0.86,0.14],[0.02,1.2,0.14]], 0.12, darkBark);
    for (let i = 0; i < 4; i++) torus(g, 0.115 - i * 0.005, 0.028, bark, 0.07 + (i % 2) * 0.04, 0.62 + i * 0.14, 0.14, Math.PI / 2, 0, 0);
    tube(g, [[0.04,1.12,0.14],[-0.36,1.34,0.12],[-0.56,1.58,0.12]], 0.045, darkBark, 16);
    tube(g, [[0.04,1.12,0.14],[0.34,1.38,0.15],[0.52,1.62,0.14]], 0.045, darkBark, 16);
    for (let i = 0; i < 12; i++) {
      const a = i * 2.2, r = 0.16 + (i % 3) * 0.16;
      sphere(g, 0.27, i % 3 === 0 ? lightGreen : green, Math.cos(a) * r * 1.2, 1.62 + (i % 0.4) * 0.4 + Math.sin(i) * 0.12, 0.14 + Math.sin(a) * r * 0.7, 1.05, 0.6, 1.05);
    }
    g.rotation.y = -0.25;
  } else if (v === 4) {
    // shohin azalea in small glazed pot with flowers
    const potM = mat(0x4e6670, { roughness: 0.4 });
    cyl(g, 0.5, 0.4, 0.32, potM, 0, 0.22, 0, 0, 0, 0, 36);
    cyl(g, 0.4, 0.4, 0.06, soil, 0, 0.39, 0, 0, 0, 32);
    trunk(g, [[0,0.4,0],[-0.18,0.72,0.02],[-0.02,1.02,0.02],[0.28,1.18,0],[0.16,1.44,0]], 0.065, bark);
    tube(g, [[-0.02,1.0,0.02],[-0.34,1.14,0],[-0.5,1.32,0]], 0.035, bark, 14);
    tube(g, [[0.1,1.12,0], [0.02,1.32,0.02]], 0.035, bark, 14);
    for (let i = 0; i < 10; i++) {
      const a = i * 1.9, r = 0.14 + (i % 3) * 0.12;
      foliagePad(g, Math.cos(a) * r * 1.2, 1.16 + (i % 4) * 0.11, Math.sin(a) * r * 0.7, 0.24, i % 2 ? green : deepGreen, 0.55);
    }
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4, r = 0.12 + (i % 4) * 0.1;
      sphere(g, 0.07, mat(i % 2 ? 0xe08a9a : 0xd96a80, { roughness: 0.65 }), Math.cos(a) * r * 1.3, 1.3 + (i % 5) * 0.08, 0.03 + Math.sin(a) * r * 0.65, 1, 0.7, 1);
    }
    g.rotation.y = 0.2;
  } else if (v === 5) {
    // literati cedar in tall narrow pot, slender leaning trunk
    cyl(g, 0.42, 0.34, 0.46, mat(0x6f6a5f, { roughness: 0.55 }), 0, 0.27, 0, 0, 0, 0, 32);
    cyl(g, 0.34, 0.34, 0.06, soil, 0, 0.5, 0, 0, 0, 32);
    trunk(g, [[0,0.52,0],[0.12,0.92,0.02],[0.04,1.32,0.02],[-0.2,1.64,0],[-0.12,1.92,0.02],[0.12,2.12,0]], 0.08, darkBark);
    tube(g, [[-0.16,1.58,0],[-0.48,1.62,0],[-0.62,1.74,0]], 0.035, darkBark, 14);
    tube(g, [[0.08,2.02,0],[0.36,2.04,0],[0.5,2.14,0]], 0.035, darkBark, 14);
    foliagePad(g, 0.14, 2.22, 0.02, 0.3, green, 0.36);
    foliagePad(g, -0.6, 1.78, 0, 0.24, deepGreen, 0.4);
    foliagePad(g, 0.5, 2.16, 0.02, 0.22, deepGreen, 0.4);
    foliagePad(g, -0.05, 2.46, 0.02, 0.22, lightGreen, 0.42);
    g.rotation.y = -0.2;
  } else if (v === 6) {
    // banyan ficus with aerial roots, sturdy oval pot
    const potM = mat(0x777064, { roughness: 0.6 });
    cyl(g, 0.86, 0.74, 0.44, potM, 0, 0.3, 0.2, 0, 0, 0, 40);
    cyl(g, 0.74, 0.74, 0.06, soil, 0, 0.54, 0.2, 0, 0, 32);
    // thick trunk
    cyl(g, 0.2, 0.28, 0.92, bark, 0.02, 1.0, 0.2, 0, 0, 0, 20);
    tube(g, [[0,1.34,0.2],[-0.44,1.62,0.16],[-0.68,1.78,0.16]], 0.08, bark, 18);
    tube(g, [[0,1.34,0.2],[0.42,1.64,0.18],[0.68,1.82,0.14]], 0.08, bark, 18);
    tube(g, [[0.02,1.3,0.2],[0.12,1.72,0.16],[0.0,1.92,0.16]], 0.07, bark, 18);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.4;
      tube(g, [[Math.cos(a) * 0.16, 1.26, 0.2 + Math.sin(a) * 0.12], [Math.cos(a) * 0.3, 0.86, 0.2 + Math.sin(a) * 0.2], [Math.cos(a) * 0.26, 0.56, 0.2 + Math.sin(a) * 0.18]], 0.022, bark, 12);
    }
    for (let i = 0; i < 14; i++) {
      const a = i * 2.1, r = 0.16 + (i % 4) * 0.14;
      foliagePad(g, Math.cos(a) * r * 1.45, 1.72 + (i % 3) * 0.14, 0.16 + Math.sin(a) * r * 0.85, 0.3, i % 3 === 0 ? lightGreen : green, 0.5);
    }
    g.rotation.y = 0.18;
  } else {
    // moss tray accent planting
    box(g, 1.8, 0.28, 1.15, mat(0xc9c2b0, { roughness: 0.7 }), 0, 0.16, 0);
    box(g, 1.66, 0.08, 1.01, mat(0x394037, { roughness: 1 }), 0, 0.32, 0);
    for (let i = 0; i < 9; i++) {
      const x = -0.6 + (i % 3) * 0.6, z = -0.3 + Math.floor(i / 3) * 0.3;
      sphere(g, 0.22 + (i % 2) * 0.08, i % 3 === 0 ? lightGreen : moss, x, 0.42 + Math.sin(i) * 0.04, z, 1.15, 0.36, 1.05);
    }
    const rocks = [[-0.5, 0.45, 0.02, 0.22], [0.28, 0.47, -0.14, 0.28], [0.5, 0.46, 0.26, 0.18]];
    for (const [rx, ry, rz, rr] of rocks) sphere(g, rr, stone, rx, ry, rz, 1, 0.62, 0.85).rotation.y = rx;
    // small fern
    tube(g, [[0.02,0.38,0.22],[-0.06,0.62,0.24],[-0.14,0.82,0.25]], 0.02, mat(0x4e6a45), 12);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.25;
      const leaf = sphere(g, 0.16, green, -0.14 + Math.cos(a) * 0.16, 0.8 + Math.sin(a) * 0.1, 0.25 + Math.sin(a) * 0.1, 0.38, 0.12, 1.1);
      leaf.rotation.y = a; leaf.rotation.z = 0.4 * Math.cos(a);
    }
    g.rotation.y = -0.22;
    g.rotation.x = 0.12;
  }
}

/* 6. Hone & Edge */
function bladeShape(kind) {
  const s = new THREE.Shape();
  if (kind === 'gyuto') {
    s.moveTo(-0.85, 0.16); s.lineTo(0.55, 0.17); s.quadraticCurveTo(0.88, 0.16, 1.08, 0.05);
    s.quadraticCurveTo(0.78, -0.2, 0.28, -0.2); s.quadraticCurveTo(-0.2, -0.2, -0.85, -0.1); s.closePath();
  } else if (kind === 'kiritsuke') {
    s.moveTo(-0.98, 0.18); s.lineTo(0.78, 0.16); s.lineTo(1.28, 0.02); s.quadraticCurveTo(0.58, -0.16, 0.16, -0.16); s.quadraticCurveTo(-0.4, -0.16, -0.98, -0.08); s.closePath();
  } else if (kind === 'santoku') {
    s.moveTo(-0.78, 0.22); s.lineTo(0.52, 0.22); s.quadraticCurveTo(0.78, 0.18, 0.88, 0.02);
    s.quadraticCurveTo(0.52, -0.22, 0.08, -0.22); s.quadraticCurveTo(-0.42, -0.22, -0.78, -0.14); s.closePath();
  } else if (kind === 'petty') {
    s.moveTo(-0.66, 0.12); s.lineTo(0.54, 0.11); s.quadraticCurveTo(0.82, 0.08, 0.94, 0.01);
    s.quadraticCurveTo(0.58, -0.11, 0.18, -0.11); s.quadraticCurveTo(-0.3, -0.11, -0.66, -0.07); s.closePath();
  } else if (kind === 'honesuki') {
    s.moveTo(-0.8, 0.28); s.lineTo(0.26, 0.25); s.lineTo(1.02, 0.0); s.quadraticCurveTo(0.32, -0.16, 0.02, -0.2); s.quadraticCurveTo(-0.42, -0.22, -0.8, -0.1); s.closePath();
  } else if (kind === 'nakiri') {
    s.moveTo(-0.82, 0.25); s.lineTo(0.68, 0.25); s.quadraticCurveTo(0.86, 0.2, 0.88, 0.08);
    s.lineTo(0.84, -0.16); s.quadraticCurveTo(0.76, -0.26, 0.56, -0.26); s.lineTo(-0.82, -0.16); s.closePath();
  } else {
    s.moveTo(-1.05, 0.11); s.lineTo(0.92, 0.11); s.lineTo(1.38, 0.0); s.lineTo(0.72, -0.1); s.lineTo(-1.05, -0.06); s.closePath();
  }
  return s;
}
function knife(g, kind, handleHex, metalHex = 0xc9d2d8) {
  const steel = mat(metalHex, { metalness: 0.85, roughness: 0.24 });
  const edge = mat(light(metalHex, 0.55).getHex(), { metalness: 0.9, roughness: 0.14 });
  const handle = mat(handleHex, { roughness: 0.48 });
  const bolster = mat(0x44494e, { metalness: 0.7, roughness: 0.3 });
  const sub = new THREE.Group(); g.add(sub);
  shapeMesh(sub, bladeShape(kind), 0.07, steel, 0.14, 0.04, 0, 0, 0, 0, 0.02);
  // bright cutting edge strip
  box(sub, 1.15, 0.035, 0.085, edge, 0.1, -0.13, 0, 0, 0, 0.03);
  // handle
  const hx = kind === 'kelvin' ? -1.0 : kind === 'yanagiba' ? -1.38 : -1.05;
  const hLen = kind === 'petty' ? 0.62 : 0.8;
  cyl(sub, 0.115, 0.13, hLen, handle, hx + 0.12, 0.04, 0, 0, 0, Math.PI / 2, 8);
  cyl(sub, 0.135, 0.135, 0.075, bolster, hx + 0.12 + hLen / 2 + 0.02, 0.04, 0, 0, 0, Math.PI / 2, 12);
  return sub;
}
function buildHone(g, v, color) {
  const board = (kind = 'round') => {
    const wood = mat(0x8a6a4a, { roughness: 0.72 });
    if (kind === 'rect') box(g, 2.1, 0.09, 1.1, wood, 0, 0.045, 0);
    else cyl(g, 1.18, 1.18, 0.09, wood, 0, 0.045, 0, 0, 0, 0, 48);
    box(g, 1.6, 0.02, 0.04, mat(0x5c422c), 0, 0.095, 0);
  };
  if (v === 7) {
    // aoto whetstone on wooden base + small nagura stone
    box(g, 1.9, 0.18, 0.85, mat(0x6a4d34, { roughness: 0.72 }), 0, 0.09, 0);
    box(g, 1.58, 0.38, 0.58, mat(0xb9b29c, { roughness: 0.95 }), 0, 0.36, 0);
    box(g, 1.42, 0.06, 0.46, mat(0xa69d84, { roughness: 1 }), 0, 0.57, 0);
    for (let i = 0; i < 4; i++) box(g, 1.36 - i * 0.06, 0.025, 0.03, mat(i % 2 ? 0x8a826d : 0xd6cfb8, { roughness: 1 }), 0, 0.51, -0.18 + i * 0.12);
    sphere(g, 0.22, mat(0xcfc6ae, { roughness: 0.9 }), 0.68, 0.6, 0.22, 1.1, 0.45, 0.8);
    // small folded cloth
    box(g, 0.6, 0.06, 0.35, mat(0x3e4a5a, { roughness: 0.95 }), -0.72, 0.64, 0.24, 0, 0.2, 0);
    g.rotation.y = -0.24;
    g.rotation.x = 0.15;
  } else {
    board(v === 5 ? 'rect' : 'round');
    const kinds = ['gyuto', 'kiritsuke', 'santoku', 'petty', 'honesuki', 'nakiri', 'yanagiba'];
    const handles = [0x2b2520, 0x1d1c1b, 0x6a4a30, 0x4a3a2c, 0x5a2f25, 0xe4d6ba, 0xe7dcc6];
    const knifeG = knife(g, kinds[v], handles[v], v === 1 ? 0xaeb9c1 : v === 6 ? 0xd9e0e2 : 0xc9d2d8);
    knifeG.position.set(0, 0.24, 0.12);
    knifeG.rotation.x = 0.1;
    knifeG.rotation.z = -0.18;
    g.rotation.y = 0.18;
    g.rotation.x = 0.16;
    g.rotation.z = 0.06;
  }
}

/* 7. Crumb & Rye */
function buildCrumb(g, v, color) {
  const golden = mat(0xd99a4e, { roughness: 0.72 });
  const crust = mat(color, { roughness: 0.78 });
  const darkCrust = mat(shade(color, 0.65).getHex(), { roughness: 0.82 });
  const crumb = mat(0xf4e7c8, { roughness: 0.85 });
  const flour = mat(0xf8f1de, { roughness: 0.95 });
  if (v === 0) {
    // country boule with scoring
    sphere(g, 0.95, crust, 0, 0.78, 0, 1, 0.82, 1);
    cyl(g, 0.88, 0.78, 0.18, darkCrust, 0, 0.09, 0, 0, 0, 0, 40);
    for (let i = 0; i < 3; i++) {
      const sx = -0.3 + i * 0.3, sz = -0.06 + i * 0.07;
      const sy = 0.78 + 0.82 * Math.sqrt(Math.max(0, 1 - (sx / 0.95) ** 2 - (sz / 0.95) ** 2));
      box(g, 0.58, 0.032, 0.08, flour, sx, sy - 0.06, sz, 0, 0.5, 0.14);
    }
    for (let i = 0; i < 8; i++) {
      const dx = -0.45 + Math.cos(i * 1.7) * 0.36, dz = Math.sin(i * 1.7) * 0.3;
      const dy = 0.78 + 0.82 * Math.sqrt(Math.max(0.1, 1 - (dx / 0.95) ** 2 - (dz / 0.95) ** 2)) + 0.01;
      sphere(g, 0.026, flour, dx, dy, dz, 1, 0.25, 1);
    }
    g.rotation.y = -0.2;
  } else if (v === 1) {
    // seeded rye tin loaf
    box(g, 1.42, 0.68, 0.92, darkCrust, 0, 0.4, 0);
    cyl(g, 0.46, 0.46, 1.42, crust, 0, 0.74, 0, 0, 0, Math.PI / 2, 30).scale.set(1, 0.7, 1);
    box(g, 1.44, 0.12, 0.94, mat(0x8a5a34, { roughness: 0.8 }), 0, 0.12, 0);
    for (let i = 0; i < 32; i++) {
      const x = -0.62 + (i % 8) * 0.177, z = -0.3 + Math.floor(i / 8) * 0.2;
      const sy = 0.74 + 0.7 * Math.sqrt(Math.max(0, 0.46 * 0.46 - z * z)) + 0.012;
      sphere(g, 0.045, mat(i % 3 === 0 ? 0x3a2a1a : i % 3 === 1 ? 0xd9b46a : 0x6a4a2a, { roughness: 1 }), x, sy, z, 1, 0.45, 1.2);
    }
    g.rotation.y = 0.24;
  } else if (v === 2) {
    // butter croissant, crescent of layered segments
    for (let i = 0; i < 7; i++) {
      const a = -1.28 + i * 0.41;
      const R = 0.78;
      const size = 0.18 + Math.sin((i + 0.5) / 7 * Math.PI) * 0.21;
      const x = Math.sin(a) * R, z = -Math.cos(a) * R * 0.55 + 0.16;
      const y = 0.28 + Math.sin((i + 0.5) / 7 * Math.PI) * 0.12;
      const seg = sphere(g, size, i % 2 ? golden : crust, x, y, z, 1.3, 0.82, 0.9);
      seg.rotation.y = -a * 0.85; seg.rotation.z = Math.cos(a) * 0.32;
    }
    for (const a of [-1.5, 1.58]) {
      sphere(g, 0.15, crust, Math.sin(a) * 0.82, 0.25, -Math.cos(a) * 0.45 + 0.16, 1.25, 0.7, 0.85).rotation.y = -a * 0.8;
    }
    g.rotation.y = -0.25;
    g.rotation.x = 0.12;
  } else if (v === 3) {
    // fig walnut oval loaf
    sphere(g, 0.95, crust, 0, 0.58, 0, 1.28, 0.62, 0.86);
    for (let i = 0; i < 3; i++) {
      const sx = -0.42 + i * 0.4, sz = -0.08 + (i % 2) * 0.16;
      const sy = 0.58 + 0.62 * Math.sqrt(Math.max(0, 1 - (sx / (0.95 * 1.28)) ** 2 - (sz / (0.95 * 0.86)) ** 2));
      box(g, 0.42, 0.032, 0.07, flour, sx, sy - 0.045, sz, 0, 0.3, -0.2);
    }
    for (let i = 0; i < 6; i++) {
      const a = i * 1.9, r = 0.42;
      const px = Math.cos(a) * r, pz = Math.sin(a) * r * 0.55;
      const py = 0.58 + 0.62 * Math.sqrt(Math.max(0.25, 1 - (px / (0.95 * 1.28)) ** 2 - (pz / (0.95 * 0.86)) ** 2));
      sphere(g, 0.105, mat(i % 2 ? 0x6a2a3a : 0x8a5a3a, { roughness: 0.85 }), px, py - 0.02, pz, 1.05, 0.55, 0.8);
    }
    g.rotation.y = 0.2;
  } else if (v === 4) {
    // cardamom bun: twisted knot on bun base with pearl sugar
    cyl(g, 0.62, 0.68, 0.26, crust, 0, 0.17, 0, 0, 0, 0, 36);
    add(g, new THREE.TorusKnotGeometry(0.42, 0.17, 96, 12, 2, 3), golden, 0, 0.55, 0, Math.PI / 2, 0, 0.2).scale.set(1, 1, 0.68);
    for (let i = 0; i < 18; i++) {
      const a = i * 2.1, r = 0.12 + (i % 4) * 0.14;
      sphere(g, 0.045, mat(0xfaf2dd, { roughness: 0.6 }), Math.cos(a) * r, 0.7 + Math.sin(i) * 0.1, Math.sin(a) * r, 1, 0.8, 1);
    }
    g.rotation.y = -0.24;
    g.rotation.x = 0.12;
  } else if (v === 5) {
    // focaccia slab with tomato, rosemary, dimples
    box(g, 1.85, 0.34, 1.2, golden, 0, 0.24, 0);
    box(g, 1.78, 0.06, 1.12, crust, 0, 0.44, 0);
    for (let i = 0; i < 9; i++) {
      const x = -0.68 + (i % 3) * 0.68, z = -0.36 + Math.floor(i / 3) * 0.36;
      sphere(g, 0.1, mat(i % 2 ? 0xc24a2a : 0xd96a3a, { roughness: 0.7 }), x + 0.1, 0.48, z, 1.15, 0.35, 1);
    }
    for (let i = 0; i < 16; i++) sphere(g, 0.035, mat(0x8a5a2a, { roughness: 0.9 }), -0.72 + (i % 8) * 0.2, 0.48, -0.4 + Math.floor(i / 8) * 0.8, 1, 0.3, 1);
    for (let i = 0; i < 4; i++) {
      cyl(g, 0.018, 0.024, 0.5, mat(0x4f6a3a, { roughness: 0.8 }), -0.52 + i * 0.36, 0.52, -0.18 + (i % 2) * 0.4, Math.PI / 2, 0, 0, 10);
      for (let k = 0; k < 4; k++) sphere(g, 0.08, mat(0x5f7a48, { roughness: 0.8 }), -0.68 + i * 0.36 + k * 0.08, 0.54, -0.36 + (i % 2) * 0.4 + k * 0.13, 0.5, 0.2, 1.2).rotation.y = 0.6;
    }
    g.rotation.y = -0.18;
    g.rotation.x = 0.12;
  } else if (v === 6) {
    // brioche loaf in fluted tin + top balls
    const tin = lathe(g, [[0,0.06],[0.6,0.06],[0.72,0.18],[0.76,0.74],[0.66,0.8],[0.6,0.68],[0,0.66]], mat(0x8a5a3a, { roughness: 0.55 }));
    // flutes on tin
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      box(g, 0.08, 0.5, 0.12, mat(0x9a6a45, { roughness: 0.55 }), Math.cos(a) * 0.7, 0.43, Math.sin(a) * 0.7, 0, -a, 0);
    }
    sphere(g, 0.5, golden, 0, 0.86, 0, 1.08, 0.58, 1.08);
    sphere(g, 0.25, crust, 0, 1.16, 0, 1, 0.8, 1);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      sphere(g, 0.21, golden, Math.cos(a) * 0.3, 1.0, Math.sin(a) * 0.3, 1, 0.85, 1);
    }
    g.rotation.y = 0.22;
  } else {
    // rye crispbread stack with caraway
    for (let i = 0; i < 6; i++) {
      box(g, 0.92, 0.055, 1.12, i % 2 ? darkCrust : crust, (i - 2.5) * 0.06, 0.1 + i * 0.075, (i % 2 ? -0.06 : 0.05), 0, (i % 3 - 1) * 0.09, 0);
      for (let k = 0; k < 6; k++) sphere(g, 0.02, mat(0x3a2a1a), 0.2 + Math.cos(k * 1.2) * 0.26, 0.14 + i * 0.075, -0.2 + Math.sin(k * 1.2) * 0.32, 1, 0.4, 1.5);
    }
    // one crispbread leaning
    box(g, 0.9, 0.05, 1.08, crust, 0.12, 0.68, -0.45, -0.85, 0.1, 0.05);
    g.rotation.y = 0.22;
  }
}

/* 8. Meridian Optics */
function lens(g, x, y, z, r, color = 0x8ec6c2, rx = Math.PI / 2) {
  cyl(g, r, r, 0.06, mat(0x101018, { roughness: 0.25 }), x, y, z, rx, 0, 0, 28);
  cyl(g, r * 0.86, r * 0.86, 0.07, physical(color, 0.62, { roughness: 0.08 }), x, y, z, rx, 0, 0, 28);
}
function buildMeridian(g, v, color) {
  const brass = mat(0xc9a154, { metalness: 0.74, roughness: 0.28 });
  const gold = mat(color, { metalness: 0.5, roughness: 0.3 });
  const dark = mat(0x1b1d2a, { roughness: 0.42, metalness: 0.3 });
  const steel = mat(0xc3cad2, { metalness: 0.8, roughness: 0.25 });
  const cream = mat(0xf0ead8, { roughness: 0.82 });
  const star = mat(0xf2eddc, { roughness: 0.4 });
  if (v === 0) {
    // brass refractor on tripod
    const scope = new THREE.Group(); g.add(scope);
    cyl(scope, 0.22, 0.25, 1.62, brass, 0, 0, 0, 0, 0, Math.PI / 2, 32);
    cyl(scope, 0.27, 0.27, 0.16, mat(0x2a2b33), -0.78, 0, 0, 0, 0, Math.PI / 2, 32);
    lens(scope, 0.84, 0, 0, 0.21, 0x9bd7dd, Math.PI / 2);
    cyl(scope, 0.12, 0.14, 0.22, mat(0x2a2b33), -0.95, 0, 0, 0, 0, Math.PI / 2, 24);
    cyl(scope, 0.06, 0.06, 0.28, steel, -1.18, 0, 0, 0, 0, Math.PI / 2, 16);
    // finder scope
    cyl(scope, 0.06, 0.065, 0.62, dark, 0.1, 0.32, 0, 0, 0, Math.PI / 2, 20);
    cyl(scope, 0.075, 0.075, 0.05, brass, 0.42, 0.32, 0, 0, 0, Math.PI / 2, 20);
    box(scope, 0.12, 0.16, 0.1, brass, 0.12, 0.23, 0);
    scope.position.set(0.15, 1.72, 0); scope.rotation.z = 0.55; scope.rotation.y = -0.28;
    // mount + tripod
    box(g, 0.34, 0.3, 0.34, mat(0x25262e, { roughness: 0.45 }), 0, 1.24, 0);
    cyl(g, 0.09, 0.09, 0.62, steel, 0, 0.92, 0, 0, 0, 0, 20);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      const leg = new THREE.Group(); g.add(leg);
      cyl(leg, 0.045, 0.06, 1.5, mat(0x6a6e75, { metalness: 0.4, roughness: 0.45 }), 0, -0.75, 0, 0, 0, 0, 16);
      leg.position.set(Math.cos(a) * 0.16, 0.92, Math.sin(a) * 0.16);
      leg.rotation.z = Math.cos(a) * 0.34; leg.rotation.x = -Math.sin(a) * 0.34;
    }
  } else if (v === 1) {
    // binoculars with objective lenses toward the viewer
    const sub = new THREE.Group(); g.add(sub);
    for (const x of [-0.34, 0.34]) {
      cyl(sub, 0.27, 0.26, 0.95, dark, x, 0.55, 0, Math.PI / 2, 0, 0, 36);
      cyl(sub, 0.29, 0.29, 0.12, mat(0x24262e), x, 0.55, 0.47, Math.PI / 2, 0, 0, 36);
      lens(sub, x, 0.55, 0.56, 0.245, 0x9bd7dd, Math.PI / 2);
      torus(sub, 0.272, 0.035, brass, x, 0.55, 0.51, 0, 0, 0);
      cyl(sub, 0.18, 0.2, 0.28, mat(0x2c2e37), x, 0.55, -0.56, Math.PI / 2, 0, 0, 32);
      cyl(sub, 0.11, 0.12, 0.12, mat(0x14151a), x, 0.55, -0.72, Math.PI / 2, 0, 0, 24);
      cyl(sub, 0.274, 0.274, 0.12, brass, x, 0.55, -0.12, Math.PI / 2, 0, 0, 32);
      cyl(sub, 0.275, 0.275, 0.08, mat(0x2a2c34), x, 0.55, 0.28, Math.PI / 2, 0, 0, 32);
    }
    box(sub, 0.3, 0.22, 0.46, mat(0x2c2e37), 0, 0.55, -0.06);
    cyl(sub, 0.13, 0.13, 0.2, mat(0x2c2e37), 0, 0.86, 0.02, 0, 0, 0, 24);
    cyl(sub, 0.18, 0.18, 0.18, mat(0x2c2e37), 0, 0.7, 0.06, 0, 0, Math.PI / 2, 24);
    cyl(sub, 0.075, 0.075, 0.05, brass, 0, 1.01, 0.02, 0, 0, 0, 20);
    sub.rotation.y = 0.34;
    sub.rotation.x = 0.16;
    sub.rotation.z = -0.06;
  } else if (v === 2) {
    // tabletop dobsonian
    const sub = new THREE.Group(); g.add(sub);
    box(sub, 1.15, 0.16, 1.0, mat(0x3e3a45, { roughness: 0.55 }), 0, 0.08, 0);
    cyl(sub, 0.44, 0.44, 0.1, mat(0x2a2732), 0, 0.2, 0, 0, 0, 0, 32);
    box(sub, 0.16, 0.88, 0.95, mat(0x7a5a3a, { roughness: 0.62 }), -0.54, 0.62, 0);
    box(sub, 0.16, 0.88, 0.95, mat(0x7a5a3a, { roughness: 0.62 }), 0.54, 0.62, 0);
    box(sub, 0.98, 0.16, 0.92, mat(0x7a5a3a, { roughness: 0.62 }), 0, 0.34, 0);
    // tube tilted up
    const tubeG = new THREE.Group(); sub.add(tubeG);
    cyl(tubeG, 0.37, 0.37, 1.18, dark, 0, 0, 0, 0, 0, Math.PI / 2, 36);
    cyl(tubeG, 0.4, 0.4, 0.09, mat(0x24242c), -0.6, 0, 0, 0, 0, Math.PI / 2, 36);
    cyl(tubeG, 0.4, 0.4, 0.09, mat(0x24242c), 0.6, 0, 0, 0, 0, Math.PI / 2, 36);
    lens(tubeG, 0.64, 0, 0, 0.31, 0x9bd7dd, Math.PI / 2);
    cyl(tubeG, 0.11, 0.11, 0.22, brass, -0.78, 0.12, 0, 0, 0, 0, 20);
    cyl(tubeG, 0.06, 0.07, 0.46, steel, -0.1, 0.46, 0, 0, 0, Math.PI / 2, 16);
    box(tubeG, 0.65, 0.12, 0.06, mat(0x2c2b34), 0, 0.42, 0);
    tubeG.position.set(0, 0.98, 0); tubeG.rotation.z = 0.52; tubeG.rotation.y = -0.25;
  } else if (v === 3) {
    // planisphere: layered star wheel + sleeve folio
    box(g, 1.85, 0.18, 1.25, mat(0x1a2540, { roughness: 0.55 }), -0.05, 0.12, 0, 0.12, 0.1, 0);
    box(g, 0.7, 0.02, 0.42, mat(0xf2eddc), 0.25, 0.215, 0.31, 0.12, 0.1, 0);
    const wheel = new THREE.Group(); g.add(wheel);
    cyl(wheel, 0.8, 0.8, 0.08, mat(0xefe6ce, { roughness: 0.7 }), 0, 0.28, 0, 0, 0, 0, 64);
    const overlay = mat(0x162540, { roughness: 0.6 });
    // horizon mask as partial overlay discs
    const maskShape = new THREE.Shape();
    maskShape.absarc(0, 0, 0.79, -0.25, Math.PI + 0.25, false);
    maskShape.lineTo(0, 0.2); maskShape.closePath();
    shapeMesh(wheel, maskShape, 0.035, overlay, 0, 0.335, 0.01, 0, 0, 0, 0.002);
    for (let i = 0; i < 26; i++) {
      const a = i * 2.1, r = 0.15 + (i % 5) * 0.12;
      sphere(wheel, 0.022 + (i % 3) * 0.01, i % 4 === 0 ? gold : star, Math.cos(a) * r, 0.345, Math.sin(a) * r, 1, 0.4, 1);
    }
    cyl(wheel, 0.055, 0.055, 0.12, brass, 0, 0.38, 0, 0, 0, 0, 20);
    torus(wheel, 0.795, 0.025, mat(0xb99d5a, { metalness: 0.4 }), 0, 0.30, 0, Math.PI / 2, 0, 0);
    wheel.position.set(-0.12, 0, 0.05); wheel.rotation.x = 0.12; wheel.rotation.y = -0.1; wheel.rotation.z = 0.15;
    g.rotation.y = -0.18;
  } else if (v === 4) {
    // brass star globe
    const globe = new THREE.Group(); g.add(globe);
    const sphereM = mat(0x1b3f4a, { roughness: 0.34, metalness: 0.25 });
    sphere(globe, 0.72, sphereM, 0, 1.05, 0, 1, 1, 1);
    for (let i = 0; i < 34; i++) {
      const y = 1 - (i / 17), r = Math.sqrt(Math.max(0, 1 - y * y)) * 0.725;
      const a = i * 2.399;
      const s = sphere(globe, 0.028 + (i % 4) * 0.012, i % 6 === 0 ? gold : star, Math.cos(a) * r, 1.05 + y * 0.72, Math.sin(a) * r, 1, 1, 1);
    }
    // constellation lines
    const pts = [[-0.3,1.36,0.55],[-0.05,1.5,0.62],[0.22,1.34,0.64],[0.4,1.12,0.58],[0.18,0.9,0.66],[-0.12,0.98,0.68],[-0.36,0.8,0.58]];
    for (let i = 0; i < pts.length - 1; i++) tube(globe, [pts[i], [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2 + 0.05, (pts[i][2] + pts[i + 1][2]) / 2 + 0.02], pts[i + 1]], 0.008, gold, 10);
    torus(globe, 0.9, 0.045, brass, 0, 1.05, 0, 0, 0, 0.4);
    torus(globe, 0.82, 0.03, mat(0x9a7a3a, { metalness: 0.6 }), 0, 1.05, 0, Math.PI / 2, 0, 0.4);
    cyl(globe, 0.32, 0.4, 0.12, mat(0x5a3f2a, { roughness: 0.6 }), 0, 0.06, 0, 0, 0, 0, 32);
    cyl(globe, 0.075, 0.09, 0.36, brass, 0, 0.24, 0, 0, 0, 0, 20);
    cyl(globe, 0.045, 0.045, 1.95, brass, 0, 1.05, 0, 0, 0, 0.4, 16).scale.set(1, 1, 1);
    globe.rotation.y = -0.3; globe.rotation.z = 0.2;
  } else if (v === 5) {
    // eyepiece trio
    box(g, 1.8, 0.16, 0.72, mat(0x5a3f2a, { roughness: 0.62 }), 0, 0.08, 0);
    box(g, 1.68, 0.05, 0.6, mat(0x2c1f18, { roughness: 0.7 }), 0, 0.155, 0);
    const heights = [1.0, 0.82, 0.64];
    for (let i = 0; i < 3; i++) {
      const x = -0.54 + i * 0.54;
      cyl(g, 0.22, 0.22, heights[i], i === 1 ? steel : dark, x, 0.25 + heights[i] / 2, 0, 0, 0, 0, 32);
      cyl(g, 0.25, 0.25, 0.12, i === 0 ? brass : mat(0x24262e), x, 0.25 + heights[i] - 0.02, 0, 0, 0, 0, 32);
      cyl(g, 0.17, 0.2, 0.16, mat(0x14151a, { roughness: 0.8 }), x, 0.25 + heights[i] + 0.12, 0, 0, 0, 0, 32);
      cyl(g, 0.19, 0.19, 0.09, i === 2 ? gold : brass, x, 0.32, 0, 0, 0, 0, 32);
      lens(g, x, 0.25 + heights[i] + 0.2, 0, 0.15, 0x9bd7dd, 0);
      cyl(g, 0.24, 0.24, 0.08, mat(0x1c1d22), x, 0.29, 0, 0, 0, 0, 32);
    }
    g.rotation.y = -0.22;
    g.rotation.x = 0.14;
  } else if (v === 6) {
    // red night lantern
    cyl(g, 0.42, 0.48, 0.16, mat(0x1b1d22, { roughness: 0.4, metalness: 0.3 }), 0, 0.08, 0, 0, 0, 0, 32);
    lathe(g, [[0,0.16],[0.32,0.16],[0.42,0.3],[0.4,1.02],[0.28,1.28],[0.22,1.34],[0,1.34]], physical(0xe04a3a, 0.6, { roughness: 0.12 }));
    cyl(g, 0.17, 0.2, 0.32, mat(0xffc48a, { roughness: 0.4 }), 0, 0.7, 0, 0, 0, 0, 24);
    cyl(g, 0.28, 0.34, 0.14, mat(0x1b1d22, { roughness: 0.4, metalness: 0.3 }), 0, 1.38, 0, 0, 0, 0, 32);
    cyl(g, 0.12, 0.16, 0.18, mat(0x26282e), 0, 1.52, 0, 0, 0, 0, 20);
    torus(g, 0.3, 0.04, mat(0x26282e), 0, 1.78, 0, 0, 0, 0, Math.PI);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      cyl(g, 0.025, 0.025, 1.25, mat(0x26282e), Math.cos(a) * 0.44, 0.82, Math.sin(a) * 0.44, 0, 0, 0, 12);
    }
    box(g, 1.3, 0.06, 0.8, mat(0x2a2c34, { roughness: 0.5 }), 0, 0.03, 0, 0, 0, 0);
    g.rotation.y = -0.22;
  } else {
    // moon atlas folio open book
    const left = new THREE.Group(), right = new THREE.Group(); g.add(left, right);
    box(left, 1.06, 0.06, 1.42, cream, -0.54, 0.2, 0, 0, 0, 0.06);
    box(right, 1.06, 0.06, 1.42, mat(0xf4eedb, { roughness: 0.85 }), 0.54, 0.2, 0, 0, 0, -0.06);
    box(g, 2.26, 0.08, 1.52, mat(0x16233a, { roughness: 0.6 }), 0, 0.08, 0);
    // moon disc on left page
    const moon = sphere(g, 0.47, mat(0xd9d2c0, { roughness: 0.92 }), -0.55, 0.28, 0.02, 1, 0.12, 1);
    const craters = [[-0.78,0.24,0.27],[-0.35,0.35,0.16],[-0.58,0.05,0.18],[-0.26,0.12,0.12],[-0.84,0.42,0.1],[-0.46,0.5,0.13],[-0.7,-0.06,0.1]];
    for (const [cx, cz, cr] of craters) sphere(g, cr, mat(0xbfb6a0, { roughness: 0.95 }), cx, 0.335, cz, 1, 0.16, 1);
    // right page lines and chart inset
    for (let i = 0; i < 6; i++) box(g, 0.62, 0.015, 0.035, mat(0x5a5648), 0.62 - (i % 2) * 0.1, 0.245, -0.42 + i * 0.15);
    torus(g, 0.24, 0.02, mat(0x16233a), 0.68, 0.26, 0.45, Math.PI / 2, 0, 0);
    sphere(g, 0.08, brass, 0.68, 0.28, 0.45, 1, 0.5, 1);
    box(g, 0.035, 0.02, 0.86, mat(0xc24622), 0, 0.24, 0.78, 0, 0, 0);
    // tiny brass paperweight
    sphere(g, 0.13, brass, -1.1, 0.2, 0.65, 1, 0.75, 1);
    g.rotation.y = -0.2;
    g.rotation.x = 0.18;
  }
}

/* 9. Halide Glassworks */
function buildHalide(g, v, color) {
  const glassMain = physical(light(color, 0.35).getHex(), 0.46, { roughness: 0.05 });
  const glassDeep = physical(color, 0.58, { roughness: 0.06 });
  const glassClear = physical(0xdfeef2, 0.26, { roughness: 0.04 });
  const water = physical(0x9cced6, 0.34, { roughness: 0.05 });
  const brass = mat(0xc9a154, { metalness: 0.72, roughness: 0.3 });
  const wood = mat(0x8a6a4a, { roughness: 0.62 });
  if (v === 0) {
    // mist carafe with water
    lathe(g, [[0,0.06],[0.52,0.06],[0.76,0.26],[0.88,0.78],[0.74,1.26],[0.42,1.56],[0.36,1.88],[0.44,2.02],[0.36,2.04],[0.28,1.84],[0,1.78]], glassMain);
    lathe(g, [[0,0.12],[0.46,0.12],[0.68,0.3],[0.76,0.74],[0.62,1.02],[0,1.02]], water);
    torus(g, 0.86, 0.035, physical(light(color, 0.65).getHex(), 0.52), 0, 0.86, 0, Math.PI / 2, 0, 0);
    torus(g, 0.42, 0.028, physical(light(color, 0.65).getHex(), 0.52), 0, 1.54, 0, Math.PI / 2, 0, 0);
    cyl(g, 0.44, 0.48, 0.05, mat(0xcfd9d6, { roughness: 0.5 }), 0, 0.035, 0, 0, 0, 0, 32);
    g.rotation.y = -0.2;
  } else if (v === 1) {
    // citron tumbler pair
    const tum = physical(0xdfe26a, 0.46, { roughness: 0.05 });
    const rimM = physical(0xf0f297, 0.55, { roughness: 0.04 });
    for (let i = 0; i < 2; i++) {
      const x = -0.36 + i * 0.72, z = i === 0 ? 0.15 : -0.1;
      const m = new THREE.Mesh(new THREE.LatheGeometry([[0,0.05],[0.3,0.05],[0.36,0.1],[0.42,0.84],[0.37,0.86],[0.33,0.2],[0,0.14]].map(p => new THREE.Vector2(p[0], p[1])), 48), tum);
      m.position.set(x, 0.04, z); m.castShadow = true; m.receiveShadow = true; g.add(m);
      torus(g, 0.405, 0.028, rimM, x, 0.9, z, Math.PI / 2, 0, 0);
      cyl(g, 0.26, 0.28, 0.04, tum, x, 0.09, z, 0, 0, 0, 32);
      for (let k = 0; k < 5; k++) {
        const a = k * 1.3 + i;
        sphere(g, 0.032, rimM, x + Math.cos(a) * 0.36, 0.24 + k * 0.13, z + Math.sin(a) * 0.36, 1, 1, 0.4);
      }
    }
    g.rotation.y = 0.25;
    g.rotation.x = 0.08;
  } else if (v === 2) {
    // opal pendant shade with warm glow and brass gallery
    const opal = new THREE.MeshStandardMaterial({ color: 0xf3e9dc, roughness: 0.35, metalness: 0.05, emissive: 0xffd7a0, emissiveIntensity: 0.32 });
    const shade = add(g, new THREE.LatheGeometry([[0,0.95],[0.36,0.95],[0.68,0.7],[0.78,0.34],[0.64,0.16],[0.44,0.12],[0.42,0.3],[0.52,0.58],[0.28,0.82],[0,0.84]].map(p => new THREE.Vector2(p[0], p[1])), 56), opal, 0, 0, 0);
    torus(g, 0.4, 0.035, brass, 0, 1.18, 0, Math.PI / 2, 0, 0);
    cyl(g, 0.14, 0.2, 0.26, brass, 0, 1.38, 0, 0, 0, 0, 24);
    cyl(g, 0.035, 0.035, 0.7, mat(0x2a2622), 0, 1.85, 0, 0, 0, 0, 12);
    cyl(g, 0.14, 0.16, 0.32, mat(0xfff1d8, { roughness: 0.3 }), 0, 0.62, 0, 0, 0, 0, 20).visible = false;
    sphere(g, 0.18, new THREE.MeshStandardMaterial({ color: 0xfff2d6, emissive: 0xffc67a, emissiveIntensity: 0.9, roughness: 0.3 }), 0, 0.72, 0);
    g.rotation.y = -0.2;
    g.rotation.z = 0.06;
  } else if (v === 3) {
    // plum bud vase with single stem
    lathe(g, [[0,0.06],[0.28,0.06],[0.48,0.28],[0.52,0.62],[0.38,0.94],[0.18,1.2],[0.16,1.48],[0.22,1.6],[0.16,1.62],[0.11,1.46],[0,1.42]], glassDeep);
    // inner dark water
    lathe(g, [[0,0.1],[0.24,0.1],[0.4,0.28],[0.42,0.52],[0,0.52]], physical(0x4e356f, 0.35));
    tube(g, [[0.02,1.38,0],[-0.08,1.8,0.04],[-0.02,2.2,0.02],[0.16,2.5,0.04]], 0.028, mat(0x4e6a45, { roughness: 0.8 }), 18);
    sphere(g, 0.16, mat(0xc96a88, { roughness: 0.7 }), 0.18, 2.56, 0.04, 1, 0.85, 1);
    for (let i = 0; i < 3; i++) sphere(g, 0.06, mat(0x7a9a6a, { roughness: 0.8 }), -0.04 + i * 0.05, 2.26 + i * 0.08, 0.02, 0.5, 1.2, 0.5).rotation.z = 0.4 + i * 0.3;
    g.rotation.y = 0.2;
  } else if (v === 4) {
    // ripple decanter with stopper and amber liquid
    lathe(g, [[0,0.06],[0.56,0.06],[0.72,0.22],[0.76,0.5],[0.68,0.72],[0.76,0.94],[0.68,1.14],[0.5,1.32],[0.26,1.56],[0.24,1.72],[0.3,1.8],[0,1.8]], glassMain);
    lathe(g, [[0,0.14],[0.5,0.14],[0.65,0.28],[0.67,0.56],[0.56,0.7],[0,0.7]], physical(0xd99a4a, 0.44, { roughness: 0.06 }));
    for (let i = 0; i < 4; i++) torus(g, 0.73 + (i % 2) * 0.02, 0.028, physical(lightlyHex(color), 0.52), 0, 0.36 + i * 0.18, 0, Math.PI / 2, 0, 0);
    const stopper = new THREE.Group(); g.add(stopper);
    sphere(stopper, 0.17, glassDeep, 0, 1.94, 0, 1, 1.35, 1);
    cyl(stopper, 0.13, 0.16, 0.2, glassDeep, 0, 1.76, 0, 0, 0, 0, 24);
    g.rotation.y = -0.22;
  } else if (v === 5) {
    // sea glass bowl with wavy rim and etched foot
    lathe(g, [[0,0.02],[0.44,0.02],[0.52,0.12],[0.86,0.44],[1.02,0.76],[0.96,0.82],[0.78,0.52],[0.46,0.26],[0,0.16]], physical(0x8fc9b8, 0.5, { roughness: 0.1 }));
    torus(g, 0.99, 0.05, physical(0xb5e0d2, 0.58), 0, 0.78, 0, Math.PI / 2, 0, 0);
    torus(g, 0.52, 0.04, physical(0xd7ece5, 0.35), 0, 0.12, 0, Math.PI / 2, 0, 0);
    // inner glow pool
    cyl(g, 0.8, 0.65, 0.05, physical(0xbfe3df, 0.22), 0, 0.42, 0, 0, 0, 0, 36);
    g.rotation.y = 0.22;
    g.rotation.x = 0.16;
  } else if (v === 6) {
    // smoke water bottle with swing top
    const smoke = physical(0x6f7480, 0.5, { roughness: 0.06 });
    lathe(g, [[0,0.06],[0.36,0.06],[0.44,0.16],[0.44,1.42],[0.3,1.66],[0.2,1.78],[0.2,2.0],[0.25,2.08],[0.18,2.1],[0.12,1.98],[0,1.94]], smoke);
    lathe(g, [[0,0.14],[0.36,0.14],[0.39,0.24],[0.39,1.3],[0,1.3]], physical(0x8ab8c8, 0.30, { roughness: 0.05 }));
    cyl(g, 0.23, 0.23, 0.08, mat(0xdeded8, { roughness: 0.45 }), 0, 2.12, 0, 0, 0, 0, 28);
    // swing bail
    torus(g, 0.3, 0.025, mat(0xb9bdc1, { metalness: 0.8, roughness: 0.25 }), 0, 2.16, 0, 0, 0, 0, Math.PI);
    for (const x of [-0.27, 0.27]) cyl(g, 0.028, 0.028, 0.56, mat(0xb9bdc1, { metalness: 0.8, roughness: 0.25 }), x, 1.95, 0, 0, 0, 0, 10);
    // shoulder rings
    torus(g, 0.38, 0.022, physical(0xaab0ba, 0.55), 0, 1.5, 0, Math.PI / 2, 0, 0);
    g.rotation.y = -0.2;
  } else {
    // paperweight orb with twisted ribbon inside
    sphere(g, 0.86, glassClear, 0, 0.9, 0, 1, 1, 1);
    const knotC = add(g, new THREE.TorusKnotGeometry(0.34, 0.1, 90, 12, 2, 3), physical(0xd7e25f, 0.82, { roughness: 0.2 }), 0, 0.9, 0, 0.4, 0.2, 0.2);
    const knotP = add(g, new THREE.TorusKnotGeometry(0.27, 0.075, 80, 12, 3, 2), physical(0x8e6fb5, 0.86, { roughness: 0.2 }), 0, 0.9, 0, -0.3, 0.8, 0.5);
    // highlight ring
    torus(g, 0.87, 0.025, physical(0xffffff, 0.3), 0, 0.9, 0, Math.PI / 2, 0, 0);
    cyl(g, 0.5, 0.56, 0.1, physical(0xe4edf0, 0.24), 0, 0.05, 0, 0, 0, 0, 36);
    g.rotation.y = 0.2;
  }
}
function lightlyHex(hex) { return new THREE.Color(hex).lerp(new THREE.Color(0xffffff), 0.5).getHex(); }

/* 10. Saltline Surfboards */
function boardShape(len, width, tail) {
  const s = new THREE.Shape();
  const h = len / 2, w = width / 2;
  const tw = tail === 'swallow' ? w * 0.62 : tail === 'pin' ? w * 0.26 : tail === 'square' ? w * 0.7 : tail === 'round' ? w * 0.58 : w * 0.56;
  s.moveTo(0, h);
  s.bezierCurveTo(w * 0.46, h, w, h * 0.64, w, h * 0.12);
  s.bezierCurveTo(w, -h * 0.3, w * 0.86, -h * 0.62, tw, -h);
  if (tail === 'swallow') {
    s.lineTo(0, -h * 0.78);
    s.lineTo(-tw, -h);
  } else if (tail === 'square') {
    s.quadraticCurveTo(0, -h * 1.01, -tw, -h * 0.98);
    s.lineTo(-tw, -h);
  } else {
    s.quadraticCurveTo(0, -h * 1.04, -tw, -h);
  }
  s.bezierCurveTo(-w * 0.86, -h * 0.62, -w, -h * 0.3, -w, h * 0.12);
  s.bezierCurveTo(-w, h * 0.64, -w * 0.46, h, 0, h);
  return s;
}
function fin(g, x, y, z, m, scale = 1, rotY = 0) {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(0.18, 0); s.quadraticCurveTo(0.34, 0.22, 0.22, 0.48); s.quadraticCurveTo(0.14, 0.56, 0.05, 0.52); s.quadraticCurveTo(-0.02, 0.3, 0, 0);
  const mesh = shapeMesh(g, s, 0.045, m, x, y, z, 0, rotY, 0, 0.008);
  mesh.scale.setScalar(scale);
  return mesh;
}
function buildSaltline(g, v, color) {
  const boardM = mat(color, { roughness: 0.28, metalness: 0.05 });
  const cream = mat(0xf1e4c9, { roughness: 0.42 });
  const dark = mat(0x102b30, { roughness: 0.5 });
  const orange = mat(0xe76736, { roughness: 0.45 });
  const sun = mat(0xf0b84a, { roughness: 0.45 });
  const specs = [
    { len: 2.72, w: 0.72, tail: 'round', thick: 0.15, fins: 1, finM: dark, stripe: dark },
    { len: 2.32, w: 0.66, tail: 'pin', thick: 0.14, fins: 3, finM: dark, stripe: cream },
    { len: 1.92, w: 0.68, tail: 'swallow', thick: 0.13, fins: 2, finM: sun, stripe: cream },
    { len: 1.96, w: 0.56, tail: 'squash', thick: 0.125, fins: 3, finM: cream, stripe: orange },
    { len: 2.84, w: 0.76, tail: 'square', thick: 0.16, fins: 1, finM: orange, stripe: cream },
    { len: 2.04, w: 0.66, tail: 'round', thick: 0.135, fins: 1, finM: dark, stripe: sun },
    { len: 2.2, w: 0.54, tail: 'pin', thick: 0.13, fins: 3, finM: orange, stripe: cream },
    { len: 2.48, w: 0.74, tail: 'round', thick: 0.2, fins: 3, finM: dark, stripe: sun },
  ];
  const spec = specs[v];
  const sub = new THREE.Group(); g.add(sub);
  const shape = boardShape(spec.len, spec.w, spec.tail);
  const material = v === 7 ? mat(color, { roughness: 0.82 }) : boardM;
  const board = shapeMesh(sub, shape, spec.thick, material, 0, spec.len / 2 + 0.05, 0, 0, 0, 0, 0.055);
  // stringer
  box(sub, 0.028, spec.len * 0.82, 0.02, mat(0xf1e4c9, { roughness: 0.5 }), 0, spec.len / 2 + 0.08, spec.thick / 2 + 0.052);
  // deck stripe / logo
  box(sub, spec.w * 0.74, 0.06, 0.024, spec.stripe, 0, spec.len * 0.68, spec.thick / 2 + 0.055);
  box(sub, spec.w * 0.34, 0.22, 0.028, cream, 0, spec.len * 0.3, spec.thick / 2 + 0.058);
  for (let i = 0; i < 3; i++) box(sub, spec.w * 0.24, 0.035, 0.03, i === 1 ? orange : dark, 0, spec.len * 0.3 + 0.06 - i * 0.06, spec.thick / 2 + 0.064);
  // tail block
  box(sub, spec.w * 0.26, 0.06, 0.03, spec.finM, 0, spec.len * 0.03, spec.thick / 2 + 0.055);
  // fins at tail, visible slightly right/behind
  if (spec.fins === 1) {
    fin(sub, 0.06, 0.06, -0.26, spec.finM, spec.len * 0.28, 0.3);
  } else if (spec.fins === 2) {
    for (const sx of [-0.16, 0.24]) fin(sub, sx, 0.06, -0.25, spec.finM, spec.len * 0.21, sx < 0.1 ? -0.2 : 0.35);
  } else {
    fin(sub, 0.06, 0.07, -0.26, spec.finM, spec.len * 0.19, 0.3);
    for (const sx of [-0.14, 0.26]) fin(sub, sx, 0.06, -0.25, spec.finM, spec.len * 0.19, sx < 0.1 ? -0.2 : 0.35);
  }
  // leash plug
  cyl(sub, 0.04, 0.04, 0.03, cream, 0, 0.15, spec.thick / 2 + 0.07, Math.PI / 2, 0, 0, 14);
  // lean board
  sub.rotation.y = 0.66;
  sub.rotation.z = v % 2 === 0 ? -0.08 : 0.08;
  // small wax bar on ground for some boards
  if (v % 2 === 0) {
    box(g, 0.5, 0.14, 0.34, v % 4 === 0 ? cream : sun, 0.9, 0.07, 0.45, 0, 0.4, 0);
    box(g, 0.3, 0.02, 0.14, dark, 0.9, 0.145, 0.45, 0, 0.4, 0);
  }
  g.rotation.y = -0.12;
}

const BUILDERS = {
  loom: buildLoom,
  volta: buildVolta,
  kora: buildKora,
  tidewater: buildTidewater,
  aki: buildAki,
  hone: buildHone,
  crumb: buildCrumb,
  meridian: buildMeridian,
  halide: buildHalide,
  saltline: buildSaltline,
};

function buildModel(item) {
  const { concept, variant, color } = item.model;
  const build = BUILDERS[concept];
  if (!build) throw new Error(`Unknown model concept: ${concept}`);
  const group = new THREE.Group();
  build(group, variant, color);
  return group;
}

async function renderItem(item, size = SIZE) {
  const scene = createScene();
  const group = buildModel(item);
  scene.add(group);
  fitToFrame(group);
  renderer.setSize(size, size, false);
  camera.aspect = 1;
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  renderer.getContext().finish();
  const dataUrl = renderer.domElement.toDataURL('image/png');
  disposeScene(scene);
  return dataUrl;
}

window.renderItem = renderItem;
window.__itemRendererReady = true;
