/* The Mac you can turn, tap and look inside. Loads model/mac.glb (built by model/build.py), lights it, and runs each journey along a glowing path. */
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {galaxy, lamps, loadMac} from './space.js';

const HOT = '#2fe0ff', NOVA = '#a56bff', V = (x, y, z) => new THREE.Vector3(x, y, z), B = (x, y, z) => V(x, z, -y);   // B: the model's own directions (right, back, up)
const OPEN = -.471, SHUT = 1.5625, SW = 29.6, SH = 19.24, LIFT = {win: 2.6, dock: 1.7};
const AZ = -.335, POL = .93;
/* On the screen: from picture coordinates (1280 x 832) to the lid. */
const onLid = (px, py, out = .1) => V((px / 1280 - .5) * SW, 10.75 + (.5 - py / 832) * SH, out);
const KB = {x: 0, y: -18.2, w: 25, d: 10.4};

async function create(canvas, on) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, small = Math.min(screen.width, screen.height) < 700;
  const gl = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true, powerPreference: 'high-performance'});
  let dpr = Math.min(devicePixelRatio || 1, 2); gl.setPixelRatio(dpr); gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.06; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(27, 1, 5, 400), root = new THREE.Group(); scene.add(root);

  /* What the metal reflects: a big white lamp on the left, violet light on the right, dusky blue all round. */
  lamps(gl, scene);
  const sun = new THREE.DirectionalLight('#f1f4ff', 1.45); sun.position.set(-26, 44, 20); sun.castShadow = true; sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); Object.assign(sun.shadow.camera, {left: -30, right: 30, top: 30, bottom: -30, near: 10, far: 110}); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; scene.add(sun);
  gl.shadowMap.autoUpdate = false;

  const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy()), {model, part, picks, lidM} = await loadMac(aniso); root.add(model);
  const lines = {}; for (const k of ['chip', 'memory', 'storage']) { lines[k] = new THREE.MeshBasicMaterial({color: HOT, transparent: true, toneMapped: false}); part['o_' + k]?.forEach(o => { o.material = lines[k]; }); }
  const fans = ['fanL', 'fanR'].map(n => model.getObjectByName(n)), lid = model.getObjectByName('lidpivot'); lid.rotation.set(OPEN, 0, 0); lid.updateMatrixWorld(true); const lidOpen = lid.matrixWorld.clone();
  const space = galaxy(small, gl.getPixelRatio()); scene.add(space.sky, space.disc);

  /* the screen: three sheets that float apart */
  const pic = createScreen(small ? 1.25 : 1.5, reduced, (which, moving) => { which.forEach(k => { sheets[k].t.needsUpdate = true; }); busy = !!moving; wake(300); }), sheets = {};
  for (const k of ['desk', 'win', 'dock']) { const t = new THREE.CanvasTexture(pic.L[k].c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.generateMipmaps = true; const m = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({map: t, toneMapped: false, transparent: k !== 'desk', depthWrite: k === 'desk'})); m.position.set(0, 10.75, .14); m.renderOrder = {desk: 0, win: 5, dock: 6}[k]; m.userData.sheet = k; m.userData.part = 'window'; lid.add(m); sheets[k] = {t, m}; if (k !== 'win') picks.push(m); }
  /* When the lid is shut and we look inside, a line of light shows where it is. */
  const rimM = new THREE.MeshBasicMaterial({color: '#8fb4ff', transparent: true, opacity: 0, depthWrite: false, toneMapped: false}), rim = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-14.4, .4], [14.4, .4], [15.3, 1.3], [15.3, 20.6], [14.4, 21.5], [-14.4, 21.5], [-15.3, 20.6], [-15.3, 1.3]].map(([x, y]) => V(x, y, -.3)), true, 'catmullrom', .02), 400, .09, 8, true), rimM); rim.visible = false; rim.renderOrder = 6; lid.add(rim);
  const led = new THREE.Mesh(new THREE.SphereGeometry(.13, 16, 12), new THREE.MeshBasicMaterial({color: '#25e562', toneMapped: false})); led.position.set(.75, 20.72, .16); led.visible = false; lid.add(led);
  const halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 2, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const glow = (color, size) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: halo, color, transparent: true, depthWrite: false, depthTest: false, toneMapped: false})); s.scale.setScalar(size); s.renderOrder = 30; return s; };
  led.add(glow('#25e562', 2.6));

  /* the keyboard, lifted off and laid in front when a journey needs it */
  const kb = new THREE.Group(), kbM = [], keyAt = {}; root.add(kb);
  { const add = (g, m, y) => { const o = new THREE.Mesh(g, m); o.position.y = y; o.castShadow = o.receiveShadow = true; kb.add(o); return o; }, mat = o => { const m = new THREE.MeshStandardMaterial({transparent: true, ...o}); kbM.push(m); return m; };
    add(new RoundedBoxGeometry(KB.w, .5, KB.d, 4, .24), mat({color: '#c9ccd0', metalness: 1, roughness: .34}), .25); add(new RoundedBoxGeometry(KB.w - .9, .06, KB.d - .9, 2, .03), mat({color: '#17181b', roughness: .6}), .51);
    const u = (KB.w - 1.3) / 14.5, rh = (KB.d - 1.3) / 6, keys = DATA.KEYS.flat(), im = new THREE.InstancedMesh(new RoundedBoxGeometry(1, .34, rh - .16, 3, .1), mat({color: '#ffffff', roughness: .5}), keys.length); im.castShadow = im.receiveShadow = true; kb.add(im); let n = 0;
    DATA.KEYS.forEach((r, j) => { let x = -(KB.w - 1.3) / 2; for (const [id, w, s] of r) { keyAt[id] = {i: n++, x: x + w * u / 2, z: -(KB.d - 1.3) / 2 + rh * (j + .5), w: w * u - .16, s, down: 0}; x += w * u; } });
    const c = document.createElement('canvas'); c.width = 2048; c.height = Math.round(2048 * KB.d / KB.w); const g = c.getContext('2d'), k = 2048 / KB.w, t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; const m = new THREE.Mesh(new THREE.PlaneGeometry(KB.w, KB.d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map: t, transparent: true, depthWrite: false, toneMapped: false})); kbM.push(m.material); m.position.y = .885; m.renderOrder = 2; kb.add(m);
    const X = new THREE.Matrix4(), col = new THREE.Color();
    kb.press = (list = []) => { g.clearRect(0, 0, c.width, c.height); g.textAlign = 'center'; g.textBaseline = 'middle'; for (const id in keyAt) { const q = keyAt[id], hot = list.includes(id); X.makeScale(q.w, 1, 1).setPosition(q.x, hot ? .6 : .68, q.z); im.setMatrixAt(q.i, X); im.setColorAt(q.i, col.set(hot ? HOT : '#24262b')); g.fillStyle = '#ffffff'; g.font = `${hot ? 800 : 600} ${q.s.length > 1 && !/^F\d/.test(q.s) ? 28 : q.s.length > 1 ? 34 : hot ? 72 : 54}px -apple-system, system-ui, sans-serif`; g.fillText(q.s, (q.x + KB.w / 2) * k, (q.z + KB.d / 2) * k); } im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = t.needsUpdate = true; };
    kb.press(); kb.position.copy(B(KB.x, KB.y, 0)); kb.visible = false; }
  const keySpot = id => { const q = keyAt[id]; return B(KB.x + q.x, KB.y - q.z, 1.05); };

  /* ---------- where things are ---------- */
  const L = v => v.clone().applyMatrix4(lidOpen), top = n => new THREE.Box3().setFromObject(model.getObjectByName(n)).max.y;
  const SPOT = {trackpad: B(.6, -6.2, 1.62), storage: B(-4.85, 2.5, 1.05), memory: B(0, 2.5, 1.05), chip: B(4.8, 2.5, 1.05), wifi: B(9.4, 1.3, 1.0), speakers: B(14.1, -1, top('speakers') + .06), battery: B(11.6, -4, top('battery') + .05), fans: B(10.4, 6.9, 1.1), ports: B(-14.6, 7.4, 1.1), camera: L(V(0, 20.72, .2)), window: L(onLid(985, 596, LIFT.win + .1)), lid: B(7.35, 10.6, 2.3)};
  const radio = B(9.4, 2.75, 1.0);
  const spot = (at, keys) => at === 'keyboard' || at === 'power' ? keySpot(keys?.at(-1) || 'K') : SPOT[at];
  /* The path runs between chip and fan to the hinge, then up the screen: the way the real display cable goes. */
  const gate = [B(7.35, 3.4, 1.15), B(7.4, 8.6, 1.35), B(7.35, 10.5, 2.3)];
  const upTo = {window: [L(V(7.35, 1.2, .9)), L(V(7.5, 3.4, LIFT.win + .3))], camera: [L(V(7.35, 1.4, .7)), L(V(13.9, 3, .55)), L(V(13.9, 19.6, .55)), L(V(12.6, 20.72, .5))], lid: []};
  const sideOf = p => [L(V(15.15, 7.5, 1)), L(V(15.2, 14, .5)), L(V(15.2, 19.6, .2)), L(V(14.7, 21.1, .2)), L(V(10, 21.25, .2)), L(V(5, 21.25, .2))];
  const front = p => V(p.x, 1.5, Math.max(p.z + .75, -1.75));
  function way(a, b, i) {
    const A = spot(a.at, a.keys), Z = spot(b.at, b.keys), up = x => x.at in upTo, d = .16 * ((i % 3) - 1), far = p => p.map(v => v.clone().add(V(d, 0, 0)));
    if (up(a) && up(b)) return a.at === b.at ? null : a.at === 'lid' || b.at === 'lid' ? (a.at === 'lid' ? [A, ...far(upTo[b.at]), Z] : [A, ...far(upTo[a.at]).reverse(), Z]) : a.at === 'camera' ? [A, ...sideOf(Z).reverse(), Z] : [A, ...sideOf(A), Z];   // round the edge of the screen, never across it
    if (up(b)) return [A, ...(a.at === 'chip' ? [] : low(a, A)), ...far([...gate, ...upTo[b.at]]), Z];
    if (up(a)) return way(b, a, i).reverse();
    if (a.at === b.at && A.distanceTo(Z) < .1) return null;
    return [A, ...low(a, A), ...low(b, Z).reverse(), Z];
  }
  function low(s, p) { return ['chip', 'memory', 'storage'].includes(s.at) ? [front(p)] : s.at === 'keyboard' || s.at === 'power' ? [V(p.x * .8, 2.6, 13.2), V(p.x * .55 + .6, 3.3, 7)] : s.at === 'speakers' ? [B(12.7, 1.6, 1.7)] : s.at === 'trackpad' ? [B(p.x, -2.1, 1.75)] : []; }

  /* ---------- the glowing path ---------- */
  const paths = new THREE.Group(); root.add(paths); const pathM = new THREE.MeshStandardMaterial({color: HOT, emissive: HOT, emissiveIntensity: .62, roughness: .35}), paleM = new THREE.MeshStandardMaterial({color: HOT, emissive: HOT, emissiveIntensity: .5, transparent: true, opacity: .3, depthWrite: false}), glowM = new THREE.MeshBasicMaterial({color: '#19a9ff', transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false});
  const pulse = new THREE.Mesh(new THREE.SphereGeometry(.3, 24, 16), new THREE.MeshBasicMaterial({color: '#ffffff', toneMapped: false})); pulse.add(glow('#2fe0ff', 4.2)); pulse.visible = false; root.add(pulse);
  let segs = [], stops = [], at = -1, born = 0, home = true;
  const SEG = 110, SIDE = 8;
  function route(list) {
    segs.forEach(s => { if (s) { s.m.geometry.dispose(); s.a.geometry.dispose(); s.p.geometry.dispose(); paths.remove(s.m, s.p); } }); stops = list;
    segs = list.slice(1).map((b, i) => { const pts = way(list[i], b, i); if (!pts) return null; const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), g = new THREE.TubeGeometry(c, SEG, small ? .17 : .13, SIDE), m = new THREE.Mesh(g, pathM), p = new THREE.Mesh(g.clone(), paleM), a = new THREE.Mesh(new THREE.TubeGeometry(c, SEG, small ? .42 : .36, SIDE), glowM); m.add(a); a.renderOrder = 7; m.renderOrder = 8; p.renderOrder = 7; paths.add(m, p); return {c, m, p, a, len: c.getLength(), kb: [list[i].at, b.at].some(x => x === 'keyboard' || x === 'power')}; });
  }
  const show = (s, k) => [s.m, s.a].forEach(x => x.geometry.setDrawRange(0, Math.round(SEG * Math.max(0, Math.min(1, k))) * SIDE * 6));

  /* rings that spread where the action is */
  const rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, .05, 8, 64).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({color: HOT, transparent: true, toneMapped: false, depthWrite: false})); m.visible = false; m.renderOrder = 9; root.add(m); return m; });

  /* ---------- camera ---------- */
  const ctl = new OrbitControls(cam, canvas); ctl.enableDamping = !reduced; ctl.dampingFactor = .08; ctl.enablePan = false; ctl.rotateSpeed = .55; ctl.zoomSpeed = .6; ctl.minPolarAngle = .2; ctl.maxPolarAngle = 1.42; ctl.minAzimuthAngle = -1.25; ctl.maxAzimuthAngle = 1.25; ctl.minDistance = 18; ctl.maxDistance = 190; canvas.style.touchAction = 'pan-y';
  const boxPts = (x0, x1, y0, y1, z0, z1) => [x0, x1].flatMap(x => [y0, y1].flatMap(y => [z0, z1].map(z => B(x, y, z)))), lidPts = (x0, x1, y0, y1, out = .1) => [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => L(V(x, y, out)));
  const WHOLE = [...boxPts(-15.5, 15.5, -11, 11, 0, 1.6), ...lidPts(-15.2, 15.2, .6, 21.4)], KEYS = boxPts(-KB.w / 2, KB.w / 2, KB.y - KB.d / 2, KB.y + KB.d / 2, 0, 1);
  const SHOTS = {home: [WHOLE, AZ, POL], chip: [boxPts(-8.5, 12.5, -2.5, 10.8, 0, 2), -.2, .66], memory: [boxPts(-10.5, 10.5, -2.5, 10.8, 0, 2), -.12, .66], storage: [boxPts(-13, 8.5, -2.5, 10.8, 0, 2), -.02, .68], trackpad: [boxPts(-12, 12, -11, 7, 0, 2), -.24, .72], window: [[...lidPts(-15.2, 15.2, .2, 21.2), ...lidPts(-9, 9, 2, 18, LIFT.win)], -.16, 1.16], camera: [lidPts(-13, 13, 5, 21.3), -.1, 1.2], wifi: [[...boxPts(-6, 15.5, -5, 11, 0, 1.6), ...lidPts(-8, 15.2, .6, 17)], -.24, .92], speakers: [boxPts(-1, 15.5, -11, 11, 0, 5), -.42, .8], keyboard: [[...KEYS, ...boxPts(-9, 9, -11, 9, 0, 1.5)], -.12, .74], power: [[...KEYS, ...boxPts(-9, 9, -11, 9, 0, 1.5)], -.12, .74], lid: [WHOLE, -.5, .98], battery: [boxPts(-2, 15.5, -11, 7, 0, 2), -.3, .74], fans: [boxPts(-3, 15.5, -3, 11, 0, 3), -.3, .72], ports: [boxPts(-15.5, 2, -5, 11, 0, 3), -.75, .8]};
  let vw = 1, vh = 1, ins = {l: 0, r: 0, t: 0, b: 0}, fly = null, shot = 'home', touched = false;
  /* Beside the words there is room for the whole Mac, so lean in only a little. On a phone, go close. */
  const KEYED = new Set(['keyboard', 'power']);
  const framed = name => { const [pts, az, pol] = SHOTS[name]; if (name === 'home' || (vw < 900 && (home || (kbTo && KEYED.has(name))))) return [pts, az, pol]; if (kbTo && vw >= 900) return [[...KEYS, ...WHOLE], name === 'power' ? -.2 : -.14, .8]; const c = (SPOT[name] || ctl.target).clone(); return [WHOLE.map(p => p.clone().lerp(c, vw < 900 ? 0 : .03)), az * .9 - .03, (pol + POL) / 2]; };
  function fit([pts, az, pol]) {
    const dir = new THREE.Vector3().setFromSpherical(new THREE.Spherical(1, pol, az)), right = V(0, 1, 0).cross(dir).normalize(), up = dir.clone().cross(right), tan = Math.tan(cam.fov * Math.PI / 360) / (vh / 2), fw = Math.max(60, vw - ins.l - ins.r) / 2, fh = Math.max(60, vh - ins.t - ins.b) / 2;
    const t = new THREE.Box3().setFromPoints(pts).getCenter(V(0, 0, 0)); let r = 80; const p = V(0, 0, 0);
    for (let n = 0; n < 14; n++) { let x0 = 9e9, x1 = -9e9, y0 = 9e9, y1 = -9e9; for (const q of pts) { p.copy(q).sub(t); const d = (r - p.dot(dir)) * tan, x = p.dot(right) / d, y = p.dot(up) / d; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      t.addScaledVector(right, (x0 + x1) / 2 * r * tan * .9).addScaledVector(up, (y0 + y1) / 2 * r * tan * .9); r *= 1 + (Math.max((x1 - x0) / 2 / fw, (y1 - y0) / 2 / fh) - 1) * .85; }
    return {t, r, az, pol};
  }
  function look(name, ms = 1500) {
    shot = name; if (vw < 2) return; const b = fit(framed(name)), s = new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)); fly = {t0: performance.now(), ms: reduced ? 0 : ms, a: {t: ctl.target.clone(), r: s.radius, az: s.theta, pol: s.phi}, b}; wake(ms + 500);
  }
  function step(now) {
    if (!fly) return; const u = fly.ms ? Math.min(1, (now - fly.t0) / fly.ms) : 1, e = u < .5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2, {a, b} = fly, m = (x, y) => x + (y - x) * e;
    ctl.target.lerpVectors(a.t, b.t, e); cam.position.setFromSpherical(new THREE.Spherical(m(a.r, b.r), m(a.pol, b.pol), m(a.az, b.az))).add(ctl.target); if (u >= 1) { fly = null; swayAt = now; }
  }
  ctl.addEventListener('start', () => { fly = null; touched = true; wake(); on.grab?.(); }); ctl.addEventListener('change', () => wake(300));

  /* ---------- the loop ---------- */
  let until = 0, last = 0, busy = false, swayAt = 0, lidTo = OPEN, ghost = 1, float = 0, kbK = 0, kbTo = 0, fan = 2, tickN = 0, slow = [], world = null, afterFrame = null; const sheen = {chip: 0, memory: 0, storage: 0};
  const wake = (ms = 700) => { until = Math.max(until, performance.now() + ms); };
  function frame(now) {
    requestAnimationFrame(frame); if (document.hidden || vw < 2) return; const idle = now > until; if (idle && (reduced || ++tickN % 2)) return;
    const raw = now - last, dt = Math.min(.05, raw / 1000); last = now; const k = r => reduced ? 1 : 1 - Math.exp(-dt * r);
    step(now); if (home && !touched && !fly && !reduced) { const s = new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)); s.theta = AZ + Math.sin((now - swayAt) / 4200) * .13; cam.position.setFromSpherical(s).add(ctl.target); }
    ctl.update();
    const la = lid.rotation.x; lid.rotation.x += (lidTo - la) * k(3.4); lid.scale.y = 1 + .03 * Math.max(0, lid.rotation.x / SHUT); if (Math.abs(lid.rotation.x - la) > .0004) { gl.shadowMap.needsUpdate = true; wake(200); }
    const flat = lidTo === SHUT ? 0 : 1; float += (flat - float) * k(4); for (const n of ['win', 'dock']) sheets[n].m.position.z = .16 + LIFT[n] * float * (1 - .0 * now);
    const shut = lidTo === SHUT, g = shut && stops[at] && stops[at].at !== 'lid' ? .3 : 1; rimM.opacity = Math.min(1, (1 - ghost) * 2); rim.visible = rimM.opacity > .02; if (Math.abs(g - ghost) > .002) { ghost += (g - ghost) * k(5); const tr = ghost < .985; lidM.forEach(m => { m.opacity = ghost; if (m.transparent !== tr) { m.transparent = tr; m.depthWrite = !tr; m.needsUpdate = true; } }); sheets.desk.m.visible = !tr; }
    kbK += (kbTo - kbK) * k(4.5); if (kb.visible !== kbK > .01) { kb.visible = kbK > .01; gl.shadowMap.needsUpdate = true; } if (kb.visible) { kb.position.z = -KB.y + (1 - kbK) * 9; if (Math.abs(kbTo - kbK) > .003) { kbM.forEach(m => { m.opacity = kbK; }); gl.shadowMap.needsUpdate = true; wake(100); } }
    fans[0].rotation.y += dt * fan; fans[1].rotation.y -= dt * fan;
    const act = home ? null : stops[at]; for (const n in lines) { const w = !act ? .85 : act.at === n ? 1 : .22; sheen[n] += (w - sheen[n]) * k(6); lines[n].opacity = sheen[n] * (act?.at === n && !reduced ? .72 + .28 * Math.sin(now / 190) : 1); }
    /* the path draws itself; a bright bead shows which way it goes */
    if (home && segs.length) { const total = segs.reduce((a, s) => a + (s?.len || 0), 0), u = reduced ? 1 : Math.min(1, (now - born - 900) / 1900); let d = Math.max(0, u) * total; segs.forEach(s => { if (!s) return; show(s, d / s.len); s.p.visible = false; d -= s.len; });
      if (u >= 1 && !reduced) { let q = ((now - born) / 5200 % 1) * total; for (const s of segs) { if (!s) continue; if (q <= s.len) { s.c.getPointAt(q / s.len, pulse.position); break; } q -= s.len; } } pulse.visible = u >= 1 && !reduced; }
    else if (at >= 0) { const s = segs[at - 1], u = reduced ? 1 : Math.min(1, (now - born) / 1500), e = u * u * (3 - 2 * u); segs.forEach((q, i) => { if (q) { show(q, i < at - 1 ? 1 : i === at - 1 ? e : 0); q.p.visible = i >= at - 1; if (q.kb && !kbTo) q.m.visible = q.p.visible = false; else q.m.visible = true; if (shut && stops[i + 1].at === 'window') q.m.visible = q.p.visible = false; } }); pulse.visible = !!s && !reduced; if (s && !reduced) { const c = u < 1 ? e : ((now - born) / 1900) % 1; s.c.getPointAt(c, pulse.position); } }
    else { pulse.visible = false; segs.forEach(s => { if (s) { show(s, 0); s.p.visible = false; } }); }
    { const p = home ? stops[0] : act, rises = p && (p.at === 'wifi' || p.at === 'speakers'), board = p && p.at in lines, face = p && (p.at === 'window' || p.at === 'camera'); rings.forEach((r, i) => { const u = reduced ? (i + 1) / 3.4 : ((now / 1900 + i / 3) % 1); r.visible = !!p && !board && !(p.at === 'lid'); if (!r.visible) return; r.position.copy(p.at === 'wifi' ? radio : spot(p.at, p.keys)); r.quaternion.copy(face ? lidQ : flatQ); if (rises) r.position.y += u * 5; r.scale.setScalar((rises ? .5 + u * 1.3 : .4 + u * (face ? 1.3 : 2.1))); r.material.opacity = (1 - u) * .95; }); }
    if (!reduced) space.tick(now / 1000); space.sky.position.copy(cam.position); gl.render(scene, cam); afterFrame?.();
    if (!idle && raw < 200) { slow.push(raw); if (slow.length > 70) { slow.sort((a, b) => a - b); if (slow[35] > 26 && dpr > 1.05) { dpr = Math.max(1, dpr - .35); gl.setPixelRatio(dpr); gl.setSize(vw, vh, false); } slow = []; } }
    if (busy || pulse.visible) wake(120);
  }
  const lidQ = new THREE.Quaternion().setFromRotationMatrix(lidOpen).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2)), flatQ = new THREE.Quaternion();
  if (!reduced) setInterval(() => { if (busy && world && !document.hidden) pic.draw(world); }, 110);

  /* ---------- tapping ---------- */
  const ray = new THREE.Raycaster(); let down = null;
  const hitAt = e => { const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); const all = ray.intersectObjects(picks, false); for (const h of all) { if (h.object.userData.sheet === 'dock') { const app = pic.hit(h.uv.x, 1 - h.uv.y); if (app) return {app}; continue; } const p = h.object.userData.part; if (p === 'lid') { if (ghost < .985) continue; return {part: lidTo === SHUT ? 'lid' : 'window'}; } return DATA.PLACES[p] ? {part: p} : null; } return null; };
  canvas.addEventListener('pointerdown', e => { down = {x: e.clientX, y: e.clientY}; });
  canvas.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7) return; down = null; const h = hitAt(e); if (h) on.pick(h); });
  canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons) return; const h = hitAt(e); canvas.style.cursor = h ? 'pointer' : 'grab'; on.hover?.(h?.part || null); });
  canvas.addEventListener('keydown', e => { const k = {ArrowLeft: [-.14, 0, 1], ArrowRight: [.14, 0, 1], ArrowUp: [0, -.1, 1], ArrowDown: [0, .1, 1], '+': [0, 0, .88], '=': [0, 0, .88], '-': [0, 0, 1.14]}[e.key]; if (!k) return; e.preventDefault(); touched = true; fly = null; const s = new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)); s.theta = Math.max(-1.25, Math.min(1.25, s.theta + k[0])); s.phi = Math.max(.2, Math.min(1.42, s.phi + k[1])); s.radius = Math.max(18, Math.min(190, s.radius * k[2])); cam.position.setFromSpherical(s).add(ctl.target); wake(); });

  const pv = V(0, 0, 0);
  const api = {
    size(w, h, i) { const first = vw < 2, same = w === vw && h === vh && 'lrtb'.split('').every(k => Math.abs(i[k] - ins[k]) < 2); if (same) return; vw = w; vh = h; ins = i; cam.aspect = w / h; gl.setSize(w, h, false); cam.setViewOffset(w, h, (i.r - i.l) / 2, (i.b - i.t) / 2, w, h); cam.updateProjectionMatrix();
      if (first) { const f = fit(SHOTS.home); ctl.target.copy(f.t); cam.position.setFromSpherical(new THREE.Spherical(f.r * (reduced ? 1 : 1.25), reduced ? POL : .6, reduced ? AZ : -.95)).add(f.t); born = performance.now(); if (!reduced) lid.rotation.x = 1.1; look('home', 2000); } else look(shot, 500); },
    home() { home = true; at = -1; touched = false; kbTo = 0; kb.press(); fan = 2; lidTo = OPEN; born = performance.now(); route(DATA.STOPS.open); look('home'); },
    start(list) { home = false; at = -1; route(list); },
    /* Go to stop i of the journey that is running. */
    stop(i) { home = false; at = i; born = performance.now(); const s = stops[i]; const near = stops.some(x => x.at === 'keyboard' || x.at === 'power'); kbTo = near && (s.at === 'keyboard' || s.at === 'power' || (i && ['keyboard', 'power'].includes(stops[i - 1].at))) ? 1 : 0; if (kbTo) kb.press(s.keys || stops[i - 1].keys); fan = s.at === 'chip' ? 9 : 3; look(s.at); },
    screen(w) { world = w; pic.draw(w); const sh = w.show || {}; lidTo = sh.lid ? SHUT : OPEN; led.visible = !!w.cam; wake(); },
    face(name) { touched = true; look(name); }, reset() { touched = false; look(home ? 'home' : stops[at].at, 900); },
    spot(p, keys) { pv.copy(spot(p, keys)).project(cam); return {x: (pv.x + 1) / 2 * vw, y: (1 - pv.y) / 2 * vh, ok: pv.z < 1 && !(lidTo === SHUT && !home && (p === 'window' || p === 'camera' || (stops[at]?.at === 'lid' && p !== 'lid')))}; },
    onFrame(f) { afterFrame = f; }, wake,
    stats: () => ({calls: gl.info.render.calls, tris: gl.info.render.triangles, dpr}), three: {scene, cam, ctl, gl}
  };
  route(DATA.STOPS.open); gl.shadowMap.needsUpdate = true; requestAnimationFrame(frame); return api;
}
window.createMac = create; window.dispatchEvent(new Event('mac-ready'));
