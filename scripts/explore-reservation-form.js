const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

(async () => {
  const out = path.resolve(__dirname, '..', 'evidence', 'exploratory', 'session-1');
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const result = { startedAt: new Date().toISOString(), actions: [], network: [] };
  page.on('response', async r => { if (r.url().includes('/ui-api/')) { let body=''; try{body=(await r.text()).slice(0,8000)}catch{} result.network.push({method:r.request().method(),url:r.url(),status:r.status(),requestBody:r.request().postData(),responseBody:body}); } });
  await page.goto('https://automationintesting.online/reservation/1?checkin=2027-03-12&checkout=2027-03-14', { waitUntil: 'networkidle', timeout: 45000 });
  result.actions.push({ action:'Open reservation form', url:page.url(), text:(await page.locator('body').innerText()).slice(0,16000), fields:await page.locator('input,textarea,select').evaluateAll(nodes=>nodes.map(n=>({tag:n.tagName,type:n.type,name:n.name,id:n.id,placeholder:n.placeholder,required:n.required,value:n.value,min:n.min,max:n.max}))), buttons:await page.locator('button').allInnerTexts() });
  await page.screenshot({path:path.join(out,'reservation-form.png'),fullPage:true});
  const submit=page.getByRole('button',{name:/reserve|book|confirm/i}).last();
  if(await submit.count()){
    const before=result.network.length; await submit.click(); await page.waitForTimeout(500);
    result.actions.push({action:'Submit empty reservation',network:result.network.slice(before),text:(await page.locator('body').innerText()).slice(-8000)});
    await page.screenshot({path:path.join(out,'reservation-empty-submit.png'),fullPage:true});
    const revealedFields = page.locator('input');
    result.actions.push({ action:'Inspect revealed guest fields', fields:await revealedFields.evaluateAll(nodes=>nodes.map(n=>({type:n.type,name:n.name,id:n.id,placeholder:n.placeholder,required:n.required,minLength:n.minLength,maxLength:n.maxLength}))) });
    const beforeValidation=result.network.length;
    await page.getByRole('button',{name:'Reserve Now'}).click(); await page.waitForTimeout(500);
    result.actions.push({action:'Confirm empty guest details',network:result.network.slice(beforeValidation),text:(await page.locator('body').innerText()).slice(-5000)});
    await page.screenshot({path:path.join(out,'reservation-empty-validation.png'),fullPage:true});
  }
  result.endedAt=new Date().toISOString(); result.environment={browser:await browser.version(),os:process.platform,viewport:'1440x900'};
  fs.writeFileSync(path.join(out,'reservation-form.json'),JSON.stringify(result,null,2));
  await browser.close(); console.log(JSON.stringify({startedAt:result.startedAt,endedAt:result.endedAt,actions:result.actions.length,network:result.network.length},null,2));
})().catch(e=>{console.error(e);process.exit(1)});
