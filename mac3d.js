/* The start page: a MacBook Pro you can use and take apart. Explanations are extras, off until switched on. */
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {build} from './mbp.js';
import {studio, fonts} from './mbpart.js';
import {galaxy} from './space.js';
import {createDiveManager} from './scenes.js';
import {createXray} from './xray.js';
if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
  import('https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js').catch(() => {});
}
const $ = id => document.getElementById(id), M = window.MBP, SCH = window.SCHEMATIC, small = matchMedia('(max-width: 700px), (pointer: coarse)').matches, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const POP_NATIVE = !!globalThis.CSS?.supports?.('selector(:popover-open)');
const isPopOpen = el => !!el && (el.classList.contains(':popover-open') || (POP_NATIVE && el.matches(':popover-open')));
const anyPopOpen = () => [...document.querySelectorAll('[popover]')].some(isPopOpen);
const lerp = (a, b, k) => a + (b - a) * k, clamp = THREE.MathUtils.clamp, ease = k => k * k * (3 - 2 * k), V = (x, y, z) => new THREE.Vector3(x, y, z), say = s => { $('status').textContent = s; };
const on = {names: false, what: false, flow: false, slow: false, meters: false, xray: false};
let activeScale = 'mac', timeMode = 'live', deepWorld = null, simTime = 0, diveKeyDown = 0, diveKeyChar = 'k', savedMacTarget = null;
let lastTap = {name: '', t: 0}, lastCardPart = null, slowSamples = [];

let gl; try { gl = new THREE.WebGLRenderer({canvas: $('stage'), antialias: true, powerPreference: 'high-performance'}); } catch { $('fail').hidden = false; $('bar').hidden = $('hint').hidden = $('slow').hidden = true; throw new Error('No 3D graphics here'); }
let dpr = Math.min(devicePixelRatio, small ? 1.75 : 2); gl.setPixelRatio(dpr); gl.toneMapping = THREE.NeutralToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false;
await fonts();

/* ---- the scene ---- */
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 1, 700), sky = galaxy(small, dpr); scene.background = new THREE.Color('#04050d'); studio(gl, scene); sky.disc.position.y = -13; sky.disc.scale.setScalar(1.5); if (small) sky.dim(.6); sky.disc.traverse(o => { if (o.isMesh) o.material.side = THREE.DoubleSide; if (o.material) { o.material.transparent = false; o.renderOrder = -10; } });   // painted before the Mac, so no star ever crosses it
 scene.add(sky.sky, sky.disc);
let lampLow = false; const lampA = new THREE.DirectionalLight('#ffffff', .8), lampB = new THREE.DirectionalLight('#ffffff', .9); lampA.position.set(-12, 34, 16); lampA.castShadow = true; lampA.shadow.mapSize.setScalar(small ? 1024 : 2048); Object.assign(lampA.shadow.camera, {left: -26, right: 26, top: 30, bottom: -26, near: 4, far: 80}); lampA.shadow.bias = -.0006; lampA.shadow.normalBias = .02; scene.add(lampA, lampB, lampB.target);
let finish = 'gray'; const mac = build({small, aniso: gl.capabilities.getMaxAnisotropy(), finish}), {part, root} = mac; scene.add(mac.holder);
const glow = new THREE.PointLight('#8fa8ff', 0, 46, 1.6); glow.position.set(0, 8, -9); scene.add(glow);
const diveMgr = createDiveManager({small, getEnv: () => scene.environment, sky});
const xray = createXray({parent: root, DATA: window.DATA});
gl.domElement.addEventListener('webglcontextrestored', () => { studio(gl, scene); });

/* ---- its screen ---- */
const {W, H} = MacOS, K = small ? 1 : 1.6, sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, face = sheet(Math.round(W * K), Math.round(H * K)), pen = face.getContext('2d', {alpha: false}), icons = {};
const os = new MacOS({icons, sheet, tell}), map = new THREE.CanvasTexture(face); os.scale = K; os.touch = small; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = gl.capabilities.getMaxAnisotropy(); part.display.material.map = map; part.display.material.needsUpdate = true;
await Promise.all(Object.entries(window.APPICONS).map(([k, s]) => new Promise(r => { const i = new Image(); i.onload = () => { icons[k] = i; r(); }; i.onerror = r; i.src = 'data:image/svg+xml,' + encodeURIComponent(s); })));
os.open('textedit');
/* Where on the picture a place on the glass is, read from the shape itself. */
const toScreen = (() => { const p = part.display.geometry.attributes.position, uv = part.display.geometry.attributes.uv; let a = 0, b = 0, c = 0; for (let i = 0; i < p.count; i++) { if (p.getX(i) < p.getX(a)) a = i; if (p.getX(i) > p.getX(b)) b = i; if (p.getY(i) > p.getY(c)) c = i; } let d = 0; for (let i = 0; i < p.count; i++) if (p.getY(i) < p.getY(d)) d = i; const ku = (uv.getX(b) - uv.getX(a)) / (p.getX(b) - p.getX(a)), kv = (uv.getY(d) - uv.getY(c)) / (p.getY(d) - p.getY(c)), z = p.getZ(0);
  return {z, at: q => [(uv.getX(a) + (q.x - p.getX(a)) * ku) * W, (1 - uv.getY(c) - (q.y - p.getY(c)) * kv) * H], back: (x, y) => V(p.getX(a) + (x / W - uv.getX(a)) / ku, p.getY(c) + (1 - y / H - uv.getY(c)) / kv, z)}; })();

/* ---- sound: only what the Mac itself would play ---- */
let ac, out, bus, timer, step = 0, next = 0; const volume = () => { if (out) out.gain.setTargetAtTime(os.mute ? 0 : (os.vol / 16) ** 2 * .5, ac.currentTime, .03); };
function audio() { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); const c = ac.createDynamicsCompressor(); out.connect(c).connect(ac.destination); out.gain.value = 0; } if (ac.state === 'suspended') ac.resume(); volume(); }
function note(to, hz, at, len, loud, type = 'sine', side = 0) { const o = ac.createOscillator(), g = ac.createGain(), p = ac.createStereoPanner(); o.type = type; o.frequency.value = hz; p.pan.value = side; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + .012); g.gain.exponentialRampToValueAtTime(.0008, at + len); o.connect(g).connect(p).connect(to); o.start(at); o.stop(at + len + .05); }
function music() { clearInterval(timer); if (bus) { const b = bus; bus = null; b.gain.setTargetAtTime(0, ac.currentTime, .03); setTimeout(() => b.disconnect(), 250); } if (!os.playing) return; audio(); bus = ac.createGain(); bus.connect(out); next = ac.currentTime + .06; step = Math.floor(os.at * 4); const S = [[[0, 7, 12, 16, 19, 16, 12, 7], [0, -4, -7, -5], 220], [[0, 5, 7, 12, 14, 12, 7, 5], [0, -5, -2, -7], 174.6], [[0, 3, 7, 10, 12, 15, 10, 7], [0, -2, -4, 3], 196]];
  timer = setInterval(() => { while (next < ac.currentTime + .25) { const [arp, bass, base] = S[os.song], b = bass[Math.floor(step / 16) % 4], hz = n => base * 2 ** (n / 12); note(bus, hz(arp[step % 8] + b + (step % 32 > 23 ? 12 : 0)), next, 1.1, .16, 'triangle', Math.sin(step * .9) * .6); if (step % 8 === 0) { note(bus, hz(b - 12), next, 2.6, .3); note(bus, hz(b + 7), next, 2.8, .06, 'sawtooth', -.4); note(bus, hz(b + 4 - (os.song === 2 ? 1 : 0)), next, 2.8, .05, 'sawtooth', .4); } if (step % 4 === 2) note(bus, 2400, next, .05, .03, 'square', .3); step++; next += .25; } }, 60); }

/* ---- what the Mac tells the page ---- */
function tell(kind, data) {
  if (kind === 'music') { music(); if (os.playing) signal('music'); } else if (kind === 'volume') volume();
  else if (['sleep', 'off'].includes(kind)) music(); if (['open', 'save'].includes(kind)) signal(kind); else if (kind === 'lock') signal({menu: 'lockmenu', keys: 'lockkeys'}[data] || 'lock');
  const word = {lock: 'Locked', unlock: 'Unlocked', sleep: 'Asleep', off: 'Shut down', boot: 'Starting up', booted: 'Started. Type any password, then press Return.', ask: data, open: MacOS.NAMES[data] ? MacOS.NAMES[data] + ' is open' : '', save: 'Saved ' + data}[kind]; if (word) say(word); if (window.page) hint();
}

