/* Everyday wording: one plain sentence per journey step, and a plain nickname per part. The technical text stays in data.js. */
DATA.PLAIN = {
  open: [
    'You click. The trackpad tells the Mac that something was pressed.',
    'The Mac works out what is under the pointer. It is the Dock.',
    'The Dock was idle. The click wakes it up.',
    'The Dock asks which app this icon stands for, and whether it is already open.',
    'A helper notes that TextEdit is starting, so it gets priority while you use it.',
    'The Dock does not start the app itself. It leaves that to the first program your Mac started.',
    'TextEdit now exists as a running program, though almost none of it is loaded yet.',
    'Before any of it runs, the Mac checks that the app is genuine and unchanged.',
    'TextEdit borrows code that every app shares, such as buttons and menus.',
    'Pieces of the app load only when they are first needed.',
    'TextEdit asks for a window on the screen.',
    'TextEdit draws its window for the first time.',
    'The new window is layered with everything else you have open.',
    'The finished picture reaches the screen. The app is open.'],
  key: [
    'You press K. The keyboard signals the chip, which stops to listen.',
    'The Mac knows which key moved, but not yet which letter it means.',
    'The key press is passed along quickly, even when the Mac is busy.',
    'Normally only the app you are typing in gets the key. Other apps do not see it.',
    'TextEdit picks up the key press and finds where your cursor is.',
    'Your keyboard language decides which letter this is: a K.',
    'TextEdit redraws only the bit of the page that changed.',
    'The updated window is blended back in with the rest of the screen.',
    'The K appears.'],
  save: [
    'The app writes a fresh copy first, so a crash cannot ruin your original.',
    'Apps cannot write to the disk themselves. They have to ask the core of macOS.',
    'macOS checks that this app is allowed to save here. You chose the place, so it is.',
    'Your text goes into fast memory first, so the app can carry on.',
    'The new version goes in an empty spot. The old one is not touched yet.',
    'The file will be scrambled with a key that not even the core of macOS can read.',
    'The file is scrambled on its way into storage.',
    'In one step, the new version becomes the real one.',
    'A helper makes a note that something in this folder changed.',
    'Search hears about the new file too.',
    'A sealed-off helper reads the file to find its words.',
    'Now you can find the file by searching for a word inside it.'],
  web: [
    'Safari hands the page to a separate, sealed-off program.',
    'That program cannot go online itself, so it asks one that can.',
    'The Mac needs the number behind the name example.com.',
    'If it does not know yet, it asks a name server on the internet.',
    'The Mac starts to open a connection to the website.',
    'The Mac says hello. The message leaves through the Wi-Fi radio.',
    'The website answers and says who it is, in small pieces that are put back in order.',
    'The Mac checks that this really is example.com and not an impostor.',
    'It checks out. The Mac now asks for the page, scrambled so nobody on the way can read it.',
    'The page arrives, and goes to the sealed-off program that will draw it.',
    'Code becomes a page: text, colors, layout and buttons.',
    'The page is drawn and shared with Safari.',
    'The page appears inside the Safari window.'],
  cam: [
    'The app asks to use the camera. It cannot switch it on by itself.',
    'The camera service checks whether you have already said yes to this app.',
    'You have not been asked before, so the Mac asks you.',
    'Your answer is saved where ordinary apps cannot change it.',
    'You said yes, so the camera service may go ahead.',
    'The camera switches on, and so does its green light.',
    'Pictures from the camera land in memory.',
    'The app shows you the video.'],
  sound: [
    'Music asks to play sound and agrees on a format.',
    'Sound cannot wait, so Music’s sound worker gets top priority.',
    'Every few milliseconds, Music drops off the next sliver of the song.',
    'Sound from every app is mixed into one stream.',
    'The speakers play the mix. If a sliver came late, you would hear a click.',
    'The hardware reports how far it has played, and the cycle repeats until you stop.'],
  ls: [
    'You type ls. The Terminal window passes it to the program that understands commands.',
    'That program, the shell, makes a copy of itself.',
    'The copy turns into the ls program.',
    'The Mac checks that ls is Apple’s own and unchanged.',
    'ls connects to the shared code it needs, then starts.',
    'ls asks for the names of the files in this folder.',
    'The names appear in the Terminal window.',
    'ls is finished. The shell notices and waits for your next command.'],
  copy: [
    'You copy. TextEdit tells the clipboard what it has to offer.',
    'TextEdit hands over the text now, or promises to do it when someone asks.',
    'You paste. Safari looks at what is on offer and picks the best match.',
    'The text arrives through the clipboard. The two apps never touch each other.'],
  find: [
    'Command-Space belongs to the Mac, so it opens Spotlight in any app.',
    'Spotlight starts searching while you are still typing.',
    'It looks in a ready-made list of words, like the index of a book.',
    'The parts of the list used lately are already in fast memory.',
    'The best matches appear, leaving out files you may not open.'],
  first: [
    'Safari tags the download as coming from the internet.',
    'You open it. The tag means it has to be checked first.',
    'The app is created, but held before its own code can run.',
    'The Mac checks that the app’s signature is valid.',
    'A security service asks who made it, and whether Apple has scanned it.',
    'The maker’s certificate is checked, in case it has been cancelled.',
    'Has Apple scanned this app before? The proof may be attached, or looked up online.',
    'The Mac compares the app with malware it already knows.',
    'You get the final say. An unscanned app is stopped here, unless you override that in Settings.',
    'The app opens. It still has to ask before it can see your Documents or camera.'],
  crash: [
    'A bug makes TextEdit reach for memory that is not there.',
    'The Mac checks. There is really nothing at that spot.',
    'The app is frozen, and the Mac asks whether anything can deal with the problem.',
    'Nothing can, so the app has to end.',
    'The crash wakes a helper whose only job is to write crash reports.',
    'The helper examines what is left and writes a report.',
    'Everything the app was using is taken back.',
    'Its windows disappear. Your other apps carry on.'],
  pressure: [
    'Too many things are open, and free memory is running out.',
    'The Mac looks for memory nobody has used lately.',
    'Some of it is just a copy of a file, so it can be thrown away and read again.',
    'The rest is squeezed so that it takes up less room.',
    'Apps are asked to give back memory they do not need.',
    'If that is not enough, memory spills over onto the disk, which is slower.',
    'If even that runs out, macOS closes something, or tells you to.'],
  sleep: [
    'You close the lid, and a sensor notices.',
    'The Mac decides whether to sleep. With power, a screen and a keyboard or mouse, it may stay on.',
    'Going to sleep. The parts that need to know are told first.',
    'Open apps get a moment to finish what they are doing.',
    'Devices switch off one by one, in a safe order.',
    'The processor stops, but memory stays on, so your open work is kept.',
    'The Mac may wake now and then with the screen dark, to check for mail or messages.',
    'You open the lid, and everything switches back on in reverse order.',
    'The screen lights up. If you set it to, it asks for your password or fingerprint.'],
  quit: [
    'This shortcut goes to the Mac, not the app, so a frozen app cannot block it.',
    'The app has stopped answering, so the Mac shows the spinning cursor.',
    'You choose Force Quit and confirm. The app is not asked, and cannot refuse.',
    'The app is ended. Anything you had not saved may be lost.',
    'The Mac tidies up after it.'],
  boot: [
    'You press the power button. The chip runs its very first code, which can never be changed.',
    'That code checks that the next piece really comes from Apple.',
    'The Mac looks up how strict you want its security to be.',
    'It checks that macOS itself has not been altered.',
    'Everything matches, so the core of macOS takes over.',
    'The core sets itself up: memory first, then sharing out the work.',
    'It finds the hardware: screen, storage, Wi-Fi and more.',
    'It opens the disk. The part holding macOS is sealed, so apps cannot change it.',
    'It starts one single program. Every other program traces back to it.',
    'That program gets hundreds of background helpers ready.',
    'The screen comes under the control of the program that draws every window.',
    'The login screen appears.',
    'With FileVault on, your password unlocks your files, helped by a secure part of the chip.',
    'The Dock and the desktop appear. Your Mac is ready.']
};
DATA.AKA = {
  textedit: 'a simple writing app', safari: 'the web browser', webcontent: 'draws web pages', webnet: 'fetches web pages', music: 'plays your songs', videocall: 'a made-up call app', terminal: 'where you type commands', zsh: 'understands commands', download: 'a made-up download', finder: 'shows your files', dock: 'the row of app icons', spotlight: 'the search bar',
  appkit: 'windows and buttons', ca: 'smooth drawing', metal: 'talks to the graphics chip', foundation: 'everyday building blocks', gcd: 'splits up work', dyld: 'connects shared code', libsystem: 'the door to the kernel', ls: 'knows which app is which',
  launchd: 'the first program', windowserver: 'draws every window', loginwindow: 'logs you in', runningboardd: 'tracks running apps', syspolicyd: 'checks new apps', amfid: 'checks signatures', tccd: 'remembers your permissions', trustd: 'checks certificates', mdns: 'looks up web addresses', configd: 'manages connections', coreaudiod: 'mixes all sound', camerad: 'runs the camera', pboard: 'the clipboard', mds: 'keeps search up to date', mdstores: 'the search index', mdworker: 'reads files for search', fseventsd: 'notices changed files', powerd: 'sleep and wake', cfprefsd: 'keeps app settings', reportcrash: 'writes crash reports', uiagent: 'shows system prompts', unc: 'shows pop-up alerts', logd: 'keeps the Mac’s diary',
  mach: 'carries messages', sched: 'shares out processor time', vm: 'shares out memory', bsd: 'runs programs', vfs: 'the way to every file', apfs: 'organizes the disk', net: 'sends and receives data', mac: 'the security guard', iokit: 'manages devices', hid: 'reads keys and clicks', drivers: 'run the screen', devdrv: 'run the other devices',
  cpu: 'do the thinking', mem: 'fast, short-term storage', gpu: 'draws the pictures', display: 'the screen', input: 'what you touch', ssd: 'long-term storage', sep: 'guards the keys', wifi: 'the radio', audio: 'speakers, mic and camera', bootrom: 'the very first code', iboot: 'loads macOS safely'
};
DATA.SAY = {
  textedit: 'You write in it. When you are not typing, it sits still and uses almost nothing.', safari: 'It shows the window, tabs and address bar. Separate helpers fetch and draw the pages.', webcontent: 'It turns a page’s code into what you see, inside a sealed box, so a bad page can do less harm.', webnet: 'It asks websites for pages and pictures, and keeps the cookies.',
  music: 'It reads your songs and hands the sound over in tiny pieces, just in time.', videocall: 'It wants your camera, so the Mac has to ask you first. This app is invented.', terminal: 'It is a window where you type commands instead of clicking.', zsh: 'It reads each command you type and starts the right program for it.', download: 'It shows what your Mac does with an app from the internet. This app is invented.',
  finder: 'It shows your files, folders and desktop. If it stops, the Mac starts it again.', dock: 'It is the row of icons you click to open apps. If it stops, the Mac starts it again.', spotlight: 'You type a few letters and it finds apps and files, using a ready-made list.',
  appkit: 'It gives apps the same windows, menus and buttons, so they look and work alike.', ca: 'It keeps track of what an app has drawn, and sends only the changes to the screen.', metal: 'Apps use it to give drawing work to the graphics chip.', foundation: 'It holds the basic tools that nearly every app is built from, such as text, dates and lists.', gcd: 'It splits an app’s work into pieces, so several can run at the same time.', dyld: 'It joins an app to the shared code it needs, before the app’s own code starts.', libsystem: 'Programs go through it whenever they ask the core of macOS for something.', ls: 'It knows which app opens which kind of file.',
  launchd: 'It is the first program to start. Every other program traces back to it.', windowserver: 'It puts every window together into the one picture you see, and passes clicks to the right app.', loginwindow: 'It asks for your password, logs you in and out, and can force a stuck app to quit.', runningboardd: 'It notes which apps are in use, so the one in front gets more of the Mac.', syspolicyd: 'It decides whether a new app from the internet may open.', amfid: 'It helps check a program’s signature, and that nothing in it was changed.', tccd: 'It remembers which apps you have allowed to use things like the camera and your files.', trustd: 'It checks the certificates that websites and apps show to prove who they are.',
  mdns: 'It turns a name like example.com into the number that computers use.', configd: 'It watches your network connections and tells apps when they change.', coreaudiod: 'It blends the sound from every app into one, and keeps the speakers supplied.', camerad: 'It is the only one that runs the camera. Allowed apps get their pictures from it.', pboard: 'It holds what you copied, until you copy something else.', mds: 'It notices new and changed files, so that search stays up to date.', mdstores: 'It keeps the big list that search looks in.', mdworker: 'It opens files, sealed off from the rest, to pick out words for search.', fseventsd: 'It keeps a list of changed files and tells the programs that asked to know.',
  powerd: 'It decides when the Mac should sleep, and when it should stay awake.', cfprefsd: 'It saves the settings you choose in your apps.', reportcrash: 'When an app crashes, it writes down what went wrong.', uiagent: 'It shows questions such as “Are you sure you want to open this?”', unc: 'It shows questions for helpers that have no window of their own, such as “Allow the camera?”', logd: 'It collects short notes from every program, which help when something goes wrong.',
  mach: 'It carries notes between programs, and only to places a program is allowed to reach.', sched: 'It decides which job runs next, many times a second. Urgent jobs go first.', vm: 'It gives each program its own space, and makes room when memory runs short.', bsd: 'It starts and ends programs, and looks after users, files and connections.', vfs: 'It lets every disk be used in the same way, whatever kind it is.', apfs: 'It decides where files go on the disk. It writes changes to a new place first, for safety.', net: 'It cuts what you send into small packets, and puts together what arrives.', mac: 'It checks what each app is allowed to do, and can say no even to the Mac’s most powerful user.', iokit: 'It keeps a list of every device, and finds the right software to run each one.', hid: 'It turns key presses and finger movements into something apps can use.', drivers: 'They give work to the graphics chip and send finished pictures to the screen.', devdrv: 'They run the sound, camera, storage, Wi-Fi and more, one for each device.',
  cpu: 'They run the code. Some are built for speed, others to save power.', mem: 'It holds what is in use right now. The processor and the graphics chip share it.', gpu: 'It does huge numbers of small sums at once, which is what drawing needs.', display: 'It shows a fresh picture many times a second.', input: 'They sense your keys and fingers, and tell the chip.', ssd: 'It keeps your files when the power is off. Everything on it is scrambled.', sep: 'It is a small, separate computer that guards your keys and never hands them over.', wifi: 'It sends and receives data by radio.', audio: 'They make sound, hear you and see you.', bootrom: 'It is the first thing the chip runs. It was built in at the factory and cannot be changed.', iboot: 'It checks that macOS is really from Apple, then starts it.'
};
DATA.LAYAKA = {app: 'what you open', fw: 'code that apps share', svc: 'background helpers', krn: 'the core in charge', hw: 'the physical parts'};
/* A short everyday title per step. The technical title opens the details. */
DATA.HEAD = {
  open: ['Your click arrives', 'What did you click?', 'The Dock wakes up', 'Which app is this?', 'A helper keeps track', 'The starter gets the job', 'TextEdit is created', 'Is it safe to run?', 'Borrow shared code', 'Load only what is needed', 'Ask for a window', 'Draw the window', 'Add it to the picture', 'You see the app'],
  boot: ['You press the power button', 'Check the next piece', 'How strict should it be?', 'Check macOS itself', 'macOS takes over', 'The core sets itself up', 'Find the hardware', 'Open the disk', 'Start the first program', 'Start the helpers', 'Take over the screen', 'Show the login screen', 'Unlock your files', 'Your desktop appears'],
  key: ['You press K', 'Which key moved?', 'Pass it along fast', 'Only one app gets it', 'TextEdit picks it up', 'The key becomes a letter', 'Redraw one small area', 'Update the whole picture', 'You see the K'],
  save: ['Write a fresh copy first', 'Ask macOS to write it', 'Is this app allowed?', 'Into fast memory first', 'Keep the old version for now', 'Lock it with a key', 'Scramble it on the way', 'Switch to the new version', 'Note that something changed', 'Tell search about it', 'Read it safely', 'Now you can search for it'],
  web: ['Hand the page to a helper', 'Ask for a way online', 'Look up the address', 'Ask the internet', 'Start to connect', 'Say hello over Wi-Fi', 'The website answers', 'Is this the real site?', 'Yes, so ask for the page', 'The page arrives', 'Turn code into a page', 'Draw the page', 'You see the page'],
  cam: ['The app asks for the camera', 'Have you said yes before?', 'The Mac asks you', 'Your answer is saved', 'The answer comes back', 'The camera switches on', 'Pictures arrive', 'You see yourself'],
  sound: ['Music asks to play', 'Sound goes first', 'Drop off a sliver of song', 'Mix every app together', 'You hear it', 'Do it again, on time'],
  ls: ['Your command is passed on', 'The shell copies itself', 'The copy becomes ls', 'Is it safe to run?', 'Get ready to run', 'Ask what is in the folder', 'You see the names', 'Finished'],
  copy: ['You copy', 'Hand it over, now or later', 'You paste', 'The text arrives'],
  find: ['You press Command-Space', 'Search as you type', 'Look in the index', 'Most of it is close at hand', 'You see the results'],
  first: ['The download gets a tag', 'You open it', 'Created, but held back', 'Is the signature valid?', 'Ask the security service', 'Who made this app?', 'Has Apple scanned it?', 'Compare with known malware', 'The Mac asks you', 'The app opens'],
  crash: ['The app makes a mistake', 'Is anything there?', 'Can anyone fix it?', 'The app has to end', 'Call the crash reporter', 'Write the report', 'Take everything back', 'Its windows close'],
  pressure: ['Memory is running out', 'Find what is not being used', 'Throw away easy copies', 'Squeeze the rest', 'Ask apps to use less', 'Spill over onto the disk', 'The last resort'],
  sleep: ['You close the lid', 'Should it sleep?', 'Warn everyone', 'Apps finish up', 'Switch devices off', 'Memory stays on', 'A quick check in the dark', 'You open the lid', 'Back where you were'],
  quit: ['A shortcut apps cannot block', 'The app is not answering', 'You choose Force Quit', 'The app is ended', 'Tidy up']
};
/* What just happened, once the journey is over. */
DATA.RECAP = {
  open: 'One click brought TextEdit from storage into memory. The chip ran it, and its window appeared.',
  boot: 'Each piece checked the next one before handing over, until your desktop was ready.',
  key: 'One key press went from the keyboard to the app and back out to the screen, usually too fast to notice.',
  save: 'Your text was written to a new place first, and only then replaced the old version. So a power cut should not leave you with half a file.',
  web: 'Safari shared the work between sealed-off helpers, and the Mac checked that it had really reached example.com.',
  cam: 'The app never touched the camera itself. It had to ask, and you had to say yes.',
  sound: 'Music keeps dropping off tiny slivers of the song, always just before the speakers need them.',
  ls: 'Even tiny ls is a whole program that starts, does its job and ends.',
  copy: 'The text went through the clipboard. The two apps never talked to each other.',
  find: 'Spotlight is fast because it looks in a ready-made list, not through all your files.',
  first: 'The app was held until its signature, its maker and known malware had been checked, and you had agreed.',
  crash: 'One app ended and left a report. Everything else on the Mac carried on.',
  pressure: 'The Mac threw away, squeezed and moved memory before it had to close anything.',
  sleep: 'Almost everything switched off, but your open work was kept in memory. After a long sleep, the Mac can also bring it back from the disk.',
  quit: 'The app had no say in it. macOS ended it from outside and took everything back.'
};

