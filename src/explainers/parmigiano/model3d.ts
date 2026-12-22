// Klikalna makieta 3D gospodarstwa i mleczarni (three.js).
// Każdy krok produkcji to „stacja”: grupa obiektów z userData.step, numerkiem nad nią i ujęciem kamery.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { STEPS } from './steps';

export interface Model3D {
  focus(step: number, seen: Set<number>): void;
  home(): void;
  toggleRoofs(): boolean;
  goArea(area: AreaName): void;
  dispose(): void;
}
export type AreaName = 'farm' | 'dairy' | 'salt';

interface Station { group: THREE.Group; focus: THREE.Vector3; anchor: THREE.Vector3; dist: number }
interface Building { g: THREE.Group; roof: THREE.Group; area?: AreaName; opened: boolean; stepOnly?: number }
type Pick = number | `area:${AreaName}`;

interface Options {
  host: HTMLElement;     // kontener na canvas
  overlay: HTMLElement;  // warstwa na numerki i podpisy
  tip: HTMLElement;      // dymek
  onSelect: (step: number) => void;
  onUserMove: () => void;
}

export function buildModel({ host, overlay, tip, onSelect, onUserMove }: Options): Model3D {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Kolory podane wprost (bez zarządzania przestrzenią barw), światła w starej skali — płaski, „makietowy” wygląd.
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe3eef0);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 600);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = 1.22;
  controls.minDistance = 8;
  controls.maxDistance = 190;

  scene.add(new THREE.HemisphereLight(0xffffff, 0x88a06a, 0.55 * Math.PI));
  const sun = new THREE.DirectionalLight(0xfff0d8, 0.62 * Math.PI);
  sun.position.set(-35, 70, 30);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 46, bottom: -46, near: 1, far: 200 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0006;
  scene.add(sun);

  // ---------- pomocnicze
  const mat = (c: number, o: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
  function add(geo: THREE.BufferGeometry, color: number | THREE.Material | THREE.Material[], x: number, y: number, z: number, parent: THREE.Object3D, opts?: THREE.MeshLambertMaterialParameters) {
    const m = new THREE.Mesh(geo, typeof color === 'number' ? mat(color, opts) : color);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  /** Prostopadłościan stojący na wysokości y. */
  const box = (w: number, h: number, d: number, c: number, x: number, y: number, z: number, p: THREE.Object3D, o?: THREE.MeshLambertMaterialParameters) =>
    add(new THREE.BoxGeometry(w, h, d), c, x, y + h / 2, z, p, o);
  const cyl = (rt: number, rb: number, h: number, c: number, x: number, y: number, z: number, p: THREE.Object3D, seg = 24, o?: THREE.MeshLambertMaterialParameters) =>
    add(new THREE.CylinderGeometry(rt, rb, h, seg), c, x, y + h / 2, z, p, o);
  const sph = (r: number, c: number, x: number, y: number, z: number, p: THREE.Object3D, o?: THREE.MeshLambertMaterialParameters) =>
    add(new THREE.SphereGeometry(r, 16, 12), c, x, y, z, p, o);
  const group = (x: number, z: number, parent: THREE.Object3D = scene, ry = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    parent.add(g);
    return g;
  };

  const C = {
    grass: 0xa8c878, grass2: 0x98bd6a, dirt: 0x9b7653, path: 0xdcc597, wall: 0xf1e4c8, roof: 0xbf5a3a, roofDark: 0x9c4428, wood: 0x9a6a3c,
    copper: 0xc0662c, copperDark: 0x8c4219, milk: 0xfffaf0, cream: 0xf3d98a, whey: 0xefe7b8, paste: 0xf3d27a, rind: 0xe0ac4c, rindPale: 0xefd28a,
    steel: 0xc9d1d6, water: 0x8cc6d6, cow: 0xa8502b, cowDark: 0x8a3f20, patch: 0xf3e4ca, skin: 0xf0c4a8, tile: 0xe9e2d4,
  };

  // ---------- podstawa makiety
  const sideMat = mat(C.dirt), topMat = mat(C.grass);
  const base = new THREE.Mesh(new THREE.BoxGeometry(104, 3, 70), [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
  base.position.set(-4, -1.5, 4);
  base.receiveShadow = true;
  scene.add(base);
  for (let i = 0; i < 6; i++) box(14, 0.03, 2.2, i % 2 ? C.grass2 : 0xb3d083, -39, 0, -22 + i * 2.2, scene);

  const stations: Station[] = [];
  const buildings: Building[] = [];
  const animators: ((t: number) => void)[] = [];
  const areaLabels: { text: string; pos: THREE.Vector3 }[] = [];
  function station(step: number, x: number, z: number, focusY: number, dist: number) {
    const g = group(x, z);
    g.userData.step = step;
    stations[step] = { group: g, focus: new THREE.Vector3(x, focusY, z), anchor: new THREE.Vector3(x, focusY + 3.2, z), dist };
    return g;
  }

  // ---------- ścieżka „mleka” między stacjami
  const pts = [[-30, 14], [-24, 6], [-18, -6], [-12, -2], [-7, -2], [21, -2], [25, -6], [25, 10], [22, 22], [8, 22], [2, 20]];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, z1] = pts[i], [x2, z2] = pts[i + 1];
    const seg = box(Math.hypot(x2 - x1, z2 - z1), 0.04, 2.2, C.path, (x1 + x2) / 2, 0.01, (z1 + z2) / 2, scene);
    seg.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    seg.castShadow = false;
    cyl(1.1, 1.1, 0.04, C.path, x2, 0.012, z2, scene, 20).castShadow = false;
  }

  // ---------- drzewa
  function tree(x: number, z: number, s = 1, poplar = false) {
    const g = group(x, z);
    cyl(0.18 * s, 0.25 * s, 1.6 * s, 0x7a5232, 0, 0, 0, g, 8);
    if (poplar) add(new THREE.ConeGeometry(0.9 * s, 5 * s, 10), 0x5f8f3e, 0, 3.9 * s, 0, g);
    else sph(1.6 * s, 0x6e9d48, 0, 2.6 * s, 0, g);
  }
  [[-50, -24], [-52, -14], [-50, 28], [-40, 32], [36, -26], [44, -16], [46, 30], [-6, 32], [14, 32], [-30, -26]].forEach(([x, z], i) => tree(x, z, 1 + (i % 3) * 0.15, i % 2 === 0));
  [[-44, -2, 0], [-41, -5, 0.6], [12, -22, 1.2], [16, -24, 0.3], [-24, 30, 0.8], [30, 30, 1.6], [-14, 30, 0.2]].forEach(([x, z, r]) => tree(x, z, 0.8 + r * 0.2));

  // ---------- 1. pastwisko z krowami
  const pasture = station(0, -34, 6, 1.5, 26);
  const fw = 22, fd = 20;
  for (let x = -fw / 2; x <= fw / 2; x += 2) { box(0.22, 1.3, 0.22, C.wood, x, 0, -fd / 2, pasture); box(0.22, 1.3, 0.22, C.wood, x, 0, fd / 2, pasture); }
  for (let z = -fd / 2 + 2; z < fd / 2; z += 2) { box(0.22, 1.3, 0.22, C.wood, -fw / 2, 0, z, pasture); if (Math.abs(z - 8) > 1.5) box(0.22, 1.3, 0.22, C.wood, fw / 2, 0, z, pasture); }
  box(fw, 0.12, 0.12, C.wood, 0, 0.95, -fd / 2, pasture);
  box(fw, 0.12, 0.12, C.wood, 0, 0.95, fd / 2, pasture);
  box(0.12, 0.12, fd, C.wood, -fw / 2, 0.95, 0, pasture);
  box(0.12, 0.12, fd - 4, C.wood, fw / 2, 0.95, -2, pasture);
  function cow(parent: THREE.Object3D, x: number, z: number, ry: number, phase: number) {
    const g = group(x, z, parent, ry);
    box(2.2, 1.1, 1.05, C.cow, 0, 0.9, 0, g);
    [[-0.8, -0.36], [-0.8, 0.36], [0.8, -0.36], [0.8, 0.36]].forEach(([lx, lz]) => box(0.28, 0.92, 0.28, C.cowDark, lx, 0, lz, g));
    box(0.75, 0.55, 1.07, C.patch, 0.25, 1.25, 0, g);
    box(0.4, 0.4, 0.4, C.patch, -0.55, 1.5, 0.33, g);
    box(0.5, 0.22, 0.5, 0xf0b0a0, 0.5, 0.7, 0, g);
    box(0.12, 0.85, 0.12, C.cowDark, 1.14, 1.05, 0, g);
    const head = new THREE.Group();
    head.position.set(-1.05, 1.72, 0);
    g.add(head);
    box(0.75, 0.72, 0.78, C.cow, -0.4, -0.36, 0, head);
    box(0.32, 0.38, 0.62, C.skin, -0.88, -0.48, 0, head);
    box(0.08, 0.28, 0.08, 0xeee3c8, -0.32, 0.34, 0.28, head);
    box(0.08, 0.28, 0.08, 0xeee3c8, -0.32, 0.34, -0.28, head);
    box(0.15, 0.18, 0.32, C.cowDark, -0.2, 0.1, 0.52, head);
    box(0.15, 0.18, 0.32, C.cowDark, -0.2, 0.1, -0.52, head);
    animators.push((t) => { head.rotation.z = 0.32 + 0.3 * Math.sin(t * 1.4 + phase); });
  }
  cow(pasture, -5, -4, 0.3, 0);
  cow(pasture, 2, -5, -2.4, 1.3);
  cow(pasture, -3, 4, 1.9, 2.1);
  cow(pasture, 5, 3, -0.8, 3.2);
  cow(pasture, 0, 0, 3.6, 4);
  [[-8, 7], [-8.5, 4.5]].forEach(([x, z]) => { cyl(0.7, 0.7, 1.1, 0xe2c46a, x, 0.7, z, pasture, 18).rotation.x = Math.PI / 2; });
  areaLabels.push({ text: 'Pasture', pos: new THREE.Vector3(-34, 0.5, 17.5) });

  // ---------- budynki z odejmowanym dachem
  function building(o: { x: number; z: number; w: number; d: number; h: number; step?: number; area?: AreaName; label?: string }) {
    const { x, z, w, d, h } = o;
    const g = group(x, z);
    if (o.step != null) g.userData.step = o.step;
    if (o.area) g.userData.area = o.area;
    box(w, 0.08, d, C.tile, 0, 0, 0, g);
    const t = 0.3, gap = 3;
    box(w, h, t, C.wall, 0, 0, -d / 2, g);
    box(t, h, d, C.wall, -w / 2, 0, 0, g);
    box(t, h, d, C.wall, w / 2, 0, 0, g);
    box((w - gap) / 2, h, t, C.wall, -(w + gap) / 4, 0, d / 2, g);
    box((w - gap) / 2, h, t, C.wall, (w + gap) / 4, 0, d / 2, g);
    box(gap, h - 2.4, t, C.wall, 0, 2.4, d / 2, g);
    [-d / 2, d / 2].forEach((bz) => box(w + 0.2, 0.3, 0.42, 0xe2d2b0, 0, h - 0.3, bz, g));
    [-w / 2, w / 2].forEach((bx) => box(0.42, 0.3, d, 0xe2d2b0, bx, h - 0.3, 0, g));
    const roof = new THREE.Group();
    g.add(roof);
    const rh = Math.min(3.2, d * 0.3), over = 0.7;
    const shape = new THREE.Shape();
    shape.moveTo(-d / 2 - over, 0);
    shape.lineTo(d / 2 + over, 0);
    shape.lineTo(0, rh);
    shape.closePath();
    add(new THREE.ExtrudeGeometry(shape, { depth: w + over * 2, bevelEnabled: false }), C.roof, -(w / 2 + over), h, 0, roof).rotation.y = Math.PI / 2;
    box(w + over * 2 + 0.2, 0.22, 0.4, C.roofDark, 0, h + rh - 0.1, 0, roof);
    const b: Building = { g, roof, area: o.area, opened: false };
    buildings.push(b);
    if (o.label) areaLabels.push({ text: o.label, pos: new THREE.Vector3(x, 0.4, z + d / 2 + 1.6) });
    return b;
  }

  // ---------- 2. wiata z wieczornym mlekiem
  const shed = station(1, -17, -11, 1.2, 18);
  [[-3.5, -2.5], [3.5, -2.5], [-3.5, 2.5], [3.5, 2.5]].forEach(([x, z]) => box(0.3, 3.2, 0.3, C.wood, x, 0, z, shed));
  const shedRoof = new THREE.Group();
  shed.add(shedRoof);
  box(8.4, 0.25, 6.4, C.roof, 0, 3.2, 0, shedRoof);
  buildings.push({ g: shed, roof: shedRoof, opened: false, stepOnly: 1 });
  [-1.8, 1.8].forEach((x, k) => {
    box(3, 0.55, 2.4, C.steel, x, 0, 0, shed);
    box(2.7, 0.02, 2.1, C.milk, x, 0.55, 0, shed);
    const cream = box(2.7, 0.02, 2.1, C.cream, x, 0.57, 0, shed, { transparent: true, opacity: 0 });
    animators.push((t) => { (cream.material as THREE.MeshLambertMaterial).opacity = 0.5 + 0.5 * Math.sin(t * 0.8 + k); });
  });
  areaLabels.push({ text: 'Evening milk', pos: new THREE.Vector3(-17, 0.4, -6.5) });

  // ---------- mleczarnia (caseificio): cztery miedziane kotły i stół z formami
  building({ x: 7, z: -2, w: 28, d: 14, h: 3.2, area: 'dairy', label: 'Dairy (caseificio)' });
  function vat(parent: THREE.Object3D, liquidColor: number) {
    const g = group(0, 0, parent);
    const prof = [[0.02, 0], [0.55, 0.03], [1.0, 0.2], [1.36, 0.6], [1.56, 1.1], [1.66, 1.62], [1.72, 1.8]].map(([r, y]) => new THREE.Vector2(r, y));
    add(new THREE.LatheGeometry(prof, 40), C.copper, 0, 0, 0, g, { side: THREE.DoubleSide });
    add(new THREE.TorusGeometry(1.72, 0.08, 8, 40), C.copperDark, 0, 1.8, 0, g).rotation.x = Math.PI / 2;
    const liq = add(new THREE.CircleGeometry(1.62, 40), liquidColor, 0, 1.5, 0, g);
    liq.rotation.x = -Math.PI / 2;
    liq.castShadow = false;
    g.scale.setScalar(1.15);
    return g;
  }
  function person(parent: THREE.Object3D, x: number, z: number, ry: number, coat = 0xffffff) {
    const g = group(x, z, parent, ry);
    cyl(0.36, 0.44, 1.55, coat, 0, 0, 0, g, 14);
    sph(0.3, C.skin, 0, 1.85, 0, g);
    cyl(0.31, 0.31, 0.18, 0xffffff, 0, 2.04, 0, g, 14);
    const arm = new THREE.Group();
    arm.position.set(0.1, 1.35, 0.42);
    g.add(arm);
    box(0.75, 0.16, 0.16, coat, 0.36, -0.08, 0, arm);
    return { g, arm };
  }
  // 3. zaczyn i podpuszczka
  const s3 = station(2, -2, -4, 1.6, 15);
  vat(s3, C.milk);
  const jug = new THREE.Group();
  jug.position.set(-1.3, 2.6, 0.9);
  s3.add(jug);
  cyl(0.32, 0.26, 0.7, 0xf2ecc4, 0, -0.35, 0, jug, 14);
  animators.push((t) => { jug.rotation.x = -0.25 - 0.45 * (0.5 + 0.5 * Math.sin(t * 1.2)); });
  cyl(0.07, 0.07, 0.9, 0xffffff, 1.1, 2.4, -0.6, s3, 8);
  cyl(0.12, 0.12, 0.25, 0xc0392b, 1.1, 3.3, -0.6, s3, 10);
  const rdrop = sph(0.09, 0xd9c79a, 1.1, 2.3, -0.6, s3);
  animators.push((t) => { const k = (t * 0.9) % 1; rdrop.position.y = 2.35 - k * 0.65; rdrop.visible = k < 0.95; });
  // 4. spino
  const s4 = station(3, 3.5, -4, 1.6, 15);
  const v4 = vat(s4, 0xf6efd3);
  for (let i = 0; i < 70; i++) {
    const a = (i * 2.39996) % (Math.PI * 2), r = Math.sqrt((i + 0.5) / 70) * 1.5;
    sph(0.07, 0xfffaf0, Math.cos(a) * r, 1.52, Math.sin(a) * r, v4).castShadow = false;
  }
  const spino = new THREE.Group();
  s4.add(spino);
  cyl(0.07, 0.07, 3.4, C.wood, 0.75, 1.5, 0, spino, 8).rotation.z = -0.22;
  add(new THREE.SphereGeometry(0.42, 8, 6), new THREE.MeshBasicMaterial({ color: 0x5c656b, wireframe: true }), 0.55, 1.7, 0, spino);
  animators.push((t) => { spino.rotation.y = t * 2.2; });
  person(s4, 0.2, 2.4, -1.3);
  // 5. gotowanie
  const s5 = station(4, 9, -4, 1.6, 15);
  vat(s5, C.whey);
  const puffs: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const p = sph(0.35, 0xffffff, 0, 2, 0, s5, { transparent: true, opacity: 0.6, depthWrite: false });
    p.castShadow = false;
    puffs.push(p);
  }
  animators.push((t) => puffs.forEach((p, i) => {
    const k = (t * 0.35 + i / puffs.length) % 1;
    p.position.set(Math.sin(i * 2.1) * 0.7 + Math.sin(t + i) * 0.15, 2.2 + k * 3, Math.cos(i * 2.1) * 0.7);
    p.scale.setScalar(0.6 + k * 1.2);
    (p.material as THREE.MeshLambertMaterial).opacity = 0.65 * (1 - k);
  }));
  const fire = cyl(1.2, 1.2, 0.05, 0xe46b2c, 0, 0.09, 0, s5, 24, { transparent: true, opacity: 0.6 });
  fire.castShadow = false;
  animators.push((t) => { (fire.material as THREE.MeshLambertMaterial).opacity = 0.35 + 0.25 * Math.sin(t * 6); });
  // 6. bliźniaki: masa w płótnie na drążku
  const s6 = station(5, 14.5, -4, 2, 15);
  vat(s6, C.whey);
  [-2.3, 2.3].forEach((z) => box(0.18, 4, 0.18, C.wood, 0, 0, z, s6));
  box(0.2, 0.2, 4.8, C.wood, 0, 4, 0, s6);
  const bundle = new THREE.Group();
  s6.add(bundle);
  cyl(0.03, 0.03, 1.2, 0xbbb2a0, 0, 2.9, 0, bundle, 6);
  sph(0.85, 0xf6f3ec, 0, 2.6, 0, bundle).scale.set(1, 0.85, 1);
  animators.push((t) => { bundle.position.y = 0.35 + 0.35 * Math.sin(t * 1.1); });
  person(s6, 0.3, 2.6, -1.6);
  // 7. stół z formami
  const s7 = station(6, 7, 2.2, 1.2, 14);
  box(7, 0.16, 2, C.wood, 0, 1.0, 0, s7);
  [[-3.3, -0.8], [3.3, -0.8], [-3.3, 0.8], [3.3, 0.8]].forEach(([x, z]) => box(0.16, 1, 0.16, C.wood, x, 0, z, s7));
  [-2.4, -0.8, 0.8, 2.4].forEach((x) => {
    cyl(0.58, 0.58, 0.42, C.rindPale, x, 1.16, 0, s7, 28);
    cyl(0.62, 0.62, 0.34, C.steel, x, 1.2, 0, s7, 28, { side: THREE.DoubleSide });
  });
  box(0.25, 0.02, 0.15, 0xfbf7ea, -2.4, 1.59, 0, s7);
  person(s7, 0, 1.8, Math.PI / 2 + 0.2);

  // ---------- 8. solanka
  building({ x: 30, z: -8, w: 13, d: 10, h: 3, step: 7, label: 'Salting room' });
  const s8 = station(7, 30, -8.5, 0.8, 15);
  box(9.5, 0.45, 6.4, 0x9aa7ac, 0, 0, 0, s8);
  [-3.1, 3.1].forEach((z) => box(9.5, 0.8, 0.2, 0x8d999e, 0, 0, z, s8));
  [-4.65, 4.65].forEach((x) => box(0.2, 0.8, 6.4, 0x8d999e, x, 0, 0, s8));
  box(9.1, 0.04, 6.0, C.water, 0, 0.6, 0, s8, { transparent: true, opacity: 0.8 }).castShadow = false;
  const floaters: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) floaters.push(cyl(0.6, 0.6, 0.38, C.rindPale, -3.5 + (i % 5) * 1.75, 0.42, i < 5 ? -1.3 : 1.3, s8, 24));
  animators.push((t) => floaters.forEach((f, i) => { f.position.y = 0.6 + 0.06 * Math.sin(t * 1.6 + i); }));

  // ---------- 9. dojrzewalnia
  building({ x: 30, z: 13, w: 15, d: 13, h: 5.2, step: 8, label: 'Ageing warehouse' });
  const s9 = station(8, 30, 12, 2.2, 20);
  [-4, 0, 4].forEach((rz) => {
    [-6.2, 6.2].forEach((x) => box(0.2, 4.6, 0.2, C.wood, x, 0, rz, s9));
    [0.15, 1.3, 2.45, 3.6].forEach((y) => {
      box(12.6, 0.12, 1.3, C.wood, 0, y, rz, s9);
      for (let i = 0; i < 9; i++) cyl(0.58, 0.58, 0.42, 0xd99f3f, -5.4 + i * 1.35, y + 0.12, rz, s9, 20);
    });
  });
  const brush = box(0.6, 0.18, 0.3, 0x6b4a2e, -5.4, 2.97, 0, s9);
  animators.push((t) => { brush.position.x = -5.4 + 0.25 * Math.sin(t * 7); });

  // ---------- 10. próba młotkiem
  const s10 = station(9, 19, 21, 1.3, 12);
  box(1.8, 0.9, 1.4, C.wood, 0, 0, 0, s10);
  cyl(0.62, 0.62, 0.45, 0xd99f3f, 0, 0.9, 0, s10, 26);
  add(new THREE.RingGeometry(0.22, 0.3, 20), 0x4a2a10, 0, 1.36, 0, s10).rotation.x = -Math.PI / 2;
  const inspector = person(s10, -1.6, 0, 0, 0x3b5875);
  box(0.08, 0.5, 0.08, C.wood, 0.75, -0.1, 0, inspector.arm);
  box(0.3, 0.16, 0.16, 0x7a8288, 0.75, 0.38, 0, inspector.arm);
  animators.push((t) => { inspector.arm.rotation.z = -0.15 - 0.55 * Math.max(0, Math.sin(t * 5)); });
  areaLabels.push({ text: 'Hammer test', pos: new THREE.Vector3(19, 0.3, 24.2) });

  // ---------- 11. gotowy ser
  const s11 = station(10, 4, 21, 1.8, 15);
  cyl(2.1, 2.3, 0.8, 0xe6dccb, 0, 0, 0, s11, 32);
  const wedgeShape = new THREE.Shape();
  wedgeShape.moveTo(0, 0);
  wedgeShape.lineTo(3.2, -1.1);
  wedgeShape.lineTo(3.2, 1.1);
  wedgeShape.closePath();
  add(new THREE.ExtrudeGeometry(wedgeShape, { depth: 1.5, bevelEnabled: false }), C.paste, -1.6, 0.8, 0, s11).rotation.x = -Math.PI / 2;
  box(0.25, 1.5, 2.2, C.rind, 1.72, 0.8, 0, s11);
  cyl(1.2, 1.2, 0.9, C.rind, -2.8, 0, 1.6, s11, 32);
  animators.push((t) => { s11.rotation.y = t * 0.25; });
  areaLabels.push({ text: 'The finished cheese', pos: new THREE.Vector3(4, 0.3, 25) });

  // ---------- numerki i podpisy (HTML nad canvasem)
  const badgeEls = stations.map((_, i) => {
    const b = document.createElement('button');
    b.className = 'xp-badge';
    b.textContent = String(i + 1);
    b.setAttribute('aria-label', `Step ${i + 1}: ${STEPS[i].title}, ${STEPS[i].place}`);
    b.addEventListener('click', (e) => { e.stopPropagation(); onSelect(i); });
    b.addEventListener('pointerenter', () => setHover(i, b));
    b.addEventListener('pointerleave', () => setHover(-1));
    overlay.appendChild(b);
    return b;
  });
  const areaEls = areaLabels.map((a) => {
    const d = document.createElement('div');
    d.className = 'xp-area';
    d.textContent = a.text;
    overlay.appendChild(d);
    return d;
  });

  // ---------- podświetlanie i wybieranie obiektów
  const collectMats = (obj: THREE.Object3D, list: THREE.MeshLambertMaterial[]) => {
    obj.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      if (m && !Array.isArray(m) && 'emissive' in m) list.push(m as THREE.MeshLambertMaterial);
    });
    return list;
  };
  const stepMats = new Map<number, THREE.MeshLambertMaterial[]>();
  stations.forEach((s, i) => stepMats.set(i, collectMats(s.group, [])));
  buildings.forEach((b) => { if (b.g.userData.step != null && b.stepOnly == null) collectMats(b.g, stepMats.get(b.g.userData.step)!); });
  const areaMats = new Map<AreaName, THREE.MeshLambertMaterial[]>();
  buildings.forEach((b) => { if (b.area) areaMats.set(b.area, collectMats(b.g, [])); });

  let current = -1;
  let hovered: Pick = -1;
  const paint = (step: number, hex: number) => (stepMats.get(step) ?? []).forEach((m) => m.emissive.setHex(hex));
  const isArea = (p: Pick): p is `area:${AreaName}` => typeof p === 'string';
  const moveTip = (x: number, y: number) => { tip.style.left = `${x}px`; tip.style.top = `${y}px`; };
  function setHover(p: Pick, anchorEl?: HTMLElement) {
    if (hovered === p) return;
    if (isArea(hovered)) areaMats.get(hovered.slice(5) as AreaName)!.forEach((m) => m.emissive.setHex(0));
    else if (hovered >= 0 && hovered !== current) paint(hovered, 0);
    hovered = p;
    if (isArea(p)) areaMats.get(p.slice(5) as AreaName)!.forEach((m) => m.emissive.setHex(0x2a1e08));
    else if (p >= 0 && p !== current) paint(p, 0x3a2a0a);
    renderer.domElement.style.cursor = isArea(p) || p >= 0 ? 'pointer' : '';
    if (!isArea(p) && p < 0) { tip.hidden = true; return; }
    tip.replaceChildren();
    const b = document.createElement('b');
    b.textContent = isArea(p) ? 'Dairy (caseificio)' : `${p + 1}. ${STEPS[p].title}`;
    tip.append(b, isArea(p) ? 'Click to look inside' : STEPS[p].place);
    tip.hidden = false;
    if (anchorEl) {
      const r = anchorEl.getBoundingClientRect(), v = host.getBoundingClientRect();
      moveTip(r.left - v.left + 10, r.top - v.top);
    }
  }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const pickables: THREE.Object3D[] = [...stations.map((s) => s.group), ...buildings.map((b) => b.g)];
  const visibleChain = (o: THREE.Object3D | null) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  function pick(ev: PointerEvent): Pick {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    for (const h of ray.intersectObjects(pickables, true)) {
      if (!visibleChain(h.object)) continue;
      for (let p: THREE.Object3D | null = h.object; p; p = p.parent) {
        if (p.userData.step != null) return p.userData.step as number;
        if (p.userData.area) return `area:${p.userData.area as AreaName}`;
      }
      return -1;
    }
    return -1;
  }
  let downAt: [number, number] | null = null;
  const onDown = (e: PointerEvent) => { downAt = [e.clientX, e.clientY]; };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    const p = pick(e);
    setHover(p);
    if (isArea(p) || p >= 0) { const v = host.getBoundingClientRect(); moveTip(e.clientX - v.left, e.clientY - v.top); }
  };
  const onLeave = () => setHover(-1);
  const onUp = (e: PointerEvent) => {
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
    const p = pick(e);
    if (isArea(p)) { onUserMove(); goArea(p.slice(5) as AreaName); }
    else if (p >= 0) onSelect(p);
  };
  renderer.domElement.addEventListener('pointerdown', onDown);
  renderer.domElement.addEventListener('pointermove', onMove);
  renderer.domElement.addEventListener('pointerleave', onLeave);
  renderer.domElement.addEventListener('pointerup', onUp);

  // ---------- kamera
  const HOME = { target: new THREE.Vector3(-3, 0, 4), dir: new THREE.Vector3(0.42, 0.78, 0.82).normalize(), dist: 132 };
  const AREAS: Record<AreaName, { target: THREE.Vector3; dist: number }> = {
    farm: { target: new THREE.Vector3(-26, 0, 2), dist: 58 },
    dairy: { target: new THREE.Vector3(7, 0, -2), dist: 50 },
    salt: { target: new THREE.Vector3(27, 0, 8), dist: 58 },
  };
  const viewDir = new THREE.Vector3(0.38, 0.8, 0.78).normalize();
  let flight: { t0: number; ms: number; fromT: THREE.Vector3; toT: THREE.Vector3; fromP: THREE.Vector3; toP: THREE.Vector3 } | null = null;
  function flyTo(target: THREE.Vector3, dist: number, dir = viewDir) {
    const pos = target.clone().add(dir.clone().multiplyScalar(dist));
    if (reduceMotion) { controls.target.copy(target); camera.position.copy(pos); flight = null; return; }
    flight = { t0: performance.now(), ms: 1100, fromT: controls.target.clone(), toT: target.clone(), fromP: camera.position.clone(), toP: pos };
  }
  controls.addEventListener('start', () => { flight = null; onUserMove(); });
  const fitHome = () => HOME.dist * Math.max(1, 1.45 / (host.clientWidth / Math.max(1, host.clientHeight)));
  controls.target.copy(HOME.target);
  camera.position.copy(HOME.target.clone().add(HOME.dir.clone().multiplyScalar(fitHome())));

  // ---------- dachy
  let roofsOn = true;
  const box3 = new THREE.Box3();
  function stationInside(step: number, b: Building) {
    const s = stations[step];
    if (!s) return false;
    if (b.stepOnly != null) return b.stepOnly === step;
    box3.setFromObject(b.g);
    const p = s.group.position;
    return p.x > box3.min.x && p.x < box3.max.x && p.z > box3.min.z && p.z < box3.max.z;
  }
  function updateRoofs() {
    buildings.forEach((b) => {
      const inside = current >= 0 && (b.g.userData.step === current || stationInside(current, b));
      b.roof.visible = roofsOn && !inside && !b.opened;
    });
  }
  function goArea(area: AreaName) {
    buildings.forEach((b) => (b.opened = b.area === area));
    updateRoofs();
    setHover(-1);
    flyTo(AREAS[area].target, AREAS[area].dist);
  }

  // ---------- rozmiar i pętla
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();
  const v = new THREE.Vector3();
  const timer = new THREE.Timer();
  const place = (elm: HTMLElement, pos: THREE.Vector3, w: number, h: number, extra: string) => {
    v.copy(pos).project(camera);
    const off = v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1;
    elm.style.display = off ? 'none' : '';
    const x = ((v.x + 1) / 2) * w, y = ((1 - v.y) / 2) * h;
    if (!off) elm.style.transform = `translate(${x}px, ${y}px)${extra}`;
    return off ? null : [x, y];
  };
  const areaW: number[] = [];
  let raf = 0;
  const loop = (now: number) => {
    timer.update(now);
    const t = timer.getElapsed();
    if (!reduceMotion) animators.forEach((a) => a(t));
    if (flight) {
      const k = Math.min(1, (performance.now() - flight.t0) / flight.ms);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      controls.target.lerpVectors(flight.fromT, flight.toT, e);
      camera.position.lerpVectors(flight.fromP, flight.toP, e);
      if (k >= 1) flight = null;
    }
    controls.update();
    renderer.render(scene, camera);
    const w = host.clientWidth, h = host.clientHeight;
    stations.forEach((s, i) => place(badgeEls[i], s.anchor, w, h, i === current ? ' scale(1.2)' : ''));
    // podpis nachodzący na wcześniejszy znika do obrotu albo przybliżenia (na telefonie leżały na sobie)
    const kept: { x: number; y: number; w: number }[] = [];
    areaLabels.forEach((a, i) => {
      const at = place(areaEls[i], a.pos, w, h, ' translate(-50%, -50%)');
      if (!at) return;
      const l = { x: at[0], y: at[1], w: (areaW[i] ||= areaEls[i].offsetWidth) };
      const hit = kept.some((k) => Math.abs(k.x - l.x) < (k.w + l.w) / 2 && Math.abs(k.y - l.y) < 24);
      areaEls[i].style.visibility = hit ? 'hidden' : '';
      if (!hit) kept.push(l);
    });
    raf = requestAnimationFrame(loop);
  };
  if (reduceMotion) animators.forEach((a) => a(1));
  raf = requestAnimationFrame(loop);

  let painted = -1;
  return {
    focus(step, seen) {
      if (painted >= 0) paint(painted, 0);
      current = step;
      painted = step;
      if (step >= 0) paint(step, 0x2a1408);
      badgeEls.forEach((b, k) => { b.classList.toggle('active', k === step); b.classList.toggle('seen', seen.has(k)); });
      if (step >= 0) buildings.forEach((b) => (b.opened = false));
      updateRoofs();
      if (step >= 0) flyTo(stations[step].focus, stations[step].dist * 1.6);
    },
    home() {
      buildings.forEach((b) => (b.opened = false));
      updateRoofs();
      flyTo(HOME.target, fitHome(), HOME.dir);
    },
    toggleRoofs() {
      roofsOn = !roofsOn;
      updateRoofs();
      return roofsOn;
    },
    goArea,
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        mats.forEach((x) => x.dispose());
      });
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      overlay.replaceChildren();
    },
  };
}
