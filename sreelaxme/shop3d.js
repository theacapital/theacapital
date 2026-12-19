// Sree Laxme Jewellery: 3D showroom (three.js r169, vendored)
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const SL = window.SL;
const box = document.getElementById('map');
const canvas = document.getElementById('c');
const labelsEl = document.getElementById('labels');
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOB = matchMedia('(max-width:760px)').matches;
const wait = ms => new Promise(r => setTimeout(r, RM ? 0 : ms));

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  box.classList.add('nogl');
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, MOB ? 1.5 : 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x07291d);
scene.fog = new THREE.Fog(0x07291d, 16, 34);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.75;

const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 90);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.enablePan = false;
controls.minPolarAngle = 0.15;
controls.maxPolarAngle = 1.45;
controls.minDistance = 2.5;
controls.maxDistance = 24;
controls.autoRotate = !RM;
controls.autoRotateSpeed = 0.55;
controls.target.set(0, 1.1, 0);

/* ---------------- materials ---------------- */
const hdr = (hex, k) => new THREE.Color(hex).multiplyScalar(k);
const M = {
  gold: new THREE.MeshStandardMaterial({ color: 0xf3c55a, metalness: 1, roughness: 0.2 }),
  goldSoft: new THREE.MeshStandardMaterial({ color: 0xd9a845, metalness: 1, roughness: 0.38 }),
  silver: new THREE.MeshStandardMaterial({ color: 0xeef1f5, metalness: 1, roughness: 0.16 }),
  lacquer: new THREE.MeshPhysicalMaterial({ color: 0x0c4430, metalness: 0.1, roughness: 0.55, sheen: 1, sheenColor: new THREE.Color(0x2f8a67), sheenRoughness: 0.45 }),
  lacquer2: new THREE.MeshPhysicalMaterial({ color: 0x125a40, metalness: 0.1, roughness: 0.5, sheen: 1, sheenColor: new THREE.Color(0x3fa77a) }),
  steel: new THREE.MeshStandardMaterial({ color: 0xcfb57c, metalness: 0.85, roughness: 0.3 }),
  velvet: new THREE.MeshPhysicalMaterial({ color: 0x0b4a32, roughness: 0.9, sheen: 1, sheenColor: new THREE.Color(0x5fc79a), sheenRoughness: 0.4 }),
  velvetDark: new THREE.MeshPhysicalMaterial({ color: 0x083a27, roughness: 0.9, sheen: 1, sheenColor: new THREE.Color(0x3fa77a) }),
  bust: new THREE.MeshPhysicalMaterial({ color: 0x0e4d35, roughness: 0.85, sheen: 1, sheenColor: new THREE.Color(0x6fd3a6) }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0xdff6ff, metalness: 0, roughness: 0.02, transparent: true, opacity: 0.07, envMapIntensity: 0.7, depthWrite: false }),
  ruby: new THREE.MeshStandardMaterial({ color: 0xd0123a, metalness: 0.1, roughness: 0.06, emissive: 0x3a000c }),
  em: new THREE.MeshStandardMaterial({ color: 0x12a05c, metalness: 0.1, roughness: 0.06, emissive: 0x002a12 }),
  dia: new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.95, roughness: 0.02, envMapIntensity: 3 }),
  pearl: new THREE.MeshStandardMaterial({ color: 0xf6efe0, metalness: 0.1, roughness: 0.32 }),
  black: new THREE.MeshStandardMaterial({ color: 0x0b0b0e, metalness: 0.3, roughness: 0.25 }),
  floor: new THREE.MeshStandardMaterial({ color: 0x0f3a2a, metalness: 0.2, roughness: 0.18 }),
  led: new THREE.MeshBasicMaterial({ color: hdr(0xfff1c8, 1.5) }),
  ledSoft: new THREE.MeshBasicMaterial({ color: hdr(0xe6c068, 1.3) }),
  cyan: new THREE.MeshBasicMaterial({ color: hdr(0x5fe0b4, 1.2), transparent: true, opacity: 0.9 }),
  green: new THREE.MeshBasicMaterial({ color: new THREE.Color(0x18c07a) })
};

/* soft radial texture for glows and contact shadows */
function radialTex(inner, outer) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const T_SHADOW = radialTex('rgba(0,15,8,.55)', 'rgba(0,15,8,0)');
const T_GLOW = radialTex('rgba(230,192,104,.7)', 'rgba(230,192,104,0)');
const T_GLOWG = radialTex('rgba(77,255,154,.9)', 'rgba(77,255,154,0)');

/* ---------------- helpers ---------------- */
const mesh = (geo, mat, x = 0, y = 0, z = 0, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (parent) parent.add(m); return m; };
const RB = (w, h, d, r = 0.02) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const SPH = r => new THREE.SphereGeometry(r, 16, 12);
function blob(parent, w, d, tex = T_SHADOW, y = 0.004, op = 1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: op }));
  m.rotation.x = -Math.PI / 2; m.position.y = y; parent.add(m); return m;
}
function beads(parent, curve, n, r, matFn, t0 = 0.02, t1 = 0.98, drop = 0) {
  for (let i = 0; i < n; i++) {
    const t = t0 + (t1 - t0) * i / (n - 1); const p = curve.getPointAt(t);
    mesh(SPH(r), matFn(i), p.x, p.y - drop, p.z, parent);
  }
}

