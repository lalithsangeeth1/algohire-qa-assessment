const { chromium } = require('@playwright/test');

(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  const context=await browser.newContext(); const page=await context.newPage();
  await page.goto('https://automationintesting.online/admin/',{waitUntil:'networkidle',timeout:45000});
  const inputs=page.locator('input'); await inputs.nth(0).fill(process.env.RBP_USERNAME||''); await inputs.nth(1).fill(process.env.RBP_PASSWORD||'');
  await page.getByRole('button',{name:/login/i}).click(); await page.waitForURL(/\/admin\/rooms/,{timeout:10000});
  const list=await context.request.get('https://automationintesting.online/ui-api/room'); const body=await list.json();
  const owned=(body.rooms||[]).filter(r=>r.roomName==='QA003036');
  const outcomes=[]; for(const room of owned){const response=await context.request.delete(`https://automationintesting.online/ui-api/room/${room.roomid}`);outcomes.push({roomid:room.roomid,status:response.status(),body:await response.text()});}
  const verify=await (await context.request.get('https://automationintesting.online/ui-api/room')).json();
  console.log(JSON.stringify({matched:owned.map(r=>r.roomid),outcomes,remaining:(verify.rooms||[]).filter(r=>r.roomName==='QA003036').map(r=>r.roomid)},null,2));
  await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