/* ---- lid, turning over, taking apart ---- */
const lid = {at: M.OPEN, to: M.OPEN}, pull = {}, apart = () => Object.values(pull).every(p => p.to), any = () => Object.values(pull).some(p => p.to); for (const k in M.APART) pull[k] = {at: 0, to: 0, wait: 0};
let flipped = false, wasOpen = true, moved = false;
function setLid(deg) { lid.to = clamp(deg, 0, 135); const open = lid.to > 8; if (open !== os.isOpen) { os.lid(open); $('lid').textContent = open ? 'Close lid' : 'Open lid'; say(open ? 'Lid open' : 'Lid closed'); } }
const awake = () => { if (os.state === 'off') os.boot(); else { if (os.state === 'asleep') os.wake(); if (os.state === 'locked') os.unlock(); } };   // the page turned it over, so the page lets you back in
/* The picture is centered above the toolbar, or above a phone's keyboard. */
const foot = () => { const v = window.visualViewport, k = v && v.scale < 1.02 ? innerHeight - v.height : 0; return k > 120 ? k + 6 : innerWidth <= 700 ? 132 : 84; }, wide = () => innerWidth / (innerHeight - foot()), fit = () => Math.max(1, 1.12 / wide()), tall = () => wide() < .75;   // on an upright phone the underside is shown standing up, so it is larger
const VIEW = {front: () => tall() ? [V(0, 37, 56).multiplyScalar(fit() * .98).add(V(0, 7.4, 0)), V(0, 7.4, 0)] : [V(0, 22, 62).multiplyScalar(fit()).add(V(0, 7.6, 0)), V(0, 7.6, -1.2)], shut: () => [V(-13, 34, 40).multiplyScalar(fit() * .95), V(0, 0, 0)], under: () => tall() ? [V(-22, -53, .4).multiplyScalar(fit() * .74), V(0, 0, 0)] : [V(.4, -53, -25).multiplyScalar(fit()), V(0, 0, 1.5)], apart: () => [V(-41, 25, 94).multiplyScalar(fit() * 1.06).add(V(0, 2.6, 0)), V(0, 2.6, -1.5)], insides: () => lifted().length ? around(lifted(), V(-9, -48, -30)) : tall() ? [V(-16, -54, .4).multiplyScalar(fit() * .74), V(0, 0, 0)] : [V(.4, -54, -20).multiplyScalar(fit()), V(0, 0, 1.5)], below: () => { const [p, t] = around(Object.keys(M.APART).filter(k => !['lid', 'screws'].includes(k)), V(-40, -26, 80), whole3), up = V(0, 4.5, 0); return [p.sub(t).multiplyScalar(1.2).add(t).add(up), t.clone().add(up)]; }, glass: () => framed(zone())};
const ctl = new OrbitControls(cam, gl.domElement); Object.assign(ctl, {enableDamping: !still, dampingFactor: .08, minDistance: 4, zoomToCursor: true, maxDistance: 190, zoomSpeed: .8, rotateSpeed: .75}); ctl.touches.TWO = THREE.TOUCH.DOLLY_PAN;
let trip = null, rest = null; const go = (view, ms = 1100) => { const [p, t] = beside(VIEW[view](), view), a = new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)), b = new THREE.Spherical().setFromVector3(p.clone().sub(t)); while (b.theta - a.theta > Math.PI) b.theta -= Math.PI * 2; while (a.theta - b.theta > Math.PI) b.theta += Math.PI * 2; trip = {a, b, from: ctl.target.clone(), t, k: 0, ms: still ? 1 : ms}; if (rest) { glowOn(null); tip(null); } };
const near = {on: false, win: null}, best = () => near.on ? 'glass' : any() && flipped ? apart() ? 'below' : 'insides' : apart() ? 'apart' : flipped ? 'under' : lid.to > 8 ? 'front' : 'shut';
/* Parts lifted out on their own, and the camera place that shows them and the case together. */
const lifted = () => apart() ? [] : Object.keys(M.LAID).filter(k => pull[k].to), bounds = {}, box = k => bounds[k] ||= (() => { const b = new THREE.Box3(), c = new THREE.Box3(); for (const o of part[k].children) if (o.geometry) { o.geometry.computeBoundingBox(); b.union(c.copy(o.geometry.boundingBox).applyMatrix4(o.matrix)); } return b; })();
const laid = k => { const own = k === 'heat' && pull.board.to ? [0, M.LAID.heat[1] + 150, M.LAID.heat[2]] : M.LAID[k], b = M.SOLDERED.includes(k) && pull.board.to ? M.LAID.board : [0, 0, 0]; return own.map((v, i) => v + b[i]); };
const whole3 = k => M.APART[k].map((v, i) => v + (M.SOLDERED.includes(k) ? M.APART.board[i] : 0));   // where a part is when all of them are out
function around(list, dir, to = laid) {
  const pts = [], all = new THREE.Box3(), add = (b, d) => { for (let i = 0; i < 8; i++) { const p = V(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z); if (d) p.add(V(...d)); pts.push(root.localToWorld(p)); all.expandByPoint(p); } };
  add(new THREE.Box3(V(-M.W / 2, -M.D / 2, 0), V(M.W / 2, M.D / 2, M.BASE))); for (const k of list) add(box(k), to(k));
  const mid = all.getCenter(V(0, 0, 0)), eye = new THREE.PerspectiveCamera(30, wide(), 1, 900), q = V(0, 0, 0); dir = dir.clone().normalize(); let far = 46;
  for (; far < 230; far += 2) { eye.position.copy(mid).addScaledVector(dir, far); eye.lookAt(mid); eye.updateMatrixWorld(); if (pts.every(p => (q.copy(p).project(eye), Math.abs(q.x) < .95 && Math.abs(q.y) < .93))) break; } return [eye.position.clone(), mid];
}
/* Straight in front of a piece of its screen, given in the screen's own points. */
const zone = () => { const v = near.win; return v && os.wins.includes(v) && !v.min ? [v.x - 10, v.y - 10, v.w + 20, v.h + 20] : small ? [-14, -14, W + 28, H + 28] : [-34, -46, W + 68, H + 104]; };
/* Open explanations stand beside the Mac, never on it: the picture moves over to the free part of the window. */
const room = () => { const r = $('panels').getBoundingClientRect(), open = r.height > 0; return {left: open && !small && innerWidth > 700 ? r.right : 0, right: innerWidth >= 1000 && (isPopOpen($('more')) || isPopOpen($('dive-menu'))) ? 360 : 0, top: open && innerWidth <= 700 ? r.bottom : 0, foot: on.flow ? ($('flow').offsetHeight || 104) + 8 : 0}; };
function beside([p, t], view) { const q = room(), H0 = innerHeight - foot(), d = p.clone().sub(t), one = 2 * Math.tan(Math.PI / 12) / H0, tight = view === 'glass' ? Math.max(innerWidth / (innerWidth - q.left), 1) : 1 + (q.left + q.right) / innerWidth * .35, k = Math.max(tight, view === 'glass' ? H0 / (H0 - q.top - q.foot) : 1); d.multiplyScalar(k); const px = one * d.length(), z = d.clone().normalize(), x = V(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x), s = x.multiplyScalar((q.right - q.left) / 2 * px).add(y.multiplyScalar((q.top - q.foot) / 2 * px)); return [t.clone().add(d).add(s), t.clone().add(s)]; }
function framed([x, y, w, h]) { const p = part.display, at = (a, b) => p.localToWorld(toScreen.back(a, b)), hinge = part.hinge.rotation.x; part.hinge.rotation.x = -lid.to * Math.PI / 180; p.updateWorldMatrix(true, false); const c = at(x + w / 2, y + h / 2), n = V(0, 0, -1).transformDirection(p.matrixWorld), pt = at(0, 0).distanceTo(at(1000, 0)) / 1000, t = Math.tan(Math.PI / 12); part.hinge.rotation.x = hinge; p.updateWorldMatrix(true, false); return [c.clone().addScaledVector(n, Math.max(h * pt / 2 / t, w * pt / 2 / t / wide())), c]; }
function closer(win = null) { near.on = true; near.win = win; showTools(); go('glass', 700); }
function whole() { if (!near.on) return; near.on = false; near.win = null; $('typer').blur(); showTools(); go(best(), 800); }
$('whole').onclick = () => { whole(); gl.domElement.focus({preventScroll: true}); }; $('all').onclick = () => { $('typer').blur(); closer(); }; $('type').onclick = () => $('typer').focus();

/* What you can do right now, in one line, until you have done it. */
const HINT = small ? {front: 'Tap the screen to use it. Drag to turn the Mac.', shut: 'Tap the lid to open it', under: 'Tap the bottom plate to take it off', insides: 'Tap a part to lift it out, again to put it back', apart: 'Tap a part to put it back', glass: 'Tap a window to fill your screen with it'}
  : {front: 'Just type, or click the screen to come closer. Drag to turn the Mac.', shut: 'Click the lid to open it', under: 'Click the bottom plate to take it off', insides: 'Click a part to lift it out, again to put it back', apart: 'Click a part to put it back', glass: ''}, done = new Set();
