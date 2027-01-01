// node tests/browser.cjs : plays whole runs through the real page and checks that
// what's on screen matches the engine after every card. Needs `npm start` and Playwright.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), N = +process.argv[2] || 6; let plays = 0, bad = 0;
  await Promise.all(Array.from({ length: N }, async (_, seed) => {
    const phone = seed % 2, ctx = await b.newContext({ viewport: phone ? { width: 360, height: 640 } : { width: 1280, height: 720 }, hasTouch: !!phone, isMobile: !!phone, reducedMotion: 'reduce' });
    const p = await ctx.newPage(); const fail = (m) => { bad++; console.log(`seed ${seed}:`, m); };
    p.on('pageerror', (e) => fail(e.stack)); p.on('console', (m) => m.type() === 'error' && fail(m.text()));
    await p.goto('http://localhost:8080/?debug');
    await p.evaluate((s) => { const t = turncoat; t.meta.taught = s % 3 !== 0; t.run = t.E.newRun(s + 500, { tut: s % 3 === 0 }); t.run.max = t.run.hp = 120; t.show(); }, seed);
    for (let i = 0; i < 400; i++) {
      const phase = await p.evaluate(() => turncoat.run.phase);
      const off = await p.evaluate(() => [...document.querySelectorAll('.top>*,.hud>*,#info,.btn,.slot,.door,.deck .card,.cards .card,#hint span')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1); }).map((e) => e.className || e.id)); if (off.length) fail(`off screen in ${phase}: ${off}`);
      if (phase === 'dead') break;
      if (phase === 'doors') await p.click('[data-door]');
      else if (phase === 'reward') {
        if (await p.$('#on')) await p.click('#on');
        else if (await p.$('.law')) await p.click('.law');
        else if (await p.$('[data-o]') && i % 3) { await p.click('[data-o]'); await p.click('#recruit'); await p.click(`.deck .card:nth-child(${1 + (i % 10)})`); await p.click('#confirm'); }
        else { await p.click('#gild'); await p.click('.deck .card:nth-child(4)'); await p.click('#confirm'); }
      } else {
        const slot = await p.evaluate(() => { const t = turncoat, r = t.run; let best = -1e9, at = 0; r.fight.row.forEach((c, i) => { if (!c) return; const q = t.E.preview(r, i); const v = q.hp + q.guard * 0.5 - q.row.reduce((a, x) => a + (x && x.side === 'red' ? x.s : 0), 0); if (v > best) { best = v; at = i; } }); return at; });
        await p.keyboard.press(String(slot + 1)); await p.keyboard.press(String(slot + 1)); plays++;
        await p.waitForTimeout(70);
        for (let w = 0; w < 30 && !(await p.evaluate(() => turncoat.run.phase === 'fight' ? document.querySelector('#info')?.textContent.length > 0 : !document.querySelector('#row'))); w++) await p.waitForTimeout(60);
        const diff = await p.evaluate(() => {
          const r = turncoat.run; if (r.phase !== 'fight') return null;
          const dom = [...document.querySelectorAll('.slot')].map((s) => { const c = s.querySelector('.card'); return c ? [+c.dataset.id, c.classList.contains('red') ? 'red' : 'blue', c.classList.contains('red') ? +c.querySelector('.r .num').textContent : 0, (+c.style.getPropertyValue('--turns')) % 2].join() : ''; }).join('|');
          const eng = r.fight.row.map((c) => (c ? [c.id, c.side, c.side === 'red' ? c.s : 0, c.side === 'blue' ? 1 : 0].join() : '')).join('|');
          const hud = document.querySelector('#hp').textContent + '/' + document.querySelector('#guard').textContent;
          return dom === eng && hud === r.hp + '/' + r.fight.guard ? null : `${dom}\n   vs ${eng}  hud ${hud} vs ${r.hp}/${r.fight.guard}`;
        });
        if (diff) fail('page and engine disagree: ' + diff);
      }
    }
    const end = await p.evaluate(() => [turncoat.run.floor, turncoat.run.phase]); console.log(`seed ${seed} reached floor ${end[0]} (${end[1]})`);
    await ctx.close();
  }));
  console.log(`${plays} cards played, ${bad} problems`); await b.close(); process.exit(bad ? 1 : 0);
})();