/* ---------------- jewellery ---------------- */
function uCurve(bottom = 0.25, spread = 0.085, z = 0.1) {
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.045, 0.41, z - 0.06), new THREE.Vector3(-spread, 0.36, z - 0.02),
    new THREE.Vector3(-spread * 0.8, bottom + 0.06, z), new THREE.Vector3(0, bottom, z + 0.005),
    new THREE.Vector3(spread * 0.8, bottom + 0.06, z), new THREE.Vector3(spread, 0.36, z - 0.02),
    new THREE.Vector3(0.045, 0.41, z - 0.06)]);
}
function bust() {
  const pts = [[0, 0], [0.13, 0], [0.135, 0.015], [0.12, 0.05], [0.16, 0.16], [0.17, 0.21], [0.14, 0.27], [0.06, 0.31], [0.045, 0.35], [0.045, 0.46], [0.05, 0.47], [0, 0.47]].map(p => new THREE.Vector2(p[0], p[1]));
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 36), M.bust); m.scale.z = 0.6; return m;
}
function necklace(type) {
  const g = new THREE.Group();
  const deep = { haram: 0.13, kasu: 0.2, temple: 0.14, pearl: 0.17 }[type] ?? 0.24;
  const c = uCurve(deep, type === 'choker' ? 0.07 : 0.088, 0.1);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 60, type === 'choker' ? 0.009 : 0.0035, 6), M.gold));
  if (type === 'kasu') { for (let i = 0; i < 15; i++) { const p = c.getPointAt(0.06 + 0.88 * i / 14); const k = mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.002, 20), M.gold, p.x, p.y - 0.012, p.z + 0.004, g); k.rotation.x = Math.PI / 2; } }
  else if (type === 'pearl') { beads(g, c, 30, 0.0065, () => M.pearl); beads(g, uCurve(deep - 0.04, 0.1, 0.105), 34, 0.0065, () => M.pearl); }
  else if (type === 'diamond') beads(g, c, 26, 0.0055, () => M.dia);
  else beads(g, c, type === 'choker' ? 17 : 21, type === 'choker' ? 0.008 : 0.0065, i => (type === 'beads' || type === 'temple') ? M.gold : (i % 2 ? M.ruby : M.em));
  const bot = c.getPointAt(0.5);
  const pend = mesh(new THREE.SphereGeometry(type === 'temple' || type === 'kasu' ? 0.024 : 0.016, 20, 14), type === 'diamond' ? M.dia : type === 'emerald' ? M.em : M.ruby, bot.x, bot.y - 0.025, bot.z + 0.006, g);
  pend.scale.z = 0.6;
  const ring = mesh(new THREE.TorusGeometry(pend.geometry.parameters.radius + 0.004, 0.004, 8, 28), M.gold, pend.position.x, pend.position.y, pend.position.z, g);
  ring.scale.z = 0.6;
  return g;
}
function bustWith(type) { const g = new THREE.Group(); g.add(bust()); g.add(necklace(type)); return g; }
function earring(mat = M.ruby) {
  const g = new THREE.Group();
  mesh(SPH(0.008), mat, 0, 0, 0, g);
  mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.02, 6), M.gold, 0, -0.012, 0, g);
  const bell = mesh(new THREE.SphereGeometry(0.017, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.gold, 0, -0.04, 0, g);
  bell.material = M.gold;
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; mesh(SPH(0.0035), M.pearl, Math.cos(a) * 0.017, -0.046, Math.sin(a) * 0.017, g); }
  return g;
}
function bangle(r = 0.045, tube = 0.006, mat = M.gold) { const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 10, 40), mat); return m; }
function ring(mat = M.ruby) {
  const g = new THREE.Group();
  mesh(new THREE.TorusGeometry(0.018, 0.0035, 8, 28), M.gold, 0, 0, 0, g);
  mesh(SPH(0.0065), mat, 0, 0.021, 0, g);
  return g;
}
function lamp() {
  const pts = [[0, 0], [0.06, 0], [0.065, 0.01], [0.03, 0.04], [0.012, 0.06], [0.01, 0.2], [0.02, 0.21], [0.01, 0.22], [0.012, 0.25], [0.07, 0.27], [0.075, 0.28], [0.01, 0.28], [0.008, 0.32], [0, 0.33]].map(p => new THREE.Vector2(p[0], p[1]));
  const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 28), M.silver));
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const f = mesh(new THREE.ConeGeometry(0.006, 0.02, 8), new THREE.MeshBasicMaterial({ color: hdr(0xffa630, 2.5) }), Math.cos(a) * 0.06, 0.295, Math.sin(a) * 0.06, g); f.userData.flame = true; }
  return g;
}
function coinStack(n) { const g = new THREE.Group(); for (let i = 0; i < n; i++) mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.008, 32), M.gold, (Math.random() - .5) * .004, 0.006 + i * 0.0085, 0, g); return g; }

