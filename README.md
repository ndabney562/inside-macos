# Inside macOS

![The working 3D Mac](docs/look/real-mac.png)

An interactive, operable 3D 14-inch MacBook Pro (M1 Pro) and unified macOS schematic running entirely in the browser. No build step, no predetermined tours.

Live page: **https://ndabney562.github.io/inside-macos/**

## What you can do

- **Operate the Mac directly:** click the screen or Dock apps, type live into TextEdit, Terminal (`ls`, `touch`, `cp -c`, `rm`, `tmutil localsnapshot`, `ps`, `kill`, `vm_stat`), Calculator, Safari, Music, Activity Monitor, and System Settings.
- **Take it apart:** close the lid, turn the Mac over, lift out the bottom plate, fans, heat pipe, battery, and logic board, or switch between space gray and silver.
- **Dive live into any scale:** click **Dive in** (or double-click a part) to inspect **Under the key**, **M1 Pro chip (6P+2E cores)**, **CPU core**, **FinFET transistor**, **Silicon atoms**, **Unified memory (64 VM frames)**, **APFS & NAND storage (96 copy-on-write blocks + AES engine)**, **Display pixel**, and **Liquid crystals** — all driven live by your typing, files, and workloads.
- **Toggle optional overlays:** **Names**, **What it does**, **Follow the signal**, **Chip activity** (Idle, Heavy app, Quiet AI, Polling AI, Mem hog + syscall & `kernel_task` telemetry), and **macOS X-ray** (floating XNU kernel, system services, and running apps over the board).

## Files

- `index.html`, `mac3d.js`, `mac3d.css`: single entry point, camera, UI, controls, and toolbar
- `mbp.js`, `mbpart.js`, `mbpdata.js`, `mbptrace.js`: procedural millimeter-accurate 14-inch MacBook Pro (2021, M1 Pro)
- `sim.js`, `data.js`, `world.js`, `macos.js`, `macview.js`: live XNU scheduler, virtual memory, APFS, IPC, and desktop renderer
- `schematic.js`: pure scale graph, telemetry snapshot, and keycode helpers (tested directly in Node)
- `scenes.js`: lazy-built deep-dive 3D worlds (constructed only on first dive)
- `xray.js`: floating live macOS software X-ray schematic overlay
- `space.js`: shared starfield and spiral galaxy
- `test.js`: automated Node tests (`node test.js`)

## Run locally

```bash
python3 -m http.server 8000
node test.js
```
