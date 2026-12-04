const{chromium}=require('playwright'),{start}=require('./server.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
const path=require('node:path');
const options={executablePath:process.env.CHROMIUM_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':chromium.executablePath()),headless:true};
(async()=>{
 const corrupt=new Set();const {server,url}=await start({root:'.build/site',corrupt}),browser=await chromium.launch(options);
 const output='test-results/header-status';fs.mkdirSync(output,{recursive:true});
 const record=[];
 try {
  const context=await browser.newContext({viewport:{width:390,height:900},reducedMotion:'reduce',hasTouch:true});
  await context.addInitScript(()=>localStorage.setItem('cpp-foundry:runner-intro:1','1'));
  const page=await context.newPage();await page.goto(url+'#/lesson/first-program');await page.locator('.source').waitFor();await page.waitForFunction(()=>navigator.serviceWorker.controller);
  async function status(page,control,state,label){
   const button=page.locator(control),badge=button.locator('.lab-header-badge');
   await badge.filter({has:page.locator('svg')}).waitFor();
   await page.waitForFunction(([control,state])=>document.querySelector(control+' .lab-header-badge')?.dataset.badge===state,[control,state],{timeout:120000});
   assert.match(await button.getAttribute('aria-label'),label);
   assert.equal(await page.locator('.lab-header-announcement[role=status]').count(),2);
   const geometry=await button.evaluate(e=>{const b=e.getBoundingClientRect(),v=e.querySelector('.lab-header-visual').getBoundingClientRect(),s=e.querySelector('.lab-header-badge').getBoundingClientRect();return{w:b.width,h:b.height,badge:[s.width,s.height],x:s.right-v.right,y:s.bottom-v.bottom,text:e.innerText,scroll:document.documentElement.scrollWidth,viewport:innerWidth,animation:getComputedStyle(e.querySelector('.lab-header-badge svg')).animationName};});
   assert.deepEqual(geometry.badge,[15,15]);assert(geometry.x>0&&geometry.y>0);assert(geometry.h>=44&&geometry.w>=44);assert(!geometry.text.includes('\n'));assert(geometry.scroll<=geometry.viewport);
   if(state==='busy')assert.equal(geometry.animation,'none');
   record.push({control,state,geometry});
  }
  const runner=(p,s,l)=>status(p,'#code-runner-open',s,l),offline=(p,s,l)=>status(p,'#app-status-open',s,l);
  const snap=async(name,p=page)=>p.screenshot({path:path.join(output,name+'.png')});
  await runner(page,'neutral',/not initialised/);
  await offline(page,'neutral',/Not downloaded/);
  await page.locator('#code-runner-open').focus();await page.keyboard.press('Enter');await page.locator('#code-runner-dialog').waitFor();
  const panel=page.locator('#code-runner-dialog');
  assert.equal(await panel.evaluate(e=>e.matches(':modal')),false);
  assert.equal(await page.locator('#code-runner-open').getAttribute('aria-expanded'),'true');
  assert.equal(await panel.locator('[data-memory]').textContent(),'0.0 MiB');
  assert.equal(await panel.locator('[data-timing]').textContent(),'No completed run');
  await page.keyboard.press('Escape');assert.equal(await panel.isVisible(),false);
  assert.equal(await page.locator('#code-runner-open').evaluate(e=>e===document.activeElement),true);
  await page.locator('#code-runner-open').click();
  await page.evaluate(()=>window.scrollTo(0,900));await page.waitForFunction(()=>document.querySelector('#code-runner-dialog').getBoundingClientRect().top>=7);
  const box=await panel.boundingBox();assert(box.y>=7&&box.y+box.height<=900);
  await page.keyboard.press('Escape');assert.equal(await panel.isVisible(),false);
  assert(await page.locator('#code-runner-open').evaluate(e=>{const r=e.getBoundingClientRect();return e===document.activeElement&&r.top>=0&&r.bottom<=innerHeight;}));
  await page.locator('#code-runner-open').click();await page.locator('header a.brand').focus();await page.keyboard.press('Enter');await panel.waitFor({state:'hidden'});
  assert.equal(await page.locator('#code-runner-open').getAttribute('aria-expanded'),'false');
  await page.goto(url+'#/lesson/first-program');await page.locator('.source').waitFor();
  await page.locator('#code-runner-open').click();await panel.locator('[data-start]').focus();await page.keyboard.press('Enter');
  await page.waitForFunction(()=>document.activeElement.matches('#code-runner-dialog [data-stop]'));
  await runner(page,'busy',/busy/);await snap('starting');
  await runner(page,'ready',/ready/);assert.equal(await panel.locator('[data-timing]').textContent(),'No completed run');
  await panel.locator('[data-stop]').focus();await page.keyboard.press('Enter');await page.waitForFunction(()=>document.activeElement.matches('#code-runner-dialog [data-start]'));
  assert.equal(await panel.locator('[data-memory]').textContent(),'0.0 MiB');
  await page.keyboard.press('Enter');await runner(page,'ready',/ready/);
  await page.locator('#code-runner-dialog [data-close]').click();assert.equal(await page.locator('#code-runner-open').evaluate(e=>e===document.activeElement),true);await snap('ready');
  const edit=async text=>page.locator('.source').fill(text);
  const run=async()=>{await page.locator('.run').click();await page.waitForFunction(()=>document.querySelector('.editor')?.dataset.busy==='false',null,{timeout:120000});};
  await edit('#include <iostream>\nint main(){std::cout<<"status test";}');await run();assert.match(await page.locator('.output').textContent(),/status test/);await runner(page,'ready',/ready/);
  await edit('int main(){ learner_error; }');await run();assert.match(await page.locator('.run-diagnostic').textContent(),/learner_error/);await runner(page,'ready',/ready/);await snap('learner-error');
  await edit('int main(){return 7;}');await run();assert.match(await page.locator('.status').textContent(),/exit 7/);await runner(page,'ready',/ready/);
  await edit('int main(){volatile int x=0;for(;;){x=1-x;}}');await page.locator('.run').click();await page.waitForFunction(()=>document.querySelector('#runner-summary').textContent==='Running');
  await runner(page,'busy',/busy/);await snap('running');await page.locator('.stop').click();await page.waitForFunction(()=>document.querySelector('.editor')?.dataset.busy==='false',null,{timeout:120000});await runner(page,'neutral',/not initialised/);
  await edit('#include <iostream>\nint main(){std::cout<<"recovered";}');await run();await runner(page,'ready',/ready/);assert.match(await page.locator('.output').textContent(),/recovered/);
  await page.locator('#app-status-open').tap();await page.waitForFunction(()=>!document.querySelector('#download-update').hidden&&!document.querySelector('#download-update').disabled);
  const release=await page.locator('meta[name=gpu-release]').getAttribute('content');
  corrupt.add('releases/'+release+'/compiler/LICENSE');
  await page.locator('#download-update').click();await offline(page,'busy',/Download in progress/);
  await offline(page,'unavailable',/failed|repair/);assert.match(await page.locator('#app-status-error').textContent(),/match the release|verified/i);await snap('offline-terminal-failure');
  corrupt.clear();await page.locator('#download-update').click();

  await offline(page,'ready',/Current offline copy ready/);await page.locator('#app-status-close').click();await snap('offline-ready');
  await context.setOffline(true);const fresh=await context.newPage();await fresh.goto(url+'#/lesson/first-program');await fresh.locator('.source').waitFor();await offline(fresh,'ready',/ready/);await fresh.locator('.run').click();await fresh.waitForFunction(()=>document.querySelector('.editor')?.dataset.busy==='false',null,{timeout:120000});await runner(fresh,'ready',/ready/);await snap('fresh-offline',fresh);await fresh.close();await context.setOffline(false);
  await page.evaluate(async()=>{const base=new URL(document.querySelector('meta[name=gpu-base]').content,location.href),id=document.querySelector('meta[name=gpu-release]').content,cache=await caches.open('cpp-foundry:'+base.href+':release-'+id);await cache.put(new URL('compiler/clang.gz',base),new Response('corrupt'));});
  await page.locator('#app-status-open').click();await page.waitForFunction(()=>document.querySelector('#download-update').textContent==='Repair offline copy');await offline(page,'unavailable',/repair/);if(await page.locator('#retry-update').isVisible())await page.locator('#retry-update').click();await page.waitForFunction(()=>!document.querySelector('#download-update').hidden&&!document.querySelector('#download-update').disabled,null,{timeout:120000});await page.locator('#download-update').click();await offline(page,'ready',/ready/);await page.locator('#app-status-close').click();
  for(const width of [320,360,390,768,1440])for(const theme of ['light','dark']){
    await page.setViewportSize({width,height:900});if(await page.locator('html').getAttribute('data-theme')!==theme)await page.locator('#theme').click();
    await runner(page,'ready',/ready/);await offline(page,'ready',/ready/);
    assert.equal(await page.evaluate(()=>Array.from(document.querySelectorAll('header button.lab-header-control,header button.lab-header-runner')).filter(e=>e.offsetWidth).every(e=>e.getBoundingClientRect().right<=innerWidth)),true);
    await snap(width+'-'+theme);
  }
  await context.close();
  const failure=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce'});await failure.addInitScript(()=>localStorage.setItem('cpp-foundry:runner-intro:1','1'));
  await failure.route('**/compiler/*.gz',r=>r.fulfill({status:503,body:'unavailable'}));const broken=await failure.newPage();await broken.goto(url+'#/lesson/first-program');await broken.locator('.run').click();await broken.getByRole('alertdialog').waitFor({timeout:120000});await runner(broken,'unavailable',/unavailable/);await snap('runtime-unavailable',broken);await broken.keyboard.press('Escape');await failure.unroute('**/compiler/*.gz');await broken.locator('.run').click();await broken.waitForFunction(()=>document.querySelector('.editor')?.dataset.busy==='false',null,{timeout:120000});await runner(broken,'ready',/ready/);await snap('runtime-recovery',broken);await failure.close();
  console.log('PASS compact status: real preparation, ready, normal result, learner error, busy cancellation, genuine asset failure/recovery, offline save/fresh use/repair, responsive and keyboard/touch, reduced motion');
 }finally{fs.writeFileSync(path.join(output,'transitions.json'),JSON.stringify(record,null,2));await browser.close();await new Promise(r=>server.close(r));}
})().catch(error=>{console.error(error);process.exitCode=1;});
