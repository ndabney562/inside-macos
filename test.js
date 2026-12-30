require('./sim.js');
const A = require('assert');
const fs = require('fs');
const path = require('path');
const {Sched, VM, APFS, IPC, frames, launch, access} = Sim;

let n = 0, bad = 0;
const t = (s, f) => {
  try { f(); n++; console.log('ok', s); }
  catch (e) { bad++; process.exitCode = 1; console.log('FAIL', s, '|', String(e.message).split('\n')[0]); }
};
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const there = f => fs.existsSync(path.join(__dirname, f));
const share = (s, q) => [...s.threads.values()].filter(x => x.qos === q).reduce((a, x) => a + x.cpu, 0);

/* ---- Core engine: scheduler, VM, APFS, IPC, display timing, security ---- */
t('background never runs on a P core, even when P is idle', () => {
  const s = new Sched();
  for (let i = 0; i < 8; i++) s.add({qos: 'BG'});
  s.advance(3e5);
  A(s.P.cores.every(k => !k.segs.length));
  A(s.E.cores.every(k => k.t));
});

t('user-initiated prefers P, spills to E', () => {
  const s = new Sched();
  for (let i = 0; i < 3; i++) s.add({qos: 'IN'});
  s.advance(5e4);
  A(s.P.cores.filter(k => k.t).length === 3);
  for (let i = 0; i < 3; i++) s.add({qos: 'IN'});
  s.advance(5e4);
  A(s.P.cores.every(k => k.t) && s.E.cores.filter(k => k.t).length === 2);
});

t('low QoS is not starved, high QoS gets most', () => {
  const s = new Sched();
  for (let i = 0; i < 14; i++) s.add({qos: 'FG', proc: 'a' + i});
  for (let i = 0; i < 4; i++) s.add({qos: 'BG', proc: 'b'});
  for (let i = 0; i < 2; i++) s.add({qos: 'UT', proc: 'u'});
  s.advance(2e6);
  A(share(s, 'BG') > 0);
  A(share(s, 'UT') > 0);
  A(share(s, 'FG') > 10 * share(s, 'BG'));
  A(s.notes.length);
});

t('real-time wakes at once under load', () => {
  const s = new Sched();
  for (let i = 0; i < 20; i++) s.add({qos: 'FG'});
  s.advance(1e5);
  const r = s.add({qos: 'RT', run: 1000, sleep: 9000});
  A.equal(r.state, 'running');
  A.equal(r.cluster, 'P');
});

t('no thread on two cores, segs never overlap', () => {
  const s = new Sched();
  ['FG', 'IN', 'DF', 'UT', 'BG', 'RT', 'FIX'].forEach((q, i) => {
    for (let j = 0; j < 4; j++) s.add({qos: q, run: (i + 1) * 1500, sleep: 3000 * j, proc: q + j});
  });
  for (let i = 0; i < 3000; i++) {
    s.step();
    const r = [...s.P.cores, ...s.E.cores].map(k => k.t).filter(Boolean);
    A.equal(new Set(r).size, r.length);
    const w = s.cl.flatMap(c => Object.values(c.b).flatMap(b => b.wait));
    A.equal(new Set([...w, ...r]).size, w.length + r.length);
  }
  for (const c of s.cl) for (const k of c.cores) for (let i = 1; i < k.segs.length; i++) A(k.segs[i - 1].end <= k.segs[i].t0);
});

const inv = v => {
  for (const x of v.f) {
    if (x.st === 'free') A.equal(x.own.length, 0);
    x.own.forEach(e => { A.equal(e.fr, x); A.equal(e.st, 'res'); });
  }
  for (const l of v.pt.values()) l.forEach(e => {
    if (e.st === 'res') A(e.fr.own.includes(e));
    if (e.st === 'zip') A(v.zip.includes(e));
    if (e.st === 'swap') A(v.swap.includes(e));
  });
};

