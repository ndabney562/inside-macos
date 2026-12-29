# Project

- **Repo URL:** https://github.com/ndabney562/inside-macos (public)
- **Live URL:** https://ndabney562.github.io/inside-macos/ (GitHub Pages on `main`, `/`)
- **Branch:** `main`; work on feature branches and merge by PR
- **Test command:** `node test.js`
- **Stack:** plain HTML, CSS, and JavaScript (no build step); Three.js 0.170.0 loaded from cdn.jsdelivr.net; procedural millimeter-accurate 3D MacBook Pro (`mbp.js`) and lazy-built live deep-dive scenes (`scenes.js`).

## Milestones
- [x] Engine tested (XNU 6P+2E scheduler, virtual memory compressor, APFS copy-on-write, Mach IPC, security checks)
- [x] Working 3D 14-inch MacBook Pro (2021, M1 Pro) you can type on, click, flip, and take apart
- [x] Unified single-repo consolidation on `ndabney562/inside-macos` (retired duplicate repo and legacy tour pages)
- [x] Live telemetry (`syscalls`, `contextSwitches`, `kernelTaskPct`, `ipcCount`) and workloads (`Idle`, `Heavy app`, `Quiet AI`, `Polling AI`, `Mem hog`)
- [x] Lazy-loaded deep-dive 3D schematic scales (`key`, `chip`, `core`, `gate`, `atoms`, `memory`, `storage`, `pixel`, `crystal`)
- [x] Live floating `macOS X-ray` software schematic overlay above the board
- [x] Headless desktop & phone verification pass of the unified schematic
- [x] Cross-AI review pass and merge to `main`
- [x] Live GitHub Pages check
