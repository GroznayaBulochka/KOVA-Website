// Current public-site UX matrix: local published artifact, real browser UI,
// no third-party network. Obsolete analytics/video-dialog assumptions are
// deliberately not inherited from the earlier site-smoke harness.
import assert from 'node:assert/strict';
import {revision} from './alpha-documents.mjs';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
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
const csp=(await read('dist/_headers')).toString().match(/Content-Security-Policy: (.+)/)?.[1];
const manifest=JSON.parse(await read('dist/build-manifest.json'));
const published=new Set(manifest.files.map(p=>p.path));
const langs=Object.keys(JSON.parse(await read('language-registry.json')));
const dictionaries=JSON.parse((await read('landing.js')).toString().match(/const dictionaries = (\{[\s\S]*?\n\});/)?.[1]);
for(const lang of langs)if(!dictionaries[lang])dictionaries[lang]=JSON.parse(await read('locales/'+lang+'.json')).home;
const featureNames={expenses:'Expenses',budgets:'Budgets',goals:'Goals',accounts:'Accounts',payments:'PaymentSuggestions',work:'Work',calendar:'Calendar',reports:'Reports'};
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.xml':'application/xml','.webmanifest':'application/manifest+json','.md':'text/plain; charset=utf-8','.txt':'text/plain; charset=utf-8'};
const out=process.env.KOVA_UX_OUTPUT||'qa/artifacts/ux-audit-2026-12-04/runtime';
await mkdir(resolve(root,out),{recursive:true});
const errors=[],missing=[],external=[],cases=[],findings=[],screenshots=[],navigation=[],featurePanels=[];
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const browser=await chromium.launch({executablePath,headless:true,args:['--disable-background-networking']});
const pathFor=(page,lang)=>page==='index'&&lang==='pl'?'/':'/'+page+(lang==='pl'?'':'-'+lang)+'.html';
const urlFor=(page,lang,hash='')=>origin+pathFor(page,lang)+(lang==='pl'?'?lang=pl':'')+hash;
const addFinding=(kind,label,details)=>findings.push({kind,label,details});