t('vm: zero-fill, cow, compress, swap, decompress', () => {
  const v = new VM();
  v.alloc('a', 10);
  for (let i = 0; i < 10; i++) v.touch('a', i, true);
  A.equal(v.st.zero, 10);
  const f = v.count('free');
  v.fork('a', 'b');
  A.equal(v.count('free'), f);
  v.touch('b', 0, true);
  A.equal(v.st.cow, 1);
  A.equal(v.count('free'), f - 1);
  inv(v);
  v.alloc('h', 150);
  for (let i = 0; i < 150; i++) { v.touch('h', i, true); inv(v); }
  A(v.st.comp > 0 && v.st.swapout > 0);
  const z = v.proc('a').findIndex(e => e.st === 'zip' || e.st === 'swap');
  A(z >= 0);
  v.touch('a', z);
  A(v.st.decomp + v.st.swapin > 0);
  inv(v);
  v.exit('h');
  inv(v);
  A.equal(v.level(), 'normal');
});

t('vm: runaway use ends in out-of-memory, quitting recovers', () => {
  const v = new VM();
  v.alloc('h', 400);
  for (let i = 0; i < 400 && !v.full; i++) v.touch('h', i, true);
  A(v.full);
  v.exit('h');
  A(!v.full);
  inv(v);
});

t('vm: clean file pages are dropped, not compressed', () => {
  const v = new VM();
  v.alloc('a', 80, 'f');
  for (let i = 0; i < 80; i++) v.touch('a', i);
  A(v.st.dropped > 0);
  A.equal(v.st.comp, 0);
  inv(v);
});

t('apfs: cow, clone, snapshot, crash', () => {
  const a = new APFS();
  a.create('x', 4); a.commit();
  const o = [...a.live.files.x.ext];
  a.clone('x');
  A.deepEqual(a.live.files['x copy'].ext, o);
  a.edit('x', 1);
  A.notEqual(a.live.files.x.ext[1], o[1]);
  A.equal(a.live.files['x copy'].ext[1], o[1]);
  a.crash();
  A.deepEqual(a.live.files.x.ext, o);
  A(!a.live.files['x copy']);
  a.snap(); a.remove('x'); a.commit();
  A(a.used().has(o[0]));
  a.unsnap(); a.commit();
  A(!a.used().has(o[0]));
});

t('apfs: a write never lands on a block the last checkpoint uses', () => {
  const a = new APFS(40);
  a.create('x', 6); a.commit();
  for (let i = 0; i < 60; i++) {
    const d = new Set([...a.disk.meta, ...Object.values(a.disk.files).flatMap(f => f.ext)]);
    const b = [...a.live.files.x.ext];
    a.edit('x', i);
    a.live.files.x.ext.forEach(e => { if (!b.includes(e)) A(!d.has(e)); });
    if (i % 5 === 4) a.commit();
  }
});

t('ipc: on-demand launch, rights, limit, crash hands the port back to launchd', () => {
  const p = new IPC();
  p.send(); A(p.log[0].bad);
  p.lookup(); p.send(); A(p.up);
  A(p.has('server', p.svc, 'R') && !p.has('launchd', p.svc, 'R'));
  p.receive(); p.answer();
  for (let i = 0; i < 5; i++) p.send();
  A.equal(p.svc.q.length, 5);
  p.send(); A.equal(p.svc.q.length, 5); A(p.waiting);
  p.receive(); A.equal(p.svc.q.length, 5); A(!p.waiting); p.answer();
  while (p.svc.q.length || p.got) { p.receive(); p.answer(); }
  p.send(); p.receive();
  const sv = p.svc, w = p.got;
  p.crash();
  A(!p.up && !p.got); A.equal(p.svc, sv);
  A(p.has('app', sv, 'S') && p.has('launchd', sv, 'R') && !p.has('server', sv, 'R'));
  A(!p.has('app', w.rp, 'R'));
  p.send(); A(p.up); A.equal(sv.q.length, 1);
});

t('frames', () => {
  let f = frames(60, 5, 3, 4);
  A(Math.abs(f.fps - 60) < 0.01 && f.hitch === 0);
  f = frames(60, 20, 3, 4);
  A(Math.abs(f.fps - 30) < 0.01 && f.hitch > 0);
  f = frames(120, 6, 2, 3);
  A(Math.abs(f.fps - 120) < 0.01);
});

