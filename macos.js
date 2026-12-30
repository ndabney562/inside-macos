/* The working screen of the 3D Mac: a small desktop you can really use. All of it is simulated here in the page.
   Runs without a page, so node can test it (test.js). Sizes are the screen's own points: 1512 by 982. */
(function (root) {
'use strict';
const LARGE = !!root.matchMedia?.('(max-width: 700px), (pointer: coarse)').matches; // small screens use this Mac's own Larger Text setting, 1024 by 665
const W = LARGE ? 1024 : 1512, H = LARGE ? 665 : 982, BAR = 33, UI = '-apple-system, BlinkMacSystemFont, Inter, "Segoe UI", Roboto, sans-serif', MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
const NAMES = {finder: 'Finder', safari: 'Safari', textedit: 'TextEdit', terminal: 'Terminal', activity: 'Activity Monitor', calculator: 'Calculator', music: 'Music', calendar: 'Calendar', settings: 'System Settings'};
const DOCK = ['finder', 'safari', 'calendar', 'music', 'textedit', 'calculator', 'terminal', 'activity', 'settings'], KEEP = new Set(['finder']);
const SIZE = {finder: [780, 460], textedit: [620, 420], safari: [780, 480], terminal: [680, 420], activity: [760, 500], calculator: [250, 418], music: [600, 330], calendar: [460, 420], settings: [700, 500], about: [320, 440]};
const MAC = {name: 'MacBook Pro', size: '14-inch, 2021', chip: 'Apple M1 Pro', memory: '16 GB', cores: '8 (6 performance and 2 efficiency)', display: '3024 × 1964', os: 'macOS Golden Gate 27.2.1'};
const HOME = ['Desktop', 'Documents', 'Downloads', 'Library', 'Movies', 'Music', 'Pictures', 'Public'], SYSCTL = {'hw.model': 'MacBookPro18,3', 'hw.memsize': '17179869184', 'hw.pagesize': '16384', 'hw.ncpu': '8', 'hw.physicalcpu': '8', 'hw.logicalcpu': '8', 'hw.perflevel0.physicalcpu': '6', 'hw.perflevel1.physicalcpu': '2', 'machdep.cpu.brand_string': 'Apple M1 Pro'};
const KEYNUM = {a: 0, s: 1, d: 2, f: 3, h: 4, g: 5, z: 6, x: 7, c: 8, v: 9, b: 11, q: 12, w: 13, e: 14, r: 15, y: 16, t: 17, o: 31, u: 32, i: 34, p: 35, l: 37, j: 38, k: 40, n: 45, m: 46, ' ': 49, '1': 18, '2': 19, '3': 20, '4': 21, '6': 22, '5': 23, '=': 24, '9': 25, '7': 26, '-': 27, '8': 28, '0': 29, ']': 30, '[': 33, "'": 39, ';': 41, '\\': 42, ',': 43, '/': 44, '.': 47, '`': 50};
const bits8 = ch => (ch.charCodeAt(0) & 255).toString(2).padStart(8, '0');
const REAL = new Set('awk brew bash caffeinate chmod chown curl defaults df dig du env fdisk file find git grep head history host hostname id ifconfig kextstat less ln log lsof make man md5 mdfind mkdir more mount mv nano netstat node nohup osascript perl pbcopy pbpaste ping plutil pmset python3 rmdir ruby say scp screencapture sed seq sh shasum sleep softwareupdate sort spctl ssh stat strings swift system_profiler tail tar tee time tr uniq unzip uptime vi vim wc which who xargs xattr xcodebuild yes zip zsh'.split(' ')); // real commands this page does not act out
const TUNES = [['Orbit', 72], ['Nebula', 58], ['Signal', 84]];
const SHIFT = {Backquote: '`~', Digit1: '1!', Digit2: '2@', Digit3: '3#', Digit4: '4$', Digit5: '5%', Digit6: '6^', Digit7: '7&', Digit8: '8*', Digit9: '9(', Digit0: '0)', Minus: '-_', Equal: '=+', BracketLeft: '[{', BracketRight: ']}', Backslash: '\\|', Semicolon: ';:', Quote: '\'"', Comma: ',<', Period: '.>', Slash: '/?', Space: '  '};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), inside = (h, x, y) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h, activityFit = v => Math.max(1, Math.floor(((v.h || 500) - 40 - 118) / 25));
const hasOwn = (o, k) => o != null && Object.prototype.hasOwnProperty.call(o, k);
const setOwn = (o, k, v) => Object.defineProperty(o, k, {value: v, writable: true, enumerable: true, configurable: true});
function termLines(v, prompt) {
  const cols = Math.max(20, v.cols || 80), all = [];
  for (const l of [...(v.out || []), prompt + (v.line || '')]) {
    const s = String(l).replace(/\t/g, '  ');
    for (let k = 0; k === 0 || k < s.length; k += cols) all.push(s.slice(k, k + cols));
  }
  return all;
}
function termFit(v) {
  const fs = 13 + (v.fs || 0), lh = Math.round(fs * 1.4), bodyH = Math.max(lh, (v.h || SIZE.terminal[1]) - 40);
  return Math.max(1, Math.floor((bodyH - 18) / lh));
}
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const HELP = 'Your browser keeps some shortcuts for itself. For those, click the Command key on this Mac first, then press the letter.\n\nCommand-Space   find an app\nCommand-Tab   go to the last app\nCommand-N   new window\nCommand-W   close the window\nCommand-Q   quit the app\nCommand-S   save\nCommand-Z   undo\nControl-Up   see every window\nControl-Command-Q   lock';

class MacOS {
  constructor({now = () => new Date(), tell = () => {}, icons = {}, sheet} = {}) {
    Object.assign(this, {now, tell, icons, sheet, bright: 12, vol: 8, kb: 8, mute: false, caps: false, focus: false, wifi: true, dark: true, mouse: {x: 760, y: 520}, song: 0, playing: false, at: 0, state: 'on', isOpen: true, files: {}, dirty: true, t: 0});
    this.fresh();
  }
  fresh() { this.w = new root.World(6, 2); this.work = ''; this.app = 'finder'; this.wins = []; this.n = 1; this.hits = []; this.menu = this.spot = this.panel = this.grab = this.pick = this.hud = this.ask = this.pw = this.fillAt = null; this.mission = false; this.calc = {show: '0', expr: '', fresh: true}; this.cpu = new Map(); this.was = {t: 0, by: new Map()}; this.playing = false; this.dirty = true; }
  say(kind, data) { this.dirty = true; this.tell(kind, data); }
  /* The app whose menus show. It stays in front with no windows left, until another is chosen. */
  active() { return this.proc(this.app) ? this.app : 'finder'; }
  /* The window that keys and menus act on: the front one of the active app. */
  acting() { const a = this.active(); return [...this.wins].reverse().find(v => !v.min && !v.hid && (v.app === a || v.app === 'about' && a === 'finder')); }
  next() { const v = this.top(); this.app = !v || v.app === 'about' ? 'finder' : v.app; }
  top() { for (let i = this.wins.length - 1; i >= 0; i--) if (!this.wins[i].min && !this.wins[i].hid) return this.wins[i]; }
  where(id) { for (let i = this.hits.length - 1; i >= 0; i--) if (this.hits[i].id === id) return this.hits[i]; }

  /* ---- apps and windows ---- */
  proc(app) { for (const p of this.w.procs.values()) if (p.id === app) return p; }
  start(app) { if (app === 'about' || this.proc(app)) return; if (['textedit', 'terminal', 'music'].includes(app)) this.w.spawn(app); else { const p = {pid: this.w.next++, id: app, name: NAMES[app], ppid: 1, user: 'you'}; this.w.procs.set(p.pid, p); this.w.sched.burst(app, 'IN', 14, p.name + ' launching'); } }
  open(app, more) {
    this.wins.forEach(x => this.own(x)); let v = more?.file ? this.wins.find(x => x.file === more.file) : more ? null : [...this.wins].reverse().find(x => x.app === app);
    this.start(app); this.menu = this.spot = this.panel = null; this.mission = false;
    if (!v) { const [w, h] = SIZE[app], i = this.n % 6; v = {n: this.n++, app, w, h, x: clamp((W - w) / 2 + (i - 2) * 46, 20, W - w - 20), y: clamp((H - h) / 2 - 60 + i * 26, 46, H - h - 110), born: this.t, scroll: 0};
      if (app === 'textedit') Object.assign(v, {text: '', at: 0}, more, {fid: more?.file && hasOwn(this.w.fs.live.files, more.file) ? this.w.fs.live.files[more.file].id : undefined}); if (app === 'terminal') Object.assign(v, {out: ['Last login: ' + this.date().replace(/ [A-Z0-9+:-]+ \d{4}$/, '') + ' on ttys000', 'Type help to see what works here.'], cwd: [], line: '', past: [], back: 0}); if (app === 'settings') v.tab = 'General'; if (app === 'safari') Object.assign(v, {url: '', page: ''}); if (app === 'finder') Object.assign(v, more); }
    for (const x of this.wins) if (x.app === app) x.hid = false; v.min = false; this.front(v); this.say('open', app); return v;
  }
  front(v) { this.wins = this.wins.filter(x => x !== v); this.wins.push(v); this.app = v.app === 'about' ? 'finder' : v.app; this.dirty = true; }
  /* A new TextEdit document with words in it asks before it goes. One that already has a file saves itself, as TextEdit does. */
  /* A window can outlive its file. If another file has that name now, the words here are a new document. */
  own(v) { const f = v.file && hasOwn(this.w.fs.live.files, v.file) ? this.w.fs.live.files[v.file] : null; if (f && f.id !== v.fid) v.file = v.saved = v.fid = undefined; }
  unsaved(v) { if (v?.file) this.own(v); return v?.app === 'textedit' && v.text !== (v.saved ?? ''); }
  close(v, then) {
    if (!v) return; const go = () => { this.drop(v); then?.(); };
    if (!this.unsaved(v)) return go(); if (v.file) { if (this.save(v)) go(); return; }
    v.min = v.hid = false; this.front(v); this.mission = false; this.query({title: 'Do you want to keep this new document “Untitled”?', text: 'You can choose to save your changes, or delete this document immediately. You can’t undo this action.', buttons: [['Save', () => { if (this.save(v)) go(); }], ['Delete', go], ['Cancel']]});
  }
  drop(v) { this.wins = this.wins.filter(x => x !== v); if (['calculator', 'settings'].includes(v.app) && !this.wins.some(x => x.app === v.app)) this.gone(v.app); this.dirty = true; }
  quit(app, then) { const v = this.wins.find(x => x.app === app && this.unsaved(x)); if (v) return this.close(v, () => this.quit(app, then)); this.gone(app); then?.(); }
  gone(app) { const p = this.proc(app); if (p && !KEEP.has(app)) this.w.kill(p.pid, 'you'); if (app === 'music') this.hush(); this.wins = this.wins.filter(x => x.app !== app); if (this.app === app) this.next(); this.dirty = true; }
  hush() { if (this.playing) { this.playing = false; this.say('music'); } }
  /* A box that has to be answered first. The first button is the one Return presses. */
  query(q) { this.ask = q; this.menu = this.spot = this.panel = this.grab = null; this.say('ask', q.title); }
  answer(name) { const q = this.ask, b = q?.buttons.find(x => x[0] === name); if (!b) return; this.ask = null; this.dirty = true; b[1]?.(q); }
  askText() { const q = this.ask; return q.until ? q.text.replace('60', Math.max(1, Math.ceil((q.until - this.t) / 1000))) : q.text; }
  power(name) {
    const out = name === 'Log Out', done = () => this.quit('textedit', () => { if (out) { this.over_(); this.state = 'locked'; this.pw = ''; this.cold = true; this.say('lock', 'menu'); } else { this.shutdown(); if (name === 'Restart') this.boot(); } }), verb = name.toLowerCase();
    this.query({title: out ? 'Are you sure you want to quit all applications and log out now?' : `Are you sure you want to ${verb} your computer now?`, text: `If you do nothing, ${out ? 'you will be logged out' : 'the computer will ' + verb} automatically in 60 seconds.`, until: this.t + 60000, buttons: [[name, done], ['Cancel']]});
  }
  force() { const rows = DOCK.filter(k => k !== 'finder' && this.proc(k)); this.query({title: 'Force Quit Applications', text: rows.length ? 'If an app doesn’t respond for a while, select its name and click Force Quit.' : 'Only the Finder is open.', rows, pick: rows[0], buttons: rows.length ? [['Force Quit', q => this.gone(q.pick)], ['Cancel']] : [['Cancel']]}); }
  hide(app) { for (const v of this.wins) if (v.app === app) v.hid = true; if (this.app === app) this.next(); this.dirty = true; }
  swap() { const now = this.active(), v = [...this.wins].reverse().find(x => (x.app === 'about' ? 'finder' : x.app) !== now && !x.min); if (v) { for (const x of this.wins.filter(x => x.app === v.app)) { x.hid = false; this.front(x); } this.say('open', v.app); } }
  fill(v) { if (v.full) { Object.assign(v, v.full); v.full = null; } else if (!['calculator', 'about', 'music', 'calendar'].includes(v.app)) { v.full = {x: v.x, y: v.y, w: v.w, h: v.h}; Object.assign(v, {x: 8, y: BAR + 8, w: W - 16, h: H - BAR - 106}); } this.dirty = true; }
  /* The Terminal and Activity Monitor can start and end things behind the windows' backs. Catch up. */
  sync() {
    if (!this.w.loggedIn) { this.wins = []; this.hush(); this.w.login(); this.state = 'locked'; this.pw = ''; this.cold = true; this.ask = null; }
    this.wins = this.wins.filter(v => v.app === 'about' || this.proc(v.app)); if (!this.proc('music')) this.hush(); if (!this.proc(this.app)) this.next(); if (this.work && !this.proc('work')) this.load(''); this.dirty = true;
  }
  /* True once the words are safely on the disk. When there is no room, the document stays open and unsaved. */
  save(v = this.acting()) {
    if (v?.app !== 'textedit') return; this.own(v); const fs = this.w.fs, live = fs.live.files; let f = v.file; if (!f) { let k = 1; f = 'Untitled.txt'; while (hasOwn(live, f)) f = `Untitled ${++k}.txt`; }
    if (v.file && hasOwn(live, f) && hasOwn(this.files, f) && this.files[f] === v.text) { v.saved = v.text; return true; }
    const fresh = !hasOwn(live, f), old = fresh ? null : [...live[f].ext];
    let was = fs.xid, due = fs.pend;
    const trySave = () => { if (fresh) fs.create(f, 1); else fs.edit(f, 0); if (fs.pend > due) fs.commit(); };
    trySave();
    if (fs.xid === was && due > 0) {
      if (fresh) delete live[f]; else live[f].ext = [...old];
      fs.pend = due;
      fs.commit();
      if (fs.xid > was) { was = fs.xid; due = fs.pend; trySave(); }
    }
    if (fs.xid === was) { if (fresh) delete live[f]; else live[f].ext = [...old]; fs.pend = due; this.query({title: `The document “${f.replace(/\.txt$/, '')}” could not be saved.`, text: 'The disk is full. Delete some files, then try again.', buttons: [['OK']]}); return false; }
    v.file = f; v.fid = live[f].id; setOwn(this.files, f, v.text); v.saved = v.text;
    this.w.emit?.('fs', 'apfs', 'ssd', 'save ' + f, 'kernel', 6);
    this.say('save', f); return true;
  }
  menus() {
    const v = this.acting(), app = this.active(), name = NAMES[app], doc = app === 'textedit' && v, size = (big, small) => [[big, '⌘+', () => { v.fs = clamp((v.fs || 0) + 2, -4, 24); }], [small, '⌘-', () => { v.fs = clamp((v.fs || 0) - 2, -4, 24); }]];
    const out = [['', [['About This Mac', '', () => this.open('about')], null, ['System Settings…', '', () => this.open('settings')], null, ['Force Quit…', '⌥⌘⎋', () => this.force()], null, ['Sleep', '', () => this.sleep()], ['Restart…', '', () => this.power('Restart')], ['Shut Down…', '', () => this.power('Shut Down')], null, ['Lock Screen', '⌃⌘Q', () => this.lock('menu')], ['Log Out You…', '⇧⌘Q', () => this.power('Log Out')]]]];
    out.push([name, [['Hide ' + name, '⌘H', () => this.hide(app)], ['Show All', '', () => { for (const x of this.wins) x.hid = false; }], ...(KEEP.has(app) ? [] : [null, ['Quit ' + name, '⌘Q', () => this.quit(app)]])]]);
    const file = [['textedit', 'terminal', 'finder', 'safari'].includes(app) && [app === 'textedit' ? 'New' : app === 'finder' ? 'New Finder Window' : 'New Window', '⌘N', () => this.open(app, {})], v && [app === 'textedit' ? 'Close' : 'Close Window', '⌘W', () => this.close(v)], doc && ['Save', '⌘S', () => this.save(v)]].filter(Boolean); if (file.length) out.push([app === 'terminal' ? 'Shell' : 'File', file]);
    if (doc) out.push(['Edit', [['Undo', '⌘Z', () => this.undo(v)], ['Redo', '⇧⌘Z', () => this.undo(v, true)], null, ['Cut', '⌘X', () => { if (v.all) { this.clip = v.text; this.edit(v, 'Backspace'); } }], ['Copy', '⌘C', () => { if (v.all) this.clip = v.text; }], ['Paste', '⌘V', () => { if (this.clip) this.edit(v, 'Paste', this.clip); }], null, ['Select All', '⌘A', () => { v.all = true; }]]], ['Format', size('Bigger', 'Smaller')], ['View', [['Actual Size', '⌘0', () => { v.zoom = 0; }], ['Zoom In', '', () => { v.zoom = Math.min((v.zoom || 0) + 1, 6); }], ['Zoom Out', '', () => { v.zoom = Math.max((v.zoom || 0) - 1, -3); }]]]);
    if (app === 'terminal' && v) out.push(['Edit', [['Paste', '⌘V', () => { if (this.clip) v.line += this.clip.replace(/\n/g, ' '); }], null, ['Clear to Start', '⌘K', () => { v.out = []; }]]], ['View', [...size('Bigger', 'Smaller'), ['Default Font Size', '⌘0', () => { v.fs = 0; }]]]);
    if (app === 'safari' && v) out.push(['Edit', [['Copy', '⌘C', () => { if (v.url) this.clip = v.url; }], ['Paste', '⌘V', () => { if (this.clip) v.url = (v.url + this.clip.split('\n')[0]).slice(0, 80); }]]], ['History', [['Home', '⇧⌘H', () => { v.url = v.page = ''; }]]]);
    if (app === 'finder') { const to = place => { const f = v?.app === 'finder' ? v : this.open('finder'); f.place = place; this.dirty = true; }, as = list => { this.list = list; this.dirty = true; };
      out.push(['Edit', [['Copy', '⌘C', () => { if (this.sel) this.clip = NAMES[this.sel] || this.sel; }], ['Deselect All', '⌥⌘A', () => { this.sel = null; }]]], ['View', [['as Icons', '⌘1', () => as(false)], ['as List', '⌘2', () => as(true)]]], ['Go', [['Desktop', '⇧⌘D', () => to('Desktop')], ['Applications', '⇧⌘A', () => to('Applications')]]]); }
    if (app === 'music') out.push(['Controls', [[this.playing ? 'Pause' : 'Play', 'Space', () => this.play()], ['Next', '⌘→', () => this.skip(1)], ['Previous', '⌘←', () => this.skip(-1)]]]);
    out.push(['Window', [...(v ? [['Minimize', '⌘M', () => { v.min = true; }], ['Fill', '', () => this.fill(v)]] : []), ['Bring All to Front', '', () => { for (const x of this.wins.filter(x => x.app === app)) this.front(x); }]]]);
    out.push(['Help', [['Keyboard Shortcuts', '', () => this.open('textedit', {text: HELP, saved: HELP})]]]); return out;
  }

  /* ---- power, sound and light ---- */
  lock(by = 'keys') { if (this.state === 'on') { this.state = 'locked'; this.menu = this.spot = this.panel = null; this.mission = false; this.say('lock', by); } }
  unlock() { if (this.state === 'locked') { this.state = 'on'; this.pw = this.fillAt = null; this.cold = false; this.say('unlock'); } }
  sleep() { if (['on', 'locked'].includes(this.state)) { this.state = 'asleep'; this.menu = this.spot = this.panel = null; this.hush(); this.say('sleep'); } }
  wake() { if (this.state === 'asleep') { this.state = 'locked'; this.say('wake'); } }
  lid(open) { this.isOpen = open; if (!open) this.sleep(); else if (this.state === 'off') this.boot(); else this.wake(); }
  over_() { this.hush(); const fs = this.w.fs; this.fresh(); this.w.fs = fs; }   // every program ends, the files stay
  shutdown() { this.over_(); this.state = 'off'; this.say('off'); }
  boot() { if (this.state === 'off') { this.state = 'boot'; this.pw = ''; this.cold = true; this.t0 = this.t; this.say('boot'); } }
  light(d) { this.bright = clamp(this.bright + d, 0, 16); this.flash('sun', this.bright); }
  sound(d) { this.vol = clamp(this.vol + d, 0, 16); this.mute = false; this.flash('speaker', this.vol); this.say('volume'); }
  flash(k, v) { this.hud = {k, v, until: this.t + 1300}; this.say('hud', k); }
  play() { this.start('music'); this.playing = !this.playing; this.say('music'); }
  skip(d) { this.song = (this.song + d + TUNES.length) % TUNES.length; this.at = 0; this.say('music'); }

  /* ---- keys ---- */
  key({code = '', ch, shift, cmd, ctrl, alt, fn}) {
    this.dirty = true;
    if (this.state === 'off') return this.boot(); if (this.state === 'boot') return; if (this.state === 'asleep') return this.isOpen && this.wake();
    if (code === 'CapsLock') { this.caps = !this.caps; return this.say('caps', this.caps); }
    if (fn && !cmd && !ctrl && this.state === 'on') { const v = this.acting(); if (code === 'Backspace' && v?.app === 'textedit' && !this.spot && !this.ask) this.edit(v, v.all ? code : 'Delete'); return; }
    const f = {F1: () => this.light(-1), F2: () => this.light(1), F10: () => { this.mute = !this.mute; this.flash('speaker', this.mute ? 0 : this.vol); this.say('volume'); }, F11: () => this.sound(-1), F12: () => this.sound(1)}[code]; if (f) return f();
    if (this.state === 'locked') {
      if (!this.cold && (code === 'TouchID' || code === 'Enter' && !this.pw)) return this.unlock(); if (this.pw === null) { if (!ch && !SHIFT[code] && !/^Key/.test(code)) return; this.pw = ''; }
      if (code === 'Enter') { if (this.pw) this.unlock(); } else if (code === 'Backspace') this.pw = this.pw.slice(0, -1); else if (code === 'Escape') this.pw = ''; else if (!cmd && !ctrl && (ch || SHIFT[code] || /^Key/.test(code))) this.pw = (this.pw + '•').slice(0, 24); return;
    }
    if (this.ask) { const b = this.ask.buttons; return code === 'Enter' ? this.answer(b[0][0]) : code === 'Escape' ? this.answer('Cancel') : undefined; }
    const g = {TouchID: () => this.lock('touchid'), F3: () => { this.mission = !this.mission; }, F4: () => this.find(), F5: () => this.flash('mic', null), F6: () => { this.focus = !this.focus; this.flash('moon', null); }, F7: () => this.skip(-1), F8: () => this.play(), F9: () => this.skip(1)}[code]; if (g) return g();
    if (!ch && /^Key/.test(code)) { ch = code[3].toLowerCase(); if (shift || this.caps) ch = ch.toUpperCase(); } else if (!ch && SHIFT[code]) ch = SHIFT[code][shift ? 1 : 0];
    if (cmd && code === 'Space') return this.find(); if (cmd && code === 'Tab') return this.swap(); if (cmd && alt && code === 'Escape') return this.force();
    if (this.spot) { const s = this.spot; if (code === 'Escape') this.spot = null; else if (code === 'Enter') { const r = this.found()[0]; if (r) this.open(r); } else if (code === 'Backspace') s.q = s.q.slice(0, -1); else if (ch && !cmd) s.q += ch; return; }
    if (code === 'Escape' && (this.menu || this.panel || this.mission)) { this.menu = this.panel = null; this.mission = false; return; }
    if (ctrl && cmd && code === 'KeyQ') return this.lock('keys'); if (ctrl && code === 'ArrowUp') { this.mission = !this.mission; return; }
    if (cmd) { const sign = {ArrowRight: '→', ArrowLeft: '←', Equal: '+', Minus: '-'}[code], s = (alt ? '⌥' : '') + (shift && code !== 'Equal' ? '⇧' : '') + '⌘' + (sign || (/^Key/.test(code) ? code[3] : ch || '').toUpperCase()); for (const [, items] of this.menus()) for (const i of items) if (i && i[1] === s) return i[2](); return; }
    const v = this.acting(); if (!v) return;
    if (ch && ch.length === 1) {
      this.w.metrics.lastKey = ch;
      this.w.metrics.lastKeyCode = KEYNUM[ch.toLowerCase()] ?? 40;
      this.w.metrics.lastBits = bits8(ch);
      this.w.emit?.('ipc', 'windowserver', v.app, 'key ' + ch, 'app', 12);
    } else {
      this.w.emit?.('ipc', 'hid', 'windowserver', code || 'key', 'kernel', 4);
    }
    this.w.sched.burst(v.app, 'FG', 6, 'handling a key');
    if (ctrl && v.app !== 'terminal') return; if (v.app === 'textedit') this.edit(v, code, ch); else if (v.app === 'terminal') this.shell(v, code, ch, ctrl); else if (v.app === 'safari') { if (code === 'Enter') { v.page = v.url.trim(); } else if (code === 'Backspace') v.url = v.url.slice(0, -1); else if (ch) v.url = (v.url + ch).slice(0, 80); } else if (v.app === 'music' && code === 'Space') this.play();
    else if (v.app === 'calculator') this.calcKey({Enter: '=', Escape: 'C', Backspace: '<'}[code] || ch); else if (v.app === 'activity' && /^Arrow(Up|Down)$/.test(code)) v.scroll = clamp(v.scroll + (code === 'ArrowUp' ? -1 : 1), 0, Math.max(0, this.w.procs.size - activityFit(v)));
  }
  /* Undo goes back one run of typing, or one deletion, at a time. */
  undo(v, again) { const from = again ? 'redo' : 'undos', to = again ? 'undos' : 'redo', s = v[from]?.pop(); if (!s) return; (v[to] ||= []).push([v.text, v.at]); [v.text, v.at] = s; v.all = false; v.kind = null; v.blink = this.t; }
  edit(v, code, ch) {
    const was = [v.text, v.at], replaced = !!(v.all && v.text.length), kind = ['Backspace', 'Delete', 'Enter', 'Paste', 'Tab'].includes(code) ? code : ch ? 'type' : null; this.change(v, code, ch);
    if (v.text !== was[0]) { if (replaced || kind !== v.kind || kind === 'Paste') (v.undos ||= []).push(was); v.redo = []; } v.kind = kind;
  }
  change(v, code, ch) {
    const put = s => { if (v.all) { v.text = ''; v.at = 0; } v.text = v.text.slice(0, v.at) + s + v.text.slice(v.at); v.at += s.length; }, line = d => { const a = v.text.slice(0, v.at).split('\n'), all = v.text.split('\n'), r = clamp(a.length - 1 + d, 0, all.length - 1); if (r !== a.length - 1) v.at = all.slice(0, r).join('\n').length + (r ? 1 : 0) + Math.min(a.at(-1).length, all[r].length); };
    if (code === 'Backspace') { if (v.all) put(''); else if (v.at) { v.text = v.text.slice(0, v.at - 1) + v.text.slice(v.at); v.at--; } } else if (code === 'Delete') v.text = v.text.slice(0, v.at) + v.text.slice(v.at + 1); else if (code === 'Enter') put('\n'); else if (code === 'Tab') put('\t'); else if (code === 'ArrowLeft') v.at = Math.max(0, v.at - 1); else if (code === 'ArrowRight') v.at = Math.min(v.text.length, v.at + 1); else if (code === 'ArrowUp') line(-1); else if (code === 'ArrowDown') line(1); else if (ch) put(ch); else return;
    v.all = false; v.blink = this.t;
  }
  shell(v, code, ch, ctrl) {
    if (ctrl && code === 'KeyC') { v.out.push(v.line + '^C'); v.line = ''; } else if (code === 'Backspace') v.line = v.line.slice(0, -1);
    else if (code === 'ArrowUp' || code === 'ArrowDown') { v.back = clamp(v.back + (code === 'ArrowUp' ? 1 : -1), 0, v.past.length); v.line = v.back ? v.past[v.past.length - v.back] : ''; }
    else if (code === 'Enter') {
      const l = v.line.trim(); v.out.push(this.prompt(v) + v.line); v.line = ''; v.back = 0; if (l) v.past.push(l);
      if (l === 'clear') v.out = []; else if (l === 'exit') return this.close(v); else if (l) { const r = this.run(v, l); if (r) v.out.push(...String(r).split('\n')); }
      v.out = v.out.slice(-400);
    } else if (ch) v.line += ch;
  }
  date() { const d = this.now(), two = n => String(n).padStart(2, '0'); return `${DAYS[d.getDay()]} ${MONTHS[d.getMonth()].slice(0, 3)} ${String(d.getDate()).padStart(2)} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())} ${/[^ ]+$/.exec(d.toLocaleTimeString('en-US', {timeZoneName: 'short'}))[0]} ${d.getFullYear()}`; }
  prompt(v) { return `you@macbook-pro ${v.cwd?.at(-1) || '~'} % `; }
  /* One line typed in the Terminal. Folders are handled here; processes, memory and disk come from the simulated Mac (world.js). */
  run(v, l) {
    const a = [...l.matchAll(/"([^"]*)"|'([^']*)'|((?:\\.|[^\s"'])+)/g)].map(m => m[1] ?? m[2] ?? m[3].replace(/\\(.)/g, '$1')), c = a.shift(), live = () => this.w.fs.live.files, none = (cmd, p) => `${cmd}: ${p}: No such file or directory`;
    if (/[|<>;&]/.test(l.replace(/"[^"]*"|'[^']*'/g, ''))) return '(One plain command at a time here: no pipes and no redirects.)';
    const path = p => { let q = /^(~|\/Users\/you)(\/|$)/.test(p) ? [] : p.startsWith('/') ? null : [...v.cwd]; if (!q) return null; for (const s of p.replace(/^(~|\/Users\/you)/, '').split('/')) if (s === '..') { if (!q.length) return null; q.pop(); } else if (s && s !== '.') q.push(s); return q; };
    const folder = q => q && (!q.length || q.length === 1 && HOME.includes(q[0])), file = p => { const q = path(p); return q?.length === 2 && q[0] === 'Desktop' ? q[1] : null; }, only = '(This Mac keeps its files on the Desktop. Try: cd Desktop)';
    if (c === 'pwd') return '/Users/you' + v.cwd.map(s => '/' + s).join(''); if (c === 'date' && !a.length) return this.date(); if (c === 'echo') return a.join(' ') || ' ';
    if (c === 'cd') { const q = path(a[0] ?? '~'); if (folder(q)) { v.cwd = q; return ''; } return (hasOwn(live(), file(a[0])) ? 'cd: not a directory: ' : 'cd: no such file or directory: ') + a[0]; }
    if (c === 'ls') {
      const f = a.filter(x => x[0] === '-').join(''), p = a.find(x => x[0] !== '-') ?? '.', q = path(p), one = file(p); if (/[^-la1]/.test(f)) return '(Here you can use: ls, ls -l, ls <folder>)'; const isFile = one != null && hasOwn(live(), one); if (!folder(q) && !isFile) return none('ls', p);
      this.w.emit?.('fs', 'bsd', 'apfs', isFile ? 'stat ' + one : 'readdir ' + (q.length ? q[0] : '~'), 'kernel', isFile ? 1 : 2);
      const names = isFile ? [one] : !q.length ? HOME : q[0] === 'Desktop' ? Object.keys(live()).sort() : [], d = this.now(), when = `${MONTHS[d.getMonth()].slice(0, 3)} ${String(d.getDate()).padStart(2)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      if (!f.includes('l')) { const room = v.cols || 80, w = Math.floor((Math.max(0, ...names.map(n => n.length)) + 8) / 8) * 8, k = f.includes('1') || room < w * 2 ? 1 : Math.floor(room / w), rows = Math.ceil(names.length / k); return Array.from({length: rows}, (_, r) => names.filter((_, i) => i % rows === r).map((n, i, row) => i < row.length - 1 ? n.padEnd(w) : n).join('')).join('\n'); } const size = n => HOME.includes(n) ? 96 : hasOwn(this.files, n) ? this.files[n].length : 4096 * (n.length * 7 % 90 + 3);
      return [...(isFile ? [] : ['total ' + (q.length ? names.reduce((t, n) => t + Math.ceil(size(n) / 4096) * 8, 0) : 0)]), ...names.map(n => (HOME.includes(n) ? n === 'Public' ? 'drwxr-xr-x+ 3' : 'drwx------+ 3' : '-rw-r--r--  1') + ' you  staff  ' + String(size(n)).padStart(7) + ' ' + when + ' ' + n)].join('\n');
    }
    if (c === 'cat') { if (!a.length) return '(Here you can use: cat <file>)'; const f = file(a[0]); return folder(path(a[0])) ? `cat: ${a[0]}: Is a directory` : f != null && hasOwn(this.files, f) ? this.files[f] : f != null && hasOwn(live(), f) ? '(This file is not plain text.)' : none('cat', a[0]); }
    if (c === 'sysctl') { const n = a[0] === '-n', k = a[n ? 1 : 0]; if (!k) return '(Here you can use: sysctl hw.ncpu, hw.memsize, hw.model)'; return k in SYSCTL ? (n ? '' : k + ': ') + SYSCTL[k] : `sysctl: unknown oid '${k}'`; }
    if (['touch', 'rm', 'cp'].includes(c)) for (let i = 0; i < a.length; i++) if (a[i][0] !== '-') { const f = file(a[i]); if (!f) return c === 'rm' || c === 'cp' && i < 2 ? none(c, a[i]) : only; a[i] = f; }
    if (['touch', 'rm'].includes(c) && a.length > 1 && a[0][0] !== '-') return '(One file at a time here.)';
    if (c === 'open' && a[0] === '-a') { const id = DOCK.find(k => NAMES[k].toLowerCase() === a.slice(1).join(' ').toLowerCase()); if (id) { this.open(id); return ''; } }
    if (REAL.has(c)) return `(${c} is a real command, but this page does not act it out. Type help to see what works here.)`;
    let r = this.w.run('', [c, ...a]).replace('T8103', 'T6000').replace('your-mac.local', 'macbook-pro.local'); if (r.startsWith('(This pretend Terminal does not know')) r = 'zsh: command not found: ' + c; if (c === 'help') r = 'cd <folder>  pwd  ls -l  cat <file>  echo  date\n' + r;
    if (c === 'vm_stat') r = r.replace(/^([^:\n]+:)\s+(\d+)\.$/gm, (_, k, n) => { const real = String(/^Pages/.test(k) ? Math.max(0, n * 16384 - (n > 0 ? k.length * 397 % 9000 : 0)) : n); return k.padEnd(50 - real.length) + real + '.'; }); // 64 simulated pages stand for the 1,048,576 of a 16 GB Mac
    if (c === 'cp' && !r && hasOwn(live(), a[2])) { if (hasOwn(this.files, a[1])) setOwn(this.files, a[2], this.files[a[1]]); else delete this.files[a[2]]; }   // a copy holds the same words
    for (const f of Object.keys(this.files)) if (!hasOwn(live(), f)) delete this.files[f]; this.sync(); return r;
  }
  calcKey(k) {
    const c = this.calc; if (!k) return; this.dirty = true;
    const sum = () => { const p = c.expr.split(' ').filter(Boolean); for (const set of ['*/', '+-']) for (let i = 1; i < p.length - 1;) if (set.includes(p[i]) && p[i].length === 1) { const a = +p[i - 1], b = +p[i + 1]; p.splice(i - 1, 3, String({'*': a * b, '/': a / b, '+': a + b, '-': a - b}[p[i]])); } else i++; const r = Number(p[0]); return Number.isFinite(r) ? String(+r.toPrecision(10)) : 'Not a number'; };
    if (k === '×') k = '*'; if (k === '÷') k = '/'; if (k === '−') k = '-';
    if (/^[0-9.]$/.test(k)) { if (c.fresh) { c.show = k === '.' ? '0.' : k; c.fresh = false; } else if (!(k === '.' && c.show.includes('.')) && c.show.length < 12) c.show = c.show === '0' && k !== '.' ? k : c.show + k; }
    else if ('+-*/'.includes(k)) { if (c.fresh && c.expr && c.op) c.expr = c.expr.replace(/. $/, k + ' '); else c.expr += c.show + ' ' + k + ' '; c.fresh = c.op = true; return; }
    else if (k === '=') { c.expr += c.show; c.show = sum(); c.expr = ''; c.fresh = true; } else if (k === 'C') { c.show = '0'; c.expr = ''; c.fresh = true; } else if (k === '<') c.show = c.fresh || c.show.length < 2 ? '0' : c.show.slice(0, -1); else if (k === '±') c.show = String(-c.show); else if (k === '%') c.show = String(c.show / 100);
    if (c.show === 'NaN') c.show = '0'; c.op = false;
  }
  find() { this.spot = this.spot ? null : {q: ''}; this.menu = this.panel = null; this.dirty = true; }
  found() { const q = this.spot?.q.trim().toLowerCase(); return q ? DOCK.filter(k => NAMES[k].toLowerCase().split(' ').some(p => p.startsWith(q)) || NAMES[k].toLowerCase().startsWith(q)) : []; }
  rows() { return [...this.w.procs.values()].map(p => ({pid: p.pid, id: p.id, name: p.name, user: p.user, cpu: this.cpu.get(p.id) || 0})).sort((a, b) => b.cpu - a.cpu || a.pid - b.pid); }
  quitPicked() {
    const p = this.w.procs.get(this.pick); if (!p) return; const end = () => { const r = this.w.kill(p.pid, 'you'); this.note = r.ok ? '' : r.msg; this.pick = null; this.sync(); };
    this.query({title: 'Are you sure you want to quit this process?', text: `Do you really want to quit “${p.name}”?`, buttons: [['Quit', () => { if (p.id === 'textedit') { this.pick = null; this.quit('textedit'); } else if (p.id === 'loginwindow' && p.user === 'you') this.quit('textedit', end); else end(); }], ['Force Quit', end], ['Cancel']]});
  }

  /* Extra work for the chip: idle, heavy app, event-driven AI (E-cores), polling AI (spikes syscalls), or memory pressure (triggers compressor & kernel_task). */
  load(kind) {
    this.work = kind;
    this.w.sched.killProc('work');
    this.w.sched.killProc('kernel_task');
    this.w.vm.exit('hog');
    this.cpu.delete('work');
    this.cpu.delete('kernel_task');
    this.w.sched.procCpu.delete('work');
    this.w.sched.procCpu.delete('kernel_task');
    this.was.by.delete('work');
    this.was.by.delete('kernel_task');
    for (const id of ['work', 'kernel_task']) {
      const old = this.proc(id);
      if (old) this.w.procs.delete(old.pid);
    }
    if (kind === 'heavy' || kind === 'ai' || kind === 'poll') {
      const name = kind === 'ai' ? 'AI helper' : kind === 'poll' ? 'Polling AI' : 'Heavy app';
      const qos = kind === 'ai' ? 'BG' : kind === 'poll' ? 'FG' : 'IN';
      const pid = this.w.next++;
      this.w.procs.set(pid, {pid, id: 'work', name, ppid: 1, user: 'you'});
      if (kind === 'ai') {
        this.w.sched.burst('work', 'BG', 12, 'event wake');
      } else {
        const nThreads = kind === 'poll' ? 6 : 8;
        for (let i = 0; i < nThreads; i++) {
          this.w.sched.add(kind === 'poll'
            ? {proc: 'work', qos, run: 900, sleep: 1500, name: 'Polling loop'}
            : {proc: 'work', qos, name});
        }
      }
      this.w.emit?.('ipc', 'work', qos === 'BG' ? 'sched' : 'mach', name + ' started', qos === 'BG' ? 'app' : 'kernel', kind === 'poll' ? 24 : 4);
    } else if (kind === 'pressure') {
      const pid = this.w.next++;
      this.w.procs.set(pid, {pid, id: 'work', name: 'Memory hog', ppid: 1, user: 'you'});
      const ktPid = this.w.next++;
      this.w.procs.set(ktPid, {pid: ktPid, id: 'kernel_task', name: 'kernel_task', ppid: 0, user: 'root'});
      this.w.vm.alloc('hog', 120);
      this.w.touchAll('hog', 0);
      for (let i = 0; i < 4; i++) this.w.sched.add({proc: 'kernel_task', qos: 'FIX', run: 4500, sleep: 2500, name: 'VM compressor'});
      this.w.emit?.('vm', 'vm', 'mem', 'memory compression', 'kernel', 16);
    }
    this.dirty = true;
  }

  /* ---- time passing ---- */
  tick(ms) {
    this.t += ms; const busy = this.state === 'on' || this.state === 'locked'; if (this.state === 'boot' && this.t - this.t0 > 3600) { this.state = 'locked'; this.say('booted'); }
    if (this.ask && this.state !== 'on') this.ask = null; if (this.fillAt && this.t - this.fillAt > 700) this.unlock(); if (this.ask?.until) { const n = Math.ceil((this.ask.until - this.t) / 1000); if (n !== this.left) { this.left = n; this.dirty = true; } if (n <= 0) this.answer(this.ask.buttons[0][0]); }
    if (busy) {
      const stepUs = Math.min(ms, 60) * 1000;
      this.w.tick(stepUs);
      if (this.work === 'poll') {
        this.pollAcc = (this.pollAcc || 0) + ms;
        if (this.pollAcc >= 250) {
          this.pollAcc = 0;
          this.w.emit?.('ipc', 'work', 'bsd', 'poll syscall', 'kernel', 18);
        }
      } else if (this.work === 'ai') {
        this.pollAcc = (this.pollAcc || 0) + ms;
        if (this.pollAcc >= 2000) {
          this.pollAcc = 0;
          this.w.sched.burst('work', 'BG', 12, 'event wake');
          this.w.emit?.('ipc', 'work', 'launchd', 'event wake', 'app', 1);
        }
      } else if (this.work === 'pressure') {
        this.pollAcc = (this.pollAcc || 0) + ms;
        if (this.pollAcc >= 900) {
          this.pollAcc = 0;
          const idx = Math.floor(Math.random() * 60);
          this.w.vm.touch('hog', idx, true);
          this.w.emit?.('vm', 'vm', 'ssd', 'page compress/swap', 'kernel', 4);
        }
      }
      this.was.t += stepUs;
      if (this.was.t > 1e6) { const by = new Map(this.w.sched.procCpu); for (const [k, v] of by) this.cpu.set(k, Math.max(0, v - (this.was.by.get(k) || 0)) / this.was.t * 100); this.was = {t: 0, by}; if (this.wins.some(v => v.app === 'activity' && !v.min)) this.dirty = true; }
    }
    if (this.playing && this.state !== 'asleep') { this.at += ms / 1000; if (this.at > TUNES[this.song][1]) this.skip(1); }
    const min = Math.floor(+this.now() / 60000), beat = Math.floor(this.t / 530); if (min !== this.min) { this.min = min; this.dirty = true; }
    if (this.hud && this.t > this.hud.until) { this.hud = null; this.dirty = true; } if (this.state === 'boot' || this.playing && this.wins.some(v => v.app === 'music' && !v.min)) this.dirty = true; if (beat !== this.beat) { this.beat = beat; if (this.state === 'on' && (this.spot || ['textedit', 'terminal', 'safari'].includes(this.top()?.app))) this.dirty = true; }
    if (this.wins.some(v => this.t - v.born < 220)) this.dirty = true;
  }

  /* ---- pointer. Places are screen points. ---- */
  hit(x, y) { for (let i = this.hits.length - 1; i >= 0; i--) if (inside(this.hits[i], x, y)) return this.hits[i]; }
  down(x, y) {
    this.move(x, y); if (this.state === 'off') return; if (this.state === 'asleep') return this.isOpen && this.wake(); if (this.state === 'locked') { if (!this.cold) this.unlock(); else if (!this.fillAt) { this.pw = '••••••••'; this.fillAt = this.t || 1; } return; } if (this.state !== 'on') return;
    const h = this.hit(x, y); if (this.ask) { if (h?.id.startsWith('ask')) h.go?.(); this.dirty = true; return; } if (this.menu && !h?.id.startsWith('menu')) this.menu = null; if (this.panel && !h?.id.startsWith('panel')) this.panel = null; if (this.spot && !h?.id.startsWith('spot')) this.spot = null;
    if (!h) { this.mission = false; this.app = 'finder'; return; } if (h.id.startsWith('desk:')) this.app = 'finder'; if (h.win && !this.mission) this.front(h.win); this.say('click', h.id); h.go?.(x, y); if (h.drag) this.grab = {h, x, y, at: h.drag(x, y)};
  }
  move(x, y) { this.mouse = {x: clamp(x, 0, W), y: clamp(y, 0, H)}; const h = this.hit(this.mouse.x, this.mouse.y)?.id; if (h !== this.over) { this.over = h; this.dirty = true; } if (this.grab) this.grab.at?.(x - this.grab.x, y - this.grab.y, x, y); this.dirty = true; }
  up() { this.grab = null; this.dirty = true; }
  wheel(d) {
    const v = this.top();
    if (!v || !('scroll' in v)) return;
    const max = v.app === 'terminal' ? Math.max(0, termLines(v, this.prompt(v)).length - termFit(v)) : Math.max(0, this.w.procs.size - activityFit(v));
    v.scroll = clamp(v.scroll + Math.sign(d) * (v.app === 'terminal' ? -1 : 1), 0, max);
    this.dirty = true;
  }
}
Object.assign(MacOS, {W, H, LARGE, DOCK, NAMES, MAC, TUNES});
root.MacOS = MacOS; root.MACUI = {W, H, BAR, UI, MONO, DAYS, MONTHS, clamp, hasOwn, termLines, termFit};
})(typeof window === 'undefined' ? globalThis : window);
