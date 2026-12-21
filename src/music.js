// An adaptive orchestra. All tunes are original; each character keeps the instrument they have in the story.
import samples from '../assets/samples.json';

const PC = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
const midi = n => { const m = /^([A-G][#b]?)(\d)$/.exec(n); return PC[m[1]] + 12 * (+m[2] + 1); };
/** "D5:1 B4:.5 r:1 | ..." becomes [{n, at, len}] in beats. */
function tune(str) {
  let at = 0; const out = [];
  for (const tok of str.replace(/\|/g, ' ').trim().split(/\s+/)) { const [n, l] = tok.split(':'); const len = parseFloat(l); if (n !== 'r') out.push({ n: midi(n), at, len }); at += len; }
  out.total = at; return out;
}
const chord = name => { const m = /^([A-G][#b]?)(.*)$/.exec(name); const q = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 10], dim: [0, 3, 6], m7: [0, 3, 10] }[m[2]]; return { root: PC[m[1]], tones: q }; };
const near = (pc, lo) => lo + ((pc - lo) % 12 + 12) % 12;

// ---------- themes ----------
const PETER = 'D5:1 B4:.5 C5:.5 D5:1 G5:1 | F#5:.75 E5:.25 D5:1 B4:2 | E5:1 C5:.5 D5:.5 E5:1 A5:1 | G5:.75 F#5:.25 E5:1 D5:2 | D5:1 B4:.5 C5:.5 D5:1 B5:1 | Bb5:.75 G5:.25 Eb5:1 G5:2 | F#5:.5 E5:.5 D5:.5 C5:.5 A4:1 D5:1 | G5:3 r:1';
const PETER_CH = 'G Em C D G Eb D7 G'.split(' ');
const ANSWER = 'B4:1.5 C5:.5 B4:1 A4:1 | G4:1 B4:1 E5:2 | C5:1.5 B4:.5 A4:1 G4:1 | F#4:1 A4:1 D5:2 | E5:1 E5:.5 F#5:.5 G5:1 E5:1 | D5:1 B4:1 G4:2 | A4:.5 B4:.5 C5:.5 E5:.5 D5:1 F#4:1 | G4:3 r:1';
const ANSWER_CH = 'G Em Am D C G D7 G'.split(' ');
const BIRD = 'r:2 D6:.25 E6:.25 D6:.25 B5:.25 D6:1 | r:2 G5:.25 B5:.25 E6:.5 B5:1 | r:1 E6:.25 G6:.25 E6:.5 C6:2 | A5:.25 D6:.25 F#6:.5 D6:.5 A5:.5 F#5:2 | r:2 D6:.25 E6:.25 D6:.25 B5:.25 G6:1 | r:1 Eb6:.5 G6:.5 Eb6:2 | A5:.25 C6:.25 D6:.25 F#6:.25 A6:1 r:2 | G6:.5 D6:.5 B5:.5 D6:.5 G6:2';
const DUCK = 'B4:2 D5:1.5 C#5:.5 | B4:1 A4:1 G4:2 | r:1 C5:1.5 B4:.5 A4:1 | A4:3 r:1 | B4:2 D5:1.5 E5:.5 | Eb5:2 Bb4:2 | r:1 A4:1.5 B4:.5 C5:1 | B4:3 r:1';
const WOLF = 'C4:1.5 Eb4:.5 G4:2 | F#4:1.5 G4:.5 Eb4:2 | C4:1.5 D4:.5 Ab4:2 | G4:4 | C4:1.5 Eb4:.5 G4:1 C5:1 | B4:1.5 Ab4:.5 F4:2 | Eb4:1 F4:.5 F#4:.5 G4:1 B3:1 | C4:4';
const WOLF_CH = 'Cm Cm Ab G Cm Fm G7 Cm'.split(' ');
const shift = (list, n) => { const o = list.map(e => ({ ...e, n: e.n + n })); o.total = list.total; return o; };
const stretch = (list, k) => { const o = list.map(e => ({ ...e, at: e.at * k, len: e.len * k })); o.total = list.total * k; return o; };
const join = (a, b) => { const o = [...a, ...b.map(e => ({ ...e, at: e.at + a.total }))]; o.total = a.total + b.total; return o; };
const gap = n => { const o = []; o.total = n; return o; };
const major = list => { const o = list.map(e => ({ ...e, n: e.n + ([3, 8].includes(e.n % 12) ? 1 : e.n % 12 === 6 ? -1 : 0) })); o.total = list.total; return o; };

const CAT = 'A4:.5 C5:.5 B4:.5 G#4:.5 A4:1 E4:1 | G#4:.5 B4:.5 D5:.5 B4:.5 E5:2 | A4:.5 C5:.5 E5:.5 D#5:.5 E5:1 C5:1 | D5:.5 F5:.5 E5:.5 D5:.5 A4:2 | E5:.75 D#5:.25 E5:.5 C5:.5 A4:2 | F5:.75 E5:.25 D5:.5 C5:.5 A4:2 | G#4:.5 B4:.5 D5:.5 F5:.5 E5:1 D5:1 | C5:.5 B4:.5 A4:1 r:2';
const T = { peter: tune(PETER), answer: tune(ANSWER), bird: tune(BIRD), duck: tune(DUCK), wolf: tune(WOLF) };
const full = join(T.peter, T.answer), fullCh = [...PETER_CH, ...ANSWER_CH];
const sledTune = tune('D5:.5 D5:.25 E5:.25 F#5:.5 A5:.5 D6:1 A5:1 | B5:.5 G5:.5 E5:.5 G5:.5 F#5:1.5 E5:.5 | D5:.5 D5:.25 E5:.25 F#5:.5 A5:.5 C6:1 A5:1 | B5:.5 C6:.5 B5:.5 G5:.5 A5:2 | Bb5:.5 F5:.5 D5:.5 F5:.5 Bb5:1.5 A5:.5 | G5:.5 E5:.5 C5:.5 E5:.5 G5:1.5 F5:.5 | E5:.5 F#5:.5 G5:.5 A5:.5 B5:.5 A5:.5 G5:.5 E5:.5 | D5:1 D5:.5 D5:.5 D5:2');
const sledB = tune('F#5:2 B5:2 | A5:1.5 G5:.5 F#5:2 | G5:2 B5:2 | A5:3 r:1 | F#5:2 D6:2 | C6:1.5 B5:.5 G5:2 | E5:1 G5:1 F#5:1 E5:1 | A5:4');

// accompaniment styles: each returns notes for one bar
const styles = {
  oompah: (c, lo) => [0, 1, 2, 3].flatMap(b => b % 2 ? c.tones.map(t => ({ n: near(c.root + t, lo + 12), at: b, len: .4, v: .6 })) : [{ n: near(c.root + (b ? 7 : 0), lo - 12), at: b, len: .6, v: 1 }]),
  pad: (c, lo) => c.tones.map(t => ({ n: near(c.root + t, lo), at: 0, len: 4.1, v: .7 })),
  bass: (c, lo) => [{ n: near(c.root, lo), at: 0, len: 3.9, v: 1 }],
  arp: (c, lo) => [0, 1, 2, 3, 2, 1, 2, 1].map((s, i) => ({ n: near(c.root + (s === 3 ? 0 : c.tones[s]), lo + (s === 3 ? 12 : 0)), at: i / 2, len: 1.4, v: i ? .7 : 1 })),
  gallop: (c, lo) => [0, 1, 2, 3].flatMap(b => [0, .5, .75].map(o => ({ n: near(c.root + c.tones[o ? 1 + (b % 2) : 0], lo), at: b + o, len: .22, v: o ? .65 : 1 }))),
  creep: (c, lo) => [[0, 0], [1.5, 1], [2, 0], [3.5, 2]].map(([at, t]) => ({ n: near(c.root + c.tones[t], lo), at, len: .4, v: .9 })),
  drive: (c, lo) => Array.from({ length: 8 }, (_, i) => ({ n: near(c.root + c.tones[[0, 0, 1, 0, 2, 0, 1, 0][i]], lo), at: i / 2, len: .3, v: i % 4 ? .6 : 1 })),
  timp: (c, lo) => [{ n: near(c.root, lo), at: 0, len: 1, v: 1 }, { n: near(c.root + 7, lo - 5), at: 2, len: 1, v: .7 }],
  timpRoll: (c, lo) => Array.from({ length: 4 }, (_, i) => ({ n: near(c.root, lo), at: 3 + i / 4, len: .5, v: .3 + i * .14 })).concat({ n: near(c.root, lo), at: 0, len: 1.5, v: .8 }),
};
const drums = {
  march: [[0, 'snare', .9], [.75, 'snare', .4], [1, 'snare', .7], [2, 'snare', .9], [2.5, 'snare', .4], [2.75, 'snare', .4], [3, 'snare', .7], [0, 'bass', .9], [2, 'bass', .7]],
  gallop: [0, 1, 2, 3].flatMap(b => [[b, 'snare', .6], [b + .5, 'snare', .25], [b + .75, 'snare', .35]]).concat([[0, 'bass', .7], [2, 'bass', .5]]),
  tick: [[0, 'wood', .7], [1, 'wood', .4], [2, 'wood', .7], [3, 'wood', .4], [3.5, 'wood', .3]],
};
const P = (inst, src, gain, layer = 'base', o = {}) => ({ inst, src, gain, layer, ...o });
const PIECES = {
  title: { bpm: 84, key: 7, chords: fullCh, parts: [P('orchestral_harp', 'arp', .55, 'base', { lo: 55 }), P('string_ensemble_1', 'pad', .22, 'base', { lo: 55 }), P('violin', full, .4), P('string_ensemble_1', 'bass', .25, 'base', { lo: 40 })] },
  meadow: { bpm: 116, key: 7, chords: fullCh, parts: [P('pizzicato_strings', 'oompah', .62, 'base', { lo: 52 }), P('violin', join(T.peter, gap(32)), .42), P('string_ensemble_1', join(T.peter, T.answer), .26), P('string_ensemble_1', 'pad', .12, 'base', { lo: 55 }), P('clarinet', shift(join(gap(32), T.answer), -12), .3, 'cat'), P('flute', join(T.bird, gap(32)), .3, 'bird'), P('oboe', join(T.duck, gap(32)), .42, 'duck'), P('bassoon', 'oompah', .26, 'grandfather', { lo: 52 }), P('glockenspiel', shift(join(gap(32), T.answer), 12), .1)] },
  tow: { bpm: 92, key: 2, chords: 'D A Bm G D Em A7 D'.split(' '), parts: [P('orchestral_harp', 'arp', .6, 'base', { lo: 57 }), P('string_ensemble_1', 'pad', .3, 'base', { lo: 57 }), P('string_ensemble_1', 'bass', .25, 'base', { lo: 36 }), P('oboe', tune('F#5:2 E5:1 D5:1 | E5:3 C#5:1 | D5:2 F#5:2 | G5:3 r:1 | A5:2 F#5:1 D5:1 | E5:2 G5:2 | E5:1 D5:1 C#5:1 E5:1 | D5:4'), .42), P('flute', tune('r:4 | r:2 A5:.5 B5:.5 C#6:1 | r:4 | B5:.5 D6:.5 G6:1 D6:2 | r:4 | r:2 B5:.5 E6:.5 G6:1 | r:4 | A5:.5 D6:.5 F#6:.5 A6:.5 D6:2'), .22)] },
  sled: { bpm: 148, gain: .85, key: 2, chords: 'D G D7 A Bb C A7 D Bm A G A D C A7 A'.split(' '), drums: [['gallop', .34]], parts: [P('string_ensemble_1', 'gallop', .42, 'base', { lo: 50 }), P('pizzicato_strings', 'drive', .5, 'base', { lo: 38 }), P('trumpet', join(sledTune, gap(32)), .25), P('violin', join(sledTune, shift(sledB, 0)), .42), P('french_horn', shift(join(gap(32), sledB), -12), .42), P('glockenspiel', shift(join(sledTune, gap(32)), 12), .11), P('timpani', 'timp', .55, 'base', { lo: 38 }), P('french_horn', tune('D4:1.5 F4:.5 A4:2 | G#4:1.5 A4:.5 F4:2'), .55, 'wolf')] },
  wolf: { bpm: 78, key: 0, minor: true, chords: WOLF_CH, parts: [P('tremolo_strings', 'pad', .34, 'base', { lo: 48 }), P('string_ensemble_1', 'bass', .3, 'base', { lo: 36 }), P('timpani', 'timpRoll', .42, 'base', { lo: 36 }), P('pizzicato_strings', 'creep', .5, 'base', { lo: 48 }), P('french_horn', T.wolf, .62), P('french_horn', shift(T.wolf, -12), .4), P('clarinet', tune('r:4 | r:2 C5:.25 Eb5:.25 D5:.25 C5:.25 r:1 | r:4 | r:1 G4:.5 B4:.5 D5:.5 B4:.5 r:1 | r:16'), .3)] },
  capture: { bpm: 126, gain: .85, key: 0, minor: true, chords: WOLF_CH, drums: [['tick', .5], ['gallop', .26, 'tie2']], parts: [P('string_ensemble_1', 'drive', .36, 'base', { lo: 36 }), P('pizzicato_strings', 'drive', .55, 'base', { lo: 48 }), P('french_horn', T.wolf, .5), P('timpani', 'timp', .5, 'base', { lo: 36 }), P('flute', tune('r:2 G5:.25 C6:.25 Eb6:.25 C6:.25 G5:1 | r:2 G5:.25 C6:.25 Eb6:.5 D6:1 | r:2 Ab5:.25 C6:.25 Eb6:1 r:.5 | G6:.25 F6:.25 D6:.25 B5:.25 G5:1 r:2'), .28), P('violin', shift(T.wolf, 12), .32, 'tie1'), P('trumpet', T.wolf, .24, 'tie2'), P('tremolo_strings', 'pad', .3, 'tie1', { lo: 60 })] },
  sneak: { bpm: 96, key: 4, minor: true, chords: 'Em Em Am B7 Em C B7 Em'.split(' '), parts: [P('tremolo_strings', 'pad', .16, 'base', { lo: 52 }), P('orchestral_harp', 'bass', .3, 'base', { lo: 40 }), P('pizzicato_strings', 'creep', .75, 'tiptoe', { lo: 52 }), P('bassoon', tune('E3:1 r:.5 G3:.5 F#3:1 E3:1 | B2:2 r:2 | A3:1 r:.5 C4:.5 B3:1 A3:1 | F#3:2 r:2 | E3:1 r:.5 G3:.5 B3:1 G3:1 | C4:1 B3:1 A3:1 G3:1 | F#3:1 A3:1 D#3:1 F#3:1 | E3:3 r:1'), .5, 'tiptoe')] },
  cat: { bpm: 132, key: 9, minor: true, chords: 'Am E7 Am Dm Am F E7 Am'.split(' '), drums: [['tick', .4], ['gallop', .3, 'chase']], parts: [P('pizzicato_strings', 'oompah', .7, 'base', { lo: 50 }), P('clarinet', tune(CAT), .55), P('string_ensemble_1', 'gallop', .34, 'chase', { lo: 52 }), P('timpani', 'timp', .45, 'chase', { lo: 36 }), P('violin', shift(tune(CAT), 12), .3, 'chase'), P('flute', tune('r:2 E6:.25 C6:.25 A5:.5 E6:1 | r:4 | r:2 A5:.25 C6:.25 E6:1 r:.5 | r:4'), .24)] },
  ice: { bpm: 88, key: 11, minor: true, chords: 'Bm Bm G F# Bm Em F#7 Bm'.split(' '), drums: [['tick', .4, 'wolf']], parts: [P('orchestral_harp', 'arp', .6, 'base', { lo: 59 }), P('glockenspiel', 'arp', .07, 'base', { lo: 78 }), P('tremolo_strings', 'pad', .26, 'base', { lo: 52 }), P('string_ensemble_1', 'bass', .3, 'base', { lo: 38 }), P('oboe', tune('F#5:2 D5:1 E5:1 | D5:3 B4:1 | G5:1.5 F#5:.5 D5:2 | C#5:4 | D5:1 F#5:1 B5:2 | G5:1.5 F#5:.5 E5:2 | E5:1 C#5:1 A#4:1 C#5:1 | B4:3 r:1'), .5), P('french_horn', shift(T.wolf, -1), .5, 'wolf'), P('pizzicato_strings', 'drive', .5, 'wolf', { lo: 47 }), P('timpani', 'timp', .5, 'wolf', { lo: 36 })] },
  parade: { bpm: 108, gain: .6, key: 7, chords: fullCh, drums: [['march', .5]], cymbal: true, parts: [P('string_ensemble_1', 'gallop', .16, 'base', { lo: 55 }), P('bassoon', 'oompah', .42, 'base', { lo: 52 }), P('pizzicato_strings', 'oompah', .42, 'base', { lo: 52 }), P('french_horn', shift(full, -12), .5, 'horn'), P('trumpet', full, .28), P('violin', shift(full, 0), .36), P('string_ensemble_1', shift(full, -12), .26), P('french_horn', shift(major(join(T.wolf, T.wolf)), 7 - 12), .3), P('flute', join(T.bird, T.bird), .26), P('oboe', join(T.duck, gap(32)), .22), P('clarinet', shift(join(gap(32), T.peter), 0), .2), P('glockenspiel', shift(full, 12), .1), P('timpani', 'timp', .5, 'base', { lo: 38 })] },
};
// short calls each character plays when they speak (semitones above the current key)
const CALLS = {
  Peter: ['violin', 67, [[0, .2], [4, .2], [7, .35], [12, .5]]], Sasha: ['flute', 79, [[7, .1], [9, .1], [7, .1], [4, .1], [12, .4]]], Duck: ['oboe', 67, [[7, .35], [6, .15], [7, .2], [4, .5]]],
  Cat: ['clarinet', 60, [[0, .14], [4, .14], [3, .14], [7, .3]]], Grandfather: ['bassoon', 43, [[0, .3], [4, .15], [5, .15], [7, .3], [0, .5]]], Wolf: ['french_horn', 55, [[0, .4], [3, .2], [7, .8]]], Hunters: ['timpani', 43, [[0, .16], [0, .16], [7, .16], [0, .5]]],
};

const LOUD = 3.4; // the samples are recorded quietly
export class Orchestra {
  constructor() { this.volume = .8; this.sfxVolume = .8; this.buffers = {}; this.layers = {}; this.key = 7; }
  async start() {
    if (this.ctx) return this.ctx.resume();
    const ctx = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ctx.createDynamicsCompressor(), lim = ctx.createDynamicsCompressor(), end = this.comp = ctx.createGain(); comp.threshold.value = -14; comp.ratio.value = 3;
    lim.threshold.value = -6; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .12; end.gain.value = .8; comp.connect(lim).connect(end).connect(ctx.destination);
    this.master = ctx.createGain(); this.master.gain.value = this.volume * LOUD; this.master.connect(comp);
    this.duck = ctx.createGain(); this.duck.connect(this.master);
    this.sfx = ctx.createGain(); this.sfx.gain.value = this.sfxVolume * 1.6; this.sfx.connect(comp);
    // concert hall
    const len = ctx.sampleRate * 2.2, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    const conv = ctx.createConvolver(); conv.buffer = ir; const wet = ctx.createGain(); wet.gain.value = .26; this.hall = conv; conv.connect(wet); wet.connect(this.master);
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const nd = this.noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.wind = this.noiseLoop(500); this.scrape = this.noiseLoop(2600);
    await Promise.all(Object.entries(samples).flatMap(([inst, set]) => { this.buffers[inst] = []; return Object.entries(set).map(async ([n, b64]) => { const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); try { this.buffers[inst].push({ n: midi(n), buf: await ctx.decodeAudioData(bin.buffer) }); } catch (e) { console.warn('sample', inst, n, e); } }); }));
    this.ready = true; this.timer = setInterval(() => this.schedule(), 40);
    if (this.pending) this.play(this.pending);
  }
  noiseLoop(freq) { const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); s.buffer = this.noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .6; g.gain.value = 0; s.connect(f).connect(g).connect(this.sfx); s.start(); return { g, f }; }
  setVolume(v) { this.volume = v; this.master?.gain.setTargetAtTime(v * LOUD, this.ctx.currentTime, .05); }
  setSfx(v) { this.sfxVolume = v; this.sfx?.gain.setTargetAtTime(v * 1.6, this.ctx.currentTime, .05); }
  pause(p) { if (!this.ctx) return; p ? this.ctx.suspend() : this.ctx.resume(); }
  /** Fade an instrument layer in or out while the music keeps playing. */
  layer(name, v, fade = .5) { if (this.layers[name] === v) return; this.layers[name] = v; const g = this.now?.gains[name]; if (g) g.gain.setTargetAtTime(v, this.ctx.currentTime, fade); }
  play(name) {
    if (!this.ready) { this.pending = name; return; }
    if (this.now?.name === name) return;
    const t = this.ctx.currentTime, old = this.now;
    if (old) { old.out.gain.cancelScheduledValues(t); old.out.gain.setTargetAtTime(0, t, .35); setTimeout(() => old.out.disconnect(), 5000); }
    const piece = PIECES[name], out = this.ctx.createGain(); out.gain.value = piece.gain ?? 1; out.connect(this.duck); const send = this.ctx.createGain(); out.connect(send); send.connect(this.hall);
    const gains = {};
    for (const p of [...piece.parts, ...(piece.drums || []).map(d => ({ layer: d[2] || 'base' }))]) if (!gains[p.layer]) { gains[p.layer] = this.ctx.createGain(); gains[p.layer].gain.value = p.layer === 'base' ? 1 : this.layers[p.layer] ?? 0; gains[p.layer].connect(out); }
    this.key = piece.key; this.now = { name, piece, out, gains, bar: 0, next: t + (old ? .45 : .1) };
  }
  schedule() {
    const s = this.now; if (!s || this.ctx.state !== 'running') return;
    const spb = 60 / s.piece.bpm;
    if (s.next < this.ctx.currentTime - 1) s.next = this.ctx.currentTime + .05; // woke up from a sleeping tab
    while (s.next < this.ctx.currentTime + .4) {
      const { piece } = s, bar = s.bar, ch = chord(piece.chords[bar % piece.chords.length]);
      for (const p of piece.parts) {
        if (!p.gain) continue;
        const dest = s.gains[p.layer];
        if (typeof p.src === 'string') for (const e of styles[p.src](ch, p.lo)) this.note(p.inst, e.n, s.next + e.at * spb, e.len * spb, p.gain * e.v, dest);
        else { const from = (bar * 4) % p.src.total; for (const e of p.src) if (e.at >= from - .001 && e.at < from + 3.999) this.note(p.inst, e.n, s.next + (e.at - from) * spb, e.len * spb * .97, p.gain, dest); }
      }
      for (const [d, g, l] of piece.drums || []) for (const [at, k, v] of drums[d]) this.drum(k, s.next + at * spb, v * g, s.gains[l || 'base']);
      if (piece.cymbal && bar % 8 === 0) this.drum('cymbal', s.next, .3, s.gains.base);
      s.bar++; s.next += 4 * spb;
    }
  }
  note(inst, n, at, len, gain, dest) {
    const set = this.buffers[inst]; if (!set?.length) return;
    const s = set.reduce((a, b) => Math.abs(b.n - n) < Math.abs(a.n - n) ? b : a), src = this.ctx.createBufferSource(), g = this.ctx.createGain();
    at = Math.max(at + (Math.random() - .5) * .012, this.ctx.currentTime);
    src.buffer = s.buf; src.playbackRate.value = Math.pow(2, (n - s.n) / 12);
    const plucked = /pizz|harp|glock|timp/.test(inst), soft = /ensemble|tremolo/.test(inst) && len > 1, a = plucked ? .003 : soft ? .12 : .02, rel = plucked ? .5 : .13;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain, at + a); g.gain.setValueAtTime(gain, at + Math.max(a, len)); g.gain.exponentialRampToValueAtTime(.0008, at + Math.max(a, len) + rel);
    src.connect(g).connect(dest); src.start(at); src.stop(at + len + rel + .15);
  }
  drum(kind, at, v, dest) {
    const ctx = this.ctx, g = ctx.createGain(); at = Math.max(at, ctx.currentTime); g.connect(dest);
    if (kind === 'bass' || kind === 'wood') { const o = ctx.createOscillator(), w = kind === 'wood'; o.type = w ? 'triangle' : 'sine'; o.frequency.setValueAtTime(w ? 900 : 95, at); o.frequency.exponentialRampToValueAtTime(w ? 620 : 42, at + .1); g.gain.setValueAtTime(v * (w ? .35 : 1), at); g.gain.exponentialRampToValueAtTime(.001, at + (w ? .07 : .35)); o.connect(g); o.start(at); o.stop(at + .4); return; }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), d = kind === 'cymbal' ? 1.6 : .11; s.buffer = this.noise; s.loop = true; f.type = 'highpass'; f.frequency.value = kind === 'cymbal' ? 5200 : 1700; g.gain.setValueAtTime(v * .55, at); g.gain.exponentialRampToValueAtTime(.001, at + d); s.connect(f).connect(g); s.start(at); s.stop(at + d + .05);
  }
  // ---------- sound effects, all in tune with whatever is playing ----------
  call(who) { const c = CALLS[who]; if (!this.ready || !c) return; const t0 = this.ctx.currentTime + .02, k = this.key > 6 ? this.key - 12 : this.key; let t = t0; for (const [n, l] of c[2]) { this.note(c[0], c[1] - (c[1] % 12) + k + n, t, l, .75, this.sfx); t += l; } this.duck.gain.cancelScheduledValues(t0); this.duck.gain.setTargetAtTime(.5, t0, .08); this.duck.gain.setTargetAtTime(1, t + .2, .4); }
  chime(i) { if (!this.ready) return; const sc = [0, 2, 4, 7, 9], n = 72 + this.key % 12 + sc[i % 5] + 12 * (Math.floor(i / 5) % 2); this.note('glockenspiel', n, this.ctx.currentTime, .3, .5, this.sfx); this.note('orchestral_harp', n - 12, this.ctx.currentTime, .3, .35, this.sfx); }
  run(inst, base, steps, gap = .06, v = .6) { if (!this.ready) return; steps.forEach((s, i) => this.note(inst, base + s, this.ctx.currentTime + i * gap, .2, v, this.sfx)); }
  puff(v = .5, freq = 900, d = .18) { if (!this.ready) return; const t = this.ctx.currentTime, s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); s.buffer = this.noise; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * .4, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(f).connect(g).connect(this.sfx); s.start(t, Math.random() * .5); s.stop(t + d); }
  bump() { if (!this.ready) return; this.puff(.8, 500, .35); this.note('timpani', 43, this.ctx.currentTime, .4, .8, this.sfx); this.note('bassoon', 41, this.ctx.currentTime + .08, .2, .6, this.sfx); this.note('bassoon', 38, this.ctx.currentTime + .25, .35, .6, this.sfx); }
  howl() { if (!this.ready) return; const t = this.ctx.currentTime; [[48, 0, 1], [55, .25, 1.6], [60, .7, 2.2], [63, 1.1, 1.9]].forEach(([n, o, l]) => this.note('french_horn', n, t + o, l, .7, this.sfx)); this.note('timpani', 36, t, 1.5, .9, this.sfx); }
  slide(speed, ground) { if (!this.ready) return; const t = this.ctx.currentTime; this.wind.g.gain.setTargetAtTime(Math.min(.16, speed * speed * .00018), t, .1); this.wind.f.frequency.setTargetAtTime(350 + speed * 28, t, .1); this.scrape.g.gain.setTargetAtTime(ground ? Math.min(.09, speed * .004) : 0, t, .04); }
}