const hint = () => { const k = best(), s = os.state === 'locked' && lid.to > 8 && k === 'front' ? (small ? 'Tap' : 'Click') + ' the screen to unlock the Mac' : done.has(k) ? '' : HINT[k]; $('hint').textContent = s; $('hint').hidden = !s; };
let tabs = () => {};   // keeps Tab on a button that is showing
function showTools() {
  const inDeep = activeScale !== 'mac';
  for (const k of ['lid', 'flip', 'apart', 'color']) $(k).hidden = near.on || inDeep;
  $('whole').hidden = !near.on || inDeep;
  $('all').hidden = !(near.on && near.win) || inDeep;
  $('type').hidden = !(small && (near.on || inDeep));
  $('hint').hidden = inDeep || !$('hint').textContent;
  hint();
  if (inDeep) $('hint').hidden = true;
  $('flip').textContent = flipped ? 'Turn back' : 'Turn over';
  $('apart').textContent = any() ? 'Put together' : 'Take apart';
  $('reset').hidden = inDeep || near.on || !(moved || any() || flipped);
  tabs();
}
function takeApart(yes, names = Object.keys(pull)) { let i = 0; if (yes && names[0] === 'screws' && pull.bottom.at < .01) solo = true; if (yes && names.length > 5) solo = false; for (const k of names) { pull[k].to = yes ? 1 : 0; pull[k].wait = still || names.length < 3 ? 0 : i++ * 45; } for (const s of SEATED) pull[s].to = pull.case.to; showTools(); }
/* One after another, in the order it would really have to happen. The plate, when it is among them, waits for the rest. */
function inTurn(yes, names, gap, plate = 0) { let i = 0; for (const k of names) { const w = i++ * gap; pull[k].to = yes ? 1 : 0; pull[k].wait = still ? 0 : ['bottom', 'screws'].includes(k) && names.length > 2 ? w + plate : w; } for (const s of SEATED) pull[s].to = pull.case.to; showTools(); }
/* Taken off on its own, the bottom plate slides right out of the way, so you can see in. */
const aside = k => solo ? k === 'bottom' || k === 'screws' ? [0, -520, k === 'screws' ? -46 : -24] : M.LAID[k] || M.APART[k] : M.APART[k]; let solo = false;
const used = () => { if (best() === 'front' && !done.has('front')) { done.add('front'); hint(); } };
$('lid').onclick = () => { used(); done.add('shut'); const open = lid.to <= 8; if (flipped && open) flipped = false; setLid(open ? M.OPEN : 0); showTools(); go(best()); };
$('flip').onclick = () => { used(); flipped = !flipped; if (flipped) { wasOpen = lid.to > 8; if (!any()) setLid(0); } else if (wasOpen) { setLid(M.OPEN); awake(); } showTools(); go(best()); };
$('apart').onclick = () => { used(); const yes = !any(); flipped = false; takeApart(yes); setLid(M.OPEN); go(best(), 1500); say(yes ? 'Taken apart' : 'Put back together'); };
$('color').onclick = () => { glowOn(null); finish = finish === 'gray' ? 'silver' : 'gray'; mac.tint(finish); $('color').textContent = (small ? '' : 'Make it ') + (finish === 'gray' ? small ? 'Silver' : 'silver' : small ? 'Space gray' : 'space gray'); $('color').className = finish === 'gray' ? '' : 'gray'; say(finish === 'gray' ? 'Space gray' : 'Silver'); };
$('reset').onclick = () => { flipped = false; takeApart(false); setLid(M.OPEN); awake(); moved = near.on = false; showTools(); go('front'); $('lid').focus(); };
const loose = () => { if (near.on) { near.on = false; near.win = null; moved = true; $('typer').blur(); showTools(); } }; ctl.addEventListener('start', () => { trip = null; loose(); used(); }); ctl.addEventListener('end', () => { moved = true; showTools(); });

/* ---- keys ---- */
const CODES = Object.fromEntries('`Backquote -Minus =Equal [BracketLeft ]BracketRight \\Backslash ;Semicolon \'Quote ,Comma .Period /Slash'.split(' ').map(s => [s[0], s.slice(1)])); CODES[' '] = 'Space'; CODES['\n'] = 'Enter'; const codeOf = c => CODES[c] || (/[a-z]/i.test(c) ? 'Key' + c.toUpperCase() : /\d/.test(c) ? 'Digit' + c : '');
/* A phone's own keyboard types into a hidden box. What lands there goes to the Mac. */
{ const t = $('typer'), rest = '..'; t.value = rest; t.addEventListener('input', () => { const s = t.value; if (s.length < 2) press('Backspace'); else for (const ch of s.replace(rest, '')) press(codeOf(ch), {ch: ch === '\n' ? undefined : ch}); t.value = rest; t.setSelectionRange(2, 2); }); t.addEventListener('focus', () => t.setSelectionRange(2, 2)); window.visualViewport?.addEventListener('resize', () => { size(); if (near.on) go('glass', 250); }); }
const held = new Set(), sticky = new Set(), MODS = {ShiftLeft: 'shift', ShiftRight: 'shift', MetaLeft: 'cmd', MetaRight: 'cmd', ControlLeft: 'ctrl', AltLeft: 'alt', AltRight: 'alt', Fn: 'fn'}, depth = {}; for (const k in part.keys) depth[k] = 0;
function press(code, from = {}) { used(); const has = m => from[m] || [...sticky].some(k => MODS[k] === m), was = run; diveKeyDown = 1; if (from.ch && from.ch.length === 1) diveKeyChar = from.ch; else if (/^Key[A-Z]$/.test(code)) diveKeyChar = code[3].toLowerCase(); else if (code === 'Space') diveKeyChar = ' '; os.key({code, ch: from.ch, shift: has('shift'), cmd: has('cmd'), ctrl: has('ctrl'), alt: has('alt'), fn: has('fn')}); sticky.clear(); if (activeScale === 'mac' && !['F1', 'F2', 'F10', 'F11', 'F12'].includes(code) && os.state === 'on' && run === was) signal('key', code); }
/* A real Mac tells a page only 'down' when caps lock turns on and only 'up' when it turns off, so read the state itself. */
const capsKey = e => { const on = e.getModifierState('CapsLock'); if (on !== os.caps) { os.caps = on; os.dirty = true; os.say('caps', on); } if (e.code === 'CapsLock') { held.add('CapsLock'); setTimeout(() => held.delete('CapsLock'), 130); } };
const APPLE = /Mac|iP/.test(navigator.platform);
addEventListener('keydown', e => document.body.classList.toggle('tabbed', e.key === 'Tab'), true); addEventListener('pointerdown', () => document.body.classList.remove('tabbed'), true);
addEventListener('keydown', e => {
  if (e.getModifierState) capsKey(e); if (e.code === 'CapsLock' || e.target === $('typer') && small) return;
  if (e.code === 'Escape' && activeScale !== 'mac' && !anyPopOpen() && !e.target.closest?.('[popover]')) { e.preventDefault(); held.delete('Escape'); return diveTo(SCH.SCALES[activeScale]?.up || 'mac'); }
  const t = e.target; if (t !== document.body && t !== gl.domElement && (t.closest('[popover]') || ['Tab', 'Enter', 'Space', 'Escape', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.code))) return;
  if (['F5', 'F11', 'F12'].includes(e.code) || e.code === 'Tab' && ![...sticky].some(k => MODS[k] === 'cmd') || anyPopOpen() && e.code === 'Escape') return;
  if (!(e.code in depth)) return; held.add(e.code); if (e.code in MODS) return;
  const ctrl = APPLE && e.ctrlKey, cmd = e.metaKey || !APPLE && e.ctrlKey && !e.altKey; if (cmd && !(ctrl && e.code === 'KeyQ') && !['KeyA', 'KeyS', 'KeyX', 'KeyC', 'KeyV', 'KeyZ'].includes(e.code)) { held.delete(e.code); return; } e.preventDefault();
  if (e.code === 'Escape' && near.on && !(os.menu || os.spot || os.panel || os.mission || os.ask) && !(os.top()?.app === 'calculator' && (os.calc.show !== '0' || os.calc.expr))) { held.delete('Escape'); return whole(); }
  if (e.repeat && !/^(Arrow|Backspace|Key|Digit|Space|F)/.test(e.code)) return;
  press(e.code, {ch: e.key.length === 1 && !cmd && !ctrl ? e.key : undefined, shift: e.shiftKey, cmd, ctrl, alt: e.altKey}); if (cmd) held.clear();
});
addEventListener('keyup', e => { if (e.code === 'CapsLock') return capsKey(e); held.delete(e.code); if (e.key === 'Meta') held.clear(); }); addEventListener('blur', () => held.clear());

