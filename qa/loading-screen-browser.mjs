// Isolated browser regression for the decorative KOVA home-page loader.
// Usage: node qa/loading-screen-browser.mjs [--screenshots-dir <directory>]
// All requests are fulfilled from dist or deliberately held/failed locally.
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,join,extname} from 'node:path';
import {homedir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=name=>readFile(resolve(root,name));
const require=createRequire(import.meta.url);
const paths=[...(process.env.KOVA_PLAYWRIGHT_PATH?[process.env.KOVA_PLAYWRIGHT_PATH]:[]),'.',join(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules')];
const {chromium}=require(require.resolve('playwright',{paths}));
const executablePath=process.env.CHROME_BIN||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined);
const origin='https://kovacompass.app';
const args=process.argv.slice(2);
assert.ok(args.length===0||(args.length===2&&args[0]==='--screenshots-dir'&&args[1]),'Usage: node qa/loading-screen-browser.mjs [--screenshots-dir <directory>]');
const screenshotDir=args.length?resolve(args[1]):null;
const manifest=JSON.parse(await read('dist/build-manifest.json'));
const published=new Set(manifest.files.map(p=>p.path));
const languages=Object.keys(JSON.parse(await read('language-registry.json')));
const csp=(await read('dist/_headers')).toString().match(/Content-Security-Policy: (.+)/)?.[1];
assert.ok(csp,'Public CSP must be available');
assert.match(csp,/\bscript-src 'self';/,'Test under the real same-origin script policy');
const pageFor=lang=>lang==='pl'?'index.html':`index-${lang}.html`;
const urlFor=(lang,hash='')=>origin+(lang==='pl'?'/':'/'+pageFor(lang))+'?lang='+lang+hash;
const logo=`assets/logo.svg?v=${manifest.version}`;

// The static page is the no-script fallback in every language and must not
// advertise an active or focusable overlay if any enhancement fails to load.
assert.equal(languages.length,27);
for(const lang of languages){
  const html=(await read('dist/'+pageFor(lang))).toString();
  const opening=[...html.matchAll(/<([a-z][a-z0-9-]*)\b([^>]*)>/gi)].filter(([, ,attrs])=>attrs.match(/\bclass="([^"]*)"/)?.[1].split(/\s+/).includes('kova-loading'));
  assert.equal(opening.length,1,lang+': one loading screen');
  assert.match(opening[0][2],/\bhidden(?=[\s=>]|$)/,lang+': hidden before JavaScript');
  assert.match(opening[0][2],/\baria-hidden="true"/,lang+': decorative');
  assert.doesNotMatch(html,/<html\b[^>]*\bdata-kova-loading\b/,lang+': no persistent static active state');
  assert.equal([...html.matchAll(/<img\b[^>]*\bdata-kova-loading-image\b[^>]*>/gi)].length,1,lang+': one critical hero image');
  assert.ok(html.slice(opening[0].index,opening[0].index+1000).includes(`src="${logo}"`),lang+': reuses versioned same-origin logo');
}
const homeFiles=new Set(languages.map(pageFor));
for(const name of published)if(name.endsWith('.html')&&!homeFiles.has(name)){
  const html=(await read('dist/'+name)).toString();
  assert.doesNotMatch(html,/\bclass="(?:[^"\s]+\s+)*kova-loading(?:\s+[^"]*)?"|\bdata-kova-loading-image\b/,name+': loader is homepage-only');
}
if(screenshotDir)await mkdir(screenshotDir,{recursive:true});

const heroPath=/^assets\/screenshots\/thumbs\/current-\d{8}-(?:dark|light)-home-(?:360|720)\.webp$/;
const tabletPath=/^assets\/preview\/tablet\/home-(?:dark|light)\.webp$/;
const runtimePath='landing.js';
const minimumMs=3000,capMs=5500;
const contentTypes={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.xml':'application/xml','.webmanifest':'application/manifest+json','.md':'text/plain; charset=utf-8','.txt':'text/plain; charset=utf-8'};
const errors=[],missing=[],external=[],passed=[],screenshots=[],visibleMs={};
const browser=await chromium.launch({executablePath,headless:true,args:['--disable-background-networking']});
const pause=ms=>new Promise(r=>setTimeout(r,ms));

async function fixture({lang='pl',width=1440,theme='light',motion='no-preference',scripts=true,holdHero=false,holdTablet=false,holdRuntime=false}={}){
  const context=await browser.newContext({viewport:{width,height:width>=768?1000:840},isMobile:width<700,hasTouch:width<700,deviceScaleFactor:1,locale:lang,javaScriptEnabled:scripts,reducedMotion:motion,colorScheme:theme});
  const gates={};
  const hold=name=>{
    let release;
    const gate={requests:0,waiting:true,promise:new Promise(r=>{release=r;}),release(value='ok'){gate.waiting=false;release(value);}};
    gates[name]=gate;
    return gate;
  };
  if(holdHero)hold('hero');
  if(holdTablet)hold('tablet');
  if(holdRuntime)hold('runtime');
  await context.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin){external.push(url.href);await route.abort();return;}
    const path=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname.slice(1));
    if(!published.has(path)){if(!path.endsWith('favicon.ico'))missing.push(path);await route.fulfill({status:404,body:''});return;}
    const headers={'Content-Security-Policy':csp,'Cache-Control':'no-store'};
    if(route.request().method()==='HEAD'){await route.fulfill({status:200,body:'',headers});return;}
    const gate=heroPath.test(path)?gates.hero:tabletPath.test(path)?gates.tablet:path===runtimePath?gates.runtime:null;
    if(gate){gate.requests++;if(await gate.promise==='error'){await route.abort('failed');return;}}
    await route.fulfill({path:resolve(root,'dist',path),contentType:contentTypes[extname(path)]??'application/octet-stream',headers});
  });
  if(scripts)await context.addInitScript(()=>{
    const audit={changes:[],pageShows:[],heroReady:[],firstFrame:null,runtimeSettled:[],documentComplete:null,interactions:[]};
    window.__kovaLoaderAudit=audit;
    let previous=false;
    new MutationObserver(()=>{
      const active=!!document.documentElement?.hasAttribute('data-kova-loading');
      if(active!==previous){audit.changes.push({active,at:performance.now()});previous=active;}
    }).observe(document,{attributes:true,attributeFilter:['data-kova-loading'],childList:true,subtree:true});
    window.addEventListener('pageshow',event=>audit.pageShows.push(event.persisted));
    window.addEventListener('kova:runtime-settled',()=>audit.runtimeSettled.push(performance.now()));
    document.addEventListener('readystatechange',()=>{if(document.readyState==='complete')audit.documentComplete=performance.now();});
    const observeVisibleFrame=()=>{
      const loader=document.querySelector('.kova-loading');
      if(loader&&document.documentElement.hasAttribute('data-kova-loading')&&loader.getClientRects().length&&getComputedStyle(loader).visibility==='visible'&&Number(getComputedStyle(loader).opacity)>0){audit.firstFrame=performance.now();return;}
      if(!audit.changes.some(change=>!change.active))requestAnimationFrame(observeVisibleFrame);
    };
    requestAnimationFrame(observeVisibleFrame);
    document.addEventListener('click',event=>{
      if(event.target?.closest?.('#top a[href="#video-demo"]'))audit.interactions.push({type:'hero-cta',trusted:event.isTrusted});
    },true);
    for(const name of ['load','error'])document.addEventListener(name,event=>{
      if(event.target?.matches?.('[data-kova-loading-image]'))audit.heroReady.push({event:name,at:performance.now()});
    },true);
  });
  const p=await context.newPage();p.setDefaultTimeout(5000);
  p.on('pageerror',error=>errors.push(error.message));
  const open=async(hash='',waitUntil='domcontentloaded')=>{await p.goto(urlFor(lang,hash),{waitUntil,timeout:15000});};
  const close=async()=>{for(const gate of Object.values(gates))if(gate.waiting)gate.release();await context.close();};
  return {p,gates,hold,open,close};
}

