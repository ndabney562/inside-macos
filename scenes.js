/* Lazy-built live 3D deep-dive scenes for the unified macOS schematic.
   Every world is created ONLY on first dive (zero startup cost on the Mac landing view)
   and is driven continuously by SCHEMATIC.snapshot(os) — never predetermined scripts. */
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {HOT, NOVA, V} from './space.js';

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const C = (c, k = 1) => new THREE.Color(c).multiplyScalar(k);
const random = seed => () => {
  seed = seed + 0x6d2b79f5 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};

const SKY_TONE = {
  key: ['#1a3aa8', '#4a34d0'],
  chip: ['#5a1ca8', '#8c1fb0'],
  core: ['#0f4ac0', '#1468d8'],
  gate: ['#8a1a90', '#c02a88'],
  atoms: ['#0a3cc0', '#0a7ad0'],
  memory: ['#046a58', '#0aa07c'],
  storage: ['#0a4898', '#3c2ca8'],
  pixel: ['#7a1ca0', '#c8289a'],
  crystal: ['#067a88', '#0a98a8']
};

function makeKit(small, getEnv) {
  const dotTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.25, 'rgba(255,255,255,.55)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const K = {
    small,
    scene(sun = 1.4, rim = NOVA) {
      const s = new THREE.Scene();
      s.background = new THREE.Color('#040614');
      s.environment = getEnv();
      s.environmentIntensity = 0.55;
      const d = new THREE.DirectionalLight('#e8efff', sun); d.position.set(-14, 26, 16); s.add(d);
      const v = new THREE.DirectionalLight(rim, 0.9); v.position.set(18, 6, -14); s.add(v);
      return s;
    },
    solid: (color, o = {}) => new THREE.MeshStandardMaterial({color, metalness: 0.55, roughness: 0.38, ...o}),
    glass: (color, opacity = 0.28, o = {}) => new THREE.MeshPhysicalMaterial({color, metalness: 0.1, roughness: 0.12, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, clearcoat: 0.6, ...o}),
    light: (color, k = 1.4, o = {}) => new THREE.MeshBasicMaterial({color: C(color, k), transparent: true, ...o}),
    add: (color, k = 1, o = {}) => new THREE.MeshBasicMaterial({color: C(color, k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, ...o}),
    mesh(p, g, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; },
    many(p, g, m, n) {
      const o = new THREE.InstancedMesh(g, m, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), a = V(0, 0, 0), s = V(1, 1, 1), c = new THREE.Color();
      o.frustumCulled = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); p.add(o);
      o.put = (i, x, y, z, sx = 1, sy = sx, sz = sx, color, rot) => {
        o.setMatrixAt(i, M.compose(a.set(x, y, z), rot || q, s.set(sx, sy, sz)));
        if (color) o.setColorAt(i, c.set(color));
      };
      o.done = () => {
        o.instanceMatrix.needsUpdate = true;
        if (o.instanceColor) o.instanceColor.needsUpdate = true;
      };
      return o;
    },
    dots(p, n, color, size, k = 1.4) {
      const g = new THREE.BufferGeometry(), a = new Float32Array(n * 3), b = new Float32Array(n * 3);
      g.setAttribute('position', new THREE.BufferAttribute(a, 3).setUsage(THREE.DynamicDrawUsage));
      g.setAttribute('color', new THREE.BufferAttribute(b, 3).setUsage(THREE.DynamicDrawUsage));
      const o = new THREE.Points(g, new THREE.PointsMaterial({map: dotTex, size, color: C('#ffffff', k), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true}));
      const v = V(0, 0, 0), c = new THREE.Color(color), t = new THREE.Color();
      o.frustumCulled = false; p.add(o); o.n = n;
      o.each = f => {
        for (let i = 0; i < n; i++) {
          t.copy(c);
          const l = f(i, v, t) ?? 1;
          a[i * 3] = v.x; a[i * 3 + 1] = v.y; a[i * 3 + 2] = v.z;
          b[i * 3] = t.r * l; b[i * 3 + 1] = t.g * l; b[i * 3 + 2] = t.b * l;
        }
        g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
      };
      return o;
    },
    halo(p, color, size, k = 1) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({map: dotTex, color: C(color, k), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}));
      s.scale.setScalar(size); p.add(s); return s;
    },
    canvas(w, h, draw) {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d'), t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      const paint = (...a) => { g.clearRect(0, 0, w, h); draw(g, w, h, ...a); t.needsUpdate = true; };
      return {t, paint};
    },
    edges(o, color, k = 1.2) {
      const m = new THREE.LineBasicMaterial({color: C(color, k), transparent: true});
      o.add(new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 30), m));
      return m;
    },
    sign(p, text, w, h, x, y, z, color = '#eaf2ff', k = 0.85) {
      const c = K.canvas(512, Math.max(64, Math.round(512 * h / w)), (g, W, H) => {
        let s = H * 0.86;
        g.font = `700 ${s}px Oxanium, Inter, sans-serif`;
        s *= Math.min(1, W * 0.94 / g.measureText(text).width);
        g.font = `700 ${s}px Oxanium, Inter, sans-serif`;
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
        g.fillText(text, W / 2, H / 2 + s * 0.04);
      });
      c.paint();
      const o = K.mesh(p, new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map: c.t, transparent: true, depthWrite: false, color: C(color, k)}), x, y, z);
      o.renderOrder = 5;
      return o;
    },
    wiring(rnd) {
      const c = K.canvas(256, 256, (g, w) => {
        g.fillStyle = '#181c2e'; g.fillRect(0, 0, w, w); g.lineWidth = 2;
        for (let i = 0; i < 80; i++) {
          let x = Math.round(rnd() * 16) * 16, y = Math.round(rnd() * 16) * 16;
          g.strokeStyle = rnd() < 0.25 ? '#b8d0ff' : '#4a5c9e';
          g.beginPath(); g.moveTo(x, y);
          for (let k = 0; k < 3; k++) {
            if (k % 2) y += (Math.round(rnd() * 6) - 3) * 16;
            else x += (Math.round(rnd() * 6) - 3) * 16;
            g.lineTo(x, y);
          }
          g.stroke();
        }
      });
      c.paint(); c.t.wrapS = c.t.wrapT = THREE.RepeatWrapping; return c.t;
    },
    grid(p, y, color, cell = 2, r = 60) {
      const m = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide,
        uniforms: {c: {value: C(color)}, k: {value: 0.22}, s: {value: cell}, r: {value: r}},
        vertexShader: 'varying vec2 q; void main() { q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: 'uniform vec3 c; uniform float k, s, r; varying vec2 q; void main() { vec2 g = abs(fract(q / s - .5) - .5) / fwidth(q / s); float l = 1. - min(min(g.x, g.y), 1.); gl_FragColor = vec4(c, l * k * pow(max(0., 1. - length(q) / r), 2.)); }'
      });
      const o = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), m);
      o.position.y = y; p.add(o); return m.uniforms;
    },
    stream(p, pts, n, color, size, k = 1.4) {
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
      const L = curve.getSpacedPoints(120);
      const d = K.dots(p, n, color, size, k);
      d.run = (phase, power) => d.each((i, v) => {
        const u = ((i / n + phase) % 1 + 1) % 1;
        const f = u * 120, a = Math.floor(f);
        v.copy(L[a]).lerp(L[Math.min(120, a + 1)], f - a);
        return power * Math.sin(u * Math.PI) ** 0.35;
      });
      return d;
    }
  };
  return K;
}

