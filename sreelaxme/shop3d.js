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
renderer.toneMappingExposure = 0.82;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x07291d);

scene.fog = new THREE.Fog(0x07291d, 16, 34);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;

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

/* ---------------- room: modelled on the real Sree Laxme showroom ---------------- */
const W = 12, D = 9, H = 3.4;
const room = new THREE.Group(); scene.add(room);
/* textures */
const texLoader = new THREE.TextureLoader();
const IMG = {};
const TH = u => typeof u === 'string' && u.includes('img/p/') ? u.replace('img/p/', 'img/t/') : u; // light 320px textures for the 3D boards
SL.imgOverride = map => { for (const [slug, url] of Object.entries(map || {})) { const m = IMG[slug]; if (!m) { IMG[slug] = null; OVR[slug] = url; continue; } texLoader.load(TH(url), t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; m.map = t; m.transparent = false; m.needsUpdate = true; }); } };
const OVR = {};
if (SL.imgMap) SL.imgOverride(SL.imgMap);
function img(slug) { if (!IMG[slug] && OVR[slug]) { const url = TH(OVR[slug]); delete OVR[slug]; const t = texLoader.load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; IMG[slug] = new THREE.MeshBasicMaterial({ map: t, toneMapped: false }); return IMG[slug]; }
  /* default render */  if (!IMG[slug]) { const t = texLoader.load(`img/${slug}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; IMG[slug] = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }); } return IMG[slug]; }
/* real product photos for a zone (only items that have a photo) */
function pics(z, n) { const r = []; for (const x of (SL.A && SL.A[z]) || []) { if (!x[6] || !(/^https?:/.test(x[6]) || x[6].includes('/p/'))) continue; const s = x[0].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); if (!IMG[s] && !OVR[s]) OVR[s] = x[6]; r.push(s); } return n ? r.slice(0, n) : r; }
function canvasTex(w, h, draw, rep = [1, 1]) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return t; }
// walnut grain
const woodTex = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#5b3920'; x.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { const y = Math.random() * h; x.strokeStyle = `rgba(${Math.random() < .5 ? '35,18,8' : '120,78,44'},${.12 + Math.random() * .18})`; x.lineWidth = .6 + Math.random() * 2.4; x.beginPath(); x.moveTo(0, y); for (let k = 0; k <= 8; k++) x.lineTo(k * w / 8, y + Math.sin(k * .9 + i) * 3 + (Math.random() - .5) * 2); x.stroke(); } }, [1, 1]);
M.lacquer = new THREE.MeshPhysicalMaterial({ map: woodTex, color: 0xffffff, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.25 });
M.lacquer2 = new THREE.MeshPhysicalMaterial({ map: woodTex, color: 0xd9c2a8, roughness: 0.4, clearcoat: 0.6 });
M.board = new THREE.MeshStandardMaterial({ color: 0xefe9de, roughness: 0.6 });
M.velvet = new THREE.MeshPhysicalMaterial({ color: 0xe8e1d4, roughness: 0.8, sheen: 0.6, sheenColor: new THREE.Color(0xffffff) });
M.velvetDark = new THREE.MeshPhysicalMaterial({ color: 0x0b4a32, roughness: 0.9, sheen: 1, sheenColor: new THREE.Color(0x5fc79a) });
M.chrome = new THREE.MeshStandardMaterial({ color: 0xe9edf0, metalness: 1, roughness: 0.12 });
M.seat = new THREE.MeshPhysicalMaterial({ color: 0xc98a45, roughness: 0.35, clearcoat: 0.8 });
// polished cream marble floor tiles
const marble = canvasTex(1024, 1024, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#e9e1d3'); g.addColorStop(1, '#ddd2c0'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(150,130,105,${.05 + Math.random() * .07})`; x.lineWidth = .5 + Math.random() * 1.6; x.beginPath(); let px = Math.random() * w, py = Math.random() * h; x.moveTo(px, py); for (let k = 0; k < 14; k++) { px += (Math.random() - .3) * 70; py += (Math.random() - .5) * 60; x.lineTo(px, py); } x.stroke(); } x.strokeStyle = 'rgba(160,140,110,.35)'; x.lineWidth = 3; x.strokeRect(0, 0, w, h); }, [W / 1.2, D / 1.2]);
M.floor = new THREE.MeshPhysicalMaterial({ map: marble, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.08 });
const floor = mesh(new THREE.PlaneGeometry(W, D), M.floor, 0, 0, 0, room); floor.rotation.x = -Math.PI / 2;
// futuristic emerald platform the showroom floats on
{
  const base = mesh(new THREE.CircleGeometry(8.4, 128), new THREE.MeshStandardMaterial({ color: 0x0a3022, metalness: 0.2, roughness: 0.35 }), 0, -0.02, 0, room); base.rotation.x = -Math.PI / 2;
  const plat = mesh(new THREE.RingGeometry(8.2, 8.26, 160), M.ledSoft, 0, -0.01, 0, room); plat.rotation.x = -Math.PI / 2;
  const plat2 = mesh(new THREE.RingGeometry(8.6, 8.62, 160), M.cyan, 0, -0.01, 0, room); plat2.rotation.x = -Math.PI / 2;
  const pos = []; for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2; pos.push(Math.cos(a) * 7.6, -0.005, Math.sin(a) * 7.6, Math.cos(a) * 8.15, -0.005, Math.sin(a) * 8.15); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  room.add(new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: 0xd9b25a, transparent: true, opacity: 0.35 })));
}
// walls (fade when the camera is outside them, like a dollhouse)
const walls = [];
function wall(parts, center, normal, glassy) {
  const mat = glassy ? new THREE.MeshPhysicalMaterial({ color: 0xcfe9ff, roughness: 0.05, transparent: true, opacity: 0.18, metalness: 0, depthWrite: false })
    : new THREE.MeshStandardMaterial({ color: 0xe9e0d0, roughness: 0.8, transparent: true });
  const stripMat = M.ledSoft.clone(); stripMat.transparent = true;
  const grp = new THREE.Group(); room.add(grp);
  parts.forEach(([w, h, d, x, y, z]) => mesh(BX(w, h, d), mat, x, y, z, grp));
  const wo = { grp, mat, stripMat, center: new THREE.Vector3(...center), n: new THREE.Vector3(...normal), op: 1, base: glassy ? 0.18 : 1 };
  walls.push(wo); return wo;
}
const t = 0.12;
const wb = wall([[W + 2 * t, H, t, 0, H / 2, -D / 2 - t / 2]], [0, H / 2, -D / 2], [0, 0, 1]);
const wl = wall([[t, H, D, -W / 2 - t / 2, H / 2, 0]], [-W / 2, H / 2, 0], [1, 0, 0]);
const wr = wall([[t, H, D, W / 2 + t / 2, H / 2, 0]], [W / 2, H / 2, 0], [-1, 0, 0]);
const wf = wall([[W + 2 * t, H, 0.03, 0, H / 2, D / 2 + 0.015]], [0, H / 2, D / 2], [0, 0, -1], true);
// walnut fascia band + cove light around the top (like the real shop), gold LED strips
function band(wobj, len, x, z, ry) { const b = mesh(BX(len, 0.42, 0.05), M.lacquer, x, H - 0.55, z, wobj.grp); b.rotation.y = ry; const s = mesh(BX(len, 0.014, 0.014), wobj.stripMat, x, H - 0.33, z, wobj.grp); s.rotation.y = ry; const s2 = mesh(BX(len, 0.012, 0.012), wobj.stripMat, x, 0.06, z, wobj.grp); s2.rotation.y = ry; }
band(wb, W, 0, -D / 2 + 0.03, 0); band(wl, D, -W / 2 + 0.03, 0, Math.PI / 2); band(wr, D, W / 2 - 0.03, 0, Math.PI / 2);
// glass storefront: gold mullions + doors
{
  const g = new THREE.Group(); g.position.set(0, 0, D / 2); wf.grp.add(g);
  for (let x = -W / 2; x <= W / 2 + 1e-6; x += 1.5) mesh(BX(0.04, H, 0.06), M.gold, x, H / 2, 0, g);
  mesh(BX(W, 0.05, 0.06), M.gold, 0, 2.55, 0, g); mesh(BX(W, 0.05, 0.06), M.gold, 0, H - 0.02, 0, g);
  const gate = blob(room, 2.4, 1.2, T_GLOWG, 0.006, 0.5); gate.position.set(0, 0.006, D / 2 - 0.4);
}
// back wall logo emblem
{
  const g = new THREE.Group(); g.position.set(-0.9, 2.95, -D / 2 + 0.06); wb.grp.add(g);
  const img2 = new Image(); img2.onload = () => { const c = document.createElement('canvas'); c.width = 512; c.height = 660; c.getContext('2d').drawImage(img2, 0, 0, 512, 660); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const p = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.515), new THREE.MeshBasicMaterial({ map: tx, transparent: true, toneMapped: false })); p.position.z = 0.03; g.add(p); }; img2.src = './logo.svg';
  mesh(new THREE.CircleGeometry(0.36, 64), M.velvetDark, 0, 0, 0.02, g);
  mesh(new THREE.TorusGeometry(0.36, 0.012, 10, 64), M.led, 0, 0, 0.03, g);
}
// floating halo over the centre counter
const halo = new THREE.Group(); halo.position.set(0.4, 3.25, 0.2); room.add(halo);
mesh(new THREE.TorusGeometry(2.4, 0.018, 10, 160), M.led, 0, 0, 0, halo).rotation.x = Math.PI / 2;
const haloC = mesh(new THREE.TorusGeometry(2.6, 0.006, 8, 160), M.cyan, 0, -0.05, 0, halo); haloC.rotation.x = Math.PI / 2;
// lights: warm downlights like the real ceiling
scene.add(new THREE.HemisphereLight(0xfff6e6, 0x5a4630, 0.5));
const key = new THREE.DirectionalLight(0xfff5e6, 0.9); key.position.set(3, 9, 6); scene.add(key);
[[-3.5, 3, -2.8], [0, 3, -2.8], [3.5, 3, -2.8], [-4.5, 3, 0.5], [0.5, 3, 0.6], [-1, 3, 3], [3.5, 3, 2.5]].forEach(p => { const l = new THREE.PointLight(0xfff0d6, 2.2, 6, 2); l.position.set(...p); scene.add(l); });

