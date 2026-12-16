const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const board=process.argv[2]==='board';
const srv=http.createServer((q,s)=>{if(q.url.startsWith('/api/'))return s.writeHead(404).end();s.setHeader('content-type','text/html');s.end(fs.readFileSync(path.join(__dirname,'../public/index.html')))}).listen(0,async()=>{
 const port=srv.address().port;const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route('**/api/*',r=>{const n=r.request().url().split('/api/')[1];const m={books:{exTotal:2440000.5,owed:150000,owedCount:41},crm:{deals:690,won:485,open:49,leads:190},calendar:{total:640,online:300,physical:200},asana:{total:1790}};
  n==='asana'?r.fulfill({status:503,contentType:'application/json',body:'{"error":"Not configured: ASANA_PAT"}'}):r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(m[n])})});
 await p.goto('http://127.0.0.1:'+port+'/#/overview');await p.waitForTimeout(800);
 console.log('chip:',await p.innerText('#live'));console.log((await p.innerText('#livebox')).slice(0,700));
 const tabs=await p.$$eval('#grp a',a=>a.length);await p.goto('http://127.0.0.1:'+port+'/#/fahad');await p.waitForTimeout(300);
 console.log('fahad tabs:',await p.$$eval('#nav a',a=>a.map(x=>x.textContent).join(' | ')));
 await p.goto('http://127.0.0.1:'+port+'/#/fahad');await p.waitForTimeout(300);console.log('fahad page text:',(await p.innerText('#view')).slice(0,120).replace(/\n/g,' '));
 console.log('ERRS',errs);await b.close();srv.close()});