/* ---- pointer ---- */
const ray = new THREE.Raycaster(), at = new THREE.Vector2(), inv = new THREE.Matrix4(); let act = null, hoverAt = null;
const aim = e => { at.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(at, cam); };
const pick = () => {
  if (activeScale !== 'mac') return null;
  if (xray.isVisible()) {
    const xh = ray.intersectObjects(xray.picks, false)[0];
    if (xh?.object?.userData?.xray) return {name: xh.object.userData.xray, xray: true, point: xh.point};
  }
  for (const h of ray.intersectObject(root, true)) { let o = h.object, key, name; for (let q = o; q && q !== root; q = q.parent) { if (!q.visible) { name = null; break; } key ||= q.userData.key; name ||= q.userData.part; } if (name) return {name, key, screen: o === part.display, point: h.point}; }
};
const glass = () => { part.display.updateWorldMatrix(true, false); inv.copy(part.display.matrixWorld).invert(); const r = ray.ray.clone().applyMatrix4(inv), k = (toScreen.z - r.origin.z) / r.direction.z; return toScreen.at(r.at(k, V(0, 0, 0))); };
gl.domElement.addEventListener('pointerdown', e => {
  gl.domElement.focus({preventScroll: true}); if (act || e.button > 0) return; aim(e); const h = pick(); act = {id: e.pointerId, x: e.clientX, y: e.clientY, h, far: 0, top: os.top()}; glowOn(null); if (!small) tip(null); if (!h) return;
  if (h.screen && lid.to > 8) { act.kind = 'screen'; const g = glass(), was = run; os.down(...g); act.win = [...os.wins].reverse().find(v => !v.min && !v.hid && g[0] >= v.x && g[0] <= v.x + v.w && g[1] >= v.y && g[1] <= v.y + v.h); if (os.state === 'on' && run === was) signal('click'); used(); }
  else if (h.key) { act.kind = 'key'; if (h.key in MODS) { sticky.has(h.key) ? sticky.delete(h.key) : sticky.add(h.key); used(); } else { act.key = h.key; held.add(h.key); press(h.key); } }
  else if (h.name === 'trackpad') { act.kind = 'pad'; act.m = {...os.mouse}; used(); }
  else if (['lid', 'screen'].includes(h.name) && lid.to > 8 && cam.position.clone().sub(ctl.target).dot(part.display.getWorldDirection(V(0, 0, 0))) < 0) { act.kind = 'lid'; act.from = lid.to; used(); }
  if (act.kind) { ctl.enabled = false; gl.domElement.setPointerCapture(e.pointerId); }
}, {capture: true});
gl.domElement.addEventListener('pointermove', e => {
  if (!act) { if (e.pointerType === 'mouse') hoverAt = rest = e; return; } if (e.pointerId !== act.id) { act.far = 99; return; } const dx = e.clientX - act.x, dy = e.clientY - act.y; act.far = Math.max(act.far, Math.hypot(dx, dy));
  if (act.kind === 'screen') { aim(e); os.move(...glass()); } else if (act.kind === 'pad') { const k = 2.2 * W / Math.min(innerWidth, innerHeight * 1.5); os.move(act.m.x + dx * k, act.m.y + dy * k); } else if (act.kind === 'lid') { lid.at = lid.to; setLid(act.from - dy * .32); }
});
const lift = e => { if (!act || e.pointerId !== act.id) return; const a = act; act = null; ctl.enabled = true; if (a.key) held.delete(a.key); if (a.kind === 'screen') os.up(); if (a.kind === 'lid' && a.far > 6) { moved = true; showTools(); }
  if (e.type === 'pointercancel') return; if (a.kind === 'pad' && a.far < 6) { const was = run; os.down(os.mouse.x, os.mouse.y); os.up(); if (os.state === 'on' && run === was) signal('click'); } if (a.far < 6) tap(a); };
/* Rapidly zoom out past max distance to step back up one schematic scale. */
gl.domElement.addEventListener('wheel', e => {
  if (activeScale !== 'mac' && e.deltaY > 0) {
    const dist = ctl.object.position.distanceTo(ctl.target);
    if (dist >= ctl.maxDistance * 0.96) {
      zoomOutCount = (zoomOutCount || 0) + 1;
      if (zoomOutCount >= 4) { zoomOutCount = 0; diveTo(SCH.SCALES[activeScale]?.up || 'mac'); }
      return;
    }
  }
  zoomOutCount = 0;
}, {passive: true});
let zoomOutCount = 0;

/* Clicking a part while hovering dives straight in on double click even if not taking apart. */
gl.domElement.addEventListener('pointerup', lift); gl.domElement.addEventListener('pointercancel', lift);
gl.domElement.addEventListener('wheel', e => { if (e.ctrlKey) return; aim(e); if (lid.to > 8 && os.top()?.app.match(/terminal|activity/) && pick()?.screen && os.hit(...glass())?.win === os.top()) { e.preventDefault(); e.stopPropagation(); os.wheel(e.deltaY); } }, {capture: true, passive: false});
let typing = false; gl.domElement.addEventListener('click', () => { if (typing) { typing = false; $('typer').focus({preventScroll: true}); } });
const wideNow = () => { const p = [0, W].map(x => part.display.localToWorld(toScreen.back(x, H / 2)).project(cam).x); return Math.abs(p[1] - p[0]) / 2 * innerWidth; };
/* The part under the pointer lights up and says its name. */
const SEATED = ['keyboard', 'touchid'];   // held in the top case, so they move with it
let hot = null; const warm = new Map(), named = n => M.PARTS[n === 'screws' ? 'bottom' : n]?.[0].replace(/,.*/, '') + (M.SOLDERED.includes(n) ? ' (soldered on)' : '');
const loosen = n => n && (n in pull) && n !== 'lid' && (any() || cam.position.y < 0) && !(solo && ['keyboard', 'case', 'touchid', 'trackpad'].includes(n)) && !(!any() && !['bottom', 'screws'].includes(n));
function glowOn(n) { if (n === hot) return; for (const o of glowOn.was || []) o[0].material = o[1]; glowOn.was = []; hot = n; if (n) part[n].traverse(o => { if (o.isMesh && o.material.emissive) { let m = warm.get(o.material); if (!m) warm.set(o.material, m = o.material.clone()); m.color.copy(o.material.color); m.emissive.set('#2456c8'); m.emissiveMap = null; m.emissiveIntensity = .55; glowOn.was.push([o, o.material]); o.material = m; } }); }
function tip(n, x, y) { const t = $('tip'); t.hidden = !n; if (n) { t.textContent = named(n); t.style.transform = `translate(${clamp(x + 14, 6, innerWidth - t.offsetWidth - 6)}px,${Math.max(6, y - 38)}px)`; } }
/* A tap on a part takes it out, or puts it back. */
function tap(a) {
  const n = a.h?.name;
  if (a.h?.xray) { card(n, true); return; }
  const nowT = performance.now();
  const divePart = a.kind === 'key' ? 'keyboard' : a.kind === 'screen' ? '' : n;
  const targetScale = divePart ? SCH.partToScale(divePart) : null;
  if (targetScale && lastTap.name === divePart && nowT - lastTap.t < 420 && (any() || targetScale === 'pixel' || targetScale === 'key')) {
    lastTap = {name: '', t: 0};
    return diveTo(targetScale);
  }
  card(n);
  if (a.kind === 'screen') { const v = os.top(), fresh = v && (v !== a.top || os.t - v.born < 400), writes = v && ['textedit', 'terminal', 'safari'].includes(v.app) && !os.menu; typing = small && near.on && (!!os.spot || writes && a.win === v); if (!near.on) { if (wideNow() < innerWidth * .72) closer(); } else if (small && v && (fresh || a.win === v) && near.win !== v) { done.add('glass'); closer(v); } else if (near.win && !os.wins.includes(near.win)) closer(); return; }
  if (near.on) return whole();
  if (a.kind === 'key') { lastTap = {name: divePart, t: nowT}; if (any()) { card('keyboard'); return; } return; }
  if (!n || a.kind === 'pad') return;
  lastTap = {name: n, t: nowT};
  if (n === 'lid' && lid.to <= 8) { flipped = false; setLid(M.OPEN); showTools(); go('front'); return; }
  if (cam.position.y < 0) flipped = true;
  if (['bottom', 'screws'].includes(n)) { done.add('under'); if (pull.bottom.to) inTurn(false, [...M.BACK.filter(k => pull[k].to), 'bottom', 'screws'], 90, 600); else takeApart(true, ['screws', 'bottom']); if (flipped) go(best()); return; }
  if (!loosen(n)) return; if (SEATED.includes(n)) return tap({...a, h: {...a.h, name: 'case'}}); const was = best(); if (pull[n].to) inTurn(false, [...(M.OVER.board.includes(n) && pull.board.to ? ['board'] : []), n], 450); else inTurn(true, [...(M.OVER[n] || []).filter(k => !pull[k].to), n], 200); done.add(was); hint(); say(M.PARTS[n][0] + (pull[n].to ? ' taken out' : ' put back')); if (small) { tip(n, a.x, a.y); clearTimeout(tap.off); tap.off = setTimeout(() => tip(null), 1600); } if (solo) go('insides', 900);
}

