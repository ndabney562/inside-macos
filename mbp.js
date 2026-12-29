/* The MacBook Pro itself, made from the measurements in mbpdata.js and mbptrace.js. Everything inside `root` is in millimeters: x right, y back, z up. */
import * as THREE from 'three';
import {mergeGeometries, toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {legends, plateText, smallText, chipText, grainTexture, workTexture, dot} from './mbpart.js';

const M = globalThis.MBP, T = globalThis.MBPTRACE, V2 = (x, y) => new THREE.Vector2(x, y), {PI} = Math;

/* ---- shapes ---- */
const rr = (x0, y0, x1, y1, r, P = THREE.Shape) => { const s = new P(); r = Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2); s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.absarc(x1 - r, y0 + r, r, -PI / 2, 0); s.lineTo(x1, y1 - r); s.absarc(x1 - r, y1 - r, r, 0, PI / 2); s.lineTo(x0 + r, y1); s.absarc(x0 + r, y1 - r, r, PI / 2, PI); s.lineTo(x0, y0 + r); s.absarc(x0 + r, y0 + r, r, PI, PI * 1.5); return s; };
const circle = (x, y, r, P = THREE.Shape) => { const s = new P(); s.absarc(x, y, r, 0, PI * 2); return s; };
const poly = pts => new THREE.Shape(pts.map(p => V2(...p)));
const plain = g => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); q.clearGroups(); return q; };
/* Rounded edges shade smoothly; faces that lie flat stay perfectly flat. */
const crease = (g, a = .7) => { const c = toCreasedNormals(g, a), p = c.attributes.position, n = c.attributes.normal, A = new THREE.Vector3(), Q = new THREE.Vector3(), C = new THREE.Vector3(); for (let i = 0; i < p.count; i += 3) { A.fromBufferAttribute(p, i); Q.fromBufferAttribute(p, i + 1).sub(A); C.fromBufferAttribute(p, i + 2).sub(A); Q.cross(C).normalize(); if (Math.abs(Q.z) > .9995) for (let k = 0; k < 3; k++) n.setXYZ(i + k, 0, 0, Math.sign(Q.z)); } return c; };
/* A flat piece from height z0 to z1, its edges rounded by b. */
const slab = (shape, z0, z1, b = 0, seg = 8, bs = 2) => { const g = new THREE.ExtrudeGeometry(shape, {depth: Math.max(.001, z1 - z0 - 2 * b), curveSegments: seg, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: bs}); g.translate(0, 0, z0 + b); return crease(plain(g)); };
const box = (x0, y0, z0, x1, y1, z1) => plain(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
const cyl = (x, y, z0, z1, r, r2 = r, seg = 32) => plain(new THREE.CylinderGeometry(r2, r, z1 - z0, seg).rotateX(PI / 2).translate(x, y, (z0 + z1) / 2));
const barrel = (x0, x1, y, z, r) => plain(new THREE.CylinderGeometry(r, r, x1 - x0, 28).rotateZ(PI / 2).translate((x0 + x1) / 2, y, z));
/* Points round a rounded rectangle, counter-clockwise from the right side, each with its outward direction. */
const rim = (w, d, r, n = 12) => { const o = []; for (const [cx, cy, a] of [[w / 2 - r, d / 2 - r, 0], [-w / 2 + r, d / 2 - r, PI / 2], [-w / 2 + r, -d / 2 + r, PI], [w / 2 - r, -d / 2 + r, PI * 1.5]]) for (let i = 0; i <= n; i++) { const t = a + i / n * PI / 2; o.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r, Math.cos(t), Math.sin(t)]); } return o; };
/* A skin that follows the rim through a list of [inset, height]. from/to pick part of the rim. */
const skin = (pts, prof, closed = true) => { const pos = [], n = pts.length, at = (i, k) => { const p = pts[i % n], [d, z] = prof[k]; return [p[0] - p[2] * d, p[1] - p[3] * d, z]; }; for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < prof.length - 1; k++) { const a = at(i, k), b = at(i + 1, k), c = at(i + 1, k + 1), d = at(i, k + 1); pos.push(...a, ...b, ...c, ...a, ...c, ...d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.computeVertexNormals(); return crease(g); };
/* A flat strip w wide and h thick along a smooth line of [x, y, z] points. */
const strip = (pts, w, h, n = 90) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', .5), pos = [], ring = []; for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), t = c.getTangentAt(i / n), s = new THREE.Vector3(-t.y, t.x, 0).normalize(), q = []; for (const [a, b] of [[-1, -.55], [-.93, -1], [.93, -1], [1, -.55], [1, .55], [.93, 1], [-.93, 1], [-1, .55]]) q.push([p.x + s.x * a * w / 2, p.y + s.y * a * w / 2, p.z + b * h / 2]); ring.push(q); }
  for (let i = 0; i < n; i++) for (let k = 0; k < 8; k++) { const a = ring[i][k], b = ring[i][(k + 1) % 8], d = ring[i + 1][k], e = ring[i + 1][(k + 1) % 8]; pos.push(...a, ...e, ...d, ...a, ...b, ...e); } for (const [q, f] of [[ring[0], 1], [ring[n], 0]]) for (let k = 1; k < 7; k++) pos.push(...q[0], ...q[f ? k + 1 : k], ...q[f ? k : k + 1]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.computeVertexNormals(); return crease(g, .6); };
const mapUV = (g, x0, y0, x1, y1) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) - x0) / (x1 - x0), (p.getY(i) - y0) / (y1 - y0)); return g; };
/* How far the lower edge of the case has curved in at height z. */
const CX = 5.1, CZ = 5.7, curl = z => z >= CZ ? 0 : Math.max(0, CX * (1 - Math.sqrt(1 - ((CZ - z) / CZ) ** 2)) - .12);

