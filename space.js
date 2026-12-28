/* What both 3D pages share: the sky and galaxy, the lamps the metal reflects, and the Mac model in the page's colours. */
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

export const HOT = '#2fe0ff', NOVA = '#a56bff', V = (x, y, z) => new THREE.Vector3(x, y, z), B = (x, y, z) => V(x, z, -y);   // B: the model's own directions (right, back, up)

/* The sky, and the spiral galaxy the Mac floats above. Every star is one dot, so all of it is two draws. */
export function galaxy(small, dpr) {
  const rnd = (() => { let a = 7; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })(), gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  const stars = (n, put, spin) => { const p = new Float32Array(n * 3), c = new Float32Array(n * 3), z = new Float32Array(n), k = new THREE.Color(), v = V(0, 0, 0); for (let i = 0; i < n; i++) { z[i] = put(v, k, i); p.set([v.x, v.y, v.z], i * 3); c.set([k.r, k.g, k.b], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('size', new THREE.BufferAttribute(z, 1));
    const m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {t: {value: 0}, px: {value: dpr}, dim: {value: 1}}, vertexColors: true,
      vertexShader: `attribute float size; uniform float t, px; varying vec3 vC; varying float vA; void main() { vec3 p = position; ${spin ? 'float r = length(p.xz), a = t * .5 / (6. + r * .35), s = sin(a), c = cos(a); p.xz = mat2(c, -s, s, c) * p.xz;' : ''} vC = color; vA = .78 + .22 * sin(t * 1.3 + position.x * 7. + position.z * 3.); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); gl_PointSize = size * px; }`,
      fragmentShader: 'uniform float dim; varying vec3 vC; varying float vA; void main() { float d = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., .0, d); gl_FragColor = vec4(vC, a * a * vA * dim); }'});
    const o = new THREE.Points(g, m); o.frustumCulled = false; return o; };
  const HUE = ['#ffffff', '#bfe9ff', '#5fdcff', '#8f7bff', '#d47bff', '#ff7bd5'];
  const sky = stars(small ? 1500 : 2600, (v, k) => { v.set(gauss(), gauss(), gauss()).normalize().multiplyScalar(300); k.set(HUE[rnd() * 5 | 0]).multiplyScalar(.5 + rnd() * .5); return rnd() < .05 ? 5 + rnd() * 3 : 1.8 + rnd() * 1.6; }); sky.renderOrder = -5;
  const disc = new THREE.Group(), R = 50, inner = new THREE.Color('#d9f6ff'), mid = new THREE.Color('#38c8ff'), far = new THREE.Color('#8a4dff'), rose = new THREE.Color('#ff5fd0');
  const arms = stars(small ? 13000 : 26000, (v, k, i) => { const u = Math.pow(rnd(), .62), r = 3 + u * R, arm = i % 3 * Math.PI * 2 / 3, loose = i % 6 === 0 ? 2.2 : .3, a = arm + Math.log(r) * 2.6 + gauss() * loose; v.set(Math.cos(a) * r, gauss() * (3.2 - 2.4 * u), Math.sin(a) * r);
    k.copy(u < .4 ? inner : mid).lerp(u < .4 ? mid : far, u < .4 ? u / .4 : (u - .4) / .6); if (rnd() < .1) k.lerp(rose, .8); k.multiplyScalar((.5 + rnd() * .8) * (1 - .35 * u)); return rnd() < .04 ? 5 + rnd() * 5 : 1.8 + rnd() * 2.2; }, true); arms.renderOrder = -3;
  /* soft gas behind the stars, painted once */
  const N = 512, sum = new Float32Array(N * N * 3), puff = (x, y, r, col, a) => { x /= 2; y /= 2; r /= 2; const q = col.split(','); for (let j = Math.max(0, y - r | 0); j < Math.min(N, y + r); j++) for (let i = Math.max(0, x - r | 0); i < Math.min(N, x + r); i++) { const f = 1 - Math.hypot(i - x, j - y) / r; if (f > 0) for (let n = 0; n < 3; n++) sum[(j * N + i) * 3 + n] += q[n] * a * f * f * (3 - 2 * f); } };
  puff(512, 512, 190, '60,110,255', .2); puff(512, 512, 70, '190,225,255', .26);
  /* thin threads of gas along the arms, with dark gaps between them */
  for (let i = 0; i < 2600; i++) { const u = rnd(), r = 34 + u * 430, side = gauss(), a = i % 3 * Math.PI * 2 / 3 + Math.log(3 + (r / 512) * (R + 3)) * 2.6 + side * .2 + Math.sin(r * .09 + i % 3) * .05; puff(512 + Math.cos(a) * r, 512 + Math.sin(a) * r, 5 + rnd() * rnd() * 26, u < .4 ? '50,140,255' : rnd() < .22 ? '225,70,190' : '115,75,255', .1 * (1.1 - u) * (1 - Math.abs(side) * .6)); }
  const px = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { for (let n = 0; n < 3; n++) px[i * 4 + n] = Math.min(255, sum[i * 3 + n] + rnd()); px[i * 4 + 3] = 255; } const tex = new THREE.DataTexture(px, N, N); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true; const gas = new THREE.Mesh(new THREE.PlaneGeometry(R * 2 + 6, R * 2 + 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map: tex, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, depthWrite: false, toneMapped: false, fog: false})); gas.renderOrder = -4;
  disc.add(gas, arms); disc.position.set(0, -9, 0);
  return {sky, disc, dim(k) { arms.material.uniforms.dim.value = k; gas.material.color.setScalar(k < .5 ? .22 : k < 1 ? .28 : .5); }, tick(t) { sky.material.uniforms.t.value = arms.material.uniforms.t.value = t; gas.rotation.y = -t * .012; }};
}

