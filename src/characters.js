// Every character from the story, carved from simple shapes like painted wooden toys. All models face +z.
import * as THREE from 'three';
import { C, mesh } from './world.js';

const S = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
const CY = (a, b, h, s = 12) => new THREE.CylinderGeometry(a, b, h, s);
const CO = (r, h, s = 12) => new THREE.ConeGeometry(r, h, s);
const BX = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const CAP = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);
const group = (x, y, z, ...kids) => { const g = new THREE.Group(); g.position.set(x, y, z); if (kids.length) g.add(...kids); return g; };
const scaled = (m, x, y, z) => { m.scale.set(x, y, z); return m; };
const turned = (m, x, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };

function base() {
  const root = new THREE.Group();
  return { root, t: Math.random() * 9, speed: 0, get pos() { return root.position; } };
}

function human({ coat, trim, hat, hatStyle, trousers = 0x3c4a52, beard, scarf, scale = 1 }) {
  const c = base(), body = group(0, 0, 0); c.root.add(body); c.body = body;
  const leg = x => { const l = group(x, .72, 0, mesh(CAP(.13, .38), trousers, 0, -.28, 0), scaled(mesh(S(.18), C.woodDark, 0, -.62, .06), 1, .7, 1.45)); body.add(l); return l; };
  c.legL = leg(-.18); c.legR = leg(.18);
  c.torso = group(0, .7, 0); body.add(c.torso);
  c.torso.add(mesh(CY(.3, .48, .85), coat, 0, .36, 0), mesh(CY(.49, .5, .1), trim, 0, -.05, 0), mesh(BX(.09, .8, .06), trim, 0, .36, .4), mesh(CY(.42, .43, .09), C.woodDark, 0, .2, 0));
  const arm = x => { const a = group(x, .68, 0, turned(mesh(CAP(.115, .36), coat, 0, -.22, 0), 0), mesh(S(.13), trim, 0, -.5, 0)); a.rotation.z = x > 0 ? .28 : -.28; c.torso.add(a); return a; };
  c.armL = arm(-.38); c.armR = arm(.38);
  c.head = group(0, 1.12, 0); c.torso.add(c.head);
  c.head.add(mesh(S(.36, 18, 14), C.skin, 0, 0, 0), mesh(S(.045), C.dark, -.13, .04, .33), mesh(S(.045), C.dark, .13, .04, .33), mesh(S(.065), 0xe8a27c, 0, -.05, .37));
  if (!beard) c.head.add(scaled(mesh(S(.07), 0xe58d74, -.22, -.09, .27), 1, .7, .5), scaled(mesh(S(.07), 0xe58d74, .22, -.09, .27), 1, .7, .5), turned(mesh(new THREE.TorusGeometry(.09, .018, 6, 10, Math.PI), 0x8c4634, 0, -.12, .325), 0, 0, Math.PI));
  if (beard) c.head.add(scaled(mesh(S(.3), beard, 0, -.26, .14), 1, 1.25, .75), scaled(mesh(S(.12), beard, -.12, -.12, .33), 1.3, .5, .6), scaled(mesh(S(.12), beard, .12, -.12, .33), 1.3, .5, .6), turned(mesh(BX(.16, .04, .05), beard, -.14, .13, .33), 0, 0, -.2), turned(mesh(BX(.16, .04, .05), beard, .14, .13, .33), 0, 0, .2));
  else c.head.add(scaled(mesh(S(.37), 0x6b4326, 0, .06, -.05), 1.02, .95, 1));
  if (hatStyle === 'pom') c.head.add(mesh(CY(.3, .38, .3), hat, 0, .28, 0), mesh(CY(.4, .4, .13), trim, 0, .17, 0), mesh(S(.13), trim, 0, .5, 0));
  if (hatStyle === 'ushanka') c.head.add(mesh(CY(.34, .37, .32), hat, 0, .29, 0), mesh(CY(.43, .43, .17), trim, 0, .2, 0), mesh(BX(.1, .36, .22), trim, -.38, -.04, 0), mesh(BX(.1, .36, .22), trim, .38, -.04, 0));
  if (hatStyle === 'hunter') c.head.add(mesh(CY(.52, .52, .05), hat, 0, .2, 0), mesh(CO(.36, .42), hat, 0, .42, 0), turned(mesh(CO(.05, .5, 6), C.red, .3, .5, 0), 0, 0, -.4));
  if (scarf) { c.torso.add(turned(mesh(new THREE.TorusGeometry(.3, .11, 8, 18), scarf, 0, .8, 0), Math.PI / 2)); c.scarf = group(.1, .8, -.3, mesh(BX(.2, .06, .75), scarf, 0, 0, -.36), mesh(BX(.2, .065, .1), trim, 0, 0, -.62)); c.torso.add(c.scarf); }
  c.root.scale.setScalar(scale);
  c.pose = 'walk';
  c.update = (dt, speed = 0) => {
    c.t += dt; c.speed += (speed - c.speed) * Math.min(1, dt * 10);
    const k = Math.min(1, c.speed / 6), ph = c.t * (5 + c.speed * 1.05), sw = Math.sin(ph) * k;
    if (c.pose === 'sit') { c.legL.rotation.x = c.legR.rotation.x = -1.45; c.armL.rotation.x = c.armR.rotation.x = -.95; body.position.y = -.45; c.torso.rotation.x = .1; }
    else if (c.pose === 'climb') { c.legL.rotation.x = -.6 + Math.sin(c.t * 8) * .5; c.legR.rotation.x = -.6 - Math.sin(c.t * 8) * .5; c.armL.rotation.x = -2.7 + Math.sin(c.t * 8) * .4; c.armR.rotation.x = -2.7 - Math.sin(c.t * 8) * .4; body.position.y = 0; }
    else if (c.pose === 'jump') { c.legL.rotation.x = -.7; c.legR.rotation.x = .5; c.armL.rotation.x = c.armR.rotation.x = -2.3; body.position.y = 0; }
    else {
      c.legL.rotation.x = sw * .95; c.legR.rotation.x = -sw * .95; c.armL.rotation.x = -sw * .85; c.armR.rotation.x = sw * .85;
      body.position.y = Math.abs(Math.cos(ph)) * .07 * k; c.torso.rotation.x = k * .12;
      if (c.pose === 'cheer') { c.armL.rotation.x = c.armR.rotation.x = -2.7 + Math.sin(c.t * 9) * .3; body.position.y = Math.abs(Math.sin(c.t * 6)) * .2; }
    }
    if (c.throwT > 0) { c.throwT -= dt; c.armR.rotation.x = -2.8 + (1 - c.throwT / .3) * 2.6; }
    c.torso.scale.y = 1 + Math.sin(c.t * 2.2) * .012;
    if (c.scarf) c.scarf.rotation.x = -1.1 + Math.min(1, (c.wind ?? c.speed) / 9) * 1.15 + Math.sin(c.t * 9) * .1 * (.3 + k);
  };
  return c;
}

