/* Printed things on the MacBook Pro: key legends, chip markings, the words on the bottom plate. */
import * as THREE from 'three';
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const FONT = 'Inter, -apple-system, "Helvetica Neue", Arial, sans-serif', tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };

/* Symbols on a 24 by 24 grid, y down, drawn with a thin line. f: filled instead. */
const sun = (r, a, b) => { let d = `M${12 + r} 12a${r} ${r} 0 1 1 ${-2 * r} 0a${r} ${r} 0 1 1 ${2 * r} 0`; for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4; d += `M${12 + Math.cos(t) * a} ${12 + Math.sin(t) * a}L${12 + Math.cos(t) * b} ${12 + Math.sin(t) * b}`; } return d; };
const SPK = 'M3 9.5h3.5L11 6v12l-4.500-3.500H3z';
const SYM = {
  'bright-': [sun(3.4, 6.6, 7.2)], 'bright+': [sun(3.8, 7, 9.8)], mission: ['M3 6h8v5H3zM3 14h8v4H3zM14.500 6H21v12h-6.500z'], search: ['M16 10.500a6 6 0 1 1-12 0a6 6 0 1 1 12 0M14.500 15l6 6'], mic: ['M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM6 11v1a6 6 0 0 0 12 0v-1M12 18v3.500M9 21.500h6'],
  moon: ['M10 3.500a8.700 8.700 0 1 0 10.500 11.500A8 8 0 0 1 10 3.500z'], back: ['M12 6.500v11L3 12zM21.500 6.500v11L12.500 12z'], forward: ['M12 6.500v11l9-5.500zM2.500 6.500v11l9-5.500z'], play: ['M2.500 6v12l10-6zM16 6v12M20.500 6v12'],
  mute: [SPK], 'vol-': [SPK + 'M14 9.500q2 2.500 0 5'], 'vol+': [SPK + 'M14 9.500q2 2.500 0 5M16.800 7.500q3.500 4.500 0 9M19.600 5.500q5 6.500 0 13'],
  globe: ['M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0M3 12h18M12 3v18M12 3q-9 9 0 18M12 3q9 9 0 18M4.800 7q7 3 14.400 0M4.800 17q7-3 14.400 0'], control: ['M5 14.500l7-7 7 7'], option: ['M2.500 5.500H9l6.500 13h6M14 5.500h7.500'],
  command: ['M9 9V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3z'], left: ['M17 6v12L6 12z', 1], right: ['M7 6v12l11-6z', 1], up: ['M6 17h12L12 6z', 1], down: ['M6 7h12l-6 11z', 1]
};
export function symbol(g, name, cx, cy, size, line = 1.5) { const [d, fill] = SYM[name]; g.save(); g.translate(cx - size / 2, cy - size / 2); g.scale(size / 24, size / 24); g.lineWidth = line; g.lineJoin = g.lineCap = 'round'; const p = new Path2D(d); fill ? g.fill(p) : g.stroke(p); g.restore(); }