async function heldHero({p,gates}){
  await p.waitForFunction(()=>{const img=document.querySelector('[data-kova-loading-image]');return !!img&&!img.complete;});
  for(let i=0;i<30&&gates.hero.requests===0;i++)await pause(20);
  assert.ok(gates.hero.requests>0&&gates.hero.waiting,'Native hero image request actually held');
}
async function show(p,{motion=true}={}){
  await p.waitForFunction(()=>Number.isFinite(window.__kovaLoaderAudit?.firstFrame),null,{timeout:3600});
  await p.waitForFunction(()=>{const img=document.querySelector('.kova-loading img');return img?.complete&&img.naturalWidth>0;});
  const state=await p.evaluate(()=>{
    const loader=document.querySelector('.kova-loading'),img=loader.querySelector('img');
    const motion=[loader,...loader.querySelectorAll('*')].some(n=>[null,'::before','::after'].some(pseudo=>getComputedStyle(n,pseudo).animationName!=='none'));
    const state=window.__kovaLoaderAudit;
    return {start:state.firstFrame,marker:state.changes.find(change=>change.active)?.at,active:document.documentElement.hasAttribute('data-kova-loading'),decorative:loader.getAttribute('aria-hidden'),motion,logo:img.currentSrc,clip:document.documentElement.scrollWidth>document.documentElement.clientWidth+1,blocksFocus:loader.contains(document.activeElement)};
  });
  assert.ok(state.active&&state.marker>=0&&state.start>=state.marker,'Branded loader becomes visible on full home entry: '+JSON.stringify(state));
  assert.equal(state.blocksFocus,false);
  assert.equal(state.decorative,'true');assert.equal(state.motion,motion,motion?'Logo/loading animation configured':'Reduced-motion preference shows a completely static mark');
  assert.equal(state.logo,origin+'/'+logo);assert.equal(state.clip,false);
  return state;
}
async function hidden(p){
  await p.waitForFunction(()=>{const loader=document.querySelector('.kova-loading');return !document.documentElement.hasAttribute('data-kova-loading')&&(!loader||!loader.getClientRects().length||getComputedStyle(loader).visibility==='hidden');},null,{timeout:6500});
}
async function timing(p,{expectCap=false,readyOn=null}={}){
  const trace=await p.evaluate(()=>{
    const {firstFrame,heroReady,runtimeSettled,documentComplete,changes}=window.__kovaLoaderAudit;
    return {firstFrame,heroReady,runtimeSettled,documentComplete,changes,end:changes.find(change=>!change.active)?.at};
  });
  const visibleFor=trace.end-trace.firstFrame;
  const diagnostic=JSON.stringify({...trace,visibleFor});
  assert.ok(visibleFor>=minimumMs-50,'Full minimum elapsed with logo rendered: '+diagnostic);
  assert.ok(visibleFor<=(expectCap?capMs+450:capMs-200),'Overlay is bounded: '+diagnostic);
  assert.equal(trace.changes.filter(change=>change.active).length,1,'One overlay entry per navigation');
  if(expectCap)assert.ok(visibleFor>=capMs-100,'Timeout waits for the bounded readiness window: '+diagnostic);
  if(readyOn){
    const ready=readyOn==='runtime'?trace.runtimeSettled[0]:readyOn==='eager resources'?trace.documentComplete:trace.heroReady.find(event=>event.event===readyOn)?.at;
    assert.ok(ready>=trace.firstFrame+minimumMs-75,'Test held '+readyOn+' past normal duration: '+diagnostic);
    assert.ok(trace.end>=ready-10&&trace.end-ready<=400,'Overlay releases promptly after '+readyOn+' settles: '+diagnostic);
  }
  return Math.round(visibleFor);
}
async function atElapsed(p,ms){
  await p.waitForFunction(ms=>performance.now()-window.__kovaLoaderAudit.firstFrame>=ms,ms,{timeout:ms+2000});
  assert.ok(await p.evaluate(()=>document.documentElement.hasAttribute('data-kova-loading')),'Loader remains active while page needs more time');
}
async function controlsReady(p){
  await p.waitForFunction(()=>{
    const link=document.querySelector('#top a[href="#video-demo"]');
    return link&&!link.closest('[inert]')&&!document.querySelector('.skip-link')?.closest('[inert]');
  });
}
async function neverShown(p){
  await hidden(p);
  const state=await p.evaluate(()=>{
    const hero=document.querySelector('[data-kova-loading-image]'),navigation=performance.getEntriesByType('navigation')[0];
    return {changes:window.__kovaLoaderAudit?.changes??[],dcl:navigation?.domContentLoadedEventStart,hero:performance.getEntriesByName(hero?.currentSrc??'').map(e=>({start:e.startTime,end:e.responseEnd})),complete:hero?.complete};
  });
  assert.equal(state.changes.some(change=>change.active),false,'No loader activation in this scenario: '+JSON.stringify(state));
  assert.ok(await p.locator('main h1').first().isVisible(),'Static page remains readable');
}
async function photo(p,name){
  if(!screenshotDir)return;
  // Capture the real branded screen once the logo reveal is readable. Still
  // well inside the bounded loading window, with the hero request held.
  const loadState=()=>p.evaluate(()=>{
    const n=document.querySelector('.kova-loading'),s=getComputedStyle(n);
    return {now:performance.now(),timeline:document.timeline.currentTime,changes:window.__kovaLoaderAudit.changes,heroReady:window.__kovaLoaderAudit.heroReady,opacity:s.opacity,visibility:s.visibility,transition:s.transition,active:n.matches('html[data-kova-loading] .kova-loading'),animations:n.getAnimations({subtree:true}).map(a=>[a.playState,a.currentTime]),complete:document.querySelector('[data-kova-loading-image]').complete};
  });
  const samples=[];
  let state;
  for(let i=0;i<16;i++){
    state=await loadState();samples.push(state);
    if(state.active&&Number(state.opacity)>=.98&&state.now-state.changes.find(change=>change.active).at>=460)break;
    await pause(55);
  }
  assert.ok(state.active&&Number(state.opacity)>=.98,'Branded screenshot phase not reached: '+JSON.stringify(samples));
  const path=join(screenshotDir,name+'.png');
  await p.screenshot({path,animations:'allow'});screenshots.push(path);
}

