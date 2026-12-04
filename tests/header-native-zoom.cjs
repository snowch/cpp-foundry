// Native browser page zoom through Chromium Settings (not CSS zoom or viewport emulation).
const{chromium}=require('playwright'),{start}=require('./server.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
(async()=>{
 const {server,url}=await start({root:'.build/site'});
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'foundry-zoom-'));
 const context=await chromium.launchPersistentContext(profile,{executablePath:process.env.CHROMIUM_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':chromium.executablePath()),headless:true,viewport:null,args:['--window-size=1440,900']});
 const results=[],output='test-results/header-status';fs.mkdirSync(output,{recursive:true});
 try{
  const settings=await context.newPage();await settings.goto('chrome://settings/appearance');
  const zoom=settings.locator('#zoomLevel');await zoom.selectOption('2');assert.equal(await zoom.inputValue(),'2');await settings.screenshot({path:output+'/native-zoom-setting.png'});
  const page=await context.newPage();await page.goto(url+'#/lesson/first-program');await page.locator('.source').waitFor();
  for(const theme of ['light','dark']){
   if(await page.locator('html').getAttribute('data-theme')!==theme)await page.locator('#theme').click();
   const g=await page.evaluate(()=>({viewport:innerWidth,dpr:devicePixelRatio,scroll:document.documentElement.scrollWidth,controls:[...document.querySelectorAll('header button.lab-header-control,header button.lab-header-runner')].map(e=>({text:e.innerText,rect:e.getBoundingClientRect().toJSON()}))}));
   assert.equal(g.dpr,2);assert(g.scroll<=g.viewport);assert(g.controls.every(c=>c.rect.right<=g.viewport&&!c.text.includes('\n')&&c.rect.height>=44));results.push({theme,...g});await page.screenshot({path:output+'/native-200-'+theme+'.png'});
  }
  console.log('PASS native Chromium Settings 200%, DPR=2, no overflow in either theme');
 }finally{fs.writeFileSync(output+'/native-zoom.json',JSON.stringify(results,null,2));await context.close();fs.rmSync(profile,{recursive:true,force:true});await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
