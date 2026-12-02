import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
const root=new URL('../',import.meta.url),read=name=>readFile(new URL(name,root));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
export async function verifyNativePresentation(config){
  const capture=JSON.parse(await read(config.presentationEvidence));
  const manifest=JSON.parse(await read('dist/build-manifest.json'));
  const shipped=new Map(manifest.files.map(pin=>[pin.path,pin.sha256]));
  assert.equal(capture.appVersionName,config.appVersionName);
  assert.equal(Number(capture.appVersionCode),config.appVersionCode);
  assert.equal(capture.data,'FICTIONAL_SYNTHETIC_ONLY');
  assert.match(capture.status,/^PASS/);
  assert.equal(capture.runtime.premium,'INSTRUMENTATION_ONLY_MOCK_NOT_PLAY');
  assert.equal(capture.runtime.startupReadyLogObserved,true);
  assert.equal(capture.payments,0);
  assert.match(capture.fixture.status,/^PASS/);
  assert.match(capture.sourceCommit,/^[\da-f]{7,40}$/);
  assert.ok(capture.sourceCommit.startsWith(config.appVersionSourceRevision),'Exact current app source revision');
  assert.match(capture.targetApkSha256,/^[\da-f]{64}$/i);
  assert.match(capture.testApkSha256,/^[\da-f]{64}$/i);
  const evidenceDir=config.presentationEvidence.replace(/provenance\.json$/,'');
  assert.match((await read(evidenceDir+'target-startup.log')).toString(),/Startup sequence successful/,'Real production startup log');
  assert.deepEqual(JSON.parse(await read(evidenceDir+'fixture.json')),capture.fixture);
  assert.equal(hash(await read(evidenceDir+'OfflineOrdinaryNavigationQualificationTest.kt')),capture.testSourceSha256);
  const runs=new Map();
  for(const pin of capture.runs||[]){
    const raw=await read(evidenceDir+pin.resultFile),run=JSON.parse(raw);
    assert.equal(hash(raw),pin.resultSha256);assert.equal(run.status,'PASS');
    assert.equal(run.targetApkSha256,capture.targetApkSha256);
    assert.equal(run.sourceCommit,capture.sourceCommit);
    assert.equal(run.runtime.startupReadyLogObserved,true);
    assert.equal(run.testApkSha256,pin.testApkSha256);
    assert.equal(hash(await read(evidenceDir+pin.testSourceFile)),pin.testSourceSha256);
    for(const [key,value] of Object.entries(capture.fixture))assert.deepEqual(run.fixture[key],value);
    if(pin.id==='refined')assert.equal(run.fixture.matchesMainFixtureOracle,true);
    runs.set(pin.id,run);
  }
  const expected=['home','accounts','transactions','budgets','recurring','reports','calendar','notes','work','income-goal','income-detail','add-expense','settings','more'];
  const captures=new Map(capture.screenshots.map(p=>[p.id,p]));
  assert.equal(captures.size,capture.screenshots.length);
  for(const id of expected)assert.ok(captures.has(id),'Current screenshot: '+id);
  const reportUi=(await read(captures.get('reports').uiEvidence)).toString();
  assert.ok(reportUi.includes('Migawka finansowa')&&reportUi.includes('Przepływ netto'),'Reports frame contains actual settled financial content, not a loader');
  const expenseUi=(await read(captures.get('add-expense').uiEvidence)).toString();
  assert.ok(expenseUi.includes('Dodaj wydatek')&&!expenseUi.includes('text="Kalkulator"'),'The actual full expense form is visible, not the quick-entry calculator');
  for(const shot of captures.values()){
    const raw=await read(shot.original),asset=await read(shot.asset),xml=await read(shot.uiEvidence);
    assert.equal(hash(raw),shot.sha256,'Unedited native PNG: '+shot.id);
    assert.equal(hash(asset),shot.sha256);
    assert.equal(hash(xml),shot.uiSha256);
    assert.equal(shot.edited,false);
    assert.equal(raw.readUInt32BE(16),shot.width);
    assert.equal(raw.readUInt32BE(20),shot.height);
    assert.equal(shot.width*20,shot.height*9);
    assert.ok(xml.toString().includes('package="'+capture.runtime.packageName+'"'));
    assert.equal(shipped.get(shot.asset),shot.sha256);
    if(runs.size){
      const run=runs.get(shot.captureRun),source=run?.screens.find(s=>s.id===shot.id);
      assert.ok(source,'Raw source run for '+shot.id);
      assert.equal(source.sha256,shot.sha256);assert.equal(source.xmlSha256,shot.uiSha256);
      assert.equal(run.testApkSha256,shot.testApkSha256);assert.equal(run.testSourceSha256,shot.testSourceSha256);
      assert.equal(run.capturedAt,shot.capturedAt);
    }
    assert.ok(!shipped.has(shot.original)&&!shipped.has(shot.uiEvidence),'Private QA evidence is not public');
  }
  assert.equal(capture.derivatives.length,captures.size*2);
  for(const pin of capture.derivatives){
    const bytes=await read(pin.asset);
    assert.equal(hash(bytes),pin.sha256);
    assert.equal(bytes.toString('ascii',8,12),'WEBP');
    assert.equal(pin.width*20,pin.height*9);
    assert.ok([...captures.values()].some(s=>s.sha256===pin.sourceSha256));
    assert.equal(shipped.get(pin.asset),pin.sha256);
  }
  const phone={window:{}};
  vm.runInNewContext((await read('phone-preview-data.js')).toString(),phone);
  const data=phone.window.KOVA_PHONE_DATA,ids=new Set(captures.keys());
  assert.equal(Object.keys(data.ui).length,27);
  for(const id of ids){
    const shot=captures.get(id),screen=data.screens.find(s=>s.id===id)||data.overrides[id];
    assert.ok(screen,'A native screen has preview metadata: '+id);
    assert.equal(screen.image,shot.asset);
    assert.equal(screen.captureDate,shot.capturedAt);
    assert.equal(screen.width,shot.width);
    assert.equal(screen.height,shot.height);
    assert.ok(Array.isArray(screen.hotspots),'Explicit hotspots prevent invented bounding boxes');
    const hierarchy=(await read(shot.uiEvidence)).toString();
    for(const [index,route] of screen.hotspots.entries()){
      assert.ok(ids.has(route.target)||route.target==='back','Unknown route '+route.target);
      const [x,y,w,h]=route.bounds;
      assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=1080&&y+h<=2400,`Bounds within 1080×2400: ${id}`);
      const [left,top,right,bottom]=route.sourceBounds;
      assert.ok(hierarchy.includes(`bounds="[${left},${top}][${right},${bottom}]"`),'Hotspot has a real native UI bounding box: '+id);
      assert.ok(route.uiLabel?.trim(),'Hotspot has a native source label');
      for(const other of screen.hotspots.slice(index+1)){
        const [a,b,c,d]=other.bounds;
        assert.ok(Math.max(x,a)>=Math.min(x+w,a+c)||Math.max(y,b)>=Math.min(y+h,b+d),'Hotspots may not overlap: '+id);
      }
    }
  }
  for(const id of ['income-detail','add-expense'])assert.equal(data.screens.find(s=>s.id===id).catalog,false);
  assert.ok(['home','transactions'].some(id=>data.overrides[id].hotspots.some(route=>route.target==='add-expense')),'Add expense can be reached from an actual screen control');
  assert.ok(data.screens.find(s=>s.id==='income-goal').hotspots.some(route=>route.target==='income-detail'),'Income goal detail opens from the captured goal card');
  assert.ok([data.overrides.more,data.screens.find(s=>s.id==='more-scroll')].filter(Boolean).some(screen=>screen.hotspots.some(route=>!['back','more','home','notes'].includes(route.target))),'Real More captures have at least one native feature transition');
  const landing=(await read('landing.js')).toString(),ctx={window:{}};
  vm.runInNewContext(landing.slice(landing.indexOf('  const videoSlides'),landing.indexOf('  const supported'))+';this.slides=videoSlides;',ctx);
  assert.equal(ctx.slides.length,8);
  const dict={window:{}};
  vm.runInNewContext(landing.slice(landing.indexOf('  const dictionaries'),landing.indexOf('  const videoSlides'))+';this.home=dictionaries;',dict);
  const languages=Object.keys(JSON.parse(await read('language-registry.json')));
  for(const lang of languages){
    const copy=dict.home[lang]||JSON.parse(await read('locales/'+lang+'.json')).home;
    assert.ok(copy.storyDemo.includes(capture.capturedAt)&&copy.workScreenNote.includes(captures.get('work').capturedAt),'Current capture date visible in '+lang);
  }
  for(const [index,id] of expected.slice(0,8).entries())assert.equal(ctx.slides[index].image,captures.get(id).asset);
  const html=(await read('index.html')).toString();
  for(const id of ['home','add-expense','budgets','income-goal','work']){
    assert.ok(html.includes(captures.get(id).asset.replace('/screenshots/','/screenshots/thumbs/').replace('.png','-720.webp')),'Current story/hero appearance: '+id);
  }
  assert.equal((html.match(/<figure data-screen-index=/g)||[]).length,8);
  assert.ok(html.includes('aria-labelledby="lightbox-title"'));
  for(const link of html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*data-lightbox="([^"]+)"[^>]*>/g))assert.equal(link[1],link[2]);
  assert.equal((html.match(/<button\b[^>]*\bdata-lightbox="/g)||[]).length,0,'All no-JS zoom controls are genuine image links');
  assert.ok(!manifest.files.some(p=>/^assets\/screenshots\/(?:thumbs\/)?(?:beta-nov|offline-demo|preview-|kova-work-income)/.test(p.path)));
  return {result:'PASS',version:capture.appVersionName,sourceCommit:capture.sourceCommit,actualScreens:captures.size,derivatives:capture.derivatives.length,synthetic:true,publicQAData:false,languages:27};
}
