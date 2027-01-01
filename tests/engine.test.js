import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import { CARDS, STARTER, LAWS, DOORS } from '../js/cards.js';
import { playRun } from '../tools/bot.mjs';

// Build a fight by hand: '!stoat' is a foe, 'hare' an ally, null an empty slot.
function table(row, { pile = [], laws = [], hp = 30, guard = 0 } = {}) {
  const run = E.newRun(1); let id = 1000;
  const mk = (x) => {
    if (!x) return null;
    const red = x[0] === '!', [k, s] = x.replace('!', '').split(':');
    return { id: ++id, k, own: red ? 'them' : 'you', gild: 0, grudge: false, side: red ? 'red' : 'blue', s: red ? (s ? +s : CARDS[k].red.s) : 0, pow: 0, used: false, ward: red && (k === 'hawk' || k === 'cat') ? 1 : 0 };
  };
  run.hp = hp; run.laws = laws; run.phase = 'fight';
  run.fight = { door: 't', boss: null, size: row.length, row: row.map(mk), pile: pile.map(mk), guard, played: 0, allies: 0, turned: [], last: null, rows: 1, hurt: 0 };
  return run;
}
const look = (r) => r.fight.row.map((c) => (c ? (c.side === 'red' ? `!${c.k}:${c.s}` : c.k) : null));

