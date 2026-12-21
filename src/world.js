// The connected world: terrain, cottage, garden, meadow, pond, Great Hill and forest.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const C = {
  pine: 0x1f4d3f, pineLight: 0x2f6b54, snow: 0xf3f7f8, cream: 0xf7f0e1, red: 0xc23b2e, gold: 0xe5ab33,
  wood: 0x8a5a36, woodDark: 0x5b3a24, bark: 0x4e3a2c, stone: 0x8d979b, ice: 0xbfe0e8, water: 0x2b6777,
  skin: 0xf0c4a0, dark: 0x23282b,
};
export const PLACES = {
  cottage: { x: 0, z: 50 }, gate: { x: 0, z: 22 }, tree: { x: 30, z: 4 }, pond: { x: 78, z: -8, r: 21 },
  towBottom: { x: 8, z: -52 }, towTop: { x: 8, z: -704 }, hut: { x: -26, z: -716 }, sled: { x: -45, z: -700 },
};
/** Bird tables where Sasha perches, the cat's getaway route, and the five wolf clues. */
export const PERCHES = [{ x: -16, z: -6 }, { x: 14, z: -24 }, { x: -12, z: -32 }];
export const CAT_RUN = [[-16, -32], [-31, -18], [-37, 0], [-22, 12], [-4, 5], [8, -11], [24, -21], [44, -15], [46, 8], [36, 14], [30, 5.8]];
export const CLUES = [{ id: 'fur', x: 17.2, z: 44 }, { id: 'dance', x: -26, z: -12 }, { id: 'mouthpiece', x: -62, z: -714 }, { id: 'music', x: 58, z: 19 }, { id: 'horn', x: -50, z: 6 }];
export const HILL = { top: -690, bottom: -50 };

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- terrain ----------
const hillT = z => (HILL.bottom - z) / (HILL.bottom - HILL.top);
export function chuteX(z) {
  const t = hillT(z), env = ss(0, .08, t) * (1 - ss(.94, 1, t));
  return -45 + env * (30 * Math.sin(z / 70) + 10 * Math.sin(z / 37));
}
export const chuteSlope = z => (chuteX(z + .5) - chuteX(z - .5));
export const chuteD = (x, z) => (x - chuteX(z)) / Math.hypot(1, chuteSlope(z));
/** World x/z of a point d metres to the side of the chute centre line at z. */
export function chutePoint(z, d) {
  const s = chuteSlope(z), l = Math.hypot(1, s);
  return { x: chuteX(z) + d / l, z: z - d * s / l };
}
export const RAMPS = [-575, -450, -318, -190];

function rawHeight(x, z) {
  const t = clamp(hillT(z), 0, 1);
  let h = 0;
  const profile = 150 * (t + .035 * Math.sin(t * Math.PI * 2) * -1);
  const side = Math.exp(-Math.pow((x + 45) / 105, 4));
  h += profile * side;
  // rolling waves down the hill, so the sled always has something to play with
  const mid = ss(.03, .1, t) * (1 - ss(.93, .98, t));
  h += mid * side * 1.6 * Math.sin(z / 15);
  const d = chuteD(x, z), a = Math.abs(d);
  h += mid * (-1.5 + ss(6, 13, a) * 5.5 - ss(13, 24, a) * 4);
  for (const r of RAMPS) {
    const u = z - r;
    if (u > 0 && u < 14 && a < 9) h += (u < 12 ? 3 * Math.pow(u / 12, 1.4) : 3 * (14 - u) / 2) * (1 - ss(5.5, 8, a));
  }
  // gentle bumps everywhere except the places people live
  const n = Math.sin(x * .061 + 1.3) * Math.cos(z * .053) * 1.3 + Math.sin(x * .021 - z * .027) * 2.2;
  const flat = Math.min(ss(26, 44, Math.hypot((x - 0) * .9, z - 42)), ss(14, 30, Math.hypot(x - PLACES.tree.x, z - PLACES.tree.z)),
    ss(22, 40, Math.hypot(x - PLACES.pond.x, z - PLACES.pond.z)), ss(5, 24, Math.hypot(x - 8, z + 52)));
  h += n * flat * (1 - mid * (1 - ss(20, 34, a)));
  const pd = Math.hypot(x - PLACES.pond.x, z - PLACES.pond.z);
  h -= 1.1 * (1 - ss(PLACES.pond.r - 2, PLACES.pond.r + 5, pd));
  // the rim of the valley
  h += 26 * ss(120, 190, Math.abs(x)) + 22 * ss(62, 100, z);
  return h;
}

