const p = require('puppeteer-core');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await p.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const pg = await b.newPage();
  await pg.setViewport({ width: 1440, height: 940 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
  await pg.goto(process.argv[2], { waitUntil: 'networkidle0' });
  const clickText = async (t, sel = 'button') => {
    const ok = await pg.evaluate((t, sel) => { const el = [...document.querySelectorAll(sel)].find((e) => e.textContent.trim().startsWith(t)); if (el) { el.click(); return true; } return false; }, t, sel);
    await wait(250); return ok;
  };
  await clickText('Mobile', 'nav button');
  const roles = (process.argv[3] || 'Clinical Lead').split(',');
  let opened = 0;
  for (const role of roles) {
    // choose role via side select
    await pg.evaluate(() => [...document.querySelectorAll('aside button[role=combobox]')][0].click()); await wait(200);
    if (!(await clickText(role, '[role=option]'))) { errs.push('norole ' + role); await pg.keyboard.press('Escape'); continue; }
    await wait(200);
    await clickText('All apps'); await wait(300);
    const names = await pg.evaluate(() => [...document.querySelectorAll('main button, [class*=overflow-y-auto] button')].map((e) => e.getAttribute('data-app')).filter(Boolean));
    const tiles = await pg.evaluate(() => [...document.querySelectorAll('button[data-app]')].map((e) => e.getAttribute('data-app')));
    for (const id of tiles) {
      await pg.evaluate((id) => document.querySelector(`button[data-app="${id}"]`)?.click(), id); await wait(200);
      // if app screen has New, click it to render the form
      await clickText('New'); await wait(150);
      const body = await pg.evaluate(() => document.body.innerText.length);
      if (body < 50) errs.push('blank ' + id);
      opened++; process.stdout.write(id + ' ');
      await pg.evaluate(() => document.querySelector('button[aria-label=Back]')?.click()); await wait(120);
      await pg.evaluate(() => document.querySelector('button[aria-label=Back]')?.click()); await wait(120);
      if (!(await pg.$(`button[data-app]`))) { await clickText('Home'); await clickText('All apps'); await wait(200); }
    }
    console.log(role, tiles.length);
  }
  console.log('opened', opened, 'ERRORS', JSON.stringify([...new Set(errs)].slice(0, 30), null, 1));
  await b.close();
})();
