const p = require('puppeteer-core');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const out = process.argv[3];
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
    if (!ok) errs.push('NOCLICK ' + t); await wait(350);
  };
  const type = async (sel, val) => { await pg.evaluate((sel, val) => { const el = document.querySelector(sel); const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, val); el.dispatchEvent(new Event('input', { bubbles: true })); }, sel, val); await wait(150); };
  let n = 0; const shot = async (name) => { await wait(300); await pg.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${name}.jpg`, type: 'jpeg', quality: 80 }); };
  const scrollPhone = async (y) => { await pg.evaluate((y) => { const els = [...document.querySelectorAll('div')].filter((d) => typeof d.className === 'string' && d.className.includes('overflow-y-auto') && d.className.includes('overscroll-contain')); els.forEach((el) => { el.scrollTop = y; }); }, y); await wait(250); };
  const sign = async () => { const cs = await pg.$$('canvas'); for (const c of cs) { const bx = await c.boundingBox(); if (!bx) continue; await pg.mouse.move(bx.x + 20, bx.y + bx.height / 2); await pg.mouse.down(); for (let i = 0; i < 10; i++) await pg.mouse.move(bx.x + 20 + i * 12, bx.y + bx.height / 2 + (i % 2 ? 10 : -10)); await pg.mouse.up(); await wait(200); } };

  await click('Mobile', 'nav button');
  await shot('home');
  await click('Shift folder'); await shot('shift-folder');
  await click('Hand over'); await shot('handover-dialog');
  await pg.evaluate(() => [...document.querySelectorAll('[role=dialog] li button')][0].click()); await wait(200);
  await pg.evaluate(() => [...document.querySelectorAll('[role=dialog] button')].find((b) => b.textContent.trim() === 'Hand over').click()); await wait(500);
  await shot('handed-over');
  await scrollPhone(3000); await click('End '); await shot('end-shift');
  await pg.keyboard.press('Escape'); await wait(300);

  await click('Notebook: record a vehicle'); await shot('nb-vehicle-empty');
  await pg.evaluate(() => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; const labels = [...document.querySelectorAll('label')]; const fill = (t, v) => { const l = labels.find((x) => x.textContent.startsWith(t)); const i = l && l.parentElement.querySelector('input'); if (i) { set.call(i, v); i.dispatchEvent(new Event('input', { bubbles: true })); } }; fill('Registration', 'SK19 XPL'); fill('Make', 'Ford'); fill('Model', 'Focus'); fill('Colour', 'Grey'); fill('Reason', 'Parked in service yard, engine running, two occupants watching loading bay.'); });
  await wait(300); await shot('nb-vehicle-filled');
  await click('Finalise'); await wait(300); await sign(); await click('Apply'); await click('Finalise entry'); await shot('nb-vehicle-saved');

  await click('Shift folder and end of shift'); await pg.evaluate(() => { const b = [...document.querySelectorAll('nav button, button')].find((x) => x.getAttribute('aria-label') === 'Create record' || x.textContent.trim() === 'Create'); b && b.click(); }); await wait(400); await click('Lost property'); await shot('form-field-states');

  await click('Take a witness statement'); await click('By telephone'); await shot('stmt-phone-start');
  await click('Continue');
  await type('input[type=email]', 'sarah.lyons@example.com');
  await shot('stmt-phone-person'); await click('Continue');
  await pg.click('button[role=switch]'); await wait(200); await click('Information given');
  const cur = await pg.$eval('textarea[aria-label="Statement account"]', (t) => t.value);
  await type('textarea[aria-label="Statement account"]', cur + 'a male select four fragrance gift sets from the display beside the till and place them into a black holdall. He did not go to the till. He walked out of the store towards the east mall exit without paying. I followed him and told security officer Daniel Reid what I had seen. I then checked the display and saw that four gift sets were missing from the shelf, each priced at 45 pounds. I would recognise the male again.');
  await click('Continue'); await click('Continue'); await shot('stmt-phone-readback');
  await scrollPhone(500); await shot('stmt-phone-readback-blocks');
  await click('Read back complete');
  for (let k = 0; k < 2; k++) { await pg.evaluate((k) => { const y = [...document.querySelectorAll('button')].filter((b) => b.textContent.trim() === 'Yes'); y[k] && y[k].click(); }, k); await wait(250); }
  await shot('stmt-phone-care');
  await click('Continue'); await shot('stmt-phone-submit');
  await click('Send to witness'); await shot('stmt-phone-sent');
  await wait(9500); await shot('stmt-phone-signed');
  await click('Open shift folder'); await shot('shift-folder-after');
  console.log('ERRORS', JSON.stringify(errs, null, 1));
  await b.close();
})();
