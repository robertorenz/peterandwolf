// Four chapters: tiptoeing past Grandfather, the cat chase, the duck on the ice, and the wolf's clues.
import * as THREE from 'three';
import { heightAt, PLACES, PERCHES, CLUES, C } from './world.js';
import { input, hud, talk } from './ui.js';

const V3 = THREE.Vector3, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), rand = (a, b) => a + Math.random() * (b - a), damp = (k, dt) => 1 - Math.exp(-k * dt);
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

const FOUND = {
  fur: ['A tuft of grey fur', [['Peter', 'Grey fur, caught in our fence. Right beside the window.'], ['Sasha', 'That’s where Grandfather plays his bassoon in the evenings!']], 'on the garden fence, beside the cottage'],
  dance: ['Prints that go round and round', [['Peter', 'Wolf prints. They stop here, and then go round in a circle. Three times!'], ['Sasha', 'That isn’t hunting, Peter. That’s dancing.']], 'in the open snow of the meadow'],
  mouthpiece: ['A brass mouthpiece', [['Peter', 'A little brass cup, with tooth marks on it.'], ['Sasha', 'It’s from a French horn. Who takes a French horn up a mountain?']], 'on top of the Great Hill, past the sled'],
  music: ['A chewed sheet of music', [['Peter', '“Second horn.” Somebody has practised this until the corners wore off.'], ['Sasha', 'And chewed it. Beautifully in time, too.']], 'by the pond, near the reeds'],
  horn: ['A horn in a hollow log', [['Peter', 'A French horn! There’s a letter scratched on it. W.'], ['Sasha', 'W for… oh. Oh, Peter.']], 'in a hollow log, west of the meadow'],
};

