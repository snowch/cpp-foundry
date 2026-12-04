// Real release bytes and actual offline compilation: a failed newer release save
// must not misrepresent the still-verified older release's availability.
const {chromium}=require('playwright'),{start}=require('./server.cjs'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
(async()=>{
 const scratch=await fs.mkdtemp(path.join(os.tmpdir(),'cpp-prior-copy-')),{buildOffline}=await import('../tools/offline.mjs');
 const fixture=async name=>{const dir=path.join(scratch,name);await fs.cp('dist',dir,{recursive:true});const html=await fs.readFile(dir+'/index.html','utf8');await fs.writeFile(dir+'/index.html',html.replace('</head>',`<!-- release ${name} --></head>`));return{dir,release:await buildOffline(dir,{commit:name.repeat(40),date:'2026-11-22'})};};
 const a=await fixture('a'),b=await fixture('b');await fs.cp(a.dir+'/releases/'+a.release.id,b.dir+'/releases/'+a.release.id,{recursive:true});const current=path.join(scratch,'current');await fs.symlink(a.dir,current);
 const corrupt=new Set(),blocked=new Set(),{server,url}=await start({root:current,corrupt,blocked}),browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true});
 const evidence='test-results/header-status';await fs.mkdir(evidence,{recursive:true});
 try{
  const context=await browser.newContext({viewport:{width:390,height:900}});await context.addInitScript(()=>localStorage.setItem('cpp-foundry:runner-intro:1','1'));
  const p=await context.newPage();await p.goto(url+'#/lesson/first-program');await p.locator('.source').waitFor();
  await p.locator('#app-status-open').click();await p.locator('#download-update').click();await p.waitForFunction(()=>document.querySelector('#app-status-open .lab-header-badge')?.dataset.badge==='ready',null,{timeout:120000});await p.locator('#app-status-close').click();
  await fs.unlink(current);await fs.symlink(b.dir,current);
  const newer=await context.newPage();await newer.goto(url+'#/lesson/first-program');await newer.waitForFunction(id=>document.querySelector('meta[name=gpu-release]')?.content===id,b.release.id,{timeout:60000});
  await newer.locator('#app-status-open').click();
  const prior=async()=>{await newer.waitForFunction(()=>document.querySelector('#offline-status').textContent.includes('A different version is saved and ready to use offline.'),null,{timeout:60000});await newer.waitForFunction(()=>document.querySelector('#app-status-open .lab-header-badge')?.dataset.badge!=='busy');const state=await newer.locator('#app-status-open .lab-header-badge').getAttribute('data-badge');assert.equal(state,'ready','Verified prior version is still offline available');assert.match(await newer.locator('#app-status-open').getAttribute('aria-label'),/Different version saved offline/);};
  await prior();await newer.screenshot({path:evidence+'/prior-version-ready.png'});
  blocked.add('releases/'+b.release.id+'/compiler/LICENSE');await newer.locator('#download-update').click();
  await newer.waitForFunction(()=>document.querySelector('#app-status-open .lab-header-badge')?.dataset.badge==='ready'&&/Different version saved offline.*paused/i.test(document.querySelector('#app-status-open').getAttribute('aria-label')),null,{timeout:120000});
  await newer.screenshot({path:evidence+'/prior-version-paused-update.png'});
  await newer.locator('#cancel-download').click();
  await newer.waitForFunction(()=>document.querySelector('#app-status-open .lab-header-badge')?.dataset.badge==='ready'&&!/paused/i.test(document.querySelector('#app-status-open').getAttribute('aria-label')),null,{timeout:120000});
  blocked.clear();corrupt.add('releases/'+b.release.id+'/compiler/LICENSE');await newer.locator('#download-update').click();
  await newer.waitForFunction(()=>document.querySelector('#app-status-error').textContent.includes('did not match the release')&&!document.querySelector('#download-update').disabled,null,{timeout:120000});
  await prior();await newer.screenshot({path:evidence+'/prior-version-failed-update.png'});
  await context.setOffline(true);const old=await context.newPage();await old.goto(url+'#/lesson/first-program');await old.waitForFunction(id=>document.querySelector('meta[name=gpu-release]')?.content===id,a.release.id,{timeout:60000});await old.locator('.source').fill('#include <iostream>\nint main(){std::cout<<"prior verified A";}');await old.locator('.run').click();await old.waitForFunction(()=>document.querySelector('.editor').dataset.busy==='false',null,{timeout:120000});assert.equal(await old.locator('.output').textContent(),'prior verified A');
  await old.waitForFunction(()=>document.querySelector('#app-status-open .lab-header-badge')?.dataset.badge==='ready');await old.screenshot({path:evidence+'/prior-version-cold-offline.png'});
  await context.close();
  corrupt.clear();await fs.unlink(current);await fs.symlink(a.dir,current);
  const pendingContext=await browser.newContext({viewport:{width:390,height:900}}),staged=await pendingContext.newPage();
  await staged.goto(url+'#/lesson/first-program');await staged.waitForFunction(id=>document.querySelector('meta[name=gpu-release]')?.content===id,a.release.id);
  await staged.waitForFunction(()=>document.querySelector('#app-status-open .lab-header-badge')?.dataset.badge==='neutral');
  await fs.unlink(current);await fs.symlink(b.dir,current);
  await staged.locator('#app-status-open').click();await staged.locator('#app-status-details').evaluate(el=>el.open=true);await staged.locator('#check-update').click();
  await staged.waitForFunction(()=>document.querySelector('#app-status-summary').textContent==='Update available'&&!document.querySelector('#download-update').disabled,null,{timeout:60000});
  blocked.add('releases/'+b.release.id+'/compiler/LICENSE');await staged.locator('#download-update').click();
  await staged.waitForFunction(()=>document.querySelector('#app-status-open .lab-header-badge')?.dataset.badge==='paused',null,{timeout:120000});
  await staged.locator('#cancel-download').click();await staged.waitForFunction(()=>document.querySelector('#app-status-open .lab-header-badge')?.dataset.badge==='neutral',null,{timeout:120000});
  blocked.clear();await staged.locator('#download-update').click();await staged.locator('#restart-update').waitFor({timeout:120000});
  await staged.waitForFunction(()=>document.querySelector('#app-status-open .lab-header-badge')?.dataset.badge==='ready',null,{timeout:60000});assert.match(await staged.locator('#app-status-open').getAttribute('aria-label'),/ready after restarting/);
  await staged.screenshot({path:evidence+'/pending-verified-only.png'});await pendingContext.close();
  console.log('PASS verified pending-only copy explicitly ready after restarting');
  console.log('PASS newer B prior-copy ready, real wrong-byte update retains A readiness, fresh offline A compiles actual C++20');
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));await fs.rm(scratch,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1});
