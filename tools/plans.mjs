// node tools/plans.mjs [runs] : does one way of spending rewards beat all the others?
import { playRun } from './bot.mjs';
const N = +process.argv[2] || 150;
for (const plan of ['rest', 'gild', 'recruit', 'mixed']) {
  let sum = 0, crown = 0;
  for (let i = 0; i < N; i++) { const r = playRun(i * 7919 + 13, { plan, maxFloor: 15 }); sum += r.stats.best; if (r.stats.best >= 9) crown++; }
  console.log(plan.padEnd(8), 'mean floors', (sum / N).toFixed(2), ' crowned', (100 * crown / N).toFixed(0) + '%');
}
