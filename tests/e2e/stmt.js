const p = require('puppeteer-core');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const out = process.argv[3] || '/tmp/shots3';
(async () => {
  const b = await p.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const pg = await b.newPage();
  await pg.setViewport({ width: 1440, height: 940 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
  await pg.goto(process.argv[2], { waitUntil: 'networkidle0' });
  const click = async (t, sel = 'button') => {
    const ok = await pg.evaluate((t, sel) => { const all = [...document.querySelectorAll(sel)].filter((e) => !e.disabled); const el = all.find((e) => e.textContent.trim().startsWith(t)) || all.find((e) => e.textContent.includes(t)); if (el) { el.click(); return true; } return false; }, t, sel);
    if (!ok) errs.push('NOCLICK ' + t); await wait(300);
  };
  let n = 0; const shot = async (name) => { await wait(300); await pg.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${name}.jpg`, type: 'jpeg', quality: 80 }); };
  const sign = async () => {
    const cs = await pg.$$('canvas');
    for (const c of cs) { const bx = await c.boundingBox(); if (!bx) continue; await pg.mouse.move(bx.x + 20, bx.y + bx.height / 2); await pg.mouse.down(); for (let i = 0; i < 12; i++) await pg.mouse.move(bx.x + 20 + i * 12, bx.y + bx.height / 2 + (i % 2 ? 12 : -12)); await pg.mouse.up(); await wait(200); }
  };
  await click('Mobile', 'nav button'); if (process.argv[4]==='ew') { await pg.evaluate(() => [...document.querySelectorAll('aside button[role=combobox]')][2].click()); await wait(200); await click('England', '[role=option]'); } await shot('home-nextup');
  await click('Take statement from Sarah Lyons'); await shot('start');
  await click('Continue'); await shot('person');
  await click('Continue'); await shot('declaration');
  await pg.click('button[role=switch]'); await wait(200); await click(process.argv[4]==='ew' ? 'Declaration read' : 'Information given');
  await click('+ Introduction'); await click('+ Time and place');
  await pg.evaluate(() => { const ta = document.querySelector('textarea[aria-label="Statement account"]'); const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set; set.call(ta, ta.value + '\n\nI saw a male select four fragrance gift sets from the display beside the till and place them into a black holdall. He did not go to the till. He walked out of the store towards the east mall exit without paying. I followed him and told security officer Daniel Reid what I had seen.'); ta.dispatchEvent(new Event('input', { bubbles: true })); });
  await wait(200); await shot('account');
  await click('Description (ADVOKATE)'); await wait(300);
  await pg.evaluate(() => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; const ins = [...document.querySelectorAll('[role=dialog] input')]; const vals = ['male, white, 30 to 40, about 180cm, slim, short dark hair, grey hooded top', 'about 2 minutes', 'about 4 metres', 'good, store lighting', 'none', 'not known to me', 'he looked straight at me at the till', 'about 3 hours', 'none']; ins.forEach((i, k) => { set.call(i, vals[k]); i.dispatchEvent(new Event('input', { bubbles: true })); }); });
  await wait(200); await shot('advokate');
  await click('Add to statement'); await wait(300);
  await click('Continue'); await shot('exhibits');
  await click('Add from Vardren Evidence'); await wait(900); await pg.evaluate(() => { const b = [...document.querySelectorAll('[role=dialog] button')].filter((x) => !x.disabled).find((x) => x.textContent.trim() === 'Link' || x.textContent.trim() === 'Tag and link'); b && b.click(); }); await wait(700); await shot('exhibit-added');
  await click('Continue'); await shot('readback');
  if (process.argv[4]==='ew') { await click('Witness initials page 1'); } else { await pg.evaluate(() => { const l=[...document.querySelectorAll('label')].find((e)=>e.textContent.includes('accurate record')); l?.querySelector('button[role=switch]')?.click(); }); await wait(200); } await shot('readback-initialled');
  await click('Read back complete'); await sign(); await click('Apply signature'); await click('Apply signature'); await shot('signatures');
  await click('Continue'); await click('Yes', 'button'); await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].filter((e) => e.textContent.trim() === 'Yes'); b[1]?.click(); }); await wait(200); await shot('care');
  await click('Continue'); await shot('submit');
  await click('Submit and lock'); await shot('done');
  await click('Done'); await wait(300);
  // officer statement from task list
  await click('Write officer statement'); await click('Continue'); await pg.click('button[role=switch]'); await wait(200); await click(process.argv[4]==='ew' ? 'Declaration read' : 'Information given');
  await click('+ Introduction'); await click('From notebook'); await wait(300); await shot('officer-notebook');
  await click('NB-4417-0095', '[role=dialog] button'); await shot('officer-account');
  console.log('ERRORS', JSON.stringify(errs, null, 1));
  await b.close();
})();