/* ---------------- decor (not clickable) ---------------- */
function chair(x, z, ry) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; room.add(g);
  mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 32), M.seat, 0, 0.47, 0, g);
  [[-.15, -.15], [.15, -.15], [-.15, .15], [.15, .15]].forEach(([a, b]) => mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.47, 8), M.chrome, a, 0.235, b, g));
  const back = mesh(new THREE.TorusGeometry(0.2, 0.012, 8, 32, Math.PI), M.chrome, 0, 0.72, 0.2, g); back.rotation.x = 0.15;
  [-0.2, 0.2].forEach(a => mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.28, 8), M.chrome, a, 0.6, 0.2, g));
  blob(g, 0.6, 0.6, T_SHADOW, 0.004, 0.5);
}
// staircase to the first floor, right wall (wooden treads, steel rail)
{
  const g = new THREE.Group(); room.add(g);
  const n = 16, x = W / 2 - 0.55, z0 = 3.7, z1 = 0.1;
  for (let i = 0; i < n; i++) { const k = i / (n - 1); mesh(RB(0.9, 0.05, 0.3, 0.01), M.lacquer2, x, 0.2 + k * (H - 0.35), z0 + (z1 - z0) * k, g); }
  const rail = new THREE.CatmullRomCurve3([new THREE.Vector3(x - 0.46, 1.1, z0 + 0.15), new THREE.Vector3(x - 0.46, H + 0.75, z1)]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(rail, 20, 0.02, 8), M.chrome));
  for (let i = 0; i < n; i += 2) { const k = i / (n - 1); mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.9, 6), M.chrome, x - 0.46, 0.2 + k * (H - 0.35) + 0.45, z0 + (z1 - z0) * k, g); }
  mesh(BX(0.04, H, 0.04), M.chrome, x, H / 2, z0 + 0.3, g);
}
// certificate wall on the back wall (BIS hallmark, 916, award)
{
  const g = new THREE.Group(); g.position.set(4.3, 1.75, -D / 2 + 0.08); room.add(g);
  mesh(RB(1.5, 1.1, 0.08, 0.02), M.lacquer, 0, 0, 0, g);
  mesh(BX(1.36, 0.96, 0.02), new THREE.MeshStandardMaterial({ color: 0xfff6e2, roughness: .6 }), 0, 0, 0.045, g);
  // three framed certificates (no garland)
  const certs = [['BIS', 'HALLMARK', 'Certified Jeweller'], ['916', '22 KARAT GOLD', 'Purity Assured'], ['50 YRS OF MGR', 'SILVER AWARD', 'Honoured']];
  [-0.44, 0, 0.44].forEach((x, i) => {
    const [a, b, c] = certs[i];
    const tex = canvasTex(360, 480, (cx, w, h) => {
      const gr = cx.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#fbf4e2'); gr.addColorStop(1, '#efe2c2'); cx.fillStyle = gr; cx.fillRect(0, 0, w, h);
      cx.strokeStyle = '#b8892f'; cx.lineWidth = 10; cx.strokeRect(16, 16, w - 32, h - 32); cx.lineWidth = 2; cx.strokeRect(32, 32, w - 64, h - 64);
      cx.fillStyle = '#6a4a10'; cx.textAlign = 'center'; cx.font = '700 24px Georgia, serif'; cx.fillText('CERTIFICATE', w / 2, 78);
      cx.fillStyle = '#0f3524'; const big = a.length <= 3; cx.font = (big ? '700 104px' : '700 40px') + ' Georgia, serif'; cx.fillText(a, w / 2, big ? 200 : 170);
      cx.fillStyle = '#5e420c'; cx.font = '700 34px Georgia, serif'; cx.fillText(b, w / 2, big ? 252 : 220);
      cx.fillStyle = '#3f3626'; cx.font = 'italic 24px Georgia, serif'; cx.fillText(c, w / 2, big ? 290 : 262);
      cx.beginPath(); cx.arc(w / 2, 372, 44, 0, Math.PI * 2); const sg = cx.createRadialGradient(w / 2 - 12, 360, 6, w / 2, 372, 46); sg.addColorStop(0, '#f6d77b'); sg.addColorStop(1, '#a8761f'); cx.fillStyle = sg; cx.fill();
      cx.strokeStyle = '#fff3c4'; cx.lineWidth = 2; cx.beginPath(); cx.arc(w / 2, 372, 34, 0, Math.PI * 2); cx.stroke();
      cx.fillStyle = '#5a3d0c'; cx.font = '700 18px Georgia, serif'; cx.fillText('SLJ', w / 2, 379);
      cx.strokeStyle = '#8b7a58'; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(60, 440); cx.lineTo(140, 440); cx.moveTo(w - 140, 440); cx.lineTo(w - 60, 440); cx.stroke();
    });
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    mesh(BX(0.38, 0.5, 0.02), M.gold, x, 0.03, 0.06, g);
    mesh(BX(0.345, 0.46, 0.01), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), x, 0.03, 0.075, g);
  });
  const lampG = new THREE.PointLight(0xffb347, 0.45, 1.2, 2); lampG.position.set(0, -0.36, 0.3); g.add(lampG);
  const fl = mesh(new THREE.ConeGeometry(0.02, 0.06, 8), new THREE.MeshBasicMaterial({ color: hdr(0xffa630, 2.5) }), 0, -0.38, 0.12, g); fl.userData.flame = true;
}
let regCustom = null;
// cashier counter (right back, glass top), as in the shop
{
  const g = new THREE.Group(); g.position.set(3.6, 0, -2.4); room.add(g);
  mesh(RB(2.0, 0.9, 0.7, 0.04), M.lacquer, 0, 0.45, 0, g);
  mesh(BX(1.96, 0.2, 0.66), M.glass, 0, 1.0, 0, g);
  mesh(BX(1.9, 0.015, 0.6), M.velvet, 0, 0.91, 0, g);
  // "Custom design" monitor: customers click it to send a design photo for a quote
  const mon = new THREE.Group(); mon.position.set(-0.45, 1.02, -0.12); mon.rotation.y = -0.35; g.add(mon);
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 12), M.steel, 0, 0.1, -0.03, mon);
  mesh(RB(0.22, 0.015, 0.14, 0.005), M.steel, 0, 0.008, -0.03, mon);
  const scr = new THREE.Group(); scr.position.set(0, 0.42, 0); scr.rotation.x = -0.08; mon.add(scr);
  mesh(RB(0.66, 0.42, 0.035, 0.012), new THREE.MeshStandardMaterial({ color: 0x15191b, roughness: .35, metalness: .3 }), 0, 0, 0, scr);
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 320; const cx = cv.getContext('2d');
  const gr = cx.createLinearGradient(0, 0, 512, 320); gr.addColorStop(0, '#0f5c43'); gr.addColorStop(1, '#04241a'); cx.fillStyle = gr; cx.fillRect(0, 0, 512, 320);
  cx.strokeStyle = '#e3bd62'; cx.lineWidth = 3; cx.setLineDash([12, 10]); cx.strokeRect(22, 22, 468, 276); cx.setLineDash([]);
  cx.lineWidth = 6; cx.lineJoin = 'round'; cx.beginPath(); cx.moveTo(256, 70); cx.lineTo(296, 116); cx.lineTo(256, 176); cx.lineTo(216, 116); cx.closePath(); cx.stroke();
  cx.beginPath(); cx.moveTo(216, 116); cx.lineTo(296, 116); cx.stroke();
  cx.fillStyle = '#f6dc95'; cx.textAlign = 'center'; cx.font = '600 44px Georgia, serif'; cx.fillText('Custom Design', 256, 230);
  cx.font = '500 22px Arial, sans-serif'; cx.fillStyle = '#e9e1c8'; cx.fillText('Send your design · get a quote', 256, 268);
  const sTex = new THREE.CanvasTexture(cv); sTex.colorSpace = THREE.SRGBColorSpace; sTex.anisotropy = 4;
  const sMat = new THREE.MeshBasicMaterial({ map: sTex, toneMapped: false });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.38), sMat); face.position.z = 0.019; scr.add(face);
  const sGlow = new THREE.PointLight(0x7fe0b5, 0.25, 1.4, 2); sGlow.position.set(0, 0, 0.3); scr.add(sGlow);
  regCustom = () => register('custom', mon, 'custom', {
    apply(a) { const h = this.hot ? 1 : 0; sMat.color.setScalar(1 + a * 0.6 + h * 0.25); sGlow.intensity = 0.25 + a * 1.2 + h * 0.4; },
    view() { const c = scr.localToWorld(new THREE.Vector3(0, 0, 0)); const n = new THREE.Vector3(0, 0, 1).applyQuaternion(scr.getWorldQuaternion(new THREE.Quaternion())); return { pos: c.clone().addScaledVector(n, 1.5).add(new THREE.Vector3(0, 0.25, 0)), tgt: c }; },
    anchor: () => scr.localToWorld(new THREE.Vector3(0, 0.42, 0))
  });
  chair(3.2, -1.6, Math.PI);
}
// glass vitrine near the front-left window
{
  const g = new THREE.Group(); g.position.set(-W / 2 + 0.45, 0, 3.6); room.add(g);
  mesh(RB(0.8, 0.12, 0.6, 0.02), M.lacquer, 0, 0.06, 0, g); mesh(RB(0.8, 0.08, 0.6, 0.02), M.lacquer, 0, 2.1, 0, g);
  mesh(BX(0.78, 1.95, 0.58), M.glass, 0, 1.08, 0, g);
  [0.55, 1.05, 1.55].forEach(y => mesh(BX(0.74, 0.01, 0.54), M.glass, 0, y, 0, g));
  [0.6, 1.1, 1.6].forEach((y, i) => { const l = lamp(); l.position.set(0, y, 0); l.scale.setScalar(0.9 + i * .1); g.add(l); });
}