export const makePeter = () => {
  const p = human({ coat: 0x2a6a86, trim: C.cream, hat: C.red, hatStyle: 'pom', scarf: C.red });
  // coil of rope across the shoulder, shown once Peter has fetched it
  p.rope = group(0, .42, 0); for (let i = 0; i < 3; i++) p.rope.add(turned(mesh(new THREE.TorusGeometry(.52, .045, 6, 22), 0xd8b36a, .02, 0, i * .07 - .07), 0, 0, .7 + i * .06));
  p.rope.scale.set(.8, 1, .95); p.rope.visible = false; p.torso.add(p.rope);
  return p;
};
export const makeGrandfather = () => {
  const g = human({ coat: 0x6d4a33, trim: 0xd9c7a5, hat: 0x5b3a24, hatStyle: 'ushanka', beard: 0xe9ebe9, scale: 1.16 });
  g.armR.add(mesh(CY(.035, .045, 1.3, 6), C.wood, 0, -.95, .12)); return g;
};
export const makeHunter = i => {
  const h = human({ coat: [0x3e5f46, 0x77603a, 0x44606b][i % 3], trim: C.gold, hat: [0x2c4634, 0x55432a, 0x2f444d][i % 3], hatStyle: 'hunter', beard: i === 1 ? 0x8a5a36 : i === 2 ? 0x3b332d : 0, scale: 1.12 + i * .05 });
  if (i === 0) { h.drum = turned(mesh(CY(.36, .36, .4, 16), C.red, 0, .12, .62), .3); h.drum.add(mesh(CY(.37, .37, .05, 16), C.cream, 0, .2, 0), mesh(CY(.38, .38, .04, 16), C.gold, 0, -.18, 0)); h.torso.add(h.drum); }
  else h.torso.add(turned(mesh(CY(.05, .05, 1.5, 7), C.woodDark, .3, .75, -.24), -.35), turned(mesh(CO(.17, .3, 10), C.gold, .3, 1.5, -.5), Math.PI - .35)); // hunting horns, not guns
  return h;
};