try{
  {
    const run=await fixture();
    try{
      await run.open();await show(run.p);
      const cta=run.p.locator('#top a[href="#video-demo"]');
      const before=await run.p.evaluate(()=>{
        const cta=document.querySelector('#top a[href="#video-demo"]');
        cta.focus();
        return {inert:!!cta.closest('[inert]'),focused:document.activeElement===cta};
      });
      assert.deepEqual(before,{inert:true,focused:false},'Underlying controls cannot take focus while loading');
      const box=await cta.boundingBox();
      assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width/2<1440&&box.y+box.height/2<1000,'Test clicks the actual covered hero link');
      await run.p.mouse.click(box.x+box.width/2,box.y+box.height/2);
      await run.p.keyboard.press('Tab');await run.p.keyboard.press('Enter');
      await run.p.mouse.wheel(0,600);
      await run.p.keyboard.press('PageDown');
      await pause(125);
      const blocked=await run.p.evaluate(()=>({hash:location.hash,events:window.__kovaLoaderAudit.interactions,focusOutsideLoader:document.activeElement!==document.body&&document.activeElement!==document.documentElement,stillActive:document.documentElement.hasAttribute('data-kova-loading'),scroll:scrollY}));
      assert.deepEqual(blocked,{hash:'',events:[],focusOutsideLoader:false,stillActive:true,scroll:0},'Pointer and keyboard cannot activate or scroll the covered page');
      await hidden(run.p);visibleMs.fast=await timing(run.p);
      assert.ok(visibleMs.fast<=minimumMs+550,'Ready home waits for the minimum only');
      await controlsReady(run.p);
      await run.p.keyboard.press('Tab');
      assert.ok(await run.p.evaluate(()=>document.activeElement?.matches('a.skip-link')),'After loading, first Tab reaches the skip link');
      await cta.click();
      await run.p.waitForFunction(()=>location.hash==='#video-demo');
      assert.deepEqual(await run.p.evaluate(()=>window.__kovaLoaderAudit.interactions),[{type:'hero-cta',trusted:true}]);
      await pause(225);await hidden(run.p);
      assert.equal(await run.p.evaluate(()=>window.__kovaLoaderAudit.changes.filter(change=>change.active).length),1,'Same-document anchor does not replay loader');
      await run.p.reload({waitUntil:'domcontentloaded'});await show(run.p);await hidden(run.p);
      visibleMs.reload=await timing(run.p);
      passed.push('ready home waits for three seconds; no input passes through; interaction resumes; reload replays');
    }finally{await run.close();}
  }
  {
    const run=await fixture({holdHero:true});
    try{
      await run.open();await heldHero(run);await show(run.p);
      await atElapsed(run.p,minimumMs+300);
      run.gates.hero.release();
      await run.p.waitForFunction(()=>document.querySelector('[data-kova-loading-image]')?.naturalWidth>0);
      await hidden(run.p);visibleMs.slowImage=await timing(run.p,{readyOn:'load'});
      passed.push('loader waits for a slow critical image');
    }finally{await run.close();}
  }
  {
    const run=await fixture({holdTablet:true});
    try{
      await run.open();await show(run.p);
      assert.ok(run.gates.tablet.requests>0&&run.gates.tablet.waiting,'Eager tablet image request actually held');
      await run.p.waitForFunction(()=>document.querySelector('[data-kova-loading-image]')?.naturalWidth>0);
      await atElapsed(run.p,minimumMs+300);run.gates.tablet.release();
      await hidden(run.p);visibleMs.eagerResources=await timing(run.p,{readyOn:'eager resources'});
      passed.push('loader waits for other eager page assets');
    }finally{await run.close();}
  }
  {
    const run=await fixture({lang:'ar',width:320,theme:'dark',holdHero:true});
    try{
      await run.open();await heldHero(run);await show(run.p);
      assert.equal(await run.p.locator('html').getAttribute('dir'),'rtl');
      run.gates.hero.release('error');
      await run.p.waitForFunction(()=>{const img=document.querySelector('[data-kova-loading-image]');return img?.complete&&img.naturalWidth===0;});
      await hidden(run.p);visibleMs.imageError=await timing(run.p);
      assert.ok(visibleMs.imageError<=minimumMs+550,'Broken image is treated as settled; waits only the minimum');
      assert.ok(await run.p.locator('main h1').isVisible());
      passed.push('critical image failure releases at the minimum on dark mobile RTL');
    }finally{await run.close();}
  }
  {
    const run=await fixture({holdHero:true});
    try{
      await run.open();await heldHero(run);await show(run.p);
      await hidden(run.p);
      assert.equal(await run.p.evaluate(()=>document.querySelector('[data-kova-loading-image]').complete),false,'Hard deadline clears loader while critical image is still pending');
      visibleMs.cap=await timing(run.p,{expectCap:true});
      await controlsReady(run.p);
      run.gates.hero.release();passed.push('hard deadline while critical image remains pending');
    }finally{await run.close();}
  }
  {
    const run=await fixture({holdRuntime:true});
    try{
      await run.open('','commit');await show(run.p);
      await run.p.waitForFunction(()=>document.querySelector('[data-kova-loading-image]')?.naturalWidth>0);
      assert.ok(run.gates.runtime.requests===1&&run.gates.runtime.waiting,'Real published landing runtime request held');
      await atElapsed(run.p,minimumMs+300);run.gates.runtime.release();
      await hidden(run.p);visibleMs.slowRuntime=await timing(run.p,{readyOn:'runtime'});
      passed.push('loader waits for the generated runtime on a slow connection');
    }finally{await run.close();}
  }
  for(const entry of [
    {key:'reducedMotion',name:'reduced motion uses a static loader for the same duration',profile:{motion:'reduce'},motion:false},
    {key:'directFragment',name:'direct fragment shows loader and then reveals the requested section',profile:{lang:'en'},hash:'#features',motion:true}
  ]){
    const run=await fixture(entry.profile);
    try{
      await run.open(entry.hash);await show(run.p,{motion:entry.motion});
      await hidden(run.p);visibleMs[entry.key]=await timing(run.p);
      if(entry.hash){
        assert.equal(new URL(run.p.url()).hash,entry.hash);
        await run.p.waitForFunction(hash=>{const target=document.querySelector(hash),top=target?.getBoundingClientRect().top;return top>=0&&top<innerHeight;},entry.hash);
      }
      passed.push(entry.name);
    }finally{await run.close();}
  }
  {
    const run=await fixture({lang:'ar',width:320,theme:'dark',scripts:false,holdHero:true});
    try{
      await run.open();await heldHero(run);await pause(360);await neverShown(run.p);await controlsReady(run.p);
      run.gates.hero.release();passed.push('JavaScript disabled leaves the static home immediately usable');
    }finally{await run.close();}
  }
  {
    const run=await fixture();
    try{
      await run.open();await run.p.waitForLoadState('load');await hidden(run.p);
      const oldStarts=await run.p.evaluate(()=>window.__kovaLoaderAudit.changes.filter(change=>change.active).length);
      const homeUrl=run.p.url();
      await run.p.evaluate(()=>scrollTo({top:900,behavior:'instant'}));
      const y=await run.p.evaluate(()=>scrollY);assert.ok(y>0,'Meaningful home scroll to restore');
      await run.p.goto(`${origin}/contact.html?lang=pl`,{waitUntil:'domcontentloaded'});
      assert.equal(await run.p.locator('.kova-loading').count(),0,'No loader on secondary page');
      assert.ok(await run.p.locator('main h1').first().isVisible());
      const gate=run.hold('hero');
      const back=await run.p.goBack({waitUntil:'domcontentloaded',timeout:15000});
      assert.equal(run.p.url(),homeUrl,'History returns to the actual resolved home URL (response: '+(back?.url()??'cached')+')');
      assert.equal(await run.p.locator('[data-kova-loading-image]').count(),1,'History returns to the homepage');
      await pause(360);await hidden(run.p);
      const restore=await run.p.evaluate(()=>({type:performance.getEntriesByType('navigation')[0]?.type,persisted:window.__kovaLoaderAudit.pageShows.includes(true)}));
      assert.ok(restore.type==='back_forward'||restore.persisted,'Actual history navigation or BFCache restoration: '+JSON.stringify(restore));
      if(!restore.persisted)await neverShown(run.p);
      else assert.equal(await run.p.evaluate(()=>window.__kovaLoaderAudit.changes.filter(change=>change.active).length),oldStarts,'Restored cached page must not replay overlay');
      gate.release();
      await run.p.waitForFunction(y=>Math.abs(scrollY-y)<5,y);
      passed.push('secondary page unchanged; back navigation and restored scroll skip loader');
    }finally{await run.close();}
  }
  if(screenshotDir)for(const [name,profile] of [
    ['loader-desktop-light',{}],
    ['loader-mobile-rtl-dark',{lang:'ar',width:320,theme:'dark'}]
  ]){
    // Screenshots can be slower than the loader deadline on a busy machine.
    // Keep visual evidence separate from the event-timing assertions above.
    const run=await fixture({...profile,holdHero:true});
    try{
      await run.open();await heldHero(run);await show(run.p);await photo(run.p,name);
      run.gates.hero.release();
    }finally{await run.close();}
  }
  assert.deepEqual(errors,[],'No uncaught exceptions');
  assert.deepEqual(missing,[],'No missing published assets');
  assert.deepEqual(external,[],'No third-party requests');
  console.log(JSON.stringify({result:'PASS',build:manifest.version,languagePages:languages.length,browserCases:passed.length,visibleMs,passed,screenshots}));
}finally{await browser.close();}