/* ---------------- zones ---------------- */
const zones = {};
const pickables = [];
function register(id, group, kind, opts = {}) {
  group.traverse(o => { if (o.isMesh) { o.userData.zone = id; pickables.push(o); } });
  zones[id] = Object.assign({ id, group, kind, a: 0, target: 0, apply: () => {} }, opts);
  return zones[id];
}
regCustom && regCustom();
/* display board: white card with a jewellery photo */
function boards(p, w, h, slugs, cols, rows, pad = 0.04) {
  const bw = (w - pad * (cols + 1)) / cols, bh = (h - pad * (rows + 1)) / rows; let k = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = -w / 2 + pad + bw / 2 + c * (bw + pad), y = pad + bh / 2 + r * (bh + pad);
    mesh(BX(bw, bh, 0.012), M.board, x, y, 0, p);
    const s = Math.min(bw, bh) * 0.92;
    const ph = new THREE.Mesh(new THREE.PlaneGeometry(s, s), img(slugs[k++ % slugs.length])); ph.position.set(x, y, 0.009); p.add(ph);
  }
}
/* wall unit: walnut frame, white display boards, glass doors, walnut drawer base below */
function wallCab(id, w, h, place, fill, arch) {
  const d = 0.42, th = 0.05;
  const g = new THREE.Group();
  const [wallName, along, yb] = place;
  const yc = yb + h / 2;
  if (wallName === 'back') { g.position.set(along, yc, -D / 2 + d / 2); }
  if (wallName === 'left') { g.position.set(-W / 2 + d / 2, yc, along); g.rotation.y = Math.PI / 2; }
  if (wallName === 'right') { g.position.set(W / 2 - d / 2, yc, along); g.rotation.y = -Math.PI / 2; }
  room.add(g);
  // frame
  mesh(RB(w, th, d, 0.02), M.lacquer, 0, h / 2 - th / 2, 0, g);
  mesh(RB(w, th, d, 0.02), M.lacquer, 0, -h / 2 + th / 2, 0, g);
  mesh(RB(th, h, d, 0.02), M.lacquer, -w / 2 + th / 2, 0, 0, g);
  mesh(RB(th, h, d, 0.02), M.lacquer, w / 2 - th / 2, 0, 0, g);
  mesh(new THREE.PlaneGeometry(w - 2 * th, h - 2 * th), M.lacquer2, 0, 0, -d / 2 + 0.01, g);
  // drawer base cabinet down to the floor
  const baseH = yb - 0.02;
  if (baseH > 0.3) {
    mesh(RB(w, baseH, d + 0.08, 0.02), M.lacquer, 0, -h / 2 - baseH / 2 - 0.01, 0.04, g);
    const nd = Math.max(2, Math.round(w / 0.7));
    for (let i = 0; i < nd; i++) { const x = -w / 2 + (i + 0.5) * w / nd; mesh(RB(w / nd - 0.04, baseH * 0.38, 0.02, 0.008), M.lacquer2, x, -h / 2 - baseH * 0.3, d / 2 + 0.09, g); mesh(BX(0.16, 0.012, 0.014), M.gold, x, -h / 2 - baseH * 0.3, d / 2 + 0.105, g); mesh(RB(w / nd - 0.04, baseH * 0.38, 0.02, 0.008), M.lacquer2, x, -h / 2 - baseH * 0.75, d / 2 + 0.09, g); }
  }
  // gold front frame + led
  [[w, 0.014, 0, h / 2], [w, 0.014, 0, -h / 2]].forEach(([ww, hh, x, y]) => mesh(BX(ww, hh, 0.014), M.gold, x, y, d / 2, g));
  [-1, 1].forEach(s => mesh(BX(0.014, h, 0.014), M.gold, s * w / 2, 0, d / 2, g));
  const ledMat = M.led.clone();
  mesh(BX(w - 2 * th - 0.04, 0.01, 0.02), ledMat, 0, h / 2 - th - 0.012, d / 2 - 0.07, g);
  // sliding glass doors
  const doors = [-1, 1].map(s => mesh(BX(w / 2 - th, h - 2 * th, 0.012), M.glass, s * (w / 4 - th / 2), 0, d / 2 - 0.01, g));
  doors.forEach(dd => dd.userData.x0 = dd.position.x);
  if (arch) {
    mesh(new THREE.TorusGeometry(w / 2, 0.022, 10, 80, Math.PI), M.gold, 0, h / 2, 0.1, g);
    mesh(new THREE.TorusGeometry(w / 2 - 0.08, 0.008, 8, 80, Math.PI), ledMat, 0, h / 2, 0.1, g);
  }
  const inner = new THREE.Group(); inner.position.set(0, -h / 2 + th, -d / 2 + 0.04); g.add(inner);
  fill(inner, w - 2 * th, h - 2 * th);
  const z = register(id, g, 'wall', {
    apply(a) {
      doors.forEach(dd => { dd.position.x = dd.userData.x0 + Math.sign(dd.userData.x0) * a * (w / 2 - th); });
      inner.position.z = -d / 2 + 0.04 + a * 0.22;
      ledMat.color.copy(hdr(0xfff1c8, 1.5 + a * 1.2));
    },
    view() { const c = new THREE.Vector3(); g.getWorldPosition(c); const n = new THREE.Vector3(0, 0, 1).applyQuaternion(g.quaternion); return { pos: c.clone().addScaledVector(n, Math.max(2.2, w * 0.9)).add(new THREE.Vector3(0, 0.1, 0)), tgt: c }; },
    anchor: () => { const c = new THREE.Vector3(0, h / 2 + (arch ? w / 2 : 0) + 0.18, 0.2); return g.localToWorld(c); }
  });
  z.ledMat = ledMat;
  return g;
}
const N = pics('necklace');
// back wall: the long necklace wall of the real shop
wallCab('necklace', 3.0, 1.45, ['back', -4.1, 0.95], (p, w, h) => boards(p, w, h, N, 5, 2));
wallCab('bridal', 3.0, 1.65, ['back', -0.9, 0.85], (p, w, h) => boards(p, w, h, pics('bridal'), 4, 2), true);
wallCab('haram', 2.6, 1.45, ['back', 2.15, 0.95], (p, w, h) => boards(p, w, h, pics('haram'), 4, 2));
// left wall: earring boards behind the staff counter
wallCab('earrings', 3.4, 1.2, ['left', -2.3, 1.05], (p, w, h) => boards(p, w, h, pics('earrings'), 8, 3, 0.03));
wallCab('bangles', 2.4, 1.2, ['left', 1.2, 1.05], (p, w, h) => boards(p, w, h, pics('bangles'), 4, 2));
// right wall, behind the stairs: silver articles
wallCab('silverart', 2.4, 1.3, ['right', -2.9, 0.95], (p, w, h) => boards(p, w, h, pics('silverart'), 3, 2));