const X0 = -196, Z0 = -760, STEP = 2, NX = 197, NZ = 441;
const grid = new Float32Array(NX * NZ);
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) grid[j * NX + i] = rawHeight(X0 + i * STEP, Z0 + j * STEP);
/** Height of the drawn triangle surface, so feet and runners always touch the snow. */
export function heightAt(x, z) {
  const fx = clamp((x - X0) / STEP, 0, NX - 1.001), fz = clamp((z - Z0) / STEP, 0, NZ - 1.001);
  const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * NX + i;
  const a = grid[k], b = grid[k + 1], c = grid[k + NX], d = grid[k + NX + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
export const BOUNDS = { x0: -150, x1: 150, z0: -742, z1: 80 };

// ---------- geometry helpers ----------
const mats = new Map();
export function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: .85, ...o }));
  return mats.get(key);
}
export function mesh(geo, color, x = 0, y = 0, z = 0, o) {
  const m = new THREE.Mesh(geo, typeof color === 'number' ? mat(color, o) : color);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
  return m;
}
const tint = (g, color) => {
  g = g.index ? g.toNonIndexed() : g;
  const c = new THREE.Color(color), n = g.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(arr, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
};
const box = (w, h, d, x, y, z, color, ry = 0) => tint(new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z), color);
const cyl = (r1, r2, h, s, x, y, z, color) => tint(new THREE.CylinderGeometry(r1, r2, h, s).translate(x, y, z), color);
const vmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88, flatShading: true });
function merged(list, material = vmat) {
  const m = new THREE.Mesh(mergeGeometries(list), material);
  m.castShadow = m.receiveShadow = true;
  return m;
}

function pineGeo(kind) {
  const g = [cyl(.22, .34, 1.6, 6, 0, .8, 0, C.bark)];
  const tiers = kind ? 4 : 3, greens = [0x1d4a3c, 0x245745, 0x2c6650, 0x34735a];
  for (let i = 0; i < tiers; i++) {
    const r = 2.3 - i * .48, y = 2 + i * 1.35, h = 2.3;
    g.push(tint(new THREE.ConeGeometry(r, h, 8).rotateY(i * .5).translate(0, y, 0), greens[i]));
    g.push(tint(new THREE.ConeGeometry(r * .74, h * .62, 8).rotateY(i * .5 + .2).translate(0, y + h * .24, 0), C.snow));
  }
  return mergeGeometries(g);
}

export function buildWorld(scene) {
  const world = { colliders: [], boxes: [], anim: [], lamps: [], notes: [], obstacles: [], boosts: [] };
  const R = rng(1936);

  // --- ground ---
  const pos = new Float32Array(NX * NZ * 3), col = new Float32Array(NX * NZ * 3), idx = [];
  const cSnow = new THREE.Color(0xf4f8fa), cChute = new THREE.Color(0xcfe3ee), cPath = new THREE.Color(0xd9cdb8), cShade = new THREE.Color(0xdfeaf0), tmp = new THREE.Color();
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, x = X0 + i * STEP, z = Z0 + j * STEP;
    pos.set([x, grid[k], z], k * 3);
    tmp.copy(cSnow).lerp(cShade, .5 + .5 * Math.sin(x * .13 + Math.sin(z * .09) * 2));
    const t = hillT(z);
    if (t > .01 && t < .99) tmp.lerp(cChute, 1 - ss(5, 10, Math.abs(chuteD(x, z))));
    // trodden path: cottage door > gate > tow
    const px = z > 20 ? 0 : 8 * ss(20, -50, z);
    if (z < 44 && z > -52) tmp.lerp(cPath, .75 * (1 - ss(1, 3.4, Math.abs(x - px))));
    tmp.toArray(col, k * 3);
    if (i < NX - 1 && j < NZ - 1) idx.push(k, k + NX, k + 1, k + 1, k + NX, k + NX + 1);
  }
  // split into strips so far away snow is culled
  const strips = 8, rows = Math.ceil((NZ - 1) / strips), quad = 6 * (NX - 1);
  const gFull = new THREE.BufferGeometry();
  gFull.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  gFull.setAttribute('color', new THREE.BufferAttribute(col, 3));
  gFull.setIndex(idx); gFull.computeVertexNormals();
  const groundMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 });
  for (let s = 0; s < strips; s++) {
    const r0 = s * rows, r1 = Math.min(NZ - 1, r0 + rows);
    if (r1 <= r0) continue;
    const g = new THREE.BufferGeometry();
    for (const n of ['position', 'color', 'normal']) {
      g.setAttribute(n, new THREE.BufferAttribute(gFull.attributes[n].array.slice(r0 * NX * 3, (r1 + 1) * NX * 3), 3));
    }
    g.setIndex(idx.slice(r0 * quad, r1 * quad).map(v => v - r0 * NX));
    const m = new THREE.Mesh(g, groundMat); m.receiveShadow = true; scene.add(m);
  }

  // --- forest ---
  const kinds = [pineGeo(0), pineGeo(1)], chunks = new Map();
  let placed = 0;
  for (let n = 0; n < 9000 && placed < 1500; n++) {
    const x = -165 + R() * 330, z = -748 + R() * 838;
    const inHill = z < HILL.bottom + 6;
    if (inHill && Math.abs(chuteD(x, z)) < 17) continue;
    if (inHill && Math.abs(x - 8) < 6.5) continue;
    if (z < -684 && x > -80 && x < 26) continue;
    if (Math.hypot(x + 45, (z + 28) * .8) < 30) continue;
    if (Math.hypot((x - 14) * .62, z - 6) < 46) continue;
    if (Math.hypot(x, z - 46) < 36 || Math.hypot(x - 78, z + 8) < 29) continue;
    placed++;
    const s = .8 + R() * .9, key = (R() < .5 ? 0 : 1) + ':' + Math.floor((z + 760) / 95);
    if (!chunks.has(key)) chunks.set(key, []);
    chunks.get(key).push([x, heightAt(x, z) - .25, z, s, R() * 6.28]);
    world.colliders.push({ x, z, r: .55 * s + .1 });
  }
  const dummy = new THREE.Object3D();
  for (const [key, list] of chunks) {
    const im = new THREE.InstancedMesh(kinds[+key[0]], vmat, list.length);
    list.forEach(([x, y, z, s, r], i) => { dummy.position.set(x, y, z); dummy.scale.setScalar(s); dummy.rotation.y = r; dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); });
    im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im);
  }

  // --- distant mountains ---
  const mts = [];
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * 6.283, rad = 560 + R() * 90, h = 130 + R() * 130, x = Math.cos(a) * rad * .8, z = -330 + Math.sin(a) * rad * 1.15;
    mts.push(tint(new THREE.ConeGeometry(110 + R() * 60, h, 6).rotateY(R() * 3).translate(x, h / 2 - 20, z), 0x9db9c8));
  }
  const mm = new THREE.Mesh(mergeGeometries(mts), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }));
  scene.add(mm);

  buildCottage(scene, world, R);
  buildTree(scene, world, R);
  buildPond(scene, world, R);
  buildIce(scene, world);
  buildHill(scene, world, R);
  buildMeadow(scene, world);
  buildNotes(scene, world);

  // spatial hash for tree collisions
  const cells = new Map(), key = (x, z) => ((x / 8) | 0) + 500 + 2000 * (((z + 800) / 8) | 0);
  for (const c of world.colliders) { const k = key(c.x, c.z); (cells.get(k) || cells.set(k, []).get(k)).push(c); }
  /** Push a circle out of trees, walls and fences. Returns true if it touched something. */
  world.collide = (p, r) => {
    let hit = false;
    for (let dx = -8; dx <= 8; dx += 8) for (let dz = -8; dz <= 8; dz += 8) for (const c of cells.get(key(p.x + dx, p.z + dz)) || []) {
      const ex = p.x - c.x, ez = p.z - c.z, m = r + c.r, d = Math.hypot(ex, ez);
      if (d < m && !c.off) { const s = d > .001 ? m / d : 0; p.x = c.x + (s ? ex * s : m); p.z = c.z + ez * s; hit = true; }
    }
    for (const b of world.boxes) {
      if (b.off) continue;
      const nx = clamp(p.x, b.x0, b.x1), nz = clamp(p.z, b.z0, b.z1), ex = p.x - nx, ez = p.z - nz, d = Math.hypot(ex, ez);
      if (d >= r) continue;
      hit = true;
      if (d > .001) { p.x = nx + ex / d * r; p.z = nz + ez / d * r; }
      else {
        const o = [p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z], m = o.indexOf(Math.min(...o));
        if (m === 0) p.x = b.x0 - r; else if (m === 1) p.x = b.x1 + r; else if (m === 2) p.z = b.z0 - r; else p.z = b.z1 + r;
      }
    }
    return hit;
  };
  return world;
}