/* ---------- 1. Under the key (live keystroke compression) ---------- */
function buildKey(K) {
  const s = K.scene(1.7); s.fog = new THREE.Fog('#070a1c', 38, 95);
  K.mesh(s, new THREE.BoxGeometry(110, 0.8, 90), K.solid('#222a52', {metalness: 0.7, roughness: 0.45}), 0, -0.4, 0);
  K.grid(s, 0.06, '#5f7cff', 2.4, 56);
  const cap = new RoundedBoxGeometry(15.4, 1.1, 15.4, 4, 0.5);
  const near = K.many(s, cap, new THREE.MeshPhysicalMaterial({color: '#182046', roughness: 0.55, metalness: 0.1}), 14);
  let n = 0;
  for (let j = -1; j <= 1; j++) for (let i = -2; i <= 2; i++) if (i || j) {
    near.put(n++, i * 19 + j * 5, 4.4, j * 19, j < 1 && !(j === 0 && i < 0) ? 1 : 0);
  }
  near.done();

  const top = new THREE.Group(); s.add(top);
  const capM = K.glass('#33408c', 0.48, {roughness: 0.4, clearcoat: 0, side: THREE.FrontSide});
  K.mesh(top, cap, capM).renderOrder = 6;
  K.edges(K.mesh(top, new THREE.BoxGeometry(15.4, 1.1, 15.4), new THREE.MeshBasicMaterial({visible: false})), HOT, 0.8);
  const face = K.canvas(256, 256, (g, w, h, c) => {
    g.fillStyle = '#fff'; g.font = '700 148px Inter, -apple-system, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c, w / 2, h / 2 + 8);
  });
  const faceM = new THREE.MeshBasicMaterial({map: face.t, transparent: true, depthWrite: false, color: C('#dff4ff', 1.4)});
  K.mesh(top, new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), faceM, 0, 0.62, 0).renderOrder = 8;

  const armM = K.glass('#8f9bd8', 0.24, {side: THREE.FrontSide});
  const mkFrame = (w, d) => {
    const g = new THREE.Group();
    for (const [x, z, a, b] of [[-w / 2, 0, 0.6, d], [w / 2, 0, 0.6, d], [0, -d / 2, w, 0.6], [0, d / 2, w, 0.6]]) {
      K.mesh(g, new RoundedBoxGeometry(a, 0.42, b, 2, 0.12), armM, x, 0, z);
    }
    s.add(g); return g;
  };
  const armA = mkFrame(12.4, 11.4), armB = mkFrame(10.8, 11.4);

  /* Rubber dome cut open on the front so the plunger and contacts are visible */
  const domeM = K.solid('#a56bff', {roughness: 0.45, metalness: 0.05, side: THREE.DoubleSide});
  const dome = K.mesh(s, new THREE.CylinderGeometry(2.1, 4.1, 3.2, 28, 1, true, Math.PI, Math.PI), domeM, 0, 1.75, 0);
  const metal = K.solid('#dfe9ff', {metalness: 0.95, roughness: 0.18});
  const pin = K.mesh(s, new THREE.CylinderGeometry(1.15, 0.95, 1.5, 24), metal);
  const pads = [-1, 1].map(k => K.mesh(s, new THREE.CylinderGeometry(1.7, 1.7, 0.48, 24, 1, false, k > 0 ? 0.1 : Math.PI + 0.1, Math.PI - 0.2), metal.clone(), 0, 0.38, 0));
  const spark = K.halo(s, '#ffffff', 1.4, 2.2);
  const pool = new THREE.PointLight(HOT, 0, 36, 1.4); pool.position.set(0, 1.4, 0); s.add(pool);
  const wires = [
    K.stream(s, [V(1.2, 0.3, 0), V(5, 0.3, 1), V(9.5, 0.3, 9.5), V(30, 0.3, 9.5)], 42, HOT, 1.3, 1.6),
    K.stream(s, [V(-1.2, 0.3, 0), V(-5, 0.3, 1), V(-9.2, 0.3, 9.5), V(30, 0.3, 10.6)], 42, HOT, 1.3, 1.6)
  ];
  let wasChar = '', pressAmt = 0;

  return {
    scene: s,
    view: {at: V(0, 2.1, 0), r: 28, az: -0.22, pol: 1.24, min: 7, max: 52},
    doors: {},
    labels: [
      {at: () => V(-7, 5 - pressAmt * 1.4, -3), text: () => `Key "${wasChar === ' ' ? 'space' : wasChar.toUpperCase()}" (code ${snapKeyCode})`},
      {at: () => V(0, 0.8, 2.6), text: () => pressAmt > 0.5 ? 'Contacts touch: signal sent' : 'Contacts apart: key open', hot: () => pressAmt > 0.5},
      {at: () => V(-3.8, 2.2, -1), text: () => 'Rubber dome (cut open)'}
    ],
    tick(snap, dt, t) {
      snapKeyCode = snap.key.code;
      const ch = snap.key.char || 'k';
      if (ch !== wasChar) { wasChar = ch; face.paint(ch === ' ' ? '␣' : ch.toUpperCase()); }
      const target = snap.key.down ? 1 : 0;
      pressAmt = lerp(pressAmt, target, 1 - Math.exp(-Math.max(dt, 0.008) * (target ? 22 : 9)));
      const y = 4.4 - pressAmt * 1.35;
      top.position.y = y;
      dome.scale.y = 1 - pressAmt * 0.38;
      dome.position.y = 1.75 - pressAmt * 0.6;
      pin.position.y = 2.75 - pressAmt * 1.45;
      const a = Math.asin(clamp((y - 1) / 11.4, -1, 1));
      armA.position.y = armB.position.y = (y - 0.4) / 2 + 0.2;
      armA.rotation.x = a; armB.rotation.x = -a;
      const touch = pressAmt > 0.45 ? pressAmt : 0;
      spark.position.set(0, 0.7, 0);
      spark.scale.setScalar(1 + touch * 1.8);
      spark.material.opacity = touch * 0.55;
      pool.intensity = touch * 16;
      pads.forEach(m => { m.material.emissive.set(HOT); m.material.emissiveIntensity = touch * 1.8; });
      wires.forEach(w => w.run(t * 0.55, Math.max(0.08, touch)));
      faceM.color.copy(C('#dff4ff', 1.2 + pressAmt * 0.4));
    }
  };
}
let snapKeyCode = 40;

