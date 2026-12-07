/* Integration evidence against both real servers; demo DBs only. */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const runtimeModules = process.env.ND2_RUNTIME_MODULES || 'C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1130-87-0_26.1130.87.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules';
const { chromium } = require(path.join(runtimeModules,'playwright'));
const out = path.join(__dirname,'evidence','demo'); fs.mkdirSync(out,{recursive:true});
async function main() {
  const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
  const browser = await chromium.launch({headless:true,...(chrome ? {executablePath:chrome} : {})});
  const results = [];
  try {
    for (const [label,port] of [['before',3101],['after',3102]]) {
      const base = `http://localhost:${port}`;
      async function api(endpoint, options={}) {
        const response = await fetch(base+endpoint,{...options,headers:{'Content-Type':'application/json',...options.headers}});
        return {status:response.status,body:await response.json()};
      }
      const login = await api('/api/auth/login',{method:'POST',body:JSON.stringify({email:'nd2@example.test',password:'Nd2-demo-2026!'})});
      assert.equal(login.status,200); const headers={Authorization:'Bearer '+login.body.token};
      // Re-runs reset only this synthetic user's saved demo job through the API.
      await api('/api/saved-jobs/1',{method:'DELETE',headers});
      const jobs = await api('/api/jobs'); assert.equal(jobs.body.jobs.length,3);
      const filtered = await api('/api/jobs?location=Vilnius&salaryMin=1700&pageSize=1');
      assert.equal(filtered.body.jobs.length,1); assert.equal(filtered.body.jobs[0].title,'JavaScript programuotojas');
      const invalid = await api('/api/jobs?salaryMin=3000&salaryMax=1000'); assert.equal(invalid.status,400);
      const body = {name:' ND2 Mantas ',experience:['Dev'],education:'VU',skills:['JS']};
      const created = await api('/api/cv',{method:'POST',headers,body:JSON.stringify(body)});
      assert.equal(created.status,201); assert.equal(created.body.name,'ND2 Mantas'); assert.equal('updated_at' in created.body,false);
      const listed = await api('/api/cv',{headers}); const cv = listed.body.find(x=>x.id===created.body.id);
      assert.ok(cv); assert.equal('updated_at' in cv,true);
      const updated = await api('/api/cv/'+cv.id,{method:'PUT',headers,body:JSON.stringify({...body,skills:['JS','SQL']})});
      assert.equal(updated.status,200); assert.deepEqual(updated.body.skills,['JS','SQL']); assert.equal('updated_at' in updated.body,false);
      const deleted = await api('/api/cv/'+cv.id,{method:'DELETE',headers}); assert.equal(deleted.status,200);
      const page = await browser.newPage({viewport:{width:1440,height:1000}});
      const pageErrors=[]; const networkErrors=[];
      page.on('pageerror',err=>pageErrors.push(err.message));
      page.on('requestfailed',req=>networkErrors.push({url:req.url(),error:req.failure()?.errorText}));
      await page.addInitScript(token=>localStorage.setItem('jobseeker_jwt',token),login.body.token);
      await page.goto(base+'/',{waitUntil:'domcontentloaded'});
      await page.locator('#jobsCount').filter({hasText:'2 jobs found'}).waitFor();
      assert.equal(await page.locator('#jobGrid .job-card').count(),2);
      await page.locator('#locationFilter').fill('Vilnius');
      await page.locator('#jobsCount').filter({hasText:'1 jobs found'}).waitFor();
      await page.locator('[data-job="save-button"]').first().click();
      await page.locator('#jobsStatus').filter({hasText:'Job saved successfully.'}).waitFor();
      await page.waitForLoadState('networkidle');
      await page.screenshot({path:path.join(out,label+'-page.png'),fullPage:true});
      await page.locator('#salaryMinFilter').fill('5000'); await page.locator('#salaryMaxFilter').fill('1000');
      await page.locator('#jobsStatus').filter({hasText:'Minimum salary cannot be greater than maximum salary.'}).waitFor();
      assert.equal(await page.locator('#jobGrid .job-card').count(),0);
      const saved = await api('/api/saved-jobs',{headers}); assert.equal(saved.status,200);
      assert.equal(pageErrors.length,0);
      const mapLoaded = await page.evaluate(()=>Boolean(window.L));
      results.push({label,port,checks:['real login','3 API jobs including null location','2 visible UI jobs','SQL filters and pagination','invalid salary HTTP 400','CV create/list/update/delete','updated_at response asymmetry','UI location filter','UI authenticated save','UI invalid salary','no JS page errors'],mapLibraryLoaded:mapLoaded,networkErrors,apiShape:{jobs:jobs.body,pagination:filtered.body.pagination,invalid:invalid.body},pageErrors});
      await page.close();
    }
    assert.deepEqual(results[0].apiShape,results[1].apiShape);
    fs.writeFileSync(path.join(out,'smoke.json'),JSON.stringify({node:process.version,result:'passed',results},null,2));
    console.log(JSON.stringify({result:'passed',versions:results.map(({label,checks,mapLibraryLoaded,networkErrors})=>({label,checks:checks.length,mapLibraryLoaded,failedRequests:networkErrors.length}))},null,2));
  } finally { await browser.close(); }
}
main().catch(err=>{console.error(err);process.exitCode=1;});
