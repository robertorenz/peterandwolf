// Input (keyboard, mouse, gamepad, touch), modals, dialogue and HUD.
const $ = s => document.querySelector(s);
const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'jump', KeyE: 'act', Enter: 'act', KeyF: 'throw', KeyQ: 'bird', KeyR: 'bird' };

export const input = { held: {}, pressed: {}, lookX: 0, lookY: 0, stick: { x: 0, y: 0 }, pad: { x: 0, y: 0 }, touch: false, lastLook: 0,
  axis() { const h = this.held; let x = (h.right ? 1 : 0) - (h.left ? 1 : 0) + this.stick.x + this.pad.x, y = (h.up ? 1 : 0) - (h.down ? 1 : 0) + this.stick.y + this.pad.y; const l = Math.hypot(x, y); return l > 1 ? { x: x / l, y: y / l } : { x, y }; },
  hit(k) { const v = this.pressed[k]; this.pressed[k] = false; return !!v; },
  press(k) { this.pressed[k] = true; }, clear() { this.pressed = {}; } };

export const modal = {
  open: false,
  show({ title, html = '', buttons, onEscape }) {
    this.open = true; this.esc = onEscape; const back = $('#shade'); back.hidden = false; back.replaceChildren();
    const m = document.createElement('div'); m.className = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', title);
    m.innerHTML = `<h2></h2><div>${html}</div><div class="btns"></div>`; m.querySelector('h2').textContent = title;
    buttons.forEach(([label, fn], i) => { const b = document.createElement('button'); b.className = 'b' + (i ? '' : ' main'); b.textContent = label; b.onclick = () => { this.close(); fn?.(); }; m.lastElementChild.append(b); });
    back.append(m); m.querySelector('button.main').focus({ preventScroll: true }); input.held = {}; return m;
  },
  close() { this.open = false; $('#shade').hidden = true; input.clear(); },
};

export function setupInput(canvas, { onPause }) {
  addEventListener('keydown', e => {
    if (e.code === 'Escape' || e.code === 'KeyP') { if (modal.open) { if (modal.esc) { const f = modal.esc; modal.close(); f(); } } else onPause(); return; }
    if (modal.open) { if (e.code === 'Tab') { const f = [...$('#shade').querySelectorAll('button,input')], i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length]?.focus(); } return; }
    if (e.target.id === 'play') return;
    const k = KEYS[e.code]; if (!k || e.ctrlKey || e.metaKey) return; e.preventDefault(); if (!e.repeat) input.pressed[k] = true; input.held[k] = true;
  });
  addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) input.held[k] = false; });
  addEventListener('blur', () => { input.held = {}; });
  let drag = null;
  canvas.addEventListener('pointerdown', e => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 }; try { canvas.setPointerCapture(e.pointerId); } catch { } });
  canvas.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy); if (drag.moved > 5) { input.lookX += dx; input.lookY += dy; input.lastLook = performance.now(); } });
  canvas.addEventListener('pointerup', () => { if (drag && drag.moved <= 5) input.press('click'); drag = null; });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  // touch controls
  const enable = () => { if (input.touch) return; input.touch = true; document.body.classList.add('touch'); $('#touch').hidden = false; };
  if (matchMedia('(pointer:coarse)').matches) enable();
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') enable(); });
  const st = $('#stick'), nub = st.firstElementChild; let sid = null;
  const mv = e => { const r = st.getBoundingClientRect(); let x = (e.clientX - r.left - 66) / 50, y = (e.clientY - r.top - 66) / 50; const l = Math.max(1, Math.hypot(x, y)); x /= l; y /= l; input.stick = { x, y: -y }; nub.style.transform = `translate(${x * 40}px,${y * 40}px)`; };
  st.addEventListener('pointerdown', e => { sid = e.pointerId; st.setPointerCapture(sid); mv(e); }); st.addEventListener('pointermove', e => e.pointerId === sid && mv(e));
  for (const t of ['pointerup', 'pointercancel']) st.addEventListener(t, () => { sid = null; input.stick = { x: 0, y: 0 }; nub.style.transform = ''; });
  for (const b of document.querySelectorAll('#pads button')) b.addEventListener('pointerdown', e => { e.preventDefault(); input.press(b.dataset.k); });
  $('#menu').onclick = onPause;
  $('#talk').addEventListener('pointerdown', e => { e.stopPropagation(); talk.next(); });
}
let padWas = [];
export function pollPad(onPause) {
  const p = [...(navigator.getGamepads?.() || [])].find(Boolean); if (!p) { input.pad = { x: 0, y: 0 }; return; }
  const dz = v => Math.abs(v || 0) < .18 ? 0 : v; input.pad = { x: dz(p.axes[0]), y: -dz(p.axes[1]) };
  const lx = dz(p.axes[2]), ly = dz(p.axes[3]); if (lx || ly) { input.lookX += lx * 9; input.lookY += ly * 6; input.lastLook = performance.now(); }
  const now = p.buttons.map(b => b.pressed), hit = i => now[i] && !padWas[i];
  if (modal.open) { if (hit(0)) (document.activeElement?.closest('#shade button') || $('#shade button.main'))?.click(); }
  else { if (hit(0)) input.press('jump'); if (hit(2)) input.press('act'); if (hit(1)) input.press('throw'); if (hit(3)) input.press('bird'); if (hit(9)) onPause(); if (hit(0) && !$('#title').hidden) $('#play').click(); }
  padWas = now;
}

