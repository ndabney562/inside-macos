/* Where in the Mac each journey happens. A stop is a run of journey steps that happen at one place; `last` is the number of its final step (data.js).
   The chip does the thinking at every stop: a stop is named after the part that matters most just then. No DOM, so node can test it. */
(function () {
'use strict';
const s = (at, name, sub, last, say, keys) => ({at, name, sub, last, say, keys});
DATA.STOPS = {
  open: [
    s('trackpad', 'You click', 'On the trackpad', 5, 'The trackpad feels your press and tells the chip. macOS works out that the pointer was over TextEdit in the Dock.'),
    s('storage', 'Storage', 'Where the app is kept', 8, 'TextEdit is a file on the storage chips. macOS finds it there and checks that nobody has changed it.'),
    s('memory', 'Memory', 'The app loads here', 10, 'The pieces TextEdit needs are copied into memory, which is far faster than storage. The rest can wait until it is needed.'),
    s('chip', 'Chip', 'Runs the app', 12, 'The chip runs TextEdit. The app asks for a window and draws what goes in it.'),
    s('window', 'Window', 'Opens on screen', 14, 'The new window is layered with everything else you have open, and the finished picture lights up the screen.')],
  boot: [
    s('power', 'Power button', 'You press it', 1, 'The chip wakes and runs its very first code. That code was built into it at the factory and can never be changed.', ['power']),
    s('chip', 'Chip', 'Checks each piece', 3, 'With normal settings, each piece of start-up code must be signed by Apple before it may run.'),
    s('storage', 'Storage', 'Where macOS is kept', 4, 'macOS is read from storage. A seal over the whole system shows whether anything has been altered.'),
    s('memory', 'Memory', 'macOS loads here', 11, 'The core of macOS starts in memory, finds the hardware, then gets hundreds of background helpers ready.'),
    s('window', 'Screen', 'You log in', 14, 'The login screen appears. You type your password, which unlocks your files if FileVault is on. Then the desktop arrives.')],
  key: [
    s('keyboard', 'Keyboard', 'You press K', 1, 'Pressing K closes a tiny switch. The keyboard signals the chip, which stops what it is doing to listen.', ['K']),
    s('chip', 'Chip', 'Finds the right app', 4, 'macOS works out which key moved, and normally passes it only to the app you are typing in.'),
    s('memory', 'Memory', 'Your text grows by one', 6, 'Your keyboard language decides that this key means K. TextEdit adds the letter to your text, which lives in memory.'),
    s('chip', 'Graphics', 'Redraws a small area', 8, 'Only the bit of the window that changed is drawn again. The graphics part of the chip blends it into the full picture.'),
    s('window', 'Window', 'The K appears', 9, 'The screen shows the new picture. All of this usually takes a small part of a second.')],
  save: [
    s('window', 'You click Save', 'In the window', 1, 'You pick a name and a place. TextEdit writes a fresh copy first, so a crash cannot ruin your original.'),
    s('chip', 'Chip', 'Checks permission', 3, 'Apps cannot touch storage themselves. TextEdit asks macOS, and macOS checks that it is allowed to save here.'),
    s('memory', 'Memory', 'Holds it for a moment', 4, 'Your text goes into fast memory first, so TextEdit can carry on while the slower part happens.'),
    s('storage', 'Storage', 'Keeps it for good', 8, 'The file is scrambled on its way in and written to an empty spot. Only then does it replace the old version.'),
    s('chip', 'Search', 'Learns about the file', 12, 'Spotlight hears that something changed and reads the file, so you can find it later by a word inside it.')],
  web: [
    s('window', 'You ask', 'For example.com', 1, 'You type an address and press Return. Safari hands the page to a separate, sealed-off program.'),
    s('chip', 'Chip', 'Looks up the address', 5, 'The Mac turns the name example.com into a number it can connect to, asking a name server if it has to.'),
    s('wifi', 'Wi‑Fi', 'Out and back again', 7, 'Your message leaves through the Wi‑Fi radio as small pieces. The website answers the same way.'),
    s('chip', 'Chip', 'Checks, then draws', 12, 'The Mac checks that this really is example.com, unscrambles the page, and turns its code into words and pictures.'),
    s('window', 'Window', 'The page appears', 13, 'The finished page is placed inside the Safari window and shown on the screen.')],
  cam: [
    s('window', 'You click', 'The camera button', 1, 'The app cannot switch the camera on by itself. It has to ask macOS.'),
    s('chip', 'Chip', 'Looks for your answer', 2, 'macOS checks whether you have already said yes to this app.'),
    s('window', 'You decide', 'Allow or don’t', 5, 'You have not been asked before, so the Mac asks now. Your answer is saved where ordinary apps cannot change it.'),
    s('camera', 'Camera', 'And its green light', 6, 'The camera switches on, and its green light comes on with it.'),
    s('memory', 'Memory', 'Catches the pictures', 7, 'Pictures from the camera land in memory, many times a second.'),
    s('window', 'Window', 'You see yourself', 8, 'The app picks up the pictures from memory and shows them as video.')],
  sound: [
    s('window', 'You press Play', 'In Music', 1, 'Music asks macOS to play sound, and the two agree on a format.'),
    s('chip', 'Chip', 'Sound goes first', 2, 'Sound cannot wait: a gap of a few thousandths of a second is a click you can hear. So it gets top priority.'),
    s('memory', 'Memory', 'The next sliver of song', 4, 'Music drops off a tiny sliver of the song at a time. macOS mixes it with the sound from every other app.'),
    s('speakers', 'Speakers', 'You hear it', 6, 'The speakers play the mix, and the hardware reports how far it has got so the next sliver arrives on time.')],
  ls: [
    s('keyboard', 'Keyboard', 'You type ls', 1, 'You type two letters and press Return. Terminal passes them to the shell, the program that understands commands.', ['L', 'S', 'return']),
    s('chip', 'Chip', 'Starts a tiny program', 5, 'The shell copies itself, and the copy turns into a program called ls. macOS checks it before it may run.'),
    s('storage', 'Storage', 'What is in the folder?', 6, 'ls asks for the names of the files in this folder. The list itself is kept on storage.'),
    s('window', 'Window', 'The names appear', 8, 'The names are printed in the Terminal window. ls is finished, and the shell waits for your next command.')],
  copy: [
    s('keyboard', 'You copy', 'Command-C', 1, 'TextEdit tells the clipboard which kinds of text it has to offer.', ['cmd', 'C']),
    s('memory', 'Memory', 'The clipboard holds it', 2, 'TextEdit hands over the text now, or promises to do it when someone asks. The clipboard lives in memory.'),
    s('keyboard', 'You paste', 'Command-V', 3, 'Safari looks at what is on the clipboard and picks the kind that suits it best.', ['cmd', 'V']),
    s('window', 'Window', 'The words arrive', 4, 'The text appears in Safari. The two apps never touched each other.')],
  find: [
    s('keyboard', 'Keyboard', 'Command-Space', 1, 'This shortcut belongs to the Mac, not to an app, so it opens Spotlight wherever you are.', ['cmd', 'space']),
    s('chip', 'Chip', 'Searches as you type', 2, 'Spotlight starts looking after the first letters. It does not wait for you to finish.'),
    s('storage', 'Storage', 'A ready-made list', 3, 'Spotlight does not read through your files now. It looks in a list of words it made earlier, like the index of a book.'),
    s('memory', 'Memory', 'Already close at hand', 4, 'The parts of that list used lately are still in fast memory, so many searches barely touch storage.'),
    s('window', 'Window', 'The results appear', 5, 'The best matches show up, leaving out files you are not allowed to open.')],
  first: [
    s('storage', 'Storage', 'The download gets a tag', 1, 'Safari saves the app and tags it as coming from the internet.'),
    s('window', 'You open it', 'With a double-click', 2, 'The tag means that this app has to be checked before it may run.'),
    s('chip', 'Chip', 'Checks the signature', 6, 'The app is created but held back. macOS checks who made it, and that nobody has changed it since.'),
    s('wifi', 'Wi‑Fi', 'Has Apple scanned it?', 7, 'The proof may come with the app. If it does not, the Mac asks Apple over the internet.'),
    s('chip', 'Chip', 'Is it known malware?', 8, 'The Mac compares the app with harmful software it already knows about.'),
    s('window', 'You decide', 'Open it or not', 10, 'You get the final say. Once open, the app still has to ask before it can see your Documents or use the camera.')],
  crash: [
    s('chip', 'Chip', 'The app makes a mistake', 1, 'A bug makes TextEdit reach for a spot in memory that is not there.'),
    s('memory', 'Memory', 'Nothing there', 2, 'macOS checks whether that spot should exist. It should not, so TextEdit cannot go on.'),
    s('chip', 'Chip', 'Ends it, writes a report', 6, 'Nothing can fix the problem, so the app has to end. A helper wakes up and writes a crash report.'),
    s('memory', 'Memory', 'Taken back', 7, 'Everything the app was using is freed at once, ready for other apps.'),
    s('window', 'Window', 'It disappears', 8, 'TextEdit’s window closes and a message tells you. Your other apps carry on.')],
  pressure: [
    s('memory', 'Memory', 'Almost full', 2, 'Too many things are open. The Mac looks for memory that nobody has used lately.'),
    s('memory', 'Memory', 'Squeezed to fit', 4, 'Copies of files are thrown away, since they can be read again. The rest is squeezed so it takes up less room.'),
    s('chip', 'Chip', 'Asks apps to use less', 5, 'Apps are asked to give back memory they do not need.'),
    s('storage', 'Storage', 'The overflow', 6, 'If that is not enough, memory spills over onto storage. It works, but it is slower.'),
    s('window', 'Window', 'The last resort', 7, 'If even that runs out, macOS closes something, or asks you to.')],
  sleep: [
    s('lid', 'Lid', 'You close it', 1, 'A sensor notices the lid closing and tells the chip.'),
    s('chip', 'Chip', 'Everyone gets ready', 5, 'Apps get a moment to finish. Then devices are switched off one by one, in a safe order.'),
    s('memory', 'Memory', 'Stays on', 6, 'The chip’s cores stop, but at first memory keeps a trickle of power, so your work is still there.'),
    s('wifi', 'Wi‑Fi', 'A quick check in the dark', 7, 'Now and then the Mac may wake with the screen off, to look for mail or messages.'),
    s('lid', 'Lid', 'You open it', 8, 'Everything switches back on, in the reverse order.'),
    s('window', 'Screen', 'Back where you were', 9, 'The screen lights up. If you set it to, the Mac asks for your password or fingerprint.')],
  quit: [
    s('keyboard', 'Keyboard', 'Command-Option-Escape', 1, 'This shortcut goes to the Mac, not to the app, so a frozen app cannot block it.', ['cmd', 'opt', 'esc']),
    s('window', 'Window', 'You choose Force Quit', 3, 'Safari has stopped answering, so the cursor spins. You choose Force Quit. Safari is not asked, and cannot refuse.'),
    s('memory', 'Memory', 'Taken back', 4, 'Safari is ended and its memory is freed. Anything you had not saved may be lost.'),
    s('chip', 'Chip', 'Tidies up', 5, 'macOS clears away what Safari left behind, and everything else carries on.')]
};
/* The places. `tap` marks a part of the model that opens a card. */
const p = (name, what, more, see, tap = true) => ({name, what, more, see, tap});
DATA.PLACES = {
  chip: p('Chip', 'Runs everything.', 'One small package holds the processor, the graphics and more. Fast cores take the work you are waiting for. Lower-power cores can do the quiet background jobs and save energy.', ['open', 'crash', 'key']),
  memory: p('Memory', 'Holds what is open right now.', 'Very fast, and empty when the power goes off. It sits right beside the chip, inside the same package, and the processor and graphics share it.', ['pressure', 'copy', 'crash']),
  storage: p('Storage', 'Keeps everything when the power is off.', 'Your files, your apps and macOS itself live on these flash chips. What is written here is scrambled first, with keys that belong to this Mac.', ['save', 'find', 'open']),
  trackpad: p('Trackpad', 'Feels where you press, and how hard.', 'The glass does not click down like a button. Sensors measure your press, and a small magnet motor taps back so that it feels like a click.', ['open']),
  battery: p('Battery', 'Power when you are not plugged in.', 'Several flat lithium-ion cells take up most of the room in front. macOS can hold the charge at a lower level to help them last longer.', ['sleep']),
  fans: p('Fans', 'Pull heat out of the Mac.', 'A flat metal pipe, shown in violet, carries heat from the chip to the fins at the back, and the fans blow it out. A MacBook Air has no fans and sheds heat through its body.', []),
  speakers: p('Speakers', 'Turn the mix into sound.', 'macOS blends the sound from every app into one stream before it gets here.', ['sound']),
  wifi: p('Wi‑Fi', 'The radio that talks to your network.', 'Under this metal shield is the chip for Wi‑Fi and Bluetooth. The shield keeps radio noise in and out.', ['web', 'first']),
  camera: p('Camera', 'Has a green light beside it.', 'The green light comes on whenever the camera is on. Most apps need your yes before they can use it.', ['cam']),
  window: p('Screen', 'Shows one finished picture.', 'Windows, the Dock and the menu bar are drawn separately, then layered into one picture. Here they float apart so you can see that.', ['open', 'web', 'boot']),
  ports: p('Ports', 'Where things plug in.', 'Charging, screens and drives can all use the small USB-C shape.', []),
  keyboard: p('Keyboard', 'Tells the chip which key moved.', 'It normally sits on top of all this. It is lifted away here so that you can see inside.', ['key', 'find', 'quit'], false),
  power: p('Power button', 'It also reads your fingerprint.', 'It is the top right key of the keyboard.', ['boot'], false),
  lid: p('Lid', 'A sensor knows when it is shut.', 'Closing it usually puts the Mac to sleep.', ['sleep'], false)
};
/* The keyboard, row by row: [name, width, what is printed on it]. */
const k = str => str.split(' ').map(x => [x, 1, x]);
DATA.KEYS = [
  [['esc', 1.5, 'esc'], ...k('F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12'), ['power', 1, '']],
  [...k('` 1 2 3 4 5 6 7 8 9 0 - ='), ['delete', 1.5, 'delete']],
  [['tab', 1.5, 'tab'], ...k('Q W E R T Y U I O P [ ] \\')],
  [['caps', 1.8, 'caps'], ...k('A S D F G H J K L ; \''), ['return', 1.7, 'return']],
  [['shift', 2.3, 'shift'], ...k('Z X C V B N M , . /'), ['shift2', 2.2, 'shift']],
  [['fn', 1, 'fn'], ['ctrl', 1, 'control'], ['opt', 1, 'option'], ['cmd', 1.25, 'command'], ['space', 5, ''], ['cmd2', 1.25, 'command'], ['opt2', 1, 'option'], ['left', 1, '←'], ['updown', 1, '↑↓'], ['right', 1, '→']]
];
})();
