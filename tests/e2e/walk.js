const p = require('puppeteer-core');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const out = process.argv[3] || '/tmp/shots';
(async () => {
  const b = await p.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const pg = await b.newPage();
  await pg.setViewport({ width: 1440, height: 940 });
  const errs = [];
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('requestfailed', (r) => errs.push('FAIL ' + r.url()));
  await pg.goto(process.argv[2], { waitUntil: 'networkidle0' });
  const clickText = async (t, sel = 'button') => {
    const ok = await pg.evaluate((t, sel) => { const el = [...document.querySelectorAll(sel)].find((e) => e.textContent.trim().startsWith(t)); if (el) { el.click(); return true; } return false; }, t, sel);
    if (!ok) errs.push('NOCLICK ' + t);
    await wait(350);
  };
  const shot = async (n) => { await wait(400); await pg.screenshot({ path: `${out}/${n}.jpg`, type: 'jpeg', quality: 80 }); };
  await shot('01-hub');
  await clickText('Sign in', 'nav button'); await shot('02-auth');
  await clickText('Mobile', 'nav button'); await shot('03-mobile-home');
  // guided journeys
  for (const [i, t] of ['Notebook to incident', 'Assault with linked records', 'Paramedic ePRF', 'Medical dashboard', 'Crowd and capacity', 'Intelligence approval', 'Patrol checkpoints'].entries()) {
    await clickText(t); await wait(300); await shot(`04-tour-${i}`);
  }
  // ePRF observation section
  await clickText('Paramedic ePRF'); await wait(300); await clickText('Observations'); await shot('05-eprf-obs');
  await clickText('Clinical handover'); await clickText('Assemble from this record'); await shot('06-eprf-handover');
  // launcher
  await clickText('Mobile', 'nav button');
  await clickText('Command', 'nav button'); await shot('07-command');
  await clickText('Assign'); await shot('08-command-assign'); await pg.keyboard.press('Escape');
  await clickText('Portal', 'nav button'); await shot('09-portal-overview');
  for (const sec of ['Incidents', 'Intelligence', 'Records', 'Evidence', 'Communications', 'Reports']) { await clickText(sec, 'header nav button'); await shot('10-portal-' + sec); }
  await clickText('Admin', 'nav button'); await shot('11-admin-org');
  for (const sec of ['Terminology', 'Roles and permissions', 'Forms', 'Retention', 'Security']) { await clickText(sec, 'nav[aria-label=Administration] button'); await shot('12-admin-' + sec.split(' ')[0]); }
  await clickText('Form builder'); await shot('13-admin-builder');
  // dark command
  await pg.click('button[aria-label="Toggle theme"]'); await clickText('Command', 'nav button'); await shot('14-command-dark');
  await clickText('Mobile', 'nav button'); await shot('15-mobile-dark');
  // phone viewport
  await pg.click('button[aria-label="Toggle theme"]');
  await pg.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true }); await wait(500); await shot('16-phone');
  console.log('ERRORS', JSON.stringify(errs.slice(0, 30), null, 1));
  await b.close();
})();
