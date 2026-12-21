// Bundles everything (code, fonts, samples) into one file that opens with a double-click.
import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
const r = await build({ entryPoints: ['src/game.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2022', loader: { '.json': 'json' }, legalComments: 'inline', charset: 'utf8' });
const face = async (name, file, w) => `@font-face{font-family:"${name}";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${(await readFile('node_modules/@fontsource/' + file)).toString('base64')}) format("woff2")}`;
const fonts = (await Promise.all([face('Yeseva One', 'yeseva-one/files/yeseva-one-latin-400-normal.woff2', 400), face('Alegreya Sans', 'alegreya-sans/files/alegreya-sans-latin-400-normal.woff2', 400), face('Alegreya Sans', 'alegreya-sans/files/alegreya-sans-latin-700-normal.woff2', 700)])).join('\n');
const html = (await readFile('src/index.html', 'utf8')).replace('/*FONTS*/', () => fonts).replace('/*APP*/', () => r.outputFiles[0].text);
await mkdir('dist', { recursive: true }); await writeFile('dist/index.html', html);
console.log('dist/index.html', (html.length / 1e6).toFixed(2), 'MB');
