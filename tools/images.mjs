// Builds the icon, the share image and the README pictures from the game's own art.
// Run from the repo with `npm start` going and Playwright installed.
import { writeFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { figure, SIDE } from '../js/art.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const half = (k, s) => `<g transform="translate(0 -9)">${figure(k, s)}</g>`;
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><clipPath id="a"><path d="M0 0H100V46L0 58Z"/></clipPath></defs><rect width="100" height="100" fill="#fff8ea"/><g clip-path="url(#a)"><rect width="100" height="100" fill="${SIDE.red.bg}"/><g transform="translate(0 6)">${half('fox', 'red')}</g></g><g transform="rotate(180 50 52)"><g transform="translate(0 4)"><g clip-path="url(#a)"><rect y="-4" width="100" height="100" fill="${SIDE.blue.bg}"/><g transform="translate(0 6)">${half('fox', 'blue')}</g></g></g></g></svg>`;
writeFileSync('img/icon.svg', icon);
const b = await chromium.launch();
for (const s of [180, 192, 512]) { const p = await b.newPage({ viewport: { width: s, height: s } }); await p.setContent(`<body style="margin:0">${icon.replace('<svg', `<svg width="${s}" height="${s}"`)}`); await p.screenshot({ path: `img/icon-${s}.png` }); await p.close(); }
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto('http://localhost:8080/?debug');
await p.evaluate(async () => {
  const { portrait } = await import('/js/art.js');
  const card = (k, side, n, pill, rot, x, y) => `<div class="card ${side}" style="--w:205px;--turns:${side === 'blue' ? 1 : 0};position:absolute;left:${x}px;top:${y}px;transform:rotate(${rot}deg)"><span class="spin"><span class="end r">${portrait(k, 'red')}<span class="num">${n}</span></span><span class="end b">${portrait(k, 'blue')}</span></span></div>`;
  document.querySelector('.tide').style.setProperty('--f', .42);
  document.querySelector('#stage').style.cssText = 'max-width:none;padding:0;height:630px';
  document.querySelector('#stage').innerHTML = `<h1 style="position:absolute;left:58px;top:88px;font-size:172px;font-weight:900;margin:0">Turncoat</h1><p style="position:absolute;left:66px;top:378px;font-size:38px;line-height:1.2;width:490px">Every card has two ends. Everyone you cut comes back for you.</p>${card('lion', 'red', 26, '', -8, 650, 250)}${card('fox', 'blue', 12, '', 4, 905, 120)}`;
});
await p.waitForTimeout(900); await p.screenshot({ path: 'img/share.png' });
const ph = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const q = await ph.newPage(); await q.goto('http://localhost:8080/?debug');
await q.evaluate(() => { const t = turncoat; t.meta.taught = true; t.meta.best = 9; const r = t.run = t.E.newRun(3); r.floor = 7; r.hp = 19; r.reward = {}; r.exiles = [{ k: 'hare', gild: 0, since: 7 }]; ['wolf', 'fox', 'badger', 'bat'].forEach((k, i) => { r.deck[i].k = k; }); t.E.rest(r); t.show(); });
await q.waitForTimeout(900); await q.screenshot({ path: 'docs/doors.png' });
await q.click('[data-door]'); await q.waitForTimeout(1100); 
await q.evaluate(() => { const r = turncoat.run, f = r.fight; r.hp = 17; f.guard = 4; const set = (i, k, side, s) => Object.assign(f.row[i], { k, side, s, pow: 0, grudge: k === 'hare' && side === 'red', gild: 0, exile: k === 'hare', own: side === 'red' ? 'them' : 'you' }); set(0, 'hare', 'red', 4); set(1, 'wolf', 'blue', 0); set(2, 'owl', 'red', 5); set(3, 'bear', 'red', 6); f.rows = 2; turncoat.show(); });
await q.tap('.slot[data-slot="1"]'); await q.waitForTimeout(900); await q.screenshot({ path: 'docs/fight.png' });
await q.evaluate(() => { const r = turncoat.run; r.phase = 'reward'; r.fight = null; r.reward = { offers: [{ k: 'owl' }, { k: 'bear' }, { k: 'cat' }], laws: null, turned: 5 }; turncoat.show(); });
await q.waitForTimeout(600); await q.tap('[data-o="1"]'); await q.waitForTimeout(500); await q.screenshot({ path: 'docs/reward.png' });
await b.close();