/* ---------------- room ---------------- */
const W = 12, D = 9, H = 3.4;
const room = new THREE.Group(); scene.add(room);
// floor + futuristic platform
const floor = mesh(new THREE.PlaneGeometry(W, D), M.floor, 0, 0, 0, room); floor.rotation.x = -Math.PI / 2;
{
  const pos = [];
  for (let x = -W / 2; x <= W / 2 + 1e-6; x += 0.75) pos.push(x, 0.003, -D / 2, x, 0.003, D / 2);
  for (let z = -D / 2; z <= D / 2 + 1e-6; z += 0.75) pos.push(-W / 2, 0.003, z, W / 2, 0.003, z);
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  room.add(new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: 0xd9b25a, transparent: true, opacity: 0.14 })));
  const plat = mesh(new THREE.RingGeometry(8.2, 8.26, 128), M.ledSoft, 0, 0.002, 0, room); plat.rotation.x = -Math.PI / 2;
  const plat2 = mesh(new THREE.RingGeometry(8.6, 8.62, 128), M.cyan, 0, 0.002, 0, room); plat2.rotation.x = -Math.PI / 2;
  const base = mesh(new THREE.CircleGeometry(8.2, 96), new THREE.MeshStandardMaterial({ color: 0x0a3022, metalness: 0.1, roughness: 0.4 }), 0, -0.01, 0, room); base.rotation.x = -Math.PI / 2;
}
// walls (fade when the camera is outside them, like a dollhouse)
const walls = [];
function wall(parts, center, normal) {
  const mat = new THREE.MeshPhysicalMaterial({ color: 0x0d4732, roughness: 0.92, sheen: 1, sheenColor: new THREE.Color(0x3fa77a), sheenRoughness: 0.5, transparent: true });
  const stripMat = M.ledSoft.clone(); stripMat.transparent = true;
  const grp = new THREE.Group(); room.add(grp);
  parts.forEach(([w, h, d, x, y, z]) => mesh(BX(w, h, d), mat, x, y, z, grp));
  walls.push({ grp, mat, stripMat, center: new THREE.Vector3(...center), n: new THREE.Vector3(...normal), op: 1 });
  return { grp, stripMat };
}
const t = 0.12;
const wb = wall([[W + 2 * t, H, t, 0, H / 2, -D / 2 - t / 2]], [0, H / 2, -D / 2], [0, 0, 1]);
const wl = wall([[t, H, D, -W / 2 - t / 2, H / 2, 0]], [-W / 2, H / 2, 0], [1, 0, 0]);
const wr = wall([[t, H, D, W / 2 + t / 2, H / 2, 0]], [W / 2, H / 2, 0], [-1, 0, 0]);
const wf = wall([[W / 2 - 1.2 + t, H, t, -(W / 2 + 1.2) / 2 - t / 2, H / 2, D / 2 + t / 2], [W / 2 - 1.2 + t, H, t, (W / 2 + 1.2) / 2 + t / 2, H / 2, D / 2 + t / 2], [2.4, H - 2.5, t, 0, 2.5 + (H - 2.5) / 2, D / 2 + t / 2]], [0, H / 2, D / 2], [0, 0, -1]);
// glowing strips along the top and floor of each wall
function strip(w, x, y, z, ry, wobj) { const m = mesh(BX(w, 0.012, 0.012), wobj.stripMat, x, y, z, wobj.grp); m.rotation.y = ry; }
[[wb, W, 0, -D / 2 + 0.01, 0], [wl, D, -W / 2 + 0.01, 0, Math.PI / 2], [wr, D, W / 2 - 0.01, 0, Math.PI / 2]].forEach(([w, len, x, z, ry]) => { strip(len, x, H - 0.05, z, ry, w); strip(len, x, 0.06, z, ry, w); });
// back wall emblem
{
  const g = new THREE.Group(); g.position.set(0, 2.95, -D / 2 + 0.03); wb.grp.add(g);
  mesh(new THREE.TorusGeometry(0.34, 0.012, 10, 64), M.led, 0, 0, 0, g);
  mesh(new THREE.TorusGeometry(0.4, 0.004, 8, 64), wb.stripMat, 0, 0, 0, g);
  const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = 512; c.height = 660; c.getContext('2d').drawImage(img, 0, 0, 512, 660); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; const p = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.593), new THREE.MeshBasicMaterial({ map: tx, transparent: true, toneMapped: false })); p.position.z = 0.01; g.add(p); }; img.src = './logo.svg';
}
// entrance: glass doors + gate glow
{
  const g = new THREE.Group(); g.position.set(0, 0, D / 2); wf.grp.add(g);
  [-1, 1].forEach(s => { mesh(BX(0.05, 2.5, 0.06), M.gold, s * 1.2, 1.25, 0, g); mesh(BX(1.15, 2.4, 0.02), M.glass, s * 0.6, 1.22, 0, g); });
  mesh(BX(2.45, 0.05, 0.06), M.gold, 0, 2.5, 0, g);
  const gate = blob(room, 2.4, 1.2, T_GLOWG, 0.006, 0.6); gate.position.set(0, 0.006, D / 2 - 0.4);
}
// floating halo
const halo = new THREE.Group(); halo.position.set(0, 3.25, 0); room.add(halo);
mesh(new THREE.TorusGeometry(2.4, 0.018, 10, 160), M.led, 0, 0, 0, halo).rotation.x = Math.PI / 2;
const haloC = mesh(new THREE.TorusGeometry(2.6, 0.006, 8, 160), M.cyan, 0, -0.05, 0, halo); haloC.rotation.x = Math.PI / 2;
// lights
scene.add(new THREE.HemisphereLight(0xfff3dc, 0x0c3324, 0.8));
const key = new THREE.DirectionalLight(0xffffff, 1.7); key.position.set(4, 9, 7); scene.add(key);
[[-3.5, 2.9, -2.5], [3.5, 2.9, -2.5], [-3, 2.9, 2.2], [3, 2.9, 2.2], [0, 2.9, 0]].forEach(p => { const l = new THREE.PointLight(0xfff4dc, 5, 8, 2); l.position.set(...p); scene.add(l); });

