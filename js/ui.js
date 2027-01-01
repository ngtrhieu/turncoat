// Everything you see. The engine decides what happens; this file shows it.
import { CARDS, LAWS, HOUSES } from './cards.js';
import * as E from './engine.js';
import { portrait, ICON } from './art.js';
import { sfx, wake, configure, setMood } from './audio.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const stage = $('#stage'), sheet = $('#sheet'), field = $('#field'), live = $('#live');
const touch = matchMedia('(hover: none)');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- what is remembered ----------
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('turncoat.' + k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { v === null ? localStorage.removeItem('turncoat.' + k) : localStorage.setItem('turncoat.' + k, JSON.stringify(v)); } catch { /* private mode: play on, forget later */ } };
const meta = Object.assign({ runs: 0, best: 0, crowns: 0, taught: false, sound: true, music: true, daily: {} }, load('meta', {}));
const keepMeta = () => save('meta', meta);
let run = null, undo = [], sel = -1, busy = false, rush = false, queued = -1;
const savedRun = () => { const r = load('run', null); return r && r.v === 1 && r.deck?.length === E.DECK && r.phase !== 'dead' ? r : null; };
const keepRun = () => save('run', run && run.phase !== 'dead' ? { ...run, ev: undefined } : null);

configure({ sound: meta.sound, music: meta.music });
addEventListener('pointerdown', wake, { capture: true });
addEventListener('keydown', wake, { capture: true });

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const niceDate = (s) => new Date(s + 'T12:00').toLocaleDateString(undefined, { day: 'numeric', month: 'long' });
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const nameOf = (c) => CARDS[c.k].name + (c.gild ? '+'.repeat(Math.min(c.gild, 3)) : '');
const the = (c) => (CARDS[c.k].boss ? CARDS[c.k].title.toLowerCase() : 'the ' + CARDS[c.k].name);

// ---------- cards ----------
function pill(c, ctx) {
  const n = E.power(c, ctx), t = CARDS[c.k].blue.icons;
  const copy = c.k === 'parrot' && ctx?.fight?.last;
  const show = copy ? CARDS[copy.k].blue.icons : t;
  const num = copy ? copy.n + n : n;
  // ◀3 3▶ reads better as ◀3▶
  if (show.length === 2 && show[0][0] === 'L' && show[1][0] === 'R') return `<i>${ICON.L}${num}${ICON.R}</i>`;
  return show.map(([i, v]) => `<i>${i === 'L' ? ICON.L : ''}${v === 'n' ? num : v === '=' ? '=' : ''}${i === 'L' ? '' : ICON[i]}</i>`).join('');
}
function cardInner(c, ctx) {
  const d = CARDS[c.k], s = c.side === 'red' ? c.s : E.fullStrength({ ...c, own: 'you' });
  const tag = c.grudge && c.side === 'red' ? 'Grudge' : d.red.tag;
  return `<span class="spin"><span class="end r">${portrait(c.k, 'red')}<span class="num">${s}</span>${tag ? `<span class="pill">${tag}</span>` : ''}</span>`
    + `<span class="end b">${portrait(c.k, 'blue')}<span class="pill">${pill(c, ctx)}</span></span></span>`;
}
const klass = (c) => `card ${c.side}${c.gild ? ' gilt' : ''}${c.grudge && c.side === 'red' ? ' grudge' : ''}`;
const label = (c) => `${CARDS[c.k].name}, ${c.side === 'red' ? `foe, strength ${c.s}` : 'yours'}. ${c.side === 'red' ? redText(c) : blueText(c, run)}`;
function cardHTML(c, attrs = '', ctx = null) {
  return `<button class="${klass(c)}" style="--turns:${c.side === 'blue' ? 1 : 0}" aria-label="${label(c)}" ${attrs}>${cardInner(c, ctx)}</button>`;
}
const blueText = (c, ctx) => {
  const last = c.k === 'parrot' && ctx?.fight?.last, n = E.power(c, ctx);
  return CARDS[c.k].blue.text.replaceAll('{n}', n) + (last ? ` Right now that's the ${CARDS[last.k].name}, at ${last.n + n}.` : '') + (c.k === 'cat' && c.used ? ' (Second time.)' : '');
};
const redText = (c) => { const r = CARDS[c.k].red, s = c.side === 'red' ? c.s : E.fullStrength({ ...c, own: 'you' }); return `${c.side === 'red' ? `Play it and it hits you for ${s}.` : `Strength ${s}.`}${r.text ? ` ${r.text}` : ''}`; };
function infoHTML(c, ctx) {
  const d = CARDS[c.k], red = `<div class="face${c.side === 'red' ? '' : ' off'}"><span>${redText(c)}</span></div>`, blue = `<div class="face bl${c.side === 'blue' ? '' : ' off'}"><span>${blueText(c, c.side === 'blue' ? ctx : null)}</span></div>`;
  const more = [c.gild ? `gilded, +${c.gild * E.GILD} at both ends` : '', c.grudge && c.side === 'red' ? 'a deserter with a grudge' : ''].filter(Boolean).join(', ');
  return `<h3>${d.name} <small>${d.title}${more ? ', ' + more : ''}</small></h3>${c.side === 'red' ? red + blue : blue + red}`;
}
const head = (k, side, n, extra = '') => `<span class="head ${side === 'blue' ? 'bl' : ''} ${extra}" title="${CARDS[k].name}">${portrait(k, side)}${n === undefined ? '' : `<b>${n}</b>`}</span>`;

