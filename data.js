/* Content for "Inside macOS": the parts, how they talk, and the journeys. Paths and priorities were read from a Mac running macOS 27.2 on Apple silicon. Process numbers are invented. */
const LAYERS = [
  ['app', 'Apps', 'Your programs. Each is an isolated process that can touch hardware only by asking.'],
  ['fw', 'Frameworks', 'Shared code loaded inside every app’s own process. Not separate programs.'],
  ['svc', 'System services', 'Around 900 launchd jobs are defined. These run in user space, outside the kernel.'],
  ['krn', 'Kernel (XNU)', 'The core program, with broad control of memory and devices. Everything above enters it through a guarded door.'],
  ['hw', 'Hardware and firmware', 'The Apple silicon chip, its separate processors, and the code that starts it.']
];
// id, name, layer, path, who runs it / observed priority, description, always-running pid (0 = started on demand)
const PARTS = [
  ['textedit','TextEdit','app','/System/Applications/TextEdit.app','You, priority 46–47 while in front','A sandboxed document app. Its main thread waits in a run loop for events and does nothing until one arrives.',0],
  ['safari','Safari','app','/Applications/Safari.app','You','The window, tabs and address bar. Page content never runs in this process.',0],
  ['webcontent','WebContent','app','…/WebKit.framework/…/com.apple.WebKit.WebContent.xpc','You, heavily sandboxed','Runs a page’s HTML, CSS and JavaScript. It cannot reach the network or your files on its own, so a hostile page is boxed in. Some drawing, such as canvas, goes through a separate WebKit GPU process.',0],
  ['webnet','WebKit Networking','app','…/WebKit.framework/…/com.apple.WebKit.Networking.xpc','You, sandboxed','Makes network requests for web pages and holds cookies and the cache.',0],
  ['music','Music','app','/System/Applications/Music.app','You','Plays audio through Apple’s media frameworks, which pass the samples on to the audio system.',0],
  ['videocall','Video Call','app','/Applications/Video Call.app','You','An invented app from another maker, so it has to ask before it can use the camera. It receives pictures and never controls the sensor itself.',0],
  ['terminal','Terminal','app','/System/Applications/Utilities/Terminal.app','You','Draws text and passes your keystrokes through a pseudo-terminal to a shell.',0],
  ['zsh','zsh','app','/bin/zsh','You, child of Terminal’s login process','The default shell. Starts other programs with fork and exec, then waits for them.',0],
  ['download','Paint (downloaded)','app','/Applications/Paint.app','You','An invented third-party app, used to show what happens to software from the internet.',0],
  ['finder','Finder','app','/System/Library/CoreServices/Finder.app','You, priority 46','The file browser and the desktop icons. An ordinary process: if it crashes or is force quit, launchd starts it again.',307],
  ['dock','Dock','app','/System/Library/CoreServices/Dock.app','You, priority 49','The Dock itself. On macOS 27, the Mission Control screen is drawn by another process, WindowManager.',314],
  ['spotlight','Spotlight','app','/System/Library/CoreServices/Spotlight.app','You','The search field. It queries the index and does not search the disk itself. This model shows a Mac without Siri AI. With it on, macOS 27 switches this program off and the Siri AI app provides search.',321],

  ['appkit','AppKit','fw','/System/Library/Frameworks/AppKit.framework','In each app’s process','Windows, menus, controls and the event loop. SwiftUI on the Mac is hosted on top of it.'],
  ['ca','Core Animation','fw','QuartzCore.framework','In each app’s process','Keeps the app’s layer tree and commits changes to WindowServer as one transaction.'],
  ['metal','Metal','fw','/System/Library/Frameworks/Metal.framework','In each process that draws','Builds command buffers for the GPU. A helper process, MTLCompilerService, compiles the shaders.'],
  ['foundation','Core Foundation','fw','CoreFoundation and Foundation','In each app’s process','Run loops, strings, files, preferences. The run loop is what sleeps on a Mach port.'],
  ['gcd','Dispatch','fw','/usr/lib/system/libdispatch.dylib','In each process','Grand Central Dispatch. Queues of work, run on threads the kernel’s workqueue adds or withholds.'],
  ['dyld','dyld','fw','/usr/lib/dyld','First code to run in every process','The dynamic linker. Maps the shared cache of system libraries and connects the app to them.'],
  ['libsystem','libSystem','fw','/usr/lib/libSystem.B.dylib','In every process','The C library and the only supported way to make system calls.'],
  ['ls','LaunchServices','fw','CoreServices.framework','In the calling process, backed by lsd and launchservicesd','Knows which app opens which file, and starts apps.'],

  ['launchd','launchd','svc','/sbin/launchd','root, priority 37','Process 1. Starts, restarts and stops every service, and is the directory where processes find each other.',1],
  ['windowserver','WindowServer','svc','SkyLight.framework/Resources/WindowServer','_windowserver, priority 79','Owns the screen. Routes input to the right app and composites every window into the final picture.',328],
  ['loginwindow','loginwindow','svc','/System/Library/CoreServices/loginwindow.app','priority 47 and up','Shows the login screen, starts your session, and runs log out, restart and force quit.',335],
  ['runningboardd','runningboardd','svc','/usr/libexec/runningboardd','root, priority 37','Tracks what each app is doing and holds the assertions that decide its priority and right to run.',342],
  ['syspolicyd','syspolicyd','svc','/usr/libexec/syspolicyd','root, priority 37','Gatekeeper’s decision maker. Checks signatures, notarization and extension approval.',349],
  ['amfid','amfid','svc','/usr/libexec/amfid','root','Helps the kernel check the code signatures of programs that are not already in its trust cache.',356],
  ['tccd','tccd','svc','TCC.framework/Support/tccd','one as root, one as you, priority varies','Transparency, Consent and Control. Holds the privacy answers you gave for camera, files, microphone and more.',363],
  ['trustd','trustd','svc','/usr/libexec/trustd','priority varies','Evaluates certificate chains, for secure web connections and signed code.',370],
  ['mdns','mDNSResponder','svc','/usr/sbin/mDNSResponder','_mdnsresponder, priority 37','All name lookup: ordinary DNS as well as Bonjour on your local network.',377],
  ['configd','configd','svc','/usr/libexec/configd','root, priority 37','Tracks network interfaces, addresses and routes, and tells others when they change.',384],
  ['coreaudiod','coreaudiod','svc','/usr/sbin/coreaudiod','_coreaudiod, priority 63 plus real-time threads','Mixes sound from every app and feeds the audio device on a strict deadline.',391],
  ['camerad','Camera service','svc','cameracaptured and appleh13camerad','_cmiodalassistants, priority 31 and 48','Runs the camera and passes frames to approved apps. The exact daemon varies with the camera and chip.',0],
  ['pboard','pboard','svc','/usr/libexec/pboard','You, priority 37','The clipboard. A server holding what was copied, or a promise to supply it later.',398],
  ['mds','mds','svc','Metadata.framework/Support/mds','root, priority 50','Spotlight’s coordinator. Learns of changed files and directs indexing and queries.',405],
  ['mdstores','mds_stores','svc','Metadata.framework/Support/mds_stores','priority 31','Owns the Spotlight index files. Merges new entries and answers queries.',412],
  ['mdworker','mdworker','svc','Metadata.framework/Support/mdworker_shared','You, sandboxed','Reads files and extracts their text and metadata. Isolated because file parsers are a common way in for attacks.',0],
  ['fseventsd','fseventsd','svc','FSEvents.framework/Support/fseventsd','root, priority 50','Collects file-change notices from the kernel, logs them, and tells anyone who subscribed.',419],
  ['powerd','powerd','svc','powerd.bundle/powerd','root, priority 31–37','Sleep policy: timers, assertions such as “keep awake”, scheduled wakes.',426],
  ['cfprefsd','cfprefsd','svc','/usr/sbin/cfprefsd','one as root, one per user','Handles reading and writing preferences for apps, so they do not manage the files themselves.',433],
  ['reportcrash','ReportCrash','svc','/System/Library/CoreServices/ReportCrash','You, or root for system crashes','Starts only when something crashes, and writes the report.',0],
  ['uiagent','CoreServicesUIAgent','svc','/System/Library/CoreServices/CoreServicesUIAgent.app','You, priority 46','Shows system prompts such as “downloaded from the internet. Are you sure?”',0],
  ['unc','UserNotificationCenter','svc','/System/Library/CoreServices/UserNotificationCenter.app','You','Draws alerts for processes that have no windows of their own, such as privacy requests from tccd.',352],
  ['logd','logd','svc','/usr/libexec/logd','root, priority 31','Collects structured log messages from memory buffers that each process shares with it.',440],

  ['mach','Mach IPC','krn','xnu/osfmk/ipc','Kernel','Ports and messages. The kernel keeps every right, so a process can only talk to ports it was given.'],
  ['sched','Scheduler','krn','xnu/osfmk/kern/sched_clutch.c','Kernel, policy name “edge”','Chooses which thread runs on which core, thousands of times a second.'],
  ['vm','Virtual memory','krn','xnu/osfmk/vm','Kernel','Gives each process its own address space in 16 KB pages, handles faults, compresses idle memory and swaps.'],
  ['bsd','BSD layer','krn','xnu/bsd','Kernel','Processes, users, files, sockets and signals. The Unix half of XNU.'],
  ['vfs','VFS','krn','xnu/bsd/vfs','Kernel','One interface for every file system, with the page cache shared with virtual memory.'],
  ['apfs','APFS','krn','com.apple.filesystems.apfs','Kernel extension','The file system. Never overwrites its own records in place, or data that a clone or snapshot still shares. That makes clones, snapshots and crash safety cheap.'],
  ['net','Network stack','krn','xnu/bsd/net, netinet, skywalk','Kernel','TCP, UDP, IP and the packet paths to the network drivers.'],
  ['mac','MAC policies','krn','Sandbox, AppleMobileFileIntegrity','Kernel extensions','Hooks called on sensitive operations. The sandbox and code signing rules live here and can refuse even root.'],
  ['iokit','I/O Kit','krn','xnu/iokit','Kernel','The driver framework: a live tree of every device, matched to its driver.'],
  ['hid','HID family','krn','IOHIDFamily.kext','Kernel extension','Turns raw keyboard, mouse and trackpad reports into input events.'],
  ['drivers','GPU and display drivers','krn','AGX and IOMobileFramebuffer','Kernel extensions','Submit work to the GPU and flip finished pictures to the display.'],
  ['devdrv','Other device drivers','krn','System/Library/Extensions','Kernel extensions','One driver for each device: sound, camera, storage, Wi-Fi and more. Some drivers, mostly for added devices, run outside the kernel as ordinary processes.'],

  ['cpu','CPU cores','hw','Faster and more efficient core clusters','arm64e','Two tiers of core running the same instructions. On most chips they are called performance and efficiency. A core runs either the kernel or, with far fewer rights, an ordinary program.'],
  ['mem','Unified memory','hw','One pool for CPU, GPU and Neural Engine','On the chip package','The GPU reads the same memory the CPU wrote, so a window’s pixels need no copy.'],
  ['gpu','GPU','hw','Apple GPU','Own firmware','Draws window content and composites the desktop.'],
  ['display','Display','hw','Display controller and panel','Refreshes at a fixed or adaptive rate','Reads the finished frame from memory and sends it to the panel.'],
  ['input','Keyboard and trackpad','hw','Input controllers','Hardware','Scan the keys and the touch surface and report changes to the chip.'],
  ['ssd','SSD','hw','Flash and Apple storage controller','Behind the AES engine','Everything written passes through a hardware encryption engine on the way.'],
  ['sep','Secure Enclave','hw','Separate processor with its own OS','sepOS','Holds the keys. The main CPU can ask it to use a key but can never read one.'],
  ['wifi','Wi-Fi','hw','Wireless chip','Own firmware','Radio, with its memory access restricted by an I/O memory management unit.'],
  ['audio','Audio and camera','hw','Codec, amplifiers, image sensor','Hardware','Speakers and microphones, plus the image sensor and its signal processor.'],
  ['bootrom','Boot ROM','hw','Etched into the chip','Cannot be changed','The first code the chip runs, and the root of trust.'],
  ['iboot','LLB and iBoot','hw','Signed boot loaders','Verified before running','Check each next stage and hand over to the kernel.']
].map(([id,name,layer,path,who,text,pid]) => ({id,name,layer,path,who,text,pid}));
const PART = Object.fromEntries(PARTS.map(p => [p.id, p]));