/* ---------------- zones ---------------- */
const zones = {};
const pickables = [];
function register(id, group, kind, opts = {}) {
  group.traverse(o => { if (o.isMesh) { o.userData.zone = id; pickables.push(o); } });
  zones[id] = Object.assign({ id, group, kind, a: 0, target: 0, apply: () => {} }, opts);
  return zones[id];
}
/* wall cabinet: floats on the wall above hip height */
function wallCab(id, w, h, place, fill, arch) {
  const d = 0.42, th = 0.05;
  const g = new THREE.Group();
  const [wallName, along, yb] = place;
  const yc = yb + h / 2;
  if (wallName === 'back') { g.position.set(along, yc, -D / 2 + d / 2); }
  if (wallName === 'left') { g.position.set(-W / 2 + d / 2, yc, along); g.rotation.y = Math.PI / 2; }
  if (wallName === 'right') { g.position.set(W / 2 - d / 2, yc, along); g.rotation.y = -Math.PI / 2; }
  room.add(g);
  mesh(RB(w, th, d, 0.02), M.lacquer, 0, h / 2 - th / 2, 0, g);
  mesh(RB(w, th, d, 0.02), M.lacquer, 0, -h / 2 + th / 2, 0, g);
  mesh(RB(th, h, d, 0.02), M.lacquer, -w / 2 + th / 2, 0, 0, g);
  mesh(RB(th, h, d, 0.02), M.lacquer, w / 2 - th / 2, 0, 0, g);
  mesh(new THREE.PlaneGeometry(w - 2 * th, h - 2 * th), M.velvet, 0, 0, -d / 2 + 0.01, g);
  // gold front frame + led
  [[w, 0.014, 0, h / 2], [w, 0.014, 0, -h / 2]].forEach(([ww, hh, x, y]) => mesh(BX(ww, hh, 0.014), M.gold, x, y, d / 2, g));
  [-1, 1].forEach(s => mesh(BX(0.014, h, 0.014), M.gold, s * w / 2, 0, d / 2, g));
  const ledMat = M.led.clone();
  mesh(BX(w - 2 * th - 0.04, 0.01, 0.02), ledMat, 0, h / 2 - th - 0.012, d / 2 - 0.07, g);
  mesh(BX(w * 0.86, 0.01, 0.05), ledMat, 0, -h / 2 - 0.008, 0.02, g);
  const under = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.1, 1.0), new THREE.MeshBasicMaterial({ map: T_GLOW, transparent: true, depthWrite: false, opacity: 0.35 }));
  under.position.set(0, -h / 2 - 0.4, -d / 2 + 0.015); g.add(under);
  // glass shelf
  mesh(BX(w - 2 * th, 0.008, d - 0.06), M.glass, 0, -h / 2 + th + 0.01, 0, g);
  // sliding glass doors
  const doors = [-1, 1].map(s => mesh(BX(w / 2 - th, h - 2 * th, 0.012), M.glass, s * (w / 4 - th / 2), 0, d / 2 - 0.01, g));
  doors.forEach(dd => dd.userData.x0 = dd.position.x);
  // arch crown for the bridal cabinet
  if (arch) {
    const a = mesh(new THREE.TorusGeometry(w / 2, 0.022, 10, 80, Math.PI), M.gold, 0, h / 2, 0.1, g);
    mesh(new THREE.TorusGeometry(w / 2 - 0.08, 0.008, 8, 80, Math.PI), ledMat, 0, h / 2, 0.1, g);
    const fan = new THREE.Mesh(new THREE.CircleGeometry(w / 2 - 0.1, 64, 0, Math.PI), M.velvetDark); fan.position.set(0, h / 2, 0.08); g.add(fan);
    for (let i = 1; i < 12; i++) { const an = Math.PI * i / 12; mesh(BX(0.006, w / 2 - 0.16, 0.006), M.goldSoft, Math.cos(an) * (w / 4 - 0.05), h / 2 + Math.sin(an) * (w / 4 - 0.05), 0.09, g).rotation.z = an - Math.PI / 2; }
  }
  const inner = new THREE.Group(); inner.position.set(0, -h / 2 + th + 0.015, -0.04); g.add(inner);
  fill(inner, w - 2 * th, h - 2 * th);
  const z = register(id, g, 'wall', {
    apply(a) {
      doors.forEach(dd => { dd.position.x = dd.userData.x0 + Math.sign(dd.userData.x0) * a * (w / 2 - th); });
      inner.position.z = -0.04 + a * 0.12;
      ledMat.color.copy(hdr(0xfff1c8, 1.5 + a * 1.2));
    },
    view() { const c = new THREE.Vector3(); g.getWorldPosition(c); const n = new THREE.Vector3(0, 0, 1).applyQuaternion(g.quaternion); return { pos: c.clone().addScaledVector(n, Math.max(2.2, w * 0.95)).add(new THREE.Vector3(0, 0.1, 0)), tgt: c }; },
    anchor: () => { const c = new THREE.Vector3(0, h / 2 + (arch ? w / 2 : 0) + 0.18, 0.2); return g.localToWorld(c); }
  });
  z.ledMat = ledMat;
  return g;
}
function rowBusts(types) { return (p, w) => { types.forEach((t, i) => { const b = bustWith(t); b.position.set(-w / 2 + w * (i + 0.5) / types.length, 0, 0.02); b.scale.setScalar(1.35); p.add(b); }); }; }

