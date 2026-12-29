# Handoff

- **Goal:** Single public repo (`ndabney562/inside-macos`) serving one unified, operable 3D macOS schematic (`index.html`) with live deep dives across hardware and software scales.
- **Done:** Consolidated into `ndabney562/inside-macos` (PR #4 merged as `f7263d65`, Codex review exit 0), removed legacy disconnected pages (`tour.html`, `deep.html`, `letter.html` and their modules), upgraded `world.js`/`macos.js` with live syscall & `kernel_task` telemetry plus `Polling AI` and `Mem hog` workloads, added `schematic.js` (pure scale graph + snapshot), `scenes.js` (lazy-built deep-dive 3D worlds including 96-block APFS NAND storage), and `xray.js` (floating live XNU/services/apps overlay aligned Z-up over the keyboard). Fixed UI bugs, undo/scroll/pulse/kernel-mode regressions, and Codex round 1 & 2 findings. Verified `node test.js` (`32 passed, 0 failed`), headless Chromium desktop (`1280×800`) + phone (`390×844`) checks, live GitHub Pages (`https://ndabney562.github.io/inside-macos/`), local checkout swap, and archival of the duplicate repo.
- **In progress:** none.
- **Next step (exact):** Optional follow-up polish when requested: fix 5 remaining review edge cases (checkpoint deletions before retrying a full-disk save, decay idle `kernel_task` telemetry to 0%, keep a touch keyboard trigger inside dives, freeze time-driven scene updates on Pause, and keep the signal panel hidden while in a dive) plus hardware/XNU accuracy refinements from the `GQ-2026-12-28-03` audit.
- **Blockers:** none.
- **Architecture:**
  - `sim.js`, `data.js`, `world.js`, `macos.js`, `macview.js`: live simulation engine and desktop canvas.
  - `mbp.js`, `mbpart.js`, `mbpdata.js`, `mbptrace.js`: procedural millimeter-accurate 14-inch MacBook Pro (2021, M1 Pro).
  - `schematic.js`: pure state/scale engine (`SCALES`, `trail`, `way`, `partToScale`, `near`, `keyNumber`, `bits`, `TIME_MODES`, `snapshot`).
  - `scenes.js`: lazy-built deep-dive worlds (`key`, `chip`, `core`, `gate`, `atoms`, `memory`, `storage`, `pixel`, `crystal`).
  - `xray.js`: opt-in 3D software schematic overlay (`XNU Kernel` / `System Services` / `Running Apps`) animated from `world.pulses`.
  - `mac3d.js`, `mac3d.css`, `index.html`: unified UI, camera controls, time dial, and adaptive DPR.
- **Model + timestamp:** Antigravity (Gemini Neon), 2026-12-29.
