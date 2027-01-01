// node tools/cardstats.mjs [runs] : is any recruit useless or unbeatable?
// Gives the bot one copy of a card in place of a starter and measures how much further it gets.
import * as E from '../js/engine.js';
import { CARDS } from '../js/cards.js';
import { bestMove } from './bot.mjs';
const N = +process.argv[2] || 60;
function gauntlet(k, seed) { // fixed deck, no rewards: pure card quality
  const run = E.newRun(seed);
  const swap = { hare: 0, hound: 3 };
  if (k) { run.deck[0].k = k; run.deck[3].k = k; run.deck[6].k = k; }
  let lost = 0;
  for (let f = 3; f < 6; f++) { // three mid-depth floors at full health
    run.floor = f === 3 ? 4 : f === 4 ? 5 : 7; run.returning = []; run.hp = run.max = 200; run.phase = 'doors';
    run.reward = { offers: [], laws: null };
    run.exiles = [];
    run.floor--; E.rest(run); // rolls fresh doors
    run.hp = 200; E.chooseDoor(run, 0);
    while (run.phase === 'fight') E.play(run, bestMove(run));
    lost += 200 + 0 - run.hp;
  }
  return lost / 3;
}
const avg = (k) => { let s = 0; for (let i = 0; i < N; i++) s += gauntlet(k, i * 101 + 7); return s / N; };
const base = avg(null);
console.log('starter deck loses', base.toFixed(1), 'hp a floor. Three copies of each card save:');
const out = Object.keys(CARDS).map((k) => [k, base - avg(k)]).sort((a, b) => b[1] - a[1]);
for (const [k, d] of out) console.log(k.padEnd(10), CARDS[k].house.padEnd(7), d.toFixed(1).padStart(6), '#'.repeat(Math.max(0, Math.round(d * 2))));
