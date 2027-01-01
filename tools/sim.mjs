// node tools/sim.mjs [runs] : how far do bots get?
import { playRun } from './bot.mjs';
const N = +process.argv[2] || 200;
for (const smart of [false, true]) {
  const died = {}, hp = {}, turned = {}; let crowned = 0, sum = 0;
  for (let i = 0; i < N; i++) {
    const r = playRun(i * 7919 + 13, { smart, maxFloor: 20, onFloor: (r) => { (hp[r.floor] ??= []).push(r.hp / r.max); (turned[r.floor] ??= []).push(r.reward.turned); } });
    died[r.floor] = (died[r.floor] || 0) + 1; sum += r.stats.best; if (r.stats.best >= 9) crowned++;
  }
  console.log(smart ? 'careful bot' : 'random bot', `runs ${N}`, `mean floors ${(sum / N).toFixed(1)}`, `crowned ${(100 * crowned / N).toFixed(0)}%`);
  let alive = N;
  for (let f = 1; f <= 20 && alive > 0; f++) {
    const d = died[f] || 0, m = (a) => a ? (a.reduce((x, y) => x + y, 0) / a.length) : 0;
    console.log(`  floor ${String(f).padStart(2)}  lose ${(100 * d / alive).toFixed(0).padStart(3)}%  hp after ${(100 * m(hp[f])).toFixed(0)}%  turned ${m(turned[f]).toFixed(1)}`);
    alive -= d;
  }
}