const MECH = {
  irq:   ['Interrupt', 'Hardware signals a core, which stops what it is doing and enters the kernel.'],
  mmio:  ['Device registers', 'The driver reads or writes the device’s control registers, mapped as if they were memory.'],
  dma:   ['Direct memory access', 'The device moves data to or from memory itself. An I/O memory management unit limits which pages it can reach.'],
  sys:   ['System call', 'The thread runs the svc instruction. The core switches from user mode into the kernel and lands at a fixed kernel entry point.'],
  mach:  ['Mach message', 'Queued by the kernel on a port. Only a holder of a send right can send, and only one task can receive.'],
  xpc:   ['XPC', 'Structured messages on top of Mach ports. The receiver can check who sent them, and launchd can start it on demand.'],
  shm:   ['Shared memory', 'Two processes map the same physical pages. Once set up, data passes with no copy and no kernel call.'],
  call:  ['Function call', 'Code in the same process, or the same kernel. No boundary is crossed.'],
  run:   ['Nothing is sent', 'One part is doing its own work here. The arrow shows what it works on, or the code a core is running.'],
  fault: ['Page fault', 'The address is not mapped, or not for this kind of access, so the core traps into the kernel to resolve it.'],
  exc:   ['Exception', 'The CPU cannot complete an instruction. The kernel turns that into a Mach exception message, then a Unix signal.'],
  spawn: ['Process creation', 'posix_spawn, or fork then exec. The kernel makes the process and its first thread.'],
  sock:  ['Unix socket or pipe', 'A byte stream between processes, through a kernel buffer.'],
  pty:   ['Pseudo-terminal', 'A pair of linked devices in the kernel. What is written to one end is read from the other.'],
  note:  ['Kernel notification', 'A process registers interest in an event. When it happens, the kernel wakes the process and tells it.'],
  power: ['Power on', 'The chip gets power, and the first instructions it runs come from its Boot ROM.'],
  sign:  ['Signature check', 'Hash the contents and verify the signature over that hash before trusting it.'],
  up:    ['Return to user space', 'The kernel wakes a waiting thread, which resumes in user mode with its result.']
};

