/* Live 3D macOS Software X-ray schematic floating above the M1 Pro chassis when toggled on.
   Zero per-frame cost when hidden. */
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {HOT, NOVA, V} from './space.js';

const TIERS = [
  {id: 'krn', label: 'XNU Kernel', y: 28, color: '#a56bff', nodes: ['sched', 'vm', 'apfs', 'mach', 'hid', 'bsd']},
  {id: 'svc', label: 'System Services', y: 54, color: '#24c4e8', nodes: ['launchd', 'windowserver', 'mds', 'tccd', 'logd', 'powerd']},
  {id: 'app', label: 'Running Apps', y: 80, color: '#2fe0ff', nodes: ['finder', 'textedit', 'safari', 'terminal', 'music', 'activity']}
];

export function createXray({parent, DATA}) {
  const group = new THREE.Group();
  group.visible = false;
  group.renderOrder = 25;
  /* Mac root is Z-up; rotate +90deg around X so local Y points straight up above the keyboard. */
  group.rotation.x = Math.PI / 2;
  group.position.set(0, -14, 0);
  parent.add(group);

  const nodeMeshes = new Map();
  const picks = [];
  const tierGeo = new RoundedBoxGeometry(176, 1.4, 78, 2, 0.7);
  const nodeGeo = new RoundedBoxGeometry(20, 4.2, 18, 2, 0.9);
  const edgeMat = col => new THREE.LineBasicMaterial({color: col, transparent: true, opacity: 0.5});

  const makeTag = (text, color) => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const g = c.getContext('2d');
    g.font = '600 28px Metropolis, system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 7; g.lineJoin = 'round'; g.strokeStyle = 'rgba(4,5,13,0.92)';
    g.strokeText(text, 128, 32);
    g.fillStyle = color; g.fillText(text, 128, 32);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(46, 11.5), new THREE.MeshBasicMaterial({map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide}));
    return m;
  };

  for (const tier of TIERS) {
    const plate = new THREE.Mesh(tierGeo, new THREE.MeshBasicMaterial({color: tier.color, transparent: true, opacity: 0.1, depthWrite: false}));
    plate.position.set(0, tier.y, 0);
    plate.add(new THREE.LineSegments(new THREE.EdgesGeometry(tierGeo), edgeMat(tier.color)));
    group.add(plate);

    const lbl = makeTag(tier.label, tier.color);
    lbl.position.set(-116, tier.y + 4, 0);
    group.add(lbl);

    tier.nodes.forEach((id, idx) => {
      const col = idx % 3, row = Math.floor(idx / 3);
      const x = (col - 1) * 52;
      const z = (row - 0.5) * 34;
      const mat = new THREE.MeshStandardMaterial({
        color: tier.color,
        emissive: tier.color,
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.38,
        roughness: 0.25,
        metalness: 0.2
      });
      const mesh = new THREE.Mesh(nodeGeo, mat);
      mesh.position.set(x, tier.y + 3.2, z);
      mesh.userData.xray = id;
      group.add(mesh);
      picks.push(mesh);

      const label = DATA?.PART?.[id]?.name || id;
      const tag = makeTag(label.slice(0, 14), '#eaf2ff');
      tag.position.set(x, tier.y + 9.2, z);
      tag.scale.setScalar(0.72);
      group.add(tag);

      nodeMeshes.set(id, {mesh, mat, tag, pos: V(x, tier.y + 3.2, z), baseColor: new THREE.Color(tier.color), pulse: 0});
    });
  }

  /* Dynamic pulse beams pool (up to 6 active live IPC/syscall arcs) */
  const BEAM_N = 6;
  const beams = Array.from({length: BEAM_N}, () => {
    const g = new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), V(0, 1, 0)]);
    const m = new THREE.LineBasicMaterial({color: HOT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false});
    const line = new THREE.Line(g, m);
    line.visible = false;
    group.add(line);
    return {line, g, m, age: 99};
  });
  let lastWorld = null, lastPulseId = 0;

  function setVisible(v) {
    group.visible = !!v;
  }

  function update(os, dt) {
    if (!group.visible) return;
    const w = os.w;
    if (w !== lastWorld || (w.pulseSeq || 0) < lastPulseId) { lastWorld = w; lastPulseId = 0; }
    for (const [id, n] of nodeMeshes) {
      const running = id === 'sched' || id === 'vm' || id === 'apfs' || id === 'mach' || id === 'hid' || id === 'bsd' || !!w.find(id) || (id === 'activity' && os.wins.some(v => v.app === 'activity'));
      n.pulse = Math.max(0, n.pulse - dt * 1.4);
      const targetOp = running ? 0.72 + n.pulse * 0.28 : 0.14;
      n.mat.opacity += (targetOp - n.mat.opacity) * Math.min(1, dt * 8);
      n.mat.emissiveIntensity = (running ? 0.45 : 0.08) + n.pulse * 1.8;
      n.tag.visible = running || n.pulse > 0.1;
    }

    const pulses = w.pulses || [];
    for (const p of pulses) {
      const pid = p.id ?? 0;
      if (pid <= lastPulseId) continue;
      lastPulseId = pid;
      const a = nodeMeshes.get(p.from) || nodeMeshes.get(p.mode === 'kernel' ? 'mach' : 'windowserver');
      const b = nodeMeshes.get(p.to) || nodeMeshes.get(p.mode === 'kernel' ? 'sched' : os.active());
      if (!a || !b || a === b) continue;
      a.pulse = 1; b.pulse = 1;
      const slot = beams.sort((x, y) => y.age - x.age)[0];
      const mid = a.pos.clone().lerp(b.pos, 0.5); mid.y += 10;
      const curve = new THREE.QuadraticBezierCurve3(a.pos, mid, b.pos);
      slot.g.setFromPoints(curve.getPoints(16));
      slot.m.color.set(p.mode === 'kernel' ? NOVA : HOT);
      slot.age = 0;
      slot.line.visible = true;
    }

    for (const beam of beams) {
      if (!beam.line.visible) continue;
      beam.age += dt;
      if (beam.age > 1.2) { beam.line.visible = false; continue; }
      beam.m.opacity = (1 - beam.age / 1.2) * 0.9;
    }
  }

  return {group, picks, setVisible, update, isVisible: () => group.visible};
}