async function createContext({lang,width,height=width>=768?1000:840,touch=width<700,scripts=true,theme='light'}){
  const context=await browser.newContext({viewport:{width,height},locale:lang,hasTouch:touch,isMobile:touch,deviceScaleFactor:1,javaScriptEnabled:scripts,reducedMotion:'reduce',colorScheme:theme});
  await context.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin){external.push(url.href);await route.abort();return;}
    const path=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname.slice(1));
    if(!published.has(path)){if(!path.endsWith('favicon.ico'))missing.push(path);await route.fulfill({status:404,body:''});return;}
    if(route.request().method()==='HEAD'){await route.fulfill({status:200,body:'',headers:{'Content-Security-Policy':csp,'Cache-Control':'no-store'}});return;}
    await route.fulfill({path:resolve(root,'dist',path),contentType:types[extname(path)]??'application/octet-stream',headers:{'Content-Security-Policy':csp,'Cache-Control':'no-store'}});
  });
  const p=await context.newPage();p.setDefaultTimeout(15000);p.on('pageerror',err=>errors.push(err.message));
  return {context,p};
}
async function ready(p,page,lang,scripts=true){
  await p.waitForFunction(({lang,scripts,page})=>document.documentElement.lang===lang&&document.readyState!=='loading'&&document.querySelector('main h1')&&(!scripts||(window.KOVA_ANALYTICS&&document.querySelector('.language-trigger')&&document.querySelector('.theme-picker')&&(page!=='index'||document.querySelector('[data-feature-ready]')&&document.querySelector('[data-phone-preview][data-phone-screen="home"]'))&&document.querySelector('[data-legal-content]')?.getAttribute('aria-busy')!=='true')),{lang,scripts,page});
}
async function open(p,page,lang,scripts=true,hash=''){
  await p.goto(urlFor(page,lang,hash),{waitUntil:'domcontentloaded',timeout:20000});
  await ready(p,page,lang,scripts);
}
async function screenshot(p,name,selector){
  const path=resolve(root,out,name+'.png');
  // Content can be interactive while the decorative home overlay is still visible.
  await p.locator('.kova-loading').waitFor({state:'hidden',timeout:6500});
  if(selector)await p.evaluate(selector=>{document.activeElement?.blur();const target=document.querySelector(selector);const header=document.querySelector('.public-header')?.getBoundingClientRect().height||0;window.scrollTo({top:window.scrollY+target.getBoundingClientRect().top-header-14,behavior:'instant'});},selector);
  await delay(80);await p.screenshot({path,animations:'disabled'});
  screenshots.push(out+'/'+name+'.png');
}
async function pageState(p,page,lang,width,scripts=true){
  if(page==='privacy'||page==='terms'){
    const notes=p.locator('[data-product-notes]');
    assert.ok(await notes.isVisible(),page+'/'+lang+': product update visible above archived text');
    const text=await notes.textContent();
    assert.ok(text.includes(revision) && (page==='privacy'
      ? text.includes('Frankfurter') && text.includes('NBP')
      : text.includes('KOVA Pro')),page+'/'+lang+': current product disclosures');
    if(scripts){
      const summary=notes.locator('summary').first();
      await summary.click();
      assert.ok(await notes.locator('p').nth(1).isVisible(),page+'/'+lang+': disclosure opens');
      await summary.click();
      await p.evaluate(()=>scrollTo(0,0));
    }
  }
  const state=await p.evaluate(()=>{
    const visible=n=>n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden'&&!n.closest('[hidden]');
    const root=document.documentElement,w=root.clientWidth;
    const h=document.querySelector('main h1'),header=document.querySelector('.public-header');
    const accessibleName=n=>[n.getAttribute('aria-label'),n.getAttribute('aria-labelledby')?.split(/\s+/).map(id=>document.getElementById(id)?.textContent||'').join(' '),n.innerText,n.textContent,[...n.querySelectorAll('img')].map(i=>i.alt).join(' '),n.title].map(v=>(v||'').trim()).find(Boolean);
    const missingNames=[...document.querySelectorAll('a[href],button,summary')].filter(n=>visible(n)&&!accessibleName(n)?.trim()&&!n.disabled).map(n=>({element:n.tagName,cls:n.className?.baseVal??n.className,href:n.getAttribute('href')}));
    const localLinks=[...document.querySelectorAll('a[href]')].filter(visible).map(n=>({href:n.href,raw:n.getAttribute('href')})).filter(({href})=>href.startsWith(location.origin+'/'));
    const badAnchors=localLinks.filter(({href})=>{const u=new URL(href);return u.pathname===location.pathname&&u.search===location.search&&u.hash&&u.hash!=='#'&&!document.getElementById(decodeURIComponent(u.hash.slice(1)));}).map(n=>n.raw);
    const tooSmall=[...document.querySelectorAll('button,summary')].filter(n=>visible(n)&&!n.closest('.phone-hotspots')&&!n.disabled).map(n=>[n,n.getBoundingClientRect()]).filter(([n,b])=>b.width<24&&b.height<24).map(([n,b])=>({text:(accessibleName(n)||'').trim(),cls:n.className?.baseVal??n.className,w:Math.round(b.width),h:Math.round(b.height)}));
    const overflow=[...document.querySelectorAll('body *')].map(n=>[n,n.getBoundingClientRect()]).filter(([n,r])=>visible(n)&&r.width>0&&(r.right>w+1||r.left< -1)).slice(0,12).map(([n,r])=>[n.tagName,n.className?.baseVal??n.className,Math.round(r.left),Math.round(r.right)]);
    return {lang:root.lang,dir:getComputedStyle(root).direction,width:w,innerWidth,scrollWidth:root.scrollWidth,h1:h?.innerText.trim(),title:document.title,mainText:document.querySelector('main').innerText.trim().length,header:header?getComputedStyle(header).position:null,robots:document.querySelector('meta[name=robots]')?.content,canonical:document.querySelector('link[rel=canonical]')?.href,alternates:document.querySelectorAll('link[rel=alternate][hreflang]').length,langLinks:document.querySelectorAll('[data-language-link]').length,analytics:window.KOVA_ANALYTICS?.isEnabled()??false,cookies:document.cookie,missingNames,badAnchors,tooSmall,overflow,localLinks};
  });
  const label=page+'/'+lang+'/'+width+(scripts?'':'/no-js');
  if(state.lang!==lang||state.dir!==(['ar','fa','ur','pnb'].includes(lang)?'rtl':'ltr'))addFinding('language',label,{lang:state.lang,dir:state.dir});
  if(!state.h1||!state.title||state.mainText<15)addFinding('empty-content',label,state);
  if(state.scrollWidth>state.width+1||state.width>width)addFinding('overflow',label,{width:state.width,expected:width,scrollWidth:state.scrollWidth,overflow:state.overflow});
  if(state.analytics||/(?:^|;\s*)_ga(?:=|_|;)/.test(state.cookies))addFinding('privacy',label,'Analytics unexpectedly enabled');
  if((page==='404'?(state.canonical||state.alternates!==0):(state.canonical!==origin+pathFor(page,lang)||state.alternates!==28))||state.langLinks!==27)addFinding('metadata/navigation',label,{canonical:state.canonical,alternates:state.alternates,langLinks:state.langLinks});
  if(state.missingNames.length)addFinding('accessible-name',label,state.missingNames);
  if(state.badAnchors.length)addFinding('broken-anchor',label,state.badAnchors);
  if(state.tooSmall.length)addFinding('touch-target',label,state.tooSmall);
  const badLinks=state.localLinks.filter(({href})=>{const u=new URL(href);const path=u.pathname==='/'?'index.html':decodeURIComponent(u.pathname.slice(1));return !published.has(path);}).map(n=>n.raw);
  if(badLinks.length)addFinding('broken-link',label,[...new Set(badLinks)]);
  cases.push({page,lang,width,scripts,h1:state.h1,layout:[state.width,state.scrollWidth],metadata:{canonical:state.canonical,alternates:state.alternates},findings:findings.filter(f=>f.label===label).length});
}