test('hits land on the next card that way, skipping gaps', () => {
  const r = table(['hare', null, '!boar:9', '!stoat:4']);
  E.act(r, 0);
  assert.deepEqual(look(r), [null, null, '!boar:5', '!stoat:4']);
});
test('a foe at 0 turns and can be played at once', () => {
  const r = table(['hare', '!stoat:4', '!crow:2', null]);
  E.act(r, 0); assert.deepEqual(look(r), [null, 'stoat', '!crow:2', null]);
  assert.equal(r.fight.turned.length, 1);
  E.act(r, 1); assert.deepEqual(look(r), [null, null, '!crow:2', null]); // stoat hits left: nobody there
});
test('both sides are aimed before either turns', () => {
  const r = table(['!mole:1', 'goose', '!mole:1']);
  E.act(r, 1); assert.deepEqual(look(r), ['mole', null, 'mole']);
});
test('allies are never hit', () => { const r = table(['hare', 'hound']); E.act(r, 0); assert.deepEqual(look(r), [null, 'hound']); });
test('guard is spent before health, and the ram ignores it', () => {
  let r = table(['!stoat:4'], { guard: 3 }); E.act(r, 0); assert.equal(r.hp, 29); assert.equal(r.fight.guard, 0);
  r = table(['!ram:5'], { guard: 9 }); E.act(r, 0); assert.equal(r.hp, 25); assert.equal(r.fight.guard, 9);
});
test('the last card waits in its own slot while the rest is dealt', () => {
  const r = table([null, 'hare', '!ox:8', null], { pile: ['hound', 'hound', 'hound', 'mole'] });
  E.play(r, 1);
  assert.deepEqual(look(r), ['hound', 'hound', '!ox:4'.replace('4', String(8 - CARDS.hare.blue.n)), 'hound']);
  assert.equal(r.fight.pile.length, 1);
});
test('carrying costs what it says: bear grows, badger hits, king breaks guard', () => {
  let r = table(['mole', '!bear:4'], { pile: ['mole'] }); E.play(r, 0); assert.equal(r.fight.row[1].s, 8);
  r = table(['mole', '!badger:5'], { pile: ['mole'], hp: 20 }); E.play(r, 0); assert.equal(r.hp, 20 + CARDS.mole.blue.n - 2);
  r = table(['mole', '!lion:26'], { pile: ['mole'], guard: 50, hp: 20 }); E.play(r, 0); assert.equal(r.fight.guard, 0); assert.equal(r.hp, 20 + CARDS.mole.blue.n - 3);
});
test('red ends: hawk dodges, tortoise shrugs, cat gets up, magpie steals', () => {
  let r = table(['hare', '!hawk:4', 'hound']); E.act(r, 0); assert.equal(r.fight.row[1].s, 4); E.act(r, 2); assert.equal(r.fight.row[1].side, 'blue');
  r = table(['hare', '!tortoise:9']); E.act(r, 0); assert.equal(r.fight.row[1].s, 9 - CARDS.hare.blue.n + 1);
  r = table(['hare', '!cat:3']); E.act(r, 0); assert.equal(r.fight.row[1].s, 2);
  r = table(['hare', '!magpie:3', 'hound']); E.act(r, 1); assert.deepEqual(look(r), ['hare', null, '!hound:3']);
});
test('blue ends: ram carries through, parrot copies, cat plays twice, owl deals', () => {
  let r = table(['ram', '!mole:1', '!boar:20']); E.act(r, 0); assert.deepEqual(look(r), [null, 'mole', `!boar:${20 - CARDS.ram.blue.n + 1}`]);
  r = table(['hare', 'parrot', '!boar:30']); E.act(r, 0); E.act(r, 1); assert.equal(r.fight.row[2].s, 30 - CARDS.hare.blue.n - CARDS.parrot.blue.n);
  r = table(['cat', '!boar:30']); E.act(r, 0); E.act(r, 0); assert.deepEqual(look(r), [null, `!boar:${30 - 2 * CARDS.cat.blue.n}`]);
  r = table(['owl', 'hare', 'hound', 'mole'], { pile: ['goose', 'mole'] }); E.play(r, 0); assert.deepEqual(look(r), ['goose', 'hare', 'hound', 'mole']);
});
test('preview never changes the run and agrees with the play', () => {
  const r = E.newRun(42); E.chooseDoor(r, 0);
  for (let i = 0; i < 40 && r.phase === 'fight'; i++) {
    const slot = r.fight.row.findIndex(Boolean), snap = JSON.stringify({ ...r, ev: 0 }), p = E.preview(r, slot);
    assert.equal(JSON.stringify({ ...r, ev: 0 }), snap);
    const c = structuredClone(r); c.ev = []; E.act(c, slot); assert.equal(c.hp, p.hp);
    const revealed = E.play(r, slot);
    if (!revealed && r.phase === 'fight') assert.equal(r.hp, p.hp);
    else if (r.phase === 'fight' && p.carried) assert.equal(r.hp, Math.max(0, p.hp - p.carry), 'carry cost was shown');
  }
});
test('whoever you cut is on the next floor with a grudge, and again on floor 9', () => {
  const r = E.newRun(7); r.phase = 'reward'; r.reward = { offers: [{ k: 'wolf', gild: 0 }], laws: null };
  E.recruit(r, 0, r.deck[0].id);
  assert.equal(r.deck.length, 10); assert.equal(r.floor, 2); assert.deepEqual(r.returning.map((c) => c.k), ['hare']);
  E.chooseDoor(r, 0);
  const all = [...r.fight.pile, ...r.fight.row.filter(Boolean)], x = all.find((c) => c.exile);
  assert.equal(x.k, 'hare'); assert.ok(x.grudge);
  r.phase = 'reward'; r.reward = { offers: [], laws: null }; E.rest(r); assert.equal(r.returning.length, 0);
  r.floor = 8; E.rest(r); assert.deepEqual(r.returning.map((c) => c.k), ['hare']); assert.equal(r.doors[0].boss, 'lion');
});
test('taking a deserter back clears their name', () => {
  const r = E.newRun(7); r.exiles = [{ k: 'hare', gild: 0, since: 1 }]; r.reward = { offers: [{ k: 'hare', gild: 0, exile: true }], laws: null };
  E.recruit(r, 0, r.deck[9].id); assert.deepEqual(r.exiles.map((c) => c.k), ['mole']);
});
test('a seed replays exactly', () => { assert.deepEqual(playRun(99).stats, playRun(99).stats); });
test('200 random runs: all end, nothing goes out of range', () => {
  for (let i = 0; i < 200; i++) {
    const r = playRun(i, { smart: false }); assert.equal(r.phase, 'dead'); assert.equal(r.hp, 0); assert.equal(r.deck.length, 10); assert.ok(CARDS[r.killer]);
  }
});
test('every card and law is written up, and every door has a name', () => {
  for (const [k, c] of Object.entries(CARDS)) { assert.ok(c.blue.text && c.blue.icons.length && c.red.s > 0 && c.title, k); if (c.red.text) assert.ok(c.red.tag, k); }
  assert.equal(STARTER.length, 10); for (const l of Object.values(LAWS)) assert.ok(l.name && l.text);
  const h = ['masks', 'roots', 'shells', 'teeth']; for (const a of h) for (const b of h) assert.ok(DOORS[[a, b].sort().join('+')]);
});