t('security', () => {
  A(launch({sig: 'devid', quar: 1, notar: 1}).ok);
  A(!launch({sig: 'devid', quar: 1}).ok);
  A(launch({sig: 'devid', quar: 1, allow: 1}).ok);
  A(launch({sig: 'adhoc'}).ok);
  A(!launch({sig: 'none'}).ok);
  A(!launch({sig: 'broken'}).ok);
  A(!launch({sig: 'devid', notar: 1, quar: 1, malware: 1}).ok);
  A(!access({act: 'sys', root: 1, sip: 0, consent: 1}).ok);
  A(access({act: 'docs', consent: 1, sip: 1}).ok);
  A(!access({act: 'docs', sandbox: 1, consent: 1}).ok);
  A(!access({act: 'mem', root: 1, sip: 1}).ok);
});

/* ---- Live World & Telemetry ---- */
require('./data.js');
require('./world.js');
const {World} = globalThis;
const pid = (w, id) => w.find(id)?.pid;
const uniq = w => { const l = [...w.procs.values()].map(p => p.pid); A.equal(new Set(l).size, l.length); };

t('data: no predetermined tour scripts remain, and no duplicate pids', () => {
  A(!('TRIPS' in DATA));
  A(!('SHOW' in DATA));
  A(DATA.PARTS.length >= 60);
  const p = DATA.PARTS.filter(x => x.pid).map(x => x.pid);
  A.equal(new Set(p).size, p.length);
});

t('world: fresh desktop, live spawn/kill, launchd protection, and WindowServer logout', () => {
  const w = new World(6, 2);
  A.equal(w.sched.P.cores.length, 6);
  A.equal(w.sched.E.cores.length, 2);
  A.equal(pid(w, 'launchd'), 1);
  A(!w.kill('launchd').ok);
  const a = w.spawn('textedit');
  A.equal(a, w.spawn('textedit'));
  A(w.windows.includes('textedit'));
  A(w.metrics.syscalls > 0 && w.pulses.length > 0);
  w.kill('textedit');
  A(!w.find('textedit'));
  const o = pid(w, 'windowserver');
  w.kill('windowserver');
  A(!w.loggedIn);
  A.notEqual(pid(w, 'windowserver'), o);
  w.login();
  A(w.loggedIn && w.find('dock') && w.find('finder'));
  uniq(w);
});

t('world: terminal commands emit live telemetry and mutate APFS', () => {
  const w = new World(6, 2);
  const before = w.metrics.syscalls;
  w.run('touch note.txt');
  A(w.fs.live.files['note.txt']);
  w.run('cp -c note.txt copy.txt');
  A.deepEqual(w.fs.live.files['copy.txt'].ext, w.fs.live.files['note.txt'].ext);
  w.run('tmutil localsnapshot');
  A.equal(w.fs.live.snaps.length, 1);
  w.run('rm note.txt');
  A(!w.fs.live.files['note.txt']);
  A(w.metrics.syscalls > before);
});

/* ---- MacBook Pro hardware data ---- */
const MB = require('./mbpdata.js');
t('mac: every part has description and source, and keyboard layers are consistent', () => {
  for (const [k, p] of Object.entries(MB.PARTS)) {
    A.equal(p.length, 3, k);
    A(MB.FROM[p[2]], k);
    A(p[1].length < 180, k);
  }
  const X = MB.APART;
  A(X.trackpad[2] < X.case[2]);
  A.deepEqual(X.keyboard, X.case);
  A.deepEqual(X.touchid, X.case);
});

/* ---- Simulated MacOS Desktop + Live Workloads ---- */
require('./macos.js');
require('./macview.js');
const SCH = require('./schematic.js');
const pen = () => new Proxy({}, {
  get: (o, k) => k in o ? o[k] : k === 'measureText' ? s => ({width: String(s).length * 7}) : () => ({addColorStop() {}}),
  set: (o, k, v) => { o[k] = v; return true; }
});
const desk = () => { const m = new MacOS({now: () => new Date(2026, 11, 28, 9, 41)}); m.draw(pen()); return m; };
const tap = (m, id) => { m.draw(pen()); const h = m.where(id); A(h, 'missing ' + id); m.down(h.x + h.w / 2, h.y + h.h / 2); m.up(); m.draw(pen()); };
const type = (m, s) => { for (const c of s) m.key({code: c === ' ' ? 'Space' : c === '\n' ? 'Enter' : /[a-z]/i.test(c) ? 'Key' + c.toUpperCase() : /[0-9]/.test(c) ? 'Digit' + c : '', ch: c === '\n' ? '' : c}); };

