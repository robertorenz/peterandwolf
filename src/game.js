// Peter and the Wolf: story flow, movement, sledding and the wolf capture.
import * as THREE from 'three';
import { buildWorld, heightAt, chuteX, chuteSlope, chuteD, chutePoint, PLACES, PERCHES, CLUES, BOUNDS, C, mesh, mat } from './world.js';
import * as cast from './characters.js';
import { Orchestra } from './music.js';
import { makeChapters } from './chapters.js';
import { input, modal, talk, hud, setupInput, pollPad, $ } from './ui.js';

const V3 = THREE.Vector3, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const damp = (k, dt) => 1 - Math.exp(-k * dt), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), rand = (a, b) => a + Math.random() * (b - a);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- stage ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
let quality = Math.min(devicePixelRatio, 1.75);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 1, .1, 1500);
scene.fog = new THREE.Fog(0xdfeaf0, 60, 420);
const hemi = new THREE.HemisphereLight(0xdcefff, 0xb9c4c0, 1.5), sun = new THREE.DirectionalLight(0xfff0d6, 2.6);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05;
Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 190 });
scene.add(hemi, sun, sun.target);
const skyU = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, stars: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1300, 32, 16), new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec3 d;uniform vec3 top,low;uniform float stars;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}void main(){float t=smoothstep(-.02,.55,d.y);vec3 c=mix(low,top,t);vec3 q=floor(d*170.);c+=stars*step(.9975,h(q))*smoothstep(.1,.4,d.y);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' }));
scene.add(sky);
const TIMES = {
  day: { top: 0x3f8fc4, low: 0xdfeef4, sun: 0xffefd2, si: 2.7, hi: 1.45, dir: [45, 62, -30], fog: [90, 480], lamp: .4, door: 0, stars: 0, exp: 1.22 },
  dusk: { top: 0x1d4a68, low: 0xf2b27a, sun: 0xffb372, si: 2.1, hi: .95, dir: [-62, 26, -34], fog: [50, 330], lamp: 2.4, door: 60, stars: .35, exp: 1.25 },
  night: { top: 0x0b2a40, low: 0x3f7486, sun: 0xcfe6ff, si: 1.9, hi: .95, dir: [36, 50, -44], fog: [40, 290], lamp: 3, door: 90, stars: 1, exp: 1.12 },
  gold: { top: 0x3b84ad, low: 0xffdca3, sun: 0xffdb9c, si: 2.9, hi: 1.3, dir: [50, 40, -40], fog: [80, 440], lamp: 1, door: 20, stars: 0, exp: 1.2 },
};
const env = { top: new THREE.Color(), low: new THREE.Color(), sun: new THREE.Color(), si: 0, hi: 0, dir: new V3(1, 1, 1), f0: 60, f1: 400, lamp: 0, door: 0, stars: 0, exp: 1, to: 'day', first: true };
const tc = new THREE.Color();
function updateEnv(dt) {
  const T = TIMES[env.to], k = env.first ? 1 : damp(.7, dt); env.first = false;
  for (const n of ['top', 'low', 'sun']) env[n].lerp(tc.set(T[n]), k);
  for (const n of ['si', 'hi', 'lamp', 'door', 'stars', 'exp']) env[n] = lerp(env[n], T[n], k);
  env.f0 = lerp(env.f0, T.fog[0], k); env.f1 = lerp(env.f1, T.fog[1], k); env.dir.lerp(new V3(...T.dir), k);
  skyU.top.value.copy(env.top); skyU.low.value.copy(env.low); skyU.stars.value = env.stars; scene.fog.color.copy(env.low); scene.fog.near = env.f0; scene.fog.far = env.f1;
  sun.color.copy(env.sun); sun.intensity = env.si; hemi.intensity = env.hi; hemi.color.copy(env.top).lerp(tc.set(0xffffff), .62); renderer.toneMappingExposure = env.exp;
  world.lamps[0].emissiveIntensity = env.lamp; world.doorLight.intensity = env.door;
}

const world = buildWorld(scene);
const music = new Orchestra();
const peter = cast.makePeter(), grandfather = cast.makeGrandfather(), bird = cast.makeBird(), duck = cast.makeDuck(), cat = cast.makeCat(), wolf = cast.makeWolf();
const hunters = [0, 1, 2].map(cast.makeHunter), sled = cast.makeSled();
for (const c of [peter, grandfather, bird, duck, cat, wolf, ...hunters]) scene.add(c.root);
scene.add(sled);
const at = (c, x, z, ry) => { c.root.position.set(x, heightAt(x, z), z); c.root.rotation.set(0, ry ?? c.root.rotation.y, 0); };

// rope pieces
const ropeMat = mat(0xe0b768), ropes = [0, 1].map(() => { const m = mesh(new THREE.CylinderGeometry(.045, .045, 1, 6), ropeMat); m.visible = false; scene.add(m); return m; });
const loop = mesh(new THREE.TorusGeometry(.62, .06, 8, 26).rotateX(Math.PI / 2), ropeMat); loop.visible = false; scene.add(loop);
const spot = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.4, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: C.gold, transparent: true, opacity: .9, depthWrite: false })); spot.visible = false; scene.add(spot);
const up = new V3(0, 1, 0);
function stretch(m, a, b) { const d = new V3().subVectors(b, a), l = d.length(); m.visible = l > .05; m.position.addVectors(a, b).multiplyScalar(.5); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(up, d.normalize()); }

// the rope waiting in the hut, and the marker over the current goal
const hutRope = new THREE.Group(); for (let i = 0; i < 4; i++) { const r = mesh(new THREE.TorusGeometry(.5, .07, 8, 24).rotateX(Math.PI / 2), ropeMat, 0, i * .12, 0); hutRope.add(r); }
hutRope.position.set(PLACES.hut.x, heightAt(PLACES.hut.x, PLACES.hut.z) + .3, PLACES.hut.z); scene.add(hutRope);
const marker = new THREE.Mesh(new THREE.OctahedronGeometry(.42).scale(1, 1.5, 1), new THREE.MeshStandardMaterial({ color: C.gold, emissive: 0xd08a10, emissiveIntensity: .8 })); scene.add(marker);