/* A big white lamp on the left, violet light on the right, dusky blue all round. */
export function lamps(gl, scene, others = () => []) {
  const st = new THREE.Scene(); st.background = new THREE.Color('#565c86'); const lamp = (x, y, z, w, h, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); st.add(m); };
    lamp(-30, 38, 24, 40, 34, '#ffffff', 3.6); lamp(38, 24, 6, 16, 28, '#a884ff', 6); lamp(0, 30, -36, 44, 12, '#e4eaff', 4); lamp(0, 55, 0, 60, 60, '#dfe6ff', 1.5); lamp(-46, 8, -8, 10, 30, '#c9e6ff', 2); lamp(0, 5, 60, 90, 16, '#e6e9ff', 2.4);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#5a548c'})); fl.position.y = -9; st.add(fl);
    const paint = () => { const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(st, .02, 1, 200).texture; pm.dispose(); for (const s of others()) s.environment = scene.environment; }; paint(); scene.environmentIntensity = .92;
    /* A phone can take the graphics memory away, for example while you use another app. The reflections were painted there, so they are painted again. */
    gl.domElement.addEventListener('webglcontextrestored', paint);
}

export async function loadMac(aniso) {
  const here = f => new URL(f, import.meta.url).href;
  const [glb, ao] = await Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(here('model/mac.glb')), new THREE.TextureLoader().loadAsync(here('model/ao.jpg'))]);
  ao.flipY = false; ao.channel = 1; const model = glb.scene;
  const part = {}, picks = [], NAME = {chiplid: 'chip', fanL: 'fans', fanR: 'fans'}, seen = new Set(), lidM = [];
  /* Real ribbons and battery stickers are amber; here they take the colours of the scene. */
  const TONE = {amber: '#5b3fd6', copper: '#9d7bff', gold: '#a9d8ff', hot: HOT}, cooled = new Map(), cool = t => { if (!cooled.has(t.source)) { const i = t.image, c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height); for (let q = 0; q < d.data.length; q += 4) if (d.data[q] - d.data[q + 2] > 60) { d.data[q] = 150; d.data[q + 1] = 160; d.data[q + 2] = 255; } g.putImageData(d, 0, 0); const n = new THREE.CanvasTexture(c); n.colorSpace = t.colorSpace; n.flipY = t.flipY; n.wrapS = t.wrapS; n.wrapT = t.wrapT; n.channel = t.channel; cooled.set(t.source, n); } return cooled.get(t.source); };
  model.traverse(o => { if (!o.isMesh) return; let p = o; while (p && !p.name.match(/^(battery|board|case|chip|chiplid|fanL|fanR|fans|camera|lid|memory|o_\w+|ports|speakers|storage|trackpad|wifi)$/)) p = p.parent; const n = p?.name || 'case'; (part[n] ||= []).push(o);
    if (n === 'lid' || n === 'camera') { o.material = o.material.clone(); o.renderOrder = 4; lidM.push(o.material); } // the see-through lid is drawn after the parts under it, before the paths
    const m = o.material; o.receiveShadow = !n.startsWith('o_'); o.castShadow = o.receiveShadow && n !== 'lid' && n !== 'camera'; if (!seen.has(m)) { seen.add(m); if (!n.startsWith('o_')) { m.aoMap = ao; m.aoMapIntensity = 1; } if (m.map) m.map.anisotropy = aniso; if (m.metalness > .5) m.envMapIntensity = 1.12; if (m.name === 'tps') m.envMapIntensity = .8; if (m.name === 'alu') m.color.set('#dcdde0'); if (TONE[m.name]) m.color.set(TONE[m.name]); if (/^batt\.png/.test(m.name) && m.map) m.map = cool(m.map); m.needsUpdate = true; }
    if (!n.startsWith('o_')) { o.userData.part = NAME[n] || n; picks.push(o); } });
  /* Bare silicon shines in colours, like a soap film. */
  for (const o of part.chiplid) if (o.material.name === 'silver') { const m = new THREE.MeshPhysicalMaterial({aoMap: ao, color: '#6f8fbd', metalness: .8, roughness: .3, iridescence: .3, iridescenceIOR: 1.9, iridescenceThicknessRange: [260, 260], envMapIntensity: .62}); o.material = m; }
  return {model, part, picks, lidM};
}