/* ---- explanations ---- */
function card(n, isXray = false) {
  lastCardPart = n || null;
  if (isXray && window.DATA?.PART?.[n]) {
    const dp = window.DATA.PART[n];
    const proc = os.w.find(n);
    $('card').hidden = false;
    newest('card');
    $('card-name').textContent = dp.name;
    $('card-text').textContent = dp.text;
    $('card-from').textContent = proc ? `Live PID ${proc.pid} · user ${proc.user} · ${dp.who}` : `${dp.layer.toUpperCase()} · ${dp.who}`;
    const sc = SCH.partToScale(n === 'cpu' ? 'soc' : n === 'mem' ? 'ram' : n === 'ssd' ? 'ssd' : n === 'display' ? 'screen' : '');
    $('card-dive').hidden = !sc;
    $('card-dive').dataset.scale = sc || '';
    return;
  }
  const p = M.PARTS[n === 'screws' ? 'bottom' : n];
  $('card').hidden = !on.what;
  if (on.what && n && p) newest('card');
  $('card-name').textContent = p ? p[0] : 'What it does';
  $('card-text').textContent = p ? p[1] : (small ? 'Tap' : 'Click') + ' any part to read about it.';
  $('card-from').textContent = p ? M.FROM[p[2]] : '';
  const sc = SCH.partToScale(n === 'screws' ? 'bottom' : n);
  $('card-dive').hidden = !(on.what && sc);
  $('card-dive').dataset.scale = sc || '';
}
$('card-dive').onclick = () => { const sc = $('card-dive').dataset.scale; if (sc) diveTo(sc); };
const newest = id => { document.body.dataset.panel = id; };   // a phone has room for one at a time
for (const b of document.querySelectorAll('[data-off]')) b.onclick = () => { const k = b.dataset.off; if (k === 'what' && !on.what) $('card').hidden = true; else $('s-' + k).click(); gl.domElement.focus({preventScroll: true}); };
for (const closeBtn of document.querySelectorAll('[popover] .off')) {
  closeBtn.addEventListener('click', () => {
    const target = closeBtn.getAttribute('popovertarget');
    const trigger = target === 'more' ? $('explain') : target === 'dive-menu' ? $('dive-btn') : null;
    if (trigger) setTimeout(() => trigger.focus({preventScroll: true}), 0);
  });
}
$('more').addEventListener('toggle', () => { if (activeScale === 'mac' && !moved && !near.on) go(best(), 500); });
for (const k of Object.keys(on)) {
  const el = $('s-' + k);
  if (!el) continue;
  el.onchange = e => {
    on[k] = e.target.checked;
    if (k === 'what') { card(null); newest(on.what ? 'card' : 'meters'); }
    if (k === 'meters') { $('meters').hidden = !on.meters; newest(on.meters ? 'meters' : 'card'); }
    if (k === 'slow' && on.slow && !on.flow) { on.flow = $('s-flow').checked = true; }
    if (k === 'flow' && !on.flow) { stop(); on.slow = $('s-slow').checked = false; }
    if (k === 'names') { if (activeScale === 'mac') labels(); else rebuildDeepLabels(); }
    if (k === 'xray') {
      xray.setVisible(on.xray);
      $('d-xray').checked = on.xray;
      if (on.xray && activeScale === 'mac') say('macOS X-ray enabled');
    }
    if (activeScale === 'mac' && (near.on || !moved)) go(best(), 500);
  };
}
$('d-xray').onchange = e => {
  on.xray = e.target.checked;
  $('s-xray').checked = on.xray;
  xray.setVisible(on.xray);
  if (on.xray && activeScale !== 'mac') diveTo('mac');
  say(on.xray ? 'macOS X-ray enabled' : 'macOS X-ray hidden');
};
const C = V(0, 0, 0), mid = (n, x, y, z, up, box) => ({n, p: V(x, y, z), up, box}), pf = {}; for (const q of M.PORTS) pf[q.name + q.y] = q;
const TAGS = [mid('screen', 149, 0, 11.4, -1, 'lid'), mid('keyboard', M.KEYS.find(k => k.code === 'Tab').x, M.KEYS.find(k => k.code === 'Tab').y, 12, 1), mid('trackpad', 0, -64, 12, 1), {...mid('touchid', M.KEYS.find(k => k.code === 'TouchID').x, M.KEYS.find(k => k.code === 'TouchID').y, 12, 1), out: 1}, {...mid('speakers', -148, 4, 11.6, 1), out: -1}, mid('bottom', 0, -40, 0, -1), mid('battery', 100, -60, 3, -1, 'in'), mid('soc', 0, 40, 4, -1, 'in'), mid('ssd', -105, -9, 4, -1, 'in'), mid('heat', 62, 80, 3, -1, 'in'), mid('fanL', M.FANS?.[0]?.x ?? -88, M.FANS?.[0]?.y ?? 45, 3, -1, 'in'), mid('fanR', M.FANS?.[1]?.x ?? 88, M.FANS?.[1]?.y ?? 45, 3, -1, 'in'), mid('board', 30, -4, 5, -1, 'in'), mid('antenna', 0, 104, 6, -1, 'in')];
for (const q of M.PORTS) TAGS.push({n: 'ports', text: q.name, p: V(q.side * M.W / 2, q.y, q.z), side: q.side});
function labels() { $('labels').replaceChildren(...(on.names ? TAGS.map(t => { t.el = document.createElement('span'); t.el.textContent = t.text || M.PARTS[t.n][0].replace(/,.*| with.*/, ''); return t.el; }) : [])); for (const t of TAGS) t.w = 0; $('lines').firstElementChild.setAttribute('d', ''); }
const place = (n, p) => part[n].localToWorld(C.copy(p)).clone();
/* Is this place in plain sight, or behind another part? Checked a few times a frame at most, because it is slow. */
const eye = new THREE.Raycaster(), seen = (n, w) => { const d = w.clone().sub(cam.position), l = d.length(); eye.set(cam.position, d.normalize()); eye.far = l + 1; for (const h of eye.intersectObject(root, true)) { if (h.object.material.opacity < .5) continue; let o = h.object; while (o && !o.userData.part) o = o.parent; return !o || o.userData.part === n || h.distance > l - .25; } return true; };
let look = 0; const near3 = n => { const o = part[n].children.filter(o => o.geometry); if (!o.length) return null; const m = o[Math.floor(Math.random() * o.length)], p = m.geometry.attributes.position, i = Math.floor(Math.random() * p.count); return part[n].worldToLocal(m.localToWorld(V(p.getX(i), p.getY(i), p.getZ(i)))); };
function check() { for (let k = 0; k < 3; k++) { const t = TAGS[look++ % TAGS.length], g = t.box === 'lid' ? part.lid : part[t.n], s = t.spot || t.p; if (seen(t.n, g.localToWorld(s.clone()))) { t.clear = 3; continue; } if (t.clear) { t.clear--; } if (!t.side && pull.case.at > .5) { const q = t.box === 'lid' ? null : near3(t.n); if (q && seen(t.n, g.localToWorld(q.clone()))) { t.spot = q; t.clear = 3; } } else t.spot = null; } }
function drawLabels() {
  check(); if (pull.case.at < .5) for (const t of TAGS) t.spot = null;
  const boxes = [], far = pull.case.at > .5, columns = far || innerWidth >= 1000 && !near.on, q0 = room(), col = [], lines = [], h = 26;
  for (const t of TAGS) {
    const g = t.box === 'lid' ? part.lid : part[t.n], w = g.localToWorld(C.copy(t.spot || t.p)).clone(), dir = (t.side ? V(t.side, 0, 0) : V(0, 0, t.up)).transformDirection(g.matrixWorld), see = dir.dot(cam.position.clone().sub(w)) > 0;
    let show = t.box === 'lid' ? see && lid.at > 30 : t.up === 1 ? see && (lid.at > 30 || far) : t.box === 'in' ? pull.bottom.at > .5 && see : see; if (far) show = !t.side; if (!t.clear) show = false; w.project(cam); if (w.z > 1) show = false; t.w ||= t.el.offsetWidth; t.el.style.visibility = show ? '' : 'hidden'; if (!show) continue;
    const x = (w.x + 1) / 2 * innerWidth, y = (1 - w.y) / 2 * innerHeight; if (columns) { col.push({t, x, y}); continue; }
    let lx = clamp(x - t.w / 2 + (t.out || 0) * (t.w / 2 + 14), 6, innerWidth - t.w - 6), ly = y - h / 2; for (let i = 0; i < 14 && boxes.some(b => lx < b[0] + b[2] + 4 && lx + t.w + 4 > b[0] && ly < b[1] + h && ly + h > b[1]); i++) ly += 9; boxes.push([lx, ly, t.w]); t.el.style.transform = `translate(${lx.toFixed(1)}px,${ly.toFixed(1)}px)`;
  }
  /* Taken apart: names stand in two columns beside the Mac, each with a line to its part. */
  if (col.length) { col.sort((a, b) => a.x - b.x); const half = col.length >> 1; [col.slice(0, half), col.slice(half)].forEach((c, right) => { c.sort((a, b) => a.y - b.y); const edge = (innerWidth < 700 ? 6 : Math.max(20, innerWidth / 2 - innerHeight * (far ? .72 : .64))) + (right ? q0.right : q0.left && Math.max(0, q0.left + 14 - Math.max(20, innerWidth / 2 - innerHeight * .64))), room = innerHeight - 130, gap = Math.min(46, room / c.length); let y = 0; c.forEach((q, i) => { q.ly = Math.max(q.y, y); y = q.ly + gap; }); const over = Math.max(0, y - gap - room); c.forEach((q, i) => { q.ly = Math.max(24 + i * gap, q.ly - over); const lx = right ? innerWidth - edge - q.t.w : edge; q.t.el.style.transform = `translate(${lx.toFixed(1)}px,${(q.ly - h / 2).toFixed(1)}px)`; lines.push(`M${(right ? lx : lx + q.t.w).toFixed(1)} ${q.ly.toFixed(1)}L${q.x.toFixed(1)} ${q.y.toFixed(1)}m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0`); }); }); }
  $('lines').firstElementChild.setAttribute('d', lines.join(''));
}