async function checkAllPanels(p,lang,width){
  const expected=Object.fromEntries(Object.entries(featureNames).map(([id,name])=>[id,{key:'feature'+name,title:dictionaries[lang]['feature'+name],copy:dictionaries[lang]['feature'+name+'Copy']} ]));
  const results=await p.evaluate(expected=>{
    const stage=document.querySelector('[data-feature-stage]'),tabs=[...document.querySelectorAll('[data-feature-tabs] [role=tab]')];
    const geometry=()=>{const r=stage.getBoundingClientRect();return [r.left+scrollX,r.top+scrollY,r.width,r.height].map(v=>Math.round(v*10)/10);};
    const baseline=geometry();
    return tabs.map(tab=>{
      tab.click();const id=tab.dataset.featurePreview,data=expected[id],panel=document.querySelector(`[data-feature-panel="${id}"]`),rect=geometry(),w=document.documentElement.clientWidth;
      return {id,title:panel?.querySelector(`[data-i18n="${data.key}"]`)?.innerText.trim(),copy:panel?.querySelector(`[data-i18n="${data.key}Copy"]`)?.innerText.trim(),selected:tabs.filter(t=>t.getAttribute('aria-selected')==='true').map(t=>t.dataset.featurePreview),visible:[...stage.querySelectorAll('[role=tabpanel]')].filter(n=>n.getClientRects().length).map(n=>n.dataset.featurePanel),width:w,scrollWidth:document.documentElement.scrollWidth,baseline,rect};
    });
  },expected);
  if(results.length!==8)addFinding('feature-panel','index/'+lang+'/'+width,{count:results.length});
  for(const item of results){
    const text=expected[item.id],stable=item.rect.slice(0,width>=1024?4:3).every((n,i)=>Math.abs(n-item.baseline[i])<=2);
    if(item.title!==text?.title||item.copy!==text?.copy||item.selected.join()!==item.id||item.visible.join()!==item.id||item.scrollWidth>item.width+1||!stable)addFinding('feature-panel','index/'+lang+'/'+width,item);
    featurePanels.push({lang,width,id:item.id,layout:[item.width,item.scrollWidth],geometry:item.rect,valid:stable&&item.scrollWidth<=item.width+1&&item.selected.join()===item.id&&item.visible.join()===item.id&&item.title===text?.title&&item.copy===text?.copy});
  }
}