/* Apple's logo, drawn for the lid: 0..100 wide, y up. */
const logo = () => { const s = new THREE.Shape(); s.moveTo(50, 84); s.bezierCurveTo(56, 84, 64, 91, 75, 90); s.bezierCurveTo(83, 89.5, 90, 86, 95, 78); s.bezierCurveTo(78, 67, 81, 42, 99, 34); s.bezierCurveTo(94, 19, 84, 1, 72, .6); s.bezierCurveTo(64, .3, 61, 5.5, 51, 5.5); s.bezierCurveTo(41, 5.5, 37, .4, 30, .3); s.bezierCurveTo(16, 0, 1, 27, 1, 50); s.bezierCurveTo(1, 75, 16, 89, 31, 89); s.bezierCurveTo(40, 89, 45, 84, 50, 84); const l = new THREE.Shape(); l.moveTo(50.5, 93); l.bezierCurveTo(49, 106, 61, 119, 73, 120); l.bezierCurveTo(75, 107, 63, 93, 50.5, 93); return [s, l]; };

const PIPE = [[-126, 82, 3], [-90, 81.5, 3], [-62, 80, 3], [-48, 71, 3], [-36, 55, 3], [-20, 45, 3], [0, 43, 3], [20, 45, 3], [36, 55, 3], [48, 71, 3], [62, 80, 3], [90, 81.5, 3], [126, 82, 3]];   // the heat pipe's path, in millimeters
export function build({small = false, aniso = 4, finish = 'gray'} = {}) {
  const P = THREE.MeshPhysicalMaterial, S = THREE.MeshStandardMaterial, grain = grainTexture(), work = workTexture(M, M.W, M.D, PIPE, small), tint = {gray: '#7a7c81', silver: '#c4c7cc'}, shiny = {gray: '#6a6d75', silver: '#a4a7ae'}, scoop = {gray: '#37393d', silver: '#7d8086'};
  const mat = {
    alu: new S({color: tint[finish], metalness: 1, roughness: .4, roughnessMap: grain}), scoop: new S({color: scoop[finish], metalness: 1, roughness: .62}), aluIn: new S({color: '#8d9096', metalness: 1, roughness: .5}),
    pad: new P({color: tint[finish], metalness: .75, roughness: .36, clearcoat: .35, clearcoatRoughness: .35}), polish: new S({color: shiny[finish], metalness: 1, roughness: .1}),
    black: new S({color: '#111114', metalness: .1, roughness: .62}), film: new P({color: '#3a3d45', metalness: .35, roughness: .42, clearcoat: .25, clearcoatRoughness: .4}), rubber: new S({color: '#15161a', roughness: .6}),
    hole: new THREE.MeshBasicMaterial({color: '#040406'}), pcb: new P({color: '#0b1016', metalness: .1, roughness: .45, clearcoat: .5, clearcoatRoughness: .3}), shield: new S({color: '#303239', metalness: .8, roughness: .48}),
    screw: new S({color: '#54565c', metalness: 1, roughness: .32}), steel: new S({color: '#c9ccd2', metalness: 1, roughness: .3}), hub: new P({color: '#6d7077', metalness: 1, roughness: .4, anisotropy: 1, anisotropyRotation: PI / 2}), gold: new S({color: '#b3aa92', metalness: 1, roughness: .35}), copper: new S({color: '#66605f', metalness: 1, roughness: .35}),
    chip: new P({color: '#101115', roughness: .5, clearcoat: .3, clearcoatRoughness: .4}), spread: new S({color: '#b4b7be', metalness: 1, roughness: .36}), dram: new P({color: '#141a30', roughness: .42, clearcoat: .35, clearcoatRoughness: .35}), flash: new P({color: '#a9a7a2', metalness: .25, roughness: .5}),
    cell: new P({color: '#2b2d34', metalness: .1, roughness: .46, clearcoat: .8, clearcoatRoughness: .25, map: work}), pipe: new S({color: '#878b96', metalness: .9, roughness: .34, map: work}), fan: new P({color: '#3d4048', metalness: .4, roughness: .42, clearcoat: .3, clearcoatRoughness: .35, map: work}),
    glass: new P({color: '#050506', metalness: 0, roughness: .3, specularIntensity: .25, clearcoat: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 8}), chin: new S({color: '#0c0c0f', metalness: .2, roughness: .36})
  };
  const root = new THREE.Group(), part = {}, bits = new Map();
  const group = (n, parent = root) => { if (!part[n]) { part[n] = new THREE.Group(); part[n].name = n; part[n].userData.part = n; parent.add(part[n]); } return part[n]; };
  const add = (n, m, ...g) => { const k = n + '|' + m; if (!bits.has(k)) bits.set(k, []); bits.get(k).push(...g); };

  /* ---- aluminum body ---- */
  const {W, D, BASE, R, WELL: w, PAD: p, NOTCH: nt, HINGE: h} = M, back = D / 2, side = W / 2, flat = 4.3, top = BASE;
  const deck = (() => { const s = new THREE.Shape(), a = back - R, b = side - R, f = 2.3; s.moveTo(-b, -back); s.lineTo(-nt.x - 1.5, -back); s.quadraticCurveTo(-nt.x, -back, -nt.x + .6, -back + f * .7); s.quadraticCurveTo(-nt.x + 1.4, -back + f, -nt.x + 3, -back + f); s.lineTo(nt.x - 3, -back + f); s.quadraticCurveTo(nt.x - 1.4, -back + f, nt.x - .6, -back + f * .7); s.quadraticCurveTo(nt.x, -back, nt.x + 1.5, -back);
    s.lineTo(b, -back); s.absarc(b, -a, R, -PI / 2, 0); s.lineTo(side, a); s.absarc(b, a, R, 0, PI / 2); s.lineTo(h.x1, back); s.lineTo(h.x1, h.strip); s.lineTo(-h.x1, h.strip); s.lineTo(-h.x1, back); s.lineTo(-b, back); s.absarc(-b, a, R, PI / 2, PI); s.lineTo(-side, -a); s.absarc(-b, -a, R, PI, PI * 1.5);
    s.holes.push(rr(w.x0, w.y0, w.x1, w.y1, w.r, THREE.Path), rr(p.x0 - .3, p.y0 - .3, p.x1 + .3, p.y1 + .3, p.r + .3, THREE.Path)); return s; })();
  add('case', 'alu', slab(deck, 10.1, top, .28, 14, 3));
  const round = rim(W, D, R), arcs = [0, 1, 2, 3].map(i => round.slice(i * 13, i * 13 + 13));
  for (const a of arcs) add('case', 'alu', skin(a, [[0, flat], [0, 10.4]], false));
  const low = [[1.6, flat]]; low.length = 0; for (let i = 0; i <= 12; i++) { const t = i / 12 * 1.02, z = CZ * (1 - Math.sin(t)); if (z <= flat && curl(z) <= 3.6) low.push([curl(z), z]); } low.unshift([0, flat]);
  add('case', 'alu', skin(round, [[low.at(-1)[0] + 1.6, low.at(-1)[1] + .4], low.at(-1), ...low.slice(0, -1).reverse()]));
  /* straight walls with their openings: drawn flat, then stood up */
  const wall = (shape, turn, x, y) => slab(shape, 0, 1.3, 0).applyMatrix4(new THREE.Matrix4().makeBasis(...turn).setPosition(x, y, 0)), X = (a, b, c) => new THREE.Vector3(a, b, c);
  for (const s of [-1, 1]) { const f = rr(-(back - R), flat, back - R, 10.4, 0); for (const q of M.PORTS) if (q.side === s) f.holes.push(q.id === 'hdmi' ? (() => { const a = new THREE.Path(), x = q.w / 2, z = q.h / 2; a.moveTo(q.y - x + 1.9, q.z - z); a.lineTo(q.y + x - 1.9, q.z - z); a.lineTo(q.y + x, q.z - z + 1.6); a.lineTo(q.y + x, q.z + z); a.lineTo(q.y - x, q.z + z); a.lineTo(q.y - x, q.z - z + 1.6); return a; })() : rr(q.y - q.w / 2, q.z - q.h / 2, q.y + q.w / 2, q.z + q.h / 2, q.id === 'sd' ? 1 : q.h / 2, THREE.Path));
    add('case', 'alu', s > 0 ? wall(f, [X(0, 1, 0), X(0, 0, 1), X(1, 0, 0)], side - 1.3, 0) : wall(f, [X(0, 1, 0), X(0, 0, 1), X(1, 0, 0)], -side, 0));
    add('case', 'hole', box(s * (side - curl(1.7)) - .45, M.VENT.y0, 1.25, s * (side - curl(1.7)) + .45, M.VENT.y1, 2.15)); }
  { const b = side - R, f = new THREE.Shape(), z = 10.4, l = z - nt.h; f.moveTo(-b, flat); f.lineTo(b, flat); f.lineTo(b, z); f.lineTo(nt.x + 1.5, z); f.quadraticCurveTo(nt.x - .6, z, nt.x - 1.6, l + .5); f.quadraticCurveTo(nt.x - 2.2, l, nt.x - 3.4, l); f.lineTo(-nt.x + 3.4, l); f.quadraticCurveTo(-nt.x + 2.2, l, -nt.x + 1.6, l + .5); f.quadraticCurveTo(-nt.x + .6, z, -nt.x - 1.5, z); f.lineTo(-b, z);
    add('case', 'alu', wall(f, [X(1, 0, 0), X(0, 0, 1), X(0, -1, 0)], 0, -back + 1.3));
    const g = plain(new THREE.PlaneGeometry(nt.x * 2, 5)); g.rotateX(.93); g.translate(0, -back + 1.5, 9.7); add('case', 'scoop', g);
    for (const s of [-1, 1]) add('case', 'alu', box(s * (h.x1 + b) / 2 - (b - h.x1) / 2, back - 1.3, flat, s * (h.x1 + b) / 2 + (b - h.x1) / 2, back, 10.4)); add('case', 'alu', box(-h.x1, back - 1.3, flat, h.x1, back, 6.2)); }
  /* inside faces, the shelf the board is screwed to, posts */
  add('case', 'film', slab(rr(-137.5, -18.5, 137.5, 97, 2), 8.7, 9, 0)); add('case', 'aluIn', box(-152, -21.6, 5.5, 152, -19.6, 10.1), box(-side + 1.3, -98, 8.6, -139, 98, 10.1), box(139, -98, 8.6, side - 1.3, 98, 10.1), box(-139, 97, 8.6, 139, 103, 10.1));
  for (const x of [-59.5, 59.5]) add('case', 'aluIn', slab(rr(x - 2.8, -61, x + 2.8, -27, 2.8), 4.2, 10.1), slab(rr(x - 2.8, -106, x + 2.8, -87, 2.8), 4.2, 10.1));
  for (const x of [-59.5, 59.5]) for (const y of [-30, -37, -44, -58, -93, -100]) add('case', 'black', cyl(x, y, 3.8, 4.3, 1.5, 1.5, 18));
  for (const [x, y] of M.SCREWS) add('case', 'aluIn', cyl(x, y, 1.6, 10, 2.6, 2.6, 20)); 
  /* ribbon that brings the keyboard's signals to the board, and Touch ID's */
  add('case', 'black', box(-34, -16, 8.2, -29.5, 82, 8.7), box(-46, 82, 8.2, -29.5, 87, 8.7));

  /* ---- keyboard ---- */
  add('keyboard', 'black', slab(rr(w.x0 + .15, w.y0 + .15, w.x1 - .15, w.y1 - .15, w.r), 9.1, 10, 0));
  { const f = rr(w.x0 + .1, w.y0 + .1, w.x1 - .1, w.y1 - .1, w.r); f.holes.push(rr(w.x0 + 1.5, w.y0 + 1.6, w.x1 - 1.5, w.y1 - 1.5, w.r - 1.2, THREE.Path)); add('keyboard', 'black', slab(f, 10, 11.1, .15)); }
  const ink = legends(M, small ? 9 : 14); ink.anisotropy = aniso; mat.key = new P({map: ink, emissiveMap: ink, emissive: '#ffffff', emissiveIntensity: .75, roughness: .58, metalness: 0, clearcoat: .12, clearcoatRoughness: .6, sheen: .2, sheenRoughness: .5});
  const keys = {}, kb = group('keyboard'); for (const k of M.KEYS) { const g = mapUV(slab(rr(k.x - k.w / 2, k.y - k.d / 2, k.x + k.w / 2, k.y + k.d / 2, 1.9), 10.25, 11.62, .32, 5, 2), w.x0, w.y0, w.x1, w.y1); g.translate(-k.x, -k.y, 0); const o = new THREE.Mesh(g, mat.key); o.position.set(k.x, k.y, 0); o.castShadow = false; o.receiveShadow = true; o.name = 'key-' + k.code; o.userData = {key: k.code, part: k.face.touch ? 'touchid' : 'keyboard'}; keys[k.code] = o; (k.face.touch ? group('touchid') : kb).add(o); }
  { const k = keys.TouchID, q = M.KEYS.find(x => x.face.touch), r = new THREE.Mesh(new THREE.RingGeometry(q.face.touch - .28, q.face.touch, 56).translate(0, 0, 11.635), new S({color: '#3c3d42', metalness: .9, roughness: .35})), d = new THREE.Mesh(new THREE.CircleGeometry(q.face.touch - .28, 56).translate(0, 0, 11.63), new P({color: '#0b0b0e', roughness: .5, specularIntensity: .5})); r.raycast = d.raycast = () => {}; k.add(d, r); }
  const caps = new THREE.Mesh(new THREE.CircleGeometry(.62, 18).translate(-133.1, 32.2, 11.63), new THREE.MeshBasicMaterial({color: '#55585c', toneMapped: false})); caps.position.set(-(-136.8 - 105.4) / 2, -28.1, 0); caps.raycast = () => {}; keys.CapsLock.add(caps);

  /* ---- speaker holes: one dot repeated, so far away they blend into a soft gray instead of flickering ---- */
  { const q = M.GRILLE, nx = Math.round((q.x1 - q.x0) / q.pitch) + 1, ny = Math.round((q.y1 - q.y0) / q.pitch) + 1, t = dot(q.hole / q.pitch); t.repeat.set(nx, ny); t.anisotropy = aniso; const m = new THREE.MeshBasicMaterial({map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2}); for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(nx * q.pitch, ny * q.pitch).translate(s * (q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2, top + .015), m); o.raycast = () => {}; o.name = 'grille'; group('case').add(o); const f = new THREE.Mesh(o.geometry, part.haze ||= new THREE.MeshBasicMaterial({color: '#050507', transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1})); f.raycast = () => {}; f.name = 'grille'; group('case').add(f); } }

  /* ---- trackpad, with its works underneath ---- */
  add('trackpad', 'pad', slab(rr(p.x0, p.y0, p.x1, p.y1, p.r), 10.5, 11.42, .12, 8, 2)); add('trackpad', 'black', slab(rr(p.x0 + .5, p.y0 + .5, p.x1 - .5, p.y1 - .5, 3), 9.9, 10.5));
  { const f = rr(-60, -97, 60, -30, 2); f.holes.push(rr(-48, -88, 48, -44, 1, THREE.Path)); add('trackpad', 'steel', slab(f, 9.55, 9.9, 0)); for (const x of [-54, 54]) for (const y of [-34, -93]) { add('trackpad', 'steel', slab(rr(x - 8, y - 5, x + 8, y + 5, 1.4), 9.3, 9.55, 0)); for (const d of [-4, 4]) add('trackpad', 'steel', cyl(x + d, y, 8.3, 9.3, 1.1, 1.1, 16)); }
    for (const x of [-20, -7, 7, 20]) add('trackpad', 'copper', box(x - (Math.abs(x) > 10 ? 4 : 6.2), -101, 8.6, x + (Math.abs(x) > 10 ? 4 : 6.2), -96, 9.6)); add('trackpad', 'steel', box(-27, -96, 8.4, 27, -92.5, 9.55)); for (const x of [-29, 29]) add('trackpad', 'black', cyl(x, -94, 8.2, 9.6, 3.4)), add('trackpad', 'steel', cyl(x, -94, 8, 8.2, 1.5, 1.5, 18));
    add('trackpad', 'chip', box(-34, -70, 9, -25, -61, 9.9), box(22, -66, 9.1, 28, -60, 9.9), box(30, -72, 9, 38, -64, 9.9)); let sd = 5; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 90; i++) { const c = i % 2 ? 29 : -30, x = c + (rnd() - .5) * 26, y = -66 + (rnd() - .5) * 30; if (Math.abs(x - c) < 9 && Math.abs(y + 66) < 7) continue; add('trackpad', i % 5 ? 'steel' : 'gold', box(x - .5, y - .3, 9.6, x + .5, y + .3, 9.9)); }
    add('trackpad', 'film', strip([[0, -60, 9.2], [0, -40, 8.4], [0, -22, 5], [0, -10, 4.4], [0, -4, 4.4]], 12, .3, 40)); }

  /* ---- bottom plate ---- */
  { const i0 = 3.75, prof = []; for (let i = 0; i <= 8; i++) { const z = 1.05 * (1 - i / 8) ** 1.6; prof.push([Math.max(i0, curl(z)), z]); } prof[0] = [i0, prof[0][1]]; const end = prof.at(-1)[0]; add('bottom', 'alu', skin(round, prof.slice().reverse()), slab(rr(-side + end, -back + end, side - end, back - end, R - end), 0, .9, 0, 12)); add('bottom', 'aluIn', slab(rr(-side + 5, -back + 5, side - 5, back - 5, 6), .9, 1.1, 0));
    for (const x of [-1, 1]) for (const y of [-1, 1]) add('bottom', 'rubber', slab(circle(x * M.FEET.x, y * M.FEET.y, M.FEET.r), -M.FEET.h, 0, .9, 48, 6)), add('bottom', 'scoop', (() => { const ring = circle(x * M.FEET.x, y * M.FEET.y, M.FEET.r + .7); ring.holes.push(circle(x * M.FEET.x, y * M.FEET.y, M.FEET.r - .1, THREE.Path)); return slab(ring, -.06, .02, 0, 48); })()); }
  const screws = group('screws'); for (const [x, y] of M.SCREWS) { const s = new THREE.Group(); s.position.set(x, y, 0); const star = new THREE.Shape(); for (let i = 0; i < 30; i++) { const a = i / 30 * PI * 2, r = .62 + .16 * Math.cos(a * 5); star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const hd = circle(0, 0, 1.65); hd.holes.push(new THREE.Path(star.getPoints().reverse()));
    s.add(new THREE.Mesh(mergeGeometries([slab(hd, -.03, .5, .08, 24, 2), cyl(0, 0, .5, 3.6, .8, .8, 16)]), mat.screw), new THREE.Mesh(cyl(0, 0, .3, .34, .9, .9, 16), mat.hole)); s.traverse(o => { o.userData.part = 'bottom'; }); screws.add(s); }
  for (const [t, w, d, y] of [[plateText(aniso), 68, 17, 3], [smallText(aniso), 96, 3, -84]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateY(PI).translate(0, y, -.02), new THREE.MeshBasicMaterial({map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2})); m.raycast = () => {}; group('bottom').add(m); }

  /* ---- logic board ---- */
  const z0 = 6, z1 = 7; add('board', 'pcb', slab(poly(T.outline), z0, z1, 0));
  { const all = [...T.bottom.map(c => [c, -1]), ...T.top.map(c => [c, 1])], im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new S({metalness: .45, roughness: .42}), all.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = X(0, 0, 1), k = new THREE.Color(); all.forEach(([c, s], i) => { const a = c[2] / 20, b = c[3] / 20, t = Math.min(1.35, .28 + Math.sqrt(a * b) * .16); im.setMatrixAt(i, m.compose(X(c[0] / 20, c[1] / 20, s < 0 ? z0 - t / 2 : z1 + t / 2), q.setFromAxisAngle(up, c[4] * PI / 180), X(a, b, t))); k.setRGB((c[5] >> 10 & 31) / 31, (c[5] >> 5 & 31) / 31, (c[5] & 31) / 31, THREE.SRGBColorSpace); im.setColorAt(i, k); });
    im.name = 'components'; im.userData.part = 'board'; im.castShadow = false; im.receiveShadow = true; group('board').add(im); }
  for (const s of M.SHIELDS) add('board', 'shield', slab(s.cut ? poly(s.cut) : rr(s.x0, s.y0, s.x1, s.y1, 1), z0 - 1.7, z0, .25, 4, 2));
  for (const [x, y] of [[-140.3, 97], [139.7, 97.2], [136.5, -19.6], [-136.9, -19.8], [-139, 20], [139.5, 20]]) add('board', 'steel', cyl(x, y, z0 - .7, z0 - .05, 2.1, 2.3, 24));
  /* Small print, readable from below with the hinge at the top, as on the real board. */
  const print = (n, map, x, y, w, d, z) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateY(PI).translate(x, y, z - .012), new THREE.MeshBasicMaterial({map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2})); o.raycast = () => {}; group(n, part.board).add(o); };
  group('board'); for (const n of ['ssd', 'soc', 'ram']) group(n, part.board);
  for (const c of M.CHIPS) { const up = c.side === 't'; add('ssd', 'flash', slab(rr(c.x - c.w / 2, c.y - c.d / 2, c.x + c.w / 2, c.y + c.d / 2, .3), up ? z1 : z0 - c.h, up ? z1 + c.h : z0, .06, 3, 1)); }
  /* The M1 Pro package: a gold frame on the board, then a metal lid with two openings where the memory chips sit. */
  { const s = M.SOC, l = s.lid, f = rr(-s.frame.x, s.frame.y0, s.frame.x, s.frame.y1, 1.5); f.holes.push(rr(-s.frame.x + 2, s.frame.y0 + 2.2, s.frame.x - 2, s.frame.y1 - 2.2, 1, THREE.Path)); add('soc', 'gold', slab(f, z0 - .9, z0, .1, 4, 1));
    const top = rr(-l.w / 2, s.y - l.d / 2, l.w / 2, s.y + l.d / 2, .8); for (const r of s.ram) { const k = .35; top.holes.push(rr(-r.w / 2 - k, r.y - r.d / 2 - k, r.w / 2 + k, r.y + r.d / 2 + k, .4, THREE.Path)); add('ram', 'dram', slab(rr(-r.w / 2, r.y - r.d / 2, r.w / 2, r.y + r.d / 2, .25), z0 - 1.55, z0 - .6, .05, 2, 1)); }
    add('soc', 'spread', slab(top, z0 - 1.6, z0 - .6, .08, 5, 2)); add('soc', 'chip', slab(rr(-l.w / 2 + .2, s.y - l.d / 2 + .2, l.w / 2 - .2, s.y + l.d / 2 - .2, .6), z0 - .6, z0, 0, 3, 1));
    const g = mergeGeometries(logo().map(q => slab(q, 0, .04, 0, 16))), k = 6.2 / 100; g.scale(k, k, 1); g.translate(-50 * k, -58 * k, 0); g.rotateY(PI); g.translate(0, s.logo, z0 - 1.6); add('soc', 'film', g); print('soc', chipText(['APL1103'], 5), 0, s.print, 7, 1.4, z0 - 1.6); }

  /* ---- heat pipe and fins ---- */
  add('heat', 'shield', slab(rr(-17.5, 9.5, 17.5, 71.5, 2.4), 3.7, 4.3, .15, 6, 2)); add('heat', 'pipe', strip(PIPE, 10.5, 1.4, 150));
  { const n = 52, fin = new THREE.InstancedMesh(new THREE.BoxGeometry(.22, 11.5, 3.9), mat.shield, n * 2), m = new THREE.Matrix4(); let i = 0; for (const s of [-1, 1]) for (let k = 0; k < n; k++) fin.setMatrixAt(i++, m.makeTranslation(s * (62 + k * 1.1), 89.5, 5.6)); fin.userData.part = 'heat'; fin.name = 'fins'; group('heat').add(fin); for (const s of [-1, 1]) add('heat', 'shield', box(s * 90 - 29, 83.6, 7.5, s * 90 + 29, 95.3, 7.8), box(s * 90 - 29, 87.4, 3.5, s * 90 + 29, 95.3, 3.7)); }

  /* ---- fans ---- */
  const rotor = {}; for (const f of M.FANS) { const eye = circle(f.x, f.y, f.eye, THREE.Path), lid = poly(T[f.id]); lid.holes.push(eye); add(f.id, 'fan', slab(lid, 2.5, 3.1, .22, 40, 3));
    const r = 33, body = (q, P) => { const s = new P(); s.moveTo(f.x + q, 71); s.lineTo(f.x + q, f.y); s.absarc(f.x, f.y, q, 0, -PI, true); s.lineTo(f.x - q, 71); return s; }, sh = body(r, THREE.Shape); sh.holes.push(body(r - 1, THREE.Path)); add(f.id, 'film', slab(sh, 3.1, 7.7, 0, 40)); add(f.id, 'black', slab(body(r, THREE.Shape), 7.5, 8, 0, 40));
    for (const s of [-1, 1]) { const x = Math.sign(f.x) * 90 + s * 30; add(f.id, 'black', box(x - 1, 71, 2.6, x + 1, 96, 8)); } add(f.id, 'black', box(Math.sign(f.x) * 90 - 31, 69, 2.6, Math.sign(f.x) * 90 + 31, 72, 3.2));
    for (const q of T[f.id].length ? [[f.x - Math.sign(f.x) * -42, 64.5], [f.x + Math.sign(f.x) * -43, 65], [f.x + Math.sign(f.x) * 40, 18], [f.x - Math.sign(f.x) * 41, 18]] : []) add(f.id, 'steel', cyl(q[0], q[1], 2.1, 2.5, 1.5, 1.7, 22));
    const g = new THREE.Group(); g.position.set(f.x, f.y, 0); const bl = []; for (let i = 0; i < 61; i++) { const b = box(-.17, 13.6, 3.3, .17, 27, 7.1); const pos = b.attributes.position; for (let j = 0; j < pos.count; j++) { const y = pos.getY(j), a = i / 61 * PI * 2 + (y - 13.6) * .022 * Math.sign(f.x), x = pos.getX(j); pos.setXY(j, Math.cos(a) * x - Math.sin(a) * y, Math.sin(a) * x + Math.cos(a) * y); } b.computeVertexNormals(); bl.push(b); }
    g.add(new THREE.Mesh(mergeGeometries(bl), mat.black), new THREE.Mesh(mergeGeometries([cyl(0, 0, 3.2, 7, 11.4, 9.9, 40), cyl(0, 0, 6.8, 7.1, 16, 16, 40)]), mat.black), new THREE.Mesh(cyl(0, 0, 2.9, 3.3, f.hub, f.hub - .25, 48), mat.hub), new THREE.Mesh(cyl(0, 0, 2.86, 2.92, .7, .7, 14), mat.black)); g.traverse(o => { o.userData.part = f.id; if (o.isMesh) o.receiveShadow = true; }); rotor[f.id] = g; group(f.id).add(g); }

  /* ---- battery, speakers ---- */
  for (const b of M.BATTERY) add('battery', 'cell', slab(rr(b.x0, b.y0, b.x1, b.y1, 2.4), 1.7, 7.4, 1.6, 6, 5)); for (const s of [-1, 1]) { const x = s * 66; add('battery', 'black', slab(rr(x - 8.5, -57, x + 8.5, -46, .8), 1.35, 1.7, 0)); } add('battery', 'black', box(-56, -95, 5.8, 56, -87, 7.2)); 
  for (const s of M.SPEAKERS) { const c = (s.x0 + s.x1) / 2, sh = poly(s.side < 0 ? [[-149, -64], [-149, -90], [-138, -101], [-127, -101], [-127, -64]] : [[149, -64], [127, -64], [127, -101], [138, -101], [149, -90]]); add('speakers', 'black', slab(sh, 1.8, 9, .5, 4, 2), slab(rr(s.side * 144 - 5.5, -19, s.side * 144 + 5.5, 12, 1.5), 2.6, 8.6, .4, 4, 2)); const o = rr(c - 6.6, -93, c + 6.6, -69, 6.6); o.holes.push(rr(c - 5, -91.4, c + 5, -70.6, 5, THREE.Path)); add('speakers', 'rubber', slab(o, 1.45, 1.9, .2, 14, 2)); add('speakers', 'shield', slab(rr(c - 4.4, -90.8, c + 4.4, -71.2, 4.4), 1.6, 1.85, .1, 14, 1)); add('speakers', 'gold', box(s.side * 143.5 - 2, -7, 2.3, s.side * 143.5 + 2, -2, 2.7)); }

  /* ---- ports: small boards behind each opening ---- */
  for (const q of M.PORTS) { const s = q.side, a = side - 1.2, d = {magsafe: 9, jack: 13, sd: 27, hdmi: 11}[q.id] || 8, x0 = s > 0 ? a - d : -a, x1 = s > 0 ? a : -a + d, n = q.id === 'sd' ? 'board' : 'ports', inner = s > 0 ? [x0, a - 1] : [-a + 1, x1]; add(n, q.id === 'sd' || q.id === 'hdmi' ? 'steel' : 'black', box(inner[0], q.y - q.w / 2 - 1, q.id === 'sd' ? 7 : q.z - q.h / 2 - .7, inner[1], q.y + q.w / 2 + 1, Math.min(8.6, q.z + q.h / 2 + .7)));
    add('ports', 'hole', box(s * (a - .5) - .25, q.y - q.w / 2 - .4, q.z - q.h / 2 - .4, s * (a - .5) + .25, q.y + q.w / 2 + .4, q.z + q.h / 2 + .4));
    if (/usbc|hdmi/.test(q.id)) add('ports', 'black', box(s * (a - .1) - .5, q.y - q.w / 2 + 1.1, q.z - .35, s * (a - .1) + .5, q.y + q.w / 2 - 1.1, q.z + .35));
    if (q.id === 'magsafe') { for (let i = -2; i <= 2; i++) add('ports', 'gold', plain(new THREE.CylinderGeometry(.42, .42, .9, 12).rotateZ(PI / 2).translate(s * a, q.y + i * 2.3, q.z))); }
    if (q.id !== 'sd' && q.id !== 'hdmi') { add('ports', 'pcb', box(s > 0 ? a - 13 : -a + 1, q.y - q.w / 2 - 3, 4.7, s > 0 ? a - 1 : -a + 13, q.y + q.w / 2 + 3, 5.3)); for (const e of [-1, 1]) add('ports', 'steel', cyl(s * (a - 9), q.y + e * (q.w / 2 + 1.4), 4.2, 4.7, 1.2, 1.3, 18)); add('ports', 'gold', box(s * (a - 6) - 1.2, q.y - q.w / 2 + .5, 4.4, s * (a - 6) + 1.2, q.y + q.w / 2 - .5, 4.7)); } }

  /* ---- vents and antennas under the hinge ---- */
  add('antenna', 'black', slab(rr(-h.x1 + .3, 103.4, h.x1 - .3, 109.4, .8), 6.3, 11, .4, 4, 2), box(-h.x1, 103, 2.2, h.x1, 105, 6.6)); for (const [a, b] of [[-120, -62], [-17, 22], [62, 120]]) { add('antenna', 'steel', box(a, 97.2, 2.4, b, 101.4, 3)); for (let x = a + 6; x < b - 3; x += 14) add('antenna', 'black', cyl(x, 99.3, 2.2, 2.45, .9, .9, 14)); } for (let x = -116; x <= 116; x += 4) if (Math.abs(x) > 58) add('antenna', 'hole', box(x - 1.5, 109.3, 7, x + 1.5, 109.5, 9.6));

  /* the two covers over the screen's cables */
  for (const q of [-1, 1]) { add('antenna', 'steel', slab(rr(q * 35 - 15.2, 87.6, q * 35 + 15.2, 92.6, 2.4), 2.5, 3.3, .2, 10, 2)); add('antenna', 'black', slab(rr(q * 35 - 11.5, 88.8, q * 35 + 11.5, 91.4, 1), 2.35, 2.5, 0, 6, 1)); for (const e of [-1, 1]) add('antenna', 'black', cyl(q * 35 + e * 13.3, 90.1, 2.3, 2.5, .8, .8, 14)); }

  /* ---- lid: turns about the hinge ---- */
  const hinge = new THREE.Group(); hinge.position.set(0, h.y, h.z); root.add(hinge); const L = group('lid', hinge); L.position.set(0, -h.y, -h.z); group('screen', L);
  const s = M.SCREEN, lo = BASE + .35, hi = M.H, e = 1.3, prof = [[.9, lo], [.15, lo + .1], [0, lo + .5], [0, hi - e]]; for (let i = 1; i <= 6; i++) { const a = i / 6 * PI / 2; prof.push([e * (1 - Math.cos(a)), hi - e + e * Math.sin(a)]); }
  add('lid', 'alu', skin(round, prof), slab(rr(-side + e, -back + e, side - e, back - e, R - e), hi - 1, hi, 0, 12)); add('lid', 'rubber', slab(rr(-side + .8, -back + .8, side - .8, back - .8, R - .8), lo - .05, lo + .5, 0, 12));
  { const y = v => -back + v; const g = rr(-side + 1.35, y(1.35), side - 1.35, y(s.glass), R - 1.3); add('screen', 'glass', slab(g, lo - .3, lo - .05, .1, 14, 1)); add('lid', 'chin', slab(rr(-side + 1.35, y(s.glass + .25), side - 1.35, y(s.chin), .5), lo - .2, lo, .05)); 
    for (const q of [-1, 1]) add('lid', 'chin', barrel(q > 0 ? h.x0 : -h.x1, q > 0 ? h.x1 : -h.x0, h.y - 2.1, h.z + .1, 2.5)); add('lid', 'black', barrel(-h.x0, h.x0, h.y - 2.1, h.z + .1, 2.3)); }
  const face = (() => { const a = s.w / 2, y0 = -back + s.top, y1 = y0 + s.h, r = 6.2, f = new THREE.Shape(); f.moveTo(a, y1); f.lineTo(-a, y1); f.lineTo(-a, y0 + r); f.absarc(-a + r, y0 + r, r, PI, PI * 1.5); f.lineTo(a - r, y0); f.absarc(a - r, y0 + r, r, -PI / 2, 0); const g = new THREE.ShapeGeometry(f, 16); const pos = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / s.w + .5, 1 - (pos.getY(i) - y0) / s.h); const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.computeVertexNormals(); g.translate(0, 0, lo - .33); return g; })();
  const display = new THREE.Mesh(face, new THREE.MeshBasicMaterial({color: '#000', toneMapped: false})); display.name = 'display'; display.userData.part = 'screen'; part.screen.add(display);
  const shine = new THREE.Mesh(face.clone().translate(0, 0, -.03), new P({color: '#000', roughness: .06, metalness: 0, clearcoat: 1, clearcoatRoughness: .03, transparent: true, opacity: .05, depthWrite: false, blending: THREE.AdditiveBlending})); shine.raycast = () => {}; part.screen.add(shine);
  { const y = -back + s.top + 2.9, lens = new THREE.Mesh(new THREE.CircleGeometry(1.15, 28).rotateY(PI).translate(0, y, lo - .4), new P({color: '#0a1230', roughness: .1, clearcoat: 1, metalness: .4})), led = new THREE.Mesh(new THREE.CircleGeometry(.42, 16).rotateY(PI).translate(4.4, y, lo - .4), new THREE.MeshBasicMaterial({color: '#0c0f0d', toneMapped: false})); lens.raycast = led.raycast = () => {}; part.screen.add(lens, led); part.led = led; }
  { const k = 38 / 100, g = mergeGeometries(logo().map(q => slab(q, 0, .1, 0, 20))); g.scale(k, k, 1); g.translate(-19, -23, 0); g.rotateZ(PI); g.translate(0, 0, hi - .07); add('lid', 'polish', g); }

  /* join everything of one part and one material into one mesh */
  for (const [k, gs] of bits) { const [n, m] = k.split('|'), o = new THREE.Mesh(mergeGeometries(gs), mat[m]); if (mat[m].map === work) { const p = o.geometry.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / 312 + .5; uv[i * 2 + 1] = p.getY(i) / 222 + .5; } o.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); } o.name = k; o.userData.part = n; o.castShadow = o.receiveShadow = !['wrap', 'hole'].includes(m); if (m === 'wrap') o.raycast = () => {}; (part[n] || group(n)).add(o); }
  part.keys = keys; part.caps = caps; part.hinge = hinge; part.display = display; part.rotor = rotor;
  root.rotation.x = -PI / 2; root.scale.setScalar(.1); const holder = new THREE.Group(); holder.add(root);
  return {holder, root, part, mat, tint: f => { mat.alu.color.set(tint[f]); mat.pad.color.set(tint[f]); mat.polish.color.set(shiny[f]); mat.scoop.color.set(scoop[f]); }, open: deg => { hinge.rotation.x = -deg * PI / 180; }};
}
