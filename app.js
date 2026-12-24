/* The page around the 3D Mac: picking something to do, following it stop by stop, and reading about the parts. */
(function () {
'use strict';
const $ = s => document.querySelector(s), TRIPS = DATA.TRIPS, w = new World(), reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, wide = matchMedia('(min-width: 900px)');
const PICKS = [['key', 'Type a letter'], ['save', 'Save a file'], ['web', 'Load a web page'], ['sound', 'Play a sound'], ['crash', 'Crash an app']], DEEP = {chip: 'processor', memory: 'memory', storage: 'storage', window: 'screen'};
const APP = {textedit: 'open', safari: 'web', music: 'sound', videocall: 'cam', terminal: 'ls'}, CALL = ['fans', 'speakers', 'battery'], SHORT = {fans: 'Keep the chip cool', speakers: 'One down each side', battery: 'Power on the go'};
const TAG = ['wifi', 'camera', 'speakers', 'lid'];   // parts with no name printed on them
const S = {trip: null, at: 0, step: 0, playing: !reduced, done: false, more: false};
let mac = null, timer = 0, sub = [], ends = 0, left = 0, dots = [], insetKey = '';
const b = (act, arg, text, attr = '') => `<button type="button" data-act="${act}" data-arg="${arg}" ${attr}>${text}</button>`;
const trip = () => TRIPS.find(t => t.id === S.trip), stops = () => DATA.STOPS[S.trip || 'open'], low = s => s[0].toLowerCase() + s.slice(1);
const first = i => i ? stops()[i - 1].last : 0;   // the step (from 0) a stop begins with

$('#chips').innerHTML = PICKS.map(([id, n]) => b('trip', id, n, 'class="chip"')).join('') + b('all', '', `See all ${TRIPS.length}`, 'class="chip" aria-haspopup="dialog"');
$('#all').innerHTML = `<div class="dh"><h2 id="all-h" tabindex="-1">Pick something to do</h2>${b('shut', '', '✕', 'class="x" aria-label="Close"')}</div><div class="grid">${TRIPS.map(t => b('trip', t.id, `<b>${t.name}</b><span>${DATA.STOPS[t.id].map(s => s.name).filter((n, i, a) => n !== a[i - 1]).join(' → ')}</span>`, 'class="act"')).join('')}</div>`;

/* ---------- playing a journey ---------- */
function start(id, i = 0) {
  $('#all').open && $('#all').close(); closePart(); w.begin(TRIPS.find(t => t.id === id)); S.trip = id; S.playing = !reduced; S.done = false; mac?.start(stops()); goTo(i); if (!wide.matches) scrollTo(0, 0);
  if (location.hash.slice(1) !== id) history.replaceState(null, '', '#' + id);
}
function home() { stopClock(); closePart(); S.trip = null; S.done = false; w.restore(); if (!w.windows.length) w.show = null; w.reset(); w.tick(150000); mac?.screen(w); mac?.home(); history.replaceState(null, '', location.pathname + location.search); render(); }
function stopClock() { clearTimeout(timer); sub.forEach(clearTimeout); sub = []; }
/* With motion turned off a stop is one still picture: the question, where the Mac asks one, or else how the stop ends. */
const still = i => { const s = stops()[i]; for (let k = s.last; k > first(i); k--) if (DATA.SHOW[S.trip]?.[k]?.ptr === 'yes') return k - 1; return s.last - 1; };
/* Go to a stop. What happens there plays out on the Mac's own screen, one change after another. */
function goTo(i) {
  stopClock(); closePart(); S.at = i; S.done = false; const s = stops()[i], a = first(i), n = s.last - a; mac?.stop(i); show(a);
  const gap = Math.max(750, Math.min(1500, 4200 / n)); let wait = 900; if (reduced) show(still(i)); else for (let k = 1; k < n; k++) { wait += DATA.hold(S.trip, a + k - 1, gap); sub.push(setTimeout(() => show(a + k), wait)); }
  left = Math.max(s.say.length * 55 + 2600, wait + gap + 1300); render(); clock();
}
function show(k) { S.step = k; w.journey(trip(), k); mac?.screen(w); steps(); }
function clock() { clearTimeout(timer); const bar = $('.timer i'); bar?.getAnimations().forEach(x => x.cancel()); if (!S.playing || S.done) return; ends = performance.now() + left; bar?.animate([{transform: 'scaleX(0)'}, {transform: 'scaleX(1)'}], {duration: left, fill: 'forwards'}); timer = setTimeout(forward, left); }
function forward() { if (S.at < stops().length - 1) goTo(S.at + 1); else { stopClock(); show(stops().at(-1).last - 1); S.done = true; render(); } }

/* ---------- drawing the page ---------- */
function render() {
  const t = trip(), list = stops(), was = document.activeElement?.closest?.('#now, #strip') && {...document.activeElement.dataset, strip: !!document.activeElement.closest('#strip')}; document.body.className = [t ? 'trip' : 'home', mac && 'ready', document.body.classList.contains('flat') && 'flat', document.body.classList.contains('turned') && 'turned'].filter(Boolean).join(' ');
  $('#hero').hidden = !!t; $('#now').hidden = !t; const state = i => !t ? '' : i === S.at && !S.done ? 'on' : i > S.at ? 'later' : 'done';
  $('#strip').innerHTML = `<p>When you<br> ${low((t || TRIPS[0]).name)}</p>` + list.map((s, i) => b('stop', i, `<i>${i + 1}</i><span><b>${s.name}</b> <span>${s.sub}</span></span>`, `class="stop ${state(i)}" aria-label="Stop ${i + 1}: ${s.name}. ${s.sub}"${state(i) === 'on' ? ' aria-current="step"' : ''}`)).join('');
  if (t && S.done) { const at = TRIPS.indexOf(t), n = [1, 2].map(k => TRIPS[(at + k) % TRIPS.length]); $('#now').innerHTML = `${b('home', '', 'All actions', 'class="back"')}<h2>And that’s it.</h2><p class="say">${DATA.RECAP[t.id]}</p><div class="keys">${b('trip', n[0].id, `<i aria-hidden="true"></i>${n[0].name}`, 'class="go"')}</div><div class="next">${b('trip', t.id, 'Play it again', 'class="chip"')}${b('all', '', `See all ${TRIPS.length}`, 'class="chip"')}</div>`; }
  else if (t) { const s = list[S.at]; $('#now').innerHTML = `${b('home', '', 'All actions', 'class="back"')}<p class="count"><em>${t.name}</em>, ${S.at + 1} of ${list.length}</p><h2>${s.name}</h2><p class="say">${s.say}</p><p class="seen"></p><div class="timer" aria-hidden="true"><i></i></div><div class="keys">${b('back', '', 'Back', `class="chip"${S.at ? '' : ' disabled'}`)}${b('next', '', S.at === list.length - 1 ? 'Finish' : 'Next', 'class="go"')}${b('play', '', S.playing ? 'Pause' : 'Play', 'class="chip"')}</div><details${S.more ? ' open' : ''}><summary>What macOS is doing</summary><ol></ol></details>`; $('#now details').ontoggle = e => { S.more = e.target.open; }; }
  const said = !t ? '' : S.done ? DATA.RECAP[t.id] : `${list[S.at].name}. ${list[S.at].say}`; if ($('#live').textContent !== said) $('#live').textContent = said; // one lasting element, so screen readers announce it
  steps(); if (was && t) $(`${was.strip ? '#strip' : '#now'} [data-act="${was.act}"]${was.strip ? `[data-arg="${was.arg}"]` : ''}:not(:disabled)`)?.focus({preventScroll: true}); // was.arg: dataset.arg of a stop
  const seen = new Set(); dots = []; $('#dots').innerHTML = ''; if (!mac) return;
  /* One place can be visited twice: show its current number, or the next one still to come. */
  const order = t ? [S.at, ...list.keys()].filter((i, k, a) => a.indexOf(i) === k) : [...list.keys()];
  for (const i of order) { const s = list[i], place = s.at === 'window' || s.at === 'camera' ? s.at : s.at; if (seen.has(place)) continue; seen.add(place); if (t && s.at !== list[S.at].at && (s.at === 'keyboard' || s.at === 'power')) continue; const e = document.createElement('button'); e.type = 'button'; e.className = 'dot ' + state(i); e.innerHTML = `<b>${i + 1}</b>` + (t && i === S.at && !S.done && TAG.includes(s.at) ? `<em>${DATA.PLACES[s.at]?.name || s.name}</em>` : ''); const act = t || i === 0 ? 'stop' : 'part'; e.dataset.act = act; e.dataset.arg = act === 'part' ? s.at : i; e.tabIndex = -1; e.setAttribute('aria-hidden', 'true'); $('#dots').append(e); dots.push({e, at: s.at, keys: s.keys}); }
  $('#labels').innerHTML = t ? '' : CALL.map(id => b('part', id, `<b>${DATA.PLACES[id].name}</b><span>${SHORT[id]}</span>`, 'class="label"')).join(''); $('#lines').innerHTML = t ? '' : CALL.map(() => '<path stroke="#070a1c" stroke-width="5" opacity=".6"/><path stroke="#9fb4ff" stroke-width="1.5"/><circle r="5.5" fill="#fff" stroke="#3a4bb8" stroke-width="2.5"/>').join('');
  size(); mac.wake();
}
function steps() {
  if (!S.trip || S.done) return; const s = stops()[S.at], a = first(S.at), cap = w.show?.cap && w.show.cap + (mac && w.show?.glass ? '. We draw it as glass' : ''), el = $('.seen'); if (el && el.dataset.cap !== cap) { el.dataset.cap = cap; el.innerHTML = cap ? `<b>On the screen:</b> ${low(cap).replace(/^i\b/, 'I').replace(/^textEdit/, 'TextEdit').replace(/^safari/, 'Safari').replace(/^notes\.txt/, 'Notes.txt').replace(/^paint/, 'Paint').replace(/^macOS/i, 'macOS').replace(/^the k\b/i, 'the K')}` : ''; }
  const ol = $('#now ol'); if (ol) ol.innerHTML = Array.from({length: s.last - a}, (_, k) => `<li class="${a + k === S.step ? 'on' : ''}"><b>${DATA.HEAD[S.trip][a + k]}</b>${DATA.PLAIN[S.trip][a + k]}</li>`).join('');
}
/* Leave room for the words: the Mac is framed in the space that is left. */
function size() {
  if (!mac) return; const v = $('#view'), W = v.clientWidth, H = v.clientHeight, t = !!S.trip; if (!W) return;
  mac.size(W, H, wide.matches ? {l: W < 1181 ? 350 : t ? 440 : 405, r: !t && !$('#part').hidden ? 420 : W < 1181 ? 24 : t ? 40 : 215, t: t ? 30 : W < 1181 ? 66 : 34, b: $('#strip').offsetHeight + 44} : t ? {l: 12, r: 12, t: 58, b: 8} : {l: 6, r: 6, t: 4, b: 18});
}
function frame() {
  const bw = $('#view').clientWidth, bh = $('#view').clientHeight, m = wide.matches ? -99 : 14;
  for (const d of dots) { const p = mac.spot(d.at, d.keys); if (d.keys) { p.x += wide.matches ? 40 : 30; p.y -= wide.matches ? 34 : 26; } d.e.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; d.e.classList.toggle('edge', p.x > bw - 80); d.e.style.visibility = p.ok && p.x > m && p.x < bw - m && p.y > m && p.y < bh - m && !(S.trip && !wide.matches && p.x < 172 && p.y < 72) ? '' : 'hidden'; }
  if (!S.trip && wide.matches) { const W = $('#view').clientWidth, H = $('#view').clientHeight, L = $('#labels').children, G = $('#lines').children; CALL.forEach((id, i) => { const p = mac.spot(id), x = W - 236, y = H * [.36, .5, .7][i]; if (!L[i]) return; L[i].style.transform = `translate(${x}px,${y - 12}px)`; const d = `M${x - 12} ${y}L${p.x.toFixed(1)} ${p.y.toFixed(1)}`; G[i * 3].setAttribute('d', d); G[i * 3 + 1].setAttribute('d', d); G[i * 3 + 2].setAttribute('cx', p.x); G[i * 3 + 2].setAttribute('cy', p.y); }); }
  if (!$('#tip').hidden) place();
}

/* ---------- parts ---------- */
let tip = null; const place = () => { const p = mac.spot(tip); $('#tip').style.transform = `translate(${p.x}px,${p.y - 26}px) translate(-50%,-100%)`; };
function openPart(id) {
  const p = DATA.PLACES[id]; if (!p) return; if (S.trip) { S.playing = false; stopClock(); clock(); const x = $('#now [data-act="play"]'); if (x) x.textContent = 'Play'; } 
  $('#part').innerHTML = `<h2 tabindex="-1">${p.name}</h2>${b('close', '', '✕', 'class="x" aria-label="Close"')}<p class="what">${p.what}</p><p>${p.more}</p>${p.see.length ? `<h3>See it at work</h3>${p.see.map(t => b('trip', t, TRIPS.find(x => x.id === t).name, 'class="chip"')).join('')}` : ''}${DEEP[id] ? `<br><a href="deep.html#${DEEP[id]}">Go deeper</a>` : ''}`; $('#part').hidden = false; $('#part h2').focus({preventScroll: true}); turned(true); size();
  if (mac) { tip = id; $('#tip').textContent = p.name; $('#tip').hidden = ['chip', 'memory', 'storage'].includes(id); place(); if (!S.trip) mac.face(id); }
}
function closePart() { if ($('#part').hidden) return; $('#part').hidden = true; $('#tip').hidden = true; tip = null; size(); }
function turned(on) { document.body.classList.toggle('turned', on); $('#again').hidden = !on; }

const ACT = {
  trip: id => start(id), stop: i => S.trip ? goTo(+i) : start('open', +i), next: forward, back: () => goTo(Math.max(0, S.at - 1)), home,
  play: () => { S.playing = !S.playing; if (S.playing) goTo(S.at); else { stopClock(); clock(); render(); } },
  all: () => { $('#all').showModal(); $('#all-h').focus(); }, shut: () => $('#all').close(), part: openPart, close: () => { closePart(); if (!S.trip) ACT.face(); }, face: () => { turned(false); mac?.reset(); }
};
document.addEventListener('click', e => { if (e.target === $('#all')) return $('#all').close(); const el = e.target.closest('[data-act]'); if (el) { if (['trip', 'stop', 'next', 'back', 'home'].includes(el.dataset.act)) turned(false); ACT[el.dataset.act](el.dataset.arg); } });
document.addEventListener('keydown', e => { if ($('#all').open || e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'Escape') { if (!$('#part').hidden) ACT.close(); else if (S.trip) home(); } else if (S.trip && e.target.id !== 'stage') { if (e.key === 'ArrowRight' && !S.done) forward(); else if (e.key === 'ArrowLeft' && S.at) goTo(S.done ? S.at : S.at - 1); } });
addEventListener('hashchange', () => { const id = location.hash.slice(1); if (Object.hasOwn(DATA.STOPS, id) && id !== S.trip) start(id); });

const on = {
  pick: h => { if (h.app) { if (S.trip) return; if (APP[h.app]) start(APP[h.app]); else ACT.all(); } else if (h.part === 'trackpad' && !S.trip) start('open'); else openPart(h.part); },
  hover: id => { if (!$('#part').hidden) return; tip = id; const show = !!id && DATA.PLACES[id] && $('#part').hidden; $('#tip').hidden = !show; if (show) { $('#tip').textContent = DATA.PLACES[id].name; place(); } },
  grab: () => turned(true)
};
/* No 3D: everything still works as words and buttons. */
function flat() { if (mac) return; document.body.classList.add('flat'); if (!$('#flat')) $('#start').insertAdjacentHTML('beforeend', '<p id="flat">This browser could not show the 3D Mac. Everything else still works.</p>'); }
async function attach() {
  try { mac = await createMac($('#stage'), on); } catch (e) { console.error(e); return flat(); }
  window.MAC = mac; mac.onFrame(frame); mac.screen(w); if (S.trip) mac.start(stops()); render(); if (S.trip) goTo(S.at); else mac.home(); new ResizeObserver(size).observe($('#view'));
}
w.tick(150000); const h = location.hash.slice(1); if (Object.hasOwn(DATA.STOPS, h)) start(h); else render(); wide.addEventListener('change', render);
setInterval(() => { if (!document.hidden) w.tick(60000); }, 120);
if (window.createMac) attach(); else { addEventListener('mac-ready', attach, {once: true}); addEventListener('load', () => { if (!window.createMac) flat(); }); }
})();
