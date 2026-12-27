// Interactive feature explorer plus native no-JavaScript fallback regression.
// A fresh headless browser serves only local dist files; external requests fail.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,join,extname} from 'node:path';
import {homedir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {galleryFeaturePaths,verifyGalleryFeatures} from '../scripts/release-data.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=name=>readFile(resolve(root,name));
const require=createRequire(import.meta.url);
const paths=[...(process.env.KOVA_PLAYWRIGHT_PATH?[process.env.KOVA_PLAYWRIGHT_PATH]:[]),'.',join(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules')];
const {chromium}=require(require.resolve('playwright',{paths}));
const executablePath=process.env.CHROME_BIN||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined);
const origin='https://kovacompass.app';
const csp=(await read('dist/_headers')).toString().match(/Content-Security-Policy: (.+)/)?.[1];
assert.ok(csp,'Public CSP must be available');
const manifest=JSON.parse(await read('dist/build-manifest.json'));
const published=new Set(manifest.files.map(p=>p.path));
const publishedHashes=new Map(manifest.files.map(p=>[p.path,p.sha256]));
const config=JSON.parse(await read('release-config.json'));
const provenance=await verifyGalleryFeatures(JSON.parse(await read(config.presentationEvidence)),read,config);
assert.equal(provenance.screenshots.length,16);
assert.equal(provenance.derivatives.length,32);
const captured=new Map([...provenance.screenshots,...provenance.derivatives].map(p=>[p.asset,p]));
const bundled=JSON.parse((await read('landing.js')).toString().match(/const dictionaries = (\{[\s\S]*?\n\});/)?.[1]);
const translations={pl:bundled.pl,en:bundled.en,ar:JSON.parse(await read('locales/ar.json')).home};
const names={expenses:'Expenses',budgets:'Budgets',goals:'Goals',accounts:'Accounts',payments:'PaymentSuggestions',work:'Work',calendar:'Calendar',reports:'Reports'};
const ids=Object.keys(names);
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.xml':'application/xml','.webmanifest':'application/manifest+json','.md':'text/plain; charset=utf-8','.txt':'text/plain; charset=utf-8'};
const external=[],errors=[],missing=[],passed=[];
const browser=await chromium.launch({executablePath,headless:true,args:['--disable-background-networking']});

try {
  for(const test of [
    {lang:'pl',width:1440,touch:false,scripts:true,theme:'light'},
    {lang:'en',width:1440,touch:false,scripts:true,theme:'dark'},
    {lang:'pl',width:360,touch:true,scripts:true,theme:'dark'},
    {lang:'ar',width:320,touch:true,scripts:true,theme:'light'},
    {lang:'ar',width:320,touch:true,scripts:false,theme:'dark'},
    {lang:'en',width:1440,touch:false,scripts:false,theme:'light'}
  ]){
    const {lang,width,touch,scripts,theme}=test;
    const context=await browser.newContext({viewport:{width,height:width>800?1000:840},locale:lang,hasTouch:touch,isMobile:touch,deviceScaleFactor:1,javaScriptEnabled:scripts,reducedMotion:'reduce',colorScheme:theme});
    await context.route('**/*',async route=>{
      const url=new URL(route.request().url());
      if(url.origin!==origin){external.push(url.href);await route.abort();return;}
      const path=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname.slice(1));
      if(!published.has(path)){if(!path.endsWith('favicon.ico'))missing.push(path);await route.fulfill({status:404,body:''});return;}
      if(route.request().method()==='HEAD'){await route.fulfill({status:200,body:'',headers:{'Content-Security-Policy':csp,'Cache-Control':'no-store'}});return;}
      await route.fulfill({path:resolve(root,'dist',path),contentType:types[extname(path)]??'application/octet-stream',headers:{'Content-Security-Policy':csp,'Cache-Control':'no-store'}});
    });
    const p=await context.newPage();
    p.setDefaultTimeout(15000);
    p.on('pageerror',err=>errors.push(err.message));
    const label=`${lang}/${width}/${scripts?'js':'no-js'}`;
    try{
      await p.goto(origin+(lang==='pl'?'/':'/index-'+lang+'.html')+'?lang='+lang+'#features',{waitUntil:'domcontentloaded',timeout:20000});
      if(scripts)await p.waitForFunction(()=>window.KOVA_ANALYTICS&&document.querySelector('[data-feature-ready]'));
      assert.equal(await p.locator('html').getAttribute('lang'),lang);
      assert.equal(await p.evaluate(()=>matchMedia('(hover: hover) and (pointer: fine)').matches),!touch,label+': actual mouse/touch capabilities');
      if(lang==='ar')assert.equal(await p.locator('html').getAttribute('dir'),'rtl');
      assert.equal(await p.locator('#features .work-highlight').count(),0,label+': no duplicate separate work highlight');
      const cards=p.locator('#features details.feature-card[data-feature-preview]');
      const card=id=>p.locator(`#features details.feature-card[data-feature-preview="${id}"]`);
      const waitOpen=async(id,value)=>p.waitForFunction(({id,value})=>document.querySelector(`#features details[data-feature-preview="${id}"]`)?.open===value,{id,value});
      const tabList=p.locator('#features [data-feature-tabs][role="tablist"]');
      const tabs=tabList.locator('[data-feature-preview][role="tab"]');
      const tab=id=>tabList.locator(`[data-feature-preview="${id}"][role="tab"]`);
      const stage=p.locator('#features [data-feature-stage]');
      const panels=stage.locator('[data-feature-panel][role="tabpanel"]');
      const panel=id=>stage.locator(`[data-feature-panel="${id}"][role="tabpanel"]`);
      const shell=id=>scripts?panel(id):card(id);
      const away=()=>p.mouse.move(10,10);
      const checkLayout=async id=>{
        const info=await shell(id).evaluate(el=>{
          const content=el.matches('[data-feature-content]')?el:el.querySelector('[data-feature-content]'),box=el.getBoundingClientRect(),body=content.getBoundingClientRect(),w=document.documentElement.clientWidth;
          return {width:w,scrollWidth:document.documentElement.scrollWidth,box:[box.left,box.right],body:[body.left,body.right],overflow:[...document.querySelectorAll('#features *')].map(e=>[e,e.getBoundingClientRect()]).filter(([e,r])=>r.width>0&&(r.right>w+1||r.left< -1)).slice(0,8).map(([e,r])=>[e.tagName,e.className?.baseVal??e.className,Math.round(r.left),Math.round(r.right)])};
        });
        if(touch)assert.equal(info.width,width,label+': layout viewport does not enlarge to fit overflow');
        else assert.ok(info.width>=width-20&&info.width<=width,label+': expected layout viewport');
        assert.ok(info.scrollWidth<=info.width+1,label+'/'+id+': page overflow: '+JSON.stringify(info));
        for(const [l,r] of [info.box,info.body])assert.ok(l>=-1&&r<=info.width+1,label+'/'+id+': selected content fits: '+JSON.stringify(info));
      };
      const checkContent=async(id)=>{
        const c=shell(id),body=(await c.getAttribute('data-feature-content'))!==null?c:c.locator('[data-feature-content]');
        await body.waitFor({state:'visible'});
        const copy=body.locator(`[data-i18n="feature${names[id]}Copy"]`);
        assert.equal((await copy.innerText()).trim(),translations[lang][`feature${names[id]}Copy`],label+'/'+id+': localized concrete description');
        if(scripts){
          const jump=body.locator('a.feature-plans');
          assert.equal((await jump.innerText()).trim(),translations[lang].plansTitle,label+'/'+id+': localized plan link');
          assert.equal(await jump.getAttribute('href'),'#plans');
          assert.ok(await body.locator('a[data-lightbox] .feature-zoom').isVisible(),label+'/'+id+': visible zoom affordance');
        }
        const shot=body.locator('img:visible').first();
        await shot.waitFor({state:'visible'});
        await shot.scrollIntoViewIfNeeded();
        await p.waitForFunction(({id,scripts})=>{
          const el=document.querySelector(scripts?`#features [data-feature-panel="${id}"]`:`#features details[data-feature-preview="${id}"]`);
          return [...(el?.querySelectorAll('img')??[])].some(n=>n.getClientRects().length&&n.complete&&n.naturalWidth>0);
        },{id,scripts});
        const image=await shot.evaluate(n=>({src:n.currentSrc||n.src,alt:n.getAttribute('alt'),natural:[n.naturalWidth,n.naturalHeight],rendered:[n.clientWidth,n.clientHeight],objectFit:getComputedStyle(n).objectFit}));
        const url=new URL(image.src),path=decodeURIComponent(url.pathname.slice(1));
        assert.equal(url.origin,origin,label+'/'+id+': screenshot uses local assets');
        assert.ok(published.has(path),label+'/'+id+': screenshot included in public manifest: '+path);
        const expectedTheme=theme==='light'?'dark':'light'; // Intentional contrast with website theme.
        assert.ok(galleryFeaturePaths(id,expectedTheme).includes(path),label+'/'+id+': matching screen and theme variant');
        const pin=captured.get(path);
        assert.ok(pin,label+'/'+id+': screenshot pinned to real synthetic-data capture: '+path);
        assert.equal(publishedHashes.get(path),pin.sha256,label+'/'+id+': published screenshot hash matches capture evidence');
        assert.ok(image.natural.every(n=>n>0)&&image.rendered.every(n=>n>0),label+'/'+id+': image decoded and displayed');
        assert.ok(Math.abs(image.natural[0]/image.natural[1]-pin.width/pin.height)<.02,label+'/'+id+': decoded image has native aspect ratio');
        assert.ok(image.objectFit==='contain'||Math.abs(image.rendered[0]/image.rendered[1]-pin.width/pin.height)<.03,label+'/'+id+': no visual cropping or stretching');
        assert.equal(image.alt,translations[lang][`feature${names[id]}`],label+'/'+id+': screenshot has localized description');
        const noteKey=id==='payments'?'featurePaymentPreviewNote':'featurePreviewNote';
        assert.equal((await body.locator(`figcaption[data-i18n="${noteKey}"]`).innerText()).trim(),translations[lang][noteKey],label+'/'+id+': synthetic demo data clearly labeled');
        await checkLayout(id);
        return path;
      };
      if(scripts){
        await tabList.waitFor({state:'visible'});await stage.waitFor({state:'visible'});
        assert.ok((await tabList.getAttribute('aria-labelledby'))?.split(/\s+/).includes('features-title'),label+': tablist has accessible section label');
        assert.deepEqual(await tabs.evaluateAll(nodes=>nodes.map(n=>n.dataset.featurePreview)),ids,label+': all eight tabs, in feature order');
        assert.deepEqual(await panels.evaluateAll(nodes=>nodes.map(n=>n.dataset.featurePanel).sort()),[...ids].sort(),label+': all eight separate panels');
        assert.equal(await p.locator('#features details.feature-card[data-feature-preview]:visible').count(),0,label+': native fallback not duplicated in enhanced view');
        const selected=async(id)=>{
          await p.waitForFunction(id=>{
            const tab=document.querySelector(`#features [data-feature-tabs] [data-feature-preview="${id}"]`),p=document.querySelector(`#features [data-feature-stage] [data-feature-panel="${id}"]`);
            return tab?.getAttribute('aria-selected')==='true'&&p?.getClientRects().length>0;
          },id);
          const states=await tabs.evaluateAll(nodes=>nodes.map(n=>({id:n.dataset.featurePreview,element:n.tagName,selected:n.getAttribute('aria-selected'),tabindex:n.tabIndex,controls:n.getAttribute('aria-controls'),buttonId:n.id})));
          assert.equal(states.filter(s=>s.selected==='true').length,1,label+': only one selected tab');
          assert.ok(states.every(s=>s.element==='BUTTON'&&s.selected===(s.id===id?'true':'false')&&s.tabindex===(s.id===id?0:-1)),label+': button roles/roving tabindex for '+id);
          const active=states.find(s=>s.id===id);
          assert.ok(active.buttonId&&active.controls,label+': tab has id and controls relation');
          assert.equal(await panel(id).getAttribute('id'),active.controls,label+': controls targets correct panel');
          assert.ok((await panel(id).getAttribute('aria-labelledby'))?.split(/\s+/).includes(active.buttonId),label+': active panel is labeled by its tab');
          assert.deepEqual(await panels.evaluateAll(nodes=>nodes.filter(n=>n.getClientRects().length>0).map(n=>n.dataset.featurePanel)),[id],label+': only selected panel visible');
        };
        const stageRect=()=>stage.evaluate(n=>{const r=n.getBoundingClientRect();return [r.left+scrollX,r.top+scrollY,r.width,r.height].map(v=>Math.round(v*10)/10);});
        await selected('expenses');
        await checkContent('expenses');
        const baseline=await stageRect();
        assert.ok(baseline[2]>0&&baseline[3]>0,label+': stage has meaningful size');
        for(const id of ids){
          const t=tab(id);
          const labelNode=t.locator(`[data-i18n="feature${names[id]}"]`);
          assert.equal((await ((await labelNode.count())?labelNode:t).innerText()).trim(),translations[lang][`feature${names[id]}`],label+'/'+id+': localized tab label');
          if(touch)await t.tap();else await t.hover();
          await selected(id);
          const heading=panel(id).locator(`[data-i18n="feature${names[id]}"]`);
          assert.equal((await heading.innerText()).trim(),translations[lang][`feature${names[id]}`],label+'/'+id+': active panel title localized');
          const image=await checkContent(id);
          if(!touch){
            await away();await selected(id); // Reading outside the tab keeps selection.
            await t.click();await selected(id); // Click selects; never collapses.
            await away();await selected(id);
          }else{await t.tap();await selected(id);}
          const geometry=await stageRect();
          if(!touch)assert.ok(geometry.every((n,i)=>Math.abs(n-baseline[i])<=2),label+'/'+id+': stage remains in same position and size '+JSON.stringify({baseline,geometry}));
          else assert.ok(geometry.slice(0,3).every((n,i)=>Math.abs(n-baseline[i])<=2),label+'/'+id+': narrow stage remains in place '+JSON.stringify({baseline,geometry}));
          passed.push({...test,feature:id,screenshot:image,interaction:touch?'tap-select':'hover/click-select',stage:geometry});
        }
        if(!touch){
          // Keyboard navigation updates the same selected panel and focus; no
          // mouse interaction or focus transfer to the stage is required.
          await away();await tab('reports').focus();
          for(const [key,id] of [['Home','expenses'],['ArrowRight','budgets'],['ArrowDown','accounts'],['ArrowLeft','goals'],['ArrowUp','expenses'],['End','reports']]){
            await p.keyboard.press(key);await selected(id);
            assert.ok(await tab(id).evaluate(n=>document.activeElement===n),label+'/'+key+': roving keyboard focus follows selection');
          }
          await tab('goals').focus();await p.keyboard.press('Enter');await selected('goals');
          await tab('calendar').focus();await p.keyboard.press('Space');await selected('calendar');
          // A mouse passing across other tabs must not remove keyboard focus
          // from a panel whose screenshot link is currently being read.
          await tab('expenses').click();await selected('expenses');
          const opener=panel('expenses').locator('a[data-lightbox]').first();
          await opener.focus();await tab('budgets').hover();await selected('expenses');
          assert.ok(await opener.evaluate(n=>document.activeElement===n),label+': hover preserves panel focus');
          await tab('budgets').click();await selected('budgets');
          await tab('expenses').click();await selected('expenses');

          // The feature-stage gallery follows exactly the selector order, not
          // the unrelated hero/story/phone/Wear image groups.
          await opener.locator('.feature-zoom').click();
          await p.waitForFunction(()=>document.querySelector('.lightbox')?.open&&document.querySelector('.lightbox img')?.complete&&document.querySelector('.lightbox img').naturalWidth>0);
          const overlay=p.locator('.lightbox');
          assert.equal((await overlay.locator('[data-lightbox-counter]').innerText()).trim(),'1 / 8');
          const expectedOriginal=id=>galleryFeaturePaths(id,theme==='light'?'dark':'light')[0];
          const opened=id=>p.waitForFunction(asset=>new URL(document.querySelector('.lightbox img').src).pathname==='/'+asset,expectedOriginal(id));
          await opened('expenses');
          await p.keyboard.press('ArrowRight');await opened('budgets');
          assert.equal((await overlay.locator('[data-lightbox-counter]').innerText()).trim(),'2 / 8');
          await p.keyboard.press('End');await opened('reports');
          assert.equal((await overlay.locator('[data-lightbox-counter]').innerText()).trim(),'8 / 8');
          await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.querySelector('.lightbox').open);
          assert.ok(await opener.evaluate(n=>document.activeElement===n),label+': lightbox Escape restores feature screenshot focus');
          // Both zoom and preview must follow manual theme changes immediately.
          const picker=p.locator('.theme-picker'),manual=theme==='light'?'dark':'light';
          await picker.locator('summary').click();await picker.locator(`input[value="${manual}"]`).check();
          const manualCapture=manual==='light'?'dark':'light';
          const assertExpenseCapture=async captureTheme=>{
            const [original,...thumbs]=galleryFeaturePaths('expenses',captureTheme);
            await p.waitForFunction(paths=>{
              const n=document.querySelector('[data-feature-panel="expenses"] img');
              return n?.complete&&n.naturalWidth>0&&paths.includes(new URL(n.currentSrc).pathname.slice(1));
            },thumbs);
            assert.equal(new URL(await opener.getAttribute('href'),origin).pathname,'/'+original,label+': original link follows '+captureTheme+' capture');
          };
          await assertExpenseCapture(manualCapture);
          await picker.locator('summary').click();await picker.locator('input[value="auto"]').check();
          await assertExpenseCapture(theme==='light'?'dark':'light');
        }else if(lang==='ar'){
          await tab('reports').focus();await p.keyboard.press('Home');await selected('expenses');
          await p.keyboard.press('ArrowLeft');await selected('budgets');
          await p.keyboard.press('ArrowRight');await selected('expenses');
        }
        if(touch){
          const pager=stage.locator('.feature-pager');
          const next=pager.getByRole('button',{name:translations[lang].next,exact:true});
          const previous=pager.getByRole('button',{name:translations[lang].previous,exact:true});
          await tab('reports').tap();
          await next.tap();await selected('expenses');
          assert.equal((await pager.getByRole('status').textContent()).trim(),translations[lang].featureExpenses);
          await previous.focus();await p.keyboard.press('Enter');await selected('reports');
          assert.ok(await previous.evaluate(button=>document.activeElement===button),label+': pager preserves keyboard focus');
          await panel('reports').locator('.feature-zoom').tap();
          await p.waitForFunction(()=>document.querySelector('.lightbox').open);
          assert.equal((await p.locator('[data-lightbox-counter]').innerText()).trim(),'8 / 8');
          await p.keyboard.press('Escape');
          await panel('reports').locator('.feature-plans').tap();
          await p.waitForURL('**#plans');
        }else assert.ok(!await stage.locator('.feature-pager').isVisible(),label+': wide display keeps adjacent grid');
      }else{
        assert.equal(await tabList.isVisible(),false,label+': no enhanced tabs without JS');
        assert.equal(await stage.isVisible(),false,label+': no duplicate stage without JS');
        assert.deepEqual(await cards.evaluateAll(nodes=>nodes.map(n=>n.dataset.featurePreview).sort()),[...ids].sort(),label+': all eight native details');
        for(const id of ids){
          const c=card(id),summary=c.locator(':scope > summary'),body=c.locator('[data-feature-content]');
          assert.equal(await c.count(),1,label+'/'+id+': stable native detail id');
          assert.equal(await summary.count(),1,label+'/'+id+': focusable direct summary');
          assert.equal((await summary.locator(`h3 [data-i18n="feature${names[id]}"]`).innerText()).trim(),translations[lang][`feature${names[id]}`],label+'/'+id+': localized heading');
          assert.equal(await body.isVisible(),false,label+'/'+id+': begins closed');await waitOpen(id,false);
          if(touch)await summary.tap();else{await summary.hover();await waitOpen(id,false);await summary.focus();await p.keyboard.press('Enter');}
          await waitOpen(id,true);const image=await checkContent(id);
          if(touch)await summary.tap();else{await summary.focus();await p.keyboard.press('Enter');}
          await waitOpen(id,false);assert.equal(await body.isVisible(),false,label+'/'+id+': content hidden again');
          passed.push({...test,feature:id,screenshot:image,interaction:touch?'native tap':'native keyboard'});
        }
      }
    }finally{await context.close();}
  }
  assert.deepEqual(external,[],'No unintended external requests');
  assert.deepEqual(missing,[],'No broken same-site assets');
  assert.deepEqual(errors,[],'No uncaught browser errors');
  console.log(JSON.stringify({result:'PASS',cases:passed.length,features:ids.length,scenarios:new Set(passed.map(p=>p.interaction)).size,passed,scope:'Real browser against dist/local fixture response CSP; actual mouse/keyboard/touch; native details without JS; no live third-party requests.'}));
}finally{await browser.close();}