/* What the Mac's own screen shows at each step of a journey: from that step on, until the next entry.
   cap: the caption. ptr: what the pointer is on, click: it is pressed. The rest are details scene.js draws. */
DATA.SHOW = {
  open: {1: {cap: 'You click TextEdit in the Dock', ptr: 'dock:textedit', click: 1}, 3: {cap: 'The icon goes dark under your click', ptr: 'dock:textedit', press: 'textedit'}, 5: {cap: 'The icon bounces while TextEdit starts', bounce: 'textedit', ptr: 'dock:textedit'}, 11: {cap: 'Still bouncing. No window yet', bounce: 'textedit', ptr: 'dock:textedit'}, 14: {cap: 'The TextEdit window opens', ptr: 'dock:textedit'}},
  boot: {1: {cap: 'Dark. Nothing to see yet'}, 6: {cap: 'A bar shows that the Mac is starting'}, 9: {cap: 'The bar keeps filling'}, 12: {cap: 'The login screen appears'}, 13: {cap: 'You type your password', pass: 1}, 14: {cap: 'Your desktop is ready'}},
  key: {1: {cap: 'You press K. Only the O shows so far'}, 4: {cap: 'The key reaches TextEdit, still unseen'}, 7: {cap: 'The new picture is on its way'}, 9: {cap: 'The K appears', glow: 1}},
  save: {1: {cap: 'You choose a place and click Save', panel: 1, ptr: 'yes', click: 1, hide: 'Notes.txt'}, 2: {cap: 'The Mac is saving. You can keep typing', hide: 'Notes.txt'}, 8: {cap: 'Notes.txt is safely on your desktop', glowFile: 'Notes.txt'}, 12: {cap: 'Search can find it from now on', glowFile: 'Notes.txt'}},
  web: {1: {cap: 'You ask for example.com', ptr: 'field', click: 1, load: 1}, 2: {cap: 'The blue line shows it is loading', load: 1}, 8: {cap: 'Still blank while the site is checked', load: 1}, 9: {cap: 'Checked. Still waiting for the page', load: 1}, 10: {cap: 'The code is here. Now it has to be drawn', load: 1}, 13: {cap: 'The page appears'}},
  cam: {1: {cap: 'You click the camera button', ptr: 'cam', click: 1, wait: 1}, 2: {cap: 'The app has to wait', wait: 1}, 3: {cap: 'The Mac asks: may it use the camera?', ptr: 'yes', wait: 1}, 4: {cap: 'You clicked Allow', wait: 1}, 6: {cap: 'The green light comes on', wait: 1}, 8: {cap: 'Your video appears'}},
  sound: {1: {cap: 'You click Play', ptr: 'play', click: 1, wait: 1}, 2: {cap: 'Not a sound yet', wait: 1}, 5: {cap: 'The song is playing'}, 6: {cap: 'And it keeps playing'}},
  ls: {1: {cap: 'You type ls and press Return', term: 1}, 2: {cap: 'The Terminal is waiting for ls', term: 2}, 7: {cap: 'The names of your files appear', term: 3}, 8: {cap: 'Ready for your next command', term: 4}},
  copy: {1: {cap: 'You select the words and copy them', sel: 1}, 2: {cap: 'Nothing changes on the screen', sel: 1}, 3: {cap: 'You click in Safari and paste', ptr: 'field', click: 1, focus: 1}, 4: {cap: 'The words appear in Safari', paste: 1, focus: 1, glow: 1}},
  find: {1: {cap: 'The search box opens', query: '', wait: 1}, 2: {cap: 'You start to type', query: 'no', wait: 1}, 3: {cap: 'You type “notes”', query: 'notes', wait: 1}, 5: {cap: 'The results appear', query: 'notes'}},
  first: {1: {cap: 'The app you downloaded is on your desktop', icon: 1}, 2: {cap: 'You double-click it', icon: 1, ptr: 'icon', click: 1}, 3: {cap: 'It does not open yet', icon: 1, bounce: 'download'}, 4: {cap: 'The Mac is checking it', icon: 1, bounce: 'download', check: 1}, 9: {cap: 'The Mac asks you: open it?', icon: 1, ptr: 'yes'}, 10: {cap: 'Paint opens', icon: 1}},
  crash: {1: {cap: 'TextEdit still looks normal'}, 2: {cap: 'TextEdit is stuck', stuck: 1}, 4: {cap: 'Its window is about to go', stuck: 1}, 8: {cap: 'The window is gone, and a message tells you'}},
  pressure: {1: {cap: 'A lot of apps are open'}, 2: {cap: 'It all looks normal, for now'}, 6: {cap: 'Things can start to feel slow'}, 7: {cap: 'macOS asks you to close something', ptr: 'yes'}},
  sleep: {1: {cap: 'The lid is shut. The screen is off', lid: 1}, 2: {cap: 'The lid is still shut', lid: 1, glass: 1}, 7: {cap: 'It wakes for a moment, screen still off', lid: 1}, 8: {cap: 'The lid opens. The screen is waking', dark: 1}, 9: {cap: 'It may ask for your password'}},
  quit: {1: {cap: 'The Force Quit window opens', fq: 1}, 2: {cap: 'Safari is stuck, and the cursor spins', fq: 1}, 3: {cap: 'You click Force Quit, then confirm', fq: 1, ptr: 'fq', click: 1}, 4: {cap: 'Safari is gone', fq: 1}, 5: {cap: 'Back to normal'}}
};
DATA.showAt = (id, i) => { const s = DATA.SHOW[id], k = Object.keys(s).map(Number).filter(n => n <= i + 1).pop(); return {n: i + 1, ...s[k]}; };
/* How long to leave a step up before the next one: a question on the screen needs time to be read. */
DATA.hold = (id, i, gap) => id === 'cam' && i === 2 ? Math.max(gap, 4200) : gap;