const SOURCES = [
  ['XNU source: scheduler design', 'https://github.com/apple-oss-distributions/xnu/blob/main/doc/scheduler/sched_clutch_edge.md', 'How the scheduler decides'],
  ['XNU source: scheduler constants', 'https://github.com/apple-oss-distributions/xnu/blob/main/osfmk/kern/sched_clutch.c', 'Its deadlines, warp and time slices'],
  ['XNU source: kernel', 'https://github.com/apple-oss-distributions/xnu', 'Priorities, compressor and swap stages, Mach port limits'],
  ['WebKit source', 'https://github.com/WebKit/WebKit/tree/main/Source/WebKit', 'Multi-process browser architecture'],
  ['Apple Platform Security: boot process', 'https://support.apple.com/guide/security/boot-process-for-a-mac-with-apple-silicon-secac71d5623/web', 'Boot chain and root of trust'],
  ['Apple Platform Security: signed system volume', 'https://support.apple.com/guide/security/signed-system-volume-security-secd698747c9/web', 'The seal and read-only system'],
  ['Apple Platform Security: Gatekeeper', 'https://support.apple.com/guide/security/gatekeeper-and-runtime-protection-sec5599b66df/web', 'Signature checks and notarization'],
  ['Apple Platform Security: app access to files', 'https://support.apple.com/guide/security/controlling-app-access-to-files-secddd1d86a6/web', 'Privacy consent'],
  ['Apple Support: kernel_task CPU use', 'https://support.apple.com/en-us/102172', 'Kernel threads and memory/thermal work'],
  ['Apple Support: MacBook Pro 14-inch (2021)', 'https://support.apple.com/en-us/111902', 'Published dimensions, display, memory, battery and ports']
];

globalThis.DATA = {LAYERS, PARTS, PART, MECH, SOURCES};