t('screen: Dock opens every app and red button closes it', () => {
  for (const id of MacOS.DOCK) {
    const m = desk();
    tap(m, 'dock:' + id);
    A.equal(m.top()?.app, id, id);
    tap(m, 'close:' + m.top().n);
    A(!m.wins.some(w => w.app === id), id);
  }
});

t('screen: typing updates TextEdit, live keycode, bits, and syscall counter', () => {
  const m = desk();
  m.open('textedit');
  const syscalls0 = m.w.metrics.syscalls;
  m.key({code: 'KeyK', ch: 'k'});
  A.equal(m.top().text, 'k');
  A.equal(m.w.metrics.lastKey, 'k');
  A.equal(m.w.metrics.lastKeyCode, 40);
  A.equal(m.w.metrics.lastBits, '01101011');
  A(m.w.metrics.syscalls > syscalls0);
});

t('screen: file saved in TextEdit appears in Finder and Terminal', () => {
  const m = desk();
  m.open('textedit');
  type(m, 'hello');
  m.key({code: 'KeyS', cmd: true});
  const f = m.top().file;
  A(f && m.files[f] === 'hello');
  m.open('finder');
  m.draw(pen());
  A(m.where('file:' + f));
  m.open('terminal');
  type(m, 'cd Desktop\nls\n');
  A(m.top().out.join('\n').includes(f));
});

t('screen: live workloads compare Quiet AI vs Polling AI vs Memory hog', () => {
  const m = desk();
  m.load('ai');
  const aiStart = m.w.metrics.syscalls;
  let sawE = false, sawIdle = false;
  for (let i = 0; i < 60; i++) {
    m.tick(50);
    A(m.w.sched.P.cores.every(k => k.t?.proc !== 'work'));
    if (m.w.sched.E.cores.some(k => k.t?.proc === 'work')) sawE = true;
    else sawIdle = true;
  }
  const aiDelta = m.w.metrics.syscalls - aiStart;
  A(sawE, 'Quiet AI must run on E cores during event wakes');
  A(sawIdle, 'Quiet AI must block between event wakes');

  m.load('poll');
  const pollStart = m.w.metrics.syscalls;
  for (let i = 0; i < 60; i++) m.tick(50);
  const pollDelta = m.w.metrics.syscalls - pollStart;
  A(pollDelta > aiDelta * 5, `poll ${pollDelta} should exceed ai ${aiDelta} * 5`);

  m.load('pressure');
  for (let i = 0; i < 40; i++) m.tick(50);
  A(m.w.vm.count('comp') > 0, 'memory pressure should compress pages');
  A(m.w.metrics.kernelTaskPct > 0, 'kernel_task CPU should rise under memory pressure');
  m.load('');
  A.equal(m.w.vm.count('comp'), 0, 'clearing pressure frees hog pages');
});

t('screen: calculator, lid sleep/wake, shutdown/boot, and lock work', () => {
  const m = desk();
  m.open('calculator');
  type(m, '2+3*4');
  m.key({code: 'Enter'});
  A.equal(m.calc.show, '14');
  m.lid(false); A.equal(m.state, 'asleep');
  m.lid(true); A.equal(m.state, 'locked');
  m.key({code: 'Enter'}); A.equal(m.state, 'on');
  m.shutdown(); A.equal(m.state, 'off');
  m.key({code: 'KeyA'}); A.equal(m.state, 'boot');
  for (let i = 0; i < 100; i++) m.tick(100);
  A.equal(m.state, 'locked');
});

/* ---- Schematic state engine & scale hierarchy ---- */
t('schematic: scale tree is valid, monotonically smaller, and way()/trail() are consistent', () => {
  A(SCH.SCALES.mac && !SCH.SCALES.mac.up);
  for (const id of SCH.SCALE_ORDER) {
    const sc = SCH.SCALES[id];
    A(sc, 'missing scale ' + id);
    if (sc.up) {
      A(SCH.SCALES[sc.up], 'bad parent ' + sc.up);
      A(sc.size < SCH.SCALES[sc.up].size, `${id} size ${sc.size} not < ${sc.up}`);
    }
    const tr = SCH.trail(id);
    A.equal(tr[0].id, 'mac');
    A.equal(tr.at(-1).id, id);
  }
  A.deepEqual(SCH.way('mac', 'atoms'), ['chip', 'core', 'gate', 'atoms']);
  A.deepEqual(SCH.way('atoms', 'storage'), ['gate', 'core', 'chip', 'mac', 'storage']);
  A.deepEqual(SCH.way('chip', 'chip'), []);
});