/* A spark that visits the parts a key press or click really involves. The path between them is simplified. */
const KEY = c => M.KEYS.find(k => k.code === c) || M.KEYS[60], chip = () => place('soc', V(0, 40, 4)), ram = () => place('ram', V(0, 60, 4)), disk = () => place('ssd', V(-105, -9, 4)), pic = () => part.display.localToWorld(toScreen.back(os.mouse.x, os.mouse.y)), text = () => { const v = os.top(); return part.display.localToWorld(v ? toScreen.back(v.x + v.w * .4, v.y + v.h * .3) : toScreen.back(W / 2, H / 2)); };
const ROUTES = {
  key: [['Keyboard', c => place('keyboard', V(KEY(c).x, KEY(c).y, 11.6)), 'The key closes a switch, and the keyboard reports which one.'], ['M1 Pro', chip, 'The core of macOS passes the key to the window manager, which gives it to the app in front.'], ['Memory', ram, 'The app keeps what you typed.'], ['M1 Pro', chip, 'The graphics cores draw the new picture.'], ['Screen', text, 'It lights up, a few hundredths of a second after you pressed.']],
  click: [['Trackpad', () => place('trackpad', V(0, -64, 11.6)), 'Sensors under the glass feel your finger press.'], ['M1 Pro', chip, 'macOS works out what is under the pointer and tells that app.'], ['Screen', pic, 'The app draws its answer.']],
  open: [['Storage', disk, 'The app’s instructions are read from the storage chips.'], ['Memory', ram, 'They are copied into memory, which is much faster.'], ['M1 Pro', chip, 'The cores start to run them.'], ['Screen', text, 'The app draws its window.']],
  save: [['Memory', ram, 'Your words are in memory, which forgets when the power goes.'], ['M1 Pro', chip, 'The chip scrambles them so only this Mac can read them.'], ['Storage', disk, 'The storage chips keep them, even with no power.']],
  lock: [['Touch ID', () => place('touchid', V(KEY('TouchID').x, KEY('TouchID').y, 11.6)), 'You pressed the Touch ID button.'], ['M1 Pro', chip, 'macOS locks. Your apps keep running behind the lock screen.'], ['Screen', () => part.display.localToWorld(toScreen.back(W / 2, H / 2)), 'The lock screen covers everything.']],
  lockmenu: [['M1 Pro', chip, 'You chose Lock Screen, so macOS locks. Your apps keep running behind the lock screen.'], ['Screen', () => part.display.localToWorld(toScreen.back(W / 2, H / 2)), 'The lock screen covers everything.']],
  lockkeys: [['Keyboard', () => place('keyboard', V(KEY('KeyQ').x, KEY('KeyQ').y, 11.6)), 'You held Control and Command and pressed Q.'], ['M1 Pro', chip, 'macOS locks. Your apps keep running behind the lock screen.'], ['Screen', () => part.display.localToWorld(toScreen.back(W / 2, H / 2)), 'The lock screen covers everything.']],
  music: [['M1 Pro', chip, 'The chip works out the sound as a long list of numbers.'], ['Speakers', () => place('speakers', V(-138, -82, 5)), 'The numbers become a changing push of electricity, and the speakers move the air.']]
};
const N = 46, sparkG = new THREE.BufferGeometry(); sparkG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); sparkG.setAttribute('a', new THREE.BufferAttribute(Float32Array.from({length: N}, (_, i) => i === N - 1 ? 2 : 1 - i / N), 1));
const spark = new THREE.Points(sparkG, new THREE.ShaderMaterial({transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {px: {value: dpr}}, vertexShader: 'attribute float a; uniform float px; varying float vA; void main() { vA = a; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = (a > 1.5 ? 90. : 6. + 34. * a * a) * px * 55. / -p.z; }', fragmentShader: 'varying float vA; void main() { float d = length(gl_PointCoord - .5) * 2.; if (vA > 1.5) { float h = smoothstep(1., .0, d); gl_FragColor = vec4(vec3(.25, .75, 1.) * (h * h * .55 + smoothstep(.09, .0, abs(d - .62)) * .7), 1.); return; } float k = exp(-d * d * 4.) * vA; vec3 c = mix(vec3(.55, .3, 1.), vec3(.3, .9, 1.), vA); gl_FragColor = vec4(mix(c, vec3(1.), exp(-d * d * 18.) * vA) , 1.) * k; }'})); spark.frustumCulled = false; spark.visible = false; spark.renderOrder = 20; scene.add(spark);
const wire = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({color: '#4d7dff', transparent: true, opacity: .55, depthTest: false, blending: THREE.AdditiveBlending})); wire.frustumCulled = false; wire.visible = false; wire.renderOrder = 19; scene.add(wire);
let run = null;
function stop() { run = null; spark.visible = wire.visible = false; $('flow').hidden = true; }
function signal(kind, code) { if (!on.flow || activeScale !== 'mac' || run && run.kind === 'open' && kind === 'click') return; const r = ROUTES[kind]; run = {kind, r, code, t: 0, i: -1, leg: on.slow ? 3.4 : .85}; $('flow').hidden = false; $('flow-steps').replaceChildren(...r.map(s => { const li = document.createElement('li'); li.textContent = s[0]; return li; })); $('flow-note').textContent = kind === 'key' ? `Shown about ${Math.round((r.length * run.leg) / .045 / 10) * 10} times slower than it happens. Path simplified.` : 'Shown much slower than it happens. Path simplified.'; }
function drawSignal(dt) {
  if (!run) return; const {r} = run, n = r.length; run.t += dt; const i = Math.min(n - 1, Math.floor(run.t / run.leg)); if (i !== run.i) { run.i = i; [...$('flow-steps').children].forEach((li, k) => li.classList.toggle('on', k === i)); $('flow-say').textContent = r[i][2]; if (on.slow) say(r[i][2]); } if (run.t > n * run.leg + (on.slow ? 3 : 2.2)) return stop();
  const pts = []; r.forEach((s, k) => { const p = s[1](run.code); if (k) { const q = pts.at(-1), m = q.clone().add(p).multiplyScalar(.5); m.y += .6; pts.push(m); } pts.push(p); }); const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), u = clamp(run.t / run.leg - .45, 0, n - 1), leg = Math.floor(u), f = Math.min(n - 1, leg + ease(clamp((u - leg) * 1.5, 0, 1))) / (n - 1), p = sparkG.attributes.position;
  for (let k = 0; k < N; k++) { const q = c.getPoint(clamp(f - k * .0035, 0, 1)); p.setXYZ(k, q.x, q.y, q.z); } { const q = r[Math.round(f * (n - 1))][1](run.code); p.setXYZ(N - 1, q.x, q.y, q.z); } p.needsUpdate = true; wire.geometry.setFromPoints(c.getPoints(80)); spark.visible = wire.visible = !near.on;   // close up, those parts are out of the picture, so only the words show
}