wallCab('necklace', 2.7, 1.25, ['back', -3.9, 1.0], rowBusts(['choker', 'emerald', 'beads', 'diamond']));
wallCab('bridal', 2.6, 1.45, ['back', 0, 0.95], rowBusts(['kasu', 'temple', 'choker']), true);
wallCab('haram', 2.7, 1.25, ['back', 3.9, 1.0], rowBusts(['temple', 'pearl', 'kasu']));
wallCab('earrings', 2.5, 1.2, ['left', -2.2, 1.0], (p, w, h) => {
  for (let r = 0; r < 3; r++) {
    const y = 0.32 + r * 0.33;
    mesh(new THREE.CylinderGeometry(0.004, 0.004, w - 0.2, 8), M.gold, 0, y, 0, p).rotation.z = Math.PI / 2;
    for (let i = 0; i < 6; i++) { const x = -w / 2 + 0.25 + i * (w - 0.5) / 5; [-0.03, 0.03].forEach(o => { const e = earring([M.ruby, M.em, M.dia][(i + r) % 3]); e.position.set(x + o, y - 0.01, 0); e.scale.setScalar(1.5); p.add(e); }); }
  }
});
wallCab('bangles', 2.5, 1.2, ['left', 1.5, 1.0], (p, w) => {
  for (let r = 0; r < 3; r++) {
    const y = 0.25 + r * 0.33;
    mesh(new THREE.CylinderGeometry(0.006, 0.006, w - 0.2, 8), M.gold, 0, y + 0.05, 0, p).rotation.z = Math.PI / 2;
    for (let i = 0; i < 9; i++) { const b = bangle(0.05, r === 1 ? 0.008 : 0.006, (i + r) % 4 === 0 ? M.silver : M.gold); b.rotation.y = Math.PI / 2; b.position.set(-w / 2 + 0.22 + i * (w - 0.44) / 8, y, 0); p.add(b); if (r === 1) for (let k = 0; k < 6; k++) { const an = k / 6 * Math.PI * 2; mesh(SPH(0.0045), k % 2 ? M.ruby : M.em, b.position.x, y + Math.cos(an) * 0.05, Math.sin(an) * 0.05, p); } }
  }
});
wallCab('silverart', 2.5, 1.2, ['right', -1.6, 1.0], (p, w) => {
  [-0.85, 0, 0.85].forEach((x, i) => { const l = lamp(); l.position.set(x, 0, 0); l.scale.setScalar(i === 1 ? 1.7 : 1.35); p.add(l); });
  [-0.45, 0.45].forEach(x => { const pl = mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.012, 40), M.silver, x, 0.75, 0, p); pl.rotation.x = Math.PI / 2 - 0.25; mesh(new THREE.TorusGeometry(0.16, 0.006, 8, 40), M.silver, x, 0.75, 0.003, p).rotation.x = -0.25; });
  for (let i = 0; i < 3; i++) mesh(RB(0.12, 0.03, 0.06, 0.006), M.silver, -0.12 + i * 0.12, 0.02 + (i % 2) * 0.031, 0.1, p);
  const tum = mesh(new THREE.CylinderGeometry(0.035, 0.028, 0.09, 28), M.silver, 1.05, 0.045, 0.08, p);
});

/* floor showcases: below hip height */
function counter(id, x, z, w, d, h, ry, fillTop, style = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; room.add(g);
  blob(g, w + 0.8, d + 0.8, T_SHADOW, 0.004, 0.8);
  const bodyH = h - 0.26;
  mesh(RB(w, bodyH, d, 0.06), M.lacquer, 0, bodyH / 2, 0, g);
  const trim = style.silver ? M.silver : M.gold;
  mesh(RB(w + 0.02, 0.025, d + 0.02, 0.012), trim, 0, bodyH, 0, g);
  const kick = M.led.clone(); mesh(BX(w - 0.12, 0.012, 0.012), kick, 0, 0.05, d / 2 + 0.002, g);
  // drawers
  const nd = style.drawers ?? 3; const dws = [];
  for (let i = 0; i < nd; i++) {
    const dw = new THREE.Group(); const dwW = (w - 0.16) / nd - 0.03;
    dw.position.set(-w / 2 + 0.08 + (i + 0.5) * (w - 0.16) / nd, bodyH * 0.55, d / 2 + 0.012); g.add(dw);
    mesh(RB(dwW, bodyH * 0.42, 0.03, 0.01), M.lacquer2, 0, 0, 0, dw);
    mesh(BX(dwW * 0.4, 0.012, 0.016), trim, 0, 0, 0.022, dw);
    if (i === Math.floor(nd / 2)) { const tray = mesh(BX(dwW - 0.04, 0.03, d * 0.7), M.velvet, 0, bodyH * 0.12, -d * 0.35, dw); dws.push(dw); for (let k = 0; k < 5; k++) { const r = ring(k % 2 ? M.em : M.ruby); r.position.set(-dwW / 2 + 0.05 + k * (dwW - 0.1) / 4, bodyH * 0.12 + 0.03, -0.06); r.scale.setScalar(1.3); dw.add(r); } }
  }
  // glass showcase on top
  const top = new THREE.Group(); top.position.y = bodyH; g.add(top);
  mesh(BX(w - 0.06, 0.02, d - 0.06), M.velvet, 0, 0.012, 0, top);
  const lid = new THREE.Group(); top.add(lid);
  mesh(BX(w - 0.04, 0.24, d - 0.04), M.glass, 0, 0.14, 0, lid);
  const ledMat = M.led.clone(); mesh(BX(w - 0.1, 0.008, 0.02), ledMat, 0, 0.255, -d / 2 + 0.05, lid);
  const items = new THREE.Group(); items.position.y = 0.03; top.add(items);
  fillTop(items, w - 0.12, d - 0.12);
  const zn = register(id, g, 'counter', {
    apply(a) {
      dws.forEach(dw => dw.position.z = d / 2 + 0.012 + a * d * 0.55);
      lid.position.y = a * 0.3;
      items.position.y = 0.03 + a * 0.08;
      items.rotation.y = a * 0.25;
      ledMat.color.copy(hdr(0xfff1c8, 1.5 + a * 1.2)); kick.color.copy(hdr(0xfff1c8, 1.5 + a * 1.2));
    },
    view() { const c = new THREE.Vector3(0, h * 0.75, 0); g.localToWorld(c); const n = new THREE.Vector3(0, 0, 1).applyQuaternion(g.quaternion); return { pos: c.clone().addScaledVector(n, 1.9).add(new THREE.Vector3(0, 0.9, 0)), tgt: c }; },
    anchor: () => g.localToWorld(new THREE.Vector3(0, h + 0.45, 0))
  });
  zn.ledMat = ledMat;
  return g;
}
counter('rings', -2.1, 0.1, 2.4, 0.75, 0.95, 0, (p, w, d) => {
  for (let i = 0; i < 12; i++) { const r = ring([M.ruby, M.em, M.dia][i % 3]); r.position.set(-w / 2 + 0.1 + (i % 6) * (w - 0.2) / 5, 0.03, i < 6 ? -0.12 : 0.12); r.scale.setScalar(1.6); p.add(r); }
});
counter('chains', 2.1, 0.1, 2.4, 0.75, 0.95, 0, (p, w) => {
  for (let i = 0; i < 6; i++) { const k = mesh(new THREE.TorusKnotGeometry(0.04, 0.005, 90, 8, 2, 5), M.gold, -w / 2 + 0.15 + i * (w - 0.3) / 5, 0.02, (i % 2 ? 0.1 : -0.1), p); k.rotation.x = -Math.PI / 2; k.scale.z = 0.4; }
});
counter('silver', 0.6, 2.7, 1.9, 0.7, 0.92, 0, (p, w) => {
  [-0.55, 0, 0.55].forEach((x, i) => { const l = lamp(); l.position.set(x, 0, 0); l.scale.setScalar(i === 1 ? 0.62 : 0.5); p.add(l); });
  [-0.3, 0.3].forEach(x => { const b = bangle(0.04, 0.005, M.silver); b.rotation.x = -Math.PI / 2; b.position.set(x, 0.01, 0.15); p.add(b); });
}, { silver: true, drawers: 2 });
counter('kids', -4.3, 3.2, 1.4, 0.6, 0.72, Math.PI / 5, (p) => {
  [-0.4, -0.13, 0.13, 0.4].forEach((x, i) => { if (i % 2) { const b = bangle(0.03, 0.005); b.rotation.x = -Math.PI / 2; b.position.set(x, 0.01, 0); p.add(b); } else { const r = ring(M.ruby); r.position.set(x, 0.025, 0); r.scale.setScalar(1.4); p.add(r); } });
  const star = mesh(new THREE.OctahedronGeometry(0.05), M.gold, 0, 0.2, 0, p); star.userData.spin = true;
}, { drawers: 2 });