/* ---------- 2. M1 Pro chip die (6P + 2E cores driven live by sched.P / sched.E) ---------- */
function buildChip(K) {
  const s = K.scene(1.2), rnd = random(11), wiring = K.wiring(rnd);
  s.fog = new THREE.Fog('#070a1c', 42, 115);
  const blocks = [];
  const add = (kind, x0, x1, z0, z1, h, c, coreIdx = -1) => {
    const w = x1 - x0, d = z1 - z0, x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    const m = new THREE.MeshStandardMaterial({color: C(c, 0.2), metalness: 0.6, roughness: 0.35, emissive: c, emissiveMap: wiring, emissiveIntensity: 0.45});
    const mesh = K.mesh(s, new THREE.BoxGeometry(w, h, d), m, x, h / 2, z);
    const e = K.edges(mesh, c, 1.0);
    blocks.push({kind, x, z, h, c, m, e, coreIdx, heat: 0.1});
  };
  /* Exact M1 Pro 6 Performance cores (P0..P5) + 2 Efficiency cores (E0..E1) */
  const pSlots = [
    [-8.6, -4.95, -9.2, -7.1], [-4.75, -1.1, -9.2, -7.1], [1.1, 4.75, -9.2, -7.1],
    [-8.6, -4.95, -6.9, -4.8], [-4.75, -1.1, -6.9, -4.8], [1.1, 4.75, -6.9, -4.8]
  ];
  pSlots.forEach((b, i) => add('fast', b[0], b[1], b[2], b[3], 1.5, '#2f7dff', i));
  add('slow', -0.85, 0.85, -9.2, -7.3, 0.9, '#36d6c8', 6);
  add('slow', -0.85, 0.85, -7.1, -5.2, 0.9, '#36d6c8', 7);
  add('spare', 4.95, 8.6, -9.2, -4.8, 1.05, '#233166', -1); // extra die area / controllers
  add('cache', -8.6, 8.6, -4.4, -3.1, 0.55, '#6d7bff');
  add('neural', -8.6, -4.9, -2.7, -0.1, 0.9, '#d05bff');
  add('io', -4.6, 4.6, -2.7, -0.1, 0.7, '#5a86ff');
  add('media', 4.9, 8.6, -2.7, -0.1, 0.8, '#ff5fd0');
  for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) {
    add('gpu', -8.6 + i * 2.17, -8.6 + i * 2.17 + 1.98, 0.4 + j * 4.4, 4.5 + j * 4.4, 1.05, '#8a4dff');
  }

  K.sign(s, 'P-CORES (6)', 7.4, 1.4, -4.8, 1.55, -5.85);
  K.sign(s, 'E-CORES (2)', 2.8, 0.85, 0, 0.94, -7.2);
  K.sign(s, 'SLC CACHE', 7.5, 1.0, 0, 0.58, -3.75);
  K.sign(s, 'AI MATH', 3.2, 1.3, -6.75, 0.94, -1.4);
  K.sign(s, 'MEDIA', 3.2, 1.3, 6.75, 0.84, -1.4);
  K.sign(s, '16 GPU CORES', 10.5, 2.0, 0, 1.09, 6.9);

  K.mesh(s, new THREE.BoxGeometry(20.4, 0.5, 19.4), K.solid('#0b1130', {metalness: 0.9, roughness: 0.25}), 0, -0.26, 0);
  K.mesh(s, new RoundedBoxGeometry(35, 1, 27, 3, 0.3), K.solid('#141b40', {roughness: 0.5}), -5, -1.05, 0);
  const ram = [[-16.4, -6.4], [-16.4, 6.4]].map(([x, z]) => {
    const o = K.mesh(s, new THREE.BoxGeometry(9.6, 1.5, 11.6), new THREE.MeshPhysicalMaterial({color: '#1a2560', roughness: 0.3, clearcoat: 0.7, emissive: '#2f6bff', emissiveMap: wiring, emissiveIntensity: 0.35}), x, 0.2, z);
    K.sign(s, 'MEMORY', 7.2, 1.6, x, 0.99, z);
    return K.edges(o, HOT, 0.8);
  });
  K.grid(s, -1.7, '#4360d8', 2.5, 80);

  const toMem = K.stream(s, [V(-2.9, 1.6, -5.8), V(-8.8, 0.8, -4.6), V(-11.8, 1.0, 0), V(-15, 1.0, 6.4)], 36, HOT, 0.6);
  const toGpu = K.stream(s, [V(-2.9, 1.6, -5.8), V(0, 0.9, -2.5), V(0, 0.9, 4.6), V(5, 0.9, 4.6)], 32, '#a56bff', 0.55);
  let activeText = 'Idle';

  return {
    scene: s,
    view: {at: V(K.small ? 0 : -2, 0, -0.8), r: K.small ? 44 : 42, az: 0.45, pol: 1.0, min: 7, max: 85},
    doors: {core: () => V(-2.9, 1.6, -5.85), memory: () => V(-16.4, 1.2, 6.4)},
    labels: [
      {at: () => V(-2.9, 2.2, -5.85), text: () => activeText, hot: () => true},
      {at: () => V(-16.4, 1.6, -6.4), text: () => 'Unified memory (16 GB)'}
    ],
    tick(snap, dt, t) {
      let busyP = 0, busyE = 0, anyKernel = false;
      for (const b of blocks) {
        let to = 0.08, col = b.c;
        if (b.coreIdx >= 0) {
          const core = snap.cores[b.coreIdx];
          if (core?.busy) {
            to = 1.0;
            col = core.kernel ? NOVA : HOT;
            if (core.cluster === 'P') busyP++; else busyE++;
            if (core.kernel) anyKernel = true;
          } else {
            to = 0.06;
          }
        } else if (b.kind === 'gpu') {
          to = snap.gpuBusy ? 0.35 + 0.55 * Math.max(0, Math.sin(t * 5 + b.x * 0.7 + b.z)) : 0.06;
        } else if (b.kind === 'cache') {
          to = (busyP + busyE) > 0 ? 0.65 : 0.1;
        }
        b.heat += (to - b.heat) * (1 - Math.exp(-Math.max(dt, 0.008) * 7));
        b.m.emissive.set(col);
        b.m.emissiveIntensity = 0.18 + b.heat * 2.6;
        b.e.color.copy(C(col, 0.5 + b.heat * 1.1));
      }
      activeText = `${busyP}/6 P-cores · ${busyE}/2 E-cores${anyKernel ? ' · kernel active' : ''}`;
      ram.forEach(m => { m.opacity = 0.45 + (snap.vm.active / 64) * 0.55; });
      toMem.run(t * 0.55, 0.25 + (snap.vm.comp > 0 ? 0.75 : (busyP + busyE) * 0.09));
      toGpu.run(t * 0.45, snap.gpuBusy ? 0.9 : 0.12);
    }
  };
}