/* The working models log in technical words. These are the same events in everyday ones; the first match wins. */
DATA.EASY = [
  // memory
  [/wrote to a (page that came from a file|shared page)/, 'Two programs shared this piece. One changed it, so it got a copy of its own.'],
  [/never allocated/, 'A program reached for memory it does not own, so it was stopped.'],
  [/hardware page-table walk/, 'That piece was already in memory, so it was instant.'],
  [/already cached in frame/, 'Another program had already loaded this, so there was no need to read the disk.'],
  [/are both full/, 'Memory is full, and so is the spare space on the disk. macOS would now ask you to quit something.'],
  [/held an unmodified file page/, 'Memory is short. The Mac threw away a piece it can read from the file again.'],
  [/so the kernel compresses it/, 'Memory is short. The Mac squeezed a piece nobody was using.'],
  [/oldest pages go to an encrypted swap/, 'Squeezing was not enough, so the oldest pieces moved to the disk.'],
  [/zero-fill fault/, 'A fresh piece of memory was wiped clean, then handed over.'],
  [/\(page-in\)/, 'This piece was read from the disk, because it was needed for the first time.'],
  [/was compressed\. It is decompressed/, 'A squeezed piece was needed again, so it was opened back up. No disk needed.'],
  [/was in the swap file/, 'A piece that had moved to the disk was needed again, so it came back. That is slower.'],
  [/ forked\. /, 'The program made a copy of itself. The two share everything until one of them changes something.'],
  [/ exited\. /, 'The program closed, and the Mac took its memory back.'],
  // storage
  [/already exists/, 'There is already a file with that name.'], [/No space left|No room to write/, 'The disk is full.'], [/^No such file/, 'That file is not there.'],
  [/^Wrote /, 'The new file is on the disk, but not final yet. Press Make it final to keep it.'],
  [/^Changed one block/, 'The change went to an empty spot. The old version is still there.'],
  [/^Cloned /, 'The copy was instant, because both files share the same blocks.'],
  [/^Deleted snapshot/, 'The old saved moment is gone, and its space can be used again.'],
  [/stay in use because/, 'The file is gone, but something else still uses some of its blocks.'], [/^Deleted /, 'The file is gone. Its space is free after the next save.'],
  [/^Snapshot \d/, 'The Mac remembers how everything looks right now. That took almost no space.'], [/no snapshots/, 'There is no saved moment to delete.'],
  [/^Checkpoint /, 'In one step, the new version became the real one.'],
  [/^Power lost, but/, 'The power went, and nothing was lost.'], [/^Power lost\./, 'The power went. The last changes are gone, but the disk is still in good order.'],
  // messages
  [/^launchd holds the receive right/, 'The service is not running yet. Look it up first, then send it a request.'],
  [/already has a send right/, 'Your app already knows how to reach the service.'], [/^The app asked launchd/, 'Your app was introduced to the service. Now it can send a request.'],
  [/holds no send right/, 'Your app cannot reach the service yet. Look it up first.'],
  [/still blocked on message|already holds \d+ messages/, 'The line is full, so your app has to wait.'],
  [/^Message \d+ queued/, 'Your request is waiting in line.'], [/^The service is not running/, 'The service is not running yet. Send it a request to wake it.'],
  [/still working on message/, 'The service is busy with the last request. Let it reply first.'], [/queue is empty/, 'Nothing is waiting, so the service sleeps.'],
  [/^The service took message/, 'The service picked up your request.'], [/no request to answer/, 'There is nothing to reply to yet.'], [/^Reply \d+ delivered/, 'The answer came back to your app.'],
  [/^The service crashed/, 'The service crashed. Your app is fine, and the Mac can start the service again.'], [/launchd started the service/, 'Your request woke the service up.'],
  // processor
  [/reached its deadline/, 'A less urgent job had waited long enough, so it got a turn.']
];
DATA.easy = s => DATA.EASY.find(([r]) => r.test(s))?.[1] || '';
