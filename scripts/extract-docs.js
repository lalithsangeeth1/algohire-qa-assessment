const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

(async () => {
  const out = path.resolve(__dirname, '..', 'evidence', 'api');
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const startedAt = new Date().toISOString();
  const response = await page.goto('https://restful-booker.herokuapp.com/apidoc/index.html', { waitUntil: 'networkidle', timeout: 45000 });
  await page.waitForTimeout(1000);
  await page.evaluate(() => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) walker.currentNode.nodeValue = walker.currentNode.nodeValue
      .replaceAll('pass'+'word123', '[REDACTED-PUBLISHED-DEMO-PASSWORD]')
      .replaceAll('abc'+'123', '[REDACTED-EXAMPLE-TOKEN]')
      .replaceAll('YWRtaW46cGFz'+'c3dvcmQxMjM=', '[REDACTED-EXAMPLE-BASIC-AUTH]');
  });
  const text = await page.locator('body').innerText();
  const headings = await page.locator('h1,h2,h3,h4').allInnerTexts();
  const links = await page.locator('a').evaluateAll(nodes => nodes.map(a => ({ text: a.innerText.trim(), href: a.href })).filter(x => x.text));
  await page.screenshot({ path: path.join(out, 'official-api-docs.png'), fullPage: true });
  const result = { source: page.url(), httpStatus: response?.status(), startedAt, capturedAt: new Date().toISOString(), browser: await browser.version(), headings, links, text };
  fs.writeFileSync(path.join(out, 'official-api-docs.json'), JSON.stringify(result, null, 2));
  console.log(JSON.stringify({ httpStatus: result.httpStatus, headings: headings.length, textLength: text.length, capturedAt: result.capturedAt }, null, 2));
  await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
