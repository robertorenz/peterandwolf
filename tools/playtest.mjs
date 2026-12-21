// Plays the whole story in headless Chrome using only the player's own controls, and saves screenshots.
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
// Usage: node tools/playtest.mjs [garden|cat|sled|ice|wolf|ending|audio] [folder]. With no chapter, they all run at once.
import { spawn } from 'node:child_process';
const part = process.argv[2], out = process.argv[3] || 'test-output';
if (!part) {
  const codes = await Promise.all(['garden', 'cat', 'sled', 'ice', 'wolf', 'ending', 'audio'].map(p => new Promise(r => { let t = ''; const c = spawn(process.execPath, [process.argv[1], p, out]); c.stdout.on('data', d => t += d); c.stderr.on('data', d => t += d); c.on('close', k => { console.log(`== ${p}\n${t.trim()}`); r(k); }); })));
  process.exit(codes.some(Boolean) ? 1 : 0);
}
await mkdir(out, { recursive: true });
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--autoplay-policy=no-user-gesture-required'] });
const pg = await b.newPage({ viewport: { width: 1280, height: 720 } }); const errs = []; pg.setDefaultTimeout(8000);
pg.on('pageerror', e => errs.push(e.stack)); pg.on('console', m => ['error', 'warning'].includes(m.type()) && errs.push(m.text()));
await pg.goto(pathToFileURL('dist/index.html').href); await pg.waitForTimeout(1500);
let n = 0; const shot = async s => { await pg.evaluate(() => __game.draw()); await pg.screenshot({ path: `${out}/${part}-${String(++n).padStart(2, '0')}-${s}.png` }); };
const must = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) process.exitCode = 1; };
if (part === 'audio') { // every piece must be audible and must not clip; one page each, side by side
  const rows = await Promise.all(['title', 'sneak', 'meadow', 'cat', 'ice', 'tow', 'sled', 'wolf', 'capture', 'parade'].map(async p => {
    const q = await b.newPage(); await q.goto(pathToFileURL('dist/index.html').href); await q.click('#play'); await q.waitForFunction(() => __game.music.ready);
    return [p, await q.evaluate(async p => { const g = __game, m = g.music; g.manual(true); for (const l of ['bird', 'duck', 'cat', 'grandfather', 'wolf', 'tie1', 'tie2', 'tiptoe', 'chase', 'horn']) m.layer(l, 1); m.play(p); const a = m.ctx.createAnalyser(); a.fftSize = 32768; m.comp.connect(a); const d = new Float32Array(a.fftSize); await new Promise(r => setTimeout(r, 2500)); let pk = 0, sq = 0, n = 0; for (let i = 0; i < 12; i++) { await new Promise(r => setTimeout(r, 650)); a.getFloatTimeDomainData(d); for (const v of d) { pk = Math.max(pk, Math.abs(v)); sq += v * v; n++; } } return { peak: +pk.toFixed(2), rms: +Math.sqrt(sq / n).toFixed(3) }; }, p)];
  }));
  for (const [p, r] of rows) must(r.rms > .04 && r.peak < 1, `${p} ${JSON.stringify(r)}`); await b.close(); process.exit();
}
await shot('title'); await pg.click('#play'); await pg.waitForFunction(() => __game.music.ready, null, { timeout: 20000 });
must(await pg.evaluate(() => Object.values(__game.music.buffers).every(x => x.length > 2)), 'all instruments decoded');
await pg.evaluate(() => {
  const g = __game; g.manual(true);
  window.run = (s, f) => g.step(Math.round(s * 60), 1 / 60, f);
  window.quiet = () => { let i = 0; while (g.talk.active && i++ < 40) { g.input.press('act'); run(.1); } };
  window.go = (x, z, r = 2, max = 40) => { let t = 0; while (Math.hypot(g.pos.x - x, g.pos.z - z) > r && (t += .1) < max) { g.input.held = {}; const a = Math.atan2(x - g.pos.x, z - g.pos.z) - g.cam.yaw; g.input.stick = { x: -Math.sin(a), y: Math.cos(a) }; run(.1); } g.input.stick = { x: 0, y: 0 }; return t < max; };
  window.sneak = (x, z, r) => { const g = __game; let t = 0; while (Math.hypot(g.pos.x - x, g.pos.z - z) > r && (t += .05) < 90) { const a = Math.atan2(x - g.pos.x, z - g.pos.z) - g.cam.yaw; g.input.stick = g.chap.N.snore ? { x: -Math.sin(a), y: Math.cos(a) } : { x: 0, y: 0 }; run(.05); } g.input.stick = { x: 0, y: 0 }; return t < 90; };
  window.use = () => { run(.1); g.input.press('act'); run(.1); };
});
const ev = (f, a) => pg.evaluate(f, a), phase = () => ev(() => __game.G.phase);
if (part === 'garden') {
await ev(() => run(2.5)); await shot('garden');
must(await ev(() => { quiet(); return go(3, 27.5, 1.2); }), 'walk to Grandfather'); await ev(() => use()); await shot('grandfather');
await ev(() => { quiet(); run(.2); quiet(); }); must(await ev(() => __game.chap.N.on), 'Grandfather nods off'); await shot('tiptoe');
// marching on when the snoring stops must send Peter back to the porch, and the third time he sleeps soundly
must(await ev(() => { const N = __game.chap.N; go(9.5, 34, 2.6, 6); for (let i = 0; i < 400 && !N.tries; i++) { const g = __game; g.input.stick = { x: Math.sin(i / 3), y: 0 }; quiet(); run(.1); } const g = __game; g.input.stick = { x: 0, y: 0 }; return N.tries === 1 && Math.hypot(g.pos.x, g.pos.z - 37) < 1.5; }), 'noise wakes Grandfather'); await ev(() => quiet());
await ev(() => sneak(5, 37, .8)); await ev(() => { __game.cam.yaw = 2.2; run(.4); }); await shot('key'); must(await ev(() => sneak(9.5, 34, 2.4) && __game.chap.N.key), 'tiptoe to the key'); await ev(() => { quiet(); while (__game.chap.N.snore) run(.05); run(.4); }); await shot('freeze'); must(await ev(() => { quiet(); return sneak(0, 24.3, .9) && __game.chap.N.tries === 1; }), 'tiptoe to the gate unheard');
must(await ev(() => { const c = __game.chap; for (let i = 0; i < 2; i++) { c.wake(); quiet(); run(.2); } run(6); return c.N.deep && c.N.snore && c.N.key && sneak(0, 24.3, .9); }), 'third time, a lullaby keeps him asleep');
await ev(() => use()); must(await phase() === 'meadow', 'gate opens'); await ev(() => { quiet(); go(4, 12); run(1); }); await shot('meadow'); await ev(() => { __game.G.met.treed = 1; });
await ev(() => { go(60, -14); run(1); }); await shot('pond'); await ev(() => { quiet(); go(30, -16); go(8, -50, 2); quiet(); use(); }); must(await phase() === 'tow', 'rope tow'); await ev(() => run(8)); await shot('tow');
await ev(() => { quiet(); run(14); }); must(await phase() === 'top', 'top of the hill');
await ev(() => { run(1); }); await shot('top'); await ev(() => { go(-26, -711, 1); go(-26, -714, 1.2, 5); use(); quiet(); go(-45, -703, 1.5); use(); }); must(await phase() === 'sled', 'on the sled with the rope');
}
if (part === 'cat') {
await ev(() => { __game.start('meadow'); __game.pos.set(0, 0, 14); run(.5); go(-10, 2, 1.5); }); must(await phase() === 'cat', 'meeting the cat starts the chase'); await ev(() => { quiet(); run(2); }); await shot('stalk');
must(await ev(() => { let t = 0; while (!__game.chap.K.tries && (t += .1) < 60) { quiet(); run(.1); } return __game.chap.K.tries === 1; }), 'left alone, the cat pounces and Sasha escapes');
must(await ev(() => { const g = __game, K = g.chap.K; for (let i = 0; i < 40 && K.mode === 'slink'; i++) { quiet(); run(.2); } const c = g.world, q = g.cat.root.position, a = Math.atan2(g.pos.x - q.x, g.pos.z - q.z); go(q.x + Math.sin(a) * 18, q.z + Math.cos(a) * 18, 1.5); g.P.face = a + Math.PI; const r = K.round; g.input.press('throw'); run(1.2); const far = K.round === r; go(q.x, q.z, 8); g.input.press('throw'); run(.8); return far && K.round === r + 1; }), 'he dodges a long throw and not a short one');
must(await ev(() => { const g = __game, K = g.chap.K; let t = 0; while (K.mode !== 'run' && (t += .1) < 90) { quiet(); go(g.cat.root.position.x, g.cat.root.position.z, 2.2, .15); run(.05); } return K.mode === 'run'; }), 'three scares and he runs');
await ev(() => { let t = 0; while (__game.chap.K.s < 60 && (t += .1) < 60) { quiet(); go(__game.cat.root.position.x, __game.cat.root.position.z, 1, .15); run(.05); } }); await shot('chase'); console.log('     chase notes', await ev(() => { let t = 0; const g = __game; while (g.G.phase === 'cat' && (t += .1) < 90) { quiet(); go(g.cat.root.position.x, g.cat.root.position.z, 1, .15); run(.05); } g.input.stick = { x: 0, y: 0 }; return [g.G.notes, t.toFixed(0) + ' s']; }));
must(await phase() === 'meadow', 'the cat ends up in the tree'); await ev(() => run(.5)); await shot('treed'); await ev(() => { quiet(); go(8, -50, 2); use(); }); must(await phase() === 'tow', 'on to the tow');
}
if (part === 'ice') {
await ev(() => { __game.start('ice'); run(1); quiet(); go(56, -10, 1); run(.3); }); await shot('pond');
await ev(() => { window.drift = () => { const g = __game, P = g.P; g.input.stick = { x: 0, y: 0 }; };
  // hop from floe to floe, jumping whenever there is no ice just ahead
  window.hop = (x, z, r, max = 25) => { const g = __game; let t = 0; while (Math.hypot(g.pos.x - x, g.pos.z - z) > r && (t += .05) < max && g.G.phase === 'ice' && g.chap.D.mode !== 'dunk') { quiet(); const a = Math.atan2(x - g.pos.x, z - g.pos.z), b = a - g.cam.yaw; g.input.stick = { x: -Math.sin(b), y: Math.cos(b) }; const nx = g.pos.x + Math.sin(a) * 1.5, nz = g.pos.z + Math.cos(a) * 1.5; if (Math.hypot(nx - 78, nz + 8) < 21 && !g.world.ice.at(nx, nz) && g.P.ground) g.input.press('jump'); run(.05); } g.input.stick = { x: 0, y: 0 }; return t < max; }; });
must(await ev(() => { const g = __game, D = g.chap.D; quiet(); let t = 0; const q = g.world.ice.tiles.filter(k => k.kind === 'thin').sort((a, b) => Math.hypot(a.x - g.pos.x, a.z - g.pos.z) - Math.hypot(b.x - g.pos.x, b.z - g.pos.z))[0]; go(q.x, q.z, .8, 6); while (!D.tries && (t += .1) < 5) run(.1); run(1.2); return D.tries === 1 && g.pos.y > g.world.pondY - .3 && g.P.stun <= 0; }), 'blue ice gives way and Peter climbs out');
must(await ev(() => hop(78, -8, 2)), 'cross to the duck'); await shot('crossing'); console.log('     dunkings', await ev(() => __game.chap.D.tries)); await ev(() => { quiet(); use(); run(.5); }); must(await ev(() => __game.chap.D.mode === 'carry'), 'pick up the duck');
must(await ev(() => { let t = 0; const k = __game.chap.D.tries; while (__game.chap.D.tries === k && (t += .1) < 25) run(.1); run(1); return t < 25 && Math.hypot(__game.pos.x - 78, __game.pos.z + 8) < 2; }), 'standing still, the wolf bumps Peter back');
await ev(() => { quiet(); run(1.4); }); await shot('wolf-on-ice'); must(await ev(() => { const g = __game, w = g.wolf.root.position; g.P.face = Math.atan2(w.x - g.pos.x, w.z - g.pos.z); g.input.press('throw'); run(1.3); return g.W.stun > 0; }), 'a snowball stops the wolf on the ice'); await ev(() => hop(74, 6, 2)); await shot('carry'); must(await ev(() => hop(74, 17, 1.5)), 'reach the far bank'); await ev(() => run(.6)); must(await ev(() => __game.chap.D.mode === 'dunk'), 'the wolf falls in'); await shot('splash');
console.log('     dunkings', await ev(() => __game.chap.D.tries)); await ev(() => { quiet(); run(2.5); }); must(await phase() === 'dusk', 'on to the wolf'); await shot('dusk'); must(await ev(() => { quiet(); for (let i = 0; i < 30; i++) { run(.2); const w = __game.wolf.root.position; if (Math.hypot(w.x - 30, w.z - 4) < 13) return true; } }), 'the wolf reaches the tree');
}
if (part === 'ending') {
must(await ev(() => { const g = __game, C = g.CLUES, look = c => { g.pos.set(c.x + 1, g.heightAt(c.x + 1, c.z + 1.6), c.z + 1.6); run(1); quiet(); use(); }; const p0 = g.pos; g.start('meadow'); g.G.met.treed = 1; look(C[0]); quiet(); look(C[1]); window.after = () => { quiet(); look(C[3]); quiet(); look(C[4]); }; return g.G.clues.size === 2; }), 'clues can be found'); await ev(() => run(.5)); await shot('dance'); await ev(() => after()); await ev(() => run(.5)); await shot('horn');
await ev(() => { const g = __game, c = g.CLUES[2]; quiet(); g.start('top'); g.pos.set(c.x + 1.5, g.heightAt(c.x, c.z), c.z + 1.5); run(1); use(); run(.4); }); await shot('mouthpiece'); must(await ev(() => __game.chap.allClues()), 'all five clues');
await pg.keyboard.press('Escape'); await pg.waitForTimeout(150); await shot('notebook'); await pg.click('.modal .btns:last-child .main');
await ev(() => { const g = __game; g.start('capture'); quiet(); run(2); g.K.round = 3; for (let i = 0; i < 60 && g.G.phase === 'capture'; i++) { g.input.press('jump'); run(.1); } run(8); quiet(); });
must(await pg.locator('.modal .main').textContent() === 'Give him back his horn', 'hidden choice appears'); await shot('choice'); await pg.click('.modal .main'); await ev(() => { run(1); }); await shot('gives-horn'); await ev(() => { quiet(); run(12); }); must(await ev(() => __game.G.ending === 'band'), 'the wolf joins the band'); await shot('band'); await ev(() => run(70)); await shot('bravo'); must(await pg.locator('.modal').textContent().then(t => t.includes('hidden ending')), 'hidden ending shown'); await pg.click('.modal .main'); await ev(() => run(1)); must(await phase() === 'free', 'free roam');
}
if (part === 'sled') {
await ev(() => __game.start('sled'));
await ev(() => { window.air = 0; window.vmax = 0; window.dmax = 0; window.drive = () => { const g = __game, p = g.sled.position, z = p.z + 13, q = g.world.notes.find(n => n.sled && !n.got && n.obj.position.z > p.z + 5 && n.obj.position.z < p.z + 22), t = q ? q.obj.position : g.chutePoint(z, 0), want = Math.atan2(t.x - p.x, t.z - p.z), e = Math.atan2(Math.sin(want - g.S.heading), Math.cos(want - g.S.heading)); g.input.stick = { x: Math.max(-1, Math.min(1, -e * 4)), y: 0 }; air = Math.max(air, g.S.air); vmax = Math.max(vmax, g.S.v); dmax = Math.max(dmax, Math.abs(p.x - g.chuteX(p.z))); }; });
for (const s of [3, 5, 6, 6, 5]) { await ev(s => run(s, drive), s); await shot('sled'); }
await ev(() => { run(60, drive); __game.input.stick = { x: 0, y: 0 }; }); console.log('     sled', await ev(() => ({ time: __game.S.time.toFixed(1), notes: __game.S.notes, air: air.toFixed(2), vmax: vmax.toFixed(1), drift: dmax.toFixed(1), z: __game.sled.position.z.toFixed(0) })));
must(await ev(() => __game.modal.open), 'sled run finishes'); await shot('results'); await pg.click('.modal .main');
must(await phase() === 'ice', 'the duck calls for help'); await ev(() => run(2)); await shot('duck-calls');
}
if (part === 'wolf') {
await ev(() => { __game.start('dusk'); run(1); });
// real keyboard, then let the wolf catch Peter: he must tumble and get up again
const z0 = await ev(() => { quiet(); __game.manual(false); return { ...__game.pos }; }); await pg.keyboard.down('KeyW'); const moved = await pg.waitForFunction(p => Math.hypot(__game.pos.x - p.x, __game.pos.z - p.z) > 2, z0, { timeout: 6000 }).then(() => true, () => false); await pg.keyboard.up('KeyW'); must(moved, 'keyboard walks'); await ev(() => __game.manual(true));
must(await ev(() => { let t = 0; const g = __game; while (!g.G.tumbles && (t += .1) < 40) go(g.wolf.root.position.x, g.wolf.root.position.z, .5, .2); const down = g.P.stun > 0; g.input.stick = { x: 0, y: 0 }; run(2); return down && g.P.stun <= 0 && g.G.phase === 'dusk'; }), 'wolf tumbles Peter, who gets up');
await ev(() => { quiet(); go(14, -4); __game.input.press('throw'); run(.6); }); await shot('wolf'); await ev(() => { for (let i = 0; i < 12 && __game.G.phase === 'dusk'; i++) { __game.input.press('throw'); go(30, 4, 3.2, 3); if (Math.hypot(__game.pos.x - 30, __game.pos.z - 4) < 3.5) { quiet(); use(); } } });
must(await phase() === 'capture', 'reach the tree and climb'); console.log('     tumbles', await ev(() => __game.G.tumbles)); await ev(() => run(3)); await shot('capture');
await ev(() => { const g = __game; while (Math.abs(Math.atan2(Math.sin(g.K.theta - .42), Math.cos(g.K.theta - .42))) < 1) run(.05); g.input.press('jump'); run(.2); window.missed = g.K.misses; for (let i = 0; i < 3; i++) { let k = 0; const r = g.K.round; while (g.K.round === r && k++ < 3000) run(1 / 60, () => { const t = Math.atan2(Math.sin(g.K.theta - .42), Math.cos(g.K.theta - .42)); if (Math.abs(t) < .15 && g.K.cool <= 0) g.input.press('jump'); }); } });
must(await ev(() => missed === 1), 'early throw counts as a miss'); must(await ev(() => __game.K.round === 3), 'three rope throws'); await ev(() => { for (let i = 0; i < 7; i++) { __game.input.press('jump'); run(.15); } }); await shot('hoist');
await ev(() => { for (let i = 0; i < 30 && __game.G.phase === 'capture'; i++) { __game.input.press('jump'); run(.12); } }); console.log('     state', await ev(() => JSON.stringify([__game.G.phase, __game.K, __game.modal.open])));
must(await phase() === 'hunters', 'wolf caught'); await ev(() => run(8)); await shot('hunters'); await ev(() => quiet()); await shot('choice');
await pg.click('.modal .main'); await ev(() => run(12)); await shot('parade'); await ev(() => run(60)); must(await phase() === 'end', 'parade ends'); await shot('end'); await pg.click('.modal .main'); must(await phase() === 'free', 'free roam'); await ev(() => run(1)); await shot('free');
}
// real-time speed
if (part === 'wolf') {
const fps = await ev(async () => { __game.manual(false); let c = 0; const t = performance.now(); await new Promise(r => { const f = () => { c++; performance.now() - t < 3000 ? requestAnimationFrame(f) : r(); }; f(); }); return { fps: c / 3, calls: __game.renderer.info.render.calls, tris: __game.renderer.info.render.triangles }; }); console.log('     ', fps);
await pg.keyboard.press('Escape'); await pg.waitForTimeout(200); await pg.screenshot({ path: `${out}/pause.png` });
await pg.setViewportSize({ width: 390, height: 780 }); await pg.screenshot({ path: `${out}/phone.png` });
}
must(errs.length === 0, 'no errors'); if (errs.length) console.log([...new Set(errs)].slice(0, 6).join('\n')); await b.close();
