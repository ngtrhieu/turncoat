// The rules of Turncoat, with no DOM and no hidden randomness.
// A run is one plain JSON object. The only random moments are between floors
// (shuffling, doors, rewards) and they draw from run.rng, so a seed replays exactly.
import { CARDS, STARTER, LAWS, DOORS, BOSS_DOORS } from './cards.js';

export const DECK = 10;
export const MAX_HP = 30;
export const GRUDGE = 2;
export const REST = 7;
export const GILD = 3; // what gilding adds at both ends
const BREATHER = 5; // healed after every floor

// ---------- random ----------
export function rand(run) {
  let t = (run.rng = (run.rng + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (run, a) => a[Math.floor(rand(run) * a.length)];
function shuffle(run, a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand(run) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function hashSeed(str) {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h | 0;
}

// ---------- cards ----------
function make(run, k, own, gild = 0) {
  return { id: ++run.ids, k, own, gild, grudge: false, side: own === 'you' ? 'blue' : 'red', s: 0, pow: 0, ward: 0, used: false };
}
export const isBoss = (c) => !!CARDS[c.k].boss;
export function fullStrength(c, run) {
  let s = CARDS[c.k].red.s + c.gild * GILD + (c.grudge ? GRUDGE : 0);
  if (c.own === 'them' && run && !c.exile) s += toughness(run.floor, isBoss(c));
  return s;
}
// How much harder foes get with depth.
export function toughness(f, boss) {
  const lap = Math.floor((f - 1) / 9), act = Math.min(2, Math.floor((f - 1) / 3));
  return boss ? lap * 12 : act + lap * 3;
}
function arm(c, run) { // put the red end up
  c.side = 'red'; c.s = fullStrength(c, run); c.pow = 0; c.used = false;
  c.ward = c.k === 'hawk' || c.k === 'cat' ? 1 : 0;
}
const has = (run, law) => run.laws.includes(law);

// The number on a card's blue end right now.
export function power(c, run, slot) {
  const b = CARDS[c.k].blue;
  let n = b.n + c.gild * GILD + c.pow;
  const f = run && run.fight;
  if (f) {
    if (has(run, 'precedence') && f.allies === 0) n += 2;
    if (c.k === 'rooster') n += 2 * f.played;
    if (c.k === 'mouse') n += f.turned.length;
  }
  return Math.max(0, n);
}

// ---------- a new run ----------
export function newRun(seed, opts = {}) {
  const run = {
    v: 1, seed, rng: seed | 0, ids: 0, daily: opts.daily || null, tut: !!opts.tut,
    floor: 1, hp: MAX_HP, max: MAX_HP, laws: [], deck: [], exiles: [], returning: [],
    phase: 'doors', doors: [], fight: null, reward: null,
    stats: { turned: 0, faced: 0, hurt: 0, cut: 0, best: 0 }, log: [],
  };
  run.deck = STARTER.map((k) => make(run, k, 'you'));
  if (run.tut) { enter(run, tutorialDoor()); } else makeDoors(run);
  return run;
}
const tutorialDoor = () => ({ name: 'The Front Gate', houses: ['home'], foes: ['crow', 'stoat', 'mouse', 'tortoise', 'stoat', 'rooster'], tut: true });

export function bossFor(f) { return f % 3 ? null : ['fox', 'swan', 'lion'][(f / 3 - 1) % 3]; }
export function foeCount(f) { return Math.min(7 + Math.floor((f - 1) / 2), 14); }

function roster(run, houses, n) {
  const f = run.floor, out = [];
  const weight = (t) => (t === 1 ? Math.max(1, 6 - f) : t === 2 ? (f < 2 ? 0.4 : 3) : f < 3 ? 0 : Math.min(3, f / 3));
  const pool = Object.keys(CARDS).filter((k) => houses.includes(CARDS[k].house));
  for (let i = 0; i < n; i++) {
    const room = (cap) => pool.filter((k) => weight(CARDS[k].tier) && out.filter((o) => o === k).length < cap);
    const open = [2, 3, 4, 99].map(room).find((a) => a.length);
    const w = open.map((k) => weight(CARDS[k].tier));
    let r = rand(run) * w.reduce((a, b) => a + b, 0), j = 0;
    while (j < open.length - 1 && (r -= w[j]) > 0) j++;
    out.push(open[j]);
  }
  return out.sort();
}
function makeDoors(run) {
  const boss = bossFor(run.floor), n = foeCount(run.floor);
  const hs = ['masks', 'roots', 'shells', 'teeth'];
  const door = (a, b) => {
    const houses = [a, b].sort();
    return { name: DOORS[houses.join('+')], houses: [...new Set(houses)], foes: roster(run, houses, n) };
  };
  if (boss) {
    const reunion = boss === 'lion';
    const d = door(...shuffle(run, hs.slice()).slice(0, 2));
    d.name = BOSS_DOORS[boss];
    if (reunion) d.foes = d.foes.slice(0, Math.max(3, n - run.exiles.length));
    else d.foes = d.foes.slice(0, n - 2);
    d.foes.unshift(boss); d.boss = boss; d.reunion = reunion;
    run.doors = [d];
  } else {
    const a = shuffle(run, hs.slice());
    run.doors = [door(a[0], a[1]), door(a[2], rand(run) < 0.3 ? a[2] : a[3])];
  }
  // Deserters follow you through whichever door you take.
  run.returning = (boss === 'lion' ? run.exiles : run.exiles.filter((c) => c.since === run.floor - 1)).map((c) => ({ ...c }));
  run.phase = 'doors';
}

export function chooseDoor(run, i) { enter(run, run.doors[i]); return run; }

function enter(run, door) {
  const blues = run.deck.map((c) => ({ ...c, side: 'blue', s: 0, pow: 0, used: false, ward: 0 }));
  const reds = door.foes.map((k) => make(run, k, 'them'));
  for (const x of run.returning) {
    const c = make(run, x.k, 'them', x.gild);
    c.grudge = !has(run, 'amnesty'); c.exile = true; reds.push(c);
  }
  reds.forEach((c) => arm(c, run));
  const boss = reds.find(isBoss);
  let pile;
  if (door.tut) {
    const take = (a, k) => a.splice(a.findIndex((c) => c.k === k), 1)[0];
    pile = ['hare', '!crow', 'hound', '!stoat', 'hedgehog', '!mouse', 'goose', 'hare', '!tortoise', 'hound', '!stoat', 'mole', 'hare', '!rooster', 'hound', 'hedgehog']
      .map((k) => (k[0] === '!' ? take(reds, k.slice(1)) : take(blues, k)));
  } else {
    // Shuffle until no side shows up more than three times in a row: fair, not flat.
    const streak = (p) => p.reduce((m, c, i) => { m.n = i && p[i - 1].side === c.side ? m.n + 1 : 1; m.max = Math.max(m.max, m.n); return m; }, { n: 0, max: 0 }).max;
    for (let t = 0; t < 40; t++) {
      pile = shuffle(run, [...blues, ...reds.filter((c) => c !== boss)]);
      if (streak(pile) <= 3) break;
    }
    if (boss) pile.splice(Math.floor(pile.length * (0.4 + rand(run) * 0.15)), 0, boss);
  }
  const size = has(run, 'table') ? 5 : 4;
  run.fight = {
    door: door.name, boss: boss ? boss.k : null, size, pile, row: Array(size).fill(null),
    guard: has(run, 'moat') ? 6 : 0, played: 0, allies: 0, turned: [], last: null, rows: 0, hurt: 0,
  };
  run.phase = 'fight';
  run.ev = [];
  deal(run);
}

// ---------- the row ----------
const next = (f, slot, d) => { for (let i = slot + d; i >= 0 && i < f.size; i += d) if (f.row[i]) return i; return -1; };
export const neighbour = (run, slot, d) => next(run.fight, slot, d);
const cardsIn = (f) => f.row.filter(Boolean);
const foesIn = (f) => f.row.filter((c) => c && c.side === 'red');
const emit = (run, t, o = {}) => { if (run.ev) run.ev.push({ t, ...o }); };

function hurt(run, n, pierce, from) {
  if (n <= 0) return;
  const f = run.fight, g = pierce ? 0 : Math.min(f.guard, n);
  f.guard -= g; run.hp -= n - g; run.stats.hurt += n - g; f.hurt += n - g;
  emit(run, 'hurt', { n: n - g, g, from: from.id });
  if (run.hp <= 0) { run.hp = 0; run.killer = from.k; }
}
function guard(run, n) { if (n > 0) { run.fight.guard += n; emit(run, 'guard', { n }); } }
function heal(run, n) {
  const h = Math.min(n, run.max - run.hp);
  if (h > 0) run.hp += h;
  emit(run, 'heal', { n: Math.max(0, h) });
}
function gain(run, c, n) { // a foe gets stronger or an ally's number goes up
  if (!c) return;
  if (c.side === 'red') c.s = Math.max(0, c.s + n); else c.pow += n;
  emit(run, 'gain', { id: c.id, n });
}
function turnBlue(run, c, bonus = 0) {
  c.side = 'blue'; c.s = 0; c.pow = bonus + (has(run, 'zeal') ? 2 : 0); c.used = false; c.ward = 0;
  run.fight.turned.push({ id: c.id, k: c.k, own: c.own, gild: c.gild, exile: !!c.exile });
  run.stats.turned++;
  emit(run, 'turn', { id: c.id, side: 'blue' });
  if (has(run, 'welcome')) heal(run, 1);
}
function turnRed(run, c) { arm(c, run); emit(run, 'turn', { id: c.id, side: 'red' }); }

// Hit one card. Returns { did, over }: strength taken, and what was left over.
function hit(run, slot, n, dir, bonus) {
  const f = run.fight, c = f.row[slot];
  if (!c || c.side !== 'red') return { did: 0, over: n };
  if (dir === -1 && has(run, 'left')) n++;
  if (dir === 1 && has(run, 'right')) n++;
  if (n <= 0) return { did: 0, over: 0 };
  if (c.k === 'hawk' && c.ward) { c.ward = 0; emit(run, 'miss', { id: c.id }); return { did: 0, over: 0 }; }
  if (c.k === 'tortoise') n = Math.max(0, n - 1);
  const did = Math.min(c.s, n), over = n - did;
  c.s -= did;
  emit(run, 'hit', { id: c.id, n: did });
  if (c.k === 'porcupine') hurt(run, 1, false, c);
  if (c.s <= (has(run, 'mercy') ? 1 : 0)) {
    if (c.k === 'cat' && c.ward) { c.ward = 0; c.s = 2; emit(run, 'rise', { id: c.id }); return { did, over: 0 }; }
    turnBlue(run, c, bonus);
    if (over > 0 && has(run, 'spoils')) guard(run, over);
  }
  return { did, over };
}

// What each blue end does. `at` is the slot it is played from, `n` its number.
const ACT = {
  hare: (r, at, n) => hit(r, next(r.fight, at, 1), n, 1),
  hound: (r, at, n) => hit(r, next(r.fight, at, -1), n, -1),
  hedgehog: (r, at, n) => guard(r, n),
  goose: (r, at, n) => both(r, at, n),
  mole: (r, at, n) => heal(r, n),
  stoat: (r, at, n) => ACT.hound(r, at, n),
  boar: (r, at, n) => ACT.hare(r, at, n),
  wolf: (r, at, n) => both(r, at, n),
  ram: (r, at, n) => {
    for (let i = next(r.fight, at, 1); i >= 0 && n > 0; i = next(r.fight, i, 1)) {
      if (r.fight.row[i].side !== 'red') continue;
      const c = r.fight.row[i], h = hit(r, i, n, 1);
      if (c.side === 'red') break;
      n = h.over;
    }
  },
  rooster: (r, at, n) => ACT.hound(r, at, n),
  hawk: (r, at, n) => { const i = strongest(r.fight); if (i >= 0) hit(r, i, n, 0); },
  tortoise: (r, at, n) => guard(r, n),
  badger: (r, at, n) => { guard(r, n); hit(r, next(r.fight, at, 1), r.fight.guard, 1); },
  porcupine: (r, at, n) => { ACT.hound(r, at, n); guard(r, n); },
  ox: (r, at, n) => guard(r, n * foesIn(r.fight).length),
  toad: (r, at, n) => { const c = r.fight.row[next(r.fight, at, 1)]; guard(r, n + (c && c.side === 'red' ? c.s : 0)); },
  doe: (r, at, n) => heal(r, n),
  bat: (r, at, n) => { const h = hit(r, next(r.fight, at, -1), n, -1); if (h.did) heal(r, h.did); },
  bear: (r, at, n) => ACT.hare(r, at, n),
  snake: (r, at, n) => {
    const i = next(r.fight, at, 1), c = r.fight.row[i];
    if (c && c.side === 'red') {
      const half = Math.floor(c.s / 2);
      if (half) { c.s -= half; emit(r, 'hit', { id: c.id, n: half }); }
      hit(r, i, n, 1);
    }
  },
  mouse: (r, at, n) => ACT.hare(r, at, n),
  magpie: (r, at, n) => {
    const c = r.fight.row[next(r.fight, at, 1)];
    if (c && c.side === 'red' && c.s <= n) turnBlue(r, c);
  },
  owl: (r, at, n) => { for (const c of cardsIn(r.fight)) if (c.side === 'blue') gain(r, c, n); r.fight.extra = true; },
  parrot: (r, at, n) => { const l = r.fight.last; if (l) ACT[l.k](r, at, l.n + n); },
  goat: (r, at, n) => { for (const d of [-1, 1]) { const c = r.fight.row[next(r.fight, at, d)]; if (c && c.side === 'blue') gain(r, c, n); } },
  crow: (r, at, n) => { for (let i = 0; i < r.fight.size; i++) hit(r, i, n, 0); },
  cat: (r, at, n) => ACT.hare(r, at, n),
  fox: (r, at, n) => both(r, at, n, 2),
  swan: (r, at, n) => { heal(r, n); for (const c of cardsIn(r.fight)) if (c.side === 'blue') gain(r, c, n); },
  lion: (r, at, n) => ACT.crow(r, at, n),
};
function both(r, at, n, bonus) { // aim first, so turning one side never changes the other
  const a = next(r.fight, at, -1), b = next(r.fight, at, 1);
  hit(r, a, n, -1, bonus); hit(r, b, n, 1, bonus);
}
function strongest(f) { // leftmost on ties
  let best = -1;
  f.row.forEach((c, i) => { if (c && c.side === 'red' && (best < 0 || c.s > f.row[best].s)) best = i; });
  return best;
}

// Play the card in a slot. Stops before new cards are dealt, so it can be previewed without peeking.
export function act(run, slot) {
  const f = run.fight, c = f.row[slot];
  if (!c || run.hp <= 0) return;
  const beside = () => [next(f, slot, -1), next(f, slot, 1)].map((i) => f.row[i]).filter(Boolean);
  if (c.side === 'red') {
    emit(run, 'face', { id: c.id, n: c.s });
    f.row[slot] = null;
    hurt(run, c.s, c.k === 'ram', c);
    run.stats.faced++;
    if (run.hp > 0) {
      if (c.k === 'toad' && f.guard) { f.guard = 0; emit(run, 'break'); }
      if (c.k === 'snake') beside().filter((x) => x.side === 'blue').forEach((x) => gain(run, x, -2));
      if (c.k === 'goat') beside().filter((x) => x.side === 'red').forEach((x) => gain(run, x, 2));
      if (c.k === 'crow') foesIn(f).forEach((x) => gain(run, x, 1));
      if (c.k === 'magpie') { const v = beside().reverse().find((x) => x.side === 'blue'); if (v) turnRed(run, v); }
    }
    emit(run, 'leave', { id: c.id });
  } else {
    const n = power(c, run);
    const stays = c.k === 'cat' && !c.used;
    emit(run, 'act', { id: c.id, n });
    f.row[slot] = null;
    f.extra = false;
    ACT[c.k](run, slot, n);
    f.allies++;
    if (c.k !== 'parrot') f.last = { k: c.k, n };
    if (stays) { f.row[slot] = c; c.used = true; } else emit(run, 'leave', { id: c.id });
  }
  f.played++;
  if (run.hp > 0) for (let i = 0; i < f.size; i++) {
    const x = f.row[i];
    if (!x || x.side !== 'red') continue;
    if (x.k === 'rooster') gain(run, x, 1);
    if (x.k === 'doe') for (const d of [-1, 1]) { const y = f.row[next(f, i, d)]; if (y && y.side === 'red') gain(run, y, 1); }
  }
  if (run.hp <= 0) run.hp = 0;
}

function arrive(run, c, slot) {
  const f = run.fight;
  if (c.side !== 'red') return;
  const others = foesIn(f).filter((x) => x !== c);
  if (c.k === 'mouse' && others.length) gain(run, c, others.length);
  if (c.k === 'parrot') { const m = Math.max(0, ...others.map((x) => (isBoss(x) ? 0 : x.s))); if (m > c.s) gain(run, c, m - c.s); }
  if (c.k === 'wolf') for (const d of [-1, 1]) { const y = f.row[next(f, slot, d)]; if (y && y.side === 'red') gain(run, y, 1); }
}
const CARRY_HURT = { badger: 2, bat: 1, fox: 2, swan: 3, lion: 3 };
function deal(run) {
  const f = run.fight, fresh = [], held = cardsIn(f)[0], at = f.row.indexOf(held);
  f.rows++; f.played = 0; f.allies = 0;
  if (held) {
    emit(run, 'carry', { id: held.id });
    if (held.side === 'blue') {
      if (held.k === 'bear') gain(run, held, 4);
      if (has(run, 'patience')) gain(run, held, 3);
    } else {
      if (held.k === 'bear') gain(run, held, 4);
      if (held.k === 'bat') gain(run, held, 1);
      if (held.k === 'lion' && f.guard) { f.guard = 0; emit(run, 'break'); }
      hurt(run, CARRY_HURT[held.k] || 0, false, held);
    }
    if (run.hp <= 0) { run.hp = 0; return; }
  }
  for (let i = 0; i < f.size; i++) if (!f.row[i] && f.pile.length) { f.row[i] = f.pile.shift(); fresh.push(i); emit(run, 'deal', { id: f.row[i].id, slot: i }); }
  for (const i of fresh) arrive(run, f.row[i], i);
  if (held && held.side === 'red') {
    const L = f.row[next(f, at, -1)], R = f.row[next(f, at, 1)];
    if (held.k === 'owl' || held.k === 'swan') for (const c of held.k === 'owl' ? foesIn(f) : [L, R]) if (c && c !== held && c.side === 'red') gain(run, c, 1);
    if (held.k === 'fox') { const v = [R, L].find((c) => c && c.side === 'blue'); if (v) turnRed(run, v); }
  }
}

// After a card: draw what's owed, refill the row, or end the floor.
export function settle(run) {
  const f = run.fight;
  if (run.hp <= 0) { run.phase = 'dead'; return false; }
  let revealed = false;
  if (f.extra) {
    f.extra = false;
    const i = f.row.indexOf(null);
    if (i >= 0 && f.pile.length) { f.row[i] = f.pile.shift(); emit(run, 'deal', { id: f.row[i].id, slot: i }); arrive(run, f.row[i], i); revealed = true; }
  }
  if (cardsIn(f).length <= 1 && f.pile.length) { deal(run); revealed = true; }
  if (run.hp <= 0) { run.phase = 'dead'; return true; }
  if (!cardsIn(f).length) endFloor(run);
  return revealed;
}
export function play(run, slot) { run.ev = []; act(run, slot); return settle(run); }

// What would this card do? { hp, guard, cards: {id: {s, side, pow}}, dead }
export function preview(run, slot) {
  const r = structuredClone({ ...run, log: [], ev: [] });
  act(r, slot);
  const left = cardsIn(r.fight), out = { ev: r.ev, hp: r.hp, guard: r.fight.guard, row: r.fight.row, carried: null, carry: 0 };
  if (left.length === 1 && r.fight.pile.length && !r.fight.extra && r.hp > 0) { // this play would leave one card waiting
    const c = left[0]; out.carried = c.id;
    if (c.side === 'red') out.carry = Math.max(0, (CARRY_HURT[c.k] || 0) - (c.k === 'lion' ? 0 : r.fight.guard));
  }
  out.dead = r.hp - out.carry <= 0;
  return out;
}

// ---------- between floors ----------
function endFloor(run) {
  const f = run.fight, boss = bossFor(run.floor);
  const seen = new Set(), mine = f.turned.filter((c) => c.own === 'them').reverse();
  mine.sort((a, b) => CARDS[b.k].tier - CARDS[a.k].tier);
  const royal = mine.filter((c) => CARDS[c.k].boss), rest = shuffle(run, mine.filter((c) => !CARDS[c.k].boss));
  const offers = [];
  for (const c of [...royal, ...rest]) {
    if (seen.has(c.k) || offers.length === 3) continue;
    seen.add(c.k); offers.push({ k: c.k, gild: c.gild, exile: c.exile });
  }
  run.hp = Math.min(run.max, run.hp + BREATHER);
  run.stats.best = run.floor;
  run.reward = { offers, turned: f.turned.length, hurt: f.hurt, laws: null, crowned: run.floor === 9 };
  if (boss) run.reward.laws = shuffle(run, Object.keys(LAWS).filter((l) => !run.laws.includes(l))).slice(0, 3);
  if (run.reward.laws && !run.reward.laws.length) run.reward.laws = null;
  run.fight = null;
  run.phase = 'reward';
}
export function takeLaw(run, law) {
  run.laws.push(law); run.reward.laws = null;
  if (law === 'feast') { run.max += 10; run.hp += 10; }
}
export function recruit(run, offer, cutId) {
  const o = run.reward.offers[offer], i = run.deck.findIndex((c) => c.id === cutId), old = run.deck[i];
  run.deck[i] = make(run, o.k, 'you', o.gild);
  if (o.exile) { const x = run.exiles.findIndex((e) => e.k === o.k); if (x >= 0) run.exiles.splice(x, 1); } // forgiven
  run.exiles.push({ k: old.k, gild: old.gild, since: run.floor });
  run.stats.cut++;
  descend(run);
}
export function gild(run, id) { run.deck.find((c) => c.id === id).gild++; descend(run); }
export function rest(run) { run.hp = Math.min(run.max, run.hp + REST); descend(run); }
function descend(run) { run.reward = null; run.floor++; run.tut = false; makeDoors(run); }