function buildCottage(scene, world, R) {
  const { x, z } = PLACES.cottage, y = heightAt(x, z), g = [];
  const logs = [0x9a6640, 0x8c5b38, 0xa36d45];
  for (let i = 0; i < 9; i++) {
    const ly = .3 + i * .42;
    g.push(box(11, .4, .5, 0, ly, -4, logs[i % 3]), box(11, .4, .5, 0, ly, 4, logs[(i + 1) % 3]), box(.5, .4, 8.4, -5.3, ly, 0, logs[(i + 1) % 3]), box(.5, .4, 8.4, 5.3, ly, 0, logs[i % 3]));
  }
  g.push(box(10.4, 3.8, 7.6, 0, 1.9, 0, 0x7a4f30));
  // gables and snowy roof
  const gable = new THREE.Shape([new THREE.Vector2(-5.5, 0), new THREE.Vector2(5.5, 0), new THREE.Vector2(0, 4)]);
  g.push(tint(new THREE.ExtrudeGeometry(gable, { depth: 8, bevelEnabled: false }).translate(0, 3.8, -4), 0x94603c));
  for (const s of [-1, 1]) {
    const len = 7.6, a = Math.atan2(4, 5.5);
    const roof = (th, off, w, c) => tint(new THREE.BoxGeometry(len, th, w).rotateZ(-s * a).translate(s * 2.95, 5.75 + off, 0), c);
    g.push(roof(.25, 0, 10, C.woodDark), roof(.42, .32, 9.7, C.snow));
    // carved fascia boards
    g.push(tint(new THREE.BoxGeometry(len, .4, .14).rotateZ(-s * a).translate(s * 2.95, 5.6, -5.06), C.red));
    for (let i = 0; i < 9; i++) { const u = i / 8; g.push(tint(new THREE.OctahedronGeometry(.15).translate(s * (.3 + u * 5.6), 7.4 - u * 4.1, -5.14), C.gold)); }
  }
  g.push(box(1.2, 3, 1.2, 2.8, 7.4, 1, 0x9b5a48), box(1.45, .3, 1.45, 2.8, 8.95, 1, C.snow));
  // door, porch, shutters
  g.push(box(1.7, 2.7, .2, 0, 1.45, -4.3, C.pine), box(2.1, .22, .26, 0, 2.9, -4.32, C.gold), box(.16, .16, .16, .55, 1.4, -4.46, C.gold));
  g.push(box(3.6, .3, 1.8, 0, .1, -5.2, C.wood));
  for (const s of [-1, 1]) g.push(box(.45, 1.5, .14, s * 3.1 - .95, 2.1, -4.36, C.red), box(.45, 1.5, .14, s * 3.1 + .95, 2.1, -4.36, C.red), box(1.7, .2, .3, s * 3.1, 1.22, -4.4, C.gold));
  const house = merged(g); house.position.set(x, y, z); scene.add(house);
  const glow = new THREE.MeshStandardMaterial({ color: 0xffdf9a, emissive: 0xffb545, emissiveIntensity: .5 });
  world.lamps.push(glow);
  for (const s of [-1, 1]) scene.add(mesh(new THREE.BoxGeometry(1.3, 1.4, .12), glow, x + s * 3.1, y + 2.1, z - 4.33));
  const light = new THREE.PointLight(0xffb555, 0, 26, 1.6); light.position.set(x, y + 2.6, z - 7); scene.add(light); world.doorLight = light;
  world.boxes.push({ x0: x - 5.6, x1: x + 5.6, z0: z - 4.4, z1: z + 4.4 });
  world.chimney = new THREE.Vector3(x + 2.8, y + 9.2, z + 1);

  // garden fence with a gate on the meadow side
  const f = [], X = 19, z0 = 22, z1 = 62;
  const picket = (px, pz, ry) => {
    const py = heightAt(px, pz);
    f.push(box(.34, 1.35, .12, px, py + .65, pz, 0xa87a50, ry), tint(new THREE.ConeGeometry(.24, .34, 4).rotateY(Math.PI / 4).translate(px, py + 1.48, pz), C.snow));
  };
  for (let px = -X; px <= X; px += .62) { if (Math.abs(px) > 1.7) picket(px, z0, 0); picket(px, z1, 0); }
  for (let pz = z0; pz <= z1; pz += .62) { picket(-X, pz, Math.PI / 2); picket(X, pz, Math.PI / 2); }
  for (const h of [.4, 1.05]) {
    f.push(box(X - 1.7, .12, .1, -(X + 1.7) / 2, h, z0 + .1, C.wood), box(X - 1.7, .12, .1, (X + 1.7) / 2, h, z0 + .1, C.wood), box(X * 2, .12, .1, 0, h, z1 - .1, C.wood), box(.1, .12, z1 - z0, -X, h, (z0 + z1) / 2, C.wood), box(.1, .12, z1 - z0, X, h, (z0 + z1) / 2, C.wood));
  }
  for (const s of [-1, 1]) f.push(box(.42, 2.6, .42, s * 1.95, 1.3, z0, C.red), box(.62, .2, .62, s * 1.95, 2.65, z0, C.gold), box(.7, .22, .7, s * 1.95, 2.85, z0, C.snow));
  scene.add(merged(f));
  world.boxes.push({ x0: -X, x1: -1.75, z0: z0 - .15, z1: z0 + .15 }, { x0: 1.75, x1: X, z0: z0 - .15, z1: z0 + .15 }, { x0: -X, x1: X, z0: z1 - .15, z1: z1 + .15 }, { x0: -X - .15, x1: -X + .15, z0, z1 }, { x0: X - .15, x1: X + .15, z0, z1 });
  const gate = new THREE.Group(); gate.position.set(-1.72, 0, z0);
  const gp = [];
  for (let i = 0; i < 6; i++) gp.push(box(.4, 1.5, .1, .32 + i * .57, .85, 0, i % 2 ? C.cream : C.red));
  gp.push(box(3.3, .14, .16, 1.7, .5, .05, C.woodDark), box(3.3, .14, .16, 1.7, 1.2, .05, C.woodDark));
  gate.add(merged(gp)); scene.add(gate);
  const gateBox = { x0: -1.75, x1: 1.75, z0: z0 - .15, z1: z0 + .15 }; world.boxes.push(gateBox);
  world.gate = { obj: gate, box: gateBox, open: 0 };

  // garden bits: woodpile, snowman, garden beds, lantern
  const b = [];
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6 - r; i++) b.push(tint(new THREE.CylinderGeometry(.3, .3, 2, 7).rotateX(Math.PI / 2).translate(-11 + i * .62 + r * .31, .3 + r * .52, 52), logs[(i + r) % 3]));
  b.push(tint(new THREE.IcosahedronGeometry(.95, 1).translate(9.5, .8, 34), C.snow), tint(new THREE.IcosahedronGeometry(.68, 1).translate(9.5, 2.05, 34), C.snow), tint(new THREE.IcosahedronGeometry(.46, 1).translate(9.5, 2.95, 34), C.snow));
  b.push(tint(new THREE.ConeGeometry(.09, .5, 6).rotateX(-Math.PI / 2).translate(9.5, 2.95, 33.35), 0xe07a2c), cyl(.4, .4, .5, 10, 9.5, 3.55, 34, C.dark), cyl(.6, .6, .07, 10, 9.5, 3.32, 34, C.dark), tint(new THREE.TorusGeometry(.46, .12, 6, 14).rotateX(Math.PI / 2).translate(9.5, 2.55, 34), C.red));
  for (const [ex, ey] of [[-.15, 3.08], [.15, 3.08], [0, 2.2], [0, 1.9]]) b.push(tint(new THREE.IcosahedronGeometry(.055, 0).translate(9.5 + ex, ey, ey > 3 ? 33.58 : 33.36), C.dark));
  scene.add(merged(b));
  world.boxes.push({ x0: -11.4, x1: -7.5, z0: 51, z1: 53 }); world.colliders.push({ x: 9.5, z: 34, r: 1 });

  const smoke = [];
  const sm = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .5, roughness: 1, depthWrite: false });
  for (let i = 0; i < 7; i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(.5, 1), sm); scene.add(s); smoke.push(s); }
  world.anim.push(t => smoke.forEach((s, i) => { const u = (t * .12 + i / 7) % 1; s.position.set(world.chimney.x + u * 3 + Math.sin(t + i) * .3, world.chimney.y + u * 7, world.chimney.z); s.scale.setScalar(.5 + u * 2.2 * (1 - u * .5)); s.visible = u < .92; }));
}

