/* One typed letter, from the key to the atoms: the places, what happens when, and what it costs. No drawing here, so Node can test it.
   COST is measured on a real Mac by measure/keycost.swift. Times marked "about" in the page are typical values, not timed on the reader's Mac. */
(function (root) {
'use strict';
/* size: how wide the view is, in meters. */
const PLACES = {
  mac: {name: 'The Mac', size: .31, see: 'Press any letter. Then fly down and find out where it went.'},
  key: {name: 'Under the key', up: 'mac', size: .03, see: 'A rubber dome holds the key up. Press hard enough and it folds, and two contacts meet.'},
  chip: {name: 'The chip', up: 'mac', size: .04, see: 'A city of 33.7 billion switches on a sliver of silicon. Each block does one kind of work: apps, graphics, video, AI.'},
  core: {name: 'A fast core', up: 'chip', size: 1.6e-3, note: 'Not to scale: six blocks stand for many', see: 'One core takes in instructions, works out the answer and stores it, up to 3.2 billion ticks a second.'},
  gate: {name: 'One transistor', up: 'core', size: 1.6e-7, note: 'Not to scale, and the front is cut away', see: 'A switch with no moving parts. Voltage on the gate turns it on. A second voltage pushes electrons through the thin fin of silicon.'},
  atoms: {name: 'Silicon atoms', up: 'gate', size: 3e-9, note: 'Loose electrons are really far fewer', see: 'Every atom shares electrons with four neighbors. A few loose ones are free to roam the whole crystal. Their drift is an electric current.'},
  memory: {name: 'Memory cells', up: 'mac', size: 9e-7, note: 'Not to scale: real towers are thinner', see: 'Each tower holds one bit. Full of charge is a 1, empty is a 0. The charge leaks, so it is topped up many times a second.'},
  pixel: {name: 'One pixel', up: 'mac', size: 3e-4, note: 'Not to scale: the layers are pulled apart', see: 'Three strips, red, green and blue, make one dot on the screen. Each has its own shutter. It is a tenth of a millimeter across.'},
  crystal: {name: 'Liquid crystals', up: 'pixel', size: 1.4e-8, note: 'Not to scale: the filters are really far apart', see: 'Rod-shaped molecules steer the light. Turn them and light gets through. Let them swing back and it goes dark.'}
};
/* t: when it starts, in milliseconds after the contacts touch. ms: how long it really takes. show: seconds on screen when following. */
const EVENTS = [
  {id: 'press', where: 'A key goes down', at: 'key', t: 0, ms: 5, show: 7, hold: .7, mode: 'hw', name: 'The switch closes', say: 'The key squashes a rubber dome. Two contacts touch, and the keyboard knows.'},
  {id: 'wake', where: 'The signal is on the chip', at: 'chip', t: 5, ms: .02, show: 7.5, mode: 'kernel', name: 'The chip gets a signal', say: 'The keyboard says which key. A worker called a core runs the kernel, the part of macOS in charge.'},
  {id: 'route', where: 'Your key press is in macOS', at: 'core', t: 5.02, ms: .3, show: 9, hold: .97, mode: 'kernel', title: 'Inside macOS', note: 'Programs, not parts: any core can run them', name: 'Your key press is passed along', say: 'The kernel hands it to the program that runs the screen, then back through the kernel to your app.'},
  {id: 'app', where: 'Your letter is in your app', at: 'core', t: 5.32, ms: 1.2, show: 7.5, mode: 'app', name: 'Your app goes to work', say: 'Your app turns the key into a letter. A violet flash means it is asking the kernel for help.'},
  {id: 'switch', where: 'Zoomed in: one switch in that core', at: 'gate', t: 6.52, ms: 1e-8, show: 8, mode: 'app', name: 'A switch flips', say: 'Your app runs on billions of switches like this. Voltage on the gate turns it on, and electrons flow.'},
  {id: 'drift', where: 'Zoomed in: the silicon in that switch', at: 'atoms', t: 6.52, ms: 1e-9, show: 7.5, mode: 'app', name: 'Electrons drift', say: 'The atoms stay put while loose electrons drift past. Bursts like this, in billions of switches, work out your letter.'},
  {id: 'store', where: 'Your letter is in memory', at: 'memory', t: 6.53, ms: 1e-4, show: 7.5, mode: 'app', name: 'Your app keeps it', say: 'Your app keeps the letter as bits: 1s and 0s. Here are eight. A full tower is a 1.'},
  {id: 'draw', where: 'Your letter is in the graphics cores', at: 'chip', t: 7.4, ms: 6, show: 7.5, mode: 'app', name: 'The picture is drawn', say: 'Your app shapes the letter. The graphics cores blend it with everything else on the screen.'},
  {id: 'shutter', where: 'One dot of your letter on screen', at: 'pixel', t: 14, ms: 8, show: 8.5, mode: 'hw', name: 'One dot of your letter', say: 'A light shines from the back. Behind each color strip is a shutter. Voltage opens the shutters.'},
  {id: 'turn', where: 'Zoomed in: one shutter in that dot', at: 'crystal', t: 22, ms: 20, show: 10, mode: 'hw', name: 'Inside the shutter', say: 'Only light that wiggles sideways fits the top slot. Voltage turns the rods, and the rods turn the wiggle.'},
  {id: 'seen', where: 'Your letter is on the screen', at: 'mac', t: 42, ms: 3, show: 6.5, mode: 'hw', name: 'It lights up', say: 'Key to light takes about 45 thousandths of a second, sometimes more. A blink takes even longer.'}
];
/* Who has the processor while the key is passed on (p runs from 0 to 1). Every handover between programs goes through the kernel. */
const runner = p => p > .82 ? 'app' : p < .46 || p > .72 ? 'kernel' : 'manager';
/* Who holds the letter meanwhile: 0 the kernel, 1 the screen program, 2 your app. In between, it is on its way. */
const holder = p => p < .36 ? 0 : p < .46 ? (p - .36) / .1 : p < .72 ? 1 : p < .82 ? 1 + (p - .72) / .1 : 2;
/* The stops of the journey, as the map beside the flight names them. */
const JOURNEY = [['Keyboard', ['press']], ['Chip', ['wake']], ['macOS', ['route']], ['Your app', ['app', 'switch', 'drift']], ['Memory', ['store']], ['Graphics', ['draw']], ['Screen', ['shutter', 'turn', 'seen']]].map(([name, steps]) => ({name, steps}));
/* The number macOS gives each key: kVK_ANSI_* in Apple's HIToolbox/Events.h. */
const KEYNUM = {a: 0, s: 1, d: 2, f: 3, h: 4, g: 5, z: 6, x: 7, c: 8, v: 9, b: 11, q: 12, w: 13, e: 14, r: 15, y: 16, t: 17, o: 31, u: 32, i: 34, p: 35, l: 37, j: 38, k: 40, n: 45, m: 46, ' ': 49, 1: 18, 2: 19, 3: 20, 4: 21, 6: 22, 5: 23, '=': 24, 9: 25, 7: 26, '-': 27, 8: 28, 0: 29, ']': 30, '[': 33, "'": 39, ';': 41, '\\': 42, ',': 43, '/': 44, '.': 47, '`': 50}, keyNumber = c => KEYNUM[c.toLowerCase()];
const TOTAL = EVENTS.at(-1).t + EVENTS.at(-1).ms;
/* Where the time goes, in whole thousandths of a second. */
const since = id => EVENTS.find(e => e.id === id).t, SPENT = [['Keyboard', 0, since('wake')], ['macOS and your app', since('wake'), since('draw')], ['Drawing', since('draw'), since('shutter')], ['Screen', since('shutter'), TOTAL]].map(([name, a, b]) => ({name, ms: Math.round(b) - Math.round(a)}));
/* Per letter, inside a small text app (M1 Pro, 2026-12-24, middle of 3 runs of 60 letters, idle use taken away). */
const COST = {calls: 48, switches: 13, cpuMs: 2.1, instructions: 6e6, mJ: 2.9, callNs: 119, swapNs: 5200, plainNs: 1};
const bits = c => (c.charCodeAt(0) & 255).toString(2).padStart(8, '0');

/* The letter's own clock. real: true speed. slow: 100 times slower. follow: every event gets time to be seen. */
class Clock {
  constructor(mode = 'follow', fire = () => {}) { this.mode = mode; this.fire = fire; this.runs = []; this.text = ''; this.done = 0; this.typed = 0; this.wait = false; }
  type(c) { if (this.mode !== 'real') this.finish(); this.typed++; this.runs.push({c, ms: 0, i: 0, u: 0, told: 0}); }
  finish() { for (const r of this.runs) this.end(r); this.runs = []; }
  end(r) { this.text += r.c; this.done++; }
  step(dt) {
    for (const r of this.runs) {
      if (this.mode === 'follow') { const e = EVENTS[r.i]; r.u += dt / e.show; if (this.wait && r.i < EVENTS.length - 1) r.u = Math.min(r.u, e.hold || .94); if (r.u >= 1) { r.i++; r.u = 0; } const n = EVENTS[Math.min(r.i, EVENTS.length - 1)]; r.ms = r.i >= EVENTS.length ? TOTAL : n.t + n.ms * r.u; }
      else { r.ms += dt * 1000 / (this.mode === 'slow' ? 100 : 1); let i = 0; while (i < EVENTS.length && r.ms >= (EVENTS[i + 1]?.t ?? TOTAL)) i++; r.i = i; const e = EVENTS[i]; r.u = e ? Math.min(1, Math.max(0, (r.ms - e.t) / e.ms)) : 1; }
      while (r.told < EVENTS.length && r.told <= r.i) this.fire(EVENTS[r.told++], r.c);
    }
    while (this.runs.length && this.runs[0].i >= EVENTS.length) this.end(this.runs.shift());
  }
  /* Go to the start of event i. */
  jump(i) { const r = this.run; if (!r) return; this.runs = [r]; r.i = i; r.u = 0; r.ms = EVENTS[i].t; r.told = i + 1; this.fire(EVENTS[i], r.c); }
  /* This step has played and is waiting for the visitor. */
  get held() { const r = this.run; return this.wait && this.mode === 'follow' && !!r && r.i < EVENTS.length - 1 && r.u >= (EVENTS[r.i].hold || .94); }
  get busy() { return this.runs.length > 0; }
  get run() { return this.runs.at(-1) || null; }
  get now() { return this.run ? EVENTS[this.run.i] : null; }
  get u() { return this.run ? this.run.u : 0; }
  get ms() { return this.run ? this.run.ms : 0; }
  get letter() { return this.run?.c || this.text.at(-1) || 'K'; }
  past(id) { return !this.run || this.run.i > EVENTS.findIndex(e => e.id === id); }
}
/* What a place is inside, biggest first. */
const trail = id => { const l = []; while ((id = PLACES[id].up)) l.unshift(PLACES[id].name); return l.join(' › '); };
/* The letter as people, computers and memory cells write it. */
const code = ch => `${ch === ' ' ? 'space' : ch} = ${ch.charCodeAt(0)} = ${bits(ch)}`;
/* Energy as a share of a full 69.6 Wh battery. */
const share = letters => { const p = letters * COST.mJ / 1000 / (69.6 * 3600) * 100; return p ? p.toFixed(Math.max(0, 1 - Math.floor(Math.log10(p)))) + '%' : '0%'; };
/* Sizes people can picture: centimeters, millimeters, then a hair (80 millionths of a metre) cut into pieces. */
const near = m => m >= .01 ? `${+(m * 100).toPrecision(2)} cm` : m >= 8e-5 ? `${+(m * 1e3).toPrecision(2)} mm` : `1/${(+(8e-5 / m).toPrecision(2)).toLocaleString('en-US')} of a hair`;
const api = {JOURNEY, keyNumber, SPENT, near, runner, holder, trail, code, share, PLACES, EVENTS, TOTAL, COST, bits, Clock};
if (typeof module !== 'undefined') module.exports = api; else root.LETTER = api;
})(this);