/* ---------- 3. Inside one CPU core (live pipeline + user/kernel ring shift) ---------- */
function buildCore(K) {
  const s = K.scene(1.2), rnd = random(5), tex = K.wiring(random(9));
  s.fog = new THREE.Fog('#060818', 40, 105);
  const floor = K.grid(s, 0, HOT, 2.5, 62);
  const mkBlock = (w, h, d, x, y, z, c) => {
    const o = K.mesh(s, new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({color: C(c, 0.12), metalness: 0.6, roughness: 0.35, emissive: c, emissiveMap: tex, emissiveIntensity: 0.45}), x, y, z);
    o.edge = K.edges(o, c, 1.1); return o;
  };
  const fetchTray = mkBlock(5, 0.7, 13.4, -13.5, 0.35, 0, '#3c63ff');
  const storeTray = mkBlock(5, 0.7, 13.4, 13.5, 0.35, 0, '#3c63ff');
  const units = ['ADD', 'COMPARE', 'MULTIPLY', 'LOAD', 'SAVE', 'DECIDE'].map((name, i) => {
    const x = i % 2 ? 2.9 : -2.9, z = (Math.floor(i / 2) - 1) * 4.7;
    const o = mkBlock(4.6, 2.3, 3.7, x, 1.15, z, '#1d9bff');
    K.sign(s, name, 4.0, 1.0, x, 2.34, z - 1.0);
    return {x, z, h: 2.3, m: o.material, e: o.edge, hot: 0};
  });
  const T = 36;
  const tiles = K.many(s, new RoundedBoxGeometry(1.1, 0.48, 0.85, 2, 0.12), K.solid('#ffffff', {metalness: 0.15, roughness: 0.35}), T);
  const info = Array.from({length: T}, (_, i) => ({lane: i % 8, u: Math.floor(i / 8) / 4.5 + (i % 8) * 0.01, unit: i % 6}));
  const lamp = new THREE.PointLight(HOT, 50, 50, 1.3); lamp.position.set(0, 9, 0); s.add(lamp);
  const col = new THREE.Color(), c2 = new THREE.Color(), appCol = new THREE.Color(HOT), kerCol = new THREE.Color(NOVA);
  let flow = 0, mode = 0, modeLabel = 'User mode';

  return {
    scene: s,
    view: {at: V(0, 1.6, 0), r: K.small ? 44 : 46, az: -0.4, pol: 0.96, min: 7, max: 85},
    doors: {gate: () => V(-2.9, 2.5, -4.7)},
    labels: [
      {at: () => V(-13.5, 1.6, -6.5), text: () => 'Fetch queue'},
      {at: () => V(0, 3.8, -6.5), text: () => modeLabel, hot: () => true},
      {at: () => V(13.5, 1.6, -6.5), text: () => 'Retire / writeback'}
    ],
    tick(snap, dt) {
      const lead = snap.cores.find(c => c.busy) || snap.cores[0];
      const isKernel = !!lead?.kernel || snap.metrics.kernelTaskPct > 45;
      mode = lerp(mode, isKernel ? 1 : 0, 1 - Math.exp(-Math.max(dt, 0.008) * 6));
      col.copy(appCol).lerp(kerCol, mode);
      const busyFrac = snap.cores.filter(c => c.busy).length / Math.max(1, snap.cores.length);
      flow += dt * (0.08 + busyFrac * 0.35);
      floor.c.value.copy(col);
      lamp.color.copy(col);
      modeLabel = lead?.busy ? `${isKernel ? 'Kernel mode' : 'User mode'} · ${lead.proc}` : 'Core idle';
      fetchTray.edge.color.copy(col);
      storeTray.edge.color.copy(col);
      units.forEach(u => { u.hot *= Math.exp(-Math.max(dt, 0.008) * 5); });
      for (let i = 0; i < T; i++) {
        const q = info[i], u = (q.u + flow) % 1, z0 = (q.lane - 3.5) * 1.45, unit = units[q.unit];
        let x, y, z;
        if (u < 0.28) { x = lerp(-13.4, -7.2, u / 0.28); y = 0.8; z = z0; }
        else if (u < 0.5) { const e = ease((u - 0.28) / 0.22); x = lerp(-7.2, unit.x - 1.4, e); z = lerp(z0, unit.z + 1.2, e); y = lerp(0.8, unit.h + 0.4, e); }
        else if (u < 0.68) { const w = (u - 0.5) / 0.18; x = lerp(unit.x - 1.4, unit.x + 1.4, w); y = unit.h + 0.4; z = unit.z + 1.2; unit.hot = Math.max(unit.hot, 0.4 + busyFrac * 0.6); }
        else { const e = ease((u - 0.68) / 0.32); x = lerp(unit.x + 1.4, 13.4, e); z = lerp(unit.z + 1.2, z0 * 0.85, e); y = lerp(unit.h + 0.4, 0.8, e); }
        tiles.put(i, x, y, z, i === 0 ? 1.35 : 0.72);
        tiles.setColorAt(i, i === 0 ? c2.set('#ffffff').multiplyScalar(1.4) : c2.copy(col).multiplyScalar(0.35 + busyFrac * 0.85));
      }
      tiles.done();
      units.forEach(u => {
        u.m.emissive.copy(col);
        u.m.emissiveIntensity = 0.25 + u.hot * 2.2;
        u.e.color.copy(col);
      });
    }
  };
}