/* glass-top showcase counter: walnut body, drawers, items laid on white trays */
function counter(id, x, z, w, d, h, ry, slugs, style = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; room.add(g);
  blob(g, w + 0.8, d + 0.8, T_SHADOW, 0.004, 0.5);
  const bodyH = h - 0.26;
  mesh(RB(w, bodyH, d, 0.04), M.lacquer, 0, bodyH / 2, 0, g);
  const trim = style.silver ? M.silver : M.gold;
  mesh(RB(w + 0.02, 0.025, d + 0.02, 0.012), trim, 0, bodyH, 0, g);
  const kick = M.led.clone(); mesh(BX(w - 0.12, 0.012, 0.012), kick, 0, 0.05, d / 2 + 0.002, g);
  const nd = style.drawers ?? 3; const dws = [];
  for (let i = 0; i < nd; i++) {
    const dw = new THREE.Group(); const dwW = (w - 0.16) / nd - 0.03;
    dw.position.set(-w / 2 + 0.08 + (i + 0.5) * (w - 0.16) / nd, bodyH * 0.55, d / 2 + 0.012); g.add(dw);
    mesh(RB(dwW, bodyH * 0.42, 0.03, 0.01), M.lacquer2, 0, 0, 0, dw);
    mesh(BX(dwW * 0.4, 0.012, 0.016), trim, 0, 0, 0.022, dw);
    if (i === Math.floor(nd / 2)) { mesh(BX(dwW - 0.04, 0.03, d * 0.7), M.velvet, 0, bodyH * 0.12, -d * 0.35, dw); dws.push(dw); for (let k = 0; k < 3; k++) { const ph = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), img(slugs[k % slugs.length])); ph.rotation.x = -Math.PI / 2; ph.position.set(-dwW / 2 + 0.1 + k * (dwW - 0.2) / 2, bodyH * 0.12 + 0.017, -d * 0.3); dw.add(ph); } }
  }
  const top = new THREE.Group(); top.position.y = bodyH; g.add(top);
  mesh(BX(w - 0.06, 0.02, d - 0.06), M.velvet, 0, 0.012, 0, top);
  const lid = new THREE.Group(); top.add(lid);
  mesh(BX(w - 0.04, 0.24, d - 0.04), M.glass, 0, 0.14, 0, lid);
  [-1, 1].forEach(s => mesh(BX(0.012, 0.24, d - 0.04), M.chrome, s * (w / 2 - 0.02), 0.14, 0, lid));
  const ledMat = M.led.clone(); mesh(BX(w - 0.1, 0.008, 0.02), ledMat, 0, 0.255, -d / 2 + 0.05, lid);
  const items = new THREE.Group(); items.position.y = 0.024; top.add(items);
  const n = Math.max(3, Math.round(w / 0.32)), s = Math.min(0.3, (w - 0.1) / n);
  for (let i = 0; i < n * 2; i++) { const ph = new THREE.Mesh(new THREE.PlaneGeometry(s, s), img(slugs[i % slugs.length])); ph.rotation.x = -Math.PI / 2; ph.position.set(-w / 2 + 0.05 + s / 2 + (i % n) * (w - 0.1 - s) / Math.max(1, n - 1), 0, i < n ? -d * 0.22 : d * 0.2); items.add(ph); }
  const zn = register(id, g, 'counter', {
    apply(a) {
      dws.forEach(dw => dw.position.z = d / 2 + 0.012 + a * d * 0.55);
      lid.position.y = a * 0.3;
      items.position.y = 0.024 + a * 0.08;
      ledMat.color.copy(hdr(0xfff1c8, 1.5 + a * 1.2)); kick.color.copy(hdr(0xfff1c8, 1.5 + a * 1.2));
    },
    view() { const c = new THREE.Vector3(0, h * 0.75, 0); g.localToWorld(c); const nn = new THREE.Vector3(0, 0, 1).applyQuaternion(g.quaternion); return { pos: c.clone().addScaledVector(nn, 1.7).add(new THREE.Vector3(0, 1.0, 0)), tgt: c }; },
    anchor: () => g.localToWorld(new THREE.Vector3(0, h + 0.45, 0))
  });
  zn.ledMat = ledMat;
  // customer chairs in front
  const nc = Math.max(1, Math.round(w / 0.9));
  for (let i = 0; i < nc; i++) { const lx = -w / 2 + (i + 0.5) * w / nc; const p = g.localToWorld(new THREE.Vector3(lx, 0, d / 2 + 0.55)); chair(p.x, p.z, ry + Math.PI); }
  return g;
}
// the long curved glass counter in the middle of the shop (three segments)
counter('rings', -2.35, 0.55, 2.2, 0.72, 0.95, 0.38, pics('rings'));
counter('chains', 0.0, 0.05, 2.3, 0.72, 0.95, 0, pics('chains'));
counter('silver', 2.35, 0.5, 2.0, 0.72, 0.95, -0.38, pics('silver'), { silver: true, drawers: 2 });
// staff counter along the left wall
counter('kids', -4.75, 1.3, 1.6, 0.62, 0.92, Math.PI / 2, pics('kids'), { drawers: 2 });