function quadruped({ fur, belly, len, r, legH, headR, snout, ear, tailR, tailL, scale }) {
  const c = base(), body = group(0, 0, 0); c.root.add(body); c.body = body;
  body.add(turned(mesh(CAP(r, len), fur, 0, legH + r * .7, 0), Math.PI / 2), scaled(mesh(S(r * .92), belly, 0, legH + r * .5, len * .42), 1, 1, 1.15));
  c.legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const l = group(x * r * .62, legH + r * .3, z * len * .52, mesh(CY(r * .27, r * .19, legH + .1, 8), fur, 0, -legH / 2, 0), scaled(mesh(S(r * .26), belly, 0, -legH - .02, .05), 1, .6, 1.4)); body.add(l); return l; });
  c.head = group(0, legH + r * 1.75, len * .5 + r * .75); body.add(c.head);
  c.head.add(mesh(S(headR, 16, 12), fur, 0, 0, 0), scaled(mesh(S(headR * .5), belly, 0, -headR * .25, headR * .75), .9, .75, snout), mesh(S(headR * .17), C.dark, 0, -headR * .12, headR * (.72 + snout * .48)));
  c.eyes = [];
  for (const s of [-1, 1]) {
    c.head.add(turned(mesh(CO(headR * .36, headR * ear, 5), fur, s * headR * .55, headR * .95, -.02), 0, 0, -s * .2), turned(mesh(CO(headR * .2, headR * ear * .7, 5), belly, s * headR * .55, headR * .93, headR * .13), 0, 0, -s * .2));
    const e = scaled(mesh(S(headR * .2), 0xf2c94c, s * headR * .4, headR * .2, headR * .8, { emissive: 0xa86a00, emissiveIntensity: .6 }), 1, 1, .6); c.head.add(e, mesh(S(headR * .1), C.dark, s * headR * .4, headR * .2, headR * .93)); c.eyes.push(e);
  }
  c.tail = group(0, legH + r * 1.2, -len * .5 - r * .7); body.add(c.tail);
  c.tail.add(turned(mesh(CAP(tailR, tailL), fur, 0, 0, -tailL * .55), Math.PI / 2), turned(mesh(CAP(tailR * .95, tailL * .15), belly, 0, 0, -tailL * 1.15), Math.PI / 2));
  c.root.scale.setScalar(scale); c.pose = 'walk';
  c.update = (dt, speed = 0) => {
    c.t += dt; c.speed += (speed - c.speed) * Math.min(1, dt * 8);
    const k = Math.min(1, c.speed / 5), ph = c.t * (5 + c.speed * 1.15), gallop = c.speed > 5.5;
    c.legs.forEach((l, i) => { const o = gallop ? (i > 1 ? 2.2 : 0) + (i % 2) * .35 : (i === 0 || i === 3 ? 0 : Math.PI); l.rotation.x = Math.sin(ph + o) * k * .85; });
    body.position.y = Math.abs(Math.sin(ph * .5)) * .14 * k; body.rotation.x = gallop ? Math.sin(ph) * .08 : 0;
    c.tail.rotation.set(.35 + Math.sin(c.t * 2) * .08 + (c.tailUp || 0), Math.sin(c.t * 3) * .35, 0);
    c.head.rotation.y = Math.sin(c.t * .9) * .2 * (1 - k); c.head.rotation.x = Math.sin(c.t * 1.7) * .05;
    if (c.pose === 'sit') { body.rotation.x = -.42; body.position.y = -.12; c.legs[2].rotation.x = c.legs[3].rotation.x = -1.1; c.legs[0].rotation.x = c.legs[1].rotation.x = .42; }
    if (c.pose === 'stalk') { body.position.y = -.09; body.rotation.x = .1; c.head.rotation.x = -.1; c.tail.rotation.set(.1, Math.sin(c.t * 6) * .5, 0); }
    if (c.pose === 'dizzy') { c.head.rotation.set(.2, Math.sin(c.t * 7) * .5, Math.sin(c.t * 5) * .35); body.rotation.z = Math.sin(c.t * 5) * .06; } else body.rotation.z = 0;
    if (c.pose === 'caught') { body.rotation.x = .3; c.legs.forEach((l, i) => l.rotation.x = Math.sin(c.t * 9 + i * 2) * .3 * (c.wriggle ?? 1)); c.tail.rotation.set(1.35, 0, 0); }
  };
  return c;
}
/** The wolf's own French horn, for anyone who finds out why he really came. */
export function makeHorn() {
  const g = new THREE.Group(), o = { metalness: .55, roughness: .3 };
  g.add(mesh(new THREE.TorusGeometry(.26, .05, 8, 24), C.gold, 0, 0, 0, o), mesh(new THREE.TorusGeometry(.17, .035, 8, 20), C.gold, .02, .02, .04, o), turned(mesh(CO(.24, .42, 16), C.gold, -.3, -.2, 0, o), 0, 0, 2.4 + Math.PI), turned(mesh(CY(.03, .03, .3, 7), C.gold, .22, .28, 0, o), 0, 0, -.6));
  return g;
}
export const makeWolf = () => {
  const w = quadruped({ fur: 0x5d676d, belly: 0xc3c9c8, len: 1.25, r: .42, legH: .78, headR: .42, snout: 1.75, ear: .95, tailR: .17, tailL: .85, scale: 1.25 });
  for (const s of [-1, 1]) w.head.add(turned(mesh(BX(.2, .05, .07), 0x32393d, s * .17, .19, .37), 0, 0, s * .4), scaled(mesh(S(.26), 0x747f85, s * .3, -.12, -.04), .8, 1.1, .9), mesh(CO(.035, .11, 5), 0xffffff, s * .09, -.3, .62));
  w.body.add(scaled(mesh(S(.5), 0x4b555a, 0, 1.25, .5), 1.05, .95, .8));
  w.horn = makeHorn(); w.horn.position.set(0, -.28, .95); w.horn.rotation.y = .5; w.horn.visible = false; w.head.add(w.horn);
  return w;
};
export const makeCat = () => {
  const c = quadruped({ fur: 0xd0833a, belly: 0xf6e7cf, len: .5, r: .2, legH: .3, headR: .25, snout: .7, ear: .8, tailR: .06, tailL: .7, scale: 1.1 });
  for (let i = 0; i < 3; i++) c.body.add(turned(mesh(new THREE.TorusGeometry(.203, .025, 6, 16), 0x9b5822, 0, .44, -.22 + i * .2), 0));
  c.eyes.forEach(e => e.material = mesh(S(.1), 0x9fd36a, 0, 0, 0, { emissive: 0x3e6b1c, emissiveIntensity: .6 }).material); c.tailUp = .9;
  return c;
};