/* All 78 legends on one picture that covers the keyboard opening. s: dots per mm. Places read off a straight-down photo. */
export function legends(M, s) {
  const w = M.WELL, [c, g] = canvas(Math.round((w.x1 - w.x0) * s), Math.round((w.y1 - w.y0) * s)), t = tex(c); g.scale(s, s);
  t.userData = {draw() { g.fillStyle = '#121215'; g.fillRect(0, 0, 999, 999); g.fillStyle = g.strokeStyle = '#e9ebf0'; g.textBaseline = 'alphabetic';
    const word = (x, y, str, px, wt = 400, al = 'center') => { g.font = `${wt} ${px}px ${FONT}`; g.textAlign = al; g.fillText(str, x, y); };
    for (const k of M.KEYS) { const f = k.face, x = k.x - w.x0, y = w.y1 - k.y, L = x - k.w / 2, R = x + k.w / 2, B = y + k.d / 2;
      if (f.fn) { symbol(g, f.sym, x, y - 2.4, 4, 1.7); word(x, B - 3, f.fn, 2.15, 500); }
      else if (f.corner) word(f.side < 0 ? L + 2.8 : R - 2.8, B - 3.3, f.corner, 3.2, 400, f.side < 0 ? 'left' : 'right');
      else if (f.top) { word(x, y - 1.7, f.top, 3.5); word(x, B - 2.9, f.main, /[0-9]/.test(f.main) ? 5 : 4.6); }
      else if (f.main) { word(x, y + 1.9, f.main, 5.6); if (/[FJ]/.test(f.main)) { g.globalAlpha = .28; g.fillRect(x - 1.7, B - 3.2, 3.4, .5); g.globalAlpha = 1; } }
      else if (f.sym === 'globe') { symbol(g, 'globe', L + 4.6, B - 5.2, 5, 1.3); word(R - 2.3, B - k.d + 5.3, 'fn', 3.3, 400, 'right'); }
      else if (f.word) { const e = f.side; symbol(g, f.sym, e < 0 ? L + 4.7 : R - 4.7, B - k.d + 4.2, 4.2, 1.6); word(x, B - 3.2, f.word, 3.25); }
      else if (f.sym) symbol(g, f.sym, x, y, 3.2); }
    t.needsUpdate = true; }}; t.userData.draw(); return t;
}
/* The name under the Mac is pressed into the metal, not printed: only its lit and shaded edges show. */
export function plateText(aniso) { const [c, g] = canvas(1280, 320); g.textAlign = 'center'; g.font = `500 150px ${FONT}`; for (const [d, col] of [[4, 'rgba(255,255,255,.30)'], [-4, 'rgba(0,0,0,.42)']]) { g.fillStyle = col; g.fillText('MacBook Pro', 640, 210 + d); } g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.86)'; g.fillText('MacBook Pro', 640, 210); const t = tex(c); t.anisotropy = aniso; return t; }
export function smallText(aniso) { const [c, g] = canvas(2048, 64); g.textAlign = 'center'; g.font = `500 34px ${FONT}`; g.fillStyle = 'rgba(30,31,36,.5)'; g.fillText('Designed by Apple in California   Assembled in China   Model A2442', 1024, 44); const t = tex(c); t.anisotropy = aniso; return t; }
export function chipText(lines, ratio) { const w = 512, h = Math.round(w / ratio), [c, g] = canvas(w, h); g.textAlign = 'center'; g.fillStyle = 'rgba(30,32,40,.7)'; const px = Math.min(h / lines.length * .72, w / Math.max(...lines.map(l => l.length)) * 1.45); g.font = `600 ${px}px ${FONT}`; lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - lines.length / 2) * px * 1.2 + px * .95)); const t = tex(c); t.anisotropy = 4; return t; }
export function dot(k) { const [c, g] = canvas(64, 64); g.fillStyle = '#050507'; g.beginPath(); g.arc(32, 32, 32 * k, 0, 7); g.fill(); const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
/* The fine speckle of blasted aluminum, as small changes in how sharply it reflects. */
/* Surfaces for the parts beside the board: soft foil battery cells with a sealed rim, fan covers and the flattened heat pipe. One picture, laid over the whole Mac in millimeters. No invented print. */
export function workTexture(M, W, D, PIPE, small) {
  const k = small ? 5 : 8, c = document.createElement('canvas'); c.width = 312 * k; c.height = 222 * k; const g = c.getContext('2d'); g.fillStyle = '#b4b4b4'; g.fillRect(0, 0, c.width, c.height); g.setTransform(k, 0, 0, -k, c.width / 2, c.height / 2);
  let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (const b of M.BATTERY) { const w = b.x1 - b.x0, h = b.y1 - b.y0; g.save(); g.beginPath(); g.roundRect(b.x0, b.y0, w, h, 2.4); g.clip();
    const v = g.createLinearGradient(b.x0, b.y0, b.x1, b.y1); v.addColorStop(0, '#9a9a9a'); v.addColorStop(.42, '#d8d8d8'); v.addColorStop(.58, '#a8a8a8'); v.addColorStop(1, '#888'); g.fillStyle = v; g.fillRect(b.x0, b.y0, w, h);
    for (let i = 0; i < 26; i++) { const x = b.x0 + rnd() * w, y = b.y0 + rnd() * h, r = 4 + rnd() * 12, q = g.createRadialGradient(x, y, 0, x, y, r), a = .05 + rnd() * .06, l = i % 2 ? '255,255,255' : '0,0,0'; q.addColorStop(0, `rgba(${l},${a})`); q.addColorStop(1, `rgba(${l},0)`); g.fillStyle = q; g.fillRect(b.x0, b.y0, w, h); }
    g.lineWidth = .35; g.strokeStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.roundRect(b.x0 + 2.3, b.y0 + 2.3, w - 4.6, h - 4.6, 1.6); g.stroke(); g.lineWidth = .5; g.strokeStyle = 'rgba(0,0,0,.7)'; g.beginPath(); g.roundRect(b.x0 + 2.8, b.y0 + 2.8, w - 5.6, h - 5.6, 1.4); g.stroke(); g.restore(); }
  for (const f of M.FANS) { const q = g.createRadialGradient(f.x, f.y, f.eye, f.x, f.y, 42); q.addColorStop(0, '#fff'); q.addColorStop(.12, '#a2a2a2'); q.addColorStop(.6, '#c4c4c4'); q.addColorStop(1, '#8a8a8a'); g.fillStyle = q; g.beginPath(); g.arc(f.x, f.y, 42, 0, 7); g.fill(); g.lineWidth = .4; g.strokeStyle = 'rgba(0,0,0,.55)'; for (const r of [f.eye + 1.6, 30.5]) { g.beginPath(); g.arc(f.x, f.y, r, 0, 7); g.stroke(); } }
  g.lineCap = 'butt'; g.lineJoin = 'round'; for (const [w, l] of [[12, '#6e6e6e'], [9, '#a8a8a8'], [6.4, '#d2d2d2'], [2.6, '#fff']]) { g.lineWidth = w; g.strokeStyle = l; g.beginPath(); PIPE.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); }
  const t = tex(c); t.anisotropy = 8; return t;
}
export function grainTexture() { const n = 256, d = new Uint8Array(n * n * 4); let s = 9; for (let i = 0; i < n * n; i++) { s = s * 16807 % 2147483647; d[i * 4 + 1] = 205 + s % 50; d[i * 4 + 3] = 255; } const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(.06, .06); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
/* The light around the Mac: soft white panels overhead and to the sides, with cyan and violet at the edges. */
export function studio(gl, scene) {
  const st = new THREE.Scene(); st.add(new THREE.Mesh(new THREE.SphereGeometry(120, 32, 16), new THREE.MeshBasicMaterial({color: '#5b5d64', side: THREE.BackSide}))); const lamp = (x, y, z, w, h, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); st.add(m); };
  lamp(16, 34, -40, 16, 7, '#ffffff', 6); lamp(-24, 42, 14, 46, 40, '#ffffff', 5); lamp(34, 34, -8, 22, 34, '#fbfaff', 3); lamp(0, 16, -52, 100, 26, '#f8f9ff', 2.6); lamp(56, 10, 10, 14, 40, '#ddd4ff', 1.9); lamp(-58, 10, 0, 12, 46, '#dcf1ff', 1.9); lamp(0, 14, 60, 90, 20, '#fcfcff', 2.4); lamp(-14, -46, 16, 50, 34, '#ffffff', 1.9); lamp(28, -40, -20, 30, 30, '#fafaff', 1.4);
  const paint = () => { const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(st, .015, 1, 200).texture; pm.dispose(); }; paint(); gl.domElement.addEventListener('webglcontextrestored', paint);
}
export const fonts = async () => { try { await Promise.all([400, 500, 600].map(async w => document.fonts.add(await new FontFace('Inter', `url(https://cdn.jsdelivr.net/npm/@fontsource/inter@5.1.0/files/inter-latin-${w}-normal.woff2)`, {weight: '' + w}).load()))); } catch { /* the system font does the job */ } };