function buildTree(scene, world, R) {
  const { x, z } = PLACES.tree, y = heightAt(x, z), g = [];
  const limb = (a, b, r1, r2, c = 0x6a4a34) => {
    const d = new THREE.Vector3().subVectors(b, a), m = new THREE.CylinderGeometry(r2, r1, d.length(), 9);
    m.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
    g.push(tint(m.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), c));
  };
  const V = (a, b, c) => new THREE.Vector3(a, b, c);
  limb(V(0, -.5, 0), V(.1, 5.2, 0), 1.25, .85); limb(V(.1, 5, 0), V(-.4, 9.5, .4), .85, .5); limb(V(-.4, 9.3, .4), V(.3, 13, .2), .5, .2);
  // the long branch Peter sits on, pointing at the meadow (-z)
  limb(V(0, 5, 0), V(0, 5.9, -3.2), .5, .38); limb(V(0, 5.9, -3.1), V(0, 6.1, -6.4), .38, .22);
  g.push(box(.42, .12, 5.4, 0, 6.32, -3.6, C.snow));
  for (let i = 0; i < 6; i++) { const a = i * 1.7 + .9, h = 6.5 + i * .9, l = 4 - i * .35, sx = Math.cos(a) * l, sz = Math.sin(a) * l; if (sz < -3) continue; limb(V(0, h, .2), V(sx, h + 1.8, sz), .3, .12); limb(V(sx * .6, h + 1.1, sz * .6), V(sx * .8 + 1, h + 2.7, sz * .9), .13, .05); limb(V(sx * .7, h + 1.2, sz * .7), V(sx - .7, h + 2.8, sz + .6), .11, .04); g.push(tint(new THREE.IcosahedronGeometry(.55, 1).scale(1.3, .5, 1).translate(sx * .8, h + 1.75, sz * .8), C.snow)); }
  g.push(tint(new THREE.IcosahedronGeometry(1.6, 1).scale(1.4, .3, 1.4).translate(0, .05, 0), C.snow));
  const t = merged(g); t.position.set(x, y, z); scene.add(t);
  world.colliders.push({ x, z, r: 1.25 });
}

