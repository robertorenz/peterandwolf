// Downloads a small set of FluidR3 GM orchestral samples and packs them into assets/samples.json
import { writeFile } from 'node:fs/promises';
const BASE = 'https://gleitz.github.io/midi-js-soundfonts/FluidR3_GM/';
const want = {
  flute: 'C5 Gb5 C6 Gb6', oboe: 'C4 Gb4 C5 Gb5', clarinet: 'Gb3 C4 Gb4 C5 Gb5',
  bassoon: 'C2 Gb2 C3 Gb3 C4', french_horn: 'C3 Gb3 C4 Gb4 C5', trumpet: 'Gb4 C5 Gb5',
  violin: 'C4 Gb4 C5 Gb5 C6', string_ensemble_1: 'C2 Gb2 C3 Gb3 C4 Gb4 C5 Gb5',
  tremolo_strings: 'C2 Gb2 C3 Gb3 C4 Gb4', pizzicato_strings: 'C2 Gb2 C3 Gb3 C4 Gb4 C5 Gb5',
  orchestral_harp: 'C3 Gb3 C4 Gb4 C5 Gb5', glockenspiel: 'C5 Gb5 C6 Gb6', timpani: 'C2 Gb2 C3',
};
const out = {};
await Promise.all(Object.entries(want).map(async ([inst, notes]) => {
  out[inst] = {};
  await Promise.all(notes.split(' ').map(async n => {
    const r = await fetch(`${BASE}${inst}-mp3/${n}.mp3`);
    if (!r.ok) throw new Error(`${inst} ${n}: ${r.status}`);
    out[inst][n] = Buffer.from(await r.arrayBuffer()).toString('base64');
  }));
}));
await writeFile('assets/samples.json', JSON.stringify(out));
