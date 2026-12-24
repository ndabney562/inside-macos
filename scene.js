/* The 3D Mac. It only draws: every number it shows comes from the World (world.js) through Stage.sync(). */
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const {PARTS, PART} = DATA, V = (x, y, z) => new THREE.Vector3(x, y, z);
const W = 11, D = 8.2;                                    // every layer is this wide and deep
const TINT = {app: '#2467e8', fw: '#7a45d8', svc: '#00a19b', krn: '#e5305c', hw: '#38434a'};
const HOT = '#ff6a00', FONT = '-apple-system, "SF Pro Text", "Helvetica Neue", Arial, sans-serif';
const QC = {RT: '#d81e5b', FIX: '#7a2f8f', FG: '#f26a00', IN: '#d9a400', DF: '#0089a8', UT: '#6f4fc0', BG: '#7b888d'};
const HUES = ['#2467e8', '#d99000', '#7a45d8', '#1f9254', '#d8437a', '#6d7a81'];
const APPC = {textedit: '#f0a020', safari: '#1d8fe8', webcontent: '#5a78d8', webnet: '#3a5bc4', music: '#f03e5e', videocall: '#c0392b', terminal: '#22282c', zsh: '#3a444a', download: '#19a463', finder: '#2aa0f0', dock: '#8a5be0', spotlight: '#68757c'};
const Y = {hw: .5, krn: 3.1, svc: 5.7, fw: 7.9, app: 10.1, mac: 13.7};   // heights when lifted apart
const ORDER = ['hw', 'krn', 'svc', 'fw', 'app'];
const S = .215;                                           // scale of the working models on the kernel layer