// ---------- the field ----------
function tide(hp = run ? run.hp : 15, max = run ? run.max : 30) {
  field.firstElementChild.style.setProperty('--f', hp <= 0 ? 1.5 : 1 - hp / max);
  setMood(!!run && hp / max < 0.4);
}
const jolt = () => { field.classList.remove('jolt'); void field.offsetWidth; field.classList.add('jolt'); };
const icon = (d) => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${d}"/></svg>`;
const MENU = icon('M2 4h16v2.600H2zM2 8.700h16v2.600H2zM2 13.400h16V16H2z');
const HEART = icon('M10 18C4 13 1 10 1 6.3C1 3.5 3 2 5.3 2C7.3 2 9 3 10 5C11 3 12.700 2 14.7 2C17 2 19 3.500 19 6.3C19 10 16 13 10 18Z');
const SHIELD = icon('M10 1L18 4V10C18 15 14 18 10 19.5C6 18 2 15 2 10V4Z');

// ---------- title ----------
function title() {
  run = null; busy = false; undo = []; tide(17.5, 30);
  const saved = savedRun(), t = today(), d = meta.daily[t];
  stage.className = '';
  stage.innerHTML = `<div class="between title scroller">
    <h1>Turncoat</h1>
    <div class="hero">${cardHTML({ k: 'lion', side: 'red', s: CARDS.lion.red.s, gild: 0, pow: 0 }, 'id="hero"')}</div>
    <p>Every card has two ends: theirs and yours. Everyone you cut comes back for you.</p>
    <nav>
      ${saved ? `<button class="btn" id="go-on">Continue on floor ${saved.floor}</button><button class="btn alt" id="new">New run</button>` : '<button class="btn" id="new">Play</button>'}
      <button class="btn alt" id="daily">Daily run${d ? `, best floor ${d}` : ''}</button>
    </nav>
    <div class="acts"><button class="chip" id="help">How to play</button><button class="chip" id="court">The court</button><button class="chip" id="opts">Settings</button></div>
    ${meta.best ? `<p>Deepest floor cleared: ${meta.best}${meta.crowns ? `. Crowns taken: ${meta.crowns}` : ''}.</p>` : ''}
  </div>`;
  const hero = $('#hero'), cast = ['lion', 'fox', 'owl', 'cat', 'hare', 'ram', 'swan', 'bear', 'goat']; let i = 0, turns = 0;
  hero.onclick = () => {
    turns++; sfx('turn', turns % 7);
    hero.classList.toggle('blue', turns % 2 === 1); hero.classList.toggle('red', turns % 2 === 0);
    hero.style.setProperty('--turns', turns);
    if (turns % 2 === 0) { const k = cast[++i % cast.length]; setTimeout(() => { const c = { k, side: 'red', s: CARDS[k].red.s, gild: 0, pow: 0 }; hero.innerHTML = cardInner(c); }, 420); }
  };
  hero.setAttribute('aria-label', 'Turn the card over');
  if (saved) $('#go-on').onclick = () => { run = saved; sfx('tap'); show(); };
  $('#new').onclick = () => start({});
  $('#daily').onclick = () => start({ daily: t });
  $('#help').onclick = helpSheet; $('#court').onclick = courtSheet; $('#opts').onclick = optionsSheet;
}
function start({ daily }) {
  const go = () => {
    meta.runs++; keepMeta();
    run = E.newRun(daily ? E.hashSeed('turncoat ' + daily) : (Math.random() * 2 ** 32) | 0, { daily, tut: !daily && !meta.taught });
    undo = []; sfx('law'); keepRun(); show();
  };
  const saved = savedRun();
  if (saved) ask('Give up your current run?', `You're on floor ${saved.floor}. A new run starts from scratch.`, 'Start fresh', go); else go();
}

function show() {
  sel = -1; busy = false; queued = -1; tide();
  ({ doors, fight, reward: run.reward?.crowned && !run.reward.seen ? coronation : reward, dead })[run.phase]();
}

// ---------- doors ----------
function doors() {
  const back = run.returning, reunion = run.doors[0].reunion;
  const str = (k) => E.fullStrength({ k, gild: 0, own: 'them' }, run);
  stage.innerHTML = topBar(run.doors.length > 1 ? 'Pick a door' : run.doors[0].reunion ? 'The last door' : 'One door', `Floor ${run.floor}`)
    + `<div class="between scroller">
    <div class="doors">${run.doors.map((d, i) => `<div class="door"><h2>${d.name}</h2>
      <p>${d.boss ? CARDS[d.boss].title + ' is in.' : d.houses.map((h) => `${HOUSES[h].name} ${HOUSES[h].verb}.`).join(' ')}</p>
      <div class="heads">${d.foes.map((k) => `<button data-k="${k}" aria-label="${CARDS[k].name}, strength ${str(k)}">${head(k, 'red', str(k))}</button>`).join('')}</div>
      <button class="btn" data-door="${i}">Go in</button></div>`).join('')}</div>
    ${back.length ? `<div class="band"><div class="heads">${back.slice(0, 12).map((c) => `<button data-x="${back.indexOf(c)}" aria-label="${CARDS[c.k].name}, deserter">${head(c.k, 'red', E.fullStrength({ ...c, own: 'them', exile: true, grudge: !run.laws.includes('amnesty') }, run), 'grudge')}</button>`).join('')}</div>
      <p>${reunion ? '<b>Everyone you ever cut</b> is waiting in there with the King.' : `<b>The ${back.map((c) => CARDS[c.k].name).join(' and the ')} you cut</b> will be waiting, whichever door you take.`}</p></div>` : ''}
    </div><div id="info" class="idle slim">${run.floor < 4 ? 'You can only recruit foes you turn, so a door is also a choice of who to recruit. Press a face to read it.' : 'Press a face to read it.'}</div>` + hud();
  bindTop();
  $$('[data-k]').forEach((b) => (b.onclick = () => { sfx('tap'); const k = b.dataset.k; tell({ k, side: 'red', s: str(k), gild: 0, pow: 0, own: 'them' }); }));
  $$('[data-x]').forEach((b) => (b.onclick = () => { sfx('tap'); const c = back[+b.dataset.x], grudge = !run.laws.includes('amnesty'); tell({ ...c, side: 'red', s: E.fullStrength({ ...c, own: 'them', exile: true, grudge }, run), pow: 0, grudge }); }));
  $$('[data-door]').forEach((b) => (b.onclick = () => { sfx('law'); E.chooseDoor(run, +b.dataset.door); undo = []; keepRun(); show(); }));
}
function tell(c, ctx = null) { const i = $('#info'); i.className = ''; i.innerHTML = infoHTML(c, ctx); }

