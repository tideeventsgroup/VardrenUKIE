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
    const ok = await pg.evaluate((t, sel) => { const all = [...document.querySelectorAll(sel)].filter((e) => !e.disabled); const el = all.find((e) => e.textContent.trim().startsWith(t)) || all.find((e) => e.textContent.includes(t)); if (el) { el.scrollIntoView({ block: 'center' }); el.click(); return true; } return false; }, t, sel);
    if (!ok) errs.push('NOCLICK ' + t); await wait(450);
  };
  const type = async (sel, v) => { await pg.evaluate((sel, v) => { const i = document.querySelector(sel); const proto = i.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement; Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(i, v); i.dispatchEvent(new Event('input', { bubbles: true })); }, sel, v); await wait(250); };
  const scrollTo = async (t) => { await pg.evaluate((t) => { const el = [...document.querySelectorAll('h2,h3,p,span,button')].find((e) => e.textContent.trim().startsWith(t)); el && el.scrollIntoView({ block: 'start' }); }, t); await wait(300); };
  const has = (t) => pg.evaluate((t) => document.body.innerText.includes(t), t);
  let n = 0; const shot = async (name) => { await wait(300); await pg.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${name}.jpg`, type: 'jpeg', quality: 80 }); };

  // Search with sounds-like, as retail crime officer
  await click('Mobile', 'nav button');
  await click('Vardren Records: search and flags'); await shot('records-search');
  await type('input[aria-label="Search records"]', 'Carmichel'); await shot('sounds-like');
  if (!(await has('PER-0388')) || !(await has('PER-0431'))) errs.push('sounds-like missing');
  await click('Jamie CARMICHAEL'); await shot('record-flags');
  await click('Report', 'button');
  await scrollTo('Involved in'); await shot('record-involvements');
  // Flag
  await click('Add flag'); await click('Vulnerable', '[role=dialog] button'); await type('[role=dialog] textarea', 'Very drunk and unsteady at 23:10, taxi called'); await shot('flag-dialog');
  await click('Add flag', '[role=dialog] button'); await wait(400);
  // Security officer cannot see restricted
  await pg.goto(process.argv[2], { waitUntil: 'networkidle0' }); await click('Mobile', 'nav button');
  await click('Book in recovered property'); await shot('property-store');
  await click('6 × fragrance gift sets'); await shot('property-item');
  await click('Return to owner'); await type('[role=dialog] input', 'Sarah Jane Lyons, Unit 14, staff ID seen');
  await pg.evaluate(() => document.querySelector('[role=dialog] button[role=switch]').click()); await wait(200); await shot('property-return');
  await click('Confirm', '[role=dialog] button'); await wait(400); await shot('property-returned');
  if (!(await has('Returned to owner'))) errs.push('property not returned');
  // Incident linked records, as security officer
  await pg.goto(process.argv[2], { waitUntil: 'networkidle0' }); await click('Mobile', 'nav button');
  await click('Take a witness statement'); await click('Cancel');
  await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('Theft from Unit 14')); b && b.click(); }); await wait(500);
  await scrollTo('People, vehicles, places'); await shot('incident-records');
  await click('Restricted person record'); await shot('restricted-view');
  await click('Back', 'button[aria-label]'); await pg.click('button[aria-label="Back"]').catch(() => {}); await wait(300);
  // Supervisor review queue
  await pg.goto(process.argv[2], { waitUntil: 'networkidle0' }); await click('Mobile', 'nav button');
  await click('Supervisor review queue'); await shot('review-queue');
  await click('Approve'); await wait(400); await shot('review-approved');
  await click('Return'); await type('[role=dialog] textarea', 'Link the people involved and add the location'); await click('Return', '[role=dialog] button'); await wait(300);
  // Problem
  await pg.goto(process.argv[2], { waitUntil: 'networkidle0' }); await click('Mobile', 'nav button');
  await click('Problem solving: repeat theft'); await shot('problem');
  await scrollTo('People, vehicles, places'); await shot('problem-links');
  // Merge as supervisor from record
  await pg.goto(process.argv[2], { waitUntil: 'networkidle0' }); await click('Mobile', 'nav button');
  await click('Supervisor review queue'); await pg.click('button[aria-label="Back"]').catch(() => {}); await wait(300);
  await pg.evaluate(() => { });
  await click('Vardren Records: search and flags');
  // role switched to retail crime officer by journey; go to records then merge via portal as supervisor later
  // New record duplicate check
  await click('New'); await type('input', 'Jamie Carmikel'); await shot('new-dup-check');
  if (!(await has('possible match')) && !(await has('may already exist'))) errs.push('dup check missing');
  // Portal records
  await click('Portal', 'nav button'); await click('Records', 'nav button,button'); await wait(500); await shot('portal-records');
  await click('Data quality', '[role=tab]');
  await pg.evaluate(() => { const t = [...document.querySelectorAll('[role=tab]')].find((x) => x.textContent.includes('Data quality')); t && t.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); t && t.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); }); await wait(400);
  await shot('portal-quality');
  await click('Reports', 'nav button,button'); await shot('portal-reports');
  console.log('ERRORS', JSON.stringify(errs, null, 1));
  await b.close();
})();
