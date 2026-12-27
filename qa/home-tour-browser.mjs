// Run with a local preview: node qa/home-tour-browser.mjs http://127.0.0.1:4174
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {join} from 'node:path';
const require = createRequire(import.meta.url);
const paths = [process.env.KOVA_PLAYWRIGHT_PATH, '.', join(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules')].filter(Boolean);
const {chromium} = require(require.resolve('playwright', {paths}));
const origin = new URL(process.argv[2] || 'http://127.0.0.1:4174').origin;
assert.ok(['localhost','127.0.0.1','[::1]'].includes(new URL(origin).hostname));
const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || (process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined),headless:true});
const errors = [];
let cases=0;
try {
  for (const [width,lang,dark,js] of [[1440,'pl',false,true],[390,'en',true,true],[320,'ar',true,true],[320,'de',false,false],[768,'pl',true,false]]) {
    const context=await browser.newContext({viewport:{width,height:920},locale:lang,javaScriptEnabled:js,
      colorScheme:dark?'dark':'light',reducedMotion:'reduce'});
    await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
    await context.addCookies([{name:'kova_cookie_consent_v2',value:'essential',url:origin}]);
    const p=await context.newPage();
    p.setDefaultTimeout(9000);
    p.on('pageerror',err=>errors.push(err.message));
    p.on('response',r=>{if(r.status()>=400 && r.url().startsWith(origin)) errors.push(r.url())});
    await p.goto(origin+(lang==='pl'?'/index.html':'/index-'+lang+'.html'),{waitUntil:'networkidle'});
    await p.locator('.ht-link').click();
    assert.ok(p.url().includes('#home-tour'));
    assert.equal(await p.locator('#ht-overview').isChecked(),true);
    const theme=dark?'light':'dark';
    for (const slug of ['overview','work','summary','home']) {
      await p.locator('label[for="ht-'+slug+'"]').click();
      assert.equal(await p.locator('.ht-description:visible').count(),1);
      const img=p.locator('.ht-shot img:visible');
      assert.equal(await img.count(),1);
      await img.scrollIntoViewIfNeeded();
      await img.evaluate(el=>el.decode());
      assert.ok((await img.evaluate(el=>el.currentSrc)).includes('-'+theme+'-'+slug+'-'));
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
      if(js){
        await img.click();
        const zoom=p.locator('.lightbox[open] img');
        await zoom.evaluate(el=>el.decode());
        assert.ok((await zoom.getAttribute('src')).includes('-'+theme+'-'+slug+'.png'));
        await p.keyboard.press('Escape');
        await p.locator('.lightbox').waitFor({state:'hidden'});
      }
      cases++;
    }
    await context.close();
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({result:'PASS',cases}));
} finally { await browser.close(); }