function topBar(t, small) {
  return `<div class="top"><h2><small>${small}</small>${t}</h2>${run.fight ? `<button class="chip" id="pile" aria-label="Cards left in the pile"></button>` : ''}${run.laws.length ? '<button class="chip" id="laws">Laws</button>' : ''}<button class="chip" id="menu" aria-label="Menu">${MENU}</button></div>`;
}
function bindTop() {
  $('#menu').onclick = menuSheet;
  if ($('#laws')) $('#laws').onclick = lawsSheet;
  if ($('#pile')) $('#pile').onclick = pileSheet;
  if ($('#deck')) $('#deck').onclick = deckSheet;
}
function hud() {
  const f = run.fight;
  return `<div class="hud"><div class="hp" aria-label="Health ${run.hp} of ${run.max}">${HEART}<span id="hp">${run.hp}</span><small>/${run.max}</small></div><span id="dhp"></span>
    ${f ? `<div class="hp" id="gwrap" aria-label="Guard">${SHIELD}<span id="guard">${f.guard}</span></div>` : ''}<span class="sp"></span>
    ${f ? '<button class="chip" id="undo">Undo</button>' : ''}<button class="chip" id="deck">Deck</button></div>`;
}

// ---------- a fight ----------
function fight() {
  const f = run.fight;
  stage.innerHTML = topBar(f.door, `Floor ${run.floor}`) + `<div class="mid"><div id="hint"></div><div id="row" style="--n:${f.size}">${f.row.map((_, i) => `<div class="slot" data-slot="${i}"></div>`).join('')}</div><div id="info"></div></div>` + hud();
  bindTop();
  $('#undo').onclick = doUndo;
  const row = $('#row');
  row.onclick = (e) => { const s = e.target.closest('.slot'); if (s) tap(+s.dataset.slot, e.detail === 0); };
  row.onpointerover = (e) => { if (e.pointerType === 'mouse') { const s = e.target.closest('.slot'); if (s && !busy) select(+s.dataset.slot); } };
  row.onpointerleave = (e) => { if (e.pointerType === 'mouse' && !busy) select(-1); };
  sync(true);
  if (f.rows === 1 && !undo.length) { $$('.card', row).forEach((el, i) => { el.style.animationDelay = i * 70 + 'ms'; el.classList.add('in'); setTimeout(() => sfx('deal', i), i * 70); }); }
  // a fight can start with a bruise (a foe's trait on arrival); nothing to animate beyond the deal
}
function sync(fresh) { // make the page match the engine exactly
  const f = run.fight; if (!f) return;
  f.row.forEach((c, i) => {
    const slot = $(`.slot[data-slot="${i}"]`); let el = $('.card', slot);
    if (!c) { slot.innerHTML = ''; return; }
    if (!el || +el.dataset.id !== c.id || $$('.card', slot).length > 1) { slot.innerHTML = cardHTML(c, `data-id="${c.id}"`, run); el = $('.card', slot); }
    refresh(el, c);
  });
  $('#hp').textContent = run.hp; $('#guard').textContent = f.guard; $('#gwrap').style.opacity = f.guard ? 1 : 0.45;
  const red = f.pile.filter((c) => c.side === 'red').length;
  $('#pile').innerHTML = `<span class="dot"></span>${red}<span class="dot bl"></span>${f.pile.length - red}`;
  $('#pile').setAttribute('aria-label', `Left in the pile: ${plural(red, 'foe')} and ${plural(f.pile.length - red, 'ally', 'allies')}`);
  $('#undo').disabled = !undo.length;
  tide(); if (fresh) { select(-1); coach(); }
}
function refresh(el, c) {
  const keep = ['sel', 'in'].filter((k) => el.classList.contains(k));
  el.className = klass(c) + ' ' + keep.join(' ');
  const t = +el.style.getPropertyValue('--turns') || 0, want = c.side === 'blue' ? 1 : 0;
  if (t % 2 !== want) el.style.setProperty('--turns', t + 1);
  $('.end.r .num', el).textContent = c.side === 'red' ? c.s : E.fullStrength({ ...c, own: 'you' });
  $('.end.b .pill', el).innerHTML = pill(c, run);
  el.setAttribute('aria-label', label(c));
}

