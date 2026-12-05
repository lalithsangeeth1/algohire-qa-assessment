const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const out = path.join(root, 'evidence', 'exploratory', 'session-1');
fs.mkdirSync(out, { recursive: true });
const log = { charter: 'Guest booking, availability, date selection and validation', startedAt: new Date().toISOString(), actions: [], network: [], console: [] };
const redact = value => String(value || '').replace(/("?(?:password|token|authorization|cookie)"?\s*[:=]\s*")[^"]+/gi, '$1[REDACTED]');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-GB' });
  const page = await context.newPage();
  page.on('console', m => log.console.push({ at: new Date().toISOString(), type: m.type(), text: m.text() }));
  page.on('response', async r => {
    if (!r.url().includes('/ui-api/')) return;
    const req = r.request();
    let responseBody = '';
    try { responseBody = (await r.text()).slice(0, 8000); } catch {}
    log.network.push({ at: new Date().toISOString(), method: req.method(), url: r.url(), status: r.status(), requestBody: redact(req.postData()), responseBody: redact(responseBody) });
  });
  await page.goto('https://automationintesting.online/', { waitUntil: 'networkidle', timeout: 45000 });
  const dateInputs = page.locator('input').filter({ hasNot: page.locator('[name]') });
  const allInputs = page.locator('input');
  log.actions.push({ action: 'Inspect date controls', count: await allInputs.count(), firstTwo: await allInputs.evaluateAll(nodes => nodes.slice(0,2).map(n => ({ type:n.type, value:n.value, readOnly:n.readOnly, min:n.min, max:n.max, ariaLabel:n.getAttribute('aria-label') }))) });

  async function availability(label, checkin, checkout) {
    await allInputs.nth(0).fill(checkin);
    await allInputs.nth(1).fill(checkout);
    const before = log.network.length;
    await page.getByRole('button', { name: 'Check Availability' }).click();
    await page.waitForTimeout(700);
    const text = (await page.locator('body').innerText()).slice(0, 12000);
    log.actions.push({ action: label, checkin, checkout, newNetworkEvents: log.network.slice(before), visibleText: text });
    await page.screenshot({ path: path.join(out, `${label}.png`), fullPage: true });
  }

  await availability('same-day', '10/04/2027', '10/04/2027');
  await availability('inverted-dates', '12/04/2027', '10/04/2027');
  await availability('past-dates', '01/01/2020', '02/01/2020');
  await availability('valid-future', '12/03/2027', '14/03/2027');

  const bookButton = page.getByRole('button', { name: /book now/i }).first();
  if (await bookButton.count()) {
    await bookButton.click();
    await page.waitForTimeout(500);
    log.actions.push({ action: 'Open first visible room booking form', url: page.url(), visibleText: (await page.locator('body').innerText()).slice(0, 16000), inputs: await page.locator('input,textarea,select').evaluateAll(nodes => nodes.map(n => ({ tag:n.tagName,type:n.type,name:n.name,id:n.id,placeholder:n.placeholder,required:n.required,value:n.value }))) });
    await page.screenshot({ path: path.join(out, 'booking-form.png'), fullPage: true });
    const confirm = page.getByRole('button', { name: /reserve|book|confirm/i }).last();
    if (await confirm.count()) {
      const before = log.network.length;
      await confirm.click();
      await page.waitForTimeout(500);
      log.actions.push({ action: 'Submit empty booking form', newNetworkEvents: log.network.slice(before), visibleText: (await page.locator('body').innerText()).slice(-8000) });
      await page.screenshot({ path: path.join(out, 'booking-empty-submit.png'), fullPage: true });
    }
  }

  log.endedAt = new Date().toISOString();
  log.environment = { browser: await browser.version(), os: process.platform, device: 'Desktop', viewport: '1440x900' };
  fs.writeFileSync(path.join(out, 'session.json'), JSON.stringify(log, null, 2));
  await browser.close();
  console.log(JSON.stringify({ startedAt: log.startedAt, endedAt: log.endedAt, actionCount: log.actions.length, networkCount: log.network.length }, null, 2));
})().catch(error => { log.error = error.stack; log.endedAt = new Date().toISOString(); fs.writeFileSync(path.join(out, 'session.json'), JSON.stringify(log, null, 2)); console.error(error); process.exit(1); });