/* diamond lounge: round glass podium */
{
  const g = new THREE.Group(); g.position.set(-2.7, 0, 2.8); room.add(g);
  blob(g, 2.2, 2.2, T_SHADOW, 0.004, 0.8);
  const rug = mesh(new THREE.CircleGeometry(1.05, 64), M.velvetDark, 0, 0.006, 0, g); rug.rotation.x = -Math.PI / 2;
  const rugRing = mesh(new THREE.RingGeometry(1.03, 1.06, 96), M.cyan, 0, 0.008, 0, g); rugRing.rotation.x = -Math.PI / 2;
  mesh(new THREE.CylinderGeometry(0.48, 0.55, 0.85, 48), M.lacquer, 0, 0.425, 0, g);
  mesh(new THREE.TorusGeometry(0.5, 0.012, 10, 64), M.gold, 0, 0.85, 0, g).rotation.x = Math.PI / 2;
  const ledMat = M.led.clone(); mesh(new THREE.TorusGeometry(0.55, 0.008, 8, 64), ledMat, 0, 0.05, 0, g).rotation.x = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.08, 32), M.silver, 0, 0.89, 0, g);
  const gem = mesh(new THREE.OctahedronGeometry(0.075, 0), M.dia, 0, 1.03, 0, g); gem.scale.y = 1.2;
  const holo = mesh(new THREE.TorusGeometry(0.16, 0.003, 6, 64), M.cyan, 0, 1.03, 0, g);
  const dome = mesh(new THREE.SphereGeometry(0.4, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), M.glass, 0, 0.85, 0, g);
  // two lounge seats
  [-1, 1].forEach(s => { const seat = new THREE.Group(); seat.position.set(s * 0.95, 0, 0.55); seat.rotation.y = -s * 0.7; g.add(seat); mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.42, 32), M.velvet, 0, 0.21, 0, seat); mesh(new THREE.TorusGeometry(0.22, 0.01, 8, 40), M.gold, 0, 0.42, 0, seat).rotation.x = Math.PI / 2; });
  const z = register('diamond', g, 'podium', {
    apply(a) { dome.position.y = 0.85 + a * 0.55; gem.scale.set(1 + a * 0.8, 1.2 + a, 1 + a * 0.8); gem.position.y = 1.03 + a * 0.12; ledMat.color.copy(hdr(0xfff1c8, 1.5 + a * 1.5)); },
    view() { return { pos: new THREE.Vector3(-2.7 + 0.5, 1.9, 2.8 + 1.8), tgt: new THREE.Vector3(-2.7, 1.0, 2.8) }; },
    anchor: () => new THREE.Vector3(-2.7, 1.75, 2.8),
    tick(t) { gem.rotation.y = t * 0.8; holo.rotation.x = t * 1.3; holo.rotation.y = t * 0.7; }
  });
}
/* gold coin vault */
{
  const g = new THREE.Group(); g.position.set(4.5, 0, 2.6); g.rotation.y = -0.65; room.add(g);
  blob(g, 2, 2, T_SHADOW, 0.004, 0.85);
  mesh(new THREE.CylinderGeometry(0.62, 0.66, 1.25, 48), M.steel, 0, 0.625, 0, g);
  mesh(new THREE.TorusGeometry(0.63, 0.015, 8, 64), M.gold, 0, 1.25, 0, g).rotation.x = Math.PI / 2;
  const ledMat = M.led.clone(); mesh(new THREE.TorusGeometry(0.66, 0.009, 8, 64), ledMat, 0, 0.04, 0, g).rotation.x = Math.PI / 2;
  // coins inside (visible when the door opens)
  const coins = new THREE.Group(); coins.position.set(0, 0.5, 0.3); g.add(coins);
  const tray = mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.02, 40), M.velvet, 0, -0.012, 0, coins);
  [-0.14, 0, 0.14].forEach((x, i) => { const s = coinStack(5 + i * 3); s.position.x = x; coins.add(s); });
  const coinGlow = new THREE.PointLight(0xffc35a, 0, 1.6, 2); coinGlow.position.set(0, 0.7, 0.45); g.add(coinGlow);
  const pivot = new THREE.Group(); pivot.position.set(-0.4, 0.62, 0.66); g.add(pivot);
  const door = new THREE.Group(); door.position.set(0.4, 0, 0); pivot.add(door);
  mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.07, 48), M.steel, 0, 0, 0, door).rotation.x = Math.PI / 2;
  mesh(new THREE.TorusGeometry(0.4, 0.022, 10, 64), M.gold, 0, 0, 0.035, door);
  const wheel = new THREE.Group(); wheel.position.z = 0.06; door.add(wheel);
  mesh(new THREE.TorusGeometry(0.16, 0.012, 8, 48), M.gold, 0, 0, 0, wheel);
  for (let k = 0; k < 3; k++) mesh(BX(0.32, 0.018, 0.018), M.gold, 0, 0, 0, wheel).rotation.z = k * Math.PI / 3;
  mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 24), M.gold, 0, 0, 0.01, wheel).rotation.x = Math.PI / 2;
  const z = register('vault', g, 'vault', {
    apply(a) { const s = Math.min(1, a * 1.8); wheel.rotation.z = s * Math.PI * 2; const sw = Math.max(0, (a - 0.45) / 0.55); pivot.rotation.y = -sw * 1.9; coins.position.z = 0.3 + sw * 0.75; coins.position.y = 0.5 + sw * 0.25; coins.rotation.y = sw * 0.6; coinGlow.intensity = sw * 3; ledMat.color.copy(hdr(0xfff1c8, 1.5 + a * 1.5)); },
    view() { const c = g.localToWorld(new THREE.Vector3(0, 0.75, 0)); const n = new THREE.Vector3(0, 0, 1).applyQuaternion(g.quaternion); const side = new THREE.Vector3(1, 0, 0).applyQuaternion(g.quaternion); return { pos: c.clone().addScaledVector(n, 3.0).addScaledVector(side, 0.6).add(new THREE.Vector3(0, 1.0, 0)), tgt: c.clone().addScaledVector(n, 0.4) }; },
    anchor: () => g.localToWorld(new THREE.Vector3(0, 1.75, 0))
  });
}

