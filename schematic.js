/* Pure state, scale graph, and live telemetry snapshot for the unified 3D macOS schematic.
   No DOM or Three.js dependencies so Node can test it directly (test.js). */
(function (root) {
'use strict';

const SCALES = {
  mac: {
    id: 'mac',
    name: 'The Mac',
    up: null,
    size: 0.31,
    part: null,
    children: ['key', 'chip', 'memory', 'storage', 'pixel'],
    summary: '14-inch MacBook Pro (M1 Pro). Operate it live or dive into any component.'
  },
  key: {
    id: 'key',
    name: 'Under the key',
    up: 'mac',
    size: 0.03,
    part: 'keyboard',
    children: [],
    summary: 'Scissor switch and rubber dome closing electrical contacts as you type.'
  },
  chip: {
    id: 'chip',
    name: 'M1 Pro chip',
    up: 'mac',
    size: 0.04,
    part: 'soc',
    children: ['core'],
    summary: '6 performance cores, 2 efficiency cores, 16 GPU cores, Neural Engine, and shared cache running live threads.'
  },
  core: {
    id: 'core',
    name: 'CPU core',
    up: 'chip',
    size: 1.6e-3,
    part: 'soc',
    children: ['gate'],
    note: 'Not to scale: six blocks stand for many',
    summary: 'Instruction pipeline switching live between user-space apps (cyan) and XNU kernel mode (violet).'
  },
  gate: {
    id: 'gate',
    name: 'FinFET transistor',
    up: 'core',
    size: 1.6e-7,
    part: 'soc',
    children: ['atoms'],
    note: 'Not to scale, and cut open along the front',
    summary: 'Silicon fin wrapped by a thin insulator; gate voltage opens electron flow.'
  },
  atoms: {
    id: 'atoms',
    name: 'Silicon atoms',
    up: 'gate',
    size: 3e-9,
    part: 'soc',
    children: [],
    note: 'Loose electrons are really far fewer',
    summary: 'Diamond-cubic silicon lattice with covalent bonds and drifting conduction electrons.'
  },
  memory: {
    id: 'memory',
    name: 'Unified memory',
    up: 'mac',
    size: 9e-7,
    part: 'ram',
    children: [],
    note: 'Not to scale: real towers are thinner',
    summary: '16 GB LPDDR5 DRAM cells mapped live to virtual memory frames (wired, active, compressed, free).'
  },
  storage: {
    id: 'storage',
    name: 'APFS & NAND storage',
    up: 'mac',
    size: 1e-5,
    part: 'ssd',
    children: [],
    note: 'Schematic grid of the 96 simulated APFS blocks',
    summary: 'Hardware AES engine and 96 APFS copy-on-write blocks, clones, snapshots, and checkpoints.'
  },
  pixel: {
    id: 'pixel',
    name: 'Display pixel',
    up: 'mac',
    size: 3e-4,
    part: 'screen',
    children: ['crystal'],
    note: 'Not to scale: the layers are pulled apart',
    summary: 'RGB subpixels and shutters driven by the live framebuffer brightness and active window.'
  },
  crystal: {
    id: 'crystal',
    name: 'Liquid crystals',
    up: 'pixel',
    size: 1.4e-8,
    part: 'screen',
    children: [],
    note: 'Not to scale: the filters are really far apart',
    summary: 'Rod-shaped molecules rotating polarized backlight between crossed filters.'
  }
};

const SCALE_ORDER = ['mac', 'key', 'chip', 'core', 'gate', 'atoms', 'memory', 'storage', 'pixel', 'crystal'];

const PART_TO_SCALE = {
  keyboard: 'key',
  soc: 'chip',
  ram: 'memory',
  ssd: 'storage',
  screen: 'pixel',
  display: 'pixel',
  lid: 'pixel'
};

const KEYNUM = {
  a: 0, s: 1, d: 2, f: 3, h: 4, g: 5, z: 6, x: 7, c: 8, v: 9, b: 11,
  q: 12, w: 13, e: 14, r: 15, y: 16, t: 17, o: 31, u: 32, i: 34, p: 35,
  l: 37, j: 38, k: 40, n: 45, m: 46, ' ': 49,
  '1': 18, '2': 19, '3': 20, '4': 21, '6': 22, '5': 23, '=': 24, '9': 25,
  '7': 26, '-': 27, '8': 28, '0': 29, ']': 30, '[': 33, "'": 39, ';': 41,
  '\\': 42, ',': 43, '/': 44, '.': 47, '`': 50
};

const TIME_MODES = {
  live: {id: 'live', scale: 1, label: 'Live 1×'},
  slow: {id: 'slow', scale: 0.15, label: 'Slow'},
  micro: {id: 'micro', scale: 0.02, label: 'Micro'},
  pause: {id: 'pause', scale: 0, label: 'Paused'}
};

const KERNEL_PROCS = new Set(['kernel', 'kernel_task']);

const bits = ch => ((String(ch || 'k').charCodeAt(0)) & 255).toString(2).padStart(8, '0');
const keyNumber = ch => KEYNUM[String(ch || 'k').toLowerCase()];
const partToScale = partName => PART_TO_SCALE[partName] || null;

/* Plain-English width labels: cm, mm, then fractions of a human hair (~80 µm). */
const near = m => {
  if (!(m > 0)) return '0 cm';
  if (m >= 0.01) return `${+(m * 100).toPrecision(2)} cm`;
  if (m >= 8e-5) return `${+(m * 1e3).toPrecision(2)} mm`;
  return `1/${(+(8e-5 / m).toPrecision(2)).toLocaleString('en-US')} of a hair`;
};

/* Trail from 'mac' down to id: [{id, name}, ...]. */
function trail(id) {
  const out = [];
  let cur = SCALES[id] ? id : 'mac';
  while (cur) {
    out.unshift({id: cur, name: SCALES[cur].name});
    cur = SCALES[cur].up;
  }
  return out;
}

/* Shortest sequence of scale IDs to move from `from` to `to` (excluding `from`). */
function way(from, to) {
  if (!SCALES[from] || !SCALES[to] || from === to) return [];
  const line = x => {
    const l = [x];
    while (SCALES[x].up) l.push(x = SCALES[x].up);
    return l;
  };
  const a = line(from);
  const b = line(to);
  const top = a.find(x => b.includes(x));
  return [...a.slice(1, a.indexOf(top) + 1), ...b.slice(0, b.indexOf(top)).reverse()];
}

/* Build a pure snapshot of live MacOS + World state for deep-dive 3D worlds and HUD readouts. */
function snapshot(os, extra = {}) {
  const w = os.w;
  const pCores = w.sched.P.cores;
  const eCores = w.sched.E.cores;
  const live = os.state === 'on' || os.state === 'locked';
  const cores = [...pCores, ...eCores].map((c, idx) => {
    const t = live ? c.t : null;
    const proc = t ? t.proc : '';
    const qos = t ? t.qos : '';
    const kernel = !!t && KERNEL_PROCS.has(proc);
    return {
      id: c.id,
      cluster: idx < pCores.length ? 'P' : 'E',
      busy: !!t,
      proc,
      thread: t ? t.name : '',
      qos,
      kernel
    };
  });

  const frames = w.vm.f.map(f => f.st);
  const vmCounts = {free: 0, active: 0, inactive: 0, wired: 0, comp: 0};
  for (const st of frames) vmCounts[st] = (vmCounts[st] || 0) + 1;

  const fs = w.fs;
  const blocks = Array.from({length: fs.n}, () => ({state: 'free', owner: '', clone: false}));
  const mark = (b, state, owner, clone) => {
    if (b < 0 || b >= blocks.length) return;
    const cur = blocks[b];
    if (cur.state === 'free' || state === 'meta' || (state === 'live' && cur.state === 'old') || (state === 'snap' && cur.state === 'old')) {
      blocks[b] = {state, owner, clone: cur.clone || !!clone};
    } else if (clone) {
      cur.clone = true;
    }
  };
  const ownerCount = new Array(fs.n).fill(0);
  for (const [name, f] of Object.entries(fs.disk.files)) {
    for (const b of f.ext) mark(b, 'old', name, false);
  }
  for (const s of fs.disk.snaps || []) {
    if (s.files) for (const [name, f] of Object.entries(s.files)) for (const b of f.ext) mark(b, 'snap', name, false);
  }
  for (const b of fs.disk.meta) mark(b, 'old', 'tree', false);
  for (const s of fs.live.snaps) {
    if (s.files) for (const [name, f] of Object.entries(s.files)) for (const b of f.ext) mark(b, 'snap', name, false);
  }
  for (const [name, f] of Object.entries(fs.live.files)) {
    for (const b of f.ext) {
      if (b >= 0 && b < ownerCount.length) ownerCount[b]++;
      mark(b, 'live', name, !!f.clone || ownerCount[b] > 1);
    }
  }
  for (const b of fs.live.meta) mark(b, 'meta', 'checkpoint', false);

  const keyChar = String(extra.keyChar || w.metrics?.lastKey || 'k').slice(0, 1) || 'k';
  const bright = live ? (os.bright / 16) : 0;
  const activeApp = os.active ? os.active() : 'finder';
  const open = os.state === 'on' ? Math.max(0.08, bright) : os.state === 'locked' ? bright * 0.6 : 0;
  const gpuBusy = live && (os.playing || os.work === 'heavy' || os.work === 'poll' || os.wins.some(v => !v.min && ['safari', 'music', 'textedit', 'terminal'].includes(v.app)));

  return {
    power: os.state,
    activeApp,
    procsCount: w.procs.size,
    cores,
    gpuBusy,
    vm: {
      frames,
      level: w.vm.level(),
      free: vmCounts.free,
      active: vmCounts.active,
      inactive: vmCounts.inactive,
      wired: vmCounts.wired,
      comp: vmCounts.comp,
      swapout: w.vm.st.swapout,
      decomp: w.vm.st.decomp
    },
    apfs: {
      xid: fs.xid,
      pend: fs.pend,
      files: Object.keys(fs.live.files).sort(),
      snaps: fs.live.snaps.length,
      blocks
    },
    key: {
      char: keyChar,
      code: keyNumber(keyChar) ?? 40,
      bits: bits(keyChar),
      down: !!extra.keyDown
    },
    metrics: {
      syscalls: w.metrics?.syscalls || 0,
      contextSwitches: w.metrics?.contextSwitches || 0,
      kernelTaskPct: w.metrics?.kernelTaskPct || 0,
      ipcCount: w.metrics?.ipcCount || 0,
      lastOp: w.metrics?.lastOp || '',
      work: os.work || ''
    },
    pixel: {
      r: open,
      g: open * 0.96,
      b: open,
      open
    },
    pulses: w.pulses ? w.pulses.slice(-8) : []
  };
}

const api = {SCALES, SCALE_ORDER, TIME_MODES, bits, keyNumber, partToScale, near, trail, way, snapshot};
if (typeof module !== 'undefined') module.exports = api;
else root.SCHEMATIC = api;
})(typeof window === 'undefined' ? globalThis : window);