async function navProbe(){
  for(const width of [1440,390]){
    const {context,p}=await createContext({lang:'yue',width});
    try{
      await open(p,'index','yue');
      const clickNav=async key=>{
        const nav=p.locator('.public-nav'),menu=p.locator('.public-menu');
        if(!await nav.isVisible())await menu.click();
        await nav.locator(`[data-header-key="${key}"]`).click();
      };
      await clickNav('project');await p.waitForURL('**/status-yue.html*');await ready(p,'status','yue');
      await p.locator('.section-nav a[href*="roadmap"]').click();await p.waitForURL('**/roadmap-yue.html*');await ready(p,'roadmap','yue');
      await clickNav('features');await p.waitForURL('**/index-yue.html#features');
      const timeline=[];
      const sample=async phase=>timeline.push(await p.evaluate(phase=>{const h=document.querySelector('.public-header'),f=document.getElementById('features');return {phase,hash:location.hash,active:h?.querySelector('[aria-current]')?.dataset.headerKey??null,top:Math.round(f?.getBoundingClientRect().top??-999),headerBottom:Math.round(h?.getBoundingClientRect().bottom??-999),y:Math.round(scrollY),ready:!!document.querySelector('[data-feature-ready]'),phone:document.querySelector('[data-phone-preview]')?.dataset.phoneScreen??null};},phase));
      await sample('initial');await ready(p,'index','yue');await sample('enhanced');await delay(200);await sample('200ms');await delay(800);await sample('1s');
      navigation.push({lang:'yue',width,timeline});
      const last=timeline.at(-1);
      if(last.active!=='features'||last.top<last.headerBottom-4||last.top>last.headerBottom+150)addFinding('navigation-anchor','yue/'+width,timeline);
      await p.locator('#top a[href="#video-demo"]').click();await p.waitForFunction(()=>location.hash==='#video-demo');await delay(200);
      const videoNav=await p.evaluate(()=>({active:document.querySelector('.public-header [aria-current]')?.dataset.headerKey,top:Math.round(document.getElementById('video-demo').getBoundingClientRect().top),header:Math.round(document.querySelector('.public-header').getBoundingClientRect().bottom)}));
      if(videoNav.active!=='screens'||videoNav.top<videoNav.header-4||videoNav.top>videoNav.header+150)addFinding('video-nav','yue/'+width,videoNav);
      console.log(JSON.stringify({navigation:timeline,width}));
    }finally{await context.close();}
  }
}

