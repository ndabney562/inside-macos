/* The 14-inch MacBook Pro from 2021 (M1 Pro) in millimeters. No drawing here, so Node can test it.
   Directions: x to the right, y to the back, z up; 0,0 is the middle of the case, z 0 is the underside of the case (not the feet).
   FROM says where each kind of number comes from:
     apple   published by Apple (support.apple.com/en-us/111902)
     photo   measured for this page from photos squared to the case size, good to about half a millimeter
     guess   a height or thickness inside the case that photos from above cannot show */
(function (root) {
'use strict';
const W = 312.6, D = 221.2, H = 15.5, BASE = 11.5, LID = 4;

/* ---- keyboard: 78 keys ---- */
const KEYS = [], ROW = [83.6, 65.1, 46.5, 28.1, 9.5, -9.1], KW = 16.7, KD = 16.4;
const key = (code, x0, x1, y, d, face) => KEYS.push({code, x: (x0 + x1) / 2, y, w: x1 - x0, d, face});
const run = (row, first, list) => list.forEach(([code, ...face], i) => { const c = first + 19 * i; key(code, c - KW / 2, c + KW / 2, ROW[row], KD, face.length > 1 ? {top: face[0], main: face[1]} : {main: face[0]}); });
key('Escape', -136.8, -110.4, ROW[0], KD, {corner: 'esc', side: -1});
['bright-', 'bright+', 'mission', 'search', 'mic', 'moon', 'back', 'play', 'forward', 'mute', 'vol-', 'vol+'].forEach((sym, i) => { const c = -99.9 + 19 * i; key('F' + (i + 1), c - KW / 2, c + KW / 2, ROW[0], KD, {sym, fn: 'F' + (i + 1)}); });
key('TouchID', 120, 136.5, ROW[0], KD, {touch: 4.9});
run(1, -128.4, [['Backquote', '~', '`'], ['Digit1', '!', '1'], ['Digit2', '@', '2'], ['Digit3', '#', '3'], ['Digit4', '$', '4'], ['Digit5', '%', '5'], ['Digit6', '^', '6'], ['Digit7', '&', '7'], ['Digit8', '*', '8'], ['Digit9', '(', '9'], ['Digit0', ')', '0'], ['Minus', '_', '-'], ['Equal', '+', '=']]);
key('Backspace', 110.3, 136.5, ROW[1], KD, {corner: 'delete', side: 1});
key('Tab', -136.8, -110.4, ROW[2], KD, {corner: 'tab', side: -1});
run(2, -99.9, [['KeyQ', 'Q'], ['KeyW', 'W'], ['KeyE', 'E'], ['KeyR', 'R'], ['KeyT', 'T'], ['KeyY', 'Y'], ['KeyU', 'U'], ['KeyI', 'I'], ['KeyO', 'O'], ['KeyP', 'P'], ['BracketLeft', '{', '['], ['BracketRight', '}', ']'], ['Backslash', '|', '\\']]);
key('CapsLock', -136.8, -105.4, ROW[3], KD, {corner: 'caps lock', side: -1, light: true});
run(3, -95.1, [['KeyA', 'A'], ['KeyS', 'S'], ['KeyD', 'D'], ['KeyF', 'F'], ['KeyG', 'G'], ['KeyH', 'H'], ['KeyJ', 'J'], ['KeyK', 'K'], ['KeyL', 'L'], ['Semicolon', ':', ';'], ['Quote', '"', "'"]]);
key('Enter', 105.5, 136.5, ROW[3], KD, {corner: 'return', side: 1});
key('ShiftLeft', -136.8, -96, ROW[4], KD, {corner: 'shift', side: -1});
run(4, -85.6, [['KeyZ', 'Z'], ['KeyX', 'X'], ['KeyC', 'C'], ['KeyV', 'V'], ['KeyB', 'B'], ['KeyN', 'N'], ['KeyM', 'M'], ['Comma', '<', ','], ['Period', '>', '.'], ['Slash', '?', '/']]);
key('ShiftRight', 96, 136.5, ROW[4], KD, {corner: 'shift', side: 1});
key('Fn', -136.8, -120, ROW[5], KD, {sym: 'globe', word: 'fn'});
key('ControlLeft', -117.7, -101, ROW[5], KD, {sym: 'control', word: 'control', side: 1});
key('AltLeft', -98.7, -82, ROW[5], KD, {sym: 'option', word: 'option', side: 1});
key('MetaLeft', -79.6, -58.2, ROW[5], KD, {sym: 'command', word: 'command', side: 1});
key('Space', -56, 36.8, ROW[5], KD, {});
key('MetaRight', 39, 60.2, ROW[5], KD, {sym: 'command', word: 'command', side: -1});
key('AltRight', 62.8, 79.5, ROW[5], KD, {sym: 'option', word: 'option', side: -1});
key('ArrowLeft', 81.8, 98.7, -13.2, 8, {sym: 'left'});
key('ArrowUp', 100.7, 117.5, -4.9, 7.9, {sym: 'up'});
key('ArrowDown', 100.7, 117.5, -13.4, 7.8, {sym: 'down'});
key('ArrowRight', 120, 136.5, -13.2, 8, {sym: 'right'});

/* ---- what is on the board, besides the thousands of traced parts ----  side: 'b' faces the bottom plate, 't' faces the keyboard */
const CHIPS = [
  {id: 'ssd', side: 'b', x: -113, y: -9, w: 12, d: 15, h: 1.3}, {id: 'ssd', side: 'b', x: -97.75, y: -9, w: 12.5, d: 15, h: 1.3},
  /* the other two are on the keyboard side; their exact place there is estimated */
  {id: 'ssd', side: 't', x: -113, y: -9, w: 12, d: 15, h: 1.3}, {id: 'ssd', side: 't', x: -97.75, y: -9, w: 12.5, d: 15, h: 1.3}
];
const SHIELDS = [
  {side: 'b', cut: [[-26, -1], [-26, 37.7], [-32.4, 41.6], [-36.4, 46], [-39.6, 51.5], [-42, 57], [-43.6, 64], [-57.5, 64], [-57.5, -1]]}, {side: 'b', cut: [[57.5, -1], [57.5, 64], [43.6, 64], [42, 57], [39.6, 51.5], [36.4, 46], [32.4, 41.6], [26, 37.7], [26, -1]]}, {side: 'b', x0: -15.5, x1: 15.5, y0: 75, y1: 94},
  {side: 'b', x0: -138, x1: -127, y0: 47.5, y1: 69}, {side: 'b', x0: 126, x1: 137, y0: 58.5, y1: 73}
];
const SOC = {x: 0, y: 40.5, lid: {w: 24.4, d: 56.4}, frame: {x: 16.5, y0: 8, y1: 73}, ram: [{y: 59.7, w: 14.5, d: 15}, {y: 21.5, w: 14.5, d: 15}], logo: 40.9, print: 33.6};

const M = {
  W, D, H, BASE, LID, R: 11, FEET: {r: 8.5, h: 1.7, x: 133, y: 87},
  WELL: {x0: -139.7, x1: 139.5, y0: -20.2, y1: 94.6, r: 5}, KEYS,
  PAD: {x0: -65, x1: 64.7, y0: -104.5, y1: -23.5, r: 3.2},
  GRILLE: {x0: 141.6, x1: 154.6, y0: -16, y1: 90, pitch: .93, hole: .42}, NOTCH: {x: 27.3, h: 2.2},
  SCREEN: {w: 302.4, h: 196.4, top: 5.3, glass: 205.5, chin: 216, pxW: 3024, pxH: 1964, ptW: 1512, ptH: 982, notchW: 185, notchH: 32, menu: 33},
  HINGE: {y: 111.5, z: 10.2, x0: 103, x1: 119, strip: 107}, OPEN: 112,
  SCREWS: [-148, -51, 51, 148].flatMap(x => [[x, 101], [x, -101.5]]), VENT: {y0: -88, y1: 23},
  /* side: -1 left, 1 right; y the middle of the opening; z the middle, up from the underside */
  PORTS: [
    {id: 'magsafe', side: -1, y: 84, w: 17, h: 2.9, z: 7.3, name: 'MagSafe 3'}, {id: 'usbc1', side: -1, y: 65.5, w: 8.3, h: 2.6, z: 7.3, name: 'Thunderbolt 4'},
    {id: 'usbc2', side: -1, y: 50.7, w: 8.3, h: 2.6, z: 7.3, name: 'Thunderbolt 4'}, {id: 'jack', side: -1, y: 37, w: 3.7, h: 3.7, z: 7.3, name: 'Headphones'},
    {id: 'hdmi', side: 1, y: 85.5, w: 14.4, h: 4.6, z: 7, name: 'HDMI'}, {id: 'usbc3', side: 1, y: 66.5, w: 8.3, h: 2.6, z: 7.3, name: 'Thunderbolt 4'},
    {id: 'sd', side: 1, y: 41.7, w: 26.4, h: 2.5, z: 7.3, name: 'SDXC card slot'}],
  FANS: [{id: 'fanL', x: -98.3, y: 40, hub: 9.3, eye: 16.7}, {id: 'fanR', x: 98, y: 39.7, hub: 9.3, eye: 16.7}],
  /* four long packs in the outer corners drawn as the wrap shows them, two in the middle */
  BATTERY: [{x0: -150, x1: -63, y0: -61, y1: -23}, {x0: -124, x1: -63, y0: -107, y1: -63}, {x0: -56, x1: -7.5, y0: -83, y1: -23}, {x0: 7.5, x1: 56, y0: -83, y1: -23}, {x0: 63, x1: 150, y0: -61, y1: -23}, {x0: 63, x1: 124, y0: -107, y1: -63}],
  SPEAKERS: [{side: -1, x0: -149, x1: -127, y0: -101, y1: -64}, {side: 1, x0: 127, x1: 149, y0: -101, y1: -64}],
  CHIPS, SHIELDS, SOC,
  FROM: {apple: 'Published by Apple', photo: 'Measured from photos, to about half a millimeter', guess: 'Height estimated: photos from above cannot show it'}
};
/* What each part is. how: which of the FROM kinds its size and place are. */
M.PARTS = {
  lid: ['Display lid', 'A sheet of aluminum holding the screen, the camera and its light. Cables through the hinge bring it power and pictures.', 'apple'],
  screen: ['Liquid Retina XDR screen', '3024 by 1964 dots. Thousands of tiny lamps behind it brighten or dim by area, so black areas stay dark.', 'apple'],
  keyboard: ['Keyboard', '78 keys, each over a small scissor hinge and a rubber dome. Pressing one closes a switch.', 'photo'],
  touchid: ['Touch ID', 'Reads your fingerprint and passes it to a locked-off part of the chip to compare. Pressing it also locks the Mac.', 'photo'],
  trackpad: ['Force Touch trackpad', 'The glass barely moves. Sensors feel how hard you press and a magnet nudges it sideways, which your finger feels as a click.', 'photo'],
  case: ['Aluminum body', 'One block of aluminum, cut out from inside. Everything else is fixed to it.', 'apple'],
  bottom: ['Bottom plate', 'Held by eight tiny screws and some clips. Air comes in through slots along both sides.', 'photo'],
  board: ['Logic board', 'Nearly all of the Mac’s main chips sit on this one board, on both faces. It is shaped to leave room for the two fans.', 'photo'],
  soc: ['M1 Pro chip', 'Processor, graphics, AI cores and memory controller in one piece of silicon, about 33.7 billion transistors. A metal lid covers it.', 'photo'],
  ram: ['Memory, 16 GB', 'Two chips in the same package as the M1 Pro. Processor and graphics share them, at up to 200 GB a second.', 'photo'],
  ssd: ['Storage chips', 'Your files live here, scrambled with a key that stays in the M1 Pro. They sit on both faces of the board. The place of the two on the far side is estimated.', 'photo'],
  heat: ['Heat pipe', 'A flat sealed copper pipe with a little liquid inside. It carries heat from the chip to the fins behind both fans.', 'photo'],
  fanL: ['Left fan', 'Pulls air in from the sides and pushes it through the fins and out at the hinge. In light use it can stop completely.', 'photo'],
  fanR: ['Right fan', 'Pulls air in from the sides and pushes it through the fins and out at the hinge. In light use it can stop completely.', 'photo'],
  battery: ['Battery', 'Lithium-ion polymer packs, 70 watt-hours together. They fill the front half of the case.', 'photo'],
  speakers: ['Speakers', 'Six in all: two pairs of woofers that face away from each other to cancel shaking, and two tweeters.', 'photo'],
  ports: ['Ports', 'Small separate boards, so a worn-out port can be swapped without changing the logic board. HDMI and the card slot are on the main board.', 'photo'],
  antenna: ['Antenna bar and vents', 'Hot air leaves here, under the hinge. The Wi-Fi and Bluetooth antennas sit in the same bar.', 'photo']
};
/* How far each part moves when the Mac is taken apart: right, back, up, in mm. Chosen by us, in the order the parts really sit. */
M.APART = {lid: [0, 46, 66], touchid: [0, 0, 34], keyboard: [0, 0, 34], case: [0, 0, 34], trackpad: [0, 0, 8], antenna: [0, 34, -8], ports: [0, 0, -14], speakers: [0, 0, -36], board: [0, 0, -20], battery: [0, 0, -52], soc: [0, 0, -9], ram: [0, 0, -9], ssd: [0, 0, -9], heat: [0, 0, -52], fanL: [0, 0, -84], fanR: [0, 0, -84], bottom: [0, 0, -122], screws: [0, 0, -138]};
/* Where a part goes when it is lifted out on its own: beside the case, so it does not hide what was under it. */
M.LAID = {fanL: [-122, 0, -25], fanR: [122, 0, -25], heat: [0, 105, -70], battery: [0, -125, -30], board: [0, 135, -20], speakers: [0, -50, -40], ports: [0, 0, -45], antenna: [0, 45, -20], soc: [0, 0, -45], ram: [0, 0, -45], ssd: [0, 0, -45]};
M.SOLDERED = ['soc', 'ram', 'ssd'];
/* What has to come off before this part can, seen from below. And the order in which loose parts go back in before the plate can close. */
M.OVER = {board: ['heat', 'fanL', 'fanR']}; M.BACK = ['speakers', 'ports', 'antenna', 'soc', 'ram', 'ssd', 'board', 'battery', 'heat', 'fanL', 'fanR'];
root.MBP = M; if (typeof module !== 'undefined') module.exports = M;
})(globalThis);