// ---------- particles ----------
const PN = 700, pp = new Float32Array(PN * 3), pc = new Float32Array(PN * 3), pv = Array.from({ length: PN }, () => ({ x: 0, y: 0, z: 0, t: 0, g: 9 })); let pi = 0; pp.fill(-999);
const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pc, 3));
const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 2, 16, 16, 15); g.addColorStop(0, '#fff'); g.addColorStop(.6, '#fffd'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
const parts = new THREE.Points(pg, new THREE.PointsMaterial({ size: .34, map: dot, vertexColors: true, transparent: true, depthWrite: false })); parts.frustumCulled = false; scene.add(parts);
function burst(p, n, color, v = 4, life = .7, g = 9) { tc.set(color); for (let i = 0; i < n; i++) { const k = pi++ % PN, q = pv[k]; pp[k * 3] = p.x + rand(-.3, .3); pp[k * 3 + 1] = p.y + rand(0, .4); pp[k * 3 + 2] = p.z + rand(-.3, .3); tc.toArray(pc, k * 3); q.x = rand(-v, v); q.y = rand(v * .2, v * 1.2); q.z = rand(-v, v); q.t = life * rand(.5, 1); q.g = g; } }
const SN = 1300, sp = new Float32Array(SN * 3); for (let i = 0; i < SN * 3; i++) sp[i] = Math.random() * 64;
const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
const flakes = new THREE.Points(sg, new THREE.PointsMaterial({ size: .17, map: dot, color: 0xffffff, transparent: true, opacity: .85, depthWrite: false })); flakes.frustumCulled = false; scene.add(flakes);
function updateParticles(dt, t) {
  for (let i = 0; i < PN; i++) { const q = pv[i]; if (q.t <= 0) continue; q.t -= dt; if (q.t <= 0) { pp[i * 3 + 1] = -999; continue; } q.y -= q.g * dt; pp[i * 3] += q.x * dt; pp[i * 3 + 1] += q.y * dt; pp[i * 3 + 2] += q.z * dt; }
  pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = true;
  const c = camera.position, w = (v, o) => o + ((v - o) % 64 + 96) % 64 - 32;
  for (let i = 0; i < SN; i++) { const k = i * 3; sp[k] = w(sp[k] + Math.sin(t + i) * dt * .8, c.x); sp[k + 1] = w(sp[k + 1] - dt * (1.4 + i % 5 * .3), c.y); sp[k + 2] = w(sp[k + 2] + dt * .5, c.z); }
  sg.attributes.position.needsUpdate = true;
}

// ---------- state ----------
const G = { phase: 'title', notes: 0, time: 0, t: 0, chimeN: 0, chimeT: 0, misses: 0, tumbles: 0, hint: 0, met: {}, clues: new Set(), ending: null, bestRun: 0 };
const WALK = ['garden', 'meadow', 'cat', 'top', 'ice', 'dusk', 'free'];
const P = { vy: 0, ground: true, face: Math.PI, stun: 0, safe: 0, vx: 0, vz: 0 };
const cam = { yaw: Math.PI, pitch: .28, dist: 8, pos: new V3(0, 12, 70), look: new V3(), shake: 0, fov: 58 };
const S = { vx: 0, vy: 0, vz: 0, y: 0, air: 0, heading: 0, hit: 0, boost: 0, time: 0, notes: 0, still: 0, done: false, lean: 0 };
const W = { mode: 'off', ang: 0, stun: 0, face: 0, spoke: 0 };
const K = { round: 0, theta: 0, speed: 1, misses: 0, help: 3, slow: 0, cool: 0, hoist: 0, drop: 0, won: false };
let tow = 0, parade = null, goalAt = null, afterThrow = 0;
const treePos = new V3(PLACES.tree.x, heightAt(PLACES.tree.x, PLACES.tree.z), PLACES.tree.z), RW = 6;
const seat = new V3(treePos.x, treePos.y + 6.32, treePos.z - 4.6), tip = new V3(treePos.x, treePos.y + 6.05, treePos.z - RW);
const sledNotes = world.notes.filter(n => n.sled).length;
const goal = (title, text, pos) => { hud.goal(title, text); goalAt = pos ? new V3(pos.x, heightAt(pos.x, pos.z) + (pos.up || 3), pos.z) : null; };
const say = (lines, then) => talk.say(lines, then);
talk.onLine = who => { music.call(who); G.speaker = who; };

const chap = makeChapters({ G, P, W, cam, env, peter, grandfather, bird, duck, cat, wolf, world, music, at, goal, say, burst, fly, camSnap, scene, treePos, startDusk: f => startDusk(f) });

/** Set the whole valley up for a chapter. Also used by "Jump to" in the pause menu. */
function start(phase) {
  talk.clear(); hud.prompt(''); chap.stop(); world.ice.show(false); wolf.horn.visible = false; music.layer('horn', 0); G.phase = phase; parade = null; P.stun = P.safe = P.vy = 0; P.ground = true; peter.pose = 'walk'; peter.root.visible = true; peter.wind = undefined; cam.fov = 58; peter.root.rotation.set(0, 0, 0);
  for (const id of ['#speed', '#track', '#dial', '#hoist']) hud.show(id, false);
  for (const r of ropes) r.visible = false; loop.visible = spot.visible = false; wolf.pose = 'walk'; music.slide(0, false);
  const day = ['garden', 'meadow', 'cat', 'top', 'sled'].includes(phase);
  if (day) { wolf.root.visible = false; W.mode = 'off'; if (G.met.treed) chap.treeCat(); else at(cat, -10, 6, 0); at(duck, PLACES.pond.x, PLACES.pond.z, 0); for (const h of hunters) h.root.visible = false; }
  if (day) env.to = 'day';
  if (phase === 'garden') {
    at(peter, 0, 36, Math.PI); P.face = cam.yaw = Math.PI; at(grandfather, 3.6, 25.4, -.4); grandfather.pose = 'walk'; gate(false); peter.rope.visible = false; hutRope.visible = true; parkSled(); bird.root.position.set(5, 6, 28);
    music.play('meadow'); music.layer('grandfather', 1); music.layer('bird', 1); music.layer('duck', 0); music.layer('cat', 0);
    hud.card('The Garden Gate', 'Morning in the valley'); goal('The Garden Gate', 'Talk to Grandfather by the gate', { x: 3.6, z: 25.4, up: 3.6 });
    say([['Sasha', 'Peter! Peter! The snow on the Great Hill is perfect today!'], ['Peter', 'Then let’s go, Sasha. Grandfather is by the gate.']]);
  }
  if (phase === 'meadow') { gate(true); grandfather.pose = 'sit'; at(grandfather, 4.2, 25.2, Math.PI); peter.rope.visible = false; hutRope.visible = true; parkSled(); music.play('meadow'); goal('The Open Meadow', 'Ride the rope tow up the Great Hill, or wander and meet everyone', PLACES.towBottom); }
  if (phase === 'cat') { G.met.treed = 0; gate(true); grandfather.pose = 'sit'; at(grandfather, 4.2, 25.2, Math.PI); peter.rope.visible = false; hutRope.visible = true; parkSled(); at(peter, -2, 12, Math.PI); P.face = cam.yaw = Math.PI; chap.startCat(); }
  if (phase === 'top') {
    at(peter, PLACES.towTop.x - 2, PLACES.towTop.z - 3, -Math.PI / 2); P.face = cam.yaw = -Math.PI / 2; gate(true); grandfather.pose = 'sit'; at(grandfather, 4.2, 25.2, Math.PI); parkSled(); music.play('tow');
    if (peter.rope.visible) goal('The Great Hill', 'Hop on the sled', PLACES.sled); else { hutRope.visible = true; goal('The Great Hill', 'Fetch the rope from the woodcutter’s hut', PLACES.hut); }
  }
  if (phase === 'sled') startSled();
  if (phase === 'ice') startIce();
  if (phase === 'dusk') startDusk();
  if (phase === 'capture') startCapture();
  camSnap();
}
/** After the sled: the duck needs help. */
function startIce() {
  for (const id of ['#speed', '#track']) hud.show(id, false); peter.pose = 'walk'; peter.root.rotation.set(0, 0, 0); peter.wind = undefined; peter.rope.visible = true; hutRope.visible = false; gate(true); at(grandfather, 4, 25.5, Math.PI); grandfather.pose = 'walk';
  for (const h of hunters) h.root.visible = false; sled.position.set(-34, heightAt(-34, -23), -23); sled.rotation.set(0, .9, 0); sled.visible = true; chap.startIce(); camSnap();
}
function gate(open) { world.gate.box.off = open; world.gate.want = open ? 1 : 0; }
function parkSled() { const { x, z } = PLACES.sled; sled.position.set(x, heightAt(x, z), z); sled.rotation.set(0, 0, 0); sled.visible = true; }

// ---------- things you can use ----------
const dist2 = (p, x, z) => Math.hypot(p.x - x, p.z - z), pp0 = peter.root.position;
const USE = [
  { x: 3.6, z: 25.4, r: 3.2, label: 'Talk to Grandfather', when: () => G.phase === 'garden' && !G.met.gf, go() { G.met.gf = 1; say([['Grandfather', 'Stay in the garden, Peter. What if a wolf came out of the forest?'], ['Peter', 'I’d catch him, Grandfather. I’d only need a good rope.'], ['Grandfather', 'Hmph! A rope, he says… I shall just… rest my eyes… and watch this gate…'], ['Sasha', 'He’s asleep! Quick, and quietly.']], () => chap.startSneak()); } },
  { x: 0, z: 23, r: 3.4, label: 'Open the gate', when: () => G.phase === 'garden' && chap.N.key, go() { chap.endSneak(); gate(true); music.play('meadow'); music.run('pizzicato_strings', 55, [0, 4, 7, 12], .08); G.phase = 'meadow'; hud.card('The Open Meadow', 'The whole valley is yours'); goal('The Open Meadow', 'Follow Sasha to the bird table', { ...PERCHES[0], up: 5 }); say([['Sasha', 'We did it! Come on, there’s a bird table in the meadow with my name on it.'], ['Sasha', 'And look out for anything that glints. Somebody’s been in our valley.']]); } },
  { x: PLACES.towBottom.x, z: PLACES.towBottom.z, r: 4, label: 'Hold on to the rope tow', when: () => ['meadow', 'free'].includes(G.phase), go() { G.back = G.phase; G.phase = 'tow'; tow = 0; music.play('tow'); goal('The Great Hill', 'Up we go!', null); music.puff(); if (G.back !== 'free') say([['Sasha', 'Look back, Peter. You can see the cottage, and the pond, and all of the forest.'], ['Peter', 'It’s a big forest.'], ['Sasha', 'Yes. I don’t sing in that part.']]); } },
  { x: PLACES.hut.x, z: PLACES.hut.z, r: 3.2, label: 'Take the rope', when: () => G.phase === 'top' && !peter.rope.visible, go() { peter.rope.visible = true; hutRope.visible = false; music.run('orchestral_harp', 62, [0, 4, 7, 12, 16, 19], .07); burst(pp0, 26, C.gold, 3, 1, 2); goal('The Great Hill', 'Hop on the sled', PLACES.sled); say([['Peter', 'A good strong one. And look, somebody left a sled.'], ['Sasha', 'I’ll fly ahead and show you the best line. Try to keep up!']]); } },
  { x: PLACES.sled.x, z: PLACES.sled.z, r: 3.4, label: 'Hop on the sled', when: () => G.phase === 'top' && peter.rope.visible, go() { start('sled'); } },
  { x: treePos.x, z: treePos.z, r: 3.6, label: 'Climb the tree', when: () => G.phase === 'dusk' && P.stun <= 0, go() { startCapture(); } },
  ...chap.uses,
];
const CHATS = [
  { id: 'duck', pos: () => duck.root.position, r: 14, lines: [['Duck', 'Good morning! Do come in, the water is only slightly freezing.'], ['Sasha', 'What sort of bird sits in a pond all day?'], ['Duck', 'What sort of bird doesn’t? You’re missing out, dear.']], then: () => music.layer('duck', 1) },
];

// ---------- walking ----------
function walk(dt) {
  const p = pp0; P.safe -= dt;
  if (P.stun > 0) { P.stun -= dt; P.vx *= 1 - damp(3, dt); P.vz *= 1 - damp(3, dt); peter.root.rotation.x = -1.35 * Math.min(1, P.stun * 2.5); }
  else {
    peter.root.rotation.x = 0; const a = input.axis(), f = cam.yaw, onIce = dist2(p, PLACES.pond.x, PLACES.pond.z) < PLACES.pond.r;
    const wx = Math.sin(f) * a.y - Math.cos(f) * a.x, wz = Math.cos(f) * a.y + Math.sin(f) * a.x, top = chap.speed(), k = damp(P.ground ? (onIce ? (G.phase === 'ice' ? 4.2 : 1.4) : 11) : 4, dt);
    P.vx += (wx * top - P.vx) * k; P.vz += (wz * top - P.vz) * k;
    if (Math.hypot(a.x, a.y) > .1) { P.face += wrap(Math.atan2(wx, wz) - P.face) * damp(13, dt); if (performance.now() - input.lastLook > 1100) cam.yaw += wrap(P.face - cam.yaw) * damp(Math.abs(a.x) > .2 && a.y > -.5 ? 1.5 : .5, dt) * (a.y < -.5 ? 0 : 1); }
    if (input.hit('jump') && P.ground) { P.vy = 8.4; P.ground = false; music.run('pizzicato_strings', 67, [0, 5], .05, .4); }
  }
  const ox = p.x, oz = p.z; p.x += P.vx * dt; p.z += P.vz * dt; world.collide(p, .45);
  const pd = Math.hypot(p.x - PLACES.pond.x, p.z - PLACES.pond.z); const rim = world.ice.broken ? 21.9 : 9.8; if (G.phase !== 'ice' && pd < rim) { const s = rim / Math.max(.01, pd); p.x = PLACES.pond.x + (p.x - PLACES.pond.x) * s; p.z = PLACES.pond.z + (p.z - PLACES.pond.z) * s; }
  p.x = clamp(p.x, BOUNDS.x0, BOUNDS.x1); p.z = clamp(p.z, BOUNDS.z0, BOUNDS.z1);
  let g = heightAt(p.x, p.z); if (G.phase === 'ice') g = chap.iceGround(p, g); else if (pd < PLACES.pond.r + 2.4 && !world.ice.broken) g = Math.max(g, world.pondY);
  if (P.ground && g - p.y > -.7) p.y = lerp(p.y, g, damp(26, dt)); else { P.vy -= 23 * dt; p.y += P.vy * dt; P.ground = false; if (p.y <= g) { p.y = g; if (P.vy < -5) { burst(p, 8, 0xffffff, 2, .4); music.puff(.25, 600); } P.vy = 0; P.ground = true; } }
  peter.pose = P.ground ? 'walk' : 'jump'; peter.root.rotation.y = P.face;
  const sp = Math.hypot(p.x - ox, p.z - oz) / Math.max(dt, .001); peter.update(dt, sp);
  if (P.ground && sp > 3) { P.step = (P.step || 0) + sp * dt; if (P.step > 2.3) { P.step = 0; music.puff(.12, 1500, .09); burst(p, 2, 0xffffff, 1, .35); } }
}

// ---------- snowballs ----------
const balls = Array.from({ length: 8 }, () => { const m = mesh(new THREE.IcosahedronGeometry(.17, 1), C.snow); m.visible = false; m.v = new V3(); scene.add(m); return m; }); let bi = 0;
function throwBall() {
  if (afterThrow > 0) return; afterThrow = .35; peter.throwT = .3;
  const b = balls[bi++ % balls.length], from = new V3(pp0.x, pp0.y + 1.7, pp0.z), dir = new V3(Math.sin(P.face), 0, Math.cos(P.face)); let best = null, bs = .55;
  for (const c of [cat, wolf, grandfather, duck]) { if (!c.root.visible) continue; const d = new V3().subVectors(c.root.position, from), l = d.length(); d.y = 0; d.normalize(); const s = d.dot(dir); if (l < 26 && s > bs) { bs = s; best = c; } }
  b.position.copy(from); b.visible = true; b.life = 2.5;
  if (best) { const to = best.root.position.clone(); to.y += .8; const l = to.distanceTo(from), T = l / 24; if (best === cat && chap.dodges(l)) { to.x += 2.8; music.run('clarinet', 79, [0, 4], .06); } if (best === wolf && W.vel) to.addScaledVector(W.vel, T); b.v.subVectors(to, from).divideScalar(T); b.v.y += 7 * T; P.face = Math.atan2(b.v.x, b.v.z); } else b.v.set(dir.x * 20, 4.5, dir.z * 20);
  music.puff(.3, 2200, .12);
}
function updateBalls(dt) {
  afterThrow -= dt;
  for (const b of balls) {
    if (!b.visible) continue; b.v.y -= 14 * dt; b.position.addScaledVector(b.v, dt); b.life -= dt; let hit = b.life < 0 || b.position.y < heightAt(b.position.x, b.position.z);
    for (const [c, r] of [[wolf, 1.7], [cat, 1.1], [grandfather, 1.2], [duck, 1]]) if (!hit && c.root.visible && Math.hypot(b.position.x - c.root.position.x, b.position.y - c.root.position.y - .8, b.position.z - c.root.position.z) < r) { hit = true; onHit(c); }
    if (hit) { b.visible = false; burst(b.position, 12, 0xffffff, 3, .5); music.puff(.4, 800); }
  }
}
function onHit(c) {
  if (c === wolf && W.mode !== 'off') { W.stun = 3.4; wolf.pose = 'dizzy'; music.run('french_horn', 48, [6, 3, 0], .12, .5); }
  if (c === cat && G.phase === 'cat') return chap.shoo();
  if (c === grandfather && chap.N.on) return chap.wake();
  if (c === cat) { music.run('clarinet', 72, [12, 11, 9, 6, 3], .05); cat.flee = 3; if (!G.met.catHit) { G.met.catHit = 1; if (!talk.active) say([['Cat', 'My fur! I had only just arranged it!']]); } }
  if (c === grandfather) { music.call('Grandfather'); if (!talk.active) say([['Grandfather', G.phase === 'dusk' ? 'Not me, boy! The WOLF!' : 'Mmf… snowing indoors again…']]); }
  if (c === duck) { duck.flap = 1; setTimeout(() => duck.flap = 0, 900); music.call('Duck'); }
}

// ---------- golden notes ----------
function takeNotes(p, r, t) {
  for (const n of world.notes) {
    if (n.got || n.off) continue; const o = n.obj, d = Math.abs(o.position.z - p.z); o.visible = d < 190; if (!o.visible) continue;
    o.rotation.y = t * 2 + o.position.z; o.position.y = n.y + Math.sin(t * 2.4 + o.position.x) * .12;
    if (d < r && Math.hypot(o.position.x - p.x, (o.position.y - p.y - .8) * .7, o.position.z - p.z) < r) { n.got = true; o.visible = false; G.notes++; if (G.phase === 'sled') S.notes++; if (t - G.chimeT > 2) G.chimeN = 0; G.chimeT = t; music.chime(G.chimeN++); burst(o.position, 7, C.gold, 2.4, .6, 3); hud.count(G.notes); }
  }
}
function loseNotes(n) { const list = world.notes.filter(q => q.got && q.sled === (G.phase === 'sled')), k = Math.min(n, G.notes, G.phase === 'sled' ? S.notes : list.length); G.notes -= k; if (G.phase === 'sled') S.notes -= k; else list.slice(-k || list.length).forEach(q => { q.got = false; }); if (k) hud.count(G.notes); }

// ---------- the Great Hill ----------
function startSled() {
  G.phase = 'sled'; env.to = 'day'; talk.clear(); peter.rope.visible = true; hutRope.visible = false; W.mode = 'off'; wolf.root.visible = false;
  for (const n of world.notes) if (n.sled) { if (n.got) G.notes--; n.got = false; } G.notes = Math.max(0, G.notes); hud.count(G.notes);
  for (const o of world.obstacles) { o.down = 0; o.obj.visible = true; } for (const b of world.boosts) b.used = false;
  const x = PLACES.sled.x, z = -693; Object.assign(S, { v: 11, vx: 0, vy: 0, vz: 11, heading: 0, hit: 0, boost: 0, time: 0, notes: 0, still: 0, done: false, air: 0, lean: 0, wolf: 0, tilt: null }); sled.position.set(x, heightAt(x, z), z); S.y = sled.position.y; cam.yaw = 0; cam.pitch = .3;
  peter.pose = 'sit'; hud.show('#speed', true); hud.show('#track', true); music.layer('wolf', 0); music.play('sled'); hud.card('The Great Hill', input.touch ? 'Steer with the stick, tap Jump to hop' : 'Steer with A and D, hop with Space'); goal('The Great Hill', 'Follow Sasha, catch the golden notes, fly through the hoops', null);
}
const N = new V3(), F = new V3(), R = new V3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
function rideSled(dt) {
  const a = input.axis(), jump = input.hit('jump'), n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, p = sled.position; S.time += S.done ? 0 : dt; S.hit -= dt; S.boost -= dt;
  for (let i = 0; i < n; i++) {
    const e = .9, gx = (heightAt(p.x + e, p.z) - heightAt(p.x - e, p.z)) / (2 * e), gz = (heightAt(p.x, p.z + e) - heightAt(p.x, p.z - e)) / (2 * e), gr = heightAt(p.x, p.z), ground = p.y - gr < .16;
    let v = Math.hypot(S.vx, S.vz); const line = Math.atan(chuteSlope(p.z + 4));
    // steering, with a light pull towards the way the hill runs
    S.heading += -a.x * (ground ? 1.75 : .8) * h; S.heading += wrap(line - S.heading) * damp(Math.abs(a.x) > .1 ? .35 : 1.5, h); S.heading = line + clamp(wrap(S.heading - line), -1.05, 1.05);
    if (ground) {
      const s = 15.5 / (1 + gx * gx + gz * gz); S.vx -= gx * s * h; S.vz -= gz * s * h;
      const fx = Math.sin(S.heading), fz = Math.cos(S.heading); let f = S.vx * fx + S.vz * fz, l = S.vx * fz - S.vz * fx; l *= Math.exp(-4.2 * h);
      f -= f * Math.abs(f) * (a.y > .3 ? .0034 : .0046) * h; f -= Math.min(f, (a.y < -.3 ? 11 : .35) * h); if (S.boost > 0) f += 16 * h; if (p.z > -44) f -= f * 1.5 * h;
      S.vx = fx * f + fz * l; S.vz = fz * f - fx * l;
      const slope = gx * S.vx + gz * S.vz; if (S.vy < slope) S.vy = slope; if (jump && i === 0) { S.vy = Math.max(S.vy, slope) + 6.4; p.y += .17; music.run('pizzicato_strings', 62, [0, 7], .05); }
    }
    // the banks are there to help: nobody leaves the run
    const d = chuteD(p.x, p.z); if (Math.abs(d) > 11 && p.z < -52) { const k = (Math.abs(d) - 11) * 9 * h * Math.sign(d); S.vx -= k * Math.cos(line); S.vz += k * Math.sin(line); }
    S.vy -= 19 * h; p.x += S.vx * h; p.z += S.vz * h; p.y += S.vy * h; const g2 = heightAt(p.x, p.z);
    if (p.y <= g2) { if (S.air > .45) { burst(p, 26, 0xffffff, 5, .6); music.puff(.6, 500, .3); cam.shake = .25; } p.y = g2; S.air = 0; } else if (p.y - g2 > .2) S.air += h;
    v = Math.hypot(S.vx, S.vz); S.v = v;
  }
  if (S.v < 2 && !S.done) { S.still += dt; if (S.still > .6) { const q = Math.atan(chuteSlope(p.z)); S.heading = q; S.vx = Math.sin(q) * 7; S.vz = Math.cos(q) * 7; S.still = 0; } } else S.still = 0;
  for (const o of world.obstacles) { if (o.down || S.hit > 0) continue; if (Math.hypot(o.x - p.x, o.z - p.z) < o.r + .75 && p.y - heightAt(o.x, o.z) < (o.kind === 'snowman' ? 2.6 : 1.25)) { S.hit = 1.3; cam.shake = .5; music.bump(); loseNotes(3); if (o.kind === 'snowman') { o.down = 1; o.obj.visible = false; burst(o.obj.position, 50, 0xffffff, 6, 1); S.vx *= .62; S.vz *= .62; } else { S.vx *= .35; S.vz *= .35; S.vy = 4; p.y += .2; burst(p, 20, 0xffffff, 4, .7); o.down = 1; setTimeout(() => o.down = 0, 1500); } } }
  for (const b of world.boosts) if (!b.used && Math.hypot(b.x - p.x, b.z - p.z) < 2.6) { b.used = true; S.boost = .8; music.run('flute', 74, [0, 4, 7, 12, 16], .045); burst(p, 24, C.gold, 4, .7, 3); }
  // draw
  const e = .9, ground = p.y - heightAt(p.x, p.z) < .3; if (ground) N.set((heightAt(p.x - e, p.z) - heightAt(p.x + e, p.z)) / (2 * e), 1, (heightAt(p.x, p.z - e) - heightAt(p.x, p.z + e)) / (2 * e)).normalize(); else N.lerp(up, damp(1.5, dt)).normalize();
  S.tilt ? S.tilt.lerp(N, damp(12, dt)).normalize() : S.tilt = N.clone(); S.lean = lerp(S.lean, a.x * .24, damp(7, dt)); const spin = S.hit > .5 ? Math.sin((1.3 - S.hit) / .8 * Math.PI) * .9 : 0;
  F.set(Math.sin(S.heading + spin), 0, Math.cos(S.heading + spin)); R.crossVectors(S.tilt, F).normalize(); F.crossVectors(R, S.tilt); M.makeBasis(R, S.tilt, F); sled.quaternion.setFromRotationMatrix(M).multiply(Q.setFromAxisAngle(new V3(0, 0, 1), S.lean));
  pp0.copy(p).addScaledVector(S.tilt, .32); peter.root.quaternion.copy(sled.quaternion); peter.wind = S.v * .5; peter.pose = 'sit'; peter.update(dt, 0); if (S.air > .4) { peter.armL.rotation.x = peter.armR.rotation.x = -2.8; }
  if (ground && S.v > 7 && Math.random() < dt * 50) burst(new V3(p.x - F.x, p.y, p.z - F.z), 1 + Math.abs(a.x) * 3, 0xffffff, 1.5 + Math.abs(a.x) * 2, .5);
  music.slide(S.v, ground); hud.sled(S.v * 3.2, (p.z + 693) / 640);
  // Sasha leads the way
  const bz = Math.min(p.z + 15 + S.v * .25, -40), bp = chutePoint(bz, 2.5 * Math.sin(bz / 20)); fly(new V3(bp.x, heightAt(bp.x, bp.z) + 3.4, bp.z), dt, 9);
  // a grey shape between the trees
  if (p.z > -345 && p.z < -92) { if (!S.wolf) { S.wolf = 1; wolf.root.visible = true; music.layer('wolf', 1); music.howl(); say([['Sasha', 'Peter! Something is running in the trees!']]); } const wz = p.z + 13, side = chutePoint(wz, 14.5); at(wolf, side.x, side.z, Math.atan(chuteSlope(wz))); wolf.update(dt, 13); if (Math.random() < dt * 16) burst(wolf.root.position, 2, 0xffffff, 2, .5); }
  else if (S.wolf === 1 && p.z >= -92) { S.wolf = 2; wolf.root.visible = false; music.layer('wolf', 0); }
  if (p.z > -50 && !S.done) { S.done = true; music.run('trumpet', 62, [0, 4, 7, 12], .13); for (let i = 0; i < 4; i++) burst(new V3(p.x + rand(-5, 5), p.y + 3, p.z + 4), 30, [C.gold, C.red, C.snow][i % 3], 6, 1.4, 6); S.wait = 2.2; }
  if (S.done && (S.wait -= dt) < 0 && !modal.open) finishSled();
}
function finishSled() {
  music.slide(0, false); G.bestRun = Math.max(G.bestRun, S.notes); const share = S.notes / sledNotes, medal = share > .8 ? 'Gold' : share > .5 ? 'Silver' : 'Bronze', s = S.time.toFixed(1), free = G.free;
  modal.show({ title: 'What a ride!', html: `<p>${medal === 'Gold' ? 'Sasha is very nearly speechless.' : medal === 'Silver' ? 'The whole string section is on its feet.' : 'You made it down in one piece, and so did the sled.'}</p><div class="stats"><div><b>${S.notes}/${sledNotes}</b>golden notes</div><div><b>${s} s</b>down the hill</div><div><b>${medal}</b>sleigh bell</div></div>`, buttons: [[free ? 'Back to the valley' : 'Go on', () => free ? roam() : startIce()], ['Ride again', () => start('sled')]] });
}

// ---------- the wolf comes ----------
function startDusk(fromIce) {
  G.phase = 'dusk'; env.to = 'dusk'; for (const id of ['#speed', '#track']) hud.show(id, false); peter.pose = 'walk'; peter.root.rotation.set(0, 0, 0); peter.wind = undefined; peter.rope.visible = true; hutRope.visible = false; gate(true);
  chap.stop(); world.ice.show(true); P.stun = 0; if (!fromIce) { at(peter, -30, -20, 1.2); P.face = cam.yaw = 1.2; P.vx = P.vz = 0; } sled.position.set(-34, heightAt(-34, -23), -23); sled.rotation.set(0, .9, 0); sled.visible = true;
  wolf.root.visible = true; wolf.pose = 'walk'; W.mode = 'prowl'; W.stun = 0; W.ang = 0; if (fromIce) { at(wolf, 60, -26, -1.5); W.face = -1.5; } else at(wolf, treePos.x, treePos.z - 10, 0); at(grandfather, 4, 25.5, Math.PI); grandfather.pose = 'walk';
  G.met.treed = 1; chap.treeCat(); chap.hideDuck(); for (const h of hunters) h.root.visible = false;
  music.play('wolf'); music.howl(); hud.card('The Wolf Comes', fromIce ? 'Wet, cross, and circling the tree' : 'Something is out of the forest'); goal('The Wolf Comes', 'Get past the wolf and climb the big tree', { ...PLACES.tree, up: 14 });
  say([['Sasha', fromIce ? 'He’s circling the tree. If we could only get above him…' : 'The wolf is out! He’s circling the big tree, and the cat is stuck at the top!'], ['Cat', 'I am not stuck. I am supervising. Do hurry, though.'], ['Peter', 'We’ve got a rope. And we’ve got snowballs. Come on, Sasha!']]);
}
function wolfAI(dt) {
  const w = wolf.root.position, p = pp0, ox = w.x, oz = w.z; let speed = 0, tx, tz;
  if (W.stun > 0) { W.stun -= dt; wolf.pose = 'dizzy'; if (Math.random() < dt * 9) burst(new V3(w.x, w.y + 2.5, w.z), 1, C.gold, 1.4, .7, 0); if (W.stun <= 0) wolf.pose = 'walk'; }
  else {
    const d = Math.hypot(p.x - w.x, p.z - w.z), home = Math.hypot(p.x - treePos.x, p.z - treePos.z), chase = d < 15 && home < 27 && P.stun <= 0 && P.safe <= 0;
    if (chase) { if (W.mode !== 'chase') { W.mode = 'chase'; music.run('french_horn', 48, [0, 1, 6], .12, .8); } tx = p.x; tz = p.z; speed = 7; }
    else { W.mode = 'prowl'; const a = Math.atan2(w.x - treePos.x, w.z - treePos.z) + .45; tx = treePos.x + Math.sin(a) * 9.5; tz = treePos.z + Math.cos(a) * 9.5; speed = Math.hypot(w.x - treePos.x, w.z - treePos.z) > 14 ? 9 : 4; }
    W.face += clamp(wrap(Math.atan2(tx - w.x, tz - w.z) - W.face), -3.6 * dt, 3.6 * dt); w.x += Math.sin(W.face) * speed * dt; w.z += Math.cos(W.face) * speed * dt; world.collide(w, .9);
    if (chase && d < 1.9) { P.stun = 1.3; P.safe = 3.2; G.tumbles++; const k = 9 / Math.max(.1, d); P.vx = (p.x - w.x) * k; P.vz = (p.z - w.z) * k; loseNotes(2); burst(p, 34, 0xffffff, 5, .8); music.bump(); cam.shake = .4; if (!talk.active) say([['Sasha', ['Up you get! A snowball makes him dizzy. Press F!', 'Throw first, then run for the trunk!', 'He turns slowly. Go round him!'][(G.tumbles - 1) % 3]]]); }
  }
  w.y = heightAt(w.x, w.z); wolf.root.rotation.set(0, W.face, 0); W.vel = new V3((w.x - ox) / Math.max(dt, .001), 0, (w.z - oz) / Math.max(dt, .001)); wolf.update(dt, speed);
}

// ---------- catching the wolf ----------
const ROUNDS = [{ v: .98, half: .42, text: 'Drop the loop over his tail' }, { v: 1.22, half: .36, text: 'Pull the loop snug' }, { v: 1.46, half: .32, text: 'Throw the rope round the branch' }];
function startCapture() {
  G.phase = 'capture'; env.to = 'night'; talk.clear(); hud.prompt(''); peter.rope.visible = false; hutRope.visible = false; gate(true); W.mode = 'circle'; W.stun = 0; wolf.root.visible = true; wolf.pose = 'walk'; sled.visible = true; if (sled.position.z < -60) { sled.position.set(-34, heightAt(-34, -23), -23); sled.rotation.set(0, .9, 0); }
  world.ice.show(true); Object.assign(K, { round: 0, theta: Math.PI * .8, misses: 0, help: 3, slow: 0, cool: 1.5, hoist: 0, drop: 0, won: false }); G.time = 0; pp0.copy(seat); pp0.y += .3; peter.root.rotation.set(0, Math.PI, 0); peter.pose = 'sit'; P.vx = P.vz = 0; P.stun = 0;
  at(grandfather, 14, 24.6, 2.2); G.met.treed = 1; chap.treeCat(); chap.hideDuck();
  for (const h of hunters) h.root.visible = false; hud.show('#dial', true); music.layer('tie1', 0); music.layer('tie2', 0); music.play('capture'); hud.card('Catching the Wolf', input.touch ? 'Tap Jump when his tail crosses the gold' : 'Press Space when his tail crosses the gold'); goal('Catching the Wolf', ROUNDS[0].text, null);
  say([['Peter', 'Sasha, fly round his nose. Keep him running!'], ['Sasha', input.touch ? 'If he’s too quick, tap Throw and I’ll make him dizzy!' : 'If he’s too quick, press F and I’ll make him dizzy!']]);
}
const wolfAt = th => new V3(treePos.x + Math.sin(th) * RW, 0, treePos.z - Math.cos(th) * RW);
function capture(dt) {
  const r = ROUNDS[Math.min(K.round, 2)], half = Math.min(.75, r.half + K.misses * .035), press = input.hit('jump') || input.hit('click') || (!talk.active && input.hit('act')); K.cool -= dt; K.slow -= dt;
  peter.update(dt, 0); peter.armL.rotation.x = peter.armR.rotation.x = -.7 - (K.drop > 0 ? 1 : 0);
  if (K.won) return;
  if (K.round < 3) {
    if ((input.hit('throw') || input.hit('bird')) && K.help > 0 && K.slow <= 0) { K.help--; K.slow = 3.6; music.call('Sasha'); }
    // he changes pace, so listen and watch rather than count
    const pace = r.v * (1 + (K.round ? .22 : .08) * Math.sin(G.t * 1.1 + K.round)) * (K.slow > 0 ? .52 : 1); K.theta += pace * dt; const w = wolfAt(K.theta), tail = wrap(K.theta - .42);
    at(wolf, w.x, w.z, Math.PI / 2 - K.theta); wolf.pose = K.slow > 0 ? 'dizzy' : 'walk'; wolf.update(dt, pace * RW); K.drop -= dt;
    const inZone = Math.abs(tail) < half; spot.visible = true; const s0 = wolfAt(0); spot.position.set(s0.x, heightAt(s0.x, s0.z) + .09, s0.z); spot.scale.setScalar((1 + half) * (inZone ? 1.18 : 1)); spot.material.color.set(inZone ? 0xffffff : C.gold);
    if (press && K.cool <= 0) {
      K.cool = .75; K.drop = .4; music.puff(.3, 1800);
      if (inZone) { K.round++; K.misses = Math.max(0, K.misses - 1); music.run('trumpet', 60, [0, 3, 7, 12], .08, .5); burst(new V3(s0.x, treePos.y + 1.2, s0.z), 30, C.gold, 4, .9, 4); if (K.round < 3) { goal('Catching the Wolf', ROUNDS[K.round].text, null); music.layer('tie' + K.round, 1); say([K.round === 1 ? ['Peter', 'It’s round his tail! Now I need to pull it tight.'] : ['Cat', 'Competent work. Once more, please.']]); } else { K.theta = wrap(K.theta); goal('Catching the Wolf', 'Pull! Pull as fast as you can!', null); hud.show('#dial', false); hud.show('#hoist', true); spot.visible = false; say([['Sasha', 'Pull, Peter, pull!']]); } }
      else { K.misses++; G.misses++; music.run('bassoon', 48, [3, 0], .14); if (!talk.active) say([K.misses % 2 ? ['Wolf', 'Grrrr!'] : ['Sasha', tail < 0 ? 'A little later!' : 'A little sooner!']]); }
    }
    const loopY = K.round ? 0 : treePos.y + (K.drop > 0 ? .7 : 2.9); loop.visible = K.round === 0; if (loop.visible) { loop.position.set(s0.x, lerp(loop.position.y || loopY, loopY, damp(16, dt)), s0.z); stretch(ropes[0], tip, loop.position); } else stretch(ropes[0], tip, tailPos());
    stretch(ropes[1], new V3(seat.x, seat.y + .9, seat.z - .25), tip);
    hud.dial(tail, half, K.help > 0 ? `${input.touch ? 'Throw' : 'F'}: Sasha helps (${K.help})` : 'Sasha needs a rest');
  } else {
    if (press) { K.hoist = Math.min(1, K.hoist + .085); music.run('pizzicato_strings', 48 + Math.round(K.hoist * 24), [0], .05); peter.throwT = .15; } if (K.hoist < 1) K.hoist = Math.max(0, K.hoist - dt * .12); hud.hoist(K.hoist);
    const w = wolf.root.position, s0 = wolfAt(0), k = damp(3, dt); w.x = lerp(w.x, s0.x, k); w.z = lerp(w.z, s0.z + .6, k); w.y = heightAt(w.x, w.z) + K.hoist * .9; wolf.root.rotation.y += wrap(Math.PI - wolf.root.rotation.y) * k; wolf.pose = 'caught'; wolf.wriggle = 1.6 - K.hoist; wolf.update(dt, 0); stretch(ropes[0], tip, tailPos()); stretch(ropes[1], new V3(seat.x, seat.y + .9, seat.z - .25), tip);
    if (K.hoist >= 1) { K.won = true; hud.show('#hoist', false); music.layer('tie2', 1); music.run('trumpet', 60, [0, 4, 7, 12, 16], .1); for (let i = 0; i < 5; i++) burst(new V3(s0.x + rand(-3, 3), treePos.y + 4, s0.z + rand(-3, 3)), 28, [C.gold, C.red, C.snow][i % 3], 6, 1.6, 5); startHunters(); }
  }
}
function tailPos() { wolf.root.updateWorldMatrix(true, true); return wolf.tail.localToWorld(new V3(0, 0, -.75)); }

// ---------- the hunters and the parade ----------
function startHunters() {
  G.phase = 'hunters'; env.to = 'gold'; music.play('parade'); hud.card('Caught!', 'Peter and Sasha have caught the wolf'); goal('The Hunters', 'The hunters are coming out of the forest', null);
  hunters.forEach((h, i) => { h.root.visible = true; at(h, 24 + i * 5, -44 - i * 3, 0); h.pose = 'walk'; }); G.arrive = 0;
  say([['Wolf', '…Let us never speak of this.'], ['Hunters', 'Halt! We’ve tracked that wolf for three days!'], ['Peter', 'You can stop. Sasha and I have already caught him. Nobody needs to hurt him.'], ['Hunters', 'Caught? By a boy and a bird?'], ['Grandfather', 'By MY grandson! I always said he should go out more.']], () => modal.show({ title: 'Where should the wolf go?', html: '<p>He’s wet, embarrassed, and rather thin. Everybody looks at Peter.</p>', buttons: [...(chap.allClues() ? [['Give him back his horn', giveHorn]] : []), ['Lead him to the zoo', () => startParade('zoo')], ['Walk him home to the deep forest', () => startParade('home')]] }));
}
/** The hidden ending: Peter has found every clue and knows why the wolf really came. */
function giveHorn() {
  wolf.horn.visible = true; burst(wolf.root.position, 40, C.gold, 5, 1.4, 4); music.run('french_horn', 55, [0, 4, 7, 12], .3, .8);
  say([['Peter', 'This is yours, isn’t it? You left it in the hollow log.'], ['Wolf', '…I only wanted to hear the music. When I come closer, everybody screams.'], ['Hunters', 'Second horn, are you? We’ve been short of a second horn for YEARS.'], ['Grandfather', 'Hrrmph. Rehearsal is on Thursdays. Wipe your paws.']], () => startParade('band'));
}
function startParade(ending) {
  G.phase = 'parade'; G.ending = ending; G.free = true; talk.clear(); const path = [[30, -9], [20, -14], [8, -10], [1, 3], [-8, 12], [-20, 8], [-30, -6], [-28, -22], [-12, -30], [6, -24], [22, -26], [40, -28], [52, -36]].map(([x, z]) => new V3(x, 0, z)); parade = { c: new THREE.CatmullRomCurve3(path), s: 24, t: 0 }; parade.len = parade.c.getLength(); parade.list = [[peter, 0], [wolf, 4.2], [hunters[0], 8], [hunters[1], 10.2], [hunters[2], 12.4], [grandfather, 15], [cat, 17.6], [duck, 19.6]];
  if (ending === 'band') music.layer('horn', 1); for (const [c] of parade.list) { c.pose = 'walk'; c.root.visible = true; c.root.rotation.set(0, 0, 0); } ropes[1].visible = loop.visible = spot.visible = false; peter.rope.visible = false; music.play('parade'); hud.card('The Grand Parade', { zoo: 'All the way to the zoo', home: 'All the way home', band: 'With Mr Wolf on second horn' }[ending]); goal('The Grand Parade', 'The full orchestra is playing for you', null);
  say([['Duck', 'I was carried across the ice, you know. Very bravely, on my part.'], ['Cat', 'I supervised.'], ['Sasha', 'And I flew round his nose! Me!'], ['Grandfather', 'All very well. But what if Peter had not caught the wolf? What then?'], { zoo: ['Wolf', 'They say the zoo has a warm den. And supper. Hm.'], home: ['Wolf', 'Home… You are a strange boy. Thank you.'], band: ['Wolf', 'Shh. This is my bit.'] }[ending]]);
}
function runParade(dt) {
  parade.t += dt; parade.s += 3.5 * dt; for (const [c, off] of parade.list) { const u = clamp((parade.s - off) / parade.len, 0, 1), q = parade.c.getPointAt(u), g = parade.c.getTangentAt(u); at(c, q.x, q.z, Math.atan2(g.x, g.z)); c.update(dt, u < 1 ? 3.5 : 0); }
  if (G.ending === 'band') ropes[0].visible = false; else stretch(ropes[0], new V3(pp0.x, pp0.y + 1.1, pp0.z), wolf.head.getWorldPosition(new V3()).add(new V3(0, -.4, 0))); fly(new V3(pp0.x + Math.sin(G.t * 2) * 2, pp0.y + 3.2, pp0.z + Math.cos(G.t * 2) * 2), dt, 5); if (Math.random() < dt * 5) burst(new V3(pp0.x + rand(-9, 9), pp0.y + 7, pp0.z + rand(-9, 9)), 5, [C.gold, C.red, 0xffffff, 0x2f8f86][Math.random() * 4 | 0], 1.5, 2.2, 2);
  hud.prompt(parade.t > 6 && !talk.active ? 'Skip the parade' : ''); if (parade.s >= parade.len || (parade.t > 6 && !talk.active && input.hit('act'))) finale();
}
function finale() {
  G.phase = 'end'; talk.clear(); hud.prompt(''); ropes[0].visible = false; music.run('trumpet', 67, [0, 4, 7, 12], .14);
  modal.show({ title: 'Bravo, Peter!', html: `<p>${{ zoo: 'The wolf has a warm den and regular suppers, and on Sundays he can hear the band.', home: 'The wolf trotted into the trees and looked back once. Some nights you can hear him, a long way off, quite in tune.', band: 'The wolf never missed a rehearsal. He sits at the back, beside the drums, and nobody screams at all. You found the hidden ending!' }[G.ending]}</p>${G.ending === 'band' ? '' : `<p>You found ${G.clues.size} of 5 wolf clues. ${chap.allClues() ? 'You know what he really wanted…' : 'Find them all, and his story ends another way.'}</p>`}<div class="stats"><div><b>${G.notes}/${world.notes.length}</b>golden notes</div><div><b>${G.bestRun}/${sledNotes}</b>best sled run</div><div><b>${G.misses + G.tumbles}</b>bumps and misses</div></div>`, buttons: [['Keep exploring', roam], ['Play again', newGame]] });
}
function roam() {
  G.met.treed = 0; chap.trail(true); start('meadow'); G.phase = 'free'; G.free = true; env.to = 'gold'; at(peter, 0, 10, Math.PI); P.face = cam.yaw = Math.PI; grandfather.pose = 'walk'; for (const l of ['bird', 'duck', 'cat', 'grandfather']) music.layer(l, 1); goal('The Valley', 'Find every golden note, or ride the hill again', PLACES.towBottom); camSnap();
}
function newGame() { Object.assign(G, { notes: 0, misses: 0, tumbles: 0, met: {}, ending: null, free: false, bestRun: 0 }); for (const n of world.notes) { n.got = false; if (n.trail) { n.off = true; n.obj.visible = false; } } hud.count(0); start('garden'); }

// ---------- everyone else ----------
function fly(to, dt, k = 3) { const b = bird.root.position, ox = b.x, oz = b.z; b.lerp(to, damp(k, dt)); b.y += Math.sin(G.t * 5) * .012; const dx = b.x - ox, dz = b.z - oz; if (Math.hypot(dx, dz) > .004) bird.root.rotation.y += wrap(Math.atan2(dx, dz) - bird.root.rotation.y) * damp(8, dt); bird.update(dt, 5); }
function others(dt) {
  const t = G.t, ph = G.phase;
  if (ph !== 'parade') {
    const treed = G.met.treed;
    if (grandfather.pose === 'sit') { grandfather.root.position.y = heightAt(4.2, 25.2) - .1; grandfather.update(dt * .5, 0); const awake = chap.N.on && !chap.N.snore; grandfather.head.rotation.x = lerp(grandfather.head.rotation.x, awake ? -.2 : .45 + Math.sin(t * 1.4) * .08, damp(10, dt)); grandfather.head.rotation.y = awake ? Math.sin(t * 5) * .5 : 0; } else { grandfather.head.rotation.x = grandfather.head.rotation.y = 0; grandfather.update(dt, 0); if (ph === 'garden' || ph === 'free') { const g = grandfather.root; g.rotation.y += wrap(Math.atan2(pp0.x - g.position.x, pp0.z - g.position.z) - g.rotation.y) * damp(4, dt); } }
    if (ph === 'dusk' || ph === 'capture' || ph === 'hunters') { cat.update(dt, 0); duck.update(dt, 0); }
    else if (ph === 'ice') cat.update(dt, 0);
    else {
      const a = t * .16, d = duck.root; d.position.set(PLACES.pond.x + Math.sin(a) * 5, world.waterY - .14 + Math.sin(t * 2) * .03, PLACES.pond.z + Math.cos(a) * 5); d.rotation.set(0, a + Math.PI / 2, 0); duck.update(dt, .4);
      if (treed) cat.update(dt, 0); else if (ph !== 'cat') {
      const c = cat.root, dx = c.position.x - pp0.x, dz = c.position.z - pp0.z, dd = Math.hypot(dx, dz); cat.flee = Math.max(0, (cat.flee || 0) - dt); let v = 0, dir;
      if (dd < 4.5 || cat.flee > 0) { v = 9; dir = Math.atan2(dx, dz) + Math.sin(t * 3) * .5; if (c.position.z < -30 || Math.abs(c.position.x) > 48 || c.position.z > 19) dir = Math.atan2(-6 - c.position.x, -4 - c.position.z); } else if (Math.hypot(c.position.x + 8, c.position.z + 2) > 17) { v = 3; dir = Math.atan2(-8 - c.position.x, -2 - c.position.z); } else if (Math.sin(t * .4) > .1) { v = 1.8; dir = c.rotation.y + Math.sin(t * .7) * .6 * dt * 4; }
      cat.pose = v ? 'walk' : 'sit'; if (v) { c.rotation.y += wrap(dir - c.rotation.y) * damp(6, dt); c.position.x += Math.sin(c.rotation.y) * v * dt; c.position.z += Math.cos(c.rotation.y) * v * dt; world.collide(c.position, .4); } c.position.y = heightAt(c.position.x, c.position.z); cat.update(dt, v);
      }
    }
  }
  if (ph === 'hunters') hunters.forEach((h, i) => { const tx = 25 + i * 4.6, tz = -10 - (i % 2) * 1.5, g = h.root.position, d = Math.hypot(tx - g.x, tz - g.z), v = d > .3 ? 5 : 0; if (v) at(h, g.x + (tx - g.x) / d * v * dt, g.z + (tz - g.z) / d * v * dt, Math.atan2(tx - g.x, tz - g.z)); else h.root.rotation.y += wrap(0 - h.root.rotation.y) * damp(5, dt); h.update(dt, v); });
  if (ph === 'hunters') { peter.pose = 'sit'; peter.update(dt, 0); wolf.wriggle = .3; wolf.update(dt, 0); stretch(ropes[0], tip, tailPos()); }
  if (['garden', 'meadow', 'top', 'free', 'tow', 'title', 'dusk', 'ice'].includes(ph)) { const side = P.face + 1.15 + Math.sin(t * .5) * .4; fly(ph === 'title' ? new V3(Math.sin(t * .5) * 7, 6 + Math.sin(t), 28 + Math.cos(t * .5) * 6) : new V3(pp0.x + Math.sin(side) * 1.9, pp0.y + 2.7 + Math.sin(t * 2.2) * .2, pp0.z + Math.cos(side) * 1.9), dt, 4); }
  if (ph === 'capture' || ph === 'hunters') { const w = wolf.root.position, f = wolf.root.rotation.y, near = K.slow > 0 ? 1.7 : 2.8; fly(new V3(w.x + Math.sin(f) * near + Math.sin(t * 7) * .8, w.y + 2.2 + Math.sin(t * 5) * .4, w.z + Math.cos(f) * near + Math.cos(t * 7) * .8), dt, 7); }
  const g = world.gate; g.open = lerp(g.open, g.want || 0, damp(4, dt)); g.obj.rotation.y = g.open * 1.75;
}

// ---------- camera ----------
const camTo = new V3(), lookTo = new V3();
function camSnap() { aimCamera(1); cam.pos.copy(camTo); cam.look.copy(lookTo); }
function aimCamera(dt) {
  const ph = G.phase; let k = 7, fov = 58;
  if (ph === 'title') { const a = Math.sin(G.t * .07) * .3 + 2.75; camTo.set(Math.sin(a) * 22, 6.5, 47 + Math.cos(a) * 25); lookTo.set(innerWidth > innerHeight ? 7.5 : 1, 4.6, 52); }
  else if (ph === 'sled') { cam.yaw += wrap(Math.atan2(S.vx, S.vz || .01) - cam.yaw) * damp(4.5, dt); const p = sled.position, sp = S.v || 0; camTo.set(p.x - Math.sin(cam.yaw) * 7.6, p.y + 4, p.z - Math.cos(cam.yaw) * 7.6); lookTo.set(p.x + Math.sin(cam.yaw) * 7, p.y + .4, p.z + Math.cos(cam.yaw) * 7); camTo.y = Math.max(camTo.y, heightAt(camTo.x, camTo.z) + 2); k = 14; fov = calm ? 62 : 60 + sp * .62 + (S.boost > 0 ? 7 : 0); }
  else if (ph === 'capture' || ph === 'hunters') { const w = wolf.root.position; camTo.set(treePos.x + 10.5, treePos.y + 8.8, treePos.z - 18); lookTo.set(lerp(treePos.x, w.x, .18) + .5, treePos.y + 3, lerp(treePos.z - 3, w.z, .18)); if (ph === 'hunters') { camTo.set(treePos.x + 12, treePos.y + 5, treePos.z - 23); lookTo.set(treePos.x - 1, treePos.y + 3, treePos.z - 7); } k = 2.4; fov = innerWidth < innerHeight ? 80 : 56; }
  else if (ph === 'parade' || ph === 'end') { const c = parade ? parade.c.getPointAt(clamp((parade.s - 9) / parade.len, 0, 1)) : pp0, a = G.t * .13; camTo.set(c.x + Math.sin(a) * 17, heightAt(c.x, c.z) + 6.5, c.z + Math.cos(a) * 17); lookTo.set(c.x, heightAt(c.x, c.z) + 1.4, c.z); camTo.y = Math.max(camTo.y, heightAt(camTo.x, camTo.z) + 2); k = 2.5; }
  else {
    cam.yaw -= input.lookX * .0052; cam.pitch = clamp(cam.pitch + input.lookY * .004, -.12, 1.15); const p = pp0, chat = G.phase === 'tow' ? 10 : 7.6; let d = chat; const cy = Math.cos(cam.pitch), sy = Math.sin(cam.pitch), b = world.boxes[0];
    for (let s = 1; s <= chat; s += .4) { const x = p.x - Math.sin(cam.yaw) * cy * s, z = p.z - Math.cos(cam.yaw) * cy * s; if (x > b.x0 - .5 && x < b.x1 + .5 && z > b.z0 - .7 && z < b.z1 + .7) { d = Math.max(1.6, s - .4); break; } }
    camTo.set(p.x - Math.sin(cam.yaw) * cy * d, p.y + 1.9 + sy * d, p.z - Math.cos(cam.yaw) * cy * d); camTo.y = Math.max(camTo.y, heightAt(camTo.x, camTo.z) + .7); lookTo.set(p.x, p.y + 1.75, p.z); k = 10;
  }
  input.lookX = input.lookY = 0; cam.pos.lerp(camTo, damp(k, dt)); cam.look.lerp(lookTo, damp(k * 1.4, dt)); cam.fov = lerp(cam.fov, fov, damp(3, dt)); cam.shake = Math.max(0, cam.shake - dt);
  camera.position.copy(cam.pos); if (cam.shake && !calm) camera.position.add(new V3(rand(-1, 1), rand(-1, 1), 0).multiplyScalar(cam.shake * .5)); camera.lookAt(cam.look); if (camera.fov !== cam.fov) { camera.fov = cam.fov; camera.updateProjectionMatrix(); }
}
const proj = new V3();
function pointer() {
  const show = goalAt && WALK.includes(G.phase); marker.visible = !!show; if (!show) return hud.arrow(0, 0, 0, 0, false);
  marker.position.copy(goalAt); marker.position.y += Math.sin(G.t * 3) * .25; marker.rotation.y = G.t * 2; const d = Math.hypot(goalAt.x - pp0.x, goalAt.z - pp0.z); marker.scale.setScalar(clamp(d / 16, 1, 5));
  proj.copy(goalAt).project(camera); const behind = proj.z > 1, w = innerWidth / 2, h = innerHeight / 2; let x = proj.x * w, y = -proj.y * h; if (behind) { x = -x; y = Math.abs(y) + h; } const mx = w - 46, my = h - 120, off = behind || Math.abs(x) > mx || Math.abs(y) > my;
  if (off) { const s = Math.min(mx / Math.abs(x || 1), my / Math.abs(y || 1)); x *= s; y *= s; } hud.arrow(w + x, h + y - (off ? 0 : 44), off ? Math.atan2(x, -y) : Math.PI, d, d > 9);
}

// ---------- main loop ----------
function step(dt) {
  G.t += dt; talk.update(dt); const ph = G.phase;
  for (const f of world.anim) f(G.t);
  if (talk.active && ph !== 'capture' && input.hit('act')) talk.next();
  if (WALK.includes(ph)) {
    walk(dt); chap.update(dt); if ((input.hit('throw') | input.hit('click')) && P.stun <= 0) throwBall(); input.hit('bird');
    const u = !talk.active && USE.find(o => o.when() && Math.hypot(pp0.x - o.x, pp0.z - o.z) < o.r); hud.prompt(u ? u.label : ''); if (u && input.hit('act')) { hud.prompt(''); u.go(); }
    if (ph === 'meadow' && G.phase === 'meadow' && !G.met.treed && !talk.active && Math.hypot(pp0.x - PERCHES[0].x, pp0.z - PERCHES[0].z) < 13) chap.startCat();
    if (ph === 'meadow' && !talk.active) for (const c of CHATS) if (!G.met[c.id] && pp0.distanceTo(c.pos()) < c.r) { G.met[c.id] = 1; say(c.lines, c.then); break; }
    if (ph === 'dusk' && G.phase === 'dusk') wolfAI(dt);
    if (G.phase !== 'sled' && G.phase !== 'capture') takeNotes(pp0, 1.7, G.t);
  } else if (ph === 'tow') {
    tow += dt / 17; const q = world.towPos(Math.min(1, tow)); pp0.copy(q); P.face = Math.PI; peter.root.rotation.set(0, Math.PI, 0); peter.pose = 'walk'; peter.update(dt, 0); peter.armL.rotation.x = peter.armR.rotation.x = -3; if (performance.now() - input.lastLook > 2500) cam.yaw += wrap(Math.PI + Math.sin(G.t * .3) * .9 - cam.yaw) * damp(1, dt); if (Math.random() < dt * 14) burst(pp0, 1, 0xffffff, 1.4, .5);
    hud.prompt(!talk.active && tow > .1 && tow < .9 ? 'Skip to the top' : ''); if (!talk.active && tow > .1 && input.hit('act')) tow = 1; if (tow >= 1) { hud.prompt(''); start('top'); }
  } else if (ph === 'sled') { rideSled(dt); if (G.phase === 'sled') takeNotes(sled.position, 2.1, G.t); }
  else if (ph === 'capture') { capture(dt); G.time += dt; } else if (ph === 'parade') runParade(dt); else if (ph === 'title') { peter.update(dt, 0); peter.head.rotation.y = Math.sin(G.t * .6) * .4; }
  updateBalls(dt); others(dt); aimCamera(dt); updateEnv(dt); updateParticles(dt, G.t); pointer();
  const f = G.phase === 'title' ? lookTo : G.phase === 'sled' ? sled.position : G.phase === 'capture' ? treePos : pp0; sun.target.position.copy(f); sun.position.copy(f).addScaledVector(env.dir.clone().normalize(), 95); sky.position.copy(camera.position);
}
function resize() { renderer.setPixelRatio(quality); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); } addEventListener('resize', resize); resize();
let last = 0, slow = 0, manual = false;
function frame(now) {
  requestAnimationFrame(frame); if (manual) return; const raw = (now - last) / 1000; last = now; const dt = clamp(raw, .001, .05); pollPad(pause);
  if (raw < .2) { slow = lerp(slow, raw, .02); if (slow > 1 / 38 && quality > .75) { quality -= .25; slow = 1 / 60; resize(); } }
  if (!modal.open) step(dt); renderer.render(scene, camera);
}