/* ---------- 4. FinFET transistor (live gate flipping from core load) ---------- */
function buildGate(K) {
  const s = K.scene(1.6, '#ff4fc8'), rnd = random(3);
  s.fog = new THREE.Fog('#070a1c', 60, 130);
  K.grid(s, -7, '#d04fd8', 4, 80);
  K.edges(K.mesh(s, new RoundedBoxGeometry(38, 3.4, 19, 2, 0.3), K.solid('#26307a', {metalness: 0.4, roughness: 0.45}), 0, -3.4, 0), '#5f7cff', 0.8);
  const fin = K.mesh(s, new THREE.BoxGeometry(18, 9.4, 3.2), K.glass('#6fd0ff', 0.24, {side: THREE.FrontSide}), 0, 3, 0);
  K.edges(fin, '#8fe0ff', 1.2);
  for (const x of [-13, 13]) {
    K.edges(K.mesh(s, new THREE.BoxGeometry(8.4, 9.8, 4.2), K.solid('#5a38d8', {metalness: 0.35, roughness: 0.4}), x, 3.2, -4), '#b79bff', 1.2);
    K.edges(K.mesh(s, new THREE.BoxGeometry(8.4, 9.8, 4), K.glass('#7a55ff', 0.16, {side: THREE.FrontSide}), x, 3.2, 0.1), '#b79bff', 0.8);
    K.mesh(s, new RoundedBoxGeometry(5, 1.8, 6, 2, 0.3), K.solid('#c6d2ff', {metalness: 1, roughness: 0.2}), x, 9, -2.4);
  }
  const gm = K.solid('#4a5cb8', {metalness: 0.4, roughness: 0.35, emissive: HOT, emissiveIntensity: 0});
  const rims = [
    K.edges(K.mesh(s, new THREE.BoxGeometry(6, 4, 7.6), gm, 0, 10.2, -1.9), HOT, 1.3),
    K.edges(K.mesh(s, new THREE.BoxGeometry(6, 9.9, 3.1), gm, 0, 3.2, -4.15), HOT, 1.3)
  ];
  const barrier = K.mesh(s, new THREE.BoxGeometry(5.8, 9.2, 3.1), K.add('#ff4f9a', 0.9, {opacity: 0, side: THREE.FrontSide}), 0, 3, 0);
  const skin = K.solid('#7483bd', {metalness: 0.05, roughness: 0.5});
  K.mesh(s, new THREE.BoxGeometry(6, 9.9, 0.9), skin, 0, 3.2, -2.12);
  K.mesh(s, new THREE.BoxGeometry(6, 0.5, 4.1), skin, 0, 7.95, -0.5);
  const N = K.small ? 200 : 300;
  const E = K.dots(s, N, '#ffffff', 1.35, 1.7);
  const e = Array.from({length: N}, () => ({x: rnd() * 34 - 17, y: -0.8 + rnd() * 7.8, z: (rnd() - 0.5) * 2.4, v: 0.6 + rnd() * 0.8, r: rnd(), s: rnd() * 99}));
  let on = 0;

  return {
    scene: s,
    view: {at: V(0, 4, 0), r: 54, az: 0.35, pol: 1.1, min: 8, max: 95},
    doors: {atoms: () => V(6, 7.6, 2.5)},
    labels: [
      {at: () => V(0, 13.4, 0), text: () => on > 0.5 ? 'Gate ON: electrons flow' : 'Gate OFF: channel blocked', hot: () => on > 0.5},
      {at: () => V(-13, 10, 0), text: () => 'Source'},
      {at: () => V(13, 10, 0), text: () => 'Drain'}
    ],
    tick(snap, dt, t) {
      const busy = snap.cores.filter(c => c.busy).length / Math.max(1, snap.cores.length);
      const want = snap.power !== 'off' && (snap.key.down || Math.sin(t * (1.2 + busy * 5)) > (0.2 - busy * 0.7));
      on += ((want ? 1 : 0) - on) * (1 - Math.exp(-Math.max(dt, 0.008) * 10));
      gm.emissiveIntensity = on * 0.55;
      rims.forEach(m => { m.color.copy(C(on > 0.5 ? HOT : '#7f8fd8', 0.6 + on * 1.2)); });
      barrier.material.opacity = (1 - on) * 0.55;
      E.each((i, v, c) => {
        const a = e[i], open = on > 0.5, stop = -3.5 - a.r * 5.2;
        if (open || a.x > -3.4) a.x += dt * a.v * (open ? 14 : 9);
        else a.x += (stop - a.x) * (1 - Math.exp(-Math.max(dt, 0.008) * 2));
        if (a.x > 17) a.x -= 34;
        v.set(a.x + Math.sin(t * 5 * a.v + a.s) * 0.22, a.y + Math.sin(t * 6 + a.s * 3) * 0.25, a.z);
        c.lerp(new THREE.Color(HOT), Math.abs(a.x) < 3.4 ? 0 : 0.4);
        return Math.abs(a.x) > 10 ? 0 : 0.55 + on * 0.5;
      });
    }
  };
}

