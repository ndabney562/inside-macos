// What one typed letter costs inside a small text app on this Mac. Sends key events to its own window only.
// Counts the app's side: not the keyboard hardware, the kernel driver, WindowServer or the display.
// swiftc -O keycost.swift -o /tmp/keycost && /tmp/keycost
import AppKit
struct Use { var mach = 0, unix = 0, csw = 0, ins = 0.0, cyc = 0.0, nj = 0.0, cpu = 0.0
  static func now() -> Use { var u = Use()
    var e = task_events_info(), n = mach_msg_type_number_t(MemoryLayout<task_events_info>.size / 4)
    _ = withUnsafeMutablePointer(to: &e) { $0.withMemoryRebound(to: integer_t.self, capacity: Int(n)) { task_info(mach_task_self_, task_flavor_t(TASK_EVENTS_INFO), $0, &n) } }
    var r = rusage_info_v6(); _ = withUnsafeMutablePointer(to: &r) { $0.withMemoryRebound(to: rusage_info_t?.self, capacity: 1) { proc_pid_rusage(getpid(), RUSAGE_INFO_V6, $0) } }
    var tb = mach_timebase_info(); mach_timebase_info(&tb); let k = Double(tb.numer) / Double(tb.denom)
    u.mach = Int(e.syscalls_mach); u.unix = Int(e.syscalls_unix); u.csw = Int(e.csw); u.ins = Double(r.ri_instructions); u.cyc = Double(r.ri_cycles); u.nj = Double(r.ri_energy_nj); u.cpu = Double(r.ri_user_time + r.ri_system_time) * k
    return u }
  static func - (a: Use, b: Use) -> Use { Use(mach: a.mach-b.mach, unix: a.unix-b.unix, csw: a.csw-b.csw, ins: a.ins-b.ins, cyc: a.cyc-b.cyc, nj: a.nj-b.nj, cpu: a.cpu-b.cpu) }
  func row(_ s: String, _ n: Double) { print(String(format: "%@ mach %.1f unix %.1f switches %.1f instructions %.0f cycles %.0f energy_uJ %.1f cpu_us %.1f", s, Double(mach)/n, Double(unix)/n, Double(csw)/n, ins/n, cyc/n, nj/1000/n, cpu/1000/n)) } }
func ns(_ n: Int, _ f: () -> Void) -> Double { var best = 1e18; for _ in 0..<7 { let a = clock_gettime_nsec_np(CLOCK_UPTIME_RAW); for _ in 0..<n { f() }; best = min(best, Double(clock_gettime_nsec_np(CLOCK_UPTIME_RAW) - a) / Double(n)) }; return best }
@inline(never) func plain(_ x: Int) -> Int { x &+ 1 }
var sink = 0
print(String(format: "plain function call ns %.2f", ns(5_000_000) { sink = plain(sink) }))
print(String(format: "system call (getppid) ns %.1f", ns(500_000) { sink &+= Int(getppid()) }))
var a: [Int32] = [0,0], b: [Int32] = [0,0]; pipe(&a); pipe(&b); var ch: UInt8 = 1
let t = Thread { var c: UInt8 = 0; while read(a[0], &c, 1) == 1 { write(b[1], &c, 1) } }; t.qualityOfService = .userInteractive; t.start()
print(String(format: "hand a byte to another thread and back ns %.0f", ns(10_000) { write(a[1], &ch, 1); read(b[0], &ch, 1) }))
let app = NSApplication.shared; app.setActivationPolicy(.accessory)
let w = NSWindow(contentRect: NSRect(x: 80, y: 80, width: 480, height: 260), styleMask: [.titled], backing: .buffered, defer: false)
let tv = NSTextView(frame: w.contentView!.bounds); tv.font = .systemFont(ofSize: 18); w.contentView!.addSubview(tv); w.orderFront(nil); w.makeFirstResponder(tv); app.finishLaunching()
func spin(_ s: Double) { let end = Date(timeIntervalSinceNow: s); while let e = app.nextEvent(matching: .any, until: end, inMode: .default, dequeue: true) { app.sendEvent(e) } }
func key() { for k in [NSEvent.EventType.keyDown, .keyUp] { w.sendEvent(NSEvent.keyEvent(with: k, location: .zero, modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: w.windowNumber, context: nil, characters: "k", charactersIgnoringModifiers: "k", isARepeat: false, keyCode: 40)!) } }
spin(1.5); for _ in 0..<20 { key(); spin(0.05) }
for r in 1...3 { var u = Use.now(); for _ in 0..<60 { spin(0.1) }; let idle = Use.now() - u; u = Use.now(); for i in 0..<60 { key(); spin(0.1); if i % 30 == 29 { tv.string = "" } }; let d = (Use.now() - u) - idle; d.row("one letter, run \(r), idle removed:", 60) }
