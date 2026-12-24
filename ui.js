/* The panels around the 3D Mac. All state lives in the World (world.js) or in S; scene.js only draws it. */
(function () {
'use strict';
const {QOS} = Sim, {LAYERS, PARTS, PART, MECH, TRIPS, SOURCES} = DATA;
const w = new World();
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const b = (act, arg, label, extra = '') => `<button type="button" data-act="${act}" data-arg="${esc(arg)}" ${extra}>${label}</button>`;

/* A side panel fits: a wide window, or a phone on its side. style.css uses the same rule. */
const sideways = matchMedia('(min-width: 900px), (min-width: 640px) and (max-height: 500px)'), wide = () => sideways.matches;

const S = {done: false, playing: !reduced, speed: 20, trip: null, step: 0, seen: 0, auto: false, part: null, hz: 60, app: 6, srv: 3, gpu: 4,
  sec: {sig: 'devid', quar: true, notar: true, malware: false, allow: false, act: 'docs', sandbox: true, entitled: false, consent: false, root: false, sip: true},
  addr: '0x16fdff2a8', layer: null, big: false, did: null, board: 'app', detail: innerWidth >= 900 && innerHeight > 500, term: 'Type help, or tap a command below.\n', mproc: 'textedit'};
let view = 'machine', mine = [], autoTimer = 0, hogTimer = 0;

/* Write HTML only when it changed, so buttons are not replaced under a finger, and keep keyboard focus. */
function set(sel, html) {
  const el = $(sel); if (!el || el._h === html) return;
  const f = document.activeElement, key = f && el.contains(f) ? [f.dataset.act, f.dataset.arg] : null;
  el.innerHTML = html; el._h = html;
  if (key) [...el.querySelectorAll('[data-act]')].find(x => x.dataset.act === key[0] && x.dataset.arg === key[1])?.focus({preventScroll: true});
}

const icon = id => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[id]}"/></svg>`;
const TICON = {open: 'textedit', key: 'input', save: 'ssd', web: 'safari', cam: 'videocall', sound: 'music', ls: 'terminal', copy: 'pboard', find: 'spotlight', first: 'download', crash: 'reportcrash', pressure: 'mem', sleep: 'powerd', quit: 'uiagent', boot: 'launchd'};
const foot = () => `<section class="foot"><h3>The Mac’s clock</h3><div class="row">${b('play', '', S.playing ? 'Pause' : 'Run')}<label for="speed">Speed</label><select id="speed">${[[5, 'Very slow'], [20, 'Slow'], [100, 'Faster']].map(([v, n]) => `<option value="${v}"${S.speed === v ? ' selected' : ''}>${n}</option>`).join('')}</select>${b('reset', '', 'Reset the Mac')}</div><p class="sub">A teaching model, not Apple software, and not made or approved by Apple. Process numbers are invented. <a href="#accuracy">How true is this?</a></p></section>`;

/* ---------- views ---------- */
const VIEWS = {};

VIEWS.machine = {
  label: 'The Mac',
  build: () => `
    <div id="detail"></div>
    <section id="pick"><h2>What do you want to watch?</h2><p class="sub tip">Or drag the Mac to turn it, and tap any part.</p><div id="trips" class="trips"></div></section>
    <div class="more">
      <section><h3>Look at one layer</h3><div id="layers" class="layers"></div></section>
      <section><details><summary>How the parts talk to each other</summary><dl>${Object.values(MECH).map(([n, d]) => `<dt>${n}</dt><dd>${d}</dd>`).join('')}</dl></details></section>
      ${foot()}
    </div>`,
  update() {
    set('#trips', TRIPS.map(t => b('trip', t.id, `${icon(TICON[t.id])}<span>${t.name}<small>${t.short}</small></span>`)).join(''));
    set('#layers', LAYERS.map(([id, name]) => b('layer', id, `<i style="background:var(--l-${id})"></i>${name}`, `aria-pressed="${S.layer === id}"`)).join(''));
    const p = PART[S.part], live = p && w.find(p.id), L = LAYERS.find(l => l[0] === S.layer);
    const chips = l => `<div class="chips">${PARTS.filter(q => q.layer === l).map(q => b('part', q.id, esc(q.name), q.id === S.part ? 'aria-pressed="true"' : '')).join('')}</div>`;
    set('#detail', p ? `<div class="head"><h2>${icon(p.id)}<span>${esc(p.name)}<small>${AKA[p.id]}</small></span></h2>${b('part', p.id, '✕', 'aria-label="Close"')}</div><p>${DATA.SAY[p.id]}</p>
        ${p.layer === 'app' || p.layer === 'svc' ? `<div class="row">${live ? b('killpart', p.id, 'Kill it') : b('startpart', p.id, 'Start it', 'class="on"')}<span class="sub">${live ? 'Running as pid ' + live.pid : 'Not running'}</span></div>${S.did === p.id ? `<p class="now">${esc(w.log[0] || '')}</p>` : ''}` : ''}
        ${LAB[p.id] ? `<div class="row"><a class="go" href="#${LAB[p.id]}">Play with the working model</a></div>` : ''}
        <details class="keys"><summary>The technical detail</summary><p>${p.text}</p><p class="sub">${esc(p.who)}<br><span class="mono">${esc(p.path)}</span></p></details>${chips(p.layer)}`
      : L ? `<div class="head"><h2>${L[1]}</h2>${b('whole', '', '✕', 'aria-label="Back to the whole Mac"')}</div><p>${L[2]}${L[0] === 'app' || L[0] === 'svc' ? ' The small faded ones are not running right now.' : ''}</p>${chips(L[0])}` : '');
    $('#pick').hidden = !!(p || L);
  }
};
const AKA = DATA.AKA, LAB = {sched: 'processor', cpu: 'processor', vm: 'memory', mem: 'memory', mach: 'messages', apfs: 'storage', ssd: 'storage', drivers: 'screen', windowserver: 'screen', display: 'screen', mac: 'security', syspolicyd: 'security', tccd: 'security', terminal: 'terminal', zsh: 'terminal'};

VIEWS.processor = {
  label: 'Processor',
  latest: () => { const c = w.sched.cl.flatMap(x => x.cores), n = w.sched.cl.flatMap(x => Object.values(x.b).flatMap(y => y.wait)).length, busy = c.filter(x => x.t).length; return `${busy} of ${c.length} cores busy, ${n} ${n === 1 ? 'job' : 'jobs'} waiting for a turn.`; },
  build: () => `
    <section class="panel"><h2>Who gets a turn next</h2><p>The processor has a handful of cores, and each does one job at a time. There are far more jobs, so they take turns, and urgent ones go first.</p><div class="row">${b('starve', '', 'Overload it', 'class="on"')}${b('clearload', '', 'Take my jobs away')}</div><details class="keys"><summary>What the blocks mean</summary><p class="sub">P blocks are performance cores, E blocks are efficiency cores. The trail behind each is its last 120 ms of work, colored by urgency. Discs are threads, or jobs, waiting for a core.</p></details></section>
    <div class="cols">
      <section class="panel"><h3>Add a job that never stops</h3><p class="sub">Pick how urgent it is.</p><div class="row">${['RT', 'FG', 'IN', 'DF', 'UT', 'BG'].map(k => b('add', k, `<span class="chip"><i class="q-${k}"></i>${KIND[k]}</span>`)).join('')}</div><p id="mine" class="sub" style="margin-top:8px"></p></section>
      <section class="panel"><h3>Who just got a turn early</h3><ul id="notes" class="log"></ul></section>
    </div>
    <section class="panel"><details class="keys"><summary>The technical version: deadlines</summary><p class="sub">macOS’s own names, in the same order as the buttons: ${['RT', 'FG', 'IN', 'DF', 'UT', 'BG'].map(k => QOS[k].label).join(', ')}.</p><p class="sub">For the performance cluster. “Late” means the class has waited past its deadline. It runs next, unless a more urgent class still has some warp left: a short allowance for jumping ahead.</p><div class="scroll" id="buckets"></div></details></section>${foot()}`,
  update() {
    const s = w.sched;
    const count = {}; for (const id of mine) { const t = s.threads.get(id); if (t) count[t.qos] = (count[t.qos] || 0) + 1; }
    set('#mine', Object.keys(count).length ? 'Your jobs: ' + Object.entries(count).map(([k, n]) => n + ' × ' + KIND[k].toLowerCase()).join(', ') + '.' : 'Nothing added yet. Only the Mac’s own light work is running.');
    set('#notes', s.notes.slice(-5).reverse().map(n => `<li><span class="num">${(n.t / 1000).toFixed(0)} ms</span> · ${esc(early(n.s))}</li>`).join('') || '<li>No job has waited long enough to jump the queue yet. Overload it, and it soon will.</li>');
    set('#buckets', `<table><tr><th>Class</th><th>Waiting</th><th>Deadline in</th><th>Slice</th></tr>${['FG', 'IN', 'DF', 'UT', 'BG'].map(k => { const c = k === 'BG' ? s.E : s.P, x = c.b[k]; return `<tr><td><span class="chip"><i class="q-${k}"></i>${QOS[k].label}${k === 'BG' ? ' (E)' : ''}</span></td><td class="num">${x.wait.length}</td><td class="num">${x.wait.length ? late((x.dl - s.now) / 1000) : '–'}</td><td class="num">${QOS[k].q / 1000} ms</td></tr>`; }).join('')}</table>`);
  }
};
const KIND = {RT: 'Split-second, like sound', FG: 'What you are doing', IN: 'What you just asked for', DF: 'Everyday work', UT: 'Longer jobs', BG: 'Can wait'};
const early = s => { const m = s.match(/: (.+) reached its deadline, so it runs ahead of (.+)$/), k = l => KIND[Object.keys(QOS).find(q => QOS[q].label === l)]; return m ? `“${k(m[1])}” had waited long enough, so it went before “${k(m[2])}”` : s; };
/* Logs: the everyday sentence first, the model’s own words behind a tap. */
const plainLog = (l, bad) => { const s = l.s || l, e = DATA.easy(s) || s; return `<li class="${l.bad ? 'bad' : ''}">${esc(e)}</li>`; };
const techLog = id => `<details class="keys"><summary>The technical version</summary><ul id="${id}" class="log"></ul></details>`;
const late = ms => ms < 0 ? Math.ceil(-ms) + ' ms late' : ms.toFixed(0) + ' ms';
function addThread(qos) {
  if (mine.length >= 40) return;
  const rt = qos === 'RT';
  mine.push(w.sched.add({proc: 'load-' + qos, qos, run: rt ? 2000 : Infinity, sleep: rt ? 8000 : 0, name: 'Your ' + QOS[qos].label + ' thread'}).id);
}

const OWNER = {windowserver: 'W', finder: 'F', dock: 'D', textedit: 'T', safari: 'S', music: 'M', videocall: 'V', terminal: 'R', zsh: 'Y', 'ls command': 'L', hog: 'H', webcontent: 'C', webnet: 'N', download: 'X', spotlight: 'Q', reportcrash: '!', mdworker: 'K', mdstores: 'I', syspolicyd: 'G', uiagent: 'U'};
/* The memory log uses the model's own short names: show the real ones. */
const nice = x => view === 'memory' ? x.replace(/\b(windowserver|finder|dock|textedit|safari|music|videocall|terminal|webcontent|webnet|spotlight|reportcrash|mdworker|mdstores|syspolicyd|uiagent|hog)\b/g, n => pname(n)) : x;
const pname = n => { const [id, ...rest] = n.split(' child'); return id === 'hog' ? 'the hungry app' : (w.find(id)?.name || APPNAMES[id] || id) + rest.map(x => ' child' + x).join(''); };
VIEWS.memory = {
  label: 'Memory',
  latest: () => w.vm.full ? 'Memory is full, and so is the space on the disk. macOS would now ask you to quit something.' : DATA.easy(w.vm.log[0]?.s || '') || 'Press a button. What the Mac does shows here.',
  build: () => `
    <section class="panel"><h2>Who gets the memory</h2><p>Every program wants memory, and there is only so much. Let one hungry app take it all, and watch the Mac cope.</p><div class="row">${b('mem', 'hog', 'Open far too much', 'class="on"')}${b('mem', 'unhog', 'Quit the hungry app')}</div><details class="keys"><summary>What the blocks mean</summary><p class="sub">Each cube is 16 KB. Blue is in use, and its letter is the owner: W for WindowServer, F for Finder, H for the hungry app. Dark k is the kernel, purple z is squeezed (compressed), green is from a file.</p></details><div class="stats" id="mstats"></div></section>
    <div class="cols">
      <section class="panel"><h3>Which program?</h3><p class="sub">Acting as <b id="mname"></b>. Switch to:</p><div class="row" id="mprocs"></div><h4>Make it</h4><div class="row">${b('mem', 'alloc', 'Use more memory')}${b('mem', 'write', 'Change something')}${b('mem', 'fork', 'Copy itself')}${b('mem', 'file', 'Read a file')}</div></section>
      <section class="panel"><h3>What the Mac did</h3><ul id="mlog" class="log"></ul>${techLog('mtech')}</section>
    </div>
    <section class="panel"><details class="keys"><summary>The technical version: how an address is split</summary><p class="sub">A user address is 47 bits here. With 16 KB pages the last 14 bits are the position inside the page, and three 11-bit indexes walk the page tables.</p><label for="addr">Address</label><input type="text" id="addr" class="mono" spellcheck="false" autocomplete="off" value="${esc(S.addr)}"><div id="bits" class="bits"></div></details></section><section class="panel"><h3>What the letters mean</h3><div class="key" id="mkey"></div></section>${foot()}`,
  update() {
    const v = w.vm, level = v.level();
    set('#mstats', `<div><b class="${level === 'normal' ? 'good' : 'bad'}">${{normal: 'Fine', warning: 'Tight', critical: 'Very tight'}[level] || level}</b><span>right now</span></div><div><b>${v.count('free')}</b><span>free</span></div><div><b>${v.stored('zip')}</b><span>squeezed</span></div><div><b>${v.stored('swap')}</b><span>moved to disk</span></div>`);
    const names = [...v.pt.keys()];
    set('#mkey', '<span><i style="background:#46559c"></i>wired for the kernel</span><span><i style="background:#2467e8"></i>in use</span><span><i style="background:#00a19b"></i>from a file</span><span><i style="background:#9dc0f5"></i>low and pale: idle</span><span><i style="background:#7a45d8"></i>compressor</span><span>2+ shared</span>' + names.map(n => `<span><b>${OWNER[n] || '•'}</b> ${esc(pname(n))}</span>`).join(''));
    if (!names.includes(S.mproc)) S.mproc = names.includes('textedit') ? 'textedit' : names[0] || 'textedit';
    set('#mname', esc(pname(S.mproc)));
    set('#mprocs', [...new Set([...names, 'textedit'])].filter(n => n !== 'hog').map(n => b('mproc', n, esc(pname(n)), `aria-pressed="${n === S.mproc}"`)).join(''));
    set('#mlog', v.log.slice(0, 4).map(plainLog).join('') || '<li>Nothing yet. Use some memory.</li>'); set('#mtech', v.log.slice(0, 6).map(l => `<li>${esc(nice(l.s))}</li>`).join(''));
    let a; try { a = BigInt(S.addr.trim()); } catch (e) { a = null; }
    set('#bits', a === null || a < 0n || a >= (1n << 47n) ? '<div style="grid-column:1/-1">Type a number below 0x800000000000, such as 0x16fdff2a8.</div>' : [['Level 1', (a >> 36n) & 0x7ffn], ['Level 2', (a >> 25n) & 0x7ffn], ['Level 3', (a >> 14n) & 0x7ffn], ['Offset', a & 0x3fffn]].map(([n, x]) => `<div>${n}<b>${x}</b></div>`).join(''));
  }
};
function memAct(a) {
  const v = w.vm, p = S.mproc, use = (n, file) => { const s = v.proc(p).length; v.alloc(p, n, file); for (let i = s; i < v.proc(p).length; i++) v.touch(p, i, !file); };
  if (a === 'alloc') use(4);
  if (a === 'write') { const t = v.proc(p); if (!t.length) use(1); else { const shared = t.findIndex(e => e.cow); v.touch(p, shared >= 0 ? shared : Math.floor(Math.random() * t.length), true); } }
  if (a === 'fork') { if (!v.proc(p).length) use(3); let c = p + ' child'; while (v.pt.has(c)) c += '′'; v.fork(p, c); }
  if (a === 'file') use(5, 'data-file');
  if (a === 'hog') { stopHog(); hogStep(); }
  if (a === 'unhog') { stopHog(); w.apply('unhog'); }
}

/* One press: the app keeps taking memory until the Mac has none left to give. */
function stopHog() { clearTimeout(hogTimer); hogTimer = 0; }
function hogStep() { w.apply('hog'); hogTimer = w.vm.full ? 0 : setTimeout(() => { hogStep(); render(); }, 900); }

VIEWS.messages = {
  label: 'Messages',
  latest: () => DATA.easy(w.ipc.log[0]?.s || '') || 'Press 1, then 2. What happens shows here.',
  build: () => `
    <section class="panel"><h2>How programs talk</h2><p class="lead">Programs cannot reach into each other, so they pass notes through the core of macOS. Press the bright button each time to send one and get an answer.</p><div class="row">${b('ipc', 'lookup', '1. Look up the service')}${b('ipc', 'send', '2. Send a request')}${b('ipc', 'receive', '3. Service takes it')}${b('ipc', 'answer', '4. Service replies')}${b('ipc', 'crash', 'Crash the service')}${b('ipc', 'reset', 'Start over')}</div><details class="keys"><summary>What the blocks mean</summary><p class="sub">Programs send Mach messages to ports, and only with a right from the kernel. Bright blocks are messages. Pins are rights: red receive, green send, yellow send-once.</p></details></section>
    <section class="panel"><h3>The waiting line</h3><p class="sub">The bright blocks are notes waiting to be read. Only 5 fit, so whoever sends a sixth has to wait.</p><p id="svc"></p></section>
    <section class="panel"><h3>What happened</h3><ul id="ilog" class="log"></ul>${techLog('itech')}</section>
    <section class="panel"><details class="keys"><summary>The technical version: who may message whom</summary><div id="tables"></div></details></section>
    ${foot()}`,
  update() {
    const p = w.ipc, next = p.got ? 'answer' : p.svc.q.length ? 'receive' : p.t.app.some(x => x.r === 'S' && x.port === p.svc) ? 'send' : 'lookup';
    document.querySelectorAll('[data-act="ipc"]').forEach(x => x.classList.toggle('on', x.dataset.arg === next));
    set('#svc', p.up ? p.got ? 'The service is working on note ' + p.got.n + '.' : 'The service is running, with nothing in hand.' : 'The service is not running. macOS starts it when a note arrives.');
    set('#tables', [['app', 'Your app'], ['launchd', 'launchd'], ['server', 'The service']].map(([k, n]) => `<section class="panel"><h4>${n}</h4><table><tr><th>Name</th><th>Right</th><th>Port</th></tr>${p.t[k].map(x => `<tr><td class="mono">${x.name}</td><td class="${x.r === 'D' ? 'bad' : ''}">${Sim.RIGHT[x.r]}${x.n > 1 ? ' ×' + x.n : ''}</td><td>${esc(x.port.id)}</td></tr>`).join('') || '<tr><td colspan="3">Nothing</td></tr>'}</table></section>`).join(''));
    set('#ilog', p.log.slice(0, 5).map(plainLog).join('')); set('#itech', p.log.slice(0, 8).map(l => `<li class="${l.bad ? 'bad' : ''}">${esc(l.s)}</li>`).join(''));
  }
};

VIEWS.storage = {
  label: 'Storage',
  latest: () => DATA.easy(w.fs.log[0] || '') || 'Change or copy a file. What the disk does shows here.',
  build: () => `
    <section class="panel"><h2>A disk that copies before it changes</h2><p class="lead">The disk writes changes to an empty spot, then switches to the new version in one step. So copies are instant, and a power cut should not ruin what was there. Change a file, then pull the plug.</p><div class="row">${b('fs', 'change', 'Change a file', 'class="on"')}${b('fs', 'crash', 'Pull the plug')}</div><details class="keys"><summary>What the blocks mean</summary><p class="sub">Letters are files: R for Report, P for Photo, T for the file tree, 2+ for shared. Low, dim blocks are old versions. A black base is kept by a snapshot.</p></details></section>
    <div class="cols">
      <section class="panel"><h3>Files</h3><ul id="files" class="plist" style="padding:0"></ul><div class="row" style="margin-top:8px">${b('fs', 'new', 'New file')}${b('fs', 'snap', 'Remember this moment')}${b('fs', 'unsnap', 'Forget the oldest moment')}${b('fs', 'commit', 'Make it final')}</div><p id="pend" class="sub" style="margin-top:8px"></p></section>
      <section class="panel"><h3>What happened</h3><ul id="flog" class="log"></ul>${techLog('ftech')}</section>
    </div>
    <section class="panel"><details class="keys"><summary>The technical version: how the disk is divided</summary><table><tr><th>Volume</th><th>Holds</th></tr><tr><td>System</td><td>macOS itself, run from a sealed, read-only snapshot</td></tr><tr><td>Data</td><td>Your apps and files, encrypted</td></tr><tr><td>Preboot</td><td>What is needed before you unlock</td></tr><tr><td>Recovery</td><td>The recovery system</td></tr><tr><td>VM</td><td>Swap files</td></tr><tr><td>Update</td><td>Used while updating (not on every Mac)</td></tr></table></details></section>${foot()}`,
  update() {
    const f = w.fs, names = Object.keys(f.live.files);
    set('#files', names.map((n, i) => `<li><span><b class="let h${f.live.files[n].hue}">${esc(n[0])}</b>${esc(n)}</span>${b('fsedit', n, 'Change')}${b('fsclone', n, 'Copy')}${b('fsrm', n, 'Delete')}</li>`).join('') || '<li><span>No files.</span></li>');
    set('#pend', (f.pend ? f.pend + (f.pend > 1 ? ' changes are' : ' change is') + ' not final yet.' : 'Everything is safely on the disk.') + (f.live.snaps.length ? ' Moments remembered: ' + f.live.snaps.length + '.' : ''));
    set('#flog', f.log.slice(0, 4).map(plainLog).join('')); set('#ftech', f.log.slice(0, 6).map(l => `<li>${esc(l)}</li>`).join(''));
  }
};
function fsAct(a) {
  const f = w.fs;
  if (a === 'new') { let i = 1; while (f.live.files['File ' + i]) i++; if (Object.keys(f.live.files).length < 8) f.create('File ' + i, 5); else f.say('Eight files is enough for this small disk. Delete one first.'); }
  else if (a === 'change') { const n = Object.keys(f.live.files)[0]; n ? act('fsedit', n) : f.say('There are no files left. Make a new one first.'); }
  else f[a]();
}

VIEWS.screen = {
  label: 'Screen',
  build: () => `
    <section class="panel"><h2>Why things stutter</h2><p class="lead">Movement on a screen is a fast run of still pictures. Each one has to be ready before the screen shows the next. Miss one and you see a stutter.</p>
      <div class="row">${b('slow', '', '', 'class="on" id="slow"')}</div>
      <h4>Or set it yourself</h4><div class="row">${b('hz', '60', '60 pictures a second')}${b('hz', '120', '120 pictures a second')}</div>
      ${[['app', 'The app decides what to show'], ['srv', 'macOS combines the windows'], ['gpu', 'The graphics chip draws it']].map(([k, n]) => `<label for="r-${k}">${n}: <b class="num" id="v-${k}"></b></label><input type="range" id="r-${k}" min="1" max="30" step="1" value="${S[k]}">`).join('')}
      <div class="stats" id="fstats"></div></section>
    <section class="panel"><h3>What the blocks mean</h3><p>Time runs left to right for ten pictures, and the bright wall sweeps along with it. Each thin wall is a moment when the screen can change. A disc on the front row is a picture appearing: green on time, tall and red when late.</p></section>${foot()}`,
  update() {
    set('#slow', S.app > 20 ? 'Back to normal' : 'Give the app too much to draw'); for (const k of ['app', 'srv', 'gpu']) $('#r-' + k).value = S[k];
    set('#v-app', S.app + ' ms'); set('#v-srv', S.srv + ' ms'); set('#v-gpu', S.gpu + ' ms');
    document.querySelectorAll('[data-act="hz"]').forEach(x => x.setAttribute('aria-pressed', x.dataset.arg == S.hz));
    const r = Sim.frames(S.hz, S.app, S.srv, S.gpu);
    set('#fstats', `<div><b>${r.fps.toFixed(0)}</b><span>pictures a second</span></div><div><b>${r.hitch.toFixed(0)} ms</b><span>late in total</span></div><div><b>${r.latency.toFixed(0)} ms</b><span>from start to screen</span></div>`);
  }
};

const check = (k, label) => `<label class="check"><input type="checkbox" id="c-${k}" data-sec="${k}" ${S.sec[k] ? 'checked' : ''}>${label}</label>`;
const select = (k, label, opts) => `<label for="c-${k}">${label}</label><br><select id="c-${k}" data-sec="${k}" style="width:100%;margin-bottom:6px">${opts.map(([v, n]) => `<option value="${v}" ${S.sec[k] === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
function verdict(r, yes, no) { return `<p class="verdict ${r.ok ? 'good' : 'bad'}">${r.ok ? yes : no}</p><ol class="gates">${r.r.map(g => `<li class="${g.ok === false ? 'stop' : g.ok ? 'pass' : ''}"><b>${g.gate}</b><br>${g.why}</li>`).join('')}</ol>`; }
VIEWS.security = {
  label: 'Security',
  latest: () => { const o = Sim.launch(S.sec), a = Sim.access(S.sec), i = o.r.findIndex(g => g.ok === false) + 1; return (o.ok ? 'The app opens.' : `The app is stopped at gate ${i}.`) + (a.ok ? ' What it then tries is allowed.' : ' What it tries is refused.'); },
  build: () => `
    <section class="panel"><h2>Who gets past the checks</h2><p class="lead">macOS asks several questions before an app may run, and more before it can touch your things. Change the answers and see where each cube is stopped.</p><div class="row">${b('tamper', '', '', 'class="on" id="tamper"')}</div></section>
    <div class="cols">
      <section class="panel"><h3>Opening an app</h3>${select('sig', 'Who signed it', [['apple', 'Apple, as part of macOS'], ['store', 'App Store'], ['devid', 'A registered developer'], ['adhoc', 'Signed, but by nobody known'], ['none', 'Not signed at all'], ['broken', 'Changed after signing']])}${check('quar', 'Downloaded from the internet')}${check('notar', 'Scanned by Apple (notarized)')}${check('malware', 'Matches known malware')}${check('allow', 'You chose Open Anyway')}<div id="launch"></div></section>
      <section class="panel"><h3>An app tries something</h3>${select('act', 'It wants to', Object.entries(Sim.ACTS))}${check('sandbox', 'It is kept in a box (sandboxed)')}${check('entitled', 'It was built to use the camera')}${check('consent', 'You said Allow')}${check('root', 'It runs with full powers (root)')}${check('sip', 'macOS protects its own files (SIP)')}<div id="access"></div></section>
    </div>${foot()}`,
  update() {
    set('#tamper', S.sec.sig === 'broken' ? 'Put the app back' : 'Tamper with the app'); $('#c-sig').value = S.sec.sig;
    set('#launch', verdict(Sim.launch(S.sec), 'It opens.', 'It does not open.'));
    set('#access', verdict(Sim.access(S.sec), 'Allowed.', 'Refused.'));
  }
};

const QUICK = ['help', 'ps -axco pid,ppid,user,comm', 'top', 'vm_stat', 'launchctl list', 'killall Dock', 'open -a TextEdit', 'ls', 'cp -c Report.pages Copy.pages', 'tmutil localsnapshot', 'diskutil list', 'csrutil status', 'clear'];
VIEWS.terminal = {
  label: 'Terminal',
  latest: () => S.did2 || 'Tap killall Dock and watch its piece drop and come back.',
  build: () => `
    <div class="cols">
      <section class="panel"><h2>Terminal</h2><p class="sub">Type commands that act on this pretend Mac.</p><div class="row">${b('cmd', 'killall Dock', 'Kill the Dock', 'class="on"')}</div><pre id="out" class="term" aria-live="polite"></pre><form class="cmd" id="cmdform"><label for="cmd" hidden>Command</label><input type="text" id="cmd" class="mono" placeholder="ps" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="send"><button type="submit">Run</button></form><div class="row" style="margin-top:8px">${QUICK.map(c => b('cmd', c, `<span class="mono">${c}</span>`)).join('')}</div></section>
      <section class="panel"><h2>Running now</h2><p class="sub">Kill acts as an administrator here. In the terminal you are an ordinary user.</p><div id="procs" class="plist"></div></section>
    </div>${foot()}`,
  update() {
    const out = $('#out'); if (out._h !== S.term) { out.textContent = S.term; out._h = S.term; out.scrollTop = out.scrollHeight; }
    set('#procs', (w.loggedIn ? '' : b('login', '', 'Log in again', 'class="on"')) + '<ul>' + [...w.procs.values()].sort((x, y) => x.pid - y.pid).map(p => `<li><span><b class="num">${p.pid}</b> ${esc(p.name)}</span>${b('kill', p.pid, 'Kill', `aria-label="Kill ${esc(p.name)}"`)}</li>`).join('') + '</ul>');
  }
};
/* Show the board where something just started or ended. */
function acted(f) {
  const ids = () => new Map([...w.procs.values()].map(p => [p.id, p.pid])), a = ids(); f(); const z = ids();
  const hit = [...new Set([...a.keys(), ...z.keys()])].filter(k => a.get(k) !== z.get(k)).map(k => PART[k]?.layer);
  if (hit.includes('svc')) S.board = 'svc'; else if (hit.includes('app')) S.board = 'app';
}
function command(line) {
  if (line.trim() === 'clear') { S.term = ''; return; }
  const out = w.run(line);
  S.did2 = out.trim().split('\n').at(-1).replace(/^\((.*)\)$/, '$1') || (/^(sudo )?kill|^open/.test(line.trim()) ? w.log[0] : 'Done: ' + line.trim());
  S.term = (S.term + '% ' + line + '\n' + (out ? out + '\n' : '')).slice(-6000);
}

VIEWS.accuracy = {
  label: 'Accuracy',
  build: () => `
    <section class="panel"><h2>How true is this?</h2><p>No simulator of macOS can be completely accurate. Much of it is closed source, it changes with every release, and a real Mac runs hundreds of processes and billions of instructions a second. This page shows the structure and the rules, shrunk to a size you can watch.</p></section>
    <div class="cols">
      <section class="panel"><h3>Made smaller or simpler</h3><ul>
        <li>The processor has 4 performance and 4 efficiency cores. Real chips differ.</li>
        <li>An efficiency core is modelled at 0.4 times the speed of a performance core.</li>
        <li>The scheduler follows the published class deadlines, warp and time slices. Moving threads between clusters and scoring how interactive they are is much simpler here.</li>
        <li>Memory is 64 frames. The points where pressure turns to warning and critical are made up, as are compression ratios and swap sizes.</li>
        <li>The disk is 96 blocks, and a file tree is 2 of them.</li>
        <li>How fast a busy thread loses priority is made up. Keeping background threads on the efficiency cores is how Macs are seen to behave, not a rule in the published code.</li>
        <li>Memory sharing is simplified, and in the Memory view the kernel never ends a process by itself to free memory.</li>
        <li>Screen timing is an ideal, fixed pipeline.</li>
        <li>The security gates are a short list of yes or no questions. The real rules have more cases, such as the hardened runtime.</li>
        <li>The terminal knows only the commands in its help. Its output follows the real commands but is shortened, and whole lines in (parentheses) are ours.</li>
        <li>Some services run once for the system and once for you. Only one copy is shown.</li>
        <li>Search is shown as it works on a Mac without Siri AI. With Siri AI on, macOS 27 uses a different program for it.</li>
        <li>Video Call and Paint are invented apps, standing in for ones from other makers.</li>
        <li>On the opened Mac, the glowing path shows the order things happen in, not real wires. The parts are placed and sized to be easy to see, and do not copy one Mac model.</li>
        <li>Journeys show the main path. Real ones have more messages, caching and special cases.</li>
        <li>Process numbers are invented, and only a few of the real processes appear.</li>
      </ul></section>
      <section class="panel"><h3>Where the facts come from</h3><p class="sub">Program locations and priorities were read from an Apple silicon Mac on macOS 27.2.1.</p><p class="sub">The journeys and part descriptions were compared with Apple’s documents, its published code, a real Mac or outside write-ups, and corrected where those disagreed. That is checked, not proven. Apple does not publish everything, some steps rest on one outside write-up, and mistakes may remain.</p>${SOURCES.map(([n, u, what]) => `<p style="margin:0"><a href="${u}" target="_blank" rel="noopener">${n}</a><br><span class="sub">${what}</span></p>`).join('')}</section>
    </div>`,
  update() {}
};

/* ---------- journeys ---------- */
const trip = () => TRIPS.find(t => t.id === S.trip);
function startTrip(id) {
  stopTrip(); stopHog(); S.big = false; $('#main').scrollTop = 0;
  const t = TRIPS.find(x => x.id === id);
  w.begin(t); S.trip = id; S.step = 0; S.part = S.layer = null; w.journey(t, 0);
}
function stopTrip() { clearTimeout(autoTimer); S.auto = S.done = S.mini = false; if (S.trip) { S.trip = null; w.restore(); } }
function go(d) { const t = trip(); S.step = Math.max(0, Math.min(t.steps.length - 1, S.step + d)); w.journey(t, S.step); }
function autoNext() { clearTimeout(autoTimer); if (!S.auto) return; autoTimer = setTimeout(() => { const t = trip(); if (!t) S.auto = false; else if (S.step >= t.steps.length - 1) { S.auto = false; S.done = true; } else go(1); autoNext(); render(); }, 5500); }
const layerName = id => LAYERS.find(l => l[0] === PART[id].layer)[1];
function card() {
  const el = $('#trip'), t = trip(); el.hidden = !t; if (!t) { el._h = ''; el.innerHTML = ''; return; }
  if (S.done) { // the end: what happened, with the whole Mac showing the result
    const n = TRIPS[(TRIPS.indexOf(t) + 1) % TRIPS.length];
    set('#trip', `<div class="head"><p class="meta">${esc(t.name)}, finished</p>${b('close', '', '✕', 'aria-label="Close this journey"')}</div>
    <div class="bar" aria-hidden="true"><i style="width:100%"></i></div>
    <div class="say"><h2>That’s the whole journey</h2><p class="plain">${DATA.RECAP[t.id]}</p></div>
    <div class="row one">${b('trip', n.id, 'Watch next: ' + n.name, 'class="on"')}</div><div class="row">${b('again', '', 'Watch again')}${b('close', '', 'Back to the Mac')}</div>`); return; }
  const [from, to, mech, title, text] = t.steps[S.step], mode = DATA.runsIn(t.steps[S.step]), last = S.step === t.steps.length - 1;
  set('#trip', `<div class="head"><p class="meta">${esc(t.name)}, step ${S.step + 1} of ${t.steps.length}</p>${b('close', '', '✕', 'aria-label="Close this journey"')}</div>
    <div class="bar" aria-hidden="true"><i style="width:${(S.step + 1) / t.steps.length * 100}%"></i></div>
    <div class="say"><h2>${DATA.HEAD[t.id][S.step]}</h2><p class="plain">${DATA.PLAIN[t.id][S.step]}</p>
    <details><summary>The technical detail</summary><p><b>${title}${/[?!]$/.test(title) ? '' : '.'}</b> ${text}</p>
    <p class="meta">${from === to ? 'Inside ' + where(to) : where(from) + ' → ' + where(to)}. ${mode}.</p>
    <p class="meta"><b>How it travels: ${MECH[mech][0]}.</b> ${MECH[mech][1]}</p></details></div>
    <div class="row">${b('back', '', 'Back', S.step ? '' : 'disabled')}${b('auto', '', S.auto ? 'Stop' : 'Autoplay', S.auto ? 'aria-pressed="true"' : '')}${b('next', '', last ? 'Finish' : 'Next', 'class="on"')}</div>`);
  const d = el.querySelector('details'); if (d.open !== S.detail) d.open = S.detail; sayEdge();
}
/* Fade the last line when there is more to scroll to. */
function sayEdge() { const s = $('.say'); if (s) s.classList.toggle('fade', s.scrollTop + s.clientHeight < s.scrollHeight - 6); }
const where = id => esc(PART[id].name) + ' (' + layerName(id) + ')';

/* ---------- the 3D side ---------- */
let stage = null, shut = false, tagKey = '', tourKey = '', viewKey = '';
const LABS = {processor: 'sched', memory: 'vm', messages: 'mach', storage: 'apfs', screen: 'drivers', security: 'mac'};
const owner = x => x.st === 'wired' ? 'k' : x.st === 'comp' ? 'z' : x.st === 'free' ? '' : x.own.length > 1 ? '2+' : x.own[0] ? OWNER[x.own[0].p] || '•' : '';
function tagList() {
  const t = trip(), L = (id, ...p) => stage.local(id, ...p);
  if (S.done) return [];
  if (t) { const [a, z] = t.steps[S.step]; return [...(a === z ? [] : [{text: PART[a].name, sub: AKA[a], cls: 'from', at: stage.at(a), up: 34}]), {text: PART[z].name, sub: AKA[z], cls: 'to', at: stage.at(z), up: 38}]; }
  if (view === 'machine' && S.part) return [{text: PART[S.part].name, sub: AKA[S.part], cls: 'to', at: stage.at(S.part), up: 40}];
  if (view === 'processor') return [...'0123'].map((n, i) => ({text: 'P' + n, cls: 'sm', at: L('sched', -4.55 + i * 1.12, 1.9, 2.1)})).concat([...'0123'].map((n, i) => ({text: 'E' + n, cls: 'sm', at: L('sched', .95 + i * 1.12, 1.4, 2.1)}))).concat({text: 'What each core just did', cls: 'sm', at: L('sched', -.5, .3, -4.9)});
  if (view === 'memory') { // name the first cube of each kind that matters here
    let up = 0; const at = (f, text, last) => { const i = last ? w.vm.f.findLastIndex(f) : w.vm.f.findIndex(f); return i < 0 ? [] : [{text, cls: 'sm', at: L('vm', -4.51 + (i % 8) * .98, 1.5 + (up++ % 2) * 1.5, -3.43 + Math.floor(i / 8) * .98)}]; };
    return [...at(x => x.st === 'wired', 'The kernel'), ...at(x => x.own.some(o => o.p === 'hog'), 'The hungry app'), ...at(x => x.st === 'comp', 'Squeezed'), ...at(x => x.st === 'free', 'Free', true), ...(w.vm.swap.length ? [{text: 'Spilled onto the disk', cls: 'sm', at: L('vm', 4.2, 1, -1.6)}] : [])]; }
  if (view === 'storage') { const u = w.fs.used(), seen = new Set(), out = []; for (let i = 0; i < w.fs.n && out.length < 5; i++) { const x = u.get(i), n = x && (x.live[0] || (x.old.length || x.snap.length ? 'old' : 0)); if (!n || seen.has(n)) continue; seen.add(n); out.push({text: {tree: 'List of files', old: 'Old version'}[n] || n, cls: 'sm', at: L('apfs', -4.62 + (i % 12) * .84, 1.4 + (out.length % 2) * 1.3, -2.94 + Math.floor(i / 12) * .84)}); } return out; }
  if (view === 'messages') return [{text: 'Your app', sub: 'asks for help', at: L('mach', -4, 2.6, .9)}, {text: 'The service', sub: w.ipc.up ? 'does the work' : 'not running yet', at: L('mach', 4, 2.6, .9)}, {text: 'launchd', sub: 'introduces them', at: L('mach', 0, 2.1, -2.7)}, {text: w.ipc.svc.q.length ? 'Messages wait here' : 'Messages wait here (none yet)', cls: 'sm', at: L('mach', 0, .1, 2.3)}, {text: 'Green: may send. Red: may receive', cls: 'sm', at: L('mach', -1.2, .1, 4.1)}];
  if (view === 'screen') return [['App', -2.7], ['WindowServer', -1], ['GPU', .7], ['Shown', 2.7]].map(([n, z]) => ({text: n, cls: 'sm', at: L('drivers', -4.6, 1.3, z)})).concat({text: 'Time runs this way →', cls: 'sm', at: L('drivers', 1.5, .1, 3.9)});
  if (view === 'security') return [Sim.launch(S.sec), Sim.access(S.sec)].flatMap((r, k) => [{text: k ? 'An app tries something' : 'Opening an app', at: L('mac', -3.6, .2, k ? 4.3 : -4.6)}, ...r.r.map((g, i) => ({text: i + 1, cls: 'sm ' + (g.ok === false ? 'no' : ''), at: L('mac', -3.1 + i * 1.75, 2.5, k ? 2 : -2)}))]);
  if (view === 'machine' && !S.layer && stage.open && (wide() || !S.big)) return LAYERS.map(([id, n]) => ({text: n, sub: wide() ? DATA.LAYAKA[id] : '', cls: 'layer', act: 'layer', arg: id, edge: true, at: stage.edge(id)}));
  return [];
}
function sync(light) {
  if (!stage) return;
  for (const p of PARTS) if (p.layer === 'app' || p.layer === 'svc') stage.running(p.id, w.find(p.id)?.pid || 0);
  stage.screen(w); if (view === 'machine' || view === 'processor') stage.sync('sched', w);
  if (light) return;
  stage.sync('vm', w, owner); stage.sync('apfs', w); stage.sync('mach', w); stage.sync('drivers', w, Sim.frames(S.hz, S.app, S.srv, S.gpu)); stage.sync('mac', w, Sim.launch(S.sec), Sim.access(S.sec));
  const t = trip(), tk = t && !S.done ? t.id + S.step : '', vk = view + '|' + (view === 'terminal' ? S.board : S.layer);
  measure();
  if (vk !== viewKey) { const first = !viewKey; viewKey = vk; stage.view(LABS[view] ? view : 'whole', LABS[view] || (view === 'terminal' ? S.board : S.layer), first ? 0 : undefined); }
  if (tk !== tourKey) { tourKey = tk; stage.tour(!!tk && {from: t.steps[S.step][0], to: t.steps[S.step][1], i: S.step, used: new Set(t.steps.flatMap(s => [s[0], s[1]])), trail: t.steps.slice(Math.max(0, S.step - 1), S.step)}); }
  if (S.done !== shut) { shut = S.done; stage.setOpen(!shut); }
  stage.select(S.part); stage.gpu(!!tk && [t.steps[S.step][0], t.steps[S.step][1]].includes('gpu')); stage.live((view === 'processor' && S.playing) || view === 'screen');
  const k = [vk, tk, S.part, S.done, S.big, wide(), stage.open, view === 'security' && JSON.stringify(S.sec), view === 'memory' && [w.vm.log.length, w.vm.log[0]?.s, w.vm.swap.length], view === 'messages' && w.ipc.up, view === 'storage' && [w.fs.xid, w.fs.pend, w.fs.log[0]]].join(); if (k !== tagKey) { tagKey = k; stage.tags(tagList()); }
}
/* Tell the camera which part of the window the panels leave free. */
function measure() {
  if (!stage) return; const side = wide(), p = ($('#trip').hidden ? $('#sheet') : $('#trip')).getBoundingClientRect(), t = $('#top').getBoundingClientRect();
  const m = $('#mini').hidden ? null : $('#mini').getBoundingClientRect(), over = m && !S.mini && m.top < innerHeight / 3;
  stage.size(innerWidth, innerHeight, {t: over ? m.top + m.height * .6 : t.bottom, l: 0, r: side ? innerWidth - p.left : 0, box: S.mini && !side ? null : m, b: side ? 0 : innerHeight - p.top + ($('#latest').offsetHeight ? $('#latest').offsetHeight + 8 : 0)});
}
/* The picture on the Mac’s own screen, kept in view while the camera is down in the layers. */
/* The small copy of the screen is cropped to where something is happening. Enlarged, it shows everything. */
let pic = null;
function mini(c, at, changed) {
  const m = $('#mini'), g = m.firstElementChild.getContext('2d'); if (c) pic = {c, at}; if (!pic) return;
  if (S.mini || pic.at.full) g.drawImage(pic.c, 0, 0, 960, 600); else { const x = Math.max(0, Math.min(1280 - 860, pic.at.x - 430)), y = Math.max(0, Math.min(800 - 538, pic.at.y - 269)); g.drawImage(pic.c, x, y, 860, 538, 0, 0, 960, 600); }
  if (changed && !m.hidden && !reduced) m.animate([{outlineColor: 'var(--active)', transform: 'scale(1.12)'}, {outlineColor: 'var(--active)', transform: 'none', offset: .3}, {outlineColor: 'transparent', transform: 'none'}], 1800);
}
const isDark = () => true;
function attach() {
  stage = window.createStage($('#stage'), $('#tags'), {act: (a, x) => act(a, x), part: id => act('part', id), layer: id => act(S.layer === id ? 'whole' : 'layer', id), mac: id => { if (!stage.open) act('lift'); else act('part', id); }, hover: () => {}, screen: mini});
  if (!stage) return flat();
  stage.theme(isDark());
  let left = 0; stage.onTick(ms => { if (!S.playing) return; left += ms * S.speed; const n = Math.floor(left / 500) * 500; left -= n; w.tick(n); });
  new ResizeObserver(measure).observe($('#sheet')); new ResizeObserver(measure).observe($('#trip')); addEventListener('resize', measure);
  document.body.classList.add('ready'); render();
  if (!stage.open) setTimeout(() => { if (!stage.open) { stage.setOpen(true, 2200); render(); } }, S.trip || view !== 'machine' ? 0 : 1300);
  window.stage = stage;
}
function flat() { document.body.classList.add('flat'); if (!$('#no3d')) $('#main').insertAdjacentHTML('beforebegin', '<p id="no3d" class="now">This browser could not start the 3D model, so here are the controls and explanations on their own.</p>'); }

/* ---------- shell ---------- */
function render(light) {
  VIEWS[view].update(); if (VIEWS[view].latest) set('#latest', esc(nice(VIEWS[view].latest()))); card(); { const m = $('#mini'), on = S.trip && !S.done; m.hidden = !on; if (on) { const cap = DATA.showAt(S.trip, S.step).cap; set('#mini-cap', esc(cap)); m.classList.toggle('big', S.mini); m.setAttribute('aria-expanded', S.mini); m.setAttribute('aria-label', 'On your screen: ' + cap + '. ' + (S.mini ? 'Make it smaller' : 'Make it bigger')); } } const big = document.body.classList;
  big.toggle('big', S.big); big.toggle('touring', !!S.trip); big.toggle('home', view === 'machine'); big.toggle('info', view === 'machine' && !!(S.part || S.layer));
  set('#grip', view === 'machine' ? (S.big ? 'Show less' : 'See all ' + TRIPS.length + ' journeys and more') : S.big ? 'Hide the controls' : 'Show the controls');
  set('#tools', S.trip || !stage ? '' : view !== 'machine' ? '<a href="#machine">Whole Mac</a>' : S.layer ? b('whole', '', 'Whole Mac') : b('lift', '', stage.open ? 'Put it together' : 'Take it apart'));
  document.querySelectorAll('[data-act="play"]').forEach(x => { x.textContent = S.playing ? 'Pause' : 'Run'; });
  sync(light);
}
function navEdges() { const n = $('#nav'); n.classList.toggle('more-l', n.scrollLeft > 4); n.classList.toggle('more-r', n.scrollLeft + n.clientWidth < n.scrollWidth - 4); }
function show() {
  const h = location.hash.slice(1); view = VIEWS[h] ? h : 'machine';
  set('#nav', Object.entries(VIEWS).map(([k, v]) => `<a href="#${k}"${k === view ? ' aria-current="page"' : ''}>${v.label}</a>`).join(''));
  $('#nav [aria-current]').scrollIntoView({block: 'nearest', inline: 'center'});
  navEdges();
  const m = $('#main'); m.querySelectorAll('*').forEach(e => { e._h = null; }); m.innerHTML = VIEWS[view].build(); $('#latest').hidden = !VIEWS[view].latest; $('#sheet').scrollTop = m.scrollTop = 0;
  stopHog(); S.layer = S.part = null; S.big = view !== 'machine'; if (S.trip && view !== 'machine') stopTrip();
  render();
}

const ACT = {
  trip: id => { startTrip(id); },
  next: () => { if (S.step >= trip().steps.length - 1) { S.auto = false; S.done = true; } else go(1); autoNext(); },
  back: () => { go(-1); autoNext(); },
  auto: () => { S.auto = !S.auto; autoNext(); },
  close: stopTrip,
  part: id => { if (view !== 'machine' || S.trip) return; S.part = S.part === id ? null : id; if (S.part) S.layer = id === 'input' || id === 'display' ? null : PART[id].layer; $('#main').scrollTop = 0; },
  layer: id => { if (view !== 'machine' || S.trip) return; S.layer = id; S.part = null; $('#main').scrollTop = 0; },
  whole: () => { S.layer = S.part = null; },
  lift: () => { stage.setOpen(!stage.open); },
  grip: () => { S.big = !S.big; $('#main').scrollTop = 0; },
  app: id => { if (id === 'textedit' && !w.find(id)) startTrip('open'); else { w.ensure(id); w.front(id); } },
  quit: id => { w.kill(id); },
  killpart: id => { S.did = id; const r = w.kill(id); if (!r.ok) w.say(r.msg); }, startpart: id => { S.did = id; w.ensure(id); },
  login: () => { w.login(); S.did2 = w.log[0]; },
  play: () => { S.playing = !S.playing; },
  reset: () => { stopTrip(); stopHog(); w.reset(); mine = []; S.did2 = ''; S.term = 'The Mac was reset.\n'; },
  add: addThread,
  starve: () => { for (let i = 0; i < 10; i++) addThread('FG'); for (const q of ['UT', 'UT', 'BG', 'BG']) addThread(q); S.playing = true; S.speed = Math.max(S.speed, 100); $('#speed').value = S.speed; },
  clearload: () => { mine.forEach(id => w.sched.remove(id)); mine = []; },
  mem: memAct, mproc: p => { S.mproc = p; },
  ipc: a => w.ipc[a](),
  fs: fsAct, fsedit: n => w.fs.edit(n, Math.floor(Math.random() * 12)), fsclone: n => { if (Object.keys(w.fs.live.files).length < 8) w.fs.clone(n); else w.fs.say('Eight files is enough for this small disk. Delete one first.'); }, fsrm: n => w.fs.remove(n),
  hz: v => { S.hz = Number(v); },
  cmd: x => acted(() => command(x)),
  kill: pid => acted(() => { const r = w.kill(Number(pid)); if (!r.ok) w.say(r.msg); S.did2 = r.msg; }),
  slow: () => { S.app = S.app > 20 ? 6 : 24; },
  tamper: () => { S.sec.sig = S.sec.sig === 'broken' ? 'devid' : 'broken'; },
  again: () => startTrip(S.trip),
  mini: () => { S.mini = !S.mini; mini(); }
};
function act(a, x) { ACT[a](x); render(); }
document.addEventListener('click', e => { if (e.target.closest('#trip summary')) S.detail = !$('#trip details').open; const el = e.target.closest('[data-act]'); if (el) act(el.dataset.act, el.dataset.arg); });
document.addEventListener('toggle', e => { if (e.target.closest?.('#trip')) sayEdge(); }, true); document.addEventListener('scroll', e => { if (e.target.classList?.contains('say')) sayEdge(); }, true); sideways.addEventListener('change', () => render());
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'speed') S.speed = Number(t.value);
  else if (t.id === 'addr') S.addr = t.value;
  else if (t.id.startsWith('r-')) S[t.id.slice(2)] = Number(t.value);
  else if (t.dataset.sec) S.sec[t.dataset.sec] = t.type === 'checkbox' ? t.checked : t.value;
  else return;
  render();
});
document.addEventListener('submit', e => { e.preventDefault(); const i = $('#cmd'); if (i.value.trim()) acted(() => command(i.value)); i.value = ''; render(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.mini) act('mini'); });
addEventListener('hashchange', () => { show(); }); $('#nav').addEventListener('scroll', navEdges, {passive: true}); addEventListener('resize', navEdges);

/* A republish reloads the page: put the reader's place and choices back. */
const hot = window.claude?.hot;
hot?.snapshot(() => ({trip: S.trip, step: S.step, speed: S.speed, hz: S.hz, app: S.app, srv: S.srv, gpu: S.gpu, sec: S.sec, addr: S.addr}));
function boot(d) {
  if (d) {
    for (const k of ['speed', 'hz', 'app', 'srv', 'gpu', 'addr']) if (d[k] !== undefined) S[k] = d[k];
    Object.assign(S.sec, d.sec);
    if (TRIPS.some(t => t.id === d.trip)) { startTrip(d.trip); S.step = Math.min(d.step | 0, trip().steps.length - 1); w.journey(trip(), S.step); }
  }
  w.tick(150000); show();
  let last = performance.now();
  setInterval(() => {
    const now = performance.now(), dt = Math.min(250, now - last); last = now;
    if (S.playing && !document.hidden) { if (!stage) w.tick(Math.round(S.speed * dt / 500) * 500); if (['processor', 'terminal', 'machine'].includes(view)) render(true); }
  }, 120);
  if (window.createStage) attach(); else { addEventListener('stage-ready', attach); addEventListener('load', () => { if (!window.createStage) flat(); }); }
}
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
})();
