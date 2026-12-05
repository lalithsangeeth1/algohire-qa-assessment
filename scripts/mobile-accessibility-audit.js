const fs = require('fs');
const path = require('path');
const {chromium} = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const root = path.resolve(__dirname, '..');
const out = path.join(root, 'evidence', 'mobile-accessibility');
const url = 'https://automationintesting.online/';
const breakpoints = [
  {name: 'mobile-375', width: 375, height: 812},
  {name: 'tablet-768', width: 768, height: 1024},
  {name: 'desktop-1440', width: 1440, height: 900},
];

const clean = value => String(value ?? '').replaceAll('|', '\\|').replaceAll('\n', ' ');

(async () => {
  fs.mkdirSync(out, {recursive: true});
  const browser = await chromium.launch({channel: 'chrome', headless: true});
  const results = [];

  for (const viewport of breakpoints) {
    const context = await browser.newContext({viewport});
    const page = await context.newPage();
    const consoleErrors = [];
    const failedResponses = [];
    page.on('console', message => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });
    page.on('response', response => {
      if (response.status() >= 400) failedResponses.push({status: response.status(), url: response.url()});
    });
    await page.addInitScript(() => {
      window.__qaVitals = {lcp: 0, cls: 0};
      new PerformanceObserver(list => {
        const entries = list.getEntries();
        if (entries.length) window.__qaVitals.lcp = entries.at(-1).startTime;
      }).observe({type: 'largest-contentful-paint', buffered: true});
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__qaVitals.cls += entry.value;
      }).observe({type: 'layout-shift', buffered: true});
    });
    await page.goto(url, {waitUntil: 'networkidle', timeout: 60000});
    await page.waitForTimeout(2500);

    const layout = await page.evaluate(() => {
      const interactives = [...document.querySelectorAll('a,button,input,select,textarea,[role="button"],[tabindex]')]
        .filter(element => {
          const style = getComputedStyle(element);
          const rect = element.getBoundingClientRect();
          return style.visibility !== 'hidden' && style.display !== 'none' && rect.width > 0 && rect.height > 0;
        });
      const undersized = interactives.map(element => {
        const rect = element.getBoundingClientRect();
        return {tag: element.tagName.toLowerCase(), text: (element.innerText || element.getAttribute('aria-label') || element.getAttribute('placeholder') || '').trim().slice(0, 80), width: Math.round(rect.width), height: Math.round(rect.height)};
      }).filter(item => item.width < 24 || item.height < 24);
      return {
        documentWidth: document.documentElement.scrollWidth,
        viewportWidth: innerWidth,
        horizontalOverflow: document.documentElement.scrollWidth > innerWidth + 1,
        landmarks: {
          header: document.querySelectorAll('header,[role="banner"]').length,
          nav: document.querySelectorAll('nav,[role="navigation"]').length,
          main: document.querySelectorAll('main,[role="main"]').length,
          footer: document.querySelectorAll('footer,[role="contentinfo"]').length,
          h1: document.querySelectorAll('h1').length,
        },
        interactiveCount: interactives.length,
        undersized,
        vitals: window.__qaVitals,
      };
    });

    const axe = await new AxeBuilder({page}).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    await page.screenshot({path: path.join(out, `${viewport.name}.png`), fullPage: true});
    results.push({viewport, layout, consoleErrors, failedResponses, axe: {violations: axe.violations, passes: axe.passes.length, incomplete: axe.incomplete.length}});
    await context.close();
  }

  const keyboardContext = await browser.newContext({viewport: {width: 1440, height: 900}});
  const keyboardPage = await keyboardContext.newPage();
  await keyboardPage.goto(url, {waitUntil: 'networkidle', timeout: 60000});
  const focusOrder = [];
  for (let index = 0; index < 18; index++) {
    await keyboardPage.keyboard.press('Tab');
    focusOrder.push(await keyboardPage.evaluate(() => {
      const element = document.activeElement;
      const style = getComputedStyle(element);
      return {
        tag: element?.tagName?.toLowerCase(),
        text: (element?.innerText || element?.getAttribute?.('aria-label') || element?.getAttribute?.('placeholder') || '').trim().slice(0, 100),
        type: element?.getAttribute?.('type'),
        visibleIndicator: style.outlineStyle !== 'none' || style.boxShadow !== 'none',
      };
    }));
  }
  await keyboardPage.screenshot({path: path.join(out, 'keyboard-focus.png'), fullPage: false});
  await keyboardContext.close();
  await browser.close();

  const uniqueViolations = new Map();
  for (const result of results) for (const violation of result.axe.violations) {
    const current = uniqueViolations.get(violation.id) || {id: violation.id, impact: violation.impact, help: violation.help, helpUrl: violation.helpUrl, viewports: [], nodes: 0};
    current.viewports.push(result.viewport.name);
    current.nodes += violation.nodes.length;
    uniqueViolations.set(violation.id, current);
  }
  const violations = [...uniqueViolations.values()];
  const severe = violations.filter(item => ['critical', 'serious'].includes(item.impact));
  const verdict = severe.length ? 'DO NOT SHIP' : violations.length ? 'SHIP WITH FIXES' : 'SHIP';
  const payload = {executedAt: new Date().toISOString(), url, verdict, visualBaselineVerdict: 'INCONCLUSIVE — no approved visual baseline', results, keyboard: {focusOrder, manualScreenReaderRequired: true}, summary: {uniqueViolationRules: violations.length, seriousOrCriticalRules: severe.length, violations}};
  fs.writeFileSync(path.join(out, 'audit.json'), `${JSON.stringify(payload, null, 2)}\n`);

  const md = [
    '# Mobile and accessibility audit', '',
    `- URL: ${url}`,
    `- Executed: ${payload.executedAt}`,
    `- Automated verdict: **${verdict}**`,
    `- Visual comparison: **${payload.visualBaselineVerdict}**`,
    '- Scope: read-only home-page smoke, responsive screenshots, axe WCAG A/AA rules, target sizes, landmarks and keyboard focus sampling.',
    '- Limitation: axe covers only part of WCAG. A manual screen-reader and full keyboard journey are still required.', '',
    '## Breakpoint results', '',
    '| Viewport | Overflow | LCP ms | CLS | Console errors | HTTP 4xx/5xx | Axe rules | Undersized targets |',
    '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |',
    ...results.map(result => `| ${result.viewport.name} | ${result.layout.horizontalOverflow ? 'Yes' : 'No'} | ${Math.round(result.layout.vitals.lcp)} | ${result.layout.vitals.cls.toFixed(3)} | ${result.consoleErrors.length} | ${result.failedResponses.length} | ${result.axe.violations.length} | ${result.layout.undersized.length} |`), '',
    '## Unique axe violations', '',
    ...(violations.length ? ['| Rule | Impact | Viewports | Nodes | Guidance |', '| --- | --- | --- | ---: | --- |', ...violations.map(item => `| ${clean(item.id)} | ${clean(item.impact)} | ${clean(item.viewports.join(', '))} | ${item.nodes} | [${clean(item.help)}](${item.helpUrl}) |`)] : ['No automated axe violations.']), '',
    '## Landmark counts', '',
    '| Viewport | Header | Navigation | Main | Footer | H1 |', '| --- | ---: | ---: | ---: | ---: | ---: |',
    ...results.map(result => { const l=result.layout.landmarks; return `| ${result.viewport.name} | ${l.header} | ${l.nav} | ${l.main} | ${l.footer} | ${l.h1} |`; }), '',
    '## Keyboard focus sample', '',
    '| Tab | Element | Accessible text | Visible indicator detected |', '| ---: | --- | --- | --- |',
    ...focusOrder.map((item,index) => `| ${index+1} | ${clean(item.tag)}${item.type ? ` (${clean(item.type)})` : ''} | ${clean(item.text) || '_empty_'} | ${item.visibleIndicator ? 'Yes' : 'No'} |`), '',
    '## Evidence', '',
    '- `mobile-375.png`, `tablet-768.png`, `desktop-1440.png`',
    '- `keyboard-focus.png`',
    '- `audit.json` (complete axe nodes, network errors and console errors)', '',
  ].join('\n');
  fs.writeFileSync(path.join(out, 'README.md'), md);
  console.log(JSON.stringify({verdict, uniqueViolationRules: violations.length, seriousOrCriticalRules: severe.length, breakpoints: results.map(r => ({name:r.viewport.name, overflow:r.layout.horizontalOverflow, axe:r.axe.violations.length, undersized:r.layout.undersized.length}))}, null, 2));
})().catch(error => { console.error(error); process.exitCode = 1; });