/* ---------- 5. Silicon atoms (diamond-cubic lattice + conduction drift) ---------- */
function buildAtoms(K) {
  const s = K.scene(1.9), rnd = random(8), A = 5.43, nx = K.small ? 4 : 5, ny = 3, nz = 2;
  s.fog = new THREE.Fog('#070a1c', 28, 66);
  const base = [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5], [0.25, 0.25, 0.25], [0.75, 0.75, 0.25], [0.75, 0.25, 0.75], [0.25, 0.75, 0.75]];
  const at = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) for (const b of base) {
    at.push(V((i + b[0] - nx / 2) * A, (j + b[1] - ny / 2) * A, (k + b[2] - nz / 2) * A));
  }
  const bonds = [];
  for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) if (at[i].distanceToSquared(at[j]) < 6) bonds.push([i, j]);
  const balls = K.many(s, new THREE.SphereGeometry(0.62, 16, 12), new THREE.MeshPhysicalMaterial({color: '#2f49c8', metalness: 0.2, roughness: 0.3, clearcoat: 0.5, emissive: '#16257c', emissiveIntensity: 0.5}), at.length);
  const sticks = K.many(s, new THREE.CylinderGeometry(0.13, 0.13, 1, 8), K.solid('#9db4ff', {metalness: 0.3, roughness: 0.3, emissive: '#3c56d8', emissiveIntensity: 0.4}), bonds.length);
  const up = V(0, 1, 0), q = new THREE.Quaternion(), d = V(0, 0, 0), seed = at.map(() => rnd() * 99), now = at.map(a => a.clone());
  const W = V(nx * A, ny * A, nz * A), NE = K.small ? 28 : 42;
  const free = Array.from({length: NE}, () => ({p: V((rnd() - 0.5) * W.x, (rnd() - 0.5) * W.y, (rnd() - 0.5) * W.z), v: V(0, 0, 0)}));
  const el = K.dots(s, NE, '#ffffff', 2.0, 2.0);
  const pair = K.dots(s, bonds.length * 2, '#8fd8ff', 0.65, 0.85);
  let drift = 0;

  return {
    scene: s,
    view: {at: V(0, 0, 0), r: K.small ? 42 : 44, az: 0.42, pol: 1.2, min: 4, max: 75},
    doors: {},
    labels: [
      {at: () => now[0], text: () => 'Silicon atom (fixed lattice)'},
      {at: () => free[0].p, text: () => 'Conduction electron (drift = current)', hot: () => true}
    ],
    tick(snap, dt, t) {
      const busy = snap.cores.filter(c => c.busy).length / Math.max(1, snap.cores.length);
      drift = lerp(drift, snap.power === 'off' ? 0 : 0.25 + busy * 0.9, 1 - Math.exp(-Math.max(dt, 0.008) * 3));
      at.forEach((a, i) => {
        const w = seed[i];
        now[i].set(a.x + Math.sin(t * 9 + w) * 0.06, a.y + Math.sin(t * 8.1 + w * 2) * 0.06, a.z + Math.sin(t * 7.3 + w * 3) * 0.06);
        balls.put(i, now[i].x, now[i].y, now[i].z);
      });
      balls.done();
      bonds.forEach(([a, b], i) => {
        d.copy(now[b]).sub(now[a]); const l = d.length();
        q.setFromUnitVectors(up, d.divideScalar(l));
        sticks.put(i, (now[a].x + now[b].x) / 2, (now[a].y + now[b].y) / 2, (now[a].z + now[b].z) / 2, 1, l, 1, null, q);
      });
      sticks.done();
      pair.each((i, v) => {
        const k = i >> 1, [a, b] = bonds[k];
        v.copy(now[a]).lerp(now[b], 0.5 + (i % 2 ? 0.13 : -0.13));
        return 0.5;
      });
      for (const f of free) {
        f.v.x += ((rnd() - 0.5) * 140 + drift * 34) * dt;
        f.v.y += (rnd() - 0.5) * 140 * dt;
        f.v.z += (rnd() - 0.5) * 140 * dt;
        f.v.multiplyScalar(Math.exp(-Math.max(dt, 0.008) * 2.4));
        f.p.addScaledVector(f.v, dt);
        for (const k of 'xyz') if (Math.abs(f.p[k]) > W[k] / 2) f.p[k] -= Math.sign(f.p[k]) * W[k];
      }
      el.each((i, v) => { v.copy(free[i].p); return 0.7 + drift * 0.5; });
    }
  };
}

/* ---------- 6. Unified memory (64 DRAM towers mapped 1-to-1 to vm.f + 8-bit key row) ---------- */
function buildMemory(K) {
  const s = K.scene(1.5, '#2dffb0'); s.fog = new THREE.Fog('#070a1c', 36, 92);
  K.grid(s, -2.5, '#1fc89a', 3.2, 70);
  const COLS = 8, ROWS = 8, PX = 3.3, PZ = 3.1, H = 9.5;
  const tube = K.many(s, new THREE.CylinderGeometry(1.0, 0.86, H, 18, 1, true).translate(0, H / 2, 0), K.glass('#7f9bff', 0.2, {roughness: 0.06}), 64);
  const fill = K.many(s, new THREE.CylinderGeometry(0.78, 0.68, H, 16).translate(0, H / 2, 0), new THREE.MeshBasicMaterial(), 64);
  const pos = [];
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
    const x = (i - COLS / 2 + 0.5) * PX;
    const z = (j - ROWS / 2 + 0.5) * PZ;
    pos.push({x, z});
    tube.put(j * COLS + i, x, 0, z);
  }
  tube.done();

  /* Front row: live 8 bits of the last typed key */
  const keyBits = K.canvas(1024, 128, (g, w, h, bits, ch) => {
    g.font = '700 84px Oxanium, Inter, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 8; i++) {
      g.fillStyle = bits[i] === '1' ? '#2fe0ff' : '#5565a8';
      g.fillText(bits[i], (i + 0.5) * 128, 64);
    }
  });
  const plate = K.mesh(s, new THREE.PlaneGeometry(8 * PX, 2.8), new THREE.MeshBasicMaterial({map: keyBits.t, transparent: true, depthWrite: false}), 0, H + 1.8, (ROWS / 2 - 0.5) * PZ + 1.4);
  plate.renderOrder = 8;

  const colMap = {
    free: new THREE.Color('#0c1738'),
    wired: new THREE.Color(NOVA),
    active: new THREE.Color(HOT),
    inactive: new THREE.Color('#2855b8'),
    comp: new THREE.Color('#ff5fd0')
  };
  let curBits = '', curLevel = 'normal', curComp = 0;

  return {
    scene: s,
    view: {at: V(0, 4.5, 1), r: K.small ? 52 : 46, az: 0.25, pol: 1.08, min: 9, max: 88},
    doors: {},
    labels: [
      {at: () => V(0, H + 3.4, (ROWS / 2 - 0.5) * PZ + 1.4), text: () => `Last key bits: ${curBits}`, hot: () => true},
      {at: () => V(-COLS * PX / 2, 5, 0), text: () => `Pressure: ${curLevel} · compressed: ${curComp}`}
    ],
    tick(snap, dt, t) {
      curLevel = snap.vm.level;
      curComp = snap.vm.comp;
      const bStr = snap.key.bits || '01101011';
      if (bStr !== curBits) { curBits = bStr; keyBits.paint(bStr, snap.key.char); }
      const sweep = Math.floor((t * 1.4) % ROWS);
      for (let i = 0; i < 64; i++) {
        const st = snap.vm.frames[i] || 'free';
        const p = pos[i];
        const row = Math.floor(i / COLS);
        const h = st === 'free' ? 0.04 : st === 'comp' ? 0.52 : st === 'inactive' ? 0.65 : st === 'wired' ? 0.94 : 0.82;
        const boost = row === sweep ? 1.25 : 1.0;
        fill.put(i, p.x, 0.1, p.z, 1, h, 1);
        fill.setColorAt(i, (colMap[st] || colMap.free).clone().multiplyScalar(boost));
      }
      fill.done();
    }
  };
}