function buildPond(scene, world, R) {
  const { x, z, r } = PLACES.pond, y = heightAt(x, z) + .35;
  const ice = new THREE.Mesh(new THREE.RingGeometry(8.5, r + 2.5, 44, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: C.ice, roughness: .16, metalness: .12 }));
  ice.position.set(x, y, z); ice.receiveShadow = true; scene.add(ice);
  const water = new THREE.Mesh(new THREE.CircleGeometry(8.7, 32).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: C.water, roughness: .12, metalness: .25 }));
  water.position.set(x, y - .14, z); scene.add(water);
  world.pondY = y; world.waterY = y - .14;
  const g = [], f = [];
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + R() * .2, d = 8.6 + R() * 1.1; f.push(tint(new THREE.CylinderGeometry(.7 + R() * .6, .9 + R() * .5, .3, 6).translate(Math.cos(a) * d, .08, Math.sin(a) * d), 0xe6f4f7)); }
  for (let i = 0; i < 46; i++) {
    const a = 1.1 + R() * 2.4, d = r + 1.5 + R() * 3, px = Math.cos(a) * d, pz = Math.sin(a) * d, h = 1.5 + R() * 1.2;
    g.push(cyl(.03, .05, h, 4, px, h / 2, pz, 0xb79a5b), cyl(.09, .09, .42, 6, px, h, pz, 0x6d4526));
  }
  const m = merged(g), fm = merged(f); m.position.set(x, y, z); fm.position.set(x, y, z); scene.add(m, fm);
  world.calmPond = [ice, water, fm];
}