// ---------- menus ----------
const KEYS = '<dl><dt><kbd>W A S D</kbd></dt><dd>walk and steer (arrow keys work too)</dd><dt><kbd>Space</kbd></dt><dd>jump, hop, drop the rope</dd><dt><kbd>E</kbd></dt><dd>talk, use, next line</dd><dt><kbd>F</kbd></dt><dd>throw a snowball, or call Sasha from the tree</dd><dt>Drag</dt><dd>look around. A gamepad works as well.</dd></dl>';
function pause() {
  if (modal.open || G.phase === 'title') return; music.slide(0, false);
  const m = modal.show({ title: 'Intermission', onEscape: () => { }, html: `<div class="two"><div>${KEYS}</div><div>${chap.notebook()}</div><div><h3>Sound</h3><label>Orchestra<input id="vm" type="range" min="0" max="100" value="${music.volume * 100}"></label><label>Effects<input id="vs" type="range" min="0" max="100" value="${music.sfxVolume * 100}"></label></div><div><h3>Jump to</h3><div class="btns" id="jump" style="margin-top:0"></div></div></div><p class="small" style="margin:16px 0 0">Original score and story adaptation. Instruments: FluidR3 GM by Frank Wen (CC BY 3.0).</p>`, buttons: [['Back to the story']] });
  m.classList.add('wide'); m.querySelector('#vm').oninput = e => music.setVolume(e.target.value / 100); m.querySelector('#vs').oninput = e => music.setSfx(e.target.value / 100);
  for (const [l, f] of [['Garden', newGame], ['The cat', () => start('cat')], ['Sled ride', () => start('sled')], ['The duck', () => start('ice')], ['The wolf', () => start('dusk')]]) { const b = document.createElement('button'); b.className = 'b'; b.textContent = l; b.onclick = () => { modal.close(); f(); }; m.querySelector('#jump').append(b); }
}
setupInput($('#c'), { onPause: pause });
document.addEventListener('visibilitychange', () => { music.pause(document.hidden); if (document.hidden) pause(); });
$('#play').onclick = () => { $('#title').hidden = true; $('#hud').hidden = false; music.start().catch(e => console.warn('No sound:', e)); $('#play').blur(); newGame(); };
at(peter, -3, 38, Math.PI + .5); at(grandfather, 3, 42, Math.PI); at(cat, 9, 28, 2); at(duck, 78, -8); wolf.root.visible = false; hunters.forEach(h => h.root.visible = false); parkSled(); camSnap(); updateEnv(1);
requestAnimationFrame(t => { last = t; frame(t); });
// hooks for tools/playtest.mjs
window.__game = { chap, cat, CLUES, G, P, S, K, W, tow: () => tow, start, input, modal, talk, music, cam, pos: pp0, sled, wolf, world, chutePoint, chuteX, heightAt, renderer, manual(v) { manual = v; }, step(n, dt = 1 / 60, each) { for (let i = 0; i < n; i++) { if (modal.open) return i; each?.(); step(dt); } return n; }, draw() { renderer.render(scene, camera); } };