/* ---------- 7. APFS & NAND storage (96 live copy-on-write blocks + AES engine) ---------- */
function buildStorage(K) {
  const s = K.scene(1.4, '#2fe0ff'); s.fog = new THREE.Fog('#070a1c', 44, 110);
  K.grid(s, -2.5, '#3c63ff', 3.2, 80);
  const COLS = 12, ROWS = 8, PX = 2.6, PZ = 2.6;
  const board = K.mesh(s, new RoundedBoxGeometry(COLS * PX + 3, 0.8, ROWS * PZ + 3, 2, 0.2), K.solid('#121a40', {metalness: 0.7, roughness: 0.4}), 0, -0.5, 0);
  K.edges(board, '#4d7dff', 0.8);
  const blocks = K.many(s, new RoundedBoxGeometry(2.1, 1.5, 2.1, 2, 0.18), new THREE.MeshStandardMaterial({metalness: 0.35, roughness: 0.35}), 96);
  const pos = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    pos.push({x: (c - COLS / 2 + 0.5) * PX, z: (r - ROWS / 2 + 0.5) * PZ});
  }
  const aes = K.mesh(s, new RoundedBoxGeometry(5.5, 3.2, 16, 3, 0.3), K.glass('#a56bff', 0.32), -COLS * PX / 2 - 4.5, 1.6, 0);
  K.edges(aes, NOVA, 1.2);
  K.sign(s, 'AES ENGINE', 9, 1.8, -COLS * PX / 2 - 4.5, 3.3, 0);
  const dma = K.stream(s, [V(-COLS * PX / 2 - 7, 1.6, 0), V(-COLS * PX / 2 - 1, 1.2, 0), V(0, 1.4, 0)], 28, HOT, 0.7);
  const stateCol = {
    free: new THREE.Color('#13204a'),
    live: new THREE.Color(HOT),
    snap: new THREE.Color(NOVA),
    old: new THREE.Color('#2c4478'),
    meta: new THREE.Color('#ff5fd0')
  };
  let info = 'xid 1 · 0 pending';

  return {
    scene: s,
    view: {at: V(-1.5, 1.5, 0), r: K.small ? 54 : 46, az: 0.35, pol: 0.96, min: 10, max: 90},
    doors: {},
    labels: [
      {at: () => V(-COLS * PX / 2 - 4.5, 4.4, 0), text: () => 'Hardware AES'},
      {at: () => V(0, 3.8, -ROWS * PZ / 2), text: () => info, hot: () => true}
    ],
    tick(snap, dt, t) {
      info = `APFS xid ${snap.apfs.xid} · ${snap.apfs.files.length} files · ${snap.apfs.snaps} snaps · ${snap.apfs.pend} pending`;
      const pulse = 0.75 + 0.25 * Math.sin(t * 4);
      for (let i = 0; i < 96; i++) {
        const b = snap.apfs.blocks[i] || {state: 'free', clone: false};
        const p = pos[i];
        const h = b.state === 'free' ? 0.35 : b.state === 'meta' ? 1.8 : b.state === 'live' ? 1.45 : b.state === 'snap' ? 1.2 : 0.75;
        const c = (stateCol[b.state] || stateCol.free).clone();
        if (b.clone) c.lerp(new THREE.Color('#ffffff'), 0.45 * pulse);
        blocks.put(i, p.x, h / 2, p.z, 1, h, 1, c);
      }
      blocks.done();
      dma.run(t * 0.6, snap.apfs.pend > 0 ? 1 : 0.16);
    }
  };
}

/* ---------- 8. Display pixel (RGB subpixels + shutters driven live by brightness) ---------- */
function buildPixel(K) {
  const s = K.scene(1.3, '#ff5fd0'); s.fog = new THREE.Fog('#070a1c', 60, 130);
  K.grid(s, -15, '#d04fd8', 10.4, 70);
  const cols = ['#ff3b6b', '#2dff9a', '#3b8bff'], X = k => (k - 1) * 3.4;
  K.mesh(s, new RoundedBoxGeometry(11.4, 1, 10.6, 2, 0.2), new THREE.MeshBasicMaterial({color: C('#dbe8ff', 0.75)}), 0, -12, 0);
  for (const y of [-6.2, 7.3]) K.edges(K.mesh(s, new THREE.BoxGeometry(11.4, 0.35, 10.6), K.glass('#90b0ff', 0.14, {side: THREE.FrontSide}), 0, y, 0), '#a9b8ff', 0.7);
  const glass = cols.map((col, k) => K.mesh(s, new THREE.BoxGeometry(3, 0.7, 9), new THREE.MeshBasicMaterial({color: col}), X(k), 6, 0));
  const dot = K.mesh(s, new RoundedBoxGeometry(3.6, 0.2, 3.6, 3, 0.08), K.light('#ffffff', 1), 0, 11.4, 0);
  const shine = K.halo(s, '#dfeaff', 10, 0.55); shine.position.y = 11.4;
  const rnd = random(4);
  const rods = [];
  const body = K.many(s, new THREE.CapsuleGeometry(0.24, 1.1, 4, 8).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({roughness: 0.3}), 81);
  for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) for (let z = 0; z < 3; z++) {
    rods.push({x: X(k) + (i - 1) * 0.95, y: -0.5 + (j - 1) * 1.5, z: (z - 1) * 2.5, r: (rnd() - 0.5) * 0.2});
  }
  const e = new THREE.Euler(), q = new THREE.Quaternion(), shut = new THREE.Color('#6f859c'), lit = new THREE.Color('#5fe6ff'), c = new THREE.Color();
  const beam = K.dots(s, 180, '#eaf2ff', 0.75, 1.4), bs = Array.from({length: 180}, (_, i) => [X(i % 3) + (rnd() - 0.5) * 2.2, (rnd() - 0.5) * 8, rnd()]);
  let open = 0.75;

  return {
    scene: s,
    view: {at: V(0, 1, 0), r: K.small ? 58 : 54, az: 0.6, pol: 1.18, min: 10, max: 95},
    doors: {crystal: () => V(5.5, -0.4, 2)},
    labels: [
      {at: () => V(2.4, 11.4, -2), text: () => `Subpixel shutters: ${Math.round(open * 100)}% open`, hot: () => open > 0.3},
      {at: () => V(-5.6, -12, 5.2), text: () => 'Backlight'},
      {at: () => V(5.6, 6, 5.2), text: () => 'RGB color strips'}
    ],
    tick(snap, dt, t) {
      open = lerp(open, snap.pixel.open, 1 - Math.exp(-Math.max(dt, 0.008) * 8));
      glass.forEach((m, k) => m.material.color.set(cols[k]).multiplyScalar(0.18 + open * 1.05));
      dot.material.color.setScalar(0.08 + open);
      shine.material.opacity = open * 0.6;
      c.copy(shut).lerp(lit, open);
      rods.forEach((r, i) => {
        e.set(0, r.r - open * 0.8 + Math.sin(t * 2.2 + i) * 0.05, 0);
        body.put(i, r.x, r.y, r.z, 1, 1, 1, c, q.setFromEuler(e));
      });
      body.done();
      beam.each((i, v) => {
        const q2 = bs[i], u = (q2[2] + t * 0.18) % 1;
        v.set(q2[0], lerp(-11.4, 10.6, u), q2[1]);
        return u > 0.48 ? open * 0.9 : 0.72;
      });
    }
  };
}