function clearPreview() {
  $$('.badge').forEach((b) => b.remove()); $$('.card.will').forEach((c) => c.classList.remove('will')); $$('.card.sel').forEach((c) => c.classList.remove('sel', 'sure'));
  if ($('#dhp')) $('#dhp').innerHTML = '';
}
function select(i) {
  const f = run.fight; if (!f) return;
  clearPreview(); sel = f.row[i] ? i : -1;
  const info = $('#info');
  if (sel < 0) {
    const n = f.row.filter(Boolean).length;
    info.className = 'idle';
    info.innerHTML = `<span>${f.pile.length ? n === 1 ? 'Play this card.' : `Play ${n - 1} of these ${n}. The one you leave waits, and new cards are dealt around it.` : 'The pile is empty. Play everything that’s left.'}</span>`;
    return;
  }
  const c = f.row[i], p = E.preview(run, i);
  $(`.slot[data-slot="${i}"] .card`).classList.add('sel');
  info.className = ''; info.innerHTML = infoHTML(c, run);
  f.row.forEach((a, j) => {
    const b = p.row[j]; if (!a || !b) return;
    const el = $(`.slot[data-slot="${j}"] .card`);
    const tag = (t, bad) => el.insertAdjacentHTML('beforeend', `<span class="badge${bad ? ' bad' : ''}">${t}</span>`);
    if (a.side !== b.side) { el.classList.add('will'); tag(b.side === 'blue' ? 'Turns' : 'Betrays', b.side === 'red'); }
    else if (a.side === 'red' && a.s !== b.s) tag(`${a.s} → ${b.s}`, b.s > a.s);
    else if (a.side === 'blue' && a.pow !== b.pow) tag(`${b.pow > a.pow ? '+' : '−'}${Math.abs(b.pow - a.pow)}`, b.pow < a.pow);
  });
  const d = p.hp - run.hp, g = p.guard - f.guard, out = [];
  if (p.dead) out.push('<span class="delta bad">Fatal</span>');
  else {
    if (d) out.push(`<span class="delta${d < 0 ? ' bad' : ''}">${d < 0 ? '−' : '+'}${Math.abs(d)}</span>`);
    if (p.carry) out.push(`<span class="delta bad">then −${p.carry}</span>`);
    if (g) out.push(`<span class="delta${g < 0 ? ' bad' : ''}">${g < 0 ? '−' : '+'}${Math.abs(g)} guard</span>`);
  }
  $('#dhp').innerHTML = out.join(' ');
}
function tap(i, keyboard) {
  if (busy) { rush = true; queued = -1; return; }
  const f = run.fight; if (!f || !f.row[i]) return;
  const mouse = !touch.matches && !keyboard;
  const armed = sel === i && $('.card.sel');
  if (!armed || (mouse && E.preview(run, i).dead && !$('.card.sel.sure') && f.row.filter(Boolean).length > 1)) {
    sfx('tap'); select(i); $(`.slot[data-slot="${i}"] .card`)?.classList.add('sure'); return;
  }
  go(i);
}
async function go(i) {
  const f = run.fight, before = JSON.stringify({ ...run, ev: undefined }), coachWas = run.tut;
  busy = true; rush = false; clearPreview(); sel = -1; $('#info').className = 'idle'; $('#info').innerHTML = ''; $('#hint').innerHTML = coachWas ? $('#hint').innerHTML : '';
  const revealed = E.play(run, i), ev = run.ev; run.ev = null;
  const over = run.phase !== 'fight';
  if (revealed || over) undo = []; else undo.push(before);
  keepRun();
  if (!await animate(ev, f)) return; // left the table mid-play; the run is already saved
  busy = false;
  if (over) { await wait(250, true); if ($('#row') === null || !run) return; run.phase === 'dead' ? die() : cleared(); return; }
  sync(); coach();
  const hov = touch.matches ? null : $('#row .slot:hover'); select(hov ? +hov.dataset.slot : -1);
}
function doUndo() {
  if (busy || !undo.length) return;
  sfx('tap'); run = JSON.parse(undo.pop()); keepRun(); sync(true);
}

