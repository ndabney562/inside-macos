# Handoff

- **Goal:** Single public repo (`ndabney562/inside-macos`) serving one unified, operable 3D macOS schematic (`index.html`) with live deep dives across hardware and software scales.
- **Done:** Consolidated from the two-repo split into `ndabney562/inside-macos`, removed legacy disconnected pages (`tour.html`, `deep.html`, `letter.html` and their modules), upgraded `world.js`/`macos.js` with live syscall & `kernel_task` telemetry plus `Polling AI` and `Mem hog` workloads, added `schematic.js` (pure scale graph + snapshot), `scenes.js` (lazy-built deep-dive 3D worlds including 96-block APFS NAND storage), and `xray.js` (floating live XNU/services/apps overlay aligned Z-up over the keyboard). Fixed open UI bugs (`SEATED` sync before `showTools`, keyboard tap while apart, phone `#flow` bottom offset, phone 2-row 3-col toolbar grid, phone `"Efficient"` core label overflow, `Escape` deep-dive step-up regardless of focused button, auto-hiding `#flow` on dive, `#dive-hud` vs `#panels` desktop placement, `focusGroup` casing, and conditional popover polyfill). Verified `node test.js` (`29 passed, 0 failed`) and headless Chromium desktop (`1280×800`) + phone (`390×844`) checks (`ALL BROWSER CHECKS PASSED`, 0 console/page errors) with visual screenshot review.
- **In progress:** Opening PR, running cross-AI review, merging to `main`, verifying GitHub Pages, and archiving the retired repo.
- **Next step (exact):** Open PR for `antigravity/unified-3d-schematic` on `ndabney562/inside-macos`, pass review, merge to `main`, verify live GitHub Pages URL, and archive the retired duplicate repo.
- **Blockers:** none.
- **Architecture:**
  - `sim.js`, `data.js`, `world.js`, `macos.js`, `macview.js`: live simulation engine and desktop canvas.
  - `mbp.js`, `mbpart.js`, `mbpdata.js`, `mbptrace.js`: procedural millimeter-accurate 14-inch MacBook Pro (2021, M1 Pro).
  - `schematic.js`: pure state/scale engine (`SCALES`, `trail`, `way`, `partToScale`, `near`, `keyNumber`, `bits`, `TIME_MODES`, `snapshot`).
  - `scenes.js`: lazy-built deep-dive worlds (`key`, `chip`, `core`, `gate`, `atoms`, `memory`, `storage`, `pixel`, `crystal`).
  - `xray.js`: opt-in 3D software schematic overlay (`XNU Kernel` / `System Services` / `Running Apps`) animated from `world.pulses`.
  - `mac3d.js`, `mac3d.css`, `index.html`: unified UI, camera controls, time dial, and adaptive DPR.
- **Model + timestamp:** Antigravity (Gemini Neon), 2026-12-28.
