/* Engine for "Inside macOS". No DOM here, so node can test it (test.js). Times are microseconds. */
(function (root) {
'use strict';

/* ---------- Scheduler: XNU clutch policy per cluster, simplified edge placement between clusters ---------- */
// WCEL, warp and macOS quanta are the constants in osfmk/kern/sched_clutch.c
const QOS = {
  RT:  {label: 'Real-time',        pri: 97, wcel: 0,      warp: 0,    q: 10000},
  FIX: {label: 'Fixed priority',   pri: 79, wcel: 0,      warp: 0,    q: 10000},
  FG:  {label: 'User-interactive', pri: 46, wcel: 0,      warp: 8000, q: 10000},
  IN:  {label: 'User-initiated',   pri: 37, wcel: 37500,  warp: 4000, q: 10000},
  DF:  {label: 'Default',          pri: 31, wcel: 75000,  warp: 2000, q: 10000},
  UT:  {label: 'Utility',          pri: 20, wcel: 150000, warp: 1000, q: 4000},
  BG:  {label: 'Background',       pri: 4,  wcel: 250000, warp: 0,    q: 2000}
};
const TS = ['FG', 'IN', 'DF', 'UT', 'BG'];           // timeshare buckets, high to low
const RANK = {RT: 0, FIX: 1, FG: 2, IN: 3, DF: 4, UT: 5, BG: 6};
const TICK = 500, KEEP = 240000, E_SPEED = 0.4;

class Sched {
  constructor(fast = 4, slow = 4) {
    this.now = 0; this.rem = 0; this.switches = 0; this.procCpu = new Map(); this.nid = 1; this.threads = new Map(); this.groups = new Map(); this.notes = [];
    const cl = (name, n) => ({name, cores: Array.from({length: n}, (_, i) => ({id: name + i, t: null, ctx: null, q: 0, hold: 0, segs: []})),
      b: Object.fromEntries(Object.keys(QOS).map(k => [k, {wait: [], dl: 0, warp: QOS[k].warp, warpEnd: 0, starve: 0}]))});
    this.P = cl('P', fast); this.E = cl('E', slow); this.cl = [this.P, this.E];
  }
  syncCtx() {
    for (const c of this.cl) for (const k of c.cores) {
      const id = k.t ? k.t.id : null;
      if (id !== k.ctx) { this.switches++; k.ctx = id; }
    }
  }
  note(s) { this.notes.push({t: this.now, s}); if (this.notes.length > 40) this.notes.shift(); }
  add(o) {
    const t = Object.assign({id: this.nid++, name: 'thread', proc: 'app', qos: 'DF', run: Infinity, sleep: 0, once: false, usage: 0, last: 0, cpu: 0, state: 'new', wake: 0}, o);
    t.pri = t.base = QOS[t.qos].pri; t.left = t.run; this.threads.set(t.id, t);
    if (!this.groups.has(t.proc)) this.groups.set(t.proc, {used: 0, blocked: 0});
    this.ready(t); return t;
  }
  burst(proc, qos, ms, name) { return this.add({proc, qos, run: ms * 1000, once: true, name: name || proc}); }
  remove(id) {
    const t = this.threads.get(id); if (!t) return;
    for (const c of this.cl) { for (const k of c.cores) if (k.t === t) this.off(k); for (const b of Object.values(c.b)) b.wait = b.wait.filter(x => x !== t); }
    this.threads.delete(id);
    this.syncCtx();
  }
  killProc(p) { for (const t of [...this.threads.values()]) if (t.proc === p) this.remove(t.id); }
  busyLower(c, t) { return c.cores.find(k => k.t && RANK[k.t.qos] > RANK[t.qos] && k.hold <= this.now); }
  place(t) {
    if (t.qos === 'BG') return this.E;                               // background is confined to the E cluster
    const idle = c => c.cores.some(k => !k.t);
    if (t.qos === 'RT' || idle(this.P) || this.busyLower(this.P, t)) return this.P;   // real-time does not spill to E by default
    if (idle(this.E) || this.busyLower(this.E, t)) return this.E;    // spill down when P is full
    return this.P;
  }
  ready(t, cluster) {
    const c = cluster || this.place(t), b = c.b[t.qos];
    if (!b.wait.length) b.dl = this.now + QOS[t.qos].wcel;           // bucket becomes runnable: deadline = now + WCEL
    t.state = 'ready'; t.cluster = c.name; b.wait.push(t);
    const free = c.cores.find(k => !k.t);
    if (free) this.run(free, c); else {                                  // preempt the lowest-priority lower-QoS core
      const v = c.cores.filter(k => k.t && RANK[k.t.qos] > RANK[t.qos] && k.hold <= this.now).sort((x, y) => x.t.base - y.t.base)[0];
      if (v) { const old = this.off(v); this.enq(old, c, true); this.run(v, c); }
    }
    this.syncCtx();
  }
  enq(t, c, head) {
    const b = c.b[t.qos]; if (!b.wait.length) b.dl = Math.max(b.dl, this.now + QOS[t.qos].wcel);
    t.state = 'ready'; head ? b.wait.unshift(t) : b.wait.push(t);
  }
  off(k) { const t = k.t; k.t = null; k.hold = 0; if (t && k.segs.length) k.segs[k.segs.length - 1].end = this.now; return t; }
  score(proc) { const g = this.groups.get(proc), s = g.used + g.blocked; return !s ? 8 : g.blocked > g.used ? Math.round(4 + 4 * (g.blocked - g.used) / g.blocked) : Math.round(4 * g.blocked / g.used); }
  topOf(b) { // clutch level: thread group with the highest base priority + interactivity score, then best thread in it
    let best = null, bp = -1;
    for (const t of b.wait) { const p = t.base + this.score(t.proc) + t.pri / 1000; if (p > bp) { bp = p; best = t; } }
    return best;
  }
  pick(c) {
    const B = c.b, now = this.now;
    if (B.RT.wait.length) return {k: 'RT', why: 'real-time threads always run first'};
    if (B.FIX.wait.length) {
      const f = this.topOf(B.FIX), g = this.topOf(B.FG);
      if (!g || f.base >= g.base + this.score(g.proc)) return {k: 'FIX', why: 'fixed-priority work sits above the UI'};
    }
    const live = TS.filter(k => B[k].wait.length); if (!live.length) return null;
    const st = live.find(k => B[k].starve > now); if (st) return {k: st, why: 'starvation window', hold: B[st].starve};
    let e = live[0]; for (const k of live) if (B[k].dl < B[e].dl) e = k;
    for (const k of live) {
      if (k === e) break; const b = B[k];
      if (b.warp > 0) { if (!b.warpEnd) b.warpEnd = now + b.warp; if (now < b.warpEnd) return {k, why: 'warp: ' + QOS[k].label + ' jumps ahead of an earlier deadline'}; b.warp = 0; b.warpEnd = 0; }
    }
    const b = B[e], jumped = live[0] !== e;
    b.dl = now + QOS[e].wcel; b.warp = QOS[e].warp; b.warpEnd = 0;
    if (jumped) { b.starve = now + QOS[e].q; this.note(c.name + ' cores: ' + QOS[e].label + ' reached its deadline, so it runs ahead of ' + QOS[live[0]].label); return {k: e, why: 'deadline reached', hold: b.starve}; }
    return {k: e, why: 'earliest deadline'};
  }
  run(k, c) {
    const s = this.pick(c); if (!s) return false;
    const t = this.topOf(c.b[s.k]); c.b[s.k].wait.splice(c.b[s.k].wait.indexOf(t), 1);
    this.start(k, c, t, s.hold); t.why = s.why; return true;
  }
  start(k, c, t, hold) {
    k.t = t; k.q = QOS[t.qos].q; k.hold = hold || 0; t.state = 'running'; t.core = k.id; t.cluster = c.name;
    k.segs.push({t0: this.now, end: null, id: t.id, qos: t.qos, name: t.name});
  }
  steal(k, c) {
    const o = c === this.P ? this.E : this.P;
    for (const q of Object.keys(QOS)) {
      if (q === 'BG') break; if (q === 'RT') continue; const w = o.b[q].wait;
      if (w.length) { const t = this.topOf(o.b[q]); w.splice(w.indexOf(t), 1); this.start(k, c, t); t.why = 'taken from the ' + o.name + ' queue'; return true; }
    }
    if (c === this.P) { // an idle P core pulls back a running thread that would rather be here
      const v = this.E.cores.filter(x => x.t && x.t.qos !== 'BG').sort((a, b) => b.t.base - a.t.base)[0];
      if (v) { const t = this.off(v); this.start(k, c, t); t.why = 'moved up from an E core'; return true; }
    }
    return false;
  }
  step() {
    this.now += TICK; const now = this.now, active = new Set();
    for (const c of this.cl) for (const k of c.cores) {
      const t = k.t; if (!t) continue;
      const w = TICK * (c === this.E ? E_SPEED : 1); active.add(t.proc);
      t.left -= w; t.cpu += TICK; this.procCpu.set(t.proc, (this.procCpu.get(t.proc) || 0) + TICK); t.usage += TICK; k.q -= TICK; this.groups.get(t.proc).used += TICK;
      if (t.left <= 0) {
        this.off(k); if (t.once) { this.threads.delete(t.id); continue; }
        t.state = 'blocked'; t.wake = now + t.sleep; t.left = t.run;
      } else if (k.q <= 0) { this.off(k); if (c === this.P && t.qos !== 'BG' && t.qos !== 'RT' && this.busyLower(this.E, t) && c.b[t.qos].wait.length) this.ready(t, this.E); else this.enq(t, c); }
    }
    for (const t of [...this.threads.values()]) if (t.state === 'blocked' && t.wake <= now) this.ready(t);
    for (const c of this.cl) for (const k of c.cores) if (!k.t) this.run(k, c);
    for (const c of this.cl) for (const k of c.cores) if (!k.t) this.steal(k, c);
    this.syncCtx();
    const d = Math.pow(0.5, TICK / 125000);
    for (const [p, g] of this.groups) { g.used *= d; g.blocked = g.blocked * d + (active.has(p) ? 0 : TICK); }
    for (const t of this.threads.values()) { t.usage *= d; t.pri = RANK[t.qos] < 2 ? t.base : Math.max(0, t.base - Math.floor(t.usage / 12000)); }
    if (now % 20000 === 0) for (const c of this.cl) for (const k of c.cores) k.segs = k.segs.filter(s => s.end === null || s.end > now - KEEP);
  }
  advance(us) {
    const total = (this.rem || 0) + Math.max(0, us);
    const n = Math.floor(total / TICK);
    this.rem = total - n * TICK;
    for (let i = 0; i < n; i++) this.step();
  }
}

/* ---------- Virtual memory: 16 KB pages, copy-on-write, compressor, swap ---------- */
class VM {
  constructor(n = 64, wired = 8) {
    this.n = n; this.f = Array.from({length: n}, (_, i) => ({i, st: i < wired ? 'wired' : 'free', own: [], age: 0, ref: false, dirty: false, file: null}));
    this.wired = wired; this.tick = 0; this.pt = new Map(); this.zip = []; this.swap = []; this.st = {zero: 0, cow: 0, pagein: 0, comp: 0, decomp: 0, swapout: 0, swapin: 0, dropped: 0, hit: 0}; this.log = []; this.full = false;
  }
  say(s, kind) { this.log.unshift({s, kind}); if (this.log.length > 30) this.log.pop(); return s; }
  proc(p) { if (!this.pt.has(p)) this.pt.set(p, []); return this.pt.get(p); }
  stored(k) { return new Set((k === 'zip' ? this.zip : this.swap).map(e => e.slot)).size; }   // pages, however many processes share each
  count(s) { return this.f.filter(x => x.st === s).length; }
  level() { const u = this.n - this.wired, r = (u - this.count('comp')) / u; return this.full ? 'critical' : r > 0.72 ? 'normal' : r > 0.58 ? 'warning' : 'critical'; }
  frame() {
    let x = this.f.find(a => a.st === 'free'); if (!x) { this.reclaim(1); x = this.f.find(a => a.st === 'free'); }
    if (x) { x.st = 'active'; x.age = ++this.tick; x.ref = true; x.dirty = false; x.file = null; x.own = []; } return x;
  }
  alloc(p, n, file) { const t = this.proc(p), s = t.length; for (let i = 0; i < n; i++) t.push({p, v: t.length, st: file ? 'file' : 'none', fr: null, file: file ? file + '#' + i : null, cow: false, slot: null}); return s; }
  map(e, x) { e.st = 'res'; e.fr = x; if (!x.own.includes(e)) x.own.push(e); }
  own(e, x) { // a private file mapping: the first write copies the page, and the file's own page is left alone
    x.own = x.own.filter(o => o !== e); if (!x.own.length) { x.st = 'inactive'; x.ref = false; }
    const y = this.frame(); if (!y) { x.st = 'active'; x.own.push(e); return this.oom(); }
    e.file = null; e.cow = false; y.dirty = true; this.map(e, y); this.st.cow++; this.reclaim(5);
    return this.say(e.p + ' wrote to a page that came from a file. The kernel gave it a private copy in frame ' + y.i + ', so the file and other programs do not see the change (copy-on-write fault).', 'cow');
  }
  touch(p, v, write) {
    const e = this.proc(p)[v]; if (!e) return this.say(p + ' touched an address it never allocated: EXC_BAD_ACCESS', 'bad');
    let r;
    if (e.st === 'res') {
      const x = e.fr; x.ref = true; x.age = ++this.tick; if (x.st === 'inactive') x.st = 'active';
      if (write && x.file) return this.own(e, x);
      if (write && e.cow && x.own.length > 1) {
        x.own = x.own.filter(o => o !== e); const y = this.frame(); if (!y) { x.own.push(e); return this.oom(); }
        e.cow = false; y.dirty = true; this.map(e, y); if (x.own.length === 1) x.own[0].cow = false; this.st.cow++;
        r = this.say(p + ' wrote to a shared page. The kernel copied it to frame ' + y.i + ' first (copy-on-write fault).', 'cow');
      } else { if (write) { x.dirty = true; e.cow = false; } this.st.hit++; r = this.say(p + ' page ' + v + ' is already in frame ' + x.i + '. The hardware page-table walk finds it and the kernel is not involved.', 'hit'); }
    } else {
      if (e.st === 'file') { const s = this.f.find(a => a.file && a.file === e.file && a.st !== 'free'); if (s) { this.map(e, s); s.ref = true; if (s.st === 'inactive') s.st = 'active'; if (write) return this.own(e, s); return this.say(p + ' mapped a file page that was already cached in frame ' + s.i + '. No disk read (soft fault).', 'hit'); } }
      const was = e.st, x = this.frame(); if (!x) return this.oom();
      if (was === 'none') { x.dirty = true; this.st.zero++; r = 'first use of page ' + v + ': the kernel fills frame ' + x.i + ' with zeroes and maps it (zero-fill fault).'; }
      if (was === 'file') { x.file = e.file; this.st.pagein++; r = 'page ' + v + ' belongs to a file, so it is read from the SSD into frame ' + x.i + ' (page-in).'; }
      if (was === 'zip') { this.back(e, x); x.dirty = true; this.st.decomp++; r = 'page ' + v + ' was compressed. It is decompressed into frame ' + x.i + ', with no disk access.'; }
      if (was === 'swap') { this.back(e, x); x.dirty = true; this.st.swapin++; r = 'page ' + v + ' was in the swap file. It is read back, decrypted and decompressed into frame ' + x.i + '.'; }
      this.map(e, x); this.sync(); r = this.say(p + ': ' + r, was);
      if (write && (x.file || e.cow)) return this.touch(p, v, true);
    }
    this.reclaim(5); return r;
  }
  back(e, x) { // a stored page returns for every process that shares it
    const all = [...this.zip, ...this.swap].filter(o => o.slot === e.slot), is = new Set(all); this.zip = this.zip.filter(o => !is.has(o)); this.swap = this.swap.filter(o => !is.has(o));
    all.forEach(o => { o.slot = null; o.cow = all.length > 1; this.map(o, x); });
  }
  oom() { this.full = true; return this.say('Compressor and swap are both full. macOS may now show “Your system has run out of application memory” and ask you to quit apps.', 'bad'); }
  sync() { // compressor pool occupies ceil(total compressed size) frames
    const need = Math.ceil([...new Set(this.zip.map(e => e.slot))].reduce((a, s) => a + s.size, 0)), have = this.f.filter(x => x.st === 'comp');
    for (let i = have.length; i > need; i--) { const x = have[i - 1]; x.st = 'free'; x.own = []; }
    for (let i = have.length; i < need; i++) { const x = this.f.find(a => a.st === 'free'); if (!x) return false; x.st = 'comp'; x.own = []; x.file = null; } return true;
  }
  reclaim(target) {
    let guard = 400;
    while (this.count('free') < target && guard--) {
      const act = this.f.filter(x => x.st === 'active').sort((a, b) => a.age - b.age); let ina = this.f.filter(x => x.st === 'inactive').sort((a, b) => a.age - b.age);
      if (ina.length < act.length / 2 && act.length) { act[0].st = 'inactive'; act[0].ref = false; ina = [...ina, act[0]]; }
      const x = ina[0]; if (!x) break;
      if (x.ref) { x.st = 'active'; x.ref = false; x.age = ++this.tick; continue; }
      if (x.file && !x.dirty) { x.own.forEach(e => { e.st = 'file'; e.fr = null; }); x.own = []; x.st = 'free'; x.file = null; this.st.dropped++; this.say('Frame ' + x.i + ' held an unmodified file page, so the kernel discards it. It can be re-read from the file.', 'file'); continue; }
      const own = x.own; x.own = []; x.st = 'free';
      const slot = {size: 0.22 + ((own[0].v * 7 + own[0].p.length * 3) % 9) / 32};
      own.forEach(e => { e.st = 'zip'; e.fr = null; e.cow = false; e.slot = slot; this.zip.push(e); }); this.st.comp++;
      this.say('Frame ' + x.i + ' was idle and holds private data, so the kernel compresses it instead of writing it to disk.', 'zip');
      if (this.count('comp') >= 20) {
        if (this.stored('swap') >= 160) { this.sync(); this.full = true; break; }
        const old = new Set([...new Set(this.zip.map(e => e.slot))].slice(0, 12)); this.zip.filter(e => old.has(e.slot)).forEach(e => { e.st = 'swap'; this.swap.push(e); }); this.zip = this.zip.filter(e => !old.has(e.slot)); this.st.swapout += old.size; this.say('The compressor pool is large, so its 12 oldest pages go to an encrypted swap file on the VM volume, still compressed.', 'swap');
      }
      this.sync();
    }
  }
  fork(p, c) { const t = this.proc(p), k = t.map(e => { const n = Object.assign({}, e, {p: c}); if (e.st === 'res') { e.fr.own.push(n); if (!e.file) e.cow = n.cow = true; } else if (e.st === 'zip' || e.st === 'swap') { (e.st === 'zip' ? this.zip : this.swap).push(n); } return n; }); this.pt.set(c, k); this.say(p + ' forked. ' + c + ' shares every frame, marked read-only and copy-on-write, so almost nothing was copied.', 'cow'); }
  exit(p) {
    const t = this.pt.get(p); if (!t) return; const s = new Set(t);
    for (const x of this.f) if (x.own.some(e => s.has(e))) { x.own = x.own.filter(e => !s.has(e)); if (x.own.length === 1) x.own[0].cow = false; if (!x.own.length) { if (x.file) x.st = 'inactive', x.ref = false; else { x.st = 'free'; } } }
    this.zip = this.zip.filter(e => !s.has(e)); this.swap = this.swap.filter(e => !s.has(e)); this.pt.delete(p); this.full = false; this.sync(); this.say(p + ' exited. Its private pages are freed at once, and its file pages stay cached.', 'hit');
  }
}

/* ---------- APFS: copy-on-write blocks, checkpoints, clones, snapshots ---------- */
const hasOwn = (o, k) => o != null && Object.prototype.hasOwnProperty.call(o, k);
const setOwn = (o, k, v) => Object.defineProperty(o, k, {value: v, writable: true, enumerable: true, configurable: true});
class APFS {
  constructor(n = 96) { this.n = n; this.xid = 1; this.live = {files: {}, snaps: [], meta: [0, 1]}; this.disk = this.copy(this.live); this.next = 2; this.pend = 0; this.log = []; this.hue = 0; }
  copy(s) { return JSON.parse(JSON.stringify(s)); }
  say(s) { this.log.unshift(s); if (this.log.length > 20) this.log.pop(); return s; }
  used() { const u = new Map(), add = (b, tag, k) => { if (!u.has(b)) u.set(b, {live: [], snap: [], old: []}); u.get(b)[k].push(tag); };
    const walk = (s, k) => { for (const [n, f] of Object.entries(s.files)) f.ext.forEach(b => add(b, n, k)); };
    walk(this.live, 'live'); this.live.snaps.forEach(s => s.files && walk(s, 'snap')); walk(this.disk, 'old'); this.disk.snaps.forEach(s => s.files && walk(s, 'old')); this.live.meta.forEach(b => add(b, 'tree', 'live')); this.disk.meta.forEach(b => add(b, 'tree', 'old')); return u; }
  grab(n) { const u = this.used(), r = []; for (let i = 0; i < this.n && r.length < n; i++) { const b = (this.next + i) % this.n; if (!u.has(b)) r.push(b); } if (r.length < n) return null; this.next = (r[n - 1] + 1) % this.n; return r; }
  create(name, n) { if (hasOwn(this.live.files, name)) return this.say(name + ' already exists.'); const e = this.grab(n); if (!e) return this.say('No space left on the container (ENOSPC).'); setOwn(this.live.files, name, {id: this.made = (this.made || 0) + 1, ext: e, hue: this.hue++ % 6}); this.pend++; return this.say('Wrote ' + name + ' into ' + n + ' free blocks. The new tree is only in memory until the next checkpoint.'); }
  edit(name, i) { const f = hasOwn(this.live.files, name) ? this.live.files[name] : null; if (!f) return this.say('No such file.'); i = i % f.ext.length; const e = this.grab(1); if (!e) return this.say('No space left on the container (ENOSPC).'); const old = f.ext[i]; f.ext[i] = e[0]; this.pend++; return this.say('Changed one block of ' + name + '. APFS wrote it to block ' + e[0] + ' and left block ' + old + ' untouched.'); }
  clone(name) { const f = hasOwn(this.live.files, name) ? this.live.files[name] : null; if (!f) return this.say('No such file.'); let i = 2, n; const base = name.replace(/ copy.*$/, ''); n = base + ' copy'; while (hasOwn(this.live.files, n)) n = base + ' copy ' + i++; setOwn(this.live.files, n, {id: this.made = (this.made || 0) + 1, ext: [...f.ext], hue: f.hue, clone: true}); this.pend++; return this.say('Cloned ' + name + '. Both files point at the same ' + f.ext.length + ' blocks, so no file data was copied.'); }
  remove(name) { const f = hasOwn(this.live.files, name) ? this.live.files[name] : null; if (!f) return this.say('No such file.'); delete this.live.files[name]; this.pend++; const s = f.ext.filter(b => { const u = this.live; return u.snaps.some(x => Object.values(x.files).some(y => y.ext.includes(b))) || Object.values(u.files).some(y => y.ext.includes(b)); }).length; return this.say('Deleted ' + name + '. ' + (s ? s + ' of its ' + f.ext.length + ' blocks stay in use because a snapshot or clone still points at them.' : 'Its blocks become reusable after the next checkpoint.')); }
  snap() { const id = this.live.snaps.length ? this.live.snaps[this.live.snaps.length - 1].id + 1 : 1; const d = new Date(), z = x => String(x).padStart(2, '0'); this.live.snaps.push({id, at: d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + '-' + z(d.getHours()) + z(d.getMinutes()) + z(d.getSeconds()), files: this.copy(this.live.files)}); this.pend++; return this.say('Snapshot ' + id + ' keeps the current tree. It used no new data blocks.'); }
  unsnap() { const s = this.live.snaps.shift(); if (!s) return this.say('There are no snapshots.'); this.pend++; return this.say('Deleted snapshot ' + s.id + '. Blocks only it was holding can now be reused.'); }
  commit() { const m = this.grab(2); if (!m) return this.say('No room to write the new tree.'); this.live.meta = m; this.disk = this.copy(this.live); this.xid++; this.pend = 0; return this.say('Checkpoint ' + this.xid + ': the new tree went to blocks ' + m.join(' and ') + ', then a new superblock made it current in one step.'); }
  crash() { const p = this.pend; this.live = this.copy(this.disk); this.pend = 0; return this.say(p ? 'Power lost. At mount, APFS took the newest valid superblock (checkpoint ' + this.xid + '). ' + p + ' change' + (p > 1 ? 's' : '') + ' since then ' + (p > 1 ? 'are' : 'is') + ' gone, and the file system is still consistent.' : 'Power lost, but everything was already in checkpoint ' + this.xid + '. Nothing changed.'); }
}

/* ---------- Mach IPC: per-task name tables, rights, bounded queues ---------- */
const RIGHT = {R: 'Receive', S: 'Send', O: 'Send-once'};
class IPC {
  constructor() { this.reset(); }
  reset() { this.log = []; this.nm = {}; this.t = {app: [], launchd: [], server: []}; this.pid = 415; this.up = false; this.seq = 0;
    this.svc = {id: 'service', q: [], limit: 5, recv: 'launchd'}; this.waiting = null; this.nameIn('launchd', this.svc, 'R'); this.got = null;
    this.boot = {id: 'bootstrap', q: [], limit: 5, recv: 'launchd'}; this.nameIn('launchd', this.boot, 'R'); this.nameIn('app', this.boot, 'S'); this.nameIn('server', this.boot, 'S'); this.say('launchd holds the receive right for com.example.spell, which it read from the service’s property list. The service is not running yet.'); }
  say(s, bad) { this.log.unshift({s, bad}); if (this.log.length > 24) this.log.pop(); return s; }
  nameIn(task, port, r) { const e = this.t[task].find(x => x.port === port && x.r === r); if (e && r === 'S') { e.n++; return e; } this.nm[task] = (this.nm[task] || {app: 0x103, launchd: 0x207, server: 0x103}[task]) + 0x400; const x = {name: '0x' + this.nm[task].toString(16), port, r, n: 1}; this.t[task].push(x); return x; }
  has(task, port, r) { return this.t[task].find(x => x.port === port && x.r === r); }
  drop(task, x) { this.t[task] = this.t[task].filter(e => e !== x); }
  lookup() { if (this.has('app', this.svc, 'S')) return this.say('The app already has a send right to the service.'); const e = this.nameIn('app', this.svc, 'S'); return this.say('The app asked launchd for “com.example.spell” over its bootstrap port. launchd replied with a send right, which the kernel installed in the app’s table as ' + e.name + '.'); }
  send() {
    if (!this.has('app', this.svc, 'S')) return this.say('The app holds no send right for this port, so it cannot name it at all. Look the service up first.', true);
    if (this.waiting) return this.say('The app’s sending thread is still blocked on message ' + this.waiting.n + '. It cannot send another until the service takes one.', true);
    const rp = {id: 'reply ' + (++this.seq), q: [], limit: 1, recv: 'app'}; this.nameIn('app', rp, 'R');
    if (this.svc.q.length >= this.svc.limit) { this.waiting = {n: this.seq, rp}; return this.say('The queue already holds ' + this.svc.limit + ' messages, the default limit. The thread sending message ' + this.seq + ' blocks until the service takes one.', true); }
    this.svc.q.push({n: this.seq, rp});
    this.say('Message ' + this.seq + ' queued. The app made a send-once right to a fresh reply port and the kernel put it in the message.');
    if (!this.up) this.start('That was the first message for a service that is not running');
  }
  receive() { if (!this.up) return this.say('The service is not running. launchd is holding its port.', true); if (this.got) return this.say('The service is still working on message ' + this.got.n + '. Send its reply first.', true); const m = this.svc.q.shift(); if (!m) return this.say('The queue is empty, so the service’s thread sleeps in mach_msg using no CPU.'); this.got = m; const e = this.nameIn('server', m.rp, 'O'), late = this.waiting; if (late) { this.svc.q.push(late); this.waiting = null; } return this.say('The service took message ' + m.n + '. The kernel gave it the send-once right under its own name, ' + e.name + '. The app’s name for the same port is different.' + (late ? ' That made room, so message ' + late.n + ' went in and its sender runs again.' : '')); }
  answer() { if (!this.got) return this.say('The service has no request to answer.', true); const m = this.got; this.got = null; this.drop('server', this.has('server', m.rp, 'O')); const r = this.has('app', m.rp, 'R'); if (r) this.drop('app', r); return this.say('Reply ' + m.n + ' delivered. The send-once right was used up, so the service cannot message that port again.'); }
  crash() {
    if (!this.up) return this.say('The service is not running.', true);
    const m = this.got; this.up = false; this.got = null; this.t.server = this.t.server.filter(x => x.port === this.boot); this.svc.recv = 'launchd'; this.nameIn('launchd', this.svc, 'R');
    if (m) this.drop('app', this.has('app', m.rp, 'R'));
    this.say('The service crashed. Its receive right went back to launchd, so the app’s send right still works.' + (m ? ' Request ' + m.n + ', which it was working on, gets an error instead of a reply.' : ''), true);
    if (this.svc.q.length) this.start('Messages were still waiting in the queue');
  }
  start(why) { this.up = true; this.pid++; this.svc.recv = 'server'; this.drop('launchd', this.has('launchd', this.svc, 'R')); this.nameIn('server', this.svc, 'R'); this.say(why + ', so launchd started the service (pid ' + this.pid + ') and it checked in. The receive right moved to the service and no queued message was lost.'); }
}

/* ---------- Display pipeline ---------- */
function frames(hz, app, srv, gpu, n = 10) {
  const T = 1000 / hz, out = []; let main = 0, server = 0, gfree = 0, last = null, eps = 1e-6;
  for (let i = 0; i < n; i++) {
    const s = Math.ceil(main / T - eps) * T, e = s + app, k = Math.ceil(e / T - eps) * T, ss = Math.max(k, server), se = ss + srv, gs = Math.max(se, gfree), ge = gs + gpu, d = Math.ceil(ge / T - eps) * T;
    const shown = last === null ? d : Math.max(d, last + T);
    out.push({i, s, e, ss, se, gs, ge, d: shown, hitch: last === null || shown - last - T < 1e-6 ? 0 : shown - last - T}); last = shown; server = se; gfree = ge; main = Math.max(e, s + T);
  } return {T, frames: out, fps: (n - 1) * 1000 / (last - out[0].d), hitch: out.reduce((a, f) => a + f.hitch, 0), latency: out[n - 1].d - out[n - 1].s};
}

/* ---------- Security decisions ---------- */
function launch(o) { // o: sig apple|store|devid|adhoc|none|broken, quar, notar, malware, allow
  const r = [], add = (gate, ok, why) => { r.push({gate, ok, why}); return ok; };
  const q = o.quar;
  if (!add('Quarantine check', null, q ? 'The download is tagged com.apple.quarantine, so Gatekeeper gives it a full first-launch check.' : 'No quarantine tag. It was built here, installed by the App Store, or copied by a tool that does not tag files.')) {}
  if (o.sig !== 'apple' && o.malware && !add('XProtect', false, 'The code matches a known-malware signature. macOS blocks it and offers to move it to the Trash.')) return {ok: false, r};
  if (o.sig !== 'apple') add('XProtect', true, 'No known-malware signature matched.');
  if (q) {
    if (o.sig === 'broken') { add('Gatekeeper', false, 'The seal does not match the contents. macOS says the app is damaged and can’t be opened.'); return {ok: false, r}; }
    if (o.sig === 'apple' || o.sig === 'store') add('Gatekeeper', true, 'Signed by Apple or the App Store.');
    else if (o.sig === 'devid' && o.notar) add('Gatekeeper', true, 'Developer ID signature and a valid notarization ticket. You are asked once to confirm opening a downloaded app.');
    else if (o.allow && o.sig !== 'none') add('Gatekeeper', true, 'Not notarized, but you chose Open Anyway in System Settings, Privacy & Security.');
    else { add('Gatekeeper', false, o.sig === 'devid' ? 'Signed by a known developer but not notarized, so Apple could not check it for malware.' : 'No identified developer, so macOS refuses to open it.'); return {ok: false, r}; }
  } else add('Gatekeeper', true, 'Without a quarantine tag there is no first-open approval prompt.');
  if (o.sig === 'none') { add('Kernel code signing', false, 'Apple silicon never runs native code with no signature. The kernel kills the process at exec.'); return {ok: false, r}; }
  if (o.sig === 'broken') { add('Kernel code signing', false, 'A page of changed code does not match its hash in the signed code directory. The kernel kills the process.'); return {ok: false, r}; }
  add('Kernel code signing', true, o.sig === 'apple' ? 'It is part of macOS, so its hash is in the trust cache and no daemon is asked.' : o.sig === 'adhoc' ? 'An ad-hoc signature has no identity but does seal the code, which is enough to run locally.' : 'AMFI in the kernel asks amfid to validate the signature. Each code page is then hashed as it is mapped.');
  return {ok: true, r};
}
const ACTS = {docs: 'Read a file in your Documents folder', sys: 'Change a file in /System', cam: 'Turn on the camera', mem: 'Read Finder’s memory', home: 'Read another user’s Documents folder', screen: 'Record the screen'};
function access(o) { // act, sandbox, entitled, consent, root, sip
  const r = [], add = (gate, ok, why) => { r.push({gate, ok, why}); return ok; }, done = () => ({ok: r.every(x => x.ok !== false), r});
  const file = ['docs', 'sys', 'home'].includes(o.act);
  if (o.sandbox && o.act !== 'screen' && !(o.act === 'cam' && o.entitled)) { add('App Sandbox', false, {docs: 'It is outside the app’s container. The usual folder entitlements cover Downloads, Pictures, Music and Movies, not Documents. The Open panel could still hand it one file you pick.', cam: 'A sandboxed app needs the camera entitlement before it can even ask.'}[o.act] || 'The app’s sandbox profile has no rule that allows this.'); return done(); }
  add('App Sandbox', true, o.sandbox ? (o.act === 'screen' ? 'The sandbox leaves this decision to the privacy check.' : 'The app holds the camera entitlement, so it may ask. Later gates still apply.') : 'This app is not sandboxed, so this gate does not apply.');
  if (o.act === 'sys') {
    if (!add('System Integrity Protection', !o.sip, o.sip ? '/System is restricted. Even root is refused.' : 'SIP is off, so the kernel does not refuse at this gate.')) return done();
    add('Signed system volume', false, 'The running system is a sealed, read-only snapshot. There is nothing here that can be written to.'); return done();
  }
  if (o.act === 'mem') {
    if (!add('System Integrity Protection', !o.sip, o.sip ? 'Finder is an Apple platform binary. task_for_pid on it is refused, even for root.' : 'SIP is off, so Apple processes can be inspected.')) return done();
    add('Task port policy', !!o.root, o.root ? 'Root is allowed to take the task port.' : 'taskgated refuses: an ordinary app has no debugging right.'); return done();
  }
  if (file) { const ok = o.act === 'docs' || o.root; if (!add('File permissions', ok, o.act === 'docs' ? 'You own the file, and the app runs as you.' : ok ? 'Root bypasses ordinary Unix permissions.' : 'The folder’s mode bits give other users no access.')) return done(); }
  add('Privacy consent (TCC)', !!o.consent, o.consent ? 'tccd finds a stored “allow” for this app and this service.' : o.act === 'screen' ? 'No consent stored. You have to switch it on yourself in System Settings.' : o.act === 'home' ? 'The app has no Full Disk Access. macOS does not ask for this one: you have to add the app yourself in System Settings.' : 'tccd finds no consent. You would be asked, and the answer here is “Don’t Allow”.'); return done();
}

root.Sim = {QOS, TS, RANK, TICK, KEEP, Sched, VM, APFS, IPC, RIGHT, frames, launch, access, ACTS};
})(typeof window === 'undefined' ? globalThis : window);