t('schematic: partToScale, near, keyNumber, and bits', () => {
  A.equal(SCH.partToScale('soc'), 'chip');
  A.equal(SCH.partToScale('ram'), 'memory');
  A.equal(SCH.partToScale('ssd'), 'storage');
  A.equal(SCH.partToScale('keyboard'), 'key');
  A.equal(SCH.partToScale('screen'), 'pixel');
  A.equal(SCH.partToScale('battery'), null);
  A.equal(SCH.near(0.31), '31 cm');
  A.equal(SCH.near(1.6e-7), '1/500 of a hair');
  A.equal(SCH.keyNumber('k'), 40);
  A.equal(SCH.keyNumber(' '), 49);
  A.equal(SCH.bits('K'), '01001011');
});

t('schematic: live snapshot reflects 6P+2E cores, VM frames, and 96 APFS blocks', () => {
  const m = desk();
  m.open('textedit');
  m.key({code: 'KeyA', ch: 'a'});
  m.load('heavy');
  for (let i = 0; i < 20; i++) m.tick(50);
  const s = SCH.snapshot(m, {keyDown: true, keyChar: 'a'});
  A.equal(s.cores.length, 8);
  A.equal(s.cores.filter(c => c.cluster === 'P').length, 6);
  A.equal(s.cores.filter(c => c.cluster === 'E').length, 2);
  A.equal(s.vm.frames.length, 64);
  A.equal(s.apfs.blocks.length, 96);
  A.equal(s.key.char, 'a');
  A.equal(s.key.down, true);
  A.equal(s.key.bits, '01100001');
  A(s.apfs.blocks.some(b => b.state === 'live'));
});

