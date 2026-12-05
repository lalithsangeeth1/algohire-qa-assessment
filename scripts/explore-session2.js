const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const root=path.resolve(__dirname,'..'); const out=path.join(root,'evidence','exploratory','session-2'); fs.mkdirSync(out,{recursive:true});
const result={charter:'Admin login, room management, booking/report management',startedAt:new Date().toISOString(),actions:[],network:[]};
const redact=s=>String(s||'').replace(/("?(?:password|token|authorization|cookie)"?\s*[:=]\s*")[^"]+/gi,'$1[REDACTED]');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true}); const context=await browser.newContext({viewport:{width:1440,height:900}}); const page=await context.newPage();
 page.on('response',async r=>{if(!r.url().includes('/ui-api/'))return;let body='';try{body=(await r.text()).slice(0,8000)}catch{}result.network.push({at:new Date().toISOString(),method:r.request().method(),url:r.url(),status:r.status(),requestBody:redact(r.request().postData()),responseBody:redact(body)});});
 await page.goto('https://automationintesting.online/admin/',{waitUntil:'networkidle',timeout:45000});
 const inputs=page.locator('input'); await inputs.nth(0).fill('invalid-user'); await inputs.nth(1).fill('invalid-password'); await page.getByRole('button',{name:/login/i}).click(); await page.waitForTimeout(500);
 result.actions.push({action:'Invalid admin login',url:page.url(),text:await page.locator('body').innerText()}); await page.screenshot({path:path.join(out,'invalid-login.png'),fullPage:true});
 await inputs.nth(0).fill(process.env.RBP_USERNAME||''); await inputs.nth(1).fill(process.env.RBP_PASSWORD||''); await page.getByRole('button',{name:/login/i}).click(); await page.waitForURL(/\/admin\/rooms/,{timeout:10000}); await page.waitForLoadState('networkidle');
 result.actions.push({action:'Valid admin login and room inventory',url:page.url(),text:await page.locator('body').innerText()}); await page.screenshot({path:path.join(out,'rooms-before.png'),fullPage:true});
 const suffix=Date.now().toString().slice(-6); const created=[];
 async function createProbe(label,payload){
   const response=await context.request.post('https://automationintesting.online/ui-api/room',{data:payload}); const text=await response.text(); let json;try{json=JSON.parse(text)}catch{}
   result.actions.push({action:label,payload,response:{status:response.status(),body:text}}); if(response.ok()&&json?.roomid)created.push({label,id:json.roomid}); return json;
 }
 const hiddenName='QA'+suffix;
 await createProbe('Create own non-accessible positive-price room',{roomName:hiddenName,type:'Single',accessible:false,roomPrice:123,features:['WiFi'],description:'Fictional QA lifecycle room',image:'https://automationintesting.online/images/room1.jpg'});
 await page.goto('https://automationintesting.online/',{waitUntil:'networkidle'}); const publicText=await page.locator('body').innerText(); result.actions.push({action:'Compare own non-accessible room with public catalogue',roomName:hiddenName,visibleOnPublicPage:publicText.includes(hiddenName),publicApiResponse:result.network.filter(x=>x.url.endsWith('/ui-api/room')).at(-1)?.responseBody}); await page.screenshot({path:path.join(out,'public-after-room-create.png'),fullPage:true});
 const negativeName='QN'+suffix;
 await createProbe('Attempt own negative-price room',{roomName:negativeName,type:'Single',accessible:true,roomPrice:-1,features:['TV'],description:'Negative price validation probe',image:'https://automationintesting.online/images/room1.jpg'});
 await page.goto('https://automationintesting.online/admin/report',{waitUntil:'networkidle'}); result.actions.push({action:'Inspect booking report management',url:page.url(),text:(await page.locator('body').innerText()).slice(0,12000)}); await page.screenshot({path:path.join(out,'report.png'),fullPage:true});
 for(const own of created){const response=await context.request.delete(`https://automationintesting.online/ui-api/room/${own.id}`);result.actions.push({action:'Cleanup own room',label:own.label,id:own.id,status:response.status(),body:await response.text()});}
 await page.goto('https://automationintesting.online/admin/rooms',{waitUntil:'networkidle'}); result.actions.push({action:'Verify own room cleanup',text:await page.locator('body').innerText(),cleanedNames:[hiddenName,negativeName]}); await page.screenshot({path:path.join(out,'rooms-after-cleanup.png'),fullPage:true});
 result.endedAt=new Date().toISOString();result.environment={browser:await browser.version(),os:process.platform,viewport:'1440x900',device:'Desktop'};fs.writeFileSync(path.join(out,'session.json'),JSON.stringify(result,null,2));await browser.close();console.log(JSON.stringify({startedAt:result.startedAt,endedAt:result.endedAt,actions:result.actions.length,created:created.length,cleanups:result.actions.filter(x=>x.action==='Cleanup own room').map(x=>x.status)},null,2));
})().catch(e=>{result.error=e.stack;result.endedAt=new Date().toISOString();fs.writeFileSync(path.join(out,'session.json'),JSON.stringify(result,null,2));console.error(e);process.exit(1)});