const bars = [...os.w.sched.P.cores, ...os.w.sched.E.cores].map((c, i) => {
  const d = document.createElement('div'), b = document.createElement('i');
  if (i > 5) d.className = 'slow';
  d.append(b);
  if (!i || i === 6) {
    const s = document.createElement('span');
    s.innerHTML = i
      ? '<span class="wide">Efficient cores</span><span class="thin">Efficient</span>'
      : '<span class="wide">Fast cores</span><span class="thin">Fast</span>';
    d.append(s);
  }
  $('cores').append(d);
  return {b, v: 0};
});
for (const b of document.querySelectorAll('[data-load]')) b.onclick = () => os.load(b.dataset.load);
let showing = null;
const LOAD_TEXT = {
  '': '',
  heavy: 'High-priority threads spread across P and E cores. Heat rises and the fans spin up.',
  ai: 'Event-driven background work stays on the two efficient cores with very few syscalls.',
  poll: 'Aggressive polling loop hits the kernel constantly, spiking syscalls and context switches.',
  pressure: 'Allocating memory past free frames forces compression and bursts kernel_task CPU.'
};
const showLoad = () => {
  showing = os.work;
  for (const x of document.querySelectorAll('[data-load]')) x.setAttribute('aria-pressed', x.dataset.load === os.work);
  $('load-say').textContent = LOAD_TEXT[os.work] || '';
};
let heat = 0, spin = 0, lastLoad = 0;
function drawMeters(dt, now) {
  const cs = [...os.w.sched.P.cores, ...os.w.sched.E.cores], live = ['on', 'locked'].includes(os.state);
  let sum = 0;
  if (showing !== os.work) showLoad();
  cs.forEach((c, i) => {
    const m = bars[i];
    m.v = lerp(m.v, live && c.t ? 1 : 0, 1 - Math.exp(-dt * 2.2));
    sum += m.v * (i > 5 ? 0.35 : 1);
    if (on.meters) m.b.style.height = (m.v * 100).toFixed(0) + '%';
  });
  heat = lerp(heat, sum / 6.7, 1 - Math.exp(-dt * 0.35));
  spin = lerp(spin, live && heat > 0.5 ? 1 : 0, 1 - Math.exp(-dt * 0.6));
  if (on.meters && now - lastLoad > 0.35) {
    lastLoad = now;
    const mt = os.w.metrics;
    $('load').textContent = os.state === 'off' ? 'The Mac is off.' : os.state === 'asleep' ? 'The Mac is asleep. Fans off.' : `${os.w.procs.size} processes · Fans ${spin > 0.15 ? 'on' : 'off'}.`;
    const tel = $('telemetry');
    if (tel) tel.textContent = `Syscalls ${mt.syscalls} · kernel_task ${mt.kernelTaskPct}% · VM ${os.w.vm.level()} (${os.w.vm.count('comp')} comp) · APFS xid ${os.w.fs.xid}`;
  }
}

/* ---- deep-dive navigation & time dial ---- */
const diveList = $('dive-list');
for (const id of SCH.SCALE_ORDER) {
  if (id === 'mac') continue;
  const sc = SCH.SCALES[id];
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.dataset.scale = id;
  btn.innerHTML = `<b>${sc.name}</b><small>${SCH.near(sc.size)}</small>`;
  btn.onclick = () => {
    try { $('dive-menu').hidePopover(); } catch {}
    diveTo(id);
  };
  diveList.append(btn);
}

function setTimeMode(mode) {
  if (!SCH.TIME_MODES[mode]) return;
  timeMode = mode;
  for (const b of document.querySelectorAll('[data-time]')) b.setAttribute('aria-pressed', b.dataset.time === mode);
  say('Speed: ' + SCH.TIME_MODES[mode].label);
}
for (const b of document.querySelectorAll('[data-time]')) b.onclick = () => setTimeMode(b.dataset.time);
$('dive-back').onclick = () => diveTo('mac');

function renderDiveHud() {
  const inDeep = activeScale !== 'mac';
  $('dive-hud').hidden = !inDeep;
  $('page-title').hidden = inDeep;
  document.body.classList.toggle('deep', inDeep);
  for (const btn of diveList.querySelectorAll('button')) {
    btn.setAttribute('aria-pressed', btn.dataset.scale === activeScale);
  }
  if (!inDeep) return;
  const sc = SCH.SCALES[activeScale];
  const crumbs = $('dive-crumbs');
  crumbs.replaceChildren(...SCH.trail(activeScale).map((item, idx, arr) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = item.name;
    if (idx === arr.length - 1) b.setAttribute('aria-current', 'location');
    b.onclick = () => diveTo(item.id);
    return b;
  }));
  $('dive-size').textContent = `View width ≈ ${SCH.near(sc.size)}`;
  $('dive-note').textContent = sc.note || '';
  $('dive-summary').textContent = sc.summary;
  const kids = $('dive-children');
  kids.replaceChildren(...(sc.children || []).map(cid => {
    const c = SCH.SCALES[cid];
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'dive-chip';
    b.textContent = `${c.name} →`;
    b.onclick = () => diveTo(cid);
    return b;
  }));
}

let deepLabelEls = [];
function rebuildDeepLabels() {
  $('labels').replaceChildren();
  if (!deepWorld) { deepLabelEls = []; return; }
  deepLabelEls = (deepWorld.labels || []).map(l => {
    const el = document.createElement('span');
    el.className = 'deep-tag';
    $('labels').append(el);
    return {l, el};
  });
}
function drawDeepLabels() {
  if (!deepWorld || !deepLabelEls.length) return;
  const p = V(0, 0, 0);
  const hudB = $('dive-hud').getBoundingClientRect();
  const topMin = hudB.height > 0 ? hudB.bottom + 10 : 76;
  const pRect = $('panels').getBoundingClientRect();
  const sidePanels = pRect.height > 0 && innerWidth > 700;
  const rightMax = sidePanels && pRect.left > innerWidth / 2 ? pRect.left - 18 : innerWidth - 12;
  const leftMin = sidePanels && pRect.left <= innerWidth / 2 ? pRect.right + 12 : 12;
  for (const {l, el} of deepLabelEls) {
    const text = typeof l.text === 'function' ? l.text() : l.text;
    if (el.textContent !== text) el.textContent = text;
    p.copy(l.at()).project(deepWorld.cam);
    const vis = p.z < 1 && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1.05;
    el.style.visibility = vis ? '' : 'hidden';
    if (!vis) continue;
    const w = el.offsetWidth || 120;
    const x = clamp((p.x + 1) / 2 * innerWidth, leftMin, Math.max(leftMin, rightMax - w));
    const y = clamp((1 - p.y) / 2 * innerHeight, topMin, innerHeight - 104);
    el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    el.classList.toggle('hot', !!l.hot?.());
  }
}

function attachControlsTo(targetCam, targetLook, minDist, maxDist) {
  ctl.object = targetCam;
  ctl.target.copy(targetLook);
  ctl.minDistance = minDist;
  ctl.maxDistance = maxDist;
  ctl.enabled = true;
  ctl.update();
}

function diveTo(id) {
  if (!SCH.SCALES[id]) return;
  trip = null;
  if (id === 'mac') {
    activeScale = 'mac';
    deepWorld = null;
    deepLabelEls = [];
    if (timeMode !== 'live') setTimeMode('live');
    sky.disc.position.set(0, apart() ? -34 : -13, 0);
    sky.disc.scale.setScalar(1.5);
    scene.add(sky.sky, sky.disc);
    attachControlsTo(cam, savedMacTarget || VIEW.front()[1], 4, 190);
    size();
    labels();
    renderDiveHud();
    showTools();
    say('Back on the Mac');
    return;
  }
  if (activeScale === 'mac') savedMacTarget = ctl.target.clone();
  const w = diveMgr.get(id);
  if (!w) return;
  stop();
  activeScale = id;
  deepWorld = w;
  w.renderedOnce = false;
  near.on = false;
  $('lines').firstElementChild.setAttribute('d', '');
  $('labels').replaceChildren();
  diveMgr.attachSky(w);
  w.cam.aspect = innerWidth / Math.max(1, innerHeight);
  w.cam.clearViewOffset();
  w.cam.updateProjectionMatrix();
  w.cam.position.setFromSpherical(new THREE.Spherical(w.view.r, w.view.pol, w.view.az)).add(w.view.at);
  attachControlsTo(w.cam, w.view.at, w.view.min || 5, w.view.max || 95);
  rebuildDeepLabels();
  renderDiveHud();
  showTools();
  say(`Dived into ${SCH.SCALES[id].name}`);
}