/* diamond lounge: a futuristic glass podium near the entrance */
{
  const X = -1.6, Z = 3.0;
  const g = new THREE.Group(); g.position.set(X, 0, Z); room.add(g);
  blob(g, 2.2, 2.2, T_SHADOW, 0.004, 0.6);
  const rug = mesh(new THREE.CircleGeometry(1.05, 64), M.velvetDark, 0, 0.006, 0, g); rug.rotation.x = -Math.PI / 2;
  const rugRing = mesh(new THREE.RingGeometry(1.03, 1.06, 96), M.cyan, 0, 0.008, 0, g); rugRing.rotation.x = -Math.PI / 2;
  mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.85, 48), M.lacquer, 0, 0.425, 0, g);
  mesh(new THREE.TorusGeometry(0.44, 0.012, 10, 64), M.gold, 0, 0.85, 0, g).rotation.x = Math.PI / 2;
  const ledMat = M.led.clone(); mesh(new THREE.TorusGeometry(0.5, 0.008, 8, 64), ledMat, 0, 0.05, 0, g).rotation.x = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.08, 32), M.silver, 0, 0.89, 0, g);
  const gem = mesh(new THREE.OctahedronGeometry(0.075, 0), M.dia, 0, 1.03, 0, g); gem.scale.y = 1.2;
  const holo = mesh(new THREE.TorusGeometry(0.16, 0.003, 6, 64), M.cyan, 0, 1.03, 0, g);
  const dome = mesh(new THREE.SphereGeometry(0.36, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), M.glass, 0, 0.85, 0, g);
  // floating diamond cards (hologram ring)
  const ringG = new THREE.Group(); ringG.position.y = 1.35; g.add(ringG);
  pics('diamond', 6).forEach((s, i) => { const a = i / 6 * Math.PI * 2; const ph = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), img(s)); ph.position.set(Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62); ph.lookAt(Math.cos(a) * 3, 0, Math.sin(a) * 3); ph.material = ph.material.clone(); ph.material.opacity = 0; ph.material.side = THREE.DoubleSide; ringG.add(ph); });
  [-1, 1].forEach(s => chair(X + s * 0.95, Z + 0.5, -s * 0.7 + Math.PI));
  const z = register('diamond', g, 'podium', {
    apply(a) { dome.position.y = 0.85 + a * 0.55; gem.scale.set(1 + a * 0.8, 1.2 + a, 1 + a * 0.8); gem.position.y = 1.03 + a * 0.12; ledMat.color.copy(hdr(0xfff1c8, 1.5 + a * 1.5)); ringG.children.forEach(c => c.material.opacity = Math.min(1, a * 1.4)); ringG.position.y = 1.2 + a * 0.3; },
    view() { return { pos: new THREE.Vector3(X + 0.4, 2.0, Z + 2.1), tgt: new THREE.Vector3(X, 1.15, Z) }; },
    anchor: () => new THREE.Vector3(X, 1.85, Z),
    tick(tt) { gem.rotation.y = tt * 0.8; holo.rotation.x = tt * 1.3; holo.rotation.y = tt * 0.7; ringG.rotation.y = tt * 0.35; }
  });
}
/* gold coin vault: beside the cashier, right back */
{
  const g = new THREE.Group(); g.position.set(5.0, 0, -3.7); g.rotation.y = -0.75; room.add(g);
  blob(g, 2, 2, T_SHADOW, 0.004, 0.6);
  mesh(new THREE.CylinderGeometry(0.55, 0.58, 1.2, 48), M.steel, 0, 0.6, 0, g);
  mesh(new THREE.TorusGeometry(0.56, 0.015, 8, 64), M.gold, 0, 1.2, 0, g).rotation.x = Math.PI / 2;
  const ledMat = M.led.clone(); mesh(new THREE.TorusGeometry(0.58, 0.009, 8, 64), ledMat, 0, 0.04, 0, g).rotation.x = Math.PI / 2;
  const coins = new THREE.Group(); coins.position.set(0, 0.5, 0.25); g.add(coins);
  mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.02, 40), M.velvetDark, 0, -0.012, 0, coins);
  [-0.13, 0, 0.13].forEach((x, i) => { const s = coinStack(5 + i * 3); s.position.x = x; coins.add(s); });
  const coinGlow = new THREE.PointLight(0xffc35a, 0, 1.6, 2); coinGlow.position.set(0, 0.7, 0.45); g.add(coinGlow);
  const pivot = new THREE.Group(); pivot.position.set(-0.36, 0.6, 0.58); g.add(pivot);
  const door = new THREE.Group(); door.position.set(0.36, 0, 0); pivot.add(door);
  mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.07, 48), M.steel, 0, 0, 0, door).rotation.x = Math.PI / 2;
  mesh(new THREE.TorusGeometry(0.36, 0.02, 10, 64), M.gold, 0, 0, 0.035, door);
  const wheel = new THREE.Group(); wheel.position.z = 0.06; door.add(wheel);
  mesh(new THREE.TorusGeometry(0.14, 0.012, 8, 48), M.gold, 0, 0, 0, wheel);
  for (let k = 0; k < 3; k++) mesh(BX(0.28, 0.018, 0.018), M.gold, 0, 0, 0, wheel).rotation.z = k * Math.PI / 3;
  const z = register('vault', g, 'vault', {
    apply(a) { const s = Math.min(1, a * 1.8); wheel.rotation.z = s * Math.PI * 2; const sw = Math.max(0, (a - 0.45) / 0.55); pivot.rotation.y = -sw * 1.9; coins.position.z = 0.25 + sw * 0.75; coins.position.y = 0.5 + sw * 0.25; coins.rotation.y = sw * 0.6; coinGlow.intensity = sw * 3; ledMat.color.copy(hdr(0xfff1c8, 1.5 + a * 1.5)); },
    view() { const c = g.localToWorld(new THREE.Vector3(0, 0.75, 0)); const n = new THREE.Vector3(0, 0, 1).applyQuaternion(g.quaternion); return { pos: c.clone().addScaledVector(n, 2.6).add(new THREE.Vector3(0, 0.9, 0)), tgt: c.clone().addScaledVector(n, 0.4) }; },
    anchor: () => g.localToWorld(new THREE.Vector3(0, 1.7, 0))
  });
}