/* ---------------- labels ---------------- */
const tags = {};
SL.ZONES.forEach(zd => {
  const b = document.createElement('button'); b.className = 'tag'; b.dataset.z = zd.id;
  b.innerHTML = `<b>${zd.no}</b><span>${zd.en}</span>`;
  b.addEventListener('click', () => go(zd.id));
  b.addEventListener('mouseenter', () => hover(zd.id)); b.addEventListener('mouseleave', () => hover(null));
  labelsEl.appendChild(b); tags[zd.id] = b;
});
const gate = document.createElement('div'); gate.className = 'tag gate'; gate.innerHTML = '<b>IN</b><span>Entrance</span>'; labelsEl.appendChild(gate);
const gateP = new THREE.Vector3(0, 2.9, D / 2);

/* ---------------- interaction ---------------- */
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
let hovered = null, down = null, cur = null, saved = null, busy = false, idleT = 0;
function hover(id) {
  if (hovered === id) return;
  if (hovered && zones[hovered] && hovered !== cur) zones[hovered].hot = 0;
  hovered = id; if (id && zones[id]) zones[id].hot = 1;
  Object.values(tags).forEach(t => t.classList.toggle('hot', t.dataset.z === id));
  canvas.style.cursor = id ? 'pointer' : '';
}
function pick(e) {
  const r = canvas.getBoundingClientRect();
  ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hit = ray.intersectObjects(pickables, false).find(h => h.object.visible);
  return hit ? hit.object.userData.zone : null;
}
canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !cur) hover(pick(e)); });
canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; idleT = 0; });
canvas.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 7) { const id = pick(e); if (id) go(id); } down = null; });

let tw = null;
function fly(pos, tgt, dur = 1.25) {
  if (RM) { camera.position.copy(pos); controls.target.copy(tgt); return Promise.resolve(); }
  return new Promise(res => { tw = { p0: camera.position.clone(), t0: controls.target.clone(), p1: pos.clone(), t1: tgt.clone(), s: performance.now(), d: dur * 1000, res }; });
}
const ease = k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
function screenOf(v) { const p = v.clone().project(camera); const r = canvas.getBoundingClientRect(); return [r.left + (p.x + 1) / 2 * r.width, r.top + (1 - p.y) / 2 * r.height]; }