/* ---------- 9. Liquid crystals (polarized wave rotation driven by display brightness) ---------- */
function buildCrystal(K) {
  const s = K.scene(1.6, '#2fe0d0'), rnd = random(17);
  s.fog = new THREE.Fog('#070a1c', 60, 125);
  const nx = 6, ny = 5, nz = 4, rods = [];
  for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
    rods.push({x: (i - nx / 2 + 0.5) * 3.3, y: (j - ny / 2 + 0.5) * 3.1, z: (k - nz / 2 + 0.5) * 4.2, s: rnd() * 99, lag: Math.abs((j + 0.5) / ny * 2 - 1)});
  }
  const body = K.many(s, new THREE.CapsuleGeometry(0.62, 2.7, 6, 14).rotateX(Math.PI / 2), new THREE.MeshPhysicalMaterial({roughness: 0.2, metalness: 0.1, clearcoat: 0.8}), rods.length);
  const e = new THREE.Euler(), q = new THREE.Quaternion(), c = new THREE.Color(), lit = new THREE.Color('#5fe6ff'), shut = new THREE.Color('#7f8df0');
  const mkFilter = (y, turn) => {
    const p = K.mesh(s, new THREE.BoxGeometry(25, 0.5, 18), K.glass('#7f94ff', 0.16, {side: THREE.FrontSide}), 0, y, 0);
    K.edges(p, '#a9b8ff', 1.2);
    const g = K.many(s, new THREE.BoxGeometry(turn ? 24.4 : 0.5, 0.08, turn ? 0.5 : 17.4), K.light('#6f86ff', 0.8), 11);
    for (let i = 0; i < 11; i++) turn ? g.put(i, 0, y, (i - 5) * 1.62) : g.put(i, (i - 5) * 2.24, y, 0);
    g.done();
  };
  mkFilter(-10, false); mkFilter(10, true);
  const PT = 160, SP = 7, rays = K.dots(s, PT * SP, '#ffffff', 1.5, 1.7);
  rays.material.depthTest = false; rays.renderOrder = 10;
  let open = 0.75;

  return {
    scene: s,
    view: {at: V(0, 1, 0), r: K.small ? 72 : 68, az: 0.5, pol: 1.08, min: 8, max: 110},
    doors: {},
    labels: [
      {at: () => V(0, 13.5, 0), text: () => open > 0.35 ? `Polarized light passes (${Math.round(open * 100)}%)` : 'Light blocked by top filter', hot: () => open > 0.35},
      {at: () => V(-12, -10, 9), text: () => 'Bottom polarizer'},
      {at: () => V(-12, 10, 9), text: () => 'Top polarizer (90°)'}
    ],
    tick(snap, dt, t) {
      open = lerp(open, snap.pixel.open, 1 - Math.exp(-Math.max(dt, 0.008) * 6));
      const a = Math.asin(Math.sqrt(clamp(open))) * 0.5;
      c.copy(shut).lerp(lit, open);
      rods.forEach((r, i) => {
        e.set(0, -a * (1 - r.lag * 0.28) * 1.45 + Math.sin(t * 2 + r.s) * 0.05, 0);
        body.put(i, r.x, r.y, r.z, 1, 1, 1, c, q.setFromEuler(e));
      });
      body.done();
      rays.each((i, v) => {
        const k = i / SP | 0, m = (i % SP) / (SP - 1), y = -17 + (k / PT) * 34;
        const w = Math.sin(y * 0.62 - t * 4) * 5.8 * m;
        const turn = y < -10 ? k * 2.2 : ease(clamp((y + 7) / 14)) * open * (Math.PI / 2);
        v.set(w * Math.sin(turn), y, w * Math.cos(turn));
        return (y > 10 ? open : 1) * (m > 0.99 ? 1.2 : 0.2 + m * 0.16);
      });
    }
  };
}

const BUILDERS = {
  key: buildKey,
  chip: buildChip,
  core: buildCore,
  gate: buildGate,
  atoms: buildAtoms,
  memory: buildMemory,
  storage: buildStorage,
  pixel: buildPixel,
  crystal: buildCrystal
};

export function createDiveManager({small, getEnv, sky}) {
  const cache = new Map();
  const K = makeKit(small, getEnv);

  function get(id) {
    if (!BUILDERS[id]) return null;
    if (!cache.has(id)) {
      const built = BUILDERS[id](K);
      built.id = id;
      built.cam = new THREE.PerspectiveCamera(36, 1, 0.3, 500);
      built.look = built.view.at.clone();
      built.cam.position.setFromSpherical(new THREE.Spherical(built.view.r, built.view.pol, built.view.az)).add(built.look);
      built.cam.lookAt(built.look);
      cache.set(id, built);
    }
    return cache.get(id);
  }

  function attachSky(world) {
    if (!sky) return;
    sky.disc.position.set(0, -34, -14);
    sky.disc.scale.setScalar(1.6);
    sky.dim(0.65);
    world.scene.add(sky.sky, sky.disc);
  }

  function dispose() {
    cache.forEach(w => {
      w.scene.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach(m => m.dispose());
        }
      });
    });
    cache.clear();
  }

  return {get, attachSky, has: id => cache.has(id), tones: SKY_TONE, dispose};
}