/* ---------------- labels ---------------- */
const tags = {};
SL.ZONES.forEach(zd => {
  const b = document.createElement('button'); b.className = 'tag'; b.dataset.z = zd.id;
  b.innerHTML = `<b></b><span>${zd.sh || zd.en}</span>`; b.title = zd.en; b.setAttribute('aria-label', zd.en);
  b.addEventListener('click', () => go(zd.id));
  b.addEventListener('mouseenter', () => hover(zd.id)); b.addEventListener('mouseleave', () => hover(null));
  labelsEl.appendChild(b); tags[zd.id] = b;
});
{ const b = document.createElement('button'); b.className = 'tag tag-cd'; b.dataset.z = 'custom';
  b.innerHTML = '<b></b><span>Custom Design</span>'; b.title = 'Custom design: send your design for a quote'; b.setAttribute('aria-label', 'Custom design: send your design for a quote');
  b.addEventListener('click', () => go('custom')); b.addEventListener('mouseenter', () => hover('custom')); b.addEventListener('mouseleave', () => hover(null));
  labelsEl.appendChild(b); tags.custom = b; }
const gate = document.createElement('div'); gate.className = 'tag gate'; gate.innerHTML = '<b>IN</b><span>Entrance</span>'; labelsEl.appendChild(gate);
const gateP = new THREE.Vector3(0, 2.7, D / 2);