function fit(v) { const asp = camera.aspect || 1.6; if (asp < 1.25) { const k = Math.min(2.1, 1.25 / asp * 0.85); v.pos = v.tgt.clone().add(v.pos.clone().sub(v.tgt).multiplyScalar(Math.max(1, k))); } return v; }
async function go(id, cat) {
  if (busy || !zones[id]) return;
  busy = true; document.getElementById('hint').style.opacity = 0;
  if (!cur) saved = { pos: camera.position.clone(), tgt: controls.target.clone(), rot: controls.autoRotate };
  if (cur && cur !== id) zones[cur].target = 0;
  cur = id; hover(null); box.classList.add('focus');
  Object.values(tags).forEach(t => t.classList.toggle('dim', t.dataset.z !== id));
  controls.autoRotate = false; controls.enabled = false;
  const v = fit(zones[id].view());
  await fly(v.pos, v.tgt, 1.3);
  zones[id].target = 1;
  await wait(800);
  const [x, y] = screenOf(fit(zones[id].view()).tgt);
  SL.openStage(id, x, y, cat);
  busy = false;
}
SL.go = go;
SL.onSwitch = id => { if (cur && zones[cur]) zones[cur].target = 0; cur = id; zones[id].target = 1; const v = fit(zones[id].view()); fly(v.pos, v.tgt, 1); };
SL.onClose = async () => {
  if (!cur) return;
  zones[cur].target = 0; const back = saved; cur = null;
  Object.values(tags).forEach(t => t.classList.remove('dim')); box.classList.remove('focus');
  if (back) await fly(back.pos, back.tgt, 1.2);
  controls.enabled = true; controls.autoRotate = back ? back.rot : true; syncBtns();
};

/* view buttons */
const VIEWS = {
  top: () => ({ pos: new THREE.Vector3(0.01, 17, 0.6), tgt: new THREE.Vector3(0, 0, 0.3) }),
  entrance: () => ({ pos: new THREE.Vector3(0, 1.65, D / 2 + 1.6), tgt: new THREE.Vector3(0, 1.35, 0) }),
  orbit: () => ({ pos: defaultPos(), tgt: new THREE.Vector3(0, 1.1, 0) })
};
function defaultPos() { const asp = camera.aspect || 1.6; const dist = asp < 0.9 ? 21 : asp < 1.3 ? 17 : 14.5; return new THREE.Vector3(0.62, 0.5, 0.6).normalize().multiplyScalar(dist).add(new THREE.Vector3(0, 1.1, 0)); }
const btns = [...document.querySelectorAll('.ctrl button')];
function syncBtns() { btns.forEach(b => b.classList.toggle('on', b.dataset.v === 'orbit' && controls.autoRotate)); }
btns.forEach(b => b.addEventListener('click', async () => {
  if (busy || cur) return; const v = b.dataset.v;
  if (v === 'orbit') { if (controls.autoRotate) { controls.autoRotate = false; } else { controls.enabled = false; await fly(VIEWS.orbit().pos, VIEWS.orbit().tgt, 1.1); controls.enabled = true; controls.autoRotate = true; } }
  else { controls.autoRotate = false; controls.enabled = false; await fly(VIEWS[v]().pos, VIEWS[v]().tgt, 1.3); controls.enabled = true; }
  syncBtns();
}));

/* ---------------- render loop ---------------- */
let composer, bloom;
function setupComposer(w, h) {
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.32, 0.45, 0.88);
  composer.addPass(bloom); composer.addPass(new OutputPass());
}
function resize() {
  const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  if (!composer) setupComposer(w, h);
  composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h);
}
new ResizeObserver(resize).observe(box); resize();
camera.position.copy(defaultPos()).multiplyScalar(1.6).setY(12);
let visible = true; new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(box);
const clock = new THREE.Clock(); let first = true;
const tmp = new THREE.Vector3();
function frame() {
  requestAnimationFrame(frame);
  if (!visible && !tw) return;
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  if (tw) { const k = Math.min(1, (performance.now() - tw.s) / tw.d); const e = ease(k); camera.position.lerpVectors(tw.p0, tw.p1, e); controls.target.lerpVectors(tw.t0, tw.t1, e); if (k >= 1) { const r = tw.res; tw = null; r(); } }
  else controls.update();
  // zones
  Object.values(zones).forEach(z => {
    const tg = Math.max(z.target, z.hot ? 0.12 : 0);
    z.a += (tg - z.a) * Math.min(1, dt * (RM ? 60 : 3.2)); z.apply(z.a); z.tick && z.tick(t);
  });
  // walls fade when the camera is outside them
  walls.forEach(wv => {
    const out = tmp.copy(camera.position).sub(wv.center).dot(wv.n) < 0;
    wv.op += ((out ? 0.06 : 1) - wv.op) * Math.min(1, dt * 6);
    wv.mat.opacity = wv.op; wv.mat.depthWrite = wv.op > 0.9; wv.stripMat.opacity = wv.op;
    wv.grp.children.forEach(c => { if (c.material === M.glass || c.isGroup) c.visible = wv.op > 0.2; });
  });
  halo.rotation.y = t * 0.12; haloC.rotation.z = -t * 0.3;
  scene.traverse(o => { if (o.userData.spin) o.rotation.y = t * 1.5; });
  composer.render();
  // labels
  const r = box.getBoundingClientRect();
  const place = (el, v) => { const p = v.clone().project(camera); const ok = p.z < 1 && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1.05; el.style.display = ok ? '' : 'none'; if (ok) { el.style.left = ((p.x + 1) / 2 * r.width).toFixed(1) + 'px'; el.style.top = ((1 - p.y) / 2 * r.height).toFixed(1) + 'px'; } };
  Object.values(zones).forEach(z => place(tags[z.id], z.anchor()));
  place(gate, gateP);
  if (first) { first = false; document.getElementById('load').classList.add('gone'); if (!RM) fly(VIEWS.orbit().pos, VIEWS.orbit().tgt, 2.2).then(() => { controls.enabled = true; }); else camera.position.copy(defaultPos()); }
}
controls.enabled = false;
frame();
box.classList.remove('nogl'); box.classList.add('ready');
