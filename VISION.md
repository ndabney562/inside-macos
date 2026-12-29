# Vision

Build a single, operable, 3D macOS schematic where the user starts on a real working 14-inch MacBook Pro (2021, M1 Pro) and can operate it freely — clicking apps, typing, saving files, running Terminal, injecting workloads — then dive live into any hardware or software layer from the whole chassis down to transistors, silicon atoms, DRAM cells, APFS blocks, and liquid crystals.

## Principles
1. **Mac first, overlays optional:** Opening the page puts you directly on the working 3D Mac. Names, part cards, signal paths, chip telemetry, and the floating macOS X-ray schematic are opt-in controls.
2. **No canned tours:** Every visual at every scale reacts live to the real simulated XNU scheduler, virtual memory, APFS storage, Mach IPC, and display brightness.
3. **One repo, one app, lazy loading:** Everything lives in `ndabney562/inside-macos`. Deep-dive 3D scenes are built on demand only when visited so startup stays fast.
4. **Honest accuracy:** Published Apple specs, photo-measured board layout, and clearly labeled estimated or schematic details.

## Key concept: system calls vs `kernel_task`
A system call runs on the calling app's own thread, so its CPU time is charged to that app. `kernel_task` consists of the kernel's own threads — handling memory compression, storage/network I/O, and thermal management (Apple Support: https://support.apple.com/en-us/102172). Comparing the **Quiet AI** (event-driven background work on E-cores), **Polling AI** (high-frequency syscalls and context switches), and **Mem hog** (compressor/swap activity waking `kernel_task`) workloads lets visitors see the difference directly.
