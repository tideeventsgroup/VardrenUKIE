const p = require('puppeteer-core');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const out = process.argv[3];
(async () => {
  const b = await p.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const pg = await b.newPage();
  await pg.setViewport({ width: 1440, height: 940 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.text().startsWith('ACCT')) console.log(m.text()); if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
  await pg.goto(process.argv[2], { waitUntil: 'networkidle0' });
  const click = async (t, sel = 'button') => {
    const ok = await pg.evaluate((t, sel) => { const all = [...document.querySelectorAll(sel)].filter((e) => !e.disabled); const el = all.find((e) => e.textContent.trim().startsWith(t)) || all.find((e) => e.textContent.includes(t)); if (el) { el.scrollIntoView({ block: 'center' }); el.click(); return true; } return false; }, t, sel);
    if (!ok) errs.push('NOCLICK ' + t); await wait(450);
  };
  const realClick = async (t, sel = 'button') => {
    const h = await pg.evaluateHandle((t, sel) => [...document.querySelectorAll(sel)].find((e) => e.textContent.trim().startsWith(t)), t, sel);
    const el = h.asElement(); if (!el) { errs.push('NOREAL ' + t); return; }
    await el.evaluate((e) => e.scrollIntoView({ block: 'center' })); await el.click(); await wait(450);
  };
  const type = async (sel, v) => { await pg.evaluate((sel, v) => { const i = document.querySelector(sel); const proto = i.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement; Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(i, v); i.dispatchEvent(new Event('input', { bubbles: true })); }, sel, v); await wait(150); };
  const scrollTo = async (t) => { await pg.evaluate((t) => { const el = [...document.querySelectorAll('h2,h3,p,span,button')].find((e) => e.textContent.trim().startsWith(t)); el && el.scrollIntoView({ block: 'start' }); }, t); await wait(300); };
  let n = 0; const shot = async (name) => { await wait(300); await pg.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${name}.jpg`, type: 'jpeg', quality: 80 }); };

  await click('Mobile', 'nav button');
  await click('Tag body-worn video in Vardren Evidence');
  await scrollTo('Body-worn video to tag'); await shot('shift-untagged');
  await click('Tag to incident'); await shot('tag-dialog');
  await pg.evaluate(() => [...document.querySelectorAll('[role=dialog] li button')][0].click()); await wait(200);
  await click('Tag', '[role=dialog] button'); await wait(800); await shot('tagged');

  // Evidence library and viewer
  await pg.goto(process.argv[2], { waitUntil: 'networkidle0' }); await click('Mobile', 'nav button');
  await pg.evaluate(() => window.scrollTo(0, 0));
  await click('Evidence', 'button'); await wait(500); await shot('library');
  await click('All'); await type('input[placeholder^="Search EVD"]', '0093'); await wait(300);
  await click('View'); await wait(500); await shot('viewer');
  await pg.evaluate(() => { const b = document.querySelector('[aria-label=Play]'); b && b.click(); }); await wait(1500); await shot('playing');
  await click('Redact'); await shot('redact-dialog');
  await click('Create redacted copy', '[role=dialog] button'); await wait(1800); await shot('redacted-copy');
  await pg.click('button[aria-label="Back"]'); await wait(500);
  await click('Share'); await wait(300);
  await type('[role=dialog] input:not([readonly])', 'PC 2231 J. Moffat, j.moffat@example.police.uk'); await shot('share-dialog');
  await click('Request approval', '[role=dialog] button'); await click('Send secure link', '[role=dialog] button'); await wait(600);
  await realClick('Chain of custody', '[role=tab]'); await shot('custody');
  await realClick('Sharing', '[role=tab]'); await shot('sharing');

  // Incident: evidence section + request upload
  await pg.goto(process.argv[2], { waitUntil: 'networkidle0' }); await click('Mobile', 'nav button');
  await click('Take a witness statement'); await click('Cancel');
  await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('Theft from Unit 14')); b && b.click(); }); await wait(500);
  await scrollTo('Evidence ·'); await shot('incident-evidence');
  await click('Request footage'); await type('[role=dialog] input', 'Manager, Unit 9'); await pg.evaluate(() => { const i = [...document.querySelectorAll('[role=dialog] input')][1]; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, '07700 900123'); i.dispatchEvent(new Event('input', { bubbles: true })); }); await wait(200);
  await shot('request-upload'); await click('Send link', '[role=dialog] button'); await wait(500);
  await scrollTo('Evidence ·'); await shot('incident-after-request');

  // Statement production
  await click('Take a witness statement'); await click('Continue'); await click('Continue'); await pg.evaluate(() => { const l = [...document.querySelectorAll('label')].find((e) => e.textContent.includes('has been given this information')); l && l.querySelector('button[role=switch]').click(); }); await wait(250); await click('Information given');
  await click('Continue'); await click('Add from Vardren Evidence'); await wait(1000); await shot('stmt-picker');
  await pg.evaluate(() => { const b = [...document.querySelectorAll('[role=dialog] button')].filter((x) => !x.disabled).find((x) => x.textContent.trim() === 'Link' || x.textContent.trim() === 'Tag and link'); b && b.click(); }); await wait(800);
  await shot('stmt-production');
  await click('Back'); const acct = await pg.evaluate(() => { const t = document.querySelector('textarea'); console.log('ACCT ' + (t ? t.value.slice(-220) : 'none')); return !!t && t.value.includes('held in Vardren Evidence as EVD-'); });
  if (!acct) errs.push('NO production sentence');

  // Notebook
  await pg.goto(process.argv[2], { waitUntil: 'networkidle0' }); await click('Mobile', 'nav button');
  await click('Open notebook'); await click('Observed male in Unit 14');
  await scrollTo('Evidence ·'); await shot('notebook-evidence');
  const bad = await pg.evaluate(() => /axon/i.test(document.body.innerText));
  if (bad) errs.push('AXON text still shown');
  console.log('ERRORS', JSON.stringify(errs, null, 1));
  await b.close();
})();