/** The pond at dusk: a raft of hexagonal floes. White ones hold, blue ones crack, and some are missing. */
function buildIce(scene, world) {
  const { x: cx, z: cz, r } = PLACES.pond, R = rng(41), SIZE = 2.15, tiles = [], y = world.pondY;
  for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) {
    const x = (i + (j & 1) / 2) * SIZE * Math.sqrt(3), z = j * SIZE * 1.5, d = Math.hypot(x, z); if (d > r) continue;
    const near = tiles.filter(t => Math.hypot(t.x - cx - x, t.z - cz - z) < 4), k = R();
    const kind = d < 1 || d > 18.6 ? 'thick' : k < .27 && d > 4.5 && !near.some(t => t.kind === 'gap') ? 'gap' : k > .84 && !near.some(t => t.kind === 'thick') ? 'thick' : 'thin';
    tiles.push({ x: cx + x, z: cz + z, kind, state: 0, t: 0, sink: 0, rot: (R() * 6 | 0) * Math.PI / 3 });
  }
  const list = tiles.filter(t => t.kind !== 'gap'), im = new THREE.InstancedMesh(new THREE.CylinderGeometry(SIZE, SIZE * .94, .34, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .3, metalness: .05, flatShading: true }), list.length);
  const lines = []; for (let i = 0; i < 5; i++) { const a = i * 1.257 + .3; let px = 0, pz = 0, b = a; for (let k = 0; k < 3; k++) { const l = .62, qx = px + Math.sin(b) * l, qz = pz + Math.cos(b) * l; lines.push(new THREE.BoxGeometry(.07, .03, l + .05).rotateY(b).translate((px + qx) / 2, .185, (pz + qz) / 2)); px = qx; pz = qz; b = a + (k % 2 ? .5 : -.6); } }
  const cr = new THREE.InstancedMesh(mergeGeometries(lines), new THREE.MeshStandardMaterial({ color: 0x1d5263, roughness: .8 }), list.length);
  im.receiveShadow = true; im.frustumCulled = cr.frustumCulled = false;
  const water = new THREE.Mesh(new THREE.CircleGeometry(r + 2.5, 44).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: C.water, roughness: .14, metalness: .25 })); water.position.set(cx, y - .26, cz); scene.add(im, cr, water);
  const o = new THREE.Object3D(), col = new THREE.Color();
  const draw = (t, i) => {
    o.position.set(t.x, y - .17 - t.sink, t.z); o.rotation.set(t.sink * .25, t.rot, 0); o.scale.setScalar(t.state === 2 && t.sink > .8 ? .0001 : .955); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    if (!t.state) o.scale.setScalar(.0001); o.updateMatrix(); cr.setMatrixAt(i, o.matrix);
    im.setColorAt(i, col.set(t.kind === 'thick' ? 0xf8fbfc : t.state ? 0x5aa9c4 : 0x7cc6de)); im.instanceMatrix.needsUpdate = cr.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true;
  };
  world.ice = {
    tiles, broken: false,
    show(broken) { this.broken = broken; for (const m of world.calmPond) m.visible = !broken; im.visible = cr.visible = water.visible = broken; },
    reset() { for (const t of tiles) { t.state = t.t = t.sink = 0; } list.forEach(draw); },
    /** The floe that would hold somebody standing here, if there is one. */
    at(x, z) { let best = null, bd = 2.45; for (const t of list) if (t.state < 2) { const d = Math.hypot(t.x - x, t.z - z); if (d < bd) { bd = d; best = t; } } return best; },
    crack(t, delay) { if (t.state) return false; t.state = 1; t.t = delay; draw(t, list.indexOf(t)); return true; },
    update(dt, onSink) {
      list.forEach((t, i) => {
        if (!t.state) return; t.t -= dt;
        if (t.state === 1) { t.sink = .03 + Math.max(0, .35 - t.t) * .2; if (t.t <= 0) { t.state = 2; t.t = 5; onSink?.(t); } }
        else if (t.t > 0) t.sink = Math.min(1, t.sink + dt * 1.6); else { t.sink -= dt * 2; if (t.sink <= 0) t.state = t.sink = 0; }
        draw(t, i);
      });
    },
  };
  world.ice.reset(); world.ice.show(false);
}

/** Bird tables for the cat chase, and the clues the wolf has left behind. */
function buildMeadow(scene, world) {
  const g = [];
  for (const { x, z } of PERCHES) { const y = heightAt(x, z); g.push(cyl(.1, .14, 2.5, 7, x, y + 1.2, z, C.wood), box(1.5, .12, 1.5, x, y + 2.45, z, C.red), box(1.2, .1, 1.2, x, y + 2.54, z, C.snow)); world.colliders.push({ x, z, r: .3 }); }
  const [fur, dance, mouth, music, horn] = CLUES, h = c => heightAt(c.x, c.z);
  for (let i = 0; i < 6; i++) g.push(tint(new THREE.ConeGeometry(.07, .42, 5).rotateZ(-1.2 + i * .45).rotateY(i).translate(18.75, 1.05 + (i % 3) * .06, fur.z + (i - 3) * .06), 0x5d676d));
  // prints that walk up, turn round and round, and walk off again
  const paw = (x, z, a) => { const y = heightAt(x, z) + .03, dot = (dx, dz, r) => g.push(tint(new THREE.CylinderGeometry(r, r, .04, 8).translate(x + dx * Math.cos(a) + dz * Math.sin(a), y, z - dx * Math.sin(a) + dz * Math.cos(a)), 0x7d9aa8)); dot(0, 0, .17); dot(-.17, .2, .08); dot(0, .27, .08); dot(.17, .2, .08); };
  for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283; paw(dance.x + Math.sin(a) * 2.1, dance.z + Math.cos(a) * 2.1, a + 1.57); }
  for (let i = 0; i < 7; i++) { paw(dance.x - 2.4 - i * 1.1, dance.z - i * .8 + (i % 2) * .4, -2.2); paw(dance.x + 2.3 + i * 1.1, dance.z + 1 + i * .7 + (i % 2) * .4, 1); }
  g.push(tint(new THREE.CylinderGeometry(.09, .2, .3, 12, 1).rotateZ(1.2).translate(mouth.x, h(mouth) + .16, mouth.z), C.gold), tint(new THREE.IcosahedronGeometry(.55, 1).scale(1.3, .3, 1).translate(mouth.x, h(mouth), mouth.z), C.snow));
  g.push(box(.8, .04, 1.05, music.x, h(music) + .16, music.z, C.cream, .5)); for (let i = 0; i < 4; i++) g.push(box(.56, .05, .035, music.x + (i - 1.5) * .11, h(music) + .17, music.z + (i - 1.5) * .2, C.dark, .5));
  // a hollow log with something golden inside
  const ly = h(horn); g.push(tint(new THREE.CylinderGeometry(.85, .95, 3, 12, 1, true).rotateZ(Math.PI / 2).translate(horn.x, ly + .7, horn.z - 1.6), C.bark), tint(new THREE.CylinderGeometry(.7, .7, 2.9, 12).rotateZ(Math.PI / 2).translate(horn.x, ly + .7, horn.z - 1.6), 0x241a14), box(2.6, .22, .9, horn.x, ly + 1.55, horn.z - 1.6, C.snow));
  world.colliders.push({ x: horn.x - .8, z: horn.z - 1.6, r: .9 }, { x: horn.x + .8, z: horn.z - 1.6, r: .9 });
  scene.add(merged(g));
}

