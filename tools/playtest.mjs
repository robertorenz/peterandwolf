// Plays the whole story in headless Chrome using only the player's own controls, and saves screenshots.
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
// Usage: node tools/playtest.mjs [garden|sled|wolf|audio] [folder]. With no chapter, all four run at once.
import { spawn } from 'node:child_process';
const part = process.argv[2], out = process.argv[3] || 'test-output';
if (!part) {
  const codes = await Promise.all(['garden', 'sled', 'wolf', 'audio'].map(p => new Promise(r => { let t = ''; const c = spawn(process.execPath, [process.argv[1], p, out]); c.stdout.on('data', d => t += d); c.stderr.on('data', d => t += d); c.on('close', k => { console.log(`== ${p}\n${t.trim()}`); r(k); }); })));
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
  const rows = await Promise.all(['title', 'meadow', 'tow', 'sled', 'wolf', 'capture', 'parade'].map(async p => {
    const q = await b.newPage(); await q.goto(pathToFileURL('dist/index.html').href); await q.click('#play'); await q.waitForFunction(() => __game.music.ready);
    return [p, await q.evaluate(async p => { const g = __game, m = g.music; g.manual(true); for (const l of ['bird', 'duck', 'cat', 'grandfather', 'wolf', 'tie1', 'tie2']) m.layer(l, 1); m.play(p); const a = m.ctx.createAnalyser(); a.fftSize = 32768; m.comp.connect(a); const d = new Float32Array(a.fftSize); await new Promise(r => setTimeout(r, 2500)); let pk = 0, sq = 0, n = 0; for (let i = 0; i < 12; i++) { await new Promise(r => setTimeout(r, 650)); a.getFloatTimeDomainData(d); for (const v of d) { pk = Math.max(pk, Math.abs(v)); sq += v * v; n++; } } return { peak: +pk.toFixed(2), rms: +Math.sqrt(sq / n).toFixed(3) }; }, p)];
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
  window.use = () => { run(.1); g.input.press('act'); run(.1); };
});
const ev = (f, a) => pg.evaluate(f, a), phase = () => ev(() => __game.G.phase);
if (part === 'garden') {
await ev(() => run(2.5)); await shot('garden');
must(await ev(() => { quiet(); return go(3, 27.5, 1.2); }), 'walk to Grandfather'); await ev(() => use()); await shot('grandfather');
await ev(() => { quiet(); go(0, 24.5, .8); use(); }); must(await phase() === 'meadow', 'gate opens'); await ev(() => { quiet(); go(0, 12); run(1); }); await shot('meadow');
await ev(() => { go(60, -14); run(1); }); await shot('pond'); await ev(() => { quiet(); go(30, -16); go(8, -50, 2); quiet(); use(); }); must(await phase() === 'tow', 'rope tow'); await ev(() => run(8)); await shot('tow');
await ev(() => { quiet(); run(14); }); must(await phase() === 'top', 'top of the hill');
await ev(() => { run(1); }); await shot('top'); await ev(() => { go(-26, -711, 1); go(-26, -714, 1.2, 5); use(); quiet(); go(-45, -703, 1.5); use(); }); must(await phase() === 'sled', 'on the sled with the rope');
}
if (part === 'sled') {
await ev(() => __game.start('sled'));
await ev(() => { window.air = 0; window.vmax = 0; window.dmax = 0; window.drive = () => { const g = __game, p = g.sled.position, z = p.z + 13, q = g.world.notes.find(n => n.sled && !n.got && n.obj.position.z > p.z + 5 && n.obj.position.z < p.z + 22), t = q ? q.obj.position : g.chutePoint(z, 0), want = Math.atan2(t.x - p.x, t.z - p.z), e = Math.atan2(Math.sin(want - g.S.heading), Math.cos(want - g.S.heading)); g.input.stick = { x: Math.max(-1, Math.min(1, -e * 4)), y: 0 }; air = Math.max(air, g.S.air); vmax = Math.max(vmax, g.S.v); dmax = Math.max(dmax, Math.abs(p.x - g.chuteX(p.z))); }; });
for (const s of [3, 5, 6, 6, 5]) { await ev(s => run(s, drive), s); await shot('sled'); }
await ev(() => { run(60, drive); __game.input.stick = { x: 0, y: 0 }; }); console.log('     sled', await ev(() => ({ time: __game.S.time.toFixed(1), notes: __game.S.notes, air: air.toFixed(2), vmax: vmax.toFixed(1), drift: dmax.toFixed(1), z: __game.sled.position.z.toFixed(0) })));
must(await ev(() => __game.modal.open), 'sled run finishes'); await shot('results'); await pg.click('.modal .main');
must(await phase() === 'dusk', 'wolf arrives'); await ev(() => run(2)); await shot('dusk');
}
if (part === 'wolf') {
await ev(() => { __game.start('dusk'); run(1); });
// real keyboard, then let the wolf catch Peter: he must tumble and get up again
const z0 = await ev(() => { quiet(); __game.manual(false); return { ...__game.pos }; }); await pg.keyboard.down('KeyW'); await pg.waitForTimeout(700); await pg.keyboard.up('KeyW');
must(await ev(p => Math.hypot(__game.pos.x - p.x, __game.pos.z - p.z) > 2, z0), 'keyboard walks'); await ev(() => __game.manual(true));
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