function create(canvas, tagBox, on) {
  let gl;
  try { gl = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true, powerPreference: 'high-performance'}); } catch (e) { return null; }
  gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  gl.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .5, 400);
  const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), .03).texture; pm.dispose();
  const sun = new THREE.DirectionalLight('#ffffff', 1.6); sun.position.set(-6, 24, 14); scene.add(sun);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = new THREE.Group(); scene.add(root);
  const maxAniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
  let dark = false;

  /* ---------- small helpers ---------- */
  const tex = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; return {c, t, g: c.getContext('2d')}; };
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({color, roughness: .32, metalness: 0, ...o});
  const box = (w, h, d, r = .08) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const flat = (w, d) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);
  const put = (p, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); p.add(m); return m; };
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), C = new THREE.Color();
  class Inst {                                            // many boxes or discs in one draw
    constructor(parent, geo, n, o) { this.m = new THREE.InstancedMesh(geo, std('#ffffff', o), n); this.m.frustumCulled = false; this.n = n; this.i = 0; parent.add(this.m); this.m.setColorAt(0, C); }
    start() { this.i = 0; return this; }
    add(x, y, z, sx, sy, sz, color) { if (this.i >= this.n) return; M4.compose(V(x, y, z), Q, V(sx, sy, sz)); this.m.setMatrixAt(this.i, M4); this.m.setColorAt(this.i++, C.set(color)); }
    done() { this.m.count = this.i; this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true; }
  }
  const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), soft = box(1, 1, 1, .1).translate(0, .5, 0), disc = new THREE.CylinderGeometry(.5, .5, 1, 28).translate(0, .5, 0);

  /* one sheet with all the icons */
  const ids = PARTS.map(p => p.id), ROWS = Math.ceil(ids.length / 8), atlas = tex(1024, ROWS * 128);
  ids.forEach((id, i) => { const g = atlas.g; g.save(); g.translate((i % 8) * 128 + 16, (i >> 3) * 128 + 16); g.scale(4, 4); g.lineWidth = 2; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.stroke(new Path2D(ICONS[id])); g.restore(); });
  const iconGeo = (id, s) => { const i = ids.indexOf(id), g = flat(s, s), uv = g.attributes.uv, u = (i % 8) / 8, v = 1 - (i >> 3) / ROWS; for (let k = 0; k < 4; k++) uv.setXY(k, u + uv.getX(k) / 8, v - (1 - uv.getY(k)) / ROWS); return g; };

  /* ---------- layers and parts ---------- */
  const layers = {}, parts = {}, picks = [];
  const mats = o => { const s = new Set(); o.traverse(m => { if (m.material) s.add(m.material); }); return [...s].map(m => ({m, base: m.opacity, t: m.transparent, dw: m.depthWrite})); };
  const SPOT = {};                                        // where each part stands on its layer
  const grid = (list, cols, rows, dz = 0) => list.forEach((id, i) => { SPOT[id] = [(i % cols + .5) * W / cols - W / 2, (Math.floor(i / cols) + .5) * D / rows - D / 2 + dz]; });
  const of = l => PARTS.filter(p => p.layer === l).map(p => p.id);
  grid(of('app'), 4, 3, -.2); grid(of('fw'), 4, 2, -.2); grid(of('svc'), 4, 6, -.14);
  grid(['bsd', 'vfs', 'net', 'iokit', 'sched', 'vm', 'apfs', 'mach', 'hid', 'mac', 'drivers', 'devdrv'], 4, 3, -.15);
  Object.assign(SPOT, {cpu: [-1.55, -.75], gpu: [1.05, -.75], sep: [-2.05, 1.2], bootrom: [0, 1.2], mem: [3.75, -.75], ssd: [-4.2, -.9], wifi: [4.5, -3.05], audio: [4.1, 2.55], iboot: [-4.2, 2.6]});
  const labelAt = {app: .98, fw: .98, svc: .45, krn: 1.1, hw: .7};
  const padMat = std('#fff5f7');
  const WORKING = new Set(['sched', 'vm', 'apfs', 'mach', 'mac', 'drivers']);

  const puck = new THREE.LatheGeometry([[0, 0], [.36, 0], [.4, .04], [.4, .2], [.36, .25], [0, .25]].map(p => new THREE.Vector2(...p)), 36);
  const cores = [], gpuCells = [];
  function model(id, layer, g) {
    const icon = (s, y, color, x = 0, z = 0) => put(g, iconGeo(id, s), new THREE.MeshBasicMaterial({map: atlas.t, color, transparent: true, depthWrite: false, toneMapped: false}), x, y + .012, z);
    if (layer === 'app') { put(g, box(1.5, .34, 1.5, .16), std(APPC[id]), 0, .17); icon(1.25, .34, '#ffffff'); return .5; }
    if (layer === 'fw') { [0, 1, 2].forEach(i => put(g, box(1.9, .13, 1.45, .06), std(['#5a2bb4', '#8f62e6', '#f4effd'][i]), (1 - i) * .1, .08 + i * .19, (1 - i) * -.1)); icon(1.2, .54, '#5a2bb4', -.1, .1); return .7; }
    if (layer === 'svc') { put(g, puck, std('#f7fbfb', {roughness: .22})); icon(.62, .25, '#006f6b'); return .38; }
    if (layer === 'krn') {
      if (WORKING.has(id)) { put(g, box(2.4, .12, 2, .06), padMat, 0, .06); return 1; }
      put(g, box(1.7, .5, 1.5, .1), std('#c91d48'), 0, .25); put(g, box(1.3, .08, 1.1, .04), std('#e5305c'), 0, .52); icon(1, .56, '#ffffff'); return .7;
    }
    const chip = (w, d, x = 0, z = 0, c = '#15191c', h = .22) => put(g, box(w, h, d, .05), std(c, {roughness: .45}), x, h / 2, z);
    if (id === 'cpu') { chip(2.3, 1.9, 0, 0, '#20272b', .3); for (let i = 0; i < 8; i++) { const m = std('#46535a', {roughness: .4}), e = i > 3; cores.push(m); put(g, box(.46, .12, e ? .46 : .82, .04), m, -.79 + (i % 4) * .53, .36, e ? .52 : -.38); } return .6; }
    if (id === 'gpu') { chip(2.3, 1.9, 0, 0, '#20272b', .3); for (let i = 0; i < 20; i++) { const m = std('#46535a', {roughness: .4}); gpuCells.push(m); put(g, box(.36, .1, .36, .03), m, -.88 + (i % 5) * .44, .35, -.66 + Math.floor(i / 5) * .44); } return .6; }
    if (id === 'mem') { chip(1.1, 1.05, 0, -.6); chip(1.1, 1.05, 0, .6); icon(.8, .22, '#aebac0', 0, -.6); icon(.8, .22, '#aebac0', 0, .6); return .5; }
    if (id === 'ssd') { chip(1.5, 1.2, 0, -.65); chip(1.5, 1.2, 0, .65); icon(.9, .22, '#aebac0', 0, -.65); icon(.9, .22, '#aebac0', 0, .65); return .5; }
    if (id === 'audio') { const c = put(g, new THREE.CylinderGeometry(.62, .68, .3, 40), std('#1a1f22'), -.65, .15); c.name = 'speaker'; put(g, new THREE.SphereGeometry(.42, 28, 14, 0, 7, 0, 1.2), std('#515d63'), -.65, .02); put(g, box(.95, .3, .95, .1), std('#1a1f22'), .75, .15); put(g, new THREE.SphereGeometry(.36, 28, 16, 0, 7, 0, 1.4), std('#0b2a4a', {roughness: .05, metalness: .3}), .75, .2); return .6; }
    if (id === 'wifi') { put(g, box(1.4, .2, 1, .04), std('#b9c2c6', {metalness: .8, roughness: .35}), 0, .1); icon(.8, .2, '#1b2225'); return .5; }
    const s = {sep: 1.15, bootrom: .95, iboot: 1.2}[id]; put(g, box(s, .26, s * .85, .05), std({sep: '#0f6d63', bootrom: '#8b6a12', iboot: '#2b4a78'}[id]), 0, .13); icon(s * .7, .26, '#ffffff'); return .5;
  }

  const shade = tex(128, 128); { const s = shade.g.createRadialGradient(64, 64, 18, 64, 64, 64); s.addColorStop(0, 'rgba(0,0,0,.5)'); s.addColorStop(1, 'rgba(0,0,0,0)'); shade.g.fillStyle = s; shade.g.fillRect(0, 0, 128, 128); }
  function slab(layer) {
    const L = layers[layer] = {id: layer, g: new THREE.Group(), y: Y[layer], ty: Y[layer], fade: 1, tf: 1, flash: 0, parts: []};
    const hw = layer === 'hw', base = new THREE.Color(TINT[layer]), i = ORDER.indexOf(layer);
    const plate = put(L.g, box(W, .14, D, .07), hw ? std('#1e5a4a', {roughness: .55}) : new THREE.MeshPhysicalMaterial({color: base, roughness: .08, clearcoat: 1, transparent: true, opacity: .3, depthWrite: false}), 0, -.08);
    L.plate = plate; plate.renderOrder = i * 4; plate.userData.layer = layer; picks.push(plate);
    if (!hw) {                                            // the bright edge of a sheet of coloured acrylic
      const sh = new THREE.Shape(), hole = new THREE.Path(), rr = (s, w, d, r) => { s.moveTo(-w + r, -d); s.lineTo(w - r, -d); s.quadraticCurveTo(w, -d, w, -d + r); s.lineTo(w, d - r); s.quadraticCurveTo(w, d, w - r, d); s.lineTo(-w + r, d); s.quadraticCurveTo(-w, d, -w, d - r); s.lineTo(-w, -d + r); s.quadraticCurveTo(-w, -d, -w + r, -d); };
      rr(sh, W / 2 + .05, D / 2 + .05, .35); rr(hole, W / 2 - .06, D / 2 - .06, .28); sh.holes.push(hole);
      L.rim = put(L.g, new THREE.ExtrudeGeometry(sh, {depth: .26, bevelEnabled: false, curveSegments: 6}).rotateX(-Math.PI / 2), std(base, {roughness: .15, transparent: true, opacity: .92, emissive: base, emissiveIntensity: .25}), 0, -.2); L.rim.renderOrder = i * 4 + 1;
    }
    L.print = tex(1408, 1050); L.sheet = put(L.g, flat(W, D), new THREE.MeshBasicMaterial({map: L.print.t, transparent: true, depthWrite: false, toneMapped: false}), 0, .004); L.sheet.renderOrder = i * 4 + 2;
    L.mats = mats(L.g);
    if (hw) put(L.g, box(5.6, .1, 4.6, .05), std('#b8c0c3', {metalness: .7, roughness: .4}), -.25, .05, -.1);
    if (hw) L.mats = mats(L.g);
    for (const id of of(layer)) if (SPOT[id]) {
      const g = new THREE.Group(), [x, z] = SPOT[id], p = parts[id] = {id, layer, g, x, z, lift: 0, tl: 0, fade: 1, tf: 1, live: 1, hot: 0};
      g.position.set(x, hw && ['cpu', 'gpu', 'sep', 'bootrom'].includes(id) ? .1 : .01, z); p.y0 = g.position.y; p.top = model(id, layer, g); if (!hw) { const r = {app: 2.3, fw: 2.7, svc: 1.3, krn: 3}[layer]; put(g, flat(r, r), new THREE.MeshBasicMaterial({map: shade.t, transparent: true, opacity: .8, depthWrite: false}), 0, .002); } L.g.add(g); L.parts.push(p);
      g.traverse(m => { if (m.isMesh) { m.userData.part = id; picks.push(m); m.renderOrder = i * 4 + 3; } });
    }
    root.add(L.g); return L;
  }
  ORDER.forEach(slab);

  /* names, soft shadows and circuit traces, printed on each layer */
  function print(L) {
    const {g, c, t} = L.print, k = c.width / W, hw = L.id === 'hw', px = x => (x + W / 2) * k, pz = z => (z + D / 2) * k;
    g.clearRect(0, 0, c.width, c.height);
    if (hw) { g.strokeStyle = '#3f8f76'; g.lineWidth = 3; for (let i = 0; i < 46; i++) { const x = (i * 97) % c.width, y = (i * 211) % c.height, a = 40 + (i * 53) % 190; g.beginPath(); g.moveTo(x, y); g.lineTo(x + a, y); g.lineTo(x + a + 40, y + (i % 2 ? 40 : -40)); g.lineTo(x + a + 40 + a / 2, y + (i % 2 ? 40 : -40)); g.stroke(); g.beginPath(); g.arc(x, y, 6, 0, 7); g.stroke(); } }
    for (const p of L.parts) {
      const x = px(p.x), y = pz(p.z);
      const max = {app: 2.6, fw: 2.6, svc: 2.45, krn: 2.6, hw: 2.2}[L.id] * k; let size = {app: .36, fw: .36, svc: .3, krn: .34, hw: .3}[L.id] * k;
      const name = {drivers: 'GPU and display drivers', input: ''}[p.id] ?? PART[p.id].name, dz = {cpu: 1.2, gpu: 1.2, mem: 1.45, ssd: 1.6, sep: .72, bootrom: .72, wifi: .75, audio: .95, iboot: .8}[p.id] ?? labelAt[L.id];
      g.font = `600 ${size}px ${FONT}`; const wide = g.measureText(name).width; if (wide > max) { size *= max / wide; g.font = `600 ${size}px ${FONT}`; }
      g.textAlign = 'center'; g.textBaseline = 'top'; g.fillStyle = hw ? '#ffffff' : dark ? '#ffffff' : '#0d1418';
      if (hw && ['cpu', 'gpu', 'sep', 'bootrom'].includes(p.id)) continue;     // these stand on the chip package, labelled below
      g.fillText(name, x, y + dz * k);
    }
    t.needsUpdate = true;
  }
  const pkg = tex(1024, 840); { const m = put(layers.hw.g, flat(5.5, 4.5), new THREE.MeshBasicMaterial({map: pkg.t, transparent: true, depthWrite: false, toneMapped: false}), -.25, .106, -.1); m.renderOrder = 3; layers.hw.mats = mats(layers.hw.sheet.parent).filter(o => !layers.hw.parts.some(p => { let f = false; p.g.traverse(q => { f ||= q.material === o.m; }); return f; }));
    const g = pkg.g, k = 1024 / 5.5; g.fillStyle = '#10171b'; g.textAlign = 'center'; g.textBaseline = 'top'; for (const [id, dz] of [['cpu', 1], ['gpu', 1], ['sep', .55], ['bootrom', .47]]) { g.font = `600 ${.27 * k}px ${FONT}`; g.fillText(PART[id].name, (SPOT[id][0] + .25 + 2.75) * k, (SPOT[id][1] + dz + .1 + 2.25) * k); } g.font = `600 ${.24 * k}px ${FONT}`; g.fillText('System on a chip', 4.55 * k, 3.6 * k); }

  /* ---------- the laptop itself ---------- */
  const alu = () => std('#cfd4d6', {metalness: .85, roughness: .34});
  const mac = {g: new THREE.Group(), y: Y.mac, ty: Y.mac, fade: 1, tf: 1}; root.add(mac.g);
  put(mac.g, box(W, .26, D, .12), alu(), 0, .13);
  put(mac.g, box(9.7, .03, 3.75, .015), std('#1b2023', {roughness: .6}), 0, .262, -1.6);
  { const keys = new Inst(mac.g, box(1, 1, 1, .12).translate(0, .5, 0), 90, {roughness: .5}); keys.start(); for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) keys.add(-4.45 + c * .685, .27, -3.12 + r * .62, .6, .07, .54, '#2c3337'); for (const [x, w] of [[-4.45, .6], [-3.76, .6], [-3.08, .6], [-2.3, .85], [.35, 4.2], [3, .85], [3.76, .6], [4.45, .6]]) keys.add(x, .27, -.02, w, .07, .54, '#2c3337'); keys.done(); }
  const pad = put(mac.g, box(4.3, .03, 2.5, .015), std('#bcc3c6', {metalness: .8, roughness: .28}), 0, .265, 2.35);
  const lid = new THREE.Group(); lid.position.set(0, .2, -D / 2 + .1); lid.rotation.x = -.2; mac.g.add(lid);
  put(lid, box(W, 7.1, .18, .09), alu(), 0, 3.6); put(lid, box(W - .12, 6.98, .03, .015), std('#0a0c0d', {roughness: .25}), 0, 3.6, .09);
  const scr = tex(1280, 800), glass = put(lid, new THREE.PlaneGeometry(10.5, 6.5625), new THREE.MeshBasicMaterial({map: scr.t, toneMapped: false}), 0, 3.63, .112); glass.userData.screen = true; picks.push(glass);
  const lamp = put(lid, new THREE.SphereGeometry(.085, 16, 12), new THREE.MeshBasicMaterial({color: '#2bff6a', toneMapped: false}), 0, 7.0, .12); lamp.visible = false; let shutLid = false;
  mac.g.traverse(m => { if (m.isMesh && !m.userData.screen) { m.userData.mac = 'input'; picks.push(m); } }); lid.traverse(m => { if (m.userData.mac) m.userData.mac = 'display'; }); mac.mats = mats(mac.g);
  let floor; const caseG = new THREE.Group(); root.add(caseG); put(caseG, box(W + .1, .34, D + .1, .15), alu(), 0, .02);
  { const s = tex(256, 256), g = s.g.createRadialGradient(128, 128, 20, 128, 128, 127); g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); s.g.fillStyle = g; s.g.fillRect(0, 0, 256, 256); floor = put(root, flat(20, 16), new THREE.MeshBasicMaterial({map: s.t, transparent: true, depthWrite: false}), 0, -.2); floor.renderOrder = -1; }

  /* the picture on its screen: windows, Dock, sleep, start-up */
  let hits = [], shown = '', was = '';
  /* Things that move on the pictured screen: a bouncing icon, a progress bar, the spinning cursor. */
  let mw = null; if (!reduced) setInterval(() => { const s = mw?.show; if (s && !document.hidden && (s.bounce || s.check || mw.hung || mw.windows.at(-1) === 'music')) { const b = shown; drawScreen(mw); if (shown !== b) wake(150); } }, 110);
  function drawScreen(w) {
    const sh = w.show || {}, wins = w.windows, song = [...w.sched.threads.values()].some(t => t.name === 'Music audio') && !sh.wait, files = Object.keys(w.fs.live.files).filter(f => f !== sh.hide);
    const state = [w.power, w.loggedIn, wins, w.typed, song, !!w.find('dock'), !!w.find('webcontent'), w.page, w.locked, w.ask, w.hung, w.cam, files.includes('Notes.txt'), JSON.stringify({...sh, n: sh.load || w.power === 'boot' ? sh.n : 0}), Object.keys(APPNAMES).filter(k => w.find(k))].join('|');
    const moving = !reduced && w.show && (sh.bounce || sh.check || w.hung || (song && wins.at(-1) === 'music')), ph = moving ? Math.floor(performance.now() / 110) : 0, sig = state + '|' + ph;
    if (sig === shown) return; shown = sig; hits = [];
    const spots = {}, spot = (id, x, y) => { spots[id] = {x, y}; };
    const g = scr.g, T = (s, x, y, size, color, weight = 500, align = 'left') => { g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y); return g.measureText(s).width; };
    const R = (x, y, a, b, r, color) => { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, a, b, r); g.fill(); }, ring = (x, y, a, b, r, color, w = 5) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.roundRect(x, y, a, b, r); g.stroke(); };
    const I = (id, x, y, s, color) => { g.save(); g.translate(x, y); g.scale(s / 24, s / 24); g.lineWidth = 2; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = color; g.stroke(new Path2D(ICONS[id])); g.restore(); };
    const lift = (blur, f) => { g.shadowColor = 'rgba(0,0,0,.42)'; g.shadowBlur = blur; g.shadowOffsetY = 16; f(); g.shadowColor = 'transparent'; g.shadowBlur = g.shadowOffsetY = 0; };
    let focus = {x: 640, y: 400};
    g.fillStyle = '#05080a'; g.fillRect(0, 0, 1280, 800);
    if (sh.lid) { R(440, 420, 400, 16, 8, '#5b6b72'); R(420, 442, 440, 20, 10, '#39464b'); T('Lid shut', 640, 360, 40, '#8b9aa1', 600, 'center'); }
    else if (sh.dark) T('Waking up', 640, 400, 40, '#5b6b72', 600, 'center');
    else if (w.power !== 'on') {
      if (w.power === 'boot') { const k = Math.max(.08, Math.min(1, ((sh.n || 9) - 5) / 7)); T('Starting up', 640, 360, 44, '#e6eef0', 600, 'center'); R(440, 420, 400, 14, 7, '#39464b'); R(440, 420, 400 * k, 14, 7, '#ffffff'); }
      if (w.power === 'sleep') T('Asleep', 640, 400, 44, '#47565c', 600, 'center');
    } else {
      const bg = g.createLinearGradient(0, 0, 1280, 800); bg.addColorStop(0, '#0b3f8f'); bg.addColorStop(.5, '#1a8fc4'); bg.addColorStop(1, '#79d3c4'); g.fillStyle = bg; g.fillRect(0, 0, 1280, 800);
      ['rgba(255,255,255,.12)', 'rgba(4,40,110,.28)', 'rgba(255,255,255,.14)'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 420 + i * 110); g.bezierCurveTo(380, 180 + i * 130, 760, 760 + i * 30, 1280, 330 + i * 130); g.lineTo(1280, 800); g.lineTo(0, 800); g.fill(); });
      if (!w.loggedIn || w.locked) { R(540, 230, 200, 200, 100, 'rgba(255,255,255,.9)'); I('loginwindow', 585, 270, 110, '#23415c'); R(450, 480, 380, 76, 38, '#ffffff'); if (sh.pass) { for (let i = 0; i < 7; i++) R(530 + i * 32, 508, 20, 20, 10, '#10262c'); } else T(w.locked || w.show ? 'Enter password' : 'Log in', 640, 518, 36, '#10262c', 600, 'center'); hits.push({x: 440, y: 200, w: 400, h: 380, act: 'login', arg: ''}); }
      else {
        const front = wins.at(-1), dock = !!w.find('dock');
        R(0, 0, 1280, 44, 0, 'rgba(255,255,255,.82)'); T(APPNAMES[front] || (front === 'spotlight' ? 'Spotlight' : 'Finder'), 26, 23, 25, '#10191d', 700); ['File', 'Edit', 'View'].forEach((s, i) => T(s, 220 + i * 80, 23, 24, '#10191d')); T('9:41', 1254, 23, 24, '#10191d', 500, 'right');
        if (w.cam) { R(1130, 7, 52, 30, 15, '#1fae4b'); R(1140, 14, 20, 16, 4, '#ffffff'); g.beginPath(); g.moveTo(1162, 22); g.lineTo(1173, 14); g.lineTo(1173, 30); g.fill(); }
        files.slice(0, 4).forEach((f, i) => { const y = 80 + i * 118; if (sh.glowFile === f) { R(1126, y - 14, 128, 118, 16, 'rgba(255,255,255,.35)'); ring(1126, y - 14, 128, 118, 16, '#ffb000'); spot('file', 1190, y + 40); } R(1158, y, 64, 78, 8, '#ffffff'); T(f.split('.').pop().slice(0, 5), 1190, y + 42, 20, '#33505b', 600, 'center'); T(f, 1190, y + 94, 20, '#ffffff', 600, 'center'); });
        if (sh.icon) { const y = 80 + Math.min(4, files.length) * 118; if (sh.click) R(1134, y - 12, 112, 122, 16, 'rgba(255,255,255,.4)'); R(1152, y, 76, 76, 18, APPC.download || '#d8437a'); I('download', 1164, y + 12, 52, '#ffffff'); T('Paint', 1190, y + 94, 22, '#ffffff', 700, 'center'); spot('icon', 1196, y + 44); }
        wins.slice(-4).forEach((id, i, a) => {
          const top = i === a.length - 1, x = 90 + i * 110, y = 84 + i * 52, ww = 640, h = 400; if (top) focus = {x: x + ww / 2, y: y + h / 2};
          if (id === 'spotlight') { const res = !sh.wait, q = sh.query ?? 'notes', hh = res ? 250 : 88; lift(50, () => R(300, 190, 680, hh, 28, 'rgba(250,252,253,.97)')); I('spotlight', 326, 212, 44, '#44545b'); const tw = q ? T(q, 390, 236, 38, '#10191d') : (T('Search', 396, 236, 38, '#93a2a8'), 0); R(394 + tw, 214, 4, 44, 2, '#2467e8'); if (res) ['Notes.txt', 'Report.pages'].forEach((s, k) => { if (!k) R(316, 276, 648, 68, 14, '#2467e8'); T(s, 344, 312 + k * 72, 32, k ? '#10191d' : '#ffffff'); }); hits.push({x: 300, y: 190, w: 680, h: hh, act: 'quit', arg: id}); focus = {x: 640, y: 320}; return; }
          const dark = id === 'terminal'; lift(40, () => R(x, y, ww, h, 20, dark ? '#12181b' : '#ffffff'));
          g.fillStyle = dark ? '#2a3439' : '#e8edef'; g.beginPath(); g.roundRect(x, y, ww, 54, [20, 20, 0, 0]); g.fill();
          ['#ff5f57', '#febc2e', '#28c840'].forEach((c, k) => R(x + 20 + k * 34, y + 17, 20, 20, 10, top ? c : '#b9c3c7')); T((APPNAMES[id] || id) + (w.hung === id ? ' (not responding)' : ''), x + ww / 2, y + 28, 25, dark ? '#ffffff' : '#223036', 700, 'center');
          hits.push({x, y, w: 130, h: 60, act: 'quit', arg: id}); const bx = x + 34, by = y + 100;
          if (id === 'textedit') {
            T(files.includes('Notes.txt') && w.trip !== 'copy' && w.trip !== 'key' ? 'Notes.txt' : 'Untitled', bx, by, 28, '#6a7a80', 600);
            const s = w.typed.slice(-14); g.font = `500 64px ${FONT}`; const tw = g.measureText(s).width; if (sh.sel) R(bx - 6, by + 38, tw + 12, 80, 8, '#a9cdff'); if (sh.glow && top) { const kw = g.measureText(s.slice(-1)).width; R(bx + tw - kw - 5, by + 36, kw + 12, 84, 10, '#ffd873'); }
            T(s, bx, by + 80, 64, '#10191d'); if (!sh.sel) R(bx + tw + 7, by + 46, 5, 66, 2, '#2467e8');
            if (sh.stuck) R(x, y + 54, ww, h - 54, [0, 0, 20, 20], 'rgba(150,160,165,.55)');
          } else if (id === 'safari') {
            const web = w.find('webcontent') && (sh.load || w.page), hot = sh.focus || (sh.load && sh.ptr); R(bx, by - 24, ww - 68, 54, 14, '#eef2f4'); if (hot) ring(bx, by - 24, ww - 68, 54, 14, '#2467e8'); spot('field', bx + 300, by + 6);
            if (sh.paste && sh.glow) { g.font = `500 32px ${FONT}`; R(bx + 14, by - 18, g.measureText(w.typed).width + 14, 42, 8, '#ffd873'); }
            const str = sh.paste ? w.typed : web ? 'example.com' : sh.focus ? '' : 'Search or enter website name', tw = T(str, bx + 20, by + 4, sh.paste ? 32 : 28, sh.paste || web ? '#10191d' : '#5c6d74'); if (sh.focus) R(bx + 24 + tw, by - 14, 4, 36, 2, '#2467e8');
            if (sh.load) { R(bx, by + 40, ww - 68, 8, 4, '#dfe6e9'); R(bx, by + 40, (ww - 68) * Math.min(1, sh.n / 13), 8, 4, '#2467e8'); T('Loading…', bx, by + 98, 36, '#5c6d74', 600); }
            else if (web) { T('Example Domain', bx, by + 94, 52, '#10191d', 700); T('This page was drawn by a separate process.', bx, by + 154, 27, '#43535a'); }
          } else if (id === 'music') {
            R(bx, by, 200, 200, 18, '#f03e5e'); I('music', bx + 40, by + 40, 120, '#ffffff'); T(song ? 'Playing' : 'Not playing', bx + 236, by + 26, 42, '#10191d', 700); R(bx + 236, by + 74, 300, 12, 6, '#d5dde0'); if (song) R(bx + 236, by + 74, 60 + (moving ? ph % 200 : 60), 12, 6, '#f03e5e');
            R(bx + 236, by + 110, 88, 88, 44, '#10191d'); g.fillStyle = '#ffffff'; if (song) { g.fillRect(bx + 264, by + 134, 11, 40); g.fillRect(bx + 285, by + 134, 11, 40); [0, 1, 2, 3, 4, 5].forEach(k => { const v = 18 + 46 * Math.abs(Math.sin(ph * .7 + k * 1.3)); R(bx + 352 + k * 30, by + 154 - v / 2, 16, v, 8, '#f03e5e'); }); } else { g.beginPath(); g.moveTo(bx + 268, by + 132); g.lineTo(bx + 268, by + 176); g.lineTo(bx + 304, by + 154); g.fill(); } spot('play', bx + 282, by + 158);
          } else if (id === 'videocall') {
            const on = w.cam && !sh.wait; R(bx, by - 26, ww - 68, 296, 14, '#23313a'); if (on) { R(x + ww / 2 - 62, by + 8, 124, 130, 62, '#d9b08c'); g.fillStyle = '#2f7fd0'; g.beginPath(); g.ellipse(x + ww / 2, by + 270, 140, 106, 0, Math.PI, 0); g.fill(); } else T(w.cam ? 'Starting…' : 'Camera off', x + ww / 2, by + 84, 38, '#c3d0d6', 600, 'center');
            if (!on) { R(x + ww / 2 - 42, by + 146, 84, 84, 42, w.cam ? '#1fae4b' : '#4a5d68'); I('videocall', x + ww / 2 - 24, by + 164, 48, '#ffffff'); } spot('cam', x + ww / 2 + 10, by + 196);
          } else if (id === 'terminal') {
            const k = sh.term || 4, pr = 'you@your-mac ~ % ', cur = (cx, cy) => R(cx, cy - 18, 16, 36, 2, '#c9f5d9'), tw = T(pr + 'ls', bx, by, 34, '#c9f5d9'); if (k === 1) cur(bx + tw + 6, by); if (k === 2) cur(bx, by + 54); if (k > 2) T(files.join('   ').slice(0, 42), bx, by + 54, 30, '#ffffff'); if (k === 3) cur(bx, by + 108); if (k === 4) cur(bx + T(pr, bx, by + 108, 34, '#c9f5d9') + 2, by + 108);
          } else { R(bx, by, 170, 120, 12, '#19a463'); R(bx + 190, by + 40, 210, 160, 80, '#f0a020'); R(bx + 90, by + 110, 160, 120, 12, '#d8437a'); }
        });
        const ask = {videocall: ['videocall', '“Video Call” would like to', 'access the camera.', 'Don’t Allow', 'Allow'], download: ['download', '“Paint” was downloaded from the', 'internet. Open it?', 'Cancel', 'Open'], crash: ['textedit', 'TextEdit quit unexpectedly.', '', 'Ignore', 'Reopen'], memory: ['mem', 'Your system has run out of', 'application memory.', '', 'Force Quit…']}[w.ask] || (sh.panel ? ['textedit', 'Save as: Notes.txt', 'Where: Desktop', 'Cancel', 'Save'] : null);
        if (ask) { focus = {x: 640, y: 400}; lift(60, () => R(320, 190, 640, 390, 34, '#f7f9fa')); I(ask[0], 604, 214, 72, '#2467e8'); T(ask[1], 640, 340, 37, '#10191d', 700, 'center'); T(ask[2], 640, 390, 37, '#10191d', 700, 'center'); if (w.ask === 'crash') [['Ignore', 350, 170], ['Report…', 535, 190]].forEach(([s, x, a]) => { R(x, 470, a, 76, 20, '#dfe5e8'); T(s, x + a / 2, 509, 31, '#10191d', 600, 'center'); }); else if (ask[3]) { R(370, 470, 260, 76, 20, '#dfe5e8'); T(ask[3], 500, 509, 33, '#10191d', 600, 'center'); } const yx = w.ask === 'crash' ? 740 : ask[3] ? 650 : 510, yw = w.ask === 'crash' ? 190 : 260; R(yx, 470, yw, 76, 20, '#2467e8'); T(ask[4], yx + yw / 2, 509, 33, '#ffffff', 600, 'center'); spot('yes', yx + 180, 516); }
        if (sh.check && !w.ask) { focus = {x: 640, y: 480}; lift(60, () => R(340, 270, 600, 190, 30, '#f7f9fa')); T('Checking “Paint”…', 640, 330, 40, '#10191d', 700, 'center'); R(400, 384, 480, 14, 7, '#d5dde0'); R(400 + (moving ? (ph * 14) % 340 : 120), 384, 140, 14, 7, '#2467e8'); }
        if (sh.fq) { focus = {x: 800, y: 330}; lift(60, () => R(600, 130, 500, 400, 24, '#f7f9fa')); T('Force Quit', 850, 168, 30, '#10191d', 700, 'center'); R(624, 200, 452, 222, 12, '#ffffff'); ring(624, 200, 452, 222, 12, '#ccd5d9', 2); const l = w.find('safari') ? ['safari', 'finder'] : ['finder']; l.forEach((id, i) => { if (!i && id === 'safari') R(630, 206, 440, 70, 10, '#dbe8ff'); R(642, 218 + i * 74, 46, 46, 12, APPC[id]); I(id, 650, 226 + i * 74, 30, '#ffffff'); T(APPNAMES[id], 704, 242 + i * 74, 30, '#10191d', 600); if (id === 'safari') T('not responding', 812, 242, 26, '#c4122f', 600); }); R(836, 444, 240, 64, 18, w.find('safari') ? '#2467e8' : '#b9c3c7'); T('Force Quit', 956, 477, 30, '#ffffff', 600, 'center'); spot('fq', 1000, 484); }
        if (w.hung) { const c = ['#ff5f57', '#febc2e', '#28c840', '#2467e8', '#7a45d8', '#e5305c'], cx = sh.fq ? 330 : 520; c.forEach((k, i) => { const r = ph * .35 + i * Math.PI / 3; g.fillStyle = k; g.beginPath(); g.moveTo(cx, 360); g.arc(cx, 360, 46, r, r + Math.PI / 3); g.fill(); }); }
        if (dock) {
          const list = ['finder', 'textedit', 'safari', 'music', 'videocall', 'terminal', ...(sh.bounce === 'download' || w.find('download') ? ['download'] : [])], n = list.length, x0 = 640 - n * 54; R(x0 - 16, 682, n * 108 + 32, 108, 28, 'rgba(255,255,255,.42)');
          list.forEach((id, i) => { const x = x0 + i * 108, up = sh.bounce === id ? (moving ? Math.abs(Math.sin(ph * .42)) * 62 : 36) : 0; R(x + 8, 692 - up, 84, 84, 22, APPC[id] || '#d8437a'); I(id, x + 22, 706 - up, 56, '#ffffff'); if (sh.press === id) R(x + 8, 692, 84, 84, 22, 'rgba(0,0,0,.45)'); if (w.find(id) && sh.bounce !== id) R(x + 45, 780, 10, 7, 4, '#0b2430'); spot('dock:' + id, x + 58, 742); hits.push({x, y: 676, w: 108, h: 124, act: 'app', arg: id}); });
          if (sh.press || (sh.bounce && !sh.check)) focus = {x: spots['dock:' + (sh.press || sh.bounce)].x, y: 640};
        }
        const at = spots[sh.ptr]; if (at) {
          if (sh.click) { ring(at.x - 40, at.y - 40, 80, 80, 40, '#ffb000', 7); ring(at.x - 60, at.y - 60, 120, 120, 60, 'rgba(255,176,0,.5)', 5); }
          g.save(); g.translate(at.x, at.y); g.scale(1.9, 1.9); g.beginPath(); [[0, 0], [0, 26], [6.5, 20.5], [11, 30], [15.5, 28], [11, 18.8], [19, 18.5]].forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.fillStyle = '#0a0c0d'; g.strokeStyle = '#ffffff'; g.lineWidth = 2.2; g.lineJoin = 'round'; g.fill(); g.stroke(); g.restore();
          if (sh.click && !w.ask && !sh.panel && !sh.fq) focus = at;
        }
        if ((sh.glowFile && spots.file) || (sh.icon && !sh.bounce && !w.ask)) focus = {x: 640, y: 400, full: true};   // the desktop icons are far from the window: show it all
      }
    }
    lamp.visible = !!w.cam; if (!!sh.lid !== shutLid) { shutLid = !!sh.lid; wake(1500); }
    scr.t.needsUpdate = true; on.screen?.(scr.c, focus, state !== was); was = state;
  }

  /* ---------- the working models on the kernel layer ---------- */
  const lab = {}; for (const id of WORKING) { const g = lab[id] = new THREE.Group(); g.scale.setScalar(S); g.position.y = .125; parts[id].g.add(g); }
  const letters = (g, cols, rows, cell, y, x0, z0) => { const t = tex(cols * 64, rows * 64); put(g, flat(cols * cell, rows * cell), new THREE.MeshBasicMaterial({map: t.t, transparent: true, depthWrite: false, toneMapped: false}), x0 + cols * cell / 2, y, z0 + rows * cell / 2); return {clear() { t.g.clearRect(0, 0, t.c.width, t.c.height); t.g.font = `700 34px ${FONT}`; t.g.textAlign = 'center'; t.g.textBaseline = 'middle'; }, at(i, s, color) { t.g.fillStyle = color; t.g.fillText(s, (i % cols) * 64 + 32, Math.floor(i / cols) * 64 + 34); }, done() { t.t.needsUpdate = true; }}; };
  const IDLE = '#d5dadd', sync = {};

  { // scheduler: eight lanes, time flows away from the cores
    const g = lab.sched, bars = new Inst(g, unit, 900), core = new Inst(g, soft, 8, {roughness: .2}), lane = new Inst(g, unit, 8, {roughness: .7}), wait = new Inst(g, disc, 140);
    const lx = i => i < 4 ? -4.55 + i * 1.12 : .95 + (i - 4) * 1.12;
    lane.start(); for (let i = 0; i < 8; i++) lane.add(lx(i), 0, -1.6, .96, .06, 5.4, '#e9dfe3'); lane.done();
    sync.sched = w => {
      const s = w.sched, all = [...s.P.cores, ...s.E.cores], span = 120000, from = s.now - span; bars.start(); core.start(); wait.start();
      all.forEach((k, i) => {
        const h = i < 4 ? 1.5 : .95; core.add(lx(i), .06, 1.75, .98, h, 1.15, k.t ? QC[k.t.qos] : IDLE); cores[i].color.set(k.t ? QC[k.t.qos] : '#46535a');
        for (const q of k.segs) { const e = q.end ?? s.now; if (e <= from) continue; const a = Math.max(q.t0, from), z0 = 1.1 - (s.now - e) / span * 5.4, len = (e - a) / span * 5.4; if (len > .004) bars.add(lx(i), .06, z0 - len / 2, .8, i < 4 ? .62 : .4, len, QC[q.qos]); }
      });
      Object.keys(QC).forEach((q, i) => { const n = s.P.b[q].wait.length + s.E.b[q].wait.length; for (let j = 0; j < Math.min(n, 18); j++) wait.add(-4.2 + i * 1.4, .02 + j * .2, 3.45, .95, .16, .95, QC[q]); });
      bars.done(); core.done(); wait.done();
    };
  }
  { // memory: 64 frames, and a stack of what went to swap
    const g = lab.vm, cube = new Inst(g, soft, 64), swap = new Inst(g, soft, 60), t = letters(g, 8, 8, .98, .92, -5, -3.92), t2 = letters(g, 8, 8, .98, .5, -5, -3.92);
    const col = {wired: '#38434a', active: '#2467e8', inactive: '#9dc0f5', comp: '#7a45d8', free: '#ece6e8'};
    sync.vm = (w, owner) => {
      const v = w.vm; cube.start(); swap.start(); t.clear(); t2.clear();
      v.f.forEach((x, i) => { const free = x.st === 'free', low = x.st === 'inactive'; cube.add(-4.51 + (i % 8) * .98, 0, -3.43 + Math.floor(i / 8) * .98, .88, free ? .1 : low ? .48 : .9, .88, x.file && x.st === 'active' ? '#00a19b' : x.file && low ? '#8fd6d2' : col[x.st]);
        const s = owner(x); if (s) (low ? t2 : t).at(i, s, low ? '#0d1418' : '#ffffff'); });
      for (let i = 0; i < Math.min(60, v.stored('swap')); i++) swap.add(3.75 + (i % 2) * .85, Math.floor(i / 4) * .34, -.5 + (i % 4 > 1 ? .85 : 0), .75, .3, .75, '#a98be8');
      cube.done(); swap.done(); t.done(); t2.done();
    };
  }
  { // disk: 96 blocks, never overwritten
    const g = lab.apfs, cube = new Inst(g, soft, 200), t = letters(g, 12, 8, .84, .82, -5.04, -3.36), t2 = letters(g, 12, 8, .84, .34, -5.04, -3.36);
    sync.apfs = w => {
      const f = w.fs, u = f.used(); cube.start(); t.clear(); t2.clear();
      for (let i = 0; i < f.n; i++) { const x = u.get(i); let c = '#ece6e8', h = .1;
        if (x) { const n = x.live[0] || x.snap[0] || x.old[0], live = x.live.length, hue = n === 'tree' ? '#38434a' : HUES[f.live.files[n]?.hue ?? f.disk.files[n]?.hue ?? 5]; h = live ? .8 : .32; c = live ? hue : '#' + C.set(hue).lerp(new THREE.Color('#ffffff'), .68).getHexString(); (live ? t : t2).at(i, live > 1 ? '2+' : n === 'tree' ? 'T' : n[0], live ? '#ffffff' : '#0d1418'); if (x.snap.length) { cube.add(-4.62 + (i % 12) * .84, 0, -2.94 + Math.floor(i / 12) * .84, .82, .2, .82, '#0d1418'); } }
        cube.add(-4.62 + (i % 12) * .84, 0, -2.94 + Math.floor(i / 12) * .84, x?.snap.length ? .66 : .74, h, x?.snap.length ? .66 : .74, c); }
      cube.done(); t.done(); t2.done();
    };
  }
  { // messages: an app, a service, launchd, and the queue between them
    const g = lab.mach, b = new Inst(g, soft, 60), pins = new Inst(g, disc, 40);
    sync.mach = w => {
      const p = w.ipc; b.start(); pins.start();
      b.add(-4, 0, .9, 1.7, 1.5, 1.7, '#2467e8'); b.add(4, 0, .9, 1.7, p.up ? 1.5 : .18, 1.7, p.up ? '#00a19b' : IDLE); b.add(0, 0, -2.7, 2.6, 1.1, 1.3, '#38434a');
      b.add(0, 0, .9, 5.3, .12, 1.4, '#e9dfe3'); for (let i = 0; i < p.svc.limit; i++) { const x = 2 - i * 1; b.add(x, .12, .9, .9, .06, 1.15, '#cfc3c8'); if (p.svc.q[i]) b.add(x, .18, .9, .74, .5, .9, HOT); }
      if (p.got) b.add(4, 1.5, .9, .9, .45, .9, HOT);
      const rc = {R: '#e5305c', S: '#1f9254', O: '#d9a400', D: '#0d1418'}, at = {app: [-5, 2.7], server: [3, 2.7], launchd: [1.9, -2.7]};
      for (const k of ['app', 'launchd', 'server']) p.t[k].slice(0, 6).forEach((x, i) => pins.add(at[k][0] + (i % 3) * .85, 0, at[k][1] + Math.floor(i / 3) * .8, .66, x.r === 'R' ? .55 : .3, .66, rc[x.r]));
      b.done(); pins.done();
    };
  }
  { // the screen pipeline: ten frames against the refreshes
    const g = lab.drivers, b = new Inst(g, soft, 40), d = new Inst(g, disc, 12), v = new Inst(g, unit, 40, {transparent: true, opacity: .3, depthWrite: false}), head = put(g, new THREE.BoxGeometry(.06, 1.7, 7.4), std(HOT, {emissive: HOT, emissiveIntensity: .5}), 0, .85);
    sync.drivers = (w, r) => {
      const end = r.frames.at(-1).d, X = t => -5 + t / end * 10; b.start(); d.start(); v.start(); lab.drivers.end = 1;
      const n = Math.round(end / r.T), skip = Math.ceil(n / 36); for (let i = 0; i <= n; i += skip) v.add(X(i * r.T), 0, 0, .035, 1.2, 7.4, '#38434a');
      [['s', 'e', '#2467e8', -2.7], ['ss', 'se', '#00a19b', -1], ['gs', 'ge', '#7a45d8', .7]].forEach(([a, z, c, y]) => r.frames.forEach(f => { const l = X(f[z]) - X(f[a]); b.add(X(f[a]) + l / 2, 0, y, Math.max(.05, l - .04), .75, 1.1, c); }));
      r.frames.forEach(f => d.add(Math.min(4.8, X(f.d)), 0, 2.7, .7, f.hitch ? .9 : .4, .7, f.hitch ? '#c4122f' : '#1f9254')); b.done(); d.done(); v.done();
    }; lab.drivers.head = head;
  }
  { // security: two roads of gates
    const g = lab.mac, b = new Inst(g, unit, 90), cube = [-1, 1].map(() => put(g, box(.95, .95, .95, .14), std(HOT), -5, .55)); g.goal = [{x: -5}, {x: -5}];
    sync.mac = (w, a, c) => {
      b.start(); [a, c].forEach((v, k) => {
        const z = k ? 2 : -2; b.add(0, 0, z, 10.4, .08, 2, '#e9dfe3'); let stop = null;
        v.r.forEach((q, i) => { const x = -3.1 + i * 1.75, bad = q.ok === false, col = bad ? '#c4122f' : q.ok === null ? '#8b979c' : '#1f9254'; if (bad && stop === null) stop = x; for (const s of [-1, 1]) b.add(x, 0, z + s * .92, .28, 1.75, .2, col); b.add(x, 1.7, z, .3, .24, 2.05, col); if (bad) { b.add(x, .1, z, .16, 1.6, 1.7, '#e0566c'); } });
        const goal = stop === null ? 4.6 : stop - .75; cube[k].position.z = z; if (g.goal[k].x !== goal) { g.goal[k].x = goal; cube[k].position.x = reduced ? goal : -4.7; } }); b.done();
    }; g.cubes = cube;
  }

  /* ---------- the signal that travels during a journey ---------- */
  const wires = new THREE.Group(); root.add(wires);
  const ball = put(root, new THREE.SphereGeometry(.17, 24, 16), std('#ffffff', {emissive: HOT, emissiveIntensity: 1.1, color: HOT})); ball.visible = false;
  const glow = (() => { const t = tex(128, 128), r = t.g.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, 'rgba(255,122,20,.95)'); r.addColorStop(.35, 'rgba(255,106,0,.4)'); r.addColorStop(1, 'rgba(255,106,0,0)'); t.g.fillStyle = r; t.g.fillRect(0, 0, 128, 128); const s = new THREE.Sprite(new THREE.SpriteMaterial({map: t.t, transparent: true, depthWrite: false, depthTest: false, toneMapped: false})); s.scale.setScalar(1.5); s.renderOrder = 60; ball.add(s); return s; })();
  const rings = [0, 1].map(() => { const m = put(root, new THREE.TorusGeometry(1, .06, 10, 60).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({color: HOT, transparent: true, toneMapped: false})); m.visible = false; m.renderOrder = 40; return m; });
  const radius = id => ({app: 1.05, fw: 1.25, svc: .62, krn: WORKING.has(id) ? 1.5 : 1.15, hw: 1.3}[PART[id].layer]);
  const anchor = id => {                                  // where a part is once everything has settled
    if (id === 'input') return V(0, mac.ty + .4, 2.35);
    if (id === 'display') return V(0, mac.ty + 3.9, -D / 2 - .5);
    const p = parts[id]; return V(p.x, layers[p.layer].ty + p.y0 + p.top, p.z);
  };
  let tour = null, curve = null, born = 0;
  function wire(a, b, hot) {
    const A = anchor(a), B = anchor(b), same = Math.abs(A.y - B.y) < 1.2, far = A.distanceTo(B);
    const c = a === b ? new THREE.CubicBezierCurve3(A, A.clone().add(V(-1.6, 1.9, .2)), A.clone().add(V(1.6, 1.9, .2)), A) : same ? new THREE.CubicBezierCurve3(A, A.clone().add(V(0, .7 + far * .22, .3)), B.clone().add(V(0, .7 + far * .22, .3)), B)
      : new THREE.CubicBezierCurve3(A, A.clone().add(V(0, A.y > B.y ? .5 : 1.1, 2.4)), B.clone().add(V(0, B.y > A.y ? -.6 : 1.8, 2.4)), B);
    const m = put(wires, new THREE.TubeGeometry(c, 60, hot ? .075 : .04, 8), new THREE.MeshBasicMaterial({color: hot ? HOT : '#ffa565', transparent: true, opacity: hot ? 1 : .28, toneMapped: false})); m.renderOrder = 45; m.userData.n = m.geometry.index.count; return {c, m};
  }

  /* ---------- camera ---------- */
  const ctl = new OrbitControls(cam, canvas); ctl.enableDamping = !reduced; ctl.dampingFactor = .09; ctl.minPolarAngle = .12; ctl.maxPolarAngle = 1.56; ctl.minDistance = 4; ctl.maxDistance = 170; ctl.rotateSpeed = .7; ctl.zoomToCursor = false;
  let vw = 1, vh = 1, inset = {t: 0, r: 0, b: 0, l: 0}, fly = null, shot = null, until = 0, spin = !reduced;
  const wake = (ms = 600) => { until = Math.max(until, performance.now() + ms); };
  /* How far a hand may turn and zoom: never over the top of the stack, never into the keyboard. */
  function limits(on) {
    if (!on || !shot) { ctl.minPolarAngle = .01; ctl.maxPolarAngle = 1.56; ctl.minDistance = 1; ctl.maxDistance = 400; return; }
    const r = dist(shot.w, shot.h), s = new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)), [lo, hi, near, far] = tour ? [.6, 1.5, .6, 2.4] : focus ? [.12, 1.35, .5, 1.8] : [1, 1.5, .62, 1.2];
    ctl.minPolarAngle = Math.min(lo, s.phi); ctl.maxPolarAngle = Math.max(hi, s.phi); ctl.minDistance = Math.min(near * r, s.radius); ctl.maxDistance = Math.max(far * r, s.radius);
  }
  ctl.addEventListener('change', () => wake(400)); ctl.addEventListener('start', () => { fly = null; spin = false; limits(true); wake(); });
  const dist = (w, h) => { const fw = Math.max(80, vw - inset.l - inset.r), fh = Math.max(80, vh - inset.t - inset.b), ppu = Math.min(fw / w, fh / h); return vh / (2 * Math.tan(cam.fov * Math.PI / 360) * ppu); };
  function lens() { const cx = (inset.l + vw - inset.r) / 2, cy = (inset.t + vh - inset.b) / 2; cam.setViewOffset(vw, vh, vw / 2 - cx, vh / 2 - cy, vw, vh); }
  function look(target, w, h, az, pol, ms = 1100) {
    limits(false); shot = {target, w, h, az, pol}; const s = new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)), to = {t: target.clone(), r: dist(w, h), az, pol};
    let d = az - s.theta; d = Math.atan2(Math.sin(d), Math.cos(d));
    fly = {t0: performance.now(), ms: reduced ? 0 : ms, a: {t: ctl.target.clone(), r: s.radius, az: s.theta, pol: s.phi}, b: {...to, az: s.theta + d}}; wake(ms + 400);
  }
  function step(now) {
    if (!fly) return; const u = fly.ms ? Math.min(1, (now - fly.t0) / fly.ms) : 1, e = u < .5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2, {a, b} = fly, m = (x, y) => x + (y - x) * e;
    ctl.target.lerpVectors(a.t, b.t, e); cam.position.setFromSpherical(new THREE.Spherical(m(a.r, b.r), m(a.pol, b.pol), m(a.az, b.az))).add(ctl.target); if (u >= 1) { fly = null; limits(true); }
  }

  /* ---------- what is on show ---------- */
  let mode = 'whole', focus = null, sel = null, open = reduced;
  function arrange() {
    const T = tour, inStep = T && new Set([PART[T.from].layer, PART[T.to].layer]);
    const only = focus && PART[focus] ? PART[focus].layer : focus, k = only ? ORDER.indexOf(only) : -1;
    const top = T && (T.from === 'input' || T.to === 'input' || T.from === 'display' || T.to === 'display');
    ORDER.forEach((id, i) => {
      const L = layers[id]; L.ty = open ? Y[id] : .12 + i * .02; L.tf = open ? 1 : 0;
      if (open && T) L.tf = inStep.has(id) && L.parts.some(p => p.id === T.from || p.id === T.to) ? 1 : i > Math.min(...[T.from, T.to].map(x => ORDER.indexOf(PART[x].layer))) ? .035 : .16;
      else if (open && only) { L.ty = Y[id] + (i > k ? 9 : i < k ? -1.5 : 0); L.tf = i > k ? 0 : i < k ? 0 : 1; }
      for (const p of L.parts) {
        p.tf = 1; p.tl = 0; p.on = false;
        if (T) { p.on = p.id === T.from || p.id === T.to; p.tf = p.on ? 1 : T.used.has(p.id) ? .5 : .13; p.tl = p.on ? .22 : 0; }
        else if (PART[focus]) p.tf = p.id === focus ? 1 : .16;
        if (p.id === sel && !T) p.tl = .35;
      }
    });
    mac.ty = open ? Y.mac + (only && !T ? 11 : 0) : .3; mac.tf = open && ((only && !T)) ? 0 : T && !top ? .3 : 1; floor.visible = caseG.visible = !(only && ORDER.indexOf(only) > 0);
    wake(1600);
  }
  function home(ms) { const y = open ? 9.9 : 3.7; look(V(0, y, 0), open ? 14.6 : 17, open ? 26 : 11.5, .52, open ? 1.24 : 1.18, ms); }
  function aim(ms) {
    if (tour) { const a = anchor(tour.from), b = anchor(tour.to), m = a.clone().add(b).multiplyScalar(.5), dy = Math.abs(a.y - b.y), dx = Math.hypot(a.x - b.x, a.z - b.z); m.y += .25; look(m, Math.max(7.6, dx * 1.05 + 5.2), Math.max(6, dy + 5 + dx * .3), .42 + .16 * Math.sin(tour.i * 1.3), dy > 1.2 ? 1.2 : .98, ms); }
    else if (focus && PART[focus]) { const p = parts[focus]; look(V(p.x, layers[p.layer].ty + .22, p.z + .04), 2.65, 2.15, .2, .8, ms); }
    else if (focus) look(V(0, layers[focus].ty, .15), W + 1, 8.6, .0001, focus === 'svc' ? .3 : .45, ms);
    else home(ms);
  }

  /* ---------- tags: real buttons and words that follow the model ---------- */
  let tags = [];
  function setTags(list) { tagBox.textContent = ''; tags = list.map(t => { const el = document.createElement(t.act ? 'button' : 'span'); el.className = 'tag ' + (t.cls || ''); el.textContent = t.text; if (t.sub) { const i = document.createElement('small'); i.textContent = t.sub; el.append(i); } if (t.act) { el.type = 'button'; el.dataset.act = t.act; el.dataset.arg = t.arg; } tagBox.append(el); return {el, at: t.at, up: t.up || 0, edge: t.edge}; }); wake(); }
  const pv = V(0, 0, 0), local = (id, x, y, z) => () => pv.set(x, y, z).applyMatrix4(lab[id].matrixWorld);
  function placeTags() {
    const used = []; for (const t of tags) {
      const p = t.at().clone().project(cam), w = t.el.offsetWidth, h = t.el.offsetHeight; let x = (p.x + 1) / 2 * vw - (t.edge ? w + 6 : w / 2), y = (1 - p.y) / 2 * vh - h / 2 - t.up;
      x = Math.max(inset.l + 6, Math.min(vw - inset.r - w - 6, x)); y = Math.max(inset.t + 4, Math.min(vh - inset.b - h - 6, y));
      for (const u of used) if (Math.abs(u.x + u.w / 2 - x - w / 2) < (u.w + w) / 2 + 3 && Math.abs(u.y - y) < (u.h + h) / 2 + 2) y = u.y + (y >= u.y ? 1 : -1) * ((u.h + h) / 2 + 3);
      const m = inset.box; if (m && x + w > m.left - 4 && x < m.right + 4 && y + h > m.top - 4 && y < m.bottom + 4) { if (m.top < vh / 3) { if (m.left - w - 6 > 5) x = m.left - w - 6; else y = m.bottom + 6; } else y = m.top - h - 6; }   // keep clear of the small screen
      if (!t.edge) for (const u of used) if (y < inset.t + 4 || (Math.abs(u.x + u.w / 2 - x - w / 2) < (u.w + w) / 2 + 3 && Math.abs(u.y - y) < (u.h + h) / 2 + 2)) y = Math.max(inset.t + 4, u.y + u.h + 4);
      used.push({t, x, y, w, h, on: p.z < 1});
    }
    if (tags[0]?.edge) {                                  // the layer names are a column: keep all of them above the panel, a finger apart
      let max = vh - inset.b - 2; for (const u of [...used].sort((a, b) => b.y - a.y)) { u.y = Math.min(u.y, max - u.h); max = u.y; } }
    for (const u of used) { u.t.el.style.transform = `translate(${u.x.toFixed(1)}px,${u.y.toFixed(1)}px)`; u.t.el.style.visibility = u.on ? 'visible' : 'hidden'; }
  }

  /* ---------- the loop: draws only while something moves ---------- */
  const setFade = (list, f) => { for (const o of list) { const a = o.base * f; o.m.opacity = a; const tr = o.t || a < .995; if (o.m.transparent !== tr) { o.m.transparent = tr; o.m.needsUpdate = true; } o.m.depthWrite = o.dw && a > .6; } };
  let last = 0, frames = [], live = false, tick = null;
  function frame(now) {
    requestAnimationFrame(frame); if (document.hidden) return;
    const dt = Math.min(.06, (now - last) / 1000); last = now; tick?.(dt * 1000);
    if (now > until && !live && !tour && !spin) return;
    const k = reduced ? 1 : 1 - Math.exp(-dt * 6.5), q = reduced ? 1 : 1 - Math.exp(-dt * 11);
    step(now); if (now > 60000) spin = false; if (spin && !fly && !tour && mode === 'whole') { const s = new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)); s.theta = .52 + Math.sin(now / 5200) * .3; cam.position.setFromSpherical(s).add(ctl.target); }
    ctl.update();
    for (const id of ORDER) {
      const L = layers[id]; L.y += (L.ty - L.y) * k; L.fade += (L.tf - L.fade) * k; L.g.position.y = L.y; L.g.visible = L.fade > .015; if (!L.g.visible) continue; setFade(L.mats, L.fade); if (L.sheet) { L.pf = (L.pf ?? 1) + ((PART[focus] || (tour && L.tf < 1) ? 0 : 1) - (L.pf ?? 1)) * k; L.sheet.material.opacity = L.fade * L.pf; if (L.rim) { L.plate.material.opacity = .3 * L.fade * (.12 + .88 * L.pf); L.rim.material.opacity = .92 * L.fade * (.12 + .88 * L.pf); } }
      if (L.rim) L.rim.material.emissiveIntensity = (dark ? .55 : .25) + (tour?.cross && id === 'krn' ? .8 * Math.max(0, Math.sin(now / 260)) : 0);
      for (const p of L.parts) { p.lift += (p.tl - p.lift) * q; p.fade += (p.tf - p.fade) * k; p.now = p.now ?? p.live; if (now > (p.hold || 0)) p.now += (p.live - p.now) * q; const s = .55 + .45 * p.now; p.g.scale.set(s, s, s); p.g.position.y = p.y0 + p.lift; setFade(p.mats, L.fade * p.fade * (.35 + .65 * p.now)); }
    }
    mac.y += (mac.ty - mac.y) * k; mac.fade += (mac.tf - mac.fade) * k; mac.g.position.y = mac.y; mac.g.visible = mac.fade > .02; { const go = shutLid ? 1.571 : -.2; lid.rotation.x += (go - lid.rotation.x) * k * .7; lid.position.y = .2 + .24 * Math.max(0, lid.rotation.x) / 1.571; } setFade(mac.mats, mac.fade);
    if (tour) {
      const u = reduced ? 1 : Math.min(1, (now - born) / 1500), loop = reduced ? .5 : ((now - born) / 1500) % 1.25, e = Math.min(1, loop); curve.m.geometry.setDrawRange(0, Math.floor(curve.m.userData.n * u / 48) * 48); ball.visible = true; curve.c.getPoint(e < .5 ? 2 * e * e : 1 - (-2 * e + 2) ** 2 / 2, ball.position);
      [tour.from, tour.to].forEach((id, i) => { const r = rings[i], p = anchor(id); r.visible = id !== 'display' && !(id === 'input'); r.position.set(p.x, (parts[id] ? layers[parts[id].layer].y + .06 : p.y), p.z); r.scale.setScalar(radius(id) * (i && !reduced ? 1 + .08 * Math.sin(now / 200) : 1)); r.material.opacity = i ? 1 : .55; });
    } else { ball.visible = false; rings.forEach(r => { r.visible = false; }); const p = parts[sel], r = rings[1]; if (p && mode === 'whole') { r.visible = true; r.position.set(p.x, layers[p.layer].y + .06, p.z); r.scale.setScalar(radius(sel)); r.material.opacity = 1; } }
    if (mode === 'screen') lab.drivers.head.position.x = reduced ? 0 : -5 + (now / 450) % 10;
    if (mode === 'security') lab.mac.cubes.forEach((c, i) => { c.position.x += (lab.mac.goal[i].x - c.position.x) * (reduced ? 1 : 1 - Math.exp(-dt * 2.2)); });
    gl.render(scene, cam); placeTags(); frames.push(performance.now() - now); if (frames.length > 240) frames.shift();
  }
  for (const id in parts) parts[id].mats = mats(parts[id].g);

  /* ---------- touch, mouse, keys ---------- */
  const ray = new THREE.Raycaster(), hitAt = e => { const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam);
    const seen = o => { for (let n = o; n; n = n.parent) if (!n.visible) return false; const u = o.userData; if (u.part) { const p = parts[u.part]; return layers[p.layer].fade > .5 && p.fade > .4; } if (u.layer) return layers[u.layer].fade > .5; return mac.fade > .5; };
    const all = ray.intersectObjects(picks, false).filter(h => seen(h.object)); return all.find(h => h.object.userData.part || h.object.userData.screen) && all.find(h => !h.object.userData.layer) || all[0]; };
  let down = null, hover = null;
  canvas.addEventListener('pointerdown', e => { down = {x: e.clientX, y: e.clientY}; });
  canvas.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7) return; down = null; const h = hitAt(e); if (!h) return; const u = h.object.userData;
    if (u.screen) { const x = h.uv.x * 1280, y = (1 - h.uv.y) * 800, z = [...hits].reverse().find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h); if (z) on.act(z.act, z.arg); else on.mac('display'); }
    else if (u.part) on.part(u.part); else if (u.layer) on.layer(u.layer); else if (u.mac) on.mac(u.mac); });
  canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons) return; const h = hitAt(e), id = h?.object.userData.part || null; canvas.style.cursor = h ? 'pointer' : 'grab'; if (id !== hover) { hover = id; on.hover(id); } });
  canvas.addEventListener('keydown', e => { const s = new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)), k = {ArrowLeft: [-.14, 0, 1], ArrowRight: [.14, 0, 1], ArrowUp: [0, -.1, 1], ArrowDown: [0, .1, 1], '+': [0, 0, .88], '=': [0, 0, .88], '-': [0, 0, 1.14]}[e.key]; if (!k) return; e.preventDefault(); spin = false; fly = null; s.theta += k[0]; limits(true); s.phi = Math.max(ctl.minPolarAngle, Math.min(ctl.maxPolarAngle, s.phi + k[1])); s.radius = Math.max(ctl.minDistance, Math.min(ctl.maxDistance, s.radius * k[2])); cam.position.setFromSpherical(s).add(ctl.target); wake(); });

  const api = {
    size(w, h, i) { const same = w === vw && h === vh && ['t', 'r', 'b', 'l'].every(k => Math.abs(i[k] - inset[k]) < 2); inset.box = i.box; if (same) return; const first = vw === 1; vw = w; vh = h; inset = i; cam.aspect = w / h; gl.setSize(w, h, false); lens(); cam.updateProjectionMatrix(); if (shot && !first) aim(500); wake(); },
    theme(d) { dark = d; scene.environmentIntensity = d ? .55 : .95; sun.intensity = d ? 1.1 : 1.7; padMat.color.set(d ? '#5a3a45' : '#fbe6ec'); ORDER.forEach(id => print(layers[id])); wake(); },
    view(m, f = null, ms) { mode = m; focus = f; if (m !== 'whole' || f) { spin = false; open = true; } arrange(); aim(ms); },
    select(id) { sel = id; arrange(); },
    get open() { return open; }, setOpen(o, ms = 1500) { open = o; arrange(); aim(ms); },
    tour(t) { const was = tour; wires.children.slice().forEach(m => { m.geometry.dispose(); m.material.dispose(); wires.remove(m); }); if (!t) { tour = null; if (was) { arrange(); aim(); } return; }
      spin = false; open = true; focus = null; mode = 'whole'; const u = x => ['app', 'fw', 'svc'].includes(PART[x].layer); tour = {...t, cross: u(t.from) !== u(t.to)}; arrange(); t.trail.forEach(([a, b]) => wire(a, b, false)); curve = wire(t.from, t.to, true); born = performance.now(); aim(1200); },
    tags: setTags, anchor, local,
    at: id => () => { const p = parts[id]; if (!p) return anchor(id); return pv.set(p.x, layers[p.layer].y + p.y0 + p.top * .9 + p.lift, p.z); },
    edge: id => () => {                                   // the corner of this layer that is furthest left on screen right now
      let best = null, left = 9; for (const x of [-1, 1]) for (const z of [-1, 1]) { const c = V(x * W / 2, layers[id].y, z * D / 2), s = c.clone().project(cam).x; if (s < left) { left = s; best = c; } } return best; },
    screen(w) { mw = w; drawScreen(w); if (shown) wake(300); },
    running(id, pid) { const p = parts[id]; if (!p || p.pid === pid) return; if (p.pid && pid && !reduced) { p.now = 0; p.hold = performance.now() + 900; } p.pid = pid; p.live = pid ? 1 : 0; wake(2600); },   // a new pid pops up in the old one's place
    gpu(on) { gpuCells.forEach((m, i) => m.color.set(on && i % 3 !== 1 ? HOT : '#46535a')); },
    sync(id, ...a) { sync[id](...a); wake(mode === 'whole' ? 30 : 300); }, live(b) { live = b; wake(); }, onTick(f) { tick = f; },
    stats: () => { const s = [...frames].sort((a, b) => a - b); return {calls: gl.info.render.calls, tris: gl.info.render.triangles, median: s[s.length >> 1], p95: s[Math.floor(s.length * .95)]}; },
    wake, calm() { spin = false; }
  };
  cam.position.setFromSpherical(new THREE.Spherical(60, 1.2, 1.4)); ctl.target.set(0, 4, 0); requestAnimationFrame(frame); return api;
}
window.createStage = create; window.dispatchEvent(new Event('stage-ready'));