/* ---- every frame ---- */
const size = () => {
  gl.setPixelRatio(dpr);
  gl.setSize(innerWidth, innerHeight, false);
  cam.aspect = innerWidth / Math.max(1, innerHeight - foot());
  cam.setViewOffset(innerWidth, innerHeight - foot(), 0, 0, innerWidth, innerHeight);
  if (deepWorld) {
    deepWorld.cam.aspect = innerWidth / Math.max(1, innerHeight);
    deepWorld.cam.clearViewOffset();
    deepWorld.cam.updateProjectionMatrix();
  }
};
size(); { const [p, t] = VIEW.front(); cam.position.copy(p); ctl.target.copy(t); }
addEventListener('resize', () => { size(); for (const t of TAGS) t.w = 0; if (activeScale === 'mac' && (!moved || near.on)) go(best(), 1); });
$('stage').addEventListener('webglcontextlost', e => e.preventDefault());
const env = scene.environmentIntensity; let last = performance.now(), drawn = 0, backlight = -1, capsWas; const offs = V(0, 0, 0);
function frame(now) {
  const rawMs = now - last;
  const rawDt = Math.min(.05, rawMs / 1000); last = now;
  const timeScale = SCH.TIME_MODES[timeMode]?.scale ?? 1;
  const dt = rawDt * timeScale;
  simTime += dt;
  if (timeScale > 0) diveKeyDown = Math.max(0, diveKeyDown - rawDt * 3.5);
  let turn = false;
  if (timeScale > 0) os.tick(dt * 1000);
  drawMeters(timeScale > 0 ? rawDt : 0, now / 1000);

  /* Adaptive pixel ratio downscale if sustained frames drop below ~38 FPS */
  if (rawMs > 0 && rawMs < 200) {
    slowSamples.push(rawMs);
    if (slowSamples.length >= 60) {
      slowSamples.sort((a, b) => a - b);
      if (slowSamples[30] > 26 && dpr > 1.0) { dpr = Math.max(1, dpr - 0.25); size(); }
      slowSamples = [];
    }
  }

  if (activeScale !== 'mac' && deepWorld) {
    if (timeScale > 0 || !deepWorld.renderedOnce) {
      const snap = SCH.snapshot(os, {keyDown: diveKeyDown > 0.15, keyChar: diveKeyChar});
      deepWorld.tick(snap, dt, simTime);
      deepWorld.renderedOnce = true;
    }
    ctl.update(rawDt);
    if (!still && timeScale > 0) sky.tick(simTime);
    drawDeepLabels();
    gl.render(deepWorld.scene, deepWorld.cam);
    frame.n++;
    return;
  }

  if (Math.abs(lid.at - lid.to) > .02) { lid.at = act?.kind === 'lid' ? lid.to : lerp(lid.at, lid.to, still ? 1 : 1 - Math.exp(-rawDt * 6)); mac.open(lid.at); turn = true; } else if (act?.kind === 'lid') { mac.open(lid.at); turn = true; }
  for (const k in pull) { const p = pull[k]; if (SEATED.includes(k)) continue; if (p.wait > 0) { p.wait -= rawDt * 1000; continue; } if (p.at === p.to) continue; p.at = still ? p.to : p.at + clamp(p.to - p.at, -rawDt / .75, rawDt / .75); if (Math.abs(p.at - p.to) < .001) p.at = p.to; const e = ease(p.at), [x, y, z] = aside(k), g = part[k]; if (k === 'lid') part.hinge.position.set(x * e, M.HINGE.y + y * e, M.HINGE.z + z * e); else g.position.set(x * e, y * e, z * e); if (k === 'screws') for (const s of g.children) s.rotation.z = -e * 14; turn = true; }
  if (turn) for (const k of ['bottom', 'screws']) part[k].visible = !(solo && pull[k].at === 1);
  for (const k of SEATED) { Object.assign(pull[k], pull.case); part[k].position.copy(part.case.position); }
  if (turn && solo) { for (const k of M.SOLDERED) { const e = ease(pull[k].at), o = M.LAID[k]; part[k].position.set(o[0] * e, o[1] * e, o[2] * e); } const h = ease(pull.heat.at), l = M.LAID.heat; part.heat.position.set(0, (l[1] + 150 * ease(pull.board.at)) * h, l[2] * h); }
  for (const k in depth) { const to = held.has(k) || sticky.has(k) ? 1 : 0; if (Math.abs(depth[k] - to) > .002) { depth[k] = lerp(depth[k], to, 1 - Math.exp(-rawDt * 45)); const g = part.keys[k]; g.userData.z ??= g.position.z; g.position.z = g.userData.z - depth[k]; } }
  if (os.caps !== capsWas) { capsWas = os.caps; part.caps.material.color.set(os.caps ? '#3dff7a' : '#15171a'); }
  const lit = ['on', 'locked', 'boot'].includes(os.state) && lid.at > 8, kb = lit ? os.kb / 16 : 0; if (kb !== backlight) { backlight = kb; mac.mat.key.emissiveIntensity = kb * 1.1; }
  const b = lit ? .02 + .98 * (os.bright / 16) ** 1.3 : 0; part.display.material.color.setScalar(b); glow.intensity = b * 3 * clamp(lid.at / 90, 0, 1); part.rotor.fanL.rotation.z += rawDt * spin * 38; part.rotor.fanR.rotation.z -= rawDt * spin * 38;
  if (os.dirty && now - drawn > (small ? 40 : 30)) { drawn = now; pen.setTransform(K, 0, 0, K, 0, 0); os.draw(pen); map.needsUpdate = true; }
  if (trip) { trip.k = Math.min(1, trip.k + rawDt * 1000 / trip.ms); const e = ease(trip.k), s = new THREE.Spherical(lerp(trip.a.radius, trip.b.radius, e), lerp(trip.a.phi, trip.b.phi, e), lerp(trip.a.theta, trip.b.theta, e)); ctl.target.lerpVectors(trip.from, trip.t, e); cam.position.setFromSpherical(s).add(ctl.target); if (trip.k === 1) { trip = null; hoverAt = rest; } }
  { const o = offs.copy(ctl.target); ctl.target.set(clamp(o.x, -18, 18), clamp(o.y, -16, 24), clamp(o.z, -20, 22)); cam.position.add(o.sub(ctl.target).negate()); }
  ctl.update(rawDt); { const n = Math.min(40, Math.max(1, (cam.position.distanceTo(ctl.target) - 34) * .8)); if (Math.abs(n - cam.near) > cam.near * .1) { cam.near = n; cam.updateProjectionMatrix(); } } if (frame.n % 12 === 0) document.body.classList.toggle('dim', !near.on && !trip && !any() && cam.position.distanceTo(ctl.target) < 42); if (hoverAt && !trip) { aim(hoverAt); const h = pick(); gl.domElement.style.cursor = !h ? 'grab' : h.xray ? 'pointer' : h.screen && lid.to > 8 ? 'none' : h.key || h.name === 'trackpad' ? 'pointer' : ['lid', 'screen'].includes(h.name) && lid.to > 8 && cam.position.z > 0 ? 'ns-resize' : cam.position.y < 0 || any() || h.name === 'lid' ? 'pointer' : 'grab'; if (h?.screen && lid.to > 8) os.move(...glass()); const n = h && !h.screen && !h.xray && loosen(h.name) ? h.name === 'screws' ? 'bottom' : h.name : null; glowOn(n); tip(n, hoverAt.clientX, hoverAt.clientY); hoverAt = null; }
  /* From far off the speaker holes are smaller than a pixel. A faint shade stands in for them, and is gone up close. */
  part.haze.opacity = clamp((cam.position.distanceTo(ctl.target) - 26) / 30, 0, 1) * .3;
  cam.updateMatrixWorld(); lampB.position.copy(offs.set(-8, 14, 0).applyMatrix4(cam.matrixWorld)); lampB.target.position.copy(ctl.target); 
  /* Seen from below, the shadow-casting lamp moves below too, and shines across the parts so each one shows its height. */
  const low = cam.position.y < 0, open = pull.bottom.to && low; if (low !== lampLow) { lampLow = low; lampA.position.set(...low ? [-26, -20, -16] : [-12, 34, 16]); gl.shadowMap.needsUpdate = true; }
  lampA.intensity = lerp(lampA.intensity, open ? 4.2 : low ? 1.1 : .8, .08); lampB.intensity = lerp(lampB.intensity, open ? .35 : .9, .08); scene.environmentIntensity = lerp(scene.environmentIntensity, env * (open ? 1.05 : 1), .08); const side = cam.position.y < 0 ? 1 : -1, deep = side > 0 ? 15 : lerp(Math.min(sky.disc.position.y, -13), apart() ? -34 : -13, 1 - Math.exp(-rawDt * 3)); sky.disc.position.y = deep; const under = clamp(Math.abs(cam.position.y) / 13, 0, 1) * (side > 0 ? .7 : 1); sky.disc.visible = under > .02; sky.dim(under); if (!still) sky.tick(now / 1000);
  if (turn || frame.n < 3) gl.shadowMap.needsUpdate = true; frame.n++; if (on.flow) drawSignal(rawDt); if (on.names) drawLabels(); xray.update(os, rawDt); gl.render(scene, cam);
}
frame.n = 0; mac.open(lid.at); gl.setAnimationLoop(frame);

/* One stop for Tab, arrows between the buttons, where the browser does not do that itself. */
const tools = $('tools'); if (!('focusGroup' in HTMLElement.prototype)) { const list = () => [...tools.querySelectorAll('button')].filter(b => !b.hidden), rove = b => { for (const x of tools.querySelectorAll('button')) x.tabIndex = x === b ? 0 : -1; }; tabs = () => { const l = list(); if (!l.some(b => b.tabIndex === 0)) rove(l[0]); }; rove(list()[0]); tools.addEventListener('focusin', e => rove(e.target)); tools.addEventListener('keydown', e => { const l = list(), i = l.indexOf(document.activeElement), j = {ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: l.length - 1}[e.key]; if (j !== undefined) { e.preventDefault(); l[(j + l.length) % l.length].focus(); } }); }
showTools(); $('slow').hidden = true; document.body.classList.add('ready');
window.page = {near, closer, whole, solo: () => solo, os, mac, cam, ctl, gl, pull, lid, on, go, tap, press, setLid, back: toScreen.back, diveTo, activeScale: () => activeScale, setTimeMode, xray, snapshot: () => SCH.snapshot(os, {keyDown: diveKeyDown > 0.15, keyChar: diveKeyChar})};
window.ready = 1;
