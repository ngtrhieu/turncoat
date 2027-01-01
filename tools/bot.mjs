// A decent, not brilliant, player: it solves each row exactly and can't see what comes next.
import * as E from '../js/engine.js';
import { CARDS } from '../js/cards.js';
const clone = (o) => structuredClone(o);
function score(r) {
  if (r.hp <= 0) return -1e4;
  let v = r.hp * 1 + Math.min(r.fight.guard, 12) * 0.6 + r.fight.turned.length * 1.2;
  for (const c of r.fight.row) if (c) {
    if (c.side === 'red') v -= c.s * (E.isBoss(c) ? 0.9 : 0.75) + (E.isBoss(c) ? 3 : 0) + ({ bear: 2, badger: 1.5, bat: 1 }[c.k] || 0);
    else v += 1.5 + E.power(c, r) * 0.3;
  }
  return v;
}
export function bestMove(run) {
  const end = (r) => r.hp <= 0 || r.fight.row.filter(Boolean).length <= (r.fight.pile.length ? 1 : 0) || r.fight.extra;
  let best = [-Infinity, 0], budget = 900;
  const base = clone({ ...run, log: [], ev: null, deck: [], exiles: [] });
  base.fight.pile = base.fight.pile.slice(0, 1); // never look at the pile, only whether there is one
  (function go(r, first) {
    r.fight.row.forEach((c, i) => {
      if (!c || budget-- < 0) return;
      const n = clone(r); E.act(n, i);
      const f = first ?? i;
      if (end(n)) { const s = score(n); if (s > best[0]) best = [s, f]; } else go(n, f);
    });
  })(base, null);
  return best[1];
}
const VALUE = { hare: 1, hound: 1, hedgehog: 1.2, goose: 1.3, mole: 1, stoat: 2.4, boar: 3.5, wolf: 4, ram: 3.6, rooster: 3, hawk: 3.4, tortoise: 2.6, badger: 3.3, porcupine: 3, ox: 3, toad: 2.5, doe: 2.6, bat: 3.2, bear: 3.2, snake: 3, mouse: 2.4, magpie: 4, owl: 2.8, parrot: 2.6, goat: 1.8, crow: 3, cat: 3.5, fox: 7, swan: 5, lion: 9 };
export function playRun(seed, { smart = true, maxFloor = 30, onFloor, plan = 'mixed' } = {}) {
  const run = E.newRun(seed); let rnd = seed;
  const R = () => ((rnd = Math.imul(rnd ^ (rnd >>> 13), 1274126177) + 7 | 0) >>> 0) / 4294967296;
  while (run.phase !== 'dead' && run.floor <= maxFloor) {
    if (run.phase === 'doors') E.chooseDoor(run, Math.floor(R() * run.doors.length));
    else if (run.phase === 'fight') {
      const open = run.fight.row.map((c, i) => c ? i : -1).filter((i) => i >= 0);
      E.play(run, smart ? bestMove(run) : open[Math.floor(R() * open.length)]); run.ev = null;
    } else {
      onFloor && onFloor(run);
      if (run.reward.laws) E.takeLaw(run, run.reward.laws[0]);
      const v = (c) => (VALUE[c.k] || 1) + c.gild * 1.5;
      const worst = run.deck.slice().sort((a, b) => v(a) - v(b))[0];
      const offers = run.reward.offers.map((o, i) => [v(o) - v(worst), i]).sort((a, b) => b[0] - a[0]);
      const best = run.deck.slice().sort((a, b) => v(b) - v(a))[0].id;
      if (plan === 'gild') E.gild(run, best);
      else if (plan === 'rest') E.rest(run);
      else if (plan === 'recruit' && offers.length) E.recruit(run, offers[0][1], worst.id);
      else if (!smart && offers.length) E.recruit(run, 0, run.deck[Math.floor(R() * 10)].id);
      else if (run.hp < run.max * 0.4) E.rest(run);
      else if (offers.length && offers[0][0] > 0.8) E.recruit(run, offers[0][1], worst.id);
      else E.gild(run, best);
    }
  }
  return run;
}
