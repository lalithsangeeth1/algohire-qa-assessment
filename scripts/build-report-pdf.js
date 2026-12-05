const fs=require('fs');
const path=require('path');
const MarkdownIt=require('markdown-it');
const {chromium}=require('@playwright/test');

(async()=>{
 const root=path.resolve(__dirname,'..'); const source=fs.readFileSync(path.join(root,'report','report.md'),'utf8'); const md=new MarkdownIt({html:false,linkify:true,typographer:true}); const body=md.render(source);
 const css=`
 @page{size:A4;margin:18mm 16mm 18mm 16mm} *{box-sizing:border-box} body{font-family:Arial,Helvetica,sans-serif;color:#172033;font-size:10.2pt;line-height:1.42;margin:0} h1{font-size:24pt;color:#153a5b;margin:0 0 12pt;border-bottom:3px solid #2f75b5;padding-bottom:8pt} h2{font-size:16pt;color:#1f4e78;margin:18pt 0 7pt;break-after:avoid} h3{font-size:12.5pt;color:#2f5597;margin:12pt 0 5pt;break-after:avoid} p{margin:0 0 7pt} ul,ol{margin:4pt 0 8pt;padding-left:20pt} li{margin:2pt 0} table{width:100%;border-collapse:collapse;margin:8pt 0 12pt;font-size:8.5pt;break-inside:auto} tr{break-inside:avoid} th{background:#1f4e78;color:white;text-align:left;padding:5pt;border:1px solid #d5dce5} td{padding:5pt;border:1px solid #d5dce5;vertical-align:top} tr:nth-child(even) td{background:#f5f8fb} code{font-family:Consolas,monospace;font-size:8.5pt;background:#f1f3f5;padding:1px 3px;border-radius:2px} pre{background:#f4f6f8;border-left:4px solid #2f75b5;padding:8pt;white-space:pre-wrap;break-inside:avoid;font-size:8.4pt} pre code{background:transparent;padding:0} strong{color:#152f46} a{color:#1f5f99;text-decoration:none} blockquote{border-left:4px solid #2f75b5;padding-left:10pt;color:#4a5568} .meta{color:#5b6573} 
 `;
 const html=`<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${body}</body></html>`;
 const browser=await chromium.launch({channel:'chrome',headless:true}); const page=await browser.newPage(); await page.setContent(html,{waitUntil:'load'});
 await page.pdf({path:path.join(root,'report','report.pdf'),format:'A4',printBackground:true,displayHeaderFooter:true,headerTemplate:'<div></div>',footerTemplate:'<div style="font-size:8px;color:#667;width:100%;text-align:center"><span class="pageNumber"></span> / <span class="totalPages"></span></div>',margin:{top:'18mm',right:'16mm',bottom:'20mm',left:'16mm'}});
 const pages=await page.locator('h1,h2,h3').count(); await browser.close(); console.log(JSON.stringify({pdf:path.join(root,'report','report.pdf'),headingCount:pages},null,2));
})().catch(e=>{console.error(e);process.exit(1)});