export function makeChapters(g) {
  const { G, P, W, cam, env, peter, grandfather, bird, duck, cat, wolf, world, music, at, goal, say, burst, fly, camSnap, scene } = g, p = peter.root.position;

  // ---------- 1. tiptoe past Grandfather ----------
  const N = { on: false, snore: true, t: 0, tries: 0, key: false, deep: false };
  const KEY = { x: 9.5, z: 34 };
  const zs = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    x.font = '52px Georgia,serif'; x.textAlign = 'center'; x.lineWidth = 7; x.strokeStyle = '#12362d'; x.strokeText('Z', 32, 50); x.fillStyle = '#fbf5e8'; x.fillText('Z', 32, 50);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    return [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false })); s.visible = false; scene.add(s); return s; });
  })();
  const key = (() => {
    const m = new THREE.MeshStandardMaterial({ color: C.gold, metalness: .5, roughness: .3, emissive: 0xa86a00, emissiveIntensity: .5 }), k = new THREE.Group();
    k.add(new THREE.Mesh(new THREE.TorusGeometry(.17, .05, 8, 18), m));
    for (const [w, h, x, y] of [[.08, .55, 0, -.42], [.2, .07, .1, -.62], [.15, .07, .08, -.5]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, .07), m); b.position.set(x, y, 0); k.add(b); }
    k.position.set(KEY.x - .85, heightAt(KEY.x, KEY.z) + 3.3, KEY.z + .3); k.scale.setScalar(1.6); k.visible = false; scene.add(k); return k;
  })();
  const toPorch = () => { at(peter, 0, 37, Math.PI); P.face = cam.yaw = Math.PI; P.vx = P.vz = 0; camSnap(); };
  const sneakGoal = () => N.key ? goal('Tiptoe', 'Take the key to the gate', PLACES.gate) : goal('Tiptoe', 'Fetch the gate key from the snowman’s hat', { ...KEY, up: 6 });
  function startSneak() {
    Object.assign(N, { on: true, snore: true, t: 3.4, tries: 0, key: false, deep: false }); grandfather.pose = 'sit'; at(grandfather, 4.2, 25.2, Math.PI - .5); toPorch(); key.visible = true; music.layer('tiptoe', 1); music.play('sneak');
    hud.card('Tiptoe', 'Move while he snores. Freeze when he stops.'); sneakGoal();
    say([['Sasha', 'He hid the gate key on the snowman’s hat. I saw him!'], ['Sasha', 'Creep while he’s snoring. When the snoring stops, don’t move a feather.']]);
  }
  function snoring(on) { N.snore = on; N.t = on ? rand(2.7, 3.7) + N.tries * .4 : rand(1.3, 1.9); music.layer('tiptoe', on ? 1 : 0, .05); if (!on) music.run('orchestral_harp', 76, [0], .1, .5); }
  function sneak(dt) {
    N.puff = (N.puff || 0) - dt; if (N.snore && N.puff < 0) { N.puff = 1.5; music.run('bassoon', 36, [0, 1, 3, 5], .11, .5); music.puff(.12, 260, .6); }
    if (talk.active || N.deep) { if (!N.snore) snoring(true); } else if ((N.t -= dt) < 0) snoring(!N.snore);
    hud.hush(N.deep ? 'Fast asleep' : N.snore ? 'Zzz… tiptoe!' : 'Shh! Freeze!', N.snore ? 'go' : 'stop');
    const moving = Math.hypot(P.vx, P.vz) > .9 || !P.ground; N.since = N.snore ? 0 : (N.since || 0) + dt;
    if (!N.snore && N.since > .6 + N.tries * .15 && moving) caught();
    if (!N.key && flat(p, KEY) < 2.5) { N.key = true; key.visible = false; music.run('glockenspiel', 76, [0, 4, 7, 12], .08); burst(key.position, 20, C.gold, 3, .9, 3); sneakGoal(); if (!talk.active) say([['Peter', '(whispering) Got it!']]); }
  }
  function caught() {
    N.tries++; snoring(true); N.t += 1.5; music.bump(); toPorch(); burst(p, 14, 0xffffff, 3, .6);
    if (N.tries >= 3) { N.deep = true; music.run('flute', 76, [7, 4, 0, 4, 7, 4, 0], .28, .5); say([['Grandfather', 'Peter! Hrrm… or was it a dream… porch… back to the…'], ['Sasha', 'I’ll sing him a lullaby. There. An avalanche wouldn’t wake him now.']]); }
    else say([['Grandfather', N.tries === 1 ? 'PETER! Back to the porch with you! …Hrrm… only resting… my…' : 'I HEARD that! Porch! …Zzz…']]);
  }
  function endSneak() { N.on = N.key = false; key.visible = false; hud.hush(''); }

  // ---------- 2. the cat chase ----------
  const K = { mode: '', round: 0, s: 0, v: 0, tries: 0, t: 0 };
  const perchTop = i => new V3(PERCHES[i].x, heightAt(PERCHES[i].x, PERCHES[i].z) + 2.68, PERCHES[i].z);
  const lair = i => { const a = [2.4, 1.1, -.9][i]; return { x: PERCHES[i].x + Math.sin(a) * 15, z: PERCHES[i].z + Math.cos(a) * 15 }; };
  const trail = on => { for (const n of world.notes) if (n.trail) n.off = !on; };
  function treeCat() { const t = g.treePos; cat.root.position.set(t.x + 1.1, t.y + 8.1, t.z + 1.5); cat.root.rotation.set(0, Math.PI, 0); cat.pose = 'sit'; }
  const chaseGoal = () => goal('The Cat', K.mode === 'run' ? 'After him!' : ['Shoo the cat before he reaches Sasha', 'He’s back! Shoo him again', 'Once more, and he’ll run'][K.round], K.mode === 'run' ? null : { ...PERCHES[K.round], up: 5 });
  function startCat() {
    G.phase = 'cat'; Object.assign(K, { mode: 'stalk', round: 0, tries: 0, t: 0, s: 0 }); const l = lair(0); at(cat, l.x, l.z, 0); music.layer('chase', 0); music.play('cat');
    hud.card('The Cat', 'Sasha is singing, and somebody is listening'); chaseGoal();
    say([['Cat', 'Don’t mind me. I was only admiring your little friend.'], ['Sasha', 'He’s admiring me like breakfast! Shoo him away, Peter!'], ['Sasha', input.touch ? 'Get close before you throw. He dodges the long ones.' : 'Get close, then press F. He dodges the long ones.']]);
  }
  function shoo() {
    if (K.mode !== 'stalk') { if (K.mode === 'run') K.v = 13; return; }
    music.run('clarinet', 72, [12, 11, 9, 6, 3], .05); burst(cat.root.position, 22, 0xffffff, 4, .6); K.round++; K.tries = 0; bird.perched = false;
    if (K.round < 3) { K.mode = 'slink'; K.t = 0; chaseGoal(); say([K.round === 1 ? ['Cat', 'My fur! I had only just arranged it!'] : ['Cat', 'This is harassment. I am a guest in this meadow.']]); }
    else { K.mode = 'run'; K.v = 12; trail(true); K.from = cat.root.position.clone(); K.t = 0; K.s = 0; music.layer('chase', 1); hud.hush(''); hud.card('After him!', 'Pick up the golden notes he drops'); chaseGoal(); say([['Sasha', 'He’s off! After him, Peter!']]); }
  }
  function walkCat(to, v, dt) {
    const c = cat.root, d = flat(to, c.position), q = Math.min(d, v * dt); c.rotation.y += wrap(Math.atan2(to.x - c.position.x, to.z - c.position.z) - c.rotation.y) * damp(9, dt);
    c.position.x += Math.sin(c.rotation.y) * q; c.position.z += Math.cos(c.rotation.y) * q; world.collide(c.position, .35); c.position.y = heightAt(c.position.x, c.position.z); cat.update(dt, v); return d;
  }
  function chase(dt) {
    const c = cat.root.position, d = flat(c, p); K.t += dt;
    if (K.mode === 'slink' || K.mode === 'stalk') {
      const top = perchTop(K.round), to = flat(c, PERCHES[K.round]); fly(top, dt, 3); bird.perched = bird.root.position.distanceTo(top) < .6;
      if (K.mode === 'slink') { cat.pose = 'walk'; const l = lair(K.round); hud.hush(''); if (walkCat(l, 12, dt) < 1.2 || K.t > 9) { at(cat, l.x, l.z, 0); K.mode = 'stalk'; K.t = 0; } return; }
      cat.pose = 'stalk'; const wait = talk.active || Math.sin(K.t * 1.6) < -.55; walkCat(PERCHES[K.round], wait ? 0 : Math.max(.7, 1.45 + K.round * .25 - K.tries * .25), dt);
      hud.hush('The cat creeps closer', to < 6 ? 'stop' : '', clamp(1 - (to - 1.6) / 13.4, 0, 1));
      if (d < 2.3) shoo();
      else if (to < 1.6) { K.tries++; K.mode = 'slink'; K.t = 0; bird.perched = false; bird.root.position.y += 3; burst(top, 16, 0x2d8c94, 3, 1, 2); music.run('flute', 86, [7, 4, 0, -3], .05); say([['Sasha', 'Too close! He got a tail feather! Run at him, or throw a snowball!']]); }
    } else if (K.mode === 'run') {
      // he always stays just ahead, and waits, washing, for anyone who falls behind
      const run = world.catRun, len = K.len ||= run.getLength(), want = d > 26 ? 0 : d > 15 ? 5 : d < 4 ? 11 : 8.3; cat.pose = 'walk'; K.v = lerp(K.v, want, damp(2.2, dt)); K.s += K.v * dt;
      const u = Math.min(1, K.s / len), q = run.getPointAt(u), t = run.getTangentAt(u), e = clamp(K.t / .8, 0, 1);
      at(cat, lerp(K.from.x, q.x, e), lerp(K.from.z, q.z, e), Math.atan2(t.x, t.z));
      if (K.v > 3) c.y += Math.max(0, Math.sin(K.s * .33)) * .9; else if (d > 26) { cat.pose = 'sit'; cat.root.rotation.y = Math.atan2(p.x - c.x, p.z - c.z); }
      cat.update(dt, K.v); if (K.v > 5 && Math.random() < dt * 12) burst(c, 2, 0xffffff, 1.5, .4);
      const f = cat.root.rotation.y; fly(new V3(c.x - Math.sin(f) * 2.2, c.y + 2.6, c.z - Math.cos(f) * 2.2), dt, 6);
      if (u >= 1) { K.mode = 'climb'; K.t = 0; K.from = c.clone(); music.run('clarinet', 57, [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19], .09); }
    } else if (K.mode === 'climb') {
      const e = Math.min(1, K.t / 1.3), t = g.treePos; c.set(lerp(K.from.x, t.x + 1.1, e), lerp(K.from.y, t.y + 8.1, e), lerp(K.from.z, t.z + 1.5, e)); cat.root.rotation.x = -1.3 * Math.sin(e * Math.PI); cat.update(dt, e < 1 ? 9 : 0);
      if (e >= 1) {
        treeCat(); K.mode = 'done'; G.met.treed = 1; G.phase = 'meadow'; music.layer('chase', 0); music.layer('cat', 1); music.play('meadow'); burst(c, 24, C.gold, 4, 1, 3);
        goal('The Open Meadow', 'Ride the rope tow up the Great Hill, or keep exploring', PLACES.towBottom); say([['Cat', 'I meant to come up here. The view is excellent.'], ['Sasha', 'He can’t get down again! Oh, that’s cheered me up.'], ['Sasha', 'Now for the hill! There’s an old hut at the top where the woodcutter keeps his rope.']]);
      }
    }
  }

  // ---------- 3. the duck on the ice ----------
  const D = { mode: '', safe: null, t: 0, tries: 0, sink: 0 }, pond = PLACES.pond, ice = world.ice, pondD = q => Math.hypot(q.x - pond.x, q.z - pond.z), mid = ice.tiles.find(t => pondD(t) < 1);
  const NORTH = { x: 71, z: -32 }, SOUTH = { x: 74, z: 16 };
  function startIce() {
    G.phase = 'ice'; env.to = 'dusk'; Object.assign(D, { mode: 'go', safe: null, t: 0, tries: 0, sink: 0 }); P.stun = P.safe = 0; at(peter, -30, -20, 1.4); P.face = cam.yaw = 1.4; P.vx = P.vz = 0; cam.pitch = .38; ice.show(true); ice.reset(); at(duck, mid.x, mid.z, -1.6); duck.flap = 0;
    wolf.root.visible = false; W.mode = 'off'; W.stun = 0; treeCat(); G.met.treed = 1; music.layer('wolf', 0); music.play('ice'); hud.card('The Duck on the Ice', 'The sun is going down'); goal('The Duck on the Ice', 'Somebody is calling from the pond', { x: 57, z: -8 });
    say([['Duck', 'Help! I say, help! Politely, but at once!'], ['Sasha', 'That’s the duck! The pond is freezing, and she’s stuck in the middle!']]);
  }
  /** Height of whatever is under Peter's feet on the pond: a floe, or nothing at all. */
  function iceGround(q, h) {
    if (pondD(q) > 21) return h; const t = ice.at(q.x, q.z); if (!t) return -99;
    if (P.ground) { if (t.kind === 'thick' && !t.state) D.safe = t; else if (t.kind === 'thin' && ice.crack(t, 1.05 + D.tries * .15)) { music.puff(.5, 3200, .12); music.run('glockenspiel', 71, [0], .1, .25); } }
    return world.pondY - Math.min(.12, t.sink);
  }
  function splash() {
    D.tries++; burst(p, 40, 0xbfe0e8, 5, .8); music.puff(.9, 420, .5); music.run('bassoon', 47, [3, 0, -5], .12);
    const s = D.safe || mid; s.state = s.sink = 0; p.set(s.x, world.pondY, s.z); P.vx = P.vz = P.vy = 0; P.ground = true; P.stun = .7;
    if (!talk.active) say([D.tries % 2 ? ['Sasha', 'Brrr! The white ice holds. The blue ice cracks. Keep moving!'] : ['Duck', 'It’s only water, dear. I sit in it for pleasure.']]);
  }
  const wolfToBank = () => { at(wolf, NORTH.x, NORTH.z, 0); W.face = .2; W.stun = 0; wolf.pose = 'walk'; };
  function pickUp() {
    D.mode = 'carry'; D.t = 0; music.call('Duck'); burst(duck.root.position, 16, C.gold, 3, .8, 3); wolf.root.visible = true; wolfToBank(); W.mode = 'ice'; music.layer('wolf', 1); music.howl(); cam.shake = .2;
    goal('The Duck on the Ice', 'Carry her to the far bank!', SOUTH); hud.card('The wolf!', 'Run for the other bank'); say([['Duck', 'At last. I shall sit on your hat.'], ['Sasha', 'Peter! He’s coming out onto the ice!']]);
  }
  function onIce(dt) {
    D.t += dt; ice.update(dt, t => { burst(new V3(t.x, world.pondY, t.z), 8, 0xbfe0e8, 2.5, .5); if (flat(t, p) < 14) music.puff(.3, 500, .3); });
    if (pondD(p) < 21 && p.y < world.pondY - .55) splash();
    if (D.mode === 'go' && pondD(p) < 30) { D.mode = 'cross'; goal('The Duck on the Ice', 'Cross the ice to the duck', { x: mid.x, z: mid.z, up: 3 }); say([['Duck', 'Do watch your step. The white pieces are solid. The blue ones are more of a suggestion.'], ['Peter', 'Stay there! I’m coming!']]); }
    if (D.mode === 'go' || D.mode === 'cross') { duck.flap = Math.sin(G.t * 1.4) > .4 ? 1 : 0; duck.root.rotation.y += wrap(Math.atan2(p.x - mid.x, p.z - mid.z) - duck.root.rotation.y) * damp(3, dt); duck.root.position.y = world.pondY; duck.update(dt, 0); }
    if (D.mode === 'carry') {
      const f = P.face, r = duck.root; r.position.set(p.x, p.y + 2.22, p.z); r.rotation.set(0, f + Math.sin(G.t * 1.5) * .25, 0); duck.flap = D.t < 1.2 ? 1 : 0; duck.update(dt, 0); peter.armL.rotation.x = peter.armR.rotation.x = -2.95; // she rides on his hat
      wolfOnIce(dt); if (pondD(p) > 21.8 && P.ground && flat(p, wolf.root.position) > 5) landed();
    }
    if (D.mode === 'dunk') { const w = wolf.root.position; D.sink = Math.min(1, D.sink + dt * 2.2); w.y = world.pondY - D.sink * .95 + Math.sin(G.t * 5) * .06; wolf.pose = 'dizzy'; wolf.update(dt, 4); if (Math.random() < dt * 14) burst(w, 2, 0xbfe0e8, 2.5, .5); duck.update(dt, 0); }
  }
  function wolfOnIce(dt) {
    const w = wolf.root.position, d = flat(w, p), ox = w.x, oz = w.z; let v = 0;
    if (W.stun > 0) { W.stun -= dt; if (W.stun <= 0) wolf.pose = 'walk'; if (Math.random() < dt * 9) burst(new V3(w.x, w.y + 2.5, w.z), 1, C.gold, 1.4, .7, 0); }
    else if (D.t > 1.6) {
      v = Math.max(2.8, (d > 15 ? 6.6 : 4.7) - D.tries * .35); W.face += clamp(wrap(Math.atan2(p.x - w.x, p.z - w.z) - W.face), -2.6 * dt, 2.6 * dt); w.x += Math.sin(W.face) * v * dt; w.z += Math.cos(W.face) * v * dt;
      if (d < 1.9 && P.safe <= 0) {
        D.tries++; G.tumbles++; P.safe = 1; music.bump(); cam.shake = .4; burst(p, 30, 0xffffff, 5, .8); ice.reset(); p.set(mid.x, world.pondY, mid.z); P.vx = P.vz = P.vy = 0; P.stun = .8; D.safe = mid; D.t = 0; wolfToBank();
        say([['Duck', input.touch ? 'Not that way! Throw something at him, dear!' : 'Not that way! Throw something at him, dear! Press F!']]); return;
      }
    }
    // he leaps the gaps, and the ice gives way behind him
    const on = pondD(w) < 21, t = on && ice.at(w.x, w.z); if (t) ice.crack(t, .55); w.y = lerp(w.y, on ? world.pondY + (t ? 0 : .8) : Math.max(heightAt(w.x, w.z), world.pondY), damp(9, dt));
    wolf.root.rotation.set(0, W.face, 0); W.vel = new V3((w.x - ox) / Math.max(dt, .001), 0, (w.z - oz) / Math.max(dt, .001)); wolf.update(dt, v);
  }
  function landed() {
    D.mode = 'dunk'; D.sink = 0; W.mode = 'off'; const w = wolf.root.position, k = pondD(w); if (k > 17) { w.x = pond.x + (w.x - pond.x) * 13 / k; w.z = pond.z + (w.z - pond.z) * 13 / k; }
    P.face = Math.atan2(w.x - p.x, w.z - p.z); cam.yaw = P.face + .32; cam.pitch = .24;
    for (const t of ice.tiles) if (t.kind !== 'gap' && flat(t, w) < 5) ice.crack(t, .05);
    burst(w, 60, 0xbfe0e8, 6, 1.1); music.puff(1, 380, .7); music.bump(); music.layer('wolf', 0); duck.flap = 0;
    at(duck, p.x + 1.2, p.z + 1, 0); goal('The Duck on the Ice', 'Safe on dry land', null); hud.card('Splash!', 'The ice was never meant for wolves');
    say([['Duck', 'Well! He swims like a sofa.'], ['Wolf', 'B-b-brrr. This never happened.'], ['Duck', 'Thank you, Peter. I shall be in the reeds, being nobody in particular.'], ['Sasha', 'He’s climbing out! He’s heading for the big tree, and the cat is still up there!']], () => g.startDusk(true));
  }
  const hideDuck = () => { at(duck, 62, 11, 2.4); duck.flap = 0; };

  // ---------- 4. the wolf's clues ----------
  const clueUses = CLUES.map(c => ({ x: c.x, z: c.z, r: 2.8, label: 'Look closer', when: () => !G.clues.has(c.id) && !['ice', 'cat'].includes(G.phase), go() {
    G.clues.add(c.id); const n = G.clues.size; music.run('french_horn', 55, [0, 3, 7].slice(0, 1 + n % 3), .25, .5); burst(new V3(c.x, heightAt(c.x, c.z) + .6, c.z), 26, C.gold, 3, 1, 2); hud.card(FOUND[c.id][0], `Wolf clue ${n} of ${CLUES.length}`);
    say([...FOUND[c.id][1], ...(n === CLUES.length ? [['Peter', 'He listens at our window. He dances. He practises. Sasha, he doesn’t want to eat anybody…'], ['Sasha', '…he wants to play!']] : [])]);
  } }));
  function glints(dt) { for (const c of CLUES) if (!G.clues.has(c.id) && flat(c, p) < 45 && Math.random() < dt * 2.2) burst(new V3(c.x, heightAt(c.x, c.z) + .5, c.z), 2, C.gold, .8, 1.3, -.6); }
  const notebook = () => `<h3>Wolf notebook, ${G.clues.size} of ${CLUES.length}</h3><ul class="clues">${CLUES.map(c => G.clues.has(c.id) ? `<li>${FOUND[c.id][0]}</li>` : `<li class="no">Something ${FOUND[c.id][2]}</li>`).join('')}</ul>`;

  return {
    N, K, D, startSneak, endSneak, startCat, startIce, treeCat, hideDuck, shoo, trail, iceGround, notebook,
    allClues: () => G.clues.size === CLUES.length,
    uses: [{ x: mid.x, z: mid.z, r: 2.7, label: 'Pick up the duck', when: () => G.phase === 'ice' && D.mode === 'cross' && P.stun <= 0, go: pickUp }, ...clueUses],
    /** Top speed right now: Peter tiptoes in the garden and is careful with a duck in his arms. */
    speed: () => N.on ? 3.5 : G.phase === 'ice' && D.mode === 'carry' ? 7.9 : 8.6,
    /** Snowballs thrown at a stalking cat from too far away miss: he sees them coming. */
    dodges: l => G.phase === 'cat' && l > 12,
    stop() { endSneak(); bird.perched = false; cat.root.rotation.x = 0; music.layer('chase', 0); },
    wake() { if (N.on && !N.deep) caught(); },
    update(dt) {
      glints(dt); if (N.on) sneak(dt); if (G.phase === 'cat') chase(dt); else if (G.phase === 'ice') onIce(dt); else if (ice.broken) ice.update(dt);
      const zz = grandfather.pose === 'sit' && (!N.on || N.snore);
      zs.forEach((s, i) => { s.visible = zz; if (!zz) return; const u = (G.t * .38 + i / 3) % 1; s.position.set(4.2 + Math.sin(u * 6 + i) * .25, heightAt(4.2, 25.2) + 2.5 + u * 1.7, 25.2); s.scale.setScalar(.3 + u * .5); s.material.opacity = 1 - u * u; });
      key.rotation.y = -1.2 + Math.sin(G.t * 2) * .5;
    },
  };
}