const wait = (ms, always) => (rush && !always) || calm.matches ? Promise.resolve() : new Promise((r) => setTimeout(r, ms));
function floatAt(el, text, cls = '') {
  const s = el?.closest('.slot'); if (!s) return;
  s.insertAdjacentHTML('beforeend', `<span class="float ${cls}">${text}</span>`);
  const n = s.lastElementChild; setTimeout(() => n.remove(), 850);
}
const again = (el, c) => { if (!el) return; el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
async function animate(ev, f) {
  const find = (id) => $(`#row .card[data-id="${id}"]:not(.out):not(.fall)`);
  const final = (id) => f.row.find((c) => c && c.id === id);
  let hp = +$('#hp').textContent, g = +$('#guard').textContent, chain = 0, dealt = 0, facing = false;
  const gset = (n) => { g = Math.max(0, n); $('#guard').textContent = g; $('#gwrap').style.opacity = g ? 1 : 0.45; again($('#gwrap'), 'pop'); };
  const num = (el, d) => { const n = el && $('.end.r .num', el); if (n) n.textContent = Math.max(0, +n.textContent + d); };
  const here = $('#row');
  for (const e of ev) {
    if ($('#row') !== here) return false;
    const el = e.id ? find(e.id) : null;
    switch (e.t) {
      case 'act': sfx('play'); again(el, 'lunge'); await wait(150); break;
      case 'face': facing = true; sfx('play'); again(el, 'lunge'); await wait(150); break;
      case 'hit': sfx('hit', e.n); again(el, 'hit'); num(el, -e.n); floatAt(el, '−' + e.n); await wait(190); break;
      case 'miss': sfx('miss'); floatAt(el, 'Missed', 'word'); await wait(220); break;
      case 'rise': sfx('gain'); floatAt(el, 'Gets up', 'word'); if (el) $('.end.r .num', el).textContent = 2; await wait(260); break;
      case 'turn': {
        const c = final(e.id) || null;
        if (e.side === 'blue') { sfx('turn', chain++); floatAt(el, 'Turned', 'word good'); } else { sfx('betray'); floatAt(el, 'Betrayed', 'word'); }
        if (el) {
          el.classList.remove('hit'); again(el, 'turning');
          el.classList.toggle('blue', e.side === 'blue'); el.classList.toggle('red', e.side === 'red');
          if (e.side === 'blue') el.classList.remove('grudge');
          el.style.setProperty('--turns', (+el.style.getPropertyValue('--turns') || 0) + 1);
          if (c) { if (c.side === 'red') $('.end.r .num', el).textContent = c.s; $('.end.b .pill', el).innerHTML = pill(c, run.fight ? run : null); }
        }
        await wait(330); break;
      }
      case 'hurt':
        if (e.g) { gset(g - e.g); sfx('block'); }
        if (e.n) { hp = Math.max(0, hp - e.n); $('#hp').textContent = hp; again($('#hp').parentNode, 'pop'); sfx('hurt', e.n); jolt(); tide(hp); live.textContent = `You lose ${e.n}. Health ${hp}.`; }
        if (!facing || e.n) { $('#dhp').innerHTML = e.n ? `<span class="delta bad">−${e.n}</span>` : ''; setTimeout(() => { if (sel < 0 && $('#dhp')) $('#dhp').innerHTML = ''; }, 800); }
        await wait(e.n ? 260 : 130); break;
      case 'guard': gset(g + e.n); sfx('guard'); await wait(170); break;
      case 'break': gset(0); sfx('miss'); await wait(150); break;
      case 'heal': if (e.n) { hp += e.n; $('#hp').textContent = hp; again($('#hp').parentNode, 'pop'); sfx('heal'); tide(hp); await wait(190); } break;
      case 'gain': sfx('gain'); if (el?.classList.contains('red')) num(el, e.n); else if (el && final(e.id)) $('.end.b .pill', el).innerHTML = pill(final(e.id), run.fight ? run : null); floatAt(el, (e.n > 0 ? '+' : '−') + Math.abs(e.n), el?.classList.contains('blue') && e.n > 0 ? 'good' : ''); await wait(150); break;
      case 'leave': if (el) { el.classList.remove('lunge'); el.classList.add(facing ? 'fall' : 'out'); setTimeout(() => el.remove(), 330); } facing = false; await wait(120); break;
      case 'carry': again(el, 'stay'); await wait(230); break;
      case 'deal': {
        const slot = $(`.slot[data-slot="${e.slot}"]`), c = f.row[e.slot] && f.row[e.slot].id === e.id ? f.row[e.slot] : null;
        if (!c) break;
        slot.innerHTML = '';
        // show it as it arrived: later events bring it up to date
        const gains = ev.slice(ev.indexOf(e) + 1).filter((x) => x.id === e.id), up = gains.reduce((a, x) => a + (x.t === 'gain' ? x.n : 0), 0), flip = gains.some((x) => x.t === 'turn');
        const as = flip ? { ...c, side: 'blue', s: 0, pow: 0 } : c.side === 'red' ? { ...c, s: c.s - up } : c;
        slot.innerHTML = cardHTML(as, `data-id="${c.id}"`, run); slot.firstElementChild.classList.add('in'); sfx('deal', dealt++); await wait(95); break;
      }
    }
  }
  await wait(60);
  return $('#row') === here;
}

// ---------- teaching ----------
function coach() {
  const box = $('#hint'), f = run.fight; $$('.slot.lure').forEach((s) => s.classList.remove('lure')); if (!box || !f) return;
  let t = '', lure = -1;
  if (run.tut) {
    const verb = touch.matches ? 'Tap' : 'Click', at = (k, side) => f.row.findIndex((c) => c && c.k === k && c.side === side), n = f.row.filter(Boolean).length;
    if (f.rows === 1) {
      if (n === 4) { t = `Red end up is theirs, blue end up is yours. The Hare hits the card on its right. ${verb} it${touch.matches ? ', then tap again to play it' : ''}.`; lure = at('hare', 'blue'); }
      else if (at('crow', 'blue') >= 0) { t = 'Down to 0, so the Crow turned. It fights for you now. Play it: it hits every foe.'; lure = at('crow', 'blue'); }
      else if (n === 2 && at('stoat', 'blue') >= 0) t = 'That turned the Stoat too. Now choose: play one, and the other waits while three more are dealt around it.';
      else if (at('stoat', 'red') >= 0) t = 'Play a foe and it hits you for what it has left. When one card is left, it waits, and three more are dealt around it.';
      else t = 'Play the cards in any order. When one is left, it waits, and three more are dealt around it.';
    } else if (f.rows === 2) t = n === 4 ? 'Every card gets played in the end, so what matters is the order, and who you leave waiting.' : 'Undo is free until new cards are dealt.';
    else if (f.rows === 3) t = 'Guard soaks up damage until it runs out. When you can’t stop a foe, guard first.';
    else if (f.rows === 4) t = 'Turn as many as you can: you can only recruit foes you turned.';
  } else if (f.boss && f.row.some((c) => c && c.k === f.boss && c.side === 'red') && meta.best < run.floor) t = `${CARDS[f.boss].title} is too strong to face head on. Keep hitting, and leave ${f.boss === 'swan' ? 'her' : 'him'} waiting while you find more hits.`;
  box.innerHTML = t ? `<span>${t}</span>` : '';
  if (lure >= 0) $(`.slot[data-slot="${lure}"]`).classList.add('lure');
}

// ---------- a floor is cleared ----------
function cleared() {
  if (run.tut) meta.taught = true;
  score(); sfx('win'); show();
}
function score() {
  const b = run.stats.best;
  if (b > meta.best) meta.best = b;
  if (run.daily && b > (meta.daily[run.daily] || 0)) meta.daily = { ...Object.fromEntries(Object.entries(meta.daily).slice(-30)), [run.daily]: b };
  keepMeta();
}
const asAlly = (o) => ({ k: o.k, gild: o.gild || 0, side: 'blue', s: 0, pow: 0, own: 'you', grudge: false });

function reward() {
  const r = run.reward;
  if (r.laws) return lawChoice();
  const tut = run.floor === 1 && meta.best <= 1;
  stage.innerHTML = topBar(r.turned ? `You turned ${r.turned}` : 'You got through', `Floor ${run.floor} cleared`) + `<div class="between scroller">
    <p>${r.offers.length ? (tut ? 'Take one with you. Your deck is always ten cards, so someone has to go, and they won’t take it well.' : 'Recruit one of them, gild a card, or rest.') : 'You can only recruit foes you turned, and you turned none this time.'}</p>
    ${r.offers.length ? `<div class="cards">${r.offers.map((o, i) => `<div class="pickwrap">${cardHTML(asAlly(o), `data-o="${i}"`)}<b>${CARDS[o.k].name}${o.gild ? '+' : ''}</b>${o.exile ? '<small>Deserter. Take it back?</small>' : ''}</div>`).join('')}</div>` : ''}
    <div id="info" class="idle">${r.offers.length ? 'Pick a card to see both its ends.' : ''}</div>
    <div class="acts" id="acts"><button class="btn alt" id="gild">Gild a card</button><button class="btn alt" id="rest"${run.hp >= run.max ? ' disabled' : ''}>${run.hp >= run.max ? 'Rest (health full)' : `Rest, heal ${Math.min(E.REST, run.max - run.hp)}`}</button></div></div>` + hud();
  if (!r.offers.length) $('#info').remove();
  bindTop();
  $$('[data-o]').forEach((b) => (b.onclick = () => {
    const i = +b.dataset.o, o = r.offers[i]; sfx('tap');
    $$('[data-o]').forEach((x) => x.classList.toggle('sel', x === b)); tell(asAlly(o));
    $('#recruit')?.remove(); $('#acts').insertAdjacentHTML('afterbegin', `<button class="btn" id="recruit">Recruit the ${CARDS[o.k].name}</button>`);
    $('#recruit').onclick = () => chooseCut(i); $('#recruit').scrollIntoView({ block: 'nearest' });
  }));
  $('#gild').onclick = chooseGild;
  $('#rest').onclick = () => { sfx('heal'); E.rest(run); keepRun(); show(); };
}
function deckPick(h, sub, idle, onPick) {
  sfx('tap');
  stage.innerHTML = topBar(h, `Floor ${run.floor}`) + `<div class="between scroller"><p>${sub}</p><div class="deck">${run.deck.map((c) => cardHTML(c, `data-id="${c.id}"`)).join('')}</div><div id="info" class="idle">${idle}</div><div class="acts" id="acts"><button class="btn ghost" id="back">Back</button></div></div>`;
  bindTop(); $('#back').onclick = () => { sfx('tap'); reward(); };
  $$('.deck .card').forEach((b) => (b.onclick = () => { sfx('tap'); $$('.deck .card').forEach((x) => x.classList.toggle('sel', x === b)); $('#confirm')?.remove(); onPick(run.deck.find((c) => c.id === +b.dataset.id)); $('#confirm')?.scrollIntoView({ block: 'nearest' }); }));
}
const confirmBtn = (t, fn) => { $('#acts').insertAdjacentHTML('beforeend', `<button class="btn" id="confirm">${t}</button>`); $('#confirm').onclick = fn; };
function chooseCut(i) {
  const o = run.reward.offers[i];
  deckPick('Who goes?', `The ${CARDS[o.k].name} needs a place. Whoever you cut defects: you’ll meet them on the next floor, and again with the King on floor ${Math.ceil(run.floor / 9) * 9 === run.floor ? run.floor + 9 : Math.ceil(run.floor / 9) * 9}.`, 'Look at their red ends before you choose.', (c) => {
    const grudge = !run.laws.includes('amnesty'), s = E.fullStrength({ ...c, own: 'them', exile: true, grudge }, run), r = CARDS[c.k].red;
    const info = $('#info'); info.className = '';
    info.innerHTML = `<h3>${nameOf(c)} <small>${CARDS[c.k].title}</small></h3><div class="face bl"><span>You lose: ${blueText(c, null)}</span></div><div class="face"><span>You’ll meet: strength ${s}${grudge ? ', grudge included' : ''}.${r.text ? ' ' + r.text : ''}</span></div>`;
    confirmBtn(`Cut the ${CARDS[c.k].name}`, () => { sfx('betray'); E.recruit(run, i, c.id); keepRun(); show(); });
  });
}
function chooseGild() {
  deckPick('Gild a card', `Its numbers go up by ${E.GILD} at both ends, for good. If you ever cut it, it stays gilded.`, 'Pick a card.', (c) => {
    const up = { ...c, gild: c.gild + 1 }, info = $('#info'); info.className = '';
    info.innerHTML = `<h3>${nameOf(c)} <small>${CARDS[c.k].title}</small></h3><div class="face bl"><span>${CARDS[c.k].blue.text.replaceAll('{n}', `<b>${E.power(c)} → ${E.power(up)}</b>`)}</span></div><div class="face off"><span>Strength ${E.fullStrength(c)} → ${E.fullStrength(up)}</span></div>`;
    confirmBtn(`Gild the ${CARDS[c.k].name}`, () => { sfx('law'); E.gild(run, c.id); keepRun(); show(); });
  });
}
function lawChoice() {
  stage.innerHTML = topBar('Make a law', `Floor ${run.floor} cleared`) + `<div class="between scroller"><p>You beat ${CARDS[E.bossFor(run.floor)].title}, so you get to change a rule for the rest of the run.</p>${run.reward.laws.map((l) => `<button class="law" data-l="${l}"><b>${LAWS[l].name}</b>${LAWS[l].text}</button>`).join('')}</div>` + hud();
  bindTop();
  $$('[data-l]').forEach((b) => (b.onclick = () => { sfx('law'); E.takeLaw(run, b.dataset.l); keepRun(); show(); }));
}
function coronation() {
  tide(1, 1);
  const turned = run.reward.offers.some((o) => o.k === 'lion');
  stage.innerHTML = `<div class="between title scroller end-screen"><h1 style="font-size:clamp(46px,13vw,104px)">Long live you</h1><div class="hero">${cardHTML({ k: 'lion', side: 'blue', s: 0, gild: 0, pow: 0 }, 'id="hero" disabled')}</div>
    <p>${turned ? 'You turned the King himself, with everyone you ever cut looking on.' : 'The King is beaten, and so is everyone you ever cut.'}</p>
    ${statLine()}<nav><button class="btn" id="on">Reign on</button><button class="btn alt" id="share">Copy your result</button></nav><p>The floors below get harder, and there is no last one.</p></div>`;
  sfx('win');
  $('#on').onclick = () => { run.reward.seen = true; meta.crowns++; keepMeta(); keepRun(); sfx('law'); show(); };
  $('#share').onclick = share;
}
const statLine = () => `<div class="stats"><div><b>${run.stats.best}</b>${run.stats.best === 1 ? 'floor' : 'floors'}</div><div><b>${run.stats.turned}</b>turned</div><div><b>${run.stats.faced}</b>faced</div><div><b>${run.stats.cut}</b>cut</div></div>`;

// ---------- the end ----------
async function die() { sfx('lose'); tide(0); score(); keepRun(); stage.style.opacity = 0.35; await wait(900, true); stage.style.opacity = ''; if (run) dead(); }
function dead() {
  tide(0); const k = run.killer || 'stoat', ex = run.fight?.row && run.exiles.some((e) => e.k === k);
  stage.innerHTML = `<div class="between title scroller end-screen"><h1 style="font-size:clamp(46px,12vw,96px)">${run.stats.best >= 9 ? 'The reign is over' : 'The run is over'}</h1>
    <div class="hero">${cardHTML({ k, side: 'red', s: CARDS[k].red.s, gild: 0, pow: 0 }, 'disabled')}</div>
    <p>${CARDS[k].boss ? CARDS[k].title : 'The ' + CARDS[k].name} finished it on floor ${run.floor}.${ex ? ' You cut one of those, remember.' : ''}</p>
    ${statLine()}<div class="heads" style="max-width:300px">${run.deck.map((c) => head(c.k, 'blue')).join('')}</div>
    <nav><button class="btn" id="re">Start again</button><button class="btn alt" id="share">Copy your result</button><button class="btn ghost" id="home">Back to the title</button></nav></div>`;
  $('#re').onclick = () => start({ daily: run.daily }); $('#home').onclick = title; $('#share').onclick = share;
}
async function share() {
  const b = run.stats.best, n = Math.max(9, Math.ceil(b / 9) * 9);
  const t = `Turncoat${run.daily ? `, daily run of ${niceDate(run.daily)}` : ''}: ${plural(b, 'floor')}${b >= 9 ? ', took the crown' : ''}\n${Array.from({ length: n }, (_, i) => (i < b ? '🟦' : '🟥')).join('')}\nhttps://ngtrhieu.github.io/turncoat/`;
  const btn = $('#share');
  try { await navigator.clipboard.writeText(t); btn.textContent = 'Copied'; } catch { btn.textContent = 'Couldn’t copy'; }
}

// ---------- sheets ----------
function openSheet(h, body, bind) {
  const from = document.activeElement;
  sheet.innerHTML = `<div class="paper" role="dialog" aria-modal="true" aria-label="${h}"><header><h2>${h}</h2><button class="chip" id="close">Close</button></header><div class="body">${body}</div></div>`;
  sheet.hidden = false; stage.inert = true; sfx('tap');
  sheet.onclick = (e) => { if (e.target === sheet) closeSheet(); };
  $('#close').onclick = closeSheet; $('#close').focus({ focusVisible: false }); sheet.from = from; bind && bind();
}
function closeSheet() { sheet.hidden = true; sheet.innerHTML = ''; stage.inert = false; sheet.from?.focus?.({ focusVisible: false }); }
function ask(h, p, yes, fn) { openSheet(h, `<p>${p}</p><div class="acts"><button class="btn" id="yes">${yes}</button></div>`, () => { $('#yes').onclick = () => { closeSheet(); fn(); }; }); }

const entry = (k, s) => `<div class="entry">${head(k, 'red', s ?? CARDS[k].red.s)}${head(k, 'blue')}<div class="t"><h3>${CARDS[k].name} <small style="font:500 16px Sans">${CARDS[k].title}</small></h3><div class="face"><span>${CARDS[k].red.text ? `<b>${CARDS[k].red.tag}.</b> ${CARDS[k].red.text}` : 'No tricks.'}</span></div><div class="face bl"><span>${CARDS[k].blue.text.replaceAll('{n}', CARDS[k].blue.n)}</span></div></div></div>`;
function courtSheet() {
  const groups = [['home', 'Your first ten'], ['teeth', 'Teeth'], ['shells', 'Shells'], ['roots', 'Roots'], ['masks', 'Masks'], ['royal', 'Royals']];
  openSheet('The court', groups.map(([h, n]) => `<h3>${n}</h3>${Object.keys(CARDS).filter((k) => CARDS[k].house === h).map((k) => entry(k)).join('')}`).join(''));
}
function helpSheet() {
  openSheet('How to play', `<p><b>One pile.</b> Your ten cards are shuffled together with the floor’s foes. Four are dealt in a row.</p>
    <p><b>Red end up is a foe.</b> Play it and it hits you for its strength. <b>Blue end up is yours.</b> Play it and it does what it says. “Next card on the right” skips empty places, and your cards never hurt each other.</p>
    <p><b>Bring a foe to 0 and it turns.</b> The card spins round and is yours for the rest of the floor.</p>
    <p><b>Leave one.</b> When one card is left, it waits where it is and the gaps around it are filled. Every card gets played in the end, so you choose the order.</p>
    <p><b>After each floor</b> do one thing: recruit a foe you turned, gild a card, or rest. Your deck is always ten, so recruiting means cutting someone.</p>
    <p><b>Whoever you cut defects.</b> They’re on the next floor, red end up, 2 stronger for the grudge. On floor 9 they all come back at once, with the King.</p>
    <p><b>The line across the screen is your health.</b> When it’s red all the way down, the run is over and you start again with the first ten.</p>
    <p>Undo is free until new cards are dealt. You can always look at what’s left in the pile.</p>
    <h3>Signs</h3><div class="keys">${[['L', 'Hits the next card on that side'], ['G', 'Guard, which soaks up damage'], ['H', 'Heals'], ['T', 'Hits the strongest foe'], ['A', 'Hits every foe'], ['B', 'Makes allies stronger'], ['F', 'Turns a foe outright'], ['D', 'Deals another card'], ['M', 'Copies your last card'], ['P', 'Carries through to the next foe'], ['C', 'Counts up: the number already includes it'], ['X', 'For each foe in the row'], ['W', 'Grows when you leave it waiting'], ['V', 'Halves'], ['2', 'Can be played twice'], ['S', 'Works on both sides']].map(([i, t]) => `<span style="font-size:22px;color:var(--bluedeep);display:flex;align-items:center">${ICON[i]}</span><span>${t}</span>`).join('')}</div>
    <h3>Keys</h3><div class="keys"><b>1 to 5</b><span>Choose a card, press again to play it</span><b>U</b><span>Undo</span><b>Esc</b><span>Close</span></div>`);
}
function optionsBody() { return ['sound', 'music'].map((k) => `<button class="toggle" data-t="${k}" aria-pressed="${meta[k]}">${k === 'sound' ? 'Sound effects' : 'Music'}<i></i></button>`).join(''); }
function bindOptions() { $$('[data-t]').forEach((b) => (b.onclick = () => { const k = b.dataset.t; meta[k] = !meta[k]; b.setAttribute('aria-pressed', meta[k]); keepMeta(); configure({ [k]: meta[k] }); sfx('tap'); })); }
function optionsSheet() {
  openSheet('Settings', optionsBody() + `<button class="toggle" id="teach">Show the tutorial on the next new run<i></i></button><p style="margin-top:14px">When your health is low, the music plays its tune upside down.</p>`, () => {
    bindOptions(); const t = $('#teach'); t.setAttribute('aria-pressed', !meta.taught); t.onclick = () => { meta.taught = !meta.taught; t.setAttribute('aria-pressed', !meta.taught); keepMeta(); sfx('tap'); };
  });
}
function menuSheet() {
  openSheet('Menu', optionsBody() + '<div class="acts" style="margin-top:16px"><button class="btn alt" id="m-help">How to play</button><button class="btn alt" id="m-court">The court</button><button class="btn" id="m-quit">Save and leave</button></div>', () => {
    bindOptions(); $('#m-help').onclick = helpSheet; $('#m-court').onclick = courtSheet; $('#m-quit').onclick = () => { closeSheet(); keepRun(); title(); };
  });
}
const lawsSheet = () => openSheet('Your laws', run.laws.map((l) => `<h3>${LAWS[l].name}</h3><p>${LAWS[l].text}</p>`).join(''));
function listSheet(h, intro, cards) {
  const order = cards.slice().sort((a, b) => (a.side < b.side ? 1 : a.side > b.side ? -1 : a.k < b.k ? -1 : 1));
  openSheet(h, `<p>${intro}</p>` + order.map((c) => `<div class="entry" style="grid-template-columns:58px 1fr">${head(c.k, c.side, c.side === 'red' ? c.s : undefined, c.grudge && c.side === 'red' ? 'grudge' : '')}<div class="t">${infoHTML(c, null)}</div></div>`).join(''));
}
const pileSheet = () => { const p = run.fight.pile; listSheet('Left in the pile', p.length ? 'In no particular order.' : 'Nothing. What you see is what’s left.', p); };
const deckSheet = () => listSheet('Your deck', 'Ten cards, always.', run.deck);

addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape') return sheet.hidden ? run?.fight && !busy && select(-1) : closeSheet();
  if (!sheet.hidden || !run?.fight) return;
  const n = +e.key;
  if (n >= 1 && n <= run.fight.size) tap(n - 1, true);
  if (e.key === 'u' || e.key === 'U') doUndo();
});
window.addEventListener('error', (e) => { live.textContent = 'Something went wrong: ' + e.message; });
if (new URLSearchParams(location.search).has('debug')) window.turncoat = { E, meta, get run() { return run; }, set run(r) { run = r; }, show, title, go };
title();
