const fs=require('fs');
const path=require('path');
const ExcelJS=require('exceljs');
const root=path.resolve(__dirname,'..');
const required=['README.md','FINAL-STATUS.md','WALKTHROUGH.md','report/report.md','report/report.pdf','test-cases/test-cases.xlsx','api/collection.json','api/environment.json','api/README.md','sql/schema-and-seed.sql','sql/queries.sql','sql/README.md','automation/README.md','automation/playwright.config.js','evidence/api/newman-results.json','evidence/automation/playwright-results.json'];
(async()=>{
 const errors=[]; for(const file of required)if(!fs.existsSync(path.join(root,file)))errors.push(`Missing ${file}`);
 const wb=new ExcelJS.Workbook(); await wb.xlsx.readFile(path.join(root,'test-cases','test-cases.xlsx')); const ws=wb.getWorksheet('Test Cases'); const headers=ws.getRow(1).values.slice(1); const rows=[]; ws.eachRow((row,n)=>{if(n>1)rows.push(Object.fromEntries(headers.map((h,i)=>[h,row.getCell(i+1).value])));});
 if(rows.length!==35)errors.push(`Workbook cases ${rows.length}`); if(rows.filter(r=>r['Automation Candidate']==='Yes').length!==8)errors.push('Automation candidate count');
 const requiredTypes={UI:5,UX:5,Functional:12,'Negative and edge':7,Integration:3,'Non-functional':3}; for(const [type,count] of Object.entries(requiredTypes))if(rows.filter(r=>r.Type===type).length!==count)errors.push(`Type ${type}`);
 for(const r of rows){const p=r['Evidence Path'];if(p&&!fs.existsSync(path.join(root,p)))errors.push(`Missing evidence ${r['Test ID']}: ${p}`);}
 const collection=JSON.parse(fs.readFileSync(path.join(root,'api','collection.json')));if(collection.item.length<15)errors.push('Collection request count');
 const env=JSON.parse(fs.readFileSync(path.join(root,'api','environment.json')));for(const key of ['username','password','token','bookingId'])if(env.values.find(v=>v.key===key)?.value)errors.push(`Environment ${key} not blank`);
 const report=fs.readFileSync(path.join(root,'report','report.md'),'utf8');const bugCount=(report.match(/^### BUG-/gm)||[]).length;if(bugCount<8)errors.push(`Bug count ${bugCount}`);
 if(fs.statSync(path.join(root,'report','report.pdf')).size<10000)errors.push('PDF unexpectedly small');
 const evidence=JSON.parse(fs.readFileSync(path.join(root,'evidence','api','newman-results.json')));if(evidence.executions.length!==23)errors.push('Newman execution count');
 const forbidden=['YDqfj3Pd'+'1q1Z6qjZ','"password":'+'"password"','"password":'+'"pass'+'word123"'];
 function scan(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){if(['node_modules','.git'].includes(e.name))continue;const p=path.join(dir,e.name);if(e.isDirectory())scan(p);else if(/\.(md|json|js|sql|txt)$/i.test(e.name)){const t=fs.readFileSync(p,'utf8');for(const s of forbidden)if(t.includes(s))errors.push(`Sensitive literal in ${path.relative(root,p)}`);}}}
 scan(root); const summary={requiredFiles:required.length,testCases:rows.length,automationCandidates:rows.filter(r=>r['Automation Candidate']==='Yes').length,collectionRequests:collection.item.length,verifiedBugs:bugCount,newmanAssertions:evidence.summary.assertions,errors}; console.log(JSON.stringify(summary,null,2)); if(errors.length)process.exit(1);
})().catch(e=>{console.error(e);process.exit(1)});

