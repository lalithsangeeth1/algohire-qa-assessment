const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const out = path.join(root, 'evidence', 'exploratory', 'recon');
fs.mkdirSync(out, { recursive: true });

function sanitizeHeaders(headers) {
  const blocked = /authorization|cookie|set-cookie|token|secret|password/i;
  return Object.fromEntries(Object.entries(headers).map(([k, v]) => [k, blocked.test(k) ? '[REDACTED]' : v]));
}

(async () => {
  const startedAt = new Date().toISOString();
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-GB' });
  const page = await context.newPage();
  const network = [];
  const consoleEvents = [];
  page.on('console', m => consoleEvents.push({ type: m.type(), text: m.text(), at: new Date().toISOString() }));
  page.on('pageerror', e => consoleEvents.push({ type: 'pageerror', text: e.message, at: new Date().toISOString() }));
  page.on('response', async response => {
    const url = response.url();
    if (!url.includes('automationintesting.online')) return;
    const req = response.request();
    network.push({
      at: new Date().toISOString(),
      method: req.method(),
      url,
      status: response.status(),
      requestHeaders: sanitizeHeaders(await req.allHeaders()),
      responseHeaders: sanitizeHeaders(await response.allHeaders()),
      postData: req.postData() ? '[PRESENT - REDACTED IN RECON]' : null
    });
  });

  const pages = [];
  async function snapshot(name, url) {
    const response = await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 });
    const data = await page.evaluate(() => ({
      title: document.title,
      url: location.href,
      text: document.body.innerText,
      links: [...document.querySelectorAll('a')].map(a => ({ text: a.innerText.trim(), href: a.href })),
      buttons: [...document.querySelectorAll('button')].map(b => ({ text: b.innerText.trim(), disabled: b.disabled })),
      inputs: [...document.querySelectorAll('input,textarea,select')].map(e => ({ tag: e.tagName, type: e.type, name: e.name, id: e.id, placeholder: e.placeholder, required: e.required }))
    }));
    data.httpStatus = response?.status();
    pages.push({ name, ...data });
    await page.screenshot({ path: path.join(out, `${name}.png`), fullPage: true });
  }

  await snapshot('home', 'https://automationintesting.online/');
  await snapshot('admin-login', 'https://automationintesting.online/admin/');

  const username = process.env.RBP_USERNAME;
  const password = process.env.RBP_PASSWORD;
  let adminLogin = { attempted: false };
  if (username && password) {
    adminLogin.attempted = true;
    const userInput = page.locator('input').filter({ has: page.locator(':scope') }).first();
    const inputs = page.locator('input');
    if (await inputs.count() >= 2) {
      await inputs.nth(0).fill(username);
      await inputs.nth(1).fill(password);
      const loginButton = page.getByRole('button', { name: /login/i }).first();
      await Promise.all([page.waitForTimeout(1000), loginButton.click()]);
      await page.waitForLoadState('networkidle').catch(() => {});
      adminLogin = { attempted: true, finalUrl: page.url(), bodyText: (await page.locator('body').innerText()).slice(0, 10000) };
      await page.screenshot({ path: path.join(out, 'admin-after-login.png'), fullPage: true });
    } else {
      adminLogin.error = 'Expected at least two login inputs';
    }
  }

  const result = {
    startedAt,
    endedAt: new Date().toISOString(),
    environment: { browser: await browser.version(), os: process.platform, viewport: '1440x900', device: 'Desktop' },
    pages,
    adminLogin,
    consoleEvents,
    network
  };
  fs.writeFileSync(path.join(out, 'recon.json'), JSON.stringify(result, null, 2));
  await browser.close();
  console.log(JSON.stringify({ startedAt, endedAt: result.endedAt, pages: pages.map(p => ({ name: p.name, status: p.httpStatus, title: p.title })), adminLogin: { attempted: adminLogin.attempted, finalUrl: adminLogin.finalUrl }, consoleEventCount: consoleEvents.length, networkCount: network.length }, null, 2));
})().catch(error => { console.error(error); process.exit(1); });
