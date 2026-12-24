/* The picture on the Mac's screen, drawn from the one World every view shares. Three see-through sheets (desktop, windows, Dock) that the 3D page floats apart. */
(function () {
'use strict';
const W = 1280, H = 832, UI = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, system-ui, sans-serif';
const DOCK = ['finder', 'safari', 'messages', 'music', 'videocall', 'calendar', 'terminal', 'textedit', 'photos'];
const ASK = {videocall: ['videocall', '“Video Call” would like to', 'access the camera.', 'Don’t Allow', 'Allow'], download: ['download', '“Paint” was downloaded from the', 'internet. Open it?', 'Cancel', 'Open'], crash: ['textedit', 'TextEdit quit unexpectedly.', '', 'Ignore', 'Reopen'], memory: ['', 'Your system has run out of', 'application memory.', '', 'Force Quit…']};
window.createScreen = function (scale, reduced, changed) {
  const sheet = () => { const c = document.createElement('canvas'); c.width = W * scale; c.height = H * scale; const g = c.getContext('2d'); g.scale(scale, scale); return {c, g}; };
  const L = {desk: sheet(), win: sheet(), dock: sheet()}, img = {}; let g = L.desk.g, now = 'desk', hits = [], spots = {}, was = {}, world = null;
  for (const k in APPICONS) { const i = new Image(); i.onload = () => { img[k] = i; was = {}; if (world) draw(world); }; i.src = 'data:image/svg+xml,' + encodeURIComponent(APPICONS[k]); }
  const on = k => { now = k; g = L[k].g; g.clearRect(0, 0, W, H); };
  const T = (s, x, y, size, color = '#1d1f24', weight = 500, align = 'left') => { g.font = `${weight} ${size}px ${UI}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y); return g.measureText(s).width; };
  const R = (x, y, a, b, r, color) => { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, a, b, r); g.fill(); };
  const ring = (x, y, a, b, r, color, w = 4) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.roundRect(x, y, a, b, r); g.stroke(); };
  const pic = (k, x, y, s) => img[k] ? g.drawImage(img[k], x, y, s, s) : R(x, y, s, s, s * .24, '#8b94a3');
  const lift = (blur, f) => { g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = blur * scale; g.shadowOffsetY = 14 * scale; f(); g.restore(); };
  const spot = (id, x, y) => { spots[id] = {x, y, on: now}; };
  function desk(w, sh, files) {
    on('desk'); const f = g.createLinearGradient(1280, 0, 200, 832); f.addColorStop(0, '#35d6ff'); f.addColorStop(.32, '#4a6bff'); f.addColorStop(.68, '#5a2fd0'); f.addColorStop(1, '#1b1160');
    if (sh.lid || sh.dark || w.power !== 'on') {
      g.fillStyle = '#050608'; g.fillRect(0, 0, W, H);
      if (sh.dark) T('Waking up', 640, 416, 40, '#8b94a3', 600, 'center');
      else if (w.power === 'boot') { const k = Math.max(.08, Math.min(1, ((sh.n || 9) - 5) / 7)); T('Starting up', 640, 370, 48, '#fff', 600, 'center'); R(440, 440, 400, 12, 6, '#33363d'); R(440, 440, 400 * k, 12, 6, '#fff'); }
      return;
    }
    g.fillStyle = f; g.fillRect(0, 0, W, H);
    [['rgba(255,255,255,.13)', 450], ['rgba(255,255,255,.12)', 560], ['rgba(6,32,107,.38)', 680]].forEach(([c, y], i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(290, y - 150 + i * 10, 520, y + 150, 800, y - 10); g.bezierCurveTo(960, y - 90, 1150, y - 80, 1280, y - 40); g.lineTo(1280, 832); g.lineTo(0, 832); g.fill(); });
    if (!w.loggedIn || w.locked) return;
    const front = w.windows.at(-1), name = front === 'spotlight' || !front ? 'Finder' : APPNAMES[front] || 'Finder';
    R(0, 0, W, 38, 0, 'rgba(255,255,255,.84)'); let x = 28; for (const [i, s] of [name, 'File', 'Edit', 'View', 'Window', 'Help'].entries()) x += T(s, x, 20, 20, '#14161a', i ? 500 : 800) + 24;
    T('9:41 AM', 1254, 20, 20, '#14161a', 500, 'right');
    if (w.cam) { R(1106, 5, 48, 28, 14, '#1fae4b'); R(1115, 12, 19, 14, 4, '#fff'); g.beginPath(); g.moveTo(1137, 19); g.lineTo(1147, 12); g.lineTo(1147, 26); g.fill(); }
    files.slice(0, 4).forEach((n, i) => { const y = 74 + i * 124; if (sh.glowFile === n) { R(1106, y - 14, 148, 126, 16, 'rgba(255,255,255,.3)'); ring(1106, y - 14, 148, 126, 16, '#00b8f0'); spot('file', 1186, y + 40); } R(1149, y, 62, 76, 7, '#fff'); for (let k = 0; k < 4; k++) R(1160, y + 16 + k * 13, k === 3 ? 24 : 40, 5, 2, '#b9c0cc'); T(n, 1180, y + 92, 19, '#fff', 700, 'center'); });
    if (sh.icon) { const y = 74 + Math.min(4, files.length) * 124; if (sh.click) R(1112, y - 12, 136, 126, 16, 'rgba(255,255,255,.35)'); pic('download', 1144, y, 72); T('Paint', 1180, y + 92, 20, '#fff', 700, 'center'); spot('icon', 1190, y + 40); }
  }
  function wins(w, sh, files, song, ph, move) {
    on('win'); if (sh.lid || sh.dark || w.power !== 'on') return;
    if (!w.loggedIn || w.locked) { R(550, 250, 180, 180, 90, 'rgba(255,255,255,.92)'); g.fillStyle = '#7c93b8'; g.beginPath(); g.arc(640, 318, 34, 0, 7); g.fill(); g.beginPath(); g.ellipse(640, 412, 62, 44, 0, Math.PI, 0); g.fill(); R(470, 470, 340, 66, 33, 'rgba(255,255,255,.95)'); if (sh.pass) for (let i = 0; i < 7; i++) R(540 + i * 29, 494, 18, 18, 9, '#14161a'); else T(w.locked || w.show ? 'Enter password' : 'Log in', 640, 504, 30, '#3d4149', 600, 'center'); return; }
    const list = w.windows.slice(-4), n = list.length;
    list.forEach((id, i) => {
      const top = i === n - 1, x = 240 - (n - 1) * 55 + i * 70, y = 104 - (n - 1) * 18 + i * 46, ww = 760, h = 500, bx = x + 44, by = y + 112;
      if (id === 'spotlight') { const res = !sh.wait, q = sh.query ?? 'notes', hh = res ? 262 : 92; lift(40, () => R(270, 200, 740, hh, 30, 'rgba(250,251,253,.98)')); g.strokeStyle = '#5b6270'; g.lineWidth = 5; g.beginPath(); g.arc(318, 242, 14, 0, 7); g.moveTo(329, 253); g.lineTo(340, 264); g.stroke(); const tw = q ? T(q, 364, 247, 42) : 0; if (!q) T('Search', 370, 247, 42, '#9aa1ad'); R(368 + tw, 224, 4, 46, 2, '#2f7cf6'); if (res) ['Notes.txt', 'Report.pages'].forEach((s, k) => { if (!k) R(288, 292, 704, 72, 14, '#2f7cf6'); T(s, 318, 329 + k * 76, 34, k ? '#1d1f24' : '#fff', 600); }); return; }
      const dark = id === 'terminal'; lift(34, () => R(x, y, ww, h, 20, dark ? '#16181d' : '#fff'));
      const bar = g.createLinearGradient(0, y, 0, y + 56); bar.addColorStop(0, dark ? '#3a3e47' : '#f8f8f9'); bar.addColorStop(1, dark ? '#2d3038' : '#e4e5e9'); g.fillStyle = bar; g.beginPath(); g.roundRect(x, y, ww, 56, [20, 20, 0, 0]); g.fill();
      ['#ff5f57', '#febc2e', '#28c840'].forEach((c, k) => R(x + 22 + k * 32, y + 18, 20, 20, 10, top ? c : '#c6cad1'));
      const title = id === 'textedit' ? (files.includes('Notes.txt') && w.trip !== 'copy' && w.trip !== 'key' ? 'Notes.txt' : 'Untitled') : APPNAMES[id] || id;
      T(title + (w.hung === id ? ' (not responding)' : ''), x + ww / 2, y + 29, 24, dark ? '#fff' : '#33363d', 700, 'center');
      if (id === 'textedit') {
        const s = w.typed.slice(-14); g.font = `500 76px ${UI}`; const tw = g.measureText(s).width; if (sh.sel) R(bx - 6, by - 26, tw + 12, 92, 8, '#a9cdff');
        if (sh.glow && top && s) { const kw = g.measureText(s.slice(-1)).width; R(bx + tw - kw - 6, by - 28, kw + 14, 96, 12, '#b6ecff'); }
        T(s, bx, by + 22, 76); if (!sh.sel) R(bx + tw + 8, by - 18, 5, 76, 2, '#2f7cf6'); if (sh.stuck) { g.fillStyle = 'rgba(160,166,176,.6)'; g.beginPath(); g.roundRect(x, y + 56, ww, h - 56, [0, 0, 20, 20]); g.fill(); }
      } else if (id === 'safari') {
        const web = w.find('webcontent') && (sh.load || w.page), hot = sh.focus || (sh.load && sh.ptr), aw = ww - 88; R(bx, by - 30, aw, 58, 14, '#eef0f4'); if (hot) ring(bx, by - 30, aw, 58, 14, '#2f7cf6'); spot('field', bx + 330, by + 2);
        if (sh.paste && sh.glow) { g.font = `500 34px ${UI}`; R(bx + 14, by - 22, g.measureText(w.typed).width + 16, 44, 8, '#b6ecff'); }
        const str = sh.paste ? w.typed : web ? 'example.com' : sh.focus ? '' : 'Search or enter website name', tw = T(str, bx + 22, by, sh.paste ? 34 : 30, sh.paste || web ? '#1d1f24' : '#6b7280'); if (sh.focus) R(bx + 26 + tw, by - 19, 4, 38, 2, '#2f7cf6');
        if (sh.load) { R(bx, by + 44, aw, 8, 4, '#e2e5ea'); R(bx, by + 44, aw * Math.min(1, sh.n / 13), 8, 4, '#2f7cf6'); T('Loading…', bx, by + 110, 40, '#6b7280', 600); }
        else if (web) { T('Example Domain', bx, by + 122, 62, '#14161a', 800); T('This domain is for use in examples.', bx, by + 198, 32, '#3d4149'); T('Learn more', bx, by + 258, 32, '#2458c9'); }
      } else if (id === 'music') {
        const c = g.createLinearGradient(bx, by, bx + 240, by + 240); c.addColorStop(0, '#8f6bff'); c.addColorStop(1, '#d81b60'); R(bx, by - 10, 250, 250, 22, c); T('♪', bx + 125, by + 122, 150, '#fff', 700, 'center');
        T(song ? 'Playing' : 'Not playing', bx + 290, by + 20, 46, '#14161a', 800); R(bx + 290, by + 76, 380, 12, 6, '#dde0e6'); if (song) R(bx + 290, by + 76, 60 + (move ? ph % 300 : 60), 12, 6, '#f0203f');
        R(bx + 290, by + 122, 100, 100, 50, '#14161a'); g.fillStyle = '#fff'; if (song) { g.fillRect(bx + 322, by + 150, 13, 44); g.fillRect(bx + 346, by + 150, 13, 44); for (let k = 0; k < 7; k++) { const v = 18 + 58 * Math.abs(Math.sin(ph * .7 + k * 1.3)); R(bx + 424 + k * 32, by + 172 - v / 2, 17, v, 8, '#f0203f'); } } else { g.beginPath(); g.moveTo(bx + 326, by + 147); g.lineTo(bx + 326, by + 197); g.lineTo(bx + 367, by + 172); g.fill(); } spot('play', bx + 345, by + 178);
      } else if (id === 'videocall') {
        const live = w.cam && !sh.wait, cx = x + ww / 2; R(bx, by - 34, ww - 88, 400, 16, '#22303c'); if (live) { g.save(); g.beginPath(); g.roundRect(bx, by - 34, ww - 88, 400, 16); g.clip(); g.fillStyle = '#33506a'; g.fillRect(bx, by - 34, ww - 88, 400); R(cx - 78, by + 20, 156, 176, 78, '#d9b08c'); g.fillStyle = '#4a3020'; g.beginPath(); g.ellipse(cx, by + 62, 84, 62, 0, Math.PI, 0); g.fill(); g.fillStyle = '#2f7cf6'; g.beginPath(); g.ellipse(cx, by + 372, 190, 160, 0, Math.PI, 0); g.fill(); g.restore(); }
        else { T(w.cam ? 'Starting…' : 'Camera off', cx, by + 90, 44, '#dfe5ec', 600, 'center'); R(cx - 52, by + 150, 104, 104, 52, w.cam ? '#1fae4b' : '#51606f'); R(cx - 28, by + 185, 36, 32, 8, '#fff'); g.beginPath(); g.moveTo(cx + 12, by + 201); g.lineTo(cx + 28, by + 188); g.lineTo(cx + 28, by + 214); g.fill(); } spot('cam', cx + 14, by + 214);
      } else if (id === 'terminal') {
        const k = sh.term || 4, pr = 'you@your-mac ~ % ', cur = (cx, cy) => R(cx, cy - 20, 18, 40, 2, '#b9f5cf'), tw = T(pr + (sh.term ? 'ls' : ''), bx, by, 38, '#b9f5cf'); if (k === 1 || !sh.term) cur(bx + tw + 6, by); else if (k === 2) cur(bx, by + 60); if (sh.term && k > 2) T(files.join('   ').slice(0, 42), bx, by + 60, 33, '#fff'); if (k === 3) cur(bx, by + 120); if (sh.term && k === 4) cur(bx + T(pr, bx, by + 120, 38, '#b9f5cf') + 2, by + 120);
      } else { R(bx, by - 20, ww - 88, 360, 14, '#f4f0fb'); [['#00b8f0', 130, 130, 90], ['#2f7cf6', 330, 200, 110], ['#e056c8', 520, 120, 74]].forEach(([c, a, b, r]) => { g.fillStyle = c; g.beginPath(); g.arc(bx + a, by + b, r, 0, 7); g.fill(); }); }
    });
    const ask = ASK[w.ask] || (sh.panel ? ['textedit', 'Save as: Notes.txt', 'Where: Desktop', 'Cancel', 'Save'] : null);
    if (ask) {
      const sx = w.ask === 'videocall' ? -20 : 0; g.save(); g.translate(sx, 0); // centred over the window that asks
      lift(46, () => R(320, 196, 640, 396, 34, '#f7f8fa')); if (ask[0]) pic(ask[0], 600, 218, 80); else { g.fillStyle = '#e056c8'; g.beginPath(); g.moveTo(640, 220); g.lineTo(684, 296); g.lineTo(596, 296); g.fill(); T('!', 640, 274, 44, '#14161a', 800, 'center'); }
      T(ask[1], 640, 350, 37, '#14161a', 700, 'center'); T(ask[2], 640, 400, 37, '#14161a', 700, 'center'); const three = w.ask === 'crash';
      if (three) [['Ignore', 350, 170], ['Report…', 535, 190]].forEach(([s, x, a]) => { R(x, 482, a, 76, 20, '#dfe2e8'); T(s, x + a / 2, 521, 31, '#14161a', 600, 'center'); }); else if (ask[3]) { R(370, 482, 260, 76, 20, '#dfe2e8'); T(ask[3], 500, 521, 33, '#14161a', 600, 'center'); }
      const yx = three ? 740 : ask[3] ? 650 : 510, yw = three ? 190 : 260; R(yx, 482, yw, 76, 20, '#2f7cf6'); T(ask[4], yx + yw / 2, 521, 33, '#fff', 600, 'center'); spot('yes', yx + 180 + sx, 528); g.restore();
    }
    if (sh.check && !w.ask) { lift(46, () => R(340, 280, 600, 190, 30, '#f7f8fa')); T('Checking “Paint”…', 640, 340, 40, '#14161a', 700, 'center'); R(400, 394, 480, 14, 7, '#dde0e6'); R(400 + (move ? (ph * 14) % 340 : 120), 394, 140, 14, 7, '#2f7cf6'); }
    if (sh.fq) { lift(46, () => R(600, 140, 500, 400, 24, '#f7f8fa')); T('Force Quit', 850, 178, 30, '#14161a', 700, 'center'); R(624, 210, 452, 222, 12, '#fff'); ring(624, 210, 452, 222, 12, '#d5d8de', 2); (w.find('safari') ? ['safari', 'finder'] : ['finder']).forEach((id, i) => { if (id === 'safari') R(630, 216, 440, 70, 10, '#dbe8ff'); pic(id, 642, 228 + i * 74, 46); T(APPNAMES[id], 704, 252 + i * 74, 30, '#14161a', 600); if (id === 'safari') T('not responding', 812, 252, 26, '#c4122f', 600); }); R(836, 454, 240, 64, 18, w.find('safari') ? '#2f7cf6' : '#b9c0cc'); T('Force Quit', 956, 487, 30, '#fff', 600, 'center'); spot('fq', 1000, 494); }
    if (w.hung) { const c = ['#ff5f57', '#febc2e', '#28c840', '#2f7cf6', '#7a45d8', '#e5305c'], cx = sh.fq ? 400 : 620; c.forEach((k, i) => { const r = ph * .35 + i * Math.PI / 3; g.fillStyle = k; g.beginPath(); g.moveTo(cx, 420); g.arc(cx, 420, 46, r, r + Math.PI / 3); g.fill(); }); }
  }
  function dock(w, sh, ph, move) {
    on('dock'); if (sh.lid || sh.dark || w.power !== 'on' || !w.loggedIn || w.locked || !w.find('dock')) return;
    const list = [...DOCK, ...(sh.bounce === 'download' || w.find('download') ? ['download'] : [])], s = 92, x0 = 640 - list.length * s / 2; g.save(); g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 24 * scale; g.shadowOffsetY = 8 * scale; R(x0 - 12, 712, list.length * s + 24, 102, 28, 'rgba(226,234,247,.86)'); g.restore(); ring(x0 - 12, 712, list.length * s + 24, 102, 28, 'rgba(255,255,255,.9)', 2);
    list.forEach((id, i) => { const x = x0 + i * s, up = sh.bounce === id ? (move ? Math.abs(Math.sin(ph * .42)) * 58 : 34) : 0; pic(id, x + 8, 720 - up, 76); if (sh.press === id) R(x + 8, 720, 76, 76, 18, 'rgba(0,0,0,.45)'); if ((w.find(id) || id === 'finder') && sh.bounce !== id) R(x + 42, 800, 8, 8, 4, '#14161a'); spot('dock:' + id, x + 52, 762); hits.push({x, y: 706, w: s, h: 116, app: id}); });
  }
  function pointer(sh, ask) {
    const at = spots[sh.ptr]; if (!at) return; g = L[at.on].g; now = at.on;
    if (sh.click) { ring(at.x - 40, at.y - 40, 80, 80, 40, '#00b8f0', 7); ring(at.x - 60, at.y - 60, 120, 120, 60, 'rgba(0,184,240,.45)', 5); }
    g.save(); g.translate(at.x, at.y); g.scale(2, 2); g.beginPath(); [[0, 0], [0, 26], [6.5, 20.5], [11, 30], [15.5, 28], [11, 18.8], [19, 18.5]].forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.fillStyle = '#0a0b0d'; g.strokeStyle = '#fff'; g.lineWidth = 2.2; g.lineJoin = 'round'; g.fill(); g.stroke(); g.restore();
  }
  function draw(w) {
    world = w; const sh = w.show || {}, files = Object.keys(w.fs.live.files).filter(f => f !== sh.hide), song = [...w.sched.threads.values()].some(t => t.name === 'Music audio') && !sh.wait;
    const move = !reduced && !!w.show && (sh.bounce || sh.check || w.hung || (song && w.windows.at(-1) === 'music')), ph = move ? Math.floor(performance.now() / 110) : 0;
    const base = JSON.stringify([w.power, w.loggedIn, w.windows, w.typed, song, !!w.find('dock'), !!w.find('webcontent'), !!w.find('download'), !!w.find('safari'), w.page, w.locked, w.ask, w.hung, w.cam, files, w.trip, {...sh, n: sh.load || w.power === 'boot' ? sh.n : 0, cap: 0}]), full = base + ph, same = was.base === base;
    if (was.full === full) return false; was = {base, full};
    if (!same) { spots = {}; desk(w, sh, files); } hits = []; wins(w, sh, files, song, ph, move); dock(w, sh, ph, move); pointer(sh); changed(same ? ['win', 'dock'] : ['desk', 'win', 'dock'], move); return true;
  }
  return {L, W, H, draw, hit: (u, v) => hits.find(b => u * W >= b.x && u * W <= b.x + b.w && v * H >= b.y && v * H <= b.y + b.h)?.app};
};
})();