function buildHill(scene, world, R) {
  // rope tow
  const g = [], tb = PLACES.towBottom, tt = PLACES.towTop, cable = [];
  for (let z = tb.z + 2; z >= tt.z; z -= 50) {
    const y = heightAt(tb.x + 2.6, z);
    g.push(box(.36, 5, .36, tb.x + 2.6, y + 2.2, z, C.wood), box(3, .28, .3, tb.x + 1.4, y + 4.6, z, C.red), box(3, .14, .42, tb.x + 1.4, y + 4.8, z, C.snow));
    cable.push(new THREE.Vector3(tb.x, y + 4.4, z)); world.colliders.push({ x: tb.x + 2.6, z, r: .3 });
  }
  scene.add(merged(g));
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(cable), new THREE.LineBasicMaterial({ color: 0x3d3329 })));
  world.towPos = u => { const z = tb.z + (tt.z - tb.z) * u; return new THREE.Vector3(tb.x, heightAt(tb.x, z), z); };

  // signposts at the bottom and the hut at the top
  const s = [];
  const hy = heightAt(PLACES.hut.x, PLACES.hut.z), hx = PLACES.hut.x, hz = PLACES.hut.z;
  for (let i = 0; i < 7; i++) s.push(box(4.6, .4, .36, hx, hy + .2 + i * .42, hz - 2, 0x8c5b38), box(.36, .4, 4, hx - 2.2, hy + .2 + i * .42, hz, 0x9a6640), box(.36, .4, 4, hx + 2.2, hy + .2 + i * .42, hz, 0x9a6640));
  for (const q of [-1, 1]) s.push(tint(new THREE.BoxGeometry(3.4, .5, 5.2).rotateZ(-q * .62).translate(hx + q * 1.3, hy + 3.9, hz), C.snow));
  s.push(box(4.2, .2, 3.8, hx, hy + .05, hz, C.woodDark));
  world.boxes.push({ x0: hx - 2.5, x1: hx + 2.5, z0: hz - 2.3, z1: hz - 1.6 }, { x0: hx - 2.5, x1: hx - 1.9, z0: hz - 2, z1: hz + 2 }, { x0: hx + 1.9, x1: hx + 2.5, z0: hz - 2, z1: hz + 2 });
  // start arch and finish arch
  const arch = (z, c) => { const x = chuteX(z), y = heightAt(x, z) - .4; s.push(box(.5, 7, .5, x - 8.5, y + 3.2, z, C.wood), box(.5, 7, .5, x + 8.5, y + 3.2, z, C.wood), box(18, 1.4, .3, x, y + 6.7, z, c), box(18.4, .3, .7, x, y + 7.5, z, C.snow)); for (let i = -7; i <= 7; i++) s.push(tint(new THREE.OctahedronGeometry(.32).translate(x + i * 1.12, y + 6.7, z - .2), C.gold), tint(new THREE.OctahedronGeometry(.32).translate(x + i * 1.12, y + 6.7, z + .2), C.gold)); };
  arch(-684, C.red); arch(-56, C.pine);
  // marker flags along both banks
  for (let z = -660; z < -70; z += 22) for (const q of [-1, 1]) {
    const p = chutePoint(z, q * 11.5), y = heightAt(p.x, p.z);
    s.push(cyl(.06, .06, 2.4, 5, p.x, y + 1.2, p.z, C.woodDark), box(.9, .55, .06, p.x + .45, y + 2.1, p.z, (z / 22 | 0) % 2 ? C.red : C.gold));
  }
  scene.add(merged(s));

  // things to dodge
  const kinds = {
    snowman: () => merged([tint(new THREE.IcosahedronGeometry(.95, 1).translate(0, .75, 0), C.snow), tint(new THREE.IcosahedronGeometry(.65, 1).translate(0, 1.95, 0), C.snow), tint(new THREE.IcosahedronGeometry(.44, 1).translate(0, 2.8, 0), C.snow), tint(new THREE.ConeGeometry(.09, .5, 6).rotateX(-Math.PI / 2).translate(0, 2.8, -.6), 0xe07a2c), tint(new THREE.TorusGeometry(.44, .12, 6, 12).rotateX(Math.PI / 2).translate(0, 2.42, 0), C.red), cyl(.34, .38, .5, 8, 0, 3.35, 0, C.pine)]),
    stump: () => merged([cyl(.8, 1, 1.3, 9, 0, .5, 0, C.bark), cyl(.82, .82, .16, 9, 0, 1.2, 0, C.snow)]),
    rock: () => merged([tint(new THREE.IcosahedronGeometry(1.2, 0).scale(1.2, .9, 1), C.stone), tint(new THREE.IcosahedronGeometry(.85, 0).scale(1.2, .5, 1).translate(0, .75, 0), C.snow)]),
  };
  const plan = [[-628, 3, 'snowman'], [-606, -3.5, 'stump'], [-540, -2, 'snowman'], [-522, 4, 'rock'], [-498, -4, 'stump'], [-480, 2, 'snowman'], [-420, 0, 'snowman'], [-402, -4.5, 'rock'], [-398, 4.5, 'stump'], [-372, 1.5, 'stump'], [-345, -3, 'snowman'], [-282, 3.5, 'rock'], [-268, -3.5, 'snowman'], [-250, 1, 'snowman'], [-232, -4, 'stump'], [-212, 4, 'snowman'], [-158, -2, 'rock'], [-140, 3, 'snowman'], [-122, -3.5, 'snowman'], [-104, 0, 'snowman']];
  for (const [z, d, k] of plan) { const p = chutePoint(z, d), o = kinds[k](); o.position.set(p.x, heightAt(p.x, p.z), p.z); scene.add(o); world.obstacles.push({ x: p.x, z: p.z, r: 1.05, kind: k, obj: o, down: 0 }); }
  // golden wind hoops: a burst of speed
  const hoop = new THREE.TorusGeometry(2.1, .16, 8, 28), hm = new THREE.MeshStandardMaterial({ color: C.gold, emissive: 0xc07a10, emissiveIntensity: .7, roughness: .4 });
  for (const [z, d] of [[-655, 0], [-555, 3], [-465, 0], [-385, 0], [-300, -3], [-204, 0], [-130, 0]]) { const p = chutePoint(z, d), m = mesh(hoop, hm, p.x, heightAt(p.x, p.z) + 1.7, p.z); m.rotation.y = Math.atan(chuteSlope(z)); scene.add(m); world.boosts.push({ x: p.x, z: p.z, obj: m, used: false }); }
}