const INSTR = { Peter: ['strings', '#1f5f7a'], Sasha: ['flute', '#1c6670'], Duck: ['oboe', '#a4540f'], Cat: ['clarinet', '#8a4b16'], Grandfather: ['bassoon', '#5b3a24'], Wolf: ['French horns', '#3f4a50'], Hunters: ['drums and winds', '#2c5638'] };
const LABEL = { Sasha: 'Sasha the bird' };
export const talk = {
  q: [], t: 0, active: false, onLine: null,
  say(lines, then) { this.q = lines.slice(); this.then = then; this.advance(); },
  advance() { const l = this.q.shift(); if (!l) { this.active = false; $('#talk').hidden = true; const f = this.then; this.then = null; f?.(); return; }
    this.active = true; const [who, text] = l, el = $('#talk'); el.hidden = false; const [b, s] = el.querySelector('header').children; b.textContent = LABEL[who] || who; b.style.color = INSTR[who][1]; s.textContent = INSTR[who][0]; el.children[1].textContent = text; el.querySelector('footer').textContent = input.touch ? 'Tap' : 'E'; this.t = 2 + text.length * .058; this.onLine?.(who); },
  next() { if (this.active) this.advance(); },
  update(dt) { if (this.active && (this.t -= dt) < 0) this.advance(); },
  clear() { this.q = []; this.then = null; this.active = false; $('#talk').hidden = true; },
};

let cardT;
export const hud = {
  goal(t, x) { $('#goalT').textContent = t; $('#goalX').textContent = x; },
  card(h, p) { const c = $('#card'); c.children[0].textContent = h; c.children[1].textContent = p; c.classList.add('on'); clearTimeout(cardT); cardT = setTimeout(() => c.classList.remove('on'), 2900); },
  count(n) { $('#count').textContent = n; const t = $('#tally'); t.classList.remove('pop'); void t.offsetWidth; t.classList.add('pop'); },
  prompt(text, key = 'E') { const p = $('#prompt'); if (this._p === text + key) return; this._p = text + key; p.hidden = !text; if (text) { p.children[0].textContent = input.touch ? { E: 'Use', Space: 'Jump' }[key] || key : key; p.children[1].textContent = text; } },
  show(id, on) { $(id).hidden = !on; },
  sled(kmh, u) { $('#speed b').textContent = Math.round(kmh); $('#track i').style.top = `calc(${Math.min(100, u * 100)}% - 10px)`; },
  dial(theta, half, text) { const p = a => `${(44 * Math.sin(a)).toFixed(1)} ${(-44 * Math.cos(a)).toFixed(1)}`; $('#zone').setAttribute('d', `M${p(-half)}A44 44 0 0 1 ${p(half)}`); $('#wdot').setAttribute('transform', `rotate(${theta * 57.2958})`); if ($('#dialT').textContent !== text) $('#dialT').textContent = text; },
  /** Pill at the top of the screen: what to do right now, with an optional bar. */
  hush(text, tone = '', bar = -1) { const h = $('#hush'); h.hidden = !text; if (!text) return; h.className = tone; if (h.children[0].textContent !== text) h.children[0].textContent = text; h.children[1].hidden = bar < 0; if (bar >= 0) h.children[1].firstElementChild.style.width = bar * 100 + '%'; },
  hoist(v) { $('#hoist i').style.width = v * 100 + '%'; },
  arrow(sx, sy, rot, dist, show) { const a = $('#arrow'); a.hidden = !show; if (!show) return; a.style.transform = `translate(${sx - 22}px,${sy - 26}px)`; a.children[0].style.transform = `rotate(${rot}rad)`; a.children[1].textContent = Math.round(dist) + ' m'; },
};
export { $ };