function birdy({ main, wing, beak, belly, scale, duck }) {
  const c = base(), body = group(0, duck ? .3 : .3, 0); c.root.add(body); c.body = body;
  body.add(scaled(mesh(S(.32, 16, 12), main, 0, 0, 0), 1, .88, 1.35), scaled(mesh(S(.27), belly, 0, -.05, .1), 1, .85, 1.2), turned(mesh(CO(.17, .46, 8), wing, 0, .1, -.5), -1.9));
  c.head = group(0, duck ? .48 : .28, duck ? .36 : .32); body.add(c.head);
  if (duck) body.add(turned(mesh(CY(.1, .15, .45), main, 0, .25, .32), .12), turned(mesh(new THREE.TorusGeometry(.12, .035, 6, 14), C.gold, 0, .3, .33), 1.5));
  c.head.add(mesh(S(.2, 14, 10), main, 0, 0, 0), mesh(S(.035), C.dark, -.12, .05, .15), mesh(S(.035), C.dark, .12, .05, .15));
  c.head.add(duck ? scaled(mesh(S(.12), beak, 0, -.04, .27), .95, .38, 1.5) : turned(mesh(CO(.06, .2, 7), beak, 0, -.01, .26), Math.PI / 2));
  if (!duck) c.head.add(turned(mesh(CO(.06, .24, 6), C.gold, 0, .22, -.06), -.5));
  c.wings = [-1, 1].map(s => { const w = group(s * .24, .08, 0, scaled(mesh(S(.26), wing, s * (duck ? .02 : .2), 0, -.06), duck ? .3 : .95, duck ? .7 : .16, 1.15)); body.add(w); return w; });
  if (duck) { c.feet = [-1, 1].map(s => { const f = group(s * .13, -.2, 0, scaled(mesh(S(.1), beak, 0, -.08, .06), 1, .3, 1.5)); body.add(f); return f; }); body.position.y = .32; }
  c.root.scale.setScalar(scale);
  c.update = (dt, speed = 0) => {
    c.t += dt; c.speed += (speed - c.speed) * Math.min(1, dt * 8);
    if (duck) { const k = Math.min(1, c.speed / 2); body.rotation.z = Math.sin(c.t * 9) * .16 * k; c.head.rotation.y = Math.sin(c.t * 1.3) * .5; c.head.position.y = .48 + Math.sin(c.t * 2.3) * .025; const fl = c.flap ? Math.sin(c.t * 22) * .9 : 0; c.wings.forEach((w, i) => w.rotation.z = (i ? 1 : -1) * Math.abs(fl)); c.feet.forEach((f, i) => f.rotation.x = Math.sin(c.t * 9 + i * Math.PI) * .7 * k); }
    else { const f = c.perched ? -.95 : Math.sin(c.t * 24) * .85; c.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * f; }); c.head.rotation.y = Math.sin(c.t * 1.9) * .5; body.rotation.x = c.perched ? -.2 : .05; }
  };
  return c;
}
export const makeBird = () => birdy({ main: 0x2d8c94, wing: 0x1c6670, beak: 0xf0a63a, belly: 0xf6d27a, scale: .85 });
export const makeDuck = () => birdy({ main: 0xfafaf5, wing: 0xe3e6e2, beak: 0xee8a2d, belly: 0xffffff, scale: 1.25, duck: true });

export function makeSled() {
  const g = new THREE.Group(), red = C.red;
  for (const s of [-1, 1]) g.add(mesh(BX(.1, .1, 2.1), red, s * .42, .06, 0), turned(mesh(new THREE.TorusGeometry(.24, .05, 6, 10, Math.PI * .75), red, s * .42, .3, 1.02), 0, Math.PI / 2, 0), mesh(BX(.08, .3, .08), C.gold, s * .42, .2, .6), mesh(BX(.08, .3, .08), C.gold, s * .42, .2, -.6));
  for (let i = 0; i < 4; i++) g.add(mesh(BX(.24, .07, 1.9), i % 2 ? 0xa87a50 : 0x96683f, -.39 + i * .26, .38, 0));
  g.add(mesh(BX(1.05, .08, .12), C.woodDark, 0, .43, .7));
  return g;
}