/* keep labels from overlapping: lower labels stay, upper ones lift with a longer leader line */
function declutter() {
  const els = [gate, ...Object.values(tags)].filter(e => e.style.display !== 'none' && !e.classList.contains('dim'));
  const L = els.map(e => { if (!e._w) { e._w = e.offsetWidth; e._h = e.offsetHeight; } return { e, x: parseFloat(e.style.left), y: parseFloat(e.style.top), w: e._w + 6, h: e._h + 4, lift: 0 }; });
  const W = labelsEl.clientWidth;
  L.forEach(a => { const x = Math.min(W - a.w / 2 - 2, Math.max(a.w / 2 + 2, a.x)); a.dx = x - a.x; a.x = x; a.e.style.left = x.toFixed(1) + 'px'; a.e.style.setProperty('--dx', (-a.dx).toFixed(0) + 'px'); });
  L.sort((a, b) => (a.e === gate ? -1 : b.e === gate ? 1 : b.y - a.y));
  const done = [];
  L.forEach(a => {
    for (let k = 0; k < 12; k++) {
      const top = a.y - a.lift - a.h, hit = done.find(b => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && top < b.y - b.lift && top + a.h > b.y - b.lift - b.h);
      if (!hit) break;
      a.lift = a.y - (hit.y - hit.lift - hit.h);
    }
    const hide = a.lift > 120;
    a.e.style.visibility = hide ? 'hidden' : '';
    a.e.style.top = (a.y - a.lift).toFixed(1) + 'px'; a.e.style.setProperty('--lift', a.lift.toFixed(0) + 'px');
    if (!hide) done.push(a);
  });
}
addEventListener('resize', () => [gate, ...Object.values(tags)].forEach(e => { e._w = 0; }));
document.fonts && document.fonts.ready.then(() => [gate, ...Object.values(tags)].forEach(e => { e._w = 0; }));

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
  await fly(v.pos, v.tgt, 0.75);
  zones[id].target = 1;
  await wait(150);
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
  if (back) await fly(back.pos, back.tgt, 0.7);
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
  bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.16, 0.35, 1.05);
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
const STG = document.getElementById('stage');
let visible = true; new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(box);
const clock = new THREE.Clock(); let first = true;
const tmp = new THREE.Vector3();
function frame() {
  requestAnimationFrame(frame);
  if ((!visible || STG.classList.contains('show')) && !tw) return;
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
    wv.mat.opacity = wv.op * wv.base; wv.mat.depthWrite = wv.base === 1 && wv.op > 0.9; wv.stripMat.opacity = wv.op;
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
  declutter();
  if (first) { first = false; document.getElementById('load').classList.add('gone'); if (!RM) fly(VIEWS.orbit().pos, VIEWS.orbit().tgt, 2.2).then(() => { controls.enabled = true; }); else camera.position.copy(defaultPos()); }
}
controls.enabled = false;
frame();
box.classList.remove('nogl'); box.classList.add('ready');