try{
  await navProbe();
  if(!process.argv.includes('--navigation-only')){
    // All localized homepages at a hostile narrow width; additionally all
    // public page types in PL mobile, EN tablet, RU desktop.
    const profiles=[{lang:'pl',width:360,theme:'light'},{lang:'en',width:768,theme:'dark'},{lang:'ru',width:1440,theme:'light'}];
    const pages=['index','status','roadmap','updates','security','contact','delete-account','privacy','terms','cookies','404'];
    for(const profile of profiles){
      const {context,p}=await createContext(profile);
      try{
        for(const page of pages){
          await open(p,page,profile.lang);await pageState(p,page,profile.lang,profile.width);
          if(page==='status'&&profile.lang==='ru')await screenshot(p,'project-1440-ru');
          if(page==='privacy'&&profile.lang==='pl')await screenshot(p,'privacy-360-pl');
          if(page==='contact'&&profile.lang==='en')await screenshot(p,'contact-768-en');
        }
      }finally{await context.close();}
      console.log('Finished public pages '+profile.lang+'/'+profile.width);
    }
    for(const lang of langs){
      const width=['pl','en','ar','de'].includes(lang)?320:360;
      const {context,p}=await createContext({lang,width,theme:'dark'});
      try{await open(p,'index',lang);await pageState(p,'index',lang,width);await checkAllPanels(p,lang,width);}finally{await context.close();}
    }
    console.log('Finished '+langs.length+' localized homepages');
    // Long captions and wider scripts stress the fixed desktop stage.
    for(const lang of ['it','fr','ta','mr']){
      const {context,p}=await createContext({lang,width:1440,theme:'light'});
      try{await open(p,'index',lang);await pageState(p,'index',lang,1440);await checkAllPanels(p,lang,1440);}finally{await context.close();}
    }
    // Representative complete-scroll screenshots and interactions.
    for(const cfg of [{lang:'pl',width:1440,theme:'light'},{lang:'pl',width:390,theme:'dark'},{lang:'ar',width:320,theme:'light'}]){
      const {context,p}=await createContext(cfg);
      try{
        await open(p,'index',cfg.lang);await pageState(p,'index',cfg.lang,cfg.width);
        for(const id of ['top','features','video-demo','screens','plans','security','faq','closed-test']){
          const section=p.locator('#'+id);assert.equal(await section.count(),1,id);
          await section.scrollIntoViewIfNeeded();
          for(const img of await section.locator('img:visible').all()){
            await img.scrollIntoViewIfNeeded();await img.evaluate(n=>n.decode().catch(()=>{}));
            if(!(await img.evaluate(n=>n.complete&&n.naturalWidth>0)))addFinding('broken-image',`${cfg.lang}/${cfg.width}/${id}`,await img.getAttribute('src'));
          }
          if(cfg.lang==='pl'&&['features','video-demo','plans'].includes(id))await screenshot(p,id+'-'+cfg.width+'-pl','#'+id);
        }
        await p.locator('#faq details').first().locator('summary').click();
        assert.ok(await p.locator('#faq details').first().evaluate(n=>n.open),'FAQ opens');
        await p.locator('#faq details').first().locator('summary').click();assert.ok(!await p.locator('#faq details').first().evaluate(n=>n.open));
        // The actual phone simulator: click an on-screen control, traverse
        // its captured-screen catalog, return with keyboard and shortcuts.
        const phone=p.locator('[data-phone-preview]');
        const phoneAt=async id=>p.waitForFunction(id=>{const host=document.querySelector('[data-phone-preview]'),img=host?.querySelector('[data-phone-image]');return host?.dataset.phoneScreen===id&&img?.complete&&img.naturalWidth>0&&!host.querySelector('.phone-display').hasAttribute('aria-busy');},id);
        await phoneAt('home');
        const add=phone.locator('[data-phone-target="add-expense"]');
        assert.equal(await add.count(),2,'Expense shortcut and floating add action');
        for(const target of [add.first(),add.last()]){
          assert.ok(await target.getAttribute('aria-label'));
          await target.click();await phoneAt('add-expense');
          await p.keyboard.press('Escape');await phoneAt('home');
        }
        const catalog=phone.locator('.phone-catalog');await catalog.locator('summary').click();
        const available=await catalog.locator('[data-phone-screen]').evaluateAll(nodes=>nodes.map(n=>n.dataset.phoneScreen));
        assert.deepEqual(available,['home','accounts','transactions','budgets','recurring','reports','calendar','notes','work','income-goal','settings'],'All eleven catalog routes; two detailed views reached through hotspots, plus More');
        for(const view of (cfg.width===1440?available:['budgets','work','income-goal'])){
          await catalog.locator(`[data-phone-screen="${view}"]`).click();await phoneAt(view);
          const href=await phone.locator('[data-phone-original]').getAttribute('href');assert.ok(new URL(href,origin).pathname.endsWith('.png'));
          assert.ok((await phone.locator('[data-phone-title]').innerText()).trim());
        }
        await catalog.locator('[data-phone-screen="income-goal"]').click();await phoneAt('income-goal');
        const detail=phone.locator('[data-phone-target="income-detail"]');assert.ok(await detail.getAttribute('aria-label'));await detail.click();await phoneAt('income-detail');
        await p.keyboard.press('Escape');await phoneAt('income-goal');
        await phone.locator('[data-phone-shortcut="more"]').click();await phoneAt('more');
        await phone.locator('[data-phone-shortcut="home"]').click();await phoneAt('home');
        if(await catalog.evaluate(n=>n.open))await catalog.locator('summary').click();
        for(const [fragment,active] of [['wear','screens'],['analysis-data','faq']]){
          await p.evaluate(fragment=>{location.hash='#'+fragment;},fragment);
          await p.waitForFunction(({fragment,active})=>{const target=document.getElementById(fragment),header=document.querySelector('.public-header'),top=target?.getBoundingClientRect().top,bottom=header?.getBoundingClientRect().bottom;return location.hash==='#'+fragment&&top>=bottom-6&&top<=bottom+150&&header.querySelector('[aria-current]')?.dataset.headerKey===active&&(fragment!=='analysis-data'||target.open);},{fragment,active});
        }
        if(cfg.width<700){
          const menu=p.locator('.public-menu');await menu.click();assert.equal(await menu.getAttribute('aria-expanded'),'true');
          await p.keyboard.press('Escape');assert.equal(await menu.getAttribute('aria-expanded'),'false');assert.ok(await menu.evaluate(n=>n===document.activeElement));
          await menu.click();await p.locator('.public-nav [data-header-key="features"]').click();await p.waitForFunction(()=>location.hash==='#features');assert.equal(await menu.getAttribute('aria-expanded'),'false');
        }
        const trigger=p.locator('.language-trigger');await trigger.click();assert.equal(await trigger.getAttribute('aria-expanded'),'true');await p.keyboard.press('End');await p.keyboard.press('Escape');assert.equal(await trigger.getAttribute('aria-expanded'),'false');assert.ok(await trigger.evaluate(n=>n===document.activeElement));
        const theme=p.locator('.theme-picker');await theme.locator('summary').click();await theme.locator('input[value="dark"]').check();assert.equal(await p.locator('html').getAttribute('data-theme'),'dark');
        await p.reload({waitUntil:'domcontentloaded'});await ready(p,'index',cfg.lang);assert.equal(await p.locator('html').getAttribute('data-theme'),'dark');
        const select=p.locator('.language-trigger');await select.click();await p.locator('.language-option[data-language="uk"]').click();await p.waitForFunction(()=>document.documentElement.lang==='uk'&&localStorage.getItem('kova_site_language')==='uk');
        await p.goto(origin+'/',{waitUntil:'domcontentloaded'});await ready(p,'index','uk');assert.equal(await p.locator('html').getAttribute('lang'),'uk');
        await p.goto(urlFor('contact','uk'),{waitUntil:'domcontentloaded'});await ready(p,'contact','uk');assert.equal(await p.locator('html').getAttribute('data-theme'),'dark');
      }finally{await context.close();}
    }
    // Native no-JavaScript page content and links remain accessible.
    for(const [lang,width] of [['pl',360],['ar',320],['en',1440]]){
      const {context,p}=await createContext({lang,width,scripts:false,theme:'dark'});
      try{for(const page of ['index','status','privacy','terms','contact','cookies']){await open(p,page,lang,false);await pageState(p,page,lang,width,false);}}finally{await context.close();}
    }
  }
}catch(error){addFinding('test-execution','matrix',String(error));}
finally{
  await browser.close();
  const endVersion=JSON.parse(await read('dist/build-manifest.json')).version;
  if(endVersion!==manifest.version)addFinding('build-changed','matrix',{start:manifest.version,end:endVersion});
  const report={build:manifest.version,result:findings.length||errors.length||external.length||missing.length?'FAIL':'PASS',cases:cases.length,featurePanels:featurePanels.length,featureDetails:featurePanels,findings,navigation,screenshots,errors,missing,external,details:cases,scope:'Real Chromium isolated contexts; public artifact served locally with generated CSP; no third-party playback, no real device or screen-reader certification.'};
  await writeFile(resolve(root,out,process.argv.includes('--navigation-only')?'navigation-probe.json':'report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({build:report.build,result:report.result,cases:report.cases,featurePanels:report.featurePanels,findings:findings.length,errors,missing,external,screenshots,report:out}));
  if(report.result==='FAIL')process.exitCode=1;
}