function buildNotes(scene, world) {
  const g = mergeGeometries([tint(new THREE.SphereGeometry(.3, 12, 8).scale(1.25, .9, .7).rotateZ(.35), C.gold), tint(new THREE.CylinderGeometry(.055, .055, 1.15, 6).translate(.3, .55, 0), C.gold), tint(new THREE.BoxGeometry(.5, .16, .09).rotateZ(-.6).translate(.5, .98, 0), C.gold), tint(new THREE.BoxGeometry(.4, .13, .09).rotateZ(-.6).translate(.46, .7, 0), C.gold)].map(q => { q.deleteAttribute('uv'); return q; }));
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, metalness: .35, roughness: .35, emissive: 0xb87710, emissiveIntensity: .55 });
  const add = (x, z, up, sled) => { const o = new THREE.Mesh(g, m); o.position.set(x, heightAt(x, z) + up, z); o.castShadow = true; scene.add(o); world.notes.push({ obj: o, sled, got: false, y: o.position.y }); };
  // down the chute: long weaving lines, arcs over the ramps
  let phase = 0;
  for (let z = -668; z < -84; z += 8.4) {
    phase += .42;
    const ramp = RAMPS.find(r => z > r + 6 && z < r + 44);
    if (!ramp && Math.sin(z / 41) > .55) continue;
    const p = chutePoint(z, ramp ? 0 : 4 * Math.sin(phase));
    add(p.x, p.z, ramp ? 1.3 + 2.9 * Math.max(0, Math.sin((z - ramp - 6) / 38 * Math.PI)) : 1.1, true);
  }
  // dropped by the cat as he runs: hidden until the chase
  const run = new THREE.CatmullRomCurve3(CAT_RUN.map(([x, z]) => new THREE.Vector3(x, 0, z))); world.catRun = run;
  for (let i = 1; i <= 12; i++) { const p = run.getPointAt(i / 13.5); add(p.x, p.z, 1.1, false); Object.assign(world.notes.at(-1), { trail: true, off: true }).obj.visible = false; }
  // hidden around the valley
  for (const [x, z] of [[-14, 30], [14, 46], [-14, 58], [13, 58], [0, 8], [4, -14], [8, -32], [-20, 6], [-38, 10], [-46, -14], [20, -20], [44, -18], [36, 18], [48, 14], [62, 22], [100, 6], [96, -26], [66, -34], [-60, 20], [54, -2]]) add(x, z, 1.1, false);
}
