// Real browser checks against the built, local-only site (no signed-in profile).
// Usage: node qa/device-showcase-browser.mjs http://127.0.0.1:4174 [preview-image-folder]
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {homedir} from 'node:os';
import {createRequire} from 'node:module';

const origin=new URL(process.argv[2]||'http://127.0.0.1:4174').origin,out=process.argv[3];
assert.ok(['127.0.0.1','localhost','[::1]'].includes(new URL(origin).hostname),'Use a local build');
const require=createRequire(import.meta.url);
const paths=[...(process.env.KOVA_PLAYWRIGHT_PATH?[process.env.KOVA_PLAYWRIGHT_PATH]:[]),'.',join(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules')];
const {chromium}=require(require.resolve('playwright',{paths}));
const executablePath=process.env.CHROME_BIN||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined);
const browser=await chromium.launch({executablePath,headless:true,args:['--disable-background-networking']});
const sourceHero=process.argv.includes('--source-hero');
const cases=[],errors=[],bad=[];
if(out)await mkdir(out,{recursive:true});
try {
  for(const [width,os,js,lang] of [[1440,'light',true,'en'],[390,'dark',true,'en'],[320,'dark',true,'ar'],[320,'dark',false,'en'],[740,'light',false,'en']]){
    if(sourceHero&&(!js||lang!=='en'))continue;
    const height=width>800?1000:874;
    const ctx=await browser.newContext({viewport:{width,height},colorScheme:os,javaScriptEnabled:js,locale:lang,reducedMotion:'reduce'});
    await ctx.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    await ctx.addCookies([{name:'kova_cookie_consent_v2',value:'essential',url:origin}]);
    const p=await ctx.newPage();p.on('pageerror',err=>errors.push(err.message));
    p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(origin))bad.push([r.status(),r.url()]);});
    const pageUrl=sourceHero?origin+'/index.html?lang='+lang:origin+'/index-'+lang+'.html';
    await p.goto(pageUrl,{waitUntil:'networkidle'});
    assert.equal(await p.locator('html').getAttribute('lang'),lang,'Verify language of actual preview');
    async function checkStage(theme){
      await p.waitForFunction(theme=>{
        const visible=[...document.querySelectorAll('.device-collection img')].filter(n=>n.getClientRects().length);
        return visible.length===2&&visible.every(n=>n.complete&&n.naturalWidth>0&&n.currentSrc.includes('-'+theme));
      },theme,{timeout:10000});
      const state=await p.evaluate(()=>{
        const bounds=el=>{const r=el.getBoundingClientRect();return [r.left,r.right,r.top,r.bottom];};
        const el=s=>[...document.querySelectorAll(s)].find(n=>n.getClientRects().length);
        const tablet=el('.hero-tablet'),phone=el('.device-collection .hero-device'),watch=el('.hero-watch-link');
        return {width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,
          tablet:bounds(tablet),phone:bounds(phone),watch:bounds(watch),href:tablet.getAttribute('href'),
          bezel:getComputedStyle(watch.querySelector('.wear-face')).backgroundImage,
          crops:[tablet,phone].map(n=>{const img=n.querySelector('img');return [img.clientWidth/img.clientHeight,img.naturalWidth/img.naturalHeight];})};
      });
      assert.equal(state.width,state.scroll,'No horizontal overflow');
      assert.ok(state.bezel.includes('home-'+theme+'.webp')&&state.href.includes('home-'+theme+'.webp'),'Watch face and original tablet match the thumbnails');
      for(const box of [state.tablet,state.phone,state.watch])assert.ok(box[0]>=-1&&box[1]<=state.width+1,'Device inside viewport');
      for(const [rendered,native] of state.crops)assert.ok(Math.abs(rendered-native)<.025,'Never stretch native captures');
      assert.ok(state.tablet[1]-state.tablet[0]>state.phone[1]-state.phone[0]&&state.phone[3]>state.tablet[3]&&state.watch[0]>state.phone[0],'Tablet in back, phone and watch in front');
    }
    const initial=os==='light'?'dark':'light';
    await checkStage(initial);
    if(js&&lang==='en'&&out)await p.locator('.product-hero').screenshot({path:resolve(out,(width>800?'desktop':'mobile')+'-website-'+os+'-devices-'+initial+'.png'),animations:'disabled'});
    if(!js){
      const links=p.locator('#all-screens figure a:visible');assert.equal(await links.count(),8);
      for(const link of await links.all())assert.ok((await link.getAttribute('href')).includes('-'+initial+'-'));
      // Follow a real full-size PNG, not a desktop-only JS overlay.
      await links.first().click();await p.waitForURL('**/*-'+initial+'-home.png*');
    }else{
      const setMode=async mode=>{const picker=p.locator('.theme-picker');await picker.locator('summary').click();await picker.locator('input[value="'+mode+'"]').check();};
      const alternate=initial==='dark'?'light':'dark';
      await setMode(os==='light'?'dark':'light');await checkStage(alternate);
      if(lang==='en'&&out)await p.locator('.product-hero').screenshot({path:resolve(out,(width>800?'desktop':'mobile')+'-website-'+initial+'-devices-'+alternate+'.png'),animations:'disabled'});
      if(sourceHero){cases.push({width,os,js,lang});await ctx.close();continue;}
      await p.emulateMedia({colorScheme:os==='light'?'dark':'light'});await checkStage(alternate);
      await p.locator('.hero-tablet:visible').click({position:{x:32,y:28}});
      await p.waitForFunction(t=>{const n=document.querySelector('.lightbox img');return n?.complete&&n.naturalWidth>0&&n.src.includes('home-'+t+'.webp');},alternate);
      await p.keyboard.press('Escape');
      await p.evaluate(()=>window.KOVA_PHONE_PREVIEW.open());
      await p.waitForFunction(t=>document.querySelector('[data-phone-image]').currentSrc.includes('-'+t+'-home-'),alternate);
      assert.ok((await p.locator('[data-phone-original]').getAttribute('href')).includes('-'+alternate+'-home.png'));
      // Simulate changing the system palette while the same screen is open.
      await setMode('auto');await p.emulateMedia({colorScheme:os});await checkStage(initial);
      await p.waitForFunction(t=>document.querySelector('[data-phone-image]').currentSrc.includes('-'+t+'-home-'),initial);
      const gallery=p.locator('#all-screens figure');assert.equal(await gallery.count(),8);
      for(const link of await gallery.locator('a[data-lightbox]').all())assert.ok((await link.getAttribute('href')).includes('-'+initial+'-'));
    }
    if(!js)await p.goto(pageUrl,{waitUntil:'networkidle'});
    const watchGallery=p.locator('.wear-gallery');
    assert.equal(await watchGallery.locator('a:visible').count(),8,'Primary Wear routes');
    await watchGallery.locator('summary').click();
    assert.equal(await watchGallery.locator('a:visible').count(),12,'Secondary Wear form & detail routes available without JS');
    for(const card of await watchGallery.locator('a:visible').all()){
      const png=await card.getAttribute('href');
      assert.ok(png.endsWith('-'+initial+'.webp')||png.includes('-'+initial+'.webp?v='),png);
      assert.ok((await card.locator('img').getAttribute('alt'))?.trim(),'Screen has a translated name');
    }
    const selected=watchGallery.locator('a:visible').filter({has:p.locator('img[src*="/work-break-"]')});
    await selected.click();
    if(js){
      const overlay=p.locator('.lightbox');
      await p.waitForFunction(t=>{const img=document.querySelector('.lightbox img');return img?.complete&&img.naturalWidth===384&&img.src.includes('/wear/work-break-'+t);},initial);
      assert.ok((await overlay.locator('[data-lightbox-counter]').innerText()).includes('/ 13'),'Isolated watch-only lightbox');
      await p.keyboard.press('ArrowRight');await p.waitForFunction(()=>document.querySelector('.lightbox img').src.includes('/wear/overview-'));
      await p.keyboard.press('Escape');
      if(out&&lang==='en'){
        // Keep the entire section below the real sticky navigation. An element
        // screenshot otherwise scrolls an oversized section underneath it.
        const galleryHeight=Math.ceil((await watchGallery.boundingBox()).height);
        await p.setViewportSize({width,height:Math.max(height,galleryHeight+240)});
        await watchGallery.locator('h3').click();
        await watchGallery.evaluate(node=>window.scrollTo({top:window.scrollY+node.getBoundingClientRect().top-135,behavior:'instant'}));
        await p.mouse.move(1,1);
        await watchGallery.screenshot({path:resolve(out,'wear-gallery-'+width+'-website-'+os+'.png'),animations:'disabled'});
        await p.setViewportSize({width,height});
      }
    }else await p.waitForURL('**/wear/work-break-'+initial+'.webp*');
    cases.push({width,os,js,lang});await ctx.close();
  }
  assert.deepEqual(errors,[],'Uncaught browser errors');assert.deepEqual(sourceHero?bad.filter(([,url])=>/\/(?:tablet|wear)\/home-|\/current-\d{8}-(?:light|dark)-home(?:-|\.)/.test(url)):bad,[],'Failed same-site requests in scope');
  console.log(JSON.stringify({result:'PASS',scope:sourceHero?'source hero only':'complete built gallery',cases,previewDirectory:out||null}));
} finally { await browser.close(); }
