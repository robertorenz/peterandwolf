# Peter and the Wolf

An original 3D family adventure based on the classic story. One connected snowy valley, all the characters, and an orchestra that follows what you do.

**[Play it in your browser](https://robertorenz.github.io/peterandwolf/)**, or download `dist/index.html` and open it. It is a single file with nothing to install.

## What you can play
1. **The Garden Gate**: tiptoe for the key while Grandfather snores, and freeze when he stops.
2. **The Cat**: shoo him away from Sasha three times, then chase him round the valley and up the big tree.
3. **The Great Hill**: ride the rope tow, fetch the rope, then sled 640 m of jumps, hoops and obstacles behind Sasha the bird.
4. **The Duck on the Ice**: cross the breaking floes (white holds, blue cracks) and carry her to the far bank with the wolf behind you.
5. **The Wolf Comes**: dodge him or make him dizzy with snowballs to reach the tree.
6. **Catching the Wolf**: from the branch, time three rope throws, then pull.
7. **The Grand Parade**: choose where the wolf goes. Free exploring afterwards.

Five **wolf clues** glint around the valley. The pause menu keeps a notebook of them. Find all five before the hunters arrive and the story can end another way. Clues are kept when you play again, until the page is closed.

There is no game over. Grandfather, the cat, the pond and the rope throws all get a little easier each time something goes wrong.

## Controls
| | Keyboard | Gamepad | Touch |
|---|---|---|---|
| Move / steer | WASD or arrows | Left stick | Stick |
| Jump / drop rope | Space | A | Jump |
| Talk / use | E | X | Use |
| Snowball / call Sasha | F or click | B | Throw |
| Look | Drag | Right stick | Drag |
| Pause, volume, jump to a chapter | Esc | Start | Pause button |

## Music
Every tune is original (nothing is taken from Prokofiev's score). Peter is strings, the bird flute, duck oboe, cat clarinet, Grandfather bassoon, wolf French horns, hunters drums and winds. Instruments join the meadow music as you meet their owners.

## Development
```
npm install
npm run build     # bundles src/ into dist/index.html
npm test          # builds, then plays the whole story in headless Chrome
npm run samples   # re-downloads the instrument samples
```
`src/world.js` valley and terrain · `src/characters.js` cast · `src/music.js` score and orchestra · `src/ui.js` input, dialogue, modals · `src/game.js` story, sledding, wolf capture · `src/chapters.js` Grandfather, cat, duck and clues

Pushing a new `dist/` to `main` updates the page on GitHub Pages.

`node tools/playtest.mjs ice` plays one part only (`garden`, `cat`, `sled`, `ice`, `wolf`, `ending`, `audio`).

## Credits
Instrument samples: FluidR3 GM by Frank Wen, CC BY 3.0, via [midi-js-soundfonts](https://github.com/gleitz/midi-js-soundfonts). Three.js (MIT). Yeseva One and Alegreya Sans (OFL).