/* ---- Single-repo congruency, UI fixes, and public hygiene ---- */
t('congruency: single index.html with zero legacy pages or broken references', () => {
  for (const gone of ['tour.html', 'deep.html', 'letter.html', 'dive.js', 'mac.js', 'scene.js', 'ui.js', 'plain.js', 'stops.js', 'model/mac.glb']) {
    A(!there(gone), 'legacy file still present: ' + gone);
  }
  const html = read('index.html');
  for (const [, f] of html.matchAll(/(?:src|href)="([^"#:?]+)(?:\?[^"]*)?"/g)) {
    A(there(f), 'index.html references missing file: ' + f);
  }
  A(!/tour\.html|deep\.html|letter\.html/.test(html + read('README.md') + read('mac3d.js')), 'dead link to retired page');
});

t('ui fixes: SEATED sync, keyboard tap while apart, focusGroup casing, popover polyfill, phone layout', () => {
  const js = read('mac3d.js');
  const css = read('mac3d.css');
  A(/for \(const s of SEATED\) pull\[s\]\.to = pull\.case\.to; showTools\(\);/.test(js), 'SEATED must sync before showTools');
  A(/if \(a\.kind === 'key'\) \{.*if \(any\(\)\) \{ card\('keyboard'\); return; \} return; \}/.test(js), 'keyboard tap while apart must not fall through');
  A(/'focusGroup' in HTMLElement\.prototype/.test(js), 'focusGroup property must use capital G');
  A(/Object\.hasOwn\(HTMLElement\.prototype, 'popover'\)/.test(js), 'conditional popover polyfill check missing');
  A(/#flow \{ bottom: calc\(136px/.test(css), 'phone #flow must clear two-row toolbar');
  A(/@supports not selector\(:popover-open\)/.test(css), 'popover fallback CSS missing');
});

t('look: zero orange hex or rgb values across app files', () => {
  const badCols = [];
  for (const f of ['index.html', 'mac3d.css', 'mac3d.js', 'scenes.js', 'xray.js', 'space.js']) {
    const s = read(f);
    for (const [h] of s.matchAll(/#[0-9a-f]{6}\b/gi)) {
      const [r, g, b] = [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16));
      const mx = Math.max(r, g, b), d = mx - Math.min(r, g, b);
      if (!d || d / mx < 0.6 || mx < 150 || r !== mx) continue;
      const hue = 60 * (((g - b) / d + 6) % 6);
      if (hue > 8 && hue < 46 && !['#ff5f57', '#febc2e'].includes(h.toLowerCase())) badCols.push(f + ' ' + h);
    }
  }
  A(!badCols.length, badCols.join(', '));
});

t('public hygiene: no personal Mac stats, private artifact links, or old repo references in docs', () => {
  for (const f of ['README.md', 'PROJECT.md', 'HANDOFF.md', 'VISION.md']) {
    const s = read(f);
    A(!/claude\.ai\/artifact\//.test(s), f + ' contains private artifact link');
    A(!/Measured on Noah's Mac/.test(s), f + ' contains personal Mac measurement');
    A(!/1\.45 billion/.test(s), f + ' contains personal Mac swap stat');
  }
});

t('regressions: TextEdit replace-selection undo, Activity scroll reaches last row, pulse IDs, kernel mode', () => {
  const m = desk();
  const v = m.open('textedit');
  type(m, 'original');
  m.key({code: 'KeyA', cmd: true});
  type(m, 'x');
  A.equal(v.text, 'x');
  m.key({code: 'KeyZ', cmd: true});
  A.equal(v.text, 'original', 'undo after select-all replace must restore original text');
  m.key({code: 'KeyZ', cmd: true, shift: true});
  A.equal(v.text, 'x', 'redo must restore replacement text');

  const act = m.open('activity');
  for (let i = 0; i < 60; i++) m.key({code: 'ArrowDown'});
  const fit = Math.floor((act.h - 40 - 118) / 25);
  A.equal(act.scroll, Math.max(0, m.w.procs.size - fit), 'arrow scroll must reach last process row');
  act.scroll = 0;
  for (let i = 0; i < 60; i++) m.wheel(100);
  A.equal(act.scroll, Math.max(0, m.w.procs.size - fit), 'wheel scroll must reach last process row');

  const w = new World(6, 2);
  const startLen = w.pulses.length;
  w.emit('ipc', 'terminal', 'zsh', 'same tick 1', 'app', 1);
  w.emit('ipc', 'launchd', 'terminal', 'same tick 2', 'kernel', 1);
  const [p1, p2] = w.pulses.slice(-2);
  A(w.pulses.length >= startLen + 0 && p2.id > p1.id && p1.t === p2.t, 'same-tick pulses must get unique increasing ids');
  w.reset();
  A.equal(w.pulseSeq, 0, 'world reset must reset pulseSeq');

  m.load('pressure');
  m.w.sched.add({proc: 'windowserver', qos: 'FIX', run: 5000, sleep: 100, name: 'ws'});
  m.w.sched.add({proc: 'logd', qos: 'UT', run: 5000, sleep: 100, name: 'logd'});
  m.w.sched.add({proc: 'mds', qos: 'BG', run: 5000, sleep: 100, name: 'mds'});
  for (let i = 0; i < 20; i++) m.tick(50);
  const snap = SCH.snapshot(m);
  for (const c of snap.cores) {
    if (['windowserver', 'logd', 'mds'].includes(c.proc)) A.equal(c.kernel, false, c.proc + ' must be user space');
    if (c.proc === 'kernel_task' || c.proc === 'kernel') A.equal(c.kernel, true, c.proc + ' must be kernel mode');
  }
});

t('codex round 1 fixes: screen double-click, micro tick carry, quiet AI bursts, context switches, terminal ls pulse, disk snapshots, wrapped scroll, own keys', () => {
  // 1. Screen clicks must not arm diveTo('pixel')
  const mac3d = read('mac3d.js');
  A(/const divePart = a\.kind === 'key' \? 'keyboard' : a\.kind === 'screen' \? '' : n;/.test(mac3d), 'screen click must not dive to pixel');

  // 2. Micro-mode sub-500us frames carry forward cleanly
  const s = new Sched(2, 2);
  s.add({proc: 'app', qos: 'IN', run: 50000, sleep: 1000, name: 'work'});
  const t0 = s.now;
  for (let i = 0; i < 600; i++) s.advance(333);
  A(s.now >= t0 + 190000, `expected scheduler to advance past 190ms, got ${s.now}`);

  // 3. Quiet AI blocks between events (does not keep E-cores pinned forever)
  const m = desk();
  m.load('ai');
  for (let i = 0; i < 10; i++) m.tick(50);
  const idleBetween = m.w.sched.E.cores.every(c => !c.t || c.t.proc !== 'work');
  A(idleBetween, 'Quiet AI must block between event wakes');

  // 4. Context switches counted on scheduler transitions (not ID sum)
  const w = new World(2, 2);
  const swBefore = w.metrics.contextSwitches;
  const th = w.sched.add({proc: 'app', qos: 'IN', run: 500, sleep: 500, name: 'toggle'});
  w.tick(2500);
  A(w.metrics.contextSwitches > swBefore + 1, 'multiple block/resume cycles in one tick must count each switch');
  w.sched.remove(th.id);

  // 5. Visible Terminal ls emits readdir/stat telemetry through MacOS.run
  const term = m.open('terminal');
  const syscallsBefore = m.w.metrics.syscalls;
  m.run(term, 'ls Desktop');
  A(m.w.metrics.syscalls > syscallsBefore, 'visible Terminal ls must emit fs telemetry');
  A(m.w.pulses.some(p => p.kind === 'fs' && /readdir/.test(p.label)), 'visible Terminal ls must send readdir pulse');

  // 6. Checkpointed snapshot extents remain visible as snap even after live snapshot is removed
  const mSnap = desk();
  mSnap.w.fs.create('Keep.txt', 2);
  const keepExt = [...mSnap.w.fs.live.files['Keep.txt'].ext];
  mSnap.w.fs.snap();
  mSnap.w.fs.remove('Keep.txt');
  mSnap.w.fs.commit();
  mSnap.w.fs.unsnap();
  const snapView = SCH.snapshot(mSnap);
  A(keepExt.every(b => snapView.apfs.blocks[b].state === 'snap'), 'checkpointed snapshot blocks must stay marked snap');

  // 7. Wrapped Terminal scroll limits allow scrolling long lines
  const mScroll = desk();
  const tv = mScroll.open('terminal');
  tv.cols = 30;
  tv.out = Array.from({length: 4}, () => 'x'.repeat(240));
  for (let i = 0; i < 40; i++) mScroll.wheel(-100);
  A(tv.scroll > 5, `wrapped long lines must allow scrolling, got ${tv.scroll}`);

  // 8. Inherited Object prototype keys are not treated as files
  A.equal(m.run(term, 'cat Desktop/constructor'), 'cat: Desktop/constructor: No such file or directory');
  A.equal(m.run(term, 'ls Desktop/constructor'), 'ls: Desktop/constructor: No such file or directory');
  A.equal(m.run(term, 'cp -c Desktop/constructor Desktop/copy.txt'), 'cp: constructor: No such file or directory');
});

t('codex round 2 fixes: between-tick switches, real context changes, completed Quiet AI CPU, __proto__ filename', () => {
  // 1. Switches occurring between ticks are reflected on the next tick
  const w = new World(2, 2);
  const baseSw = w.metrics.contextSwitches;
  w.sched.add({proc: 'app', qos: 'IN', run: 5000, sleep: 5000, name: 'bg'});
  w.tick(500);
  A(w.metrics.contextSwitches > baseSw, 'switches between ticks must be included in metrics.contextSwitches');

  // 2. Single continuously running thread across quantum expiry does not falsely increment switches
  const s = new Sched(1, 0);
  s.add({proc: 'solo', qos: 'IN', run: Infinity, sleep: 0, name: 'solo'});
  const swAfterStart = s.switches;
  s.advance(100000);
  A.equal(s.switches, swAfterStart, 'same thread keeping its core across quantum expiry must count 0 switches');

  // 3. Completed Quiet AI bursts stay in procCpu so Activity Monitor reports > 0%
  const m = desk();
  m.load('ai');
  for (let i = 0; i < 25; i++) m.tick(50);
  A((m.cpu.get('work') || 0) > 0, 'completed Quiet AI burst CPU must persist for Activity Monitor');

  // 4. __proto__ filename is stored as an own property on create and clone
  const fs = new APFS();
  fs.create('__proto__', 1);
  A(Object.prototype.hasOwnProperty.call(fs.live.files, '__proto__'), '__proto__ must be stored as an own entry');
  fs.clone('__proto__');
  A(Object.prototype.hasOwnProperty.call(fs.live.files, '__proto__ copy'), 'cloned __proto__ must be stored as an own entry');
  fs.commit();
  A(Object.prototype.hasOwnProperty.call(fs.disk.files, '__proto__'), '__proto__ must survive checkpoint');
});

t('fault 1: full-disk save checkpoints pending deletions before retrying', () => {
  const m = desk();
  // Fill container leaving exactly 2 free blocks so a fresh save + commit fails unless prior deletion checkpoints first
  m.w.fs.create('Filler.bin', 72);
  m.w.fs.commit();
  A.equal(m.w.fs.n - m.w.fs.used().size, 2);
  const term = m.open('terminal');
  m.run(term, 'rm Desktop/Filler.bin');
  A(m.w.fs.pend > 0, 'rm leaves deletion pending until checkpoint');
  const v = m.open('textedit');
  type(m, 'saved after rm');
  A.equal(m.save(v), true, 'save should checkpoint pending deletion and succeed');
  A(!m.ask, 'no full-disk error dialog after checkpointed retry');
  A.equal(m.files[v.file], 'saved after rm');

  // Existing-file save retry that still runs out of space must preserve the original extent
  const m2 = desk();
  const v2 = m2.open('textedit');
  type(m2, 'v1');
  A.equal(m2.save(v2), true);
  const f2 = v2.file;
  const origExt = [...m2.w.fs.live.files[f2].ext];
  m2.w.fs.create('Fill2.bin', 71);
  m2.w.fs.commit();
  A.equal(m2.w.fs.n - m2.w.fs.used().size, 2);
  m2.w.fs.snap();
  type(m2, ' edited');
  A.equal(m2.save(v2), false, 'retry after non-freeing snapshot checkpoint must fail cleanly');
  A.deepEqual(m2.w.fs.live.files[f2].ext, origExt, 'failed retry must restore original extent without leaking a block');
  A.equal(m2.w.fs.n - m2.w.fs.used().size, 2, 'free block count must remain intact after failed retry');
});

t('fault 2: idle kernel_task reading falls all the way to 0%', () => {
  const m = desk();
  m.load('pressure');
  for (let i = 0; i < 60; i++) m.tick(50);
  A(m.w.metrics.kernelTaskPct > 0, 'kernel_task should rise under memory pressure');
  m.load('');
  for (let i = 0; i < 120; i++) m.tick(50);
  A.equal(m.w.metrics.kernelTaskPct, 0, `idle kernel_task should decay to 0%, got ${m.w.metrics.kernelTaskPct}%`);
});

t('fault 3: touch keyboard button stays available inside dives', () => {
  const js = read('mac3d.js');
  A(/\$\('type'\)\.hidden = !\(small && \(near\.on \|\| inDeep\)\);/.test(js), '#type must stay visible on small/touch screens during dives');
});

t('fault 4: Pause freezes time-driven scene updates in mac3d.js and scenes.js', () => {
  const js = read('mac3d.js');
  const sc = read('scenes.js');
  A(/if \(timeScale > 0\) diveKeyDown = Math\.max/.test(js), 'diveKeyDown decay must freeze when paused');
  A(/drawMeters\(timeScale > 0 \? rawDt : 0/.test(js), 'drawMeters must pass 0 dt when paused');
  A(/if \(timeScale > 0 \|\| !deepWorld\.renderedOnce\)/.test(js), 'deepWorld.tick must freeze when paused after initial render');
  A(/w\.renderedOnce = false;/.test(js), 'diveTo must clear renderedOnce so cached dives refresh on entry while paused');
  A(/const sDt = dt => dt > 0 \? Math\.max\(dt, 0\.008\) : 0;/.test(sc), 'scenes.js must preserve dt=0 via sDt');
  A.equal((sc.match(/Math\.max\(dt,\s*0\.008\)/g) || []).length, 1, 'scenes.js must only clamp dt inside sDt helper');
});

t('fault 5: signal panel stays hidden during a dive', () => {
  const js = read('mac3d.js');
  A(/function signal\(kind, code\) \{\s*if \(!on\.flow \|\| activeScale !== 'mac'/.test(js), 'signal() must return early when activeScale !== mac');
});

console.log(`${n} passed, ${bad} failed`);
