const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true}); const context=await browser.newContext(); const page=await context.newPage();
  await page.goto('https://automationintesting.online/admin/',{waitUntil:'networkidle',timeout:45000}); const inputs=page.locator('input');
  await inputs.nth(0).fill(process.env.RBP_USERNAME||''); await inputs.nth(1).fill(process.env.RBP_PASSWORD||''); await page.getByRole('button',{name:/login/i}).click(); await page.waitForURL(/\/admin\/rooms/,{timeout:10000});
  const list=await (await context.request.get('https://automationintesting.online/ui-api/message')).json(); const owned=(list.messages||[]).filter(m=>m.subject==='QA lifecycle 302233'); const outcomes=[];
  for(const message of owned){const r=await context.request.delete(`https://automationintesting.online/ui-api/message/${message.id}`);outcomes.push({id:message.id,status:r.status(),body:await r.text()});}
  const verify=await (await context.request.get('https://automationintesting.online/ui-api/message')).json(); const result={matched:owned.map(m=>m.id),outcomes,remaining:(verify.messages||[]).filter(m=>m.subject==='QA lifecycle 302233').map(m=>m.id),verifiedAt:new Date().toISOString()};
  fs.writeFileSync(path.resolve(__dirname,'..','evidence','exploratory','session-3','cleanup.json'),JSON.stringify(result,null,2)); console.log(JSON.stringify(result,null,2)); await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
