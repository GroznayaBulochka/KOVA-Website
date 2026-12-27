import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {verifyPresentationPin} from '../scripts/release-data.mjs';
const root=new URL('../',import.meta.url),read=name=>readFile(new URL(name,root));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
export async function verifyNativePresentation(config){
  const capture=JSON.parse(await read(config.presentationEvidence));
  const compose=capture.schema==='compose-gallery-v1';
  const coherent=compose || capture.schema==='coherent-device-gallery-v1';
  const manifest=JSON.parse(await read('dist/build-manifest.json'));
  const shipped=new Map(manifest.files.map(pin=>[pin.path,pin.sha256]));
  verifyPresentationPin(config,capture);
  for(const change of [{appVersionCode:config.presentationVersionCode+1},{appVersionName:'0.0'},{sourceCommit:'00000000'},{data:'UNKNOWN'},{status:'INCOMPLETE'}]){
    assert.throws(()=>verifyPresentationPin(config,{...capture,...change}),/verified capture/);
  }
  assert.equal(capture.runtime.premium,compose?'COMPOSE_SYNTHETIC_NOT_PLAY':'INSTRUMENTATION_ONLY_MOCK_NOT_PLAY');
  if(!coherent)assert.equal(capture.runtime.startupReadyLogObserved,true);
  assert.equal(capture.payments,0);
  assert.match(capture.fixture.status,/^PASS/);
  if (compose) {
    assert.equal(capture.privateData,false);
    assert.equal(capture.runtime.capture,'ROBOLECTRIC_NATIVE_COMPOSE');
    assert.equal(capture.runtime.sdk,35);
    assert.equal(capture.sourceCommit.slice(0,8),config.appVersionSourceRevision);
    for(const src of capture.sources)assert.equal(hash(await read(src.path)),src.sha256);
    assert.ok(capture.sources.length>=8);
  } else {
    assert.match(capture.targetApkSha256,/^[a-f0-9]{64}$/i);
    assert.match(capture.testApkSha256,/^[a-f0-9]{64}$/i);
  }
  const evidenceDir=config.presentationEvidence.replace(/provenance\.json$/,'');
  if(!coherent)assert.match((await read(evidenceDir+'target-startup.log')).toString(),/Startup sequence successful/,'Real production startup log');
  assert.deepEqual(JSON.parse(await read(evidenceDir+'fixture.json')),capture.fixture);
  if(!coherent)assert.equal(hash(await read(evidenceDir+'OfflineOrdinaryNavigationQualificationTest.kt')),capture.testSourceSha256);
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
  const allShots=[...captures.values(),...(coherent?capture.alternates:[])];
  if(coherent){
    assert.equal(config.presentationLanguage,'en');
    assert.equal(capture.runtime.currency,'USD');
    assert.deepEqual(capture.alternates.map(p=>p.id),capture.screenshots.map(p=>p.id));
    assert.equal(new Set(allShots.map(s=>s.sha256)).size,allShots.length,'No duplicate native frames or themes');
    const projection=JSON.parse(await read(evidenceDir+'projection.json'));
    assert.deepEqual(projection,capture.projection);
    assert.equal(projection.asOf,capture.capturedAt);assert.equal(projection.currency,'USD');
    if(compose){
      assert.equal(capture.companions.length,4);
      for(const pin of capture.companions){
        const bytes=await read(pin.source);
        assert.equal(hash(bytes),pin.sourceSha256);
        assert.equal(hash(await read(pin.uiEvidence)),pin.uiSha256);
        assert.equal(shipped.get(pin.asset),pin.sha256);
        assert.ok(!shipped.has(pin.uiEvidence)&&!shipped.has(pin.source));
      }
      for(const pin of [...allShots.filter(s=>s.id==='home'||s.id==='accounts'),...capture.companions.filter(p=>p.device==='tablet')]){
        assert.ok((await read(pin.uiEvidence)).toString().includes('$19,766.79'));
      }
    } else {
    const receipts=JSON.parse(await read(evidenceDir+'native-receipts.json'));
    const rawFrames=JSON.parse(await read(evidenceDir+'native-phone-tablet.json'));
    assert.equal(rawFrames.locale,'en-US');assert.equal(rawFrames.balanceMinorUnits,projection.balanceMinor);
    assert.equal(rawFrames.assets.length,expected.length*4);
    for(const run of receipts)for(const pin of run.screens){
      const frame=rawFrames.assets.find(f=>f.screen===pin.id&&f.device===run.device&&f.theme===run.theme);
      assert.equal(frame.pngSha256,pin.sha256);assert.equal(frame.xmlSha256,pin.uiSha256);
      assert.equal(frame.targetApkSha256,capture.targetApkSha256);assert.match(frame.testApkSha256,/^[a-f0-9]{64}$/);
    }
    assert.deepEqual(receipts.map(r=>r.device+'-'+r.theme).sort(),['phone-dark','phone-light','tablet-dark','tablet-light']);
    const balance=new Intl.NumberFormat('en-US',{style:'decimal',minimumFractionDigits:2,maximumFractionDigits:2}).format(projection.balanceMinor/100);
    for(const run of receipts){
      assert.deepEqual(run.projection,projection);assert.equal(run.sourceCommit,capture.sourceCommit);
      assert.deepEqual(run.screens.map(s=>s.id),expected);
      for(const pin of run.screens)assert.match(pin.sha256,/^[a-f0-9]{64}$/);
      const home=(run.device==='phone'?allShots:capture.companions).find(p=>p.theme===run.theme&&(p.id==='home'||p.device==='tablet'));
      const ui=(await read(home.uiEvidence)).toString().replace(/[,\u00a0\u202f ]/g,'');
      assert.ok(ui.includes(balance.replaceAll(',',''))&&ui.includes('$'),'Real native balance in USD: '+run.device+'/'+run.theme);
      if(run.device==='phone')for(const s of run.screens){
        const pin=allShots.find(p=>p.id===s.id&&p.theme===run.theme);
        assert.equal(pin.sha256,s.sha256);assert.equal(pin.uiSha256,s.uiSha256);
      }
    }
    assert.deepEqual(capture.companions.map(p=>p.device+'-'+p.theme).sort(),['tablet-dark','tablet-light','wear-dark','wear-light']);
    for(const companion of capture.companions){
      const raw=await read(companion.source);
      assert.equal(raw.readUInt32BE(16),companion.width);assert.equal(raw.readUInt32BE(20),companion.height);
      assert.equal(hash(raw),companion.sourceSha256);assert.ok(!shipped.has(companion.source));
      assert.equal(shipped.get(companion.asset),companion.sha256);assert.equal(hash(await read(companion.asset)),companion.sha256);
      if(companion.device==='tablet'){
        assert.ok(companion.width>companion.height);assert.equal(hash(await read(companion.uiEvidence)),companion.uiSha256);
        assert.equal(companion.sourceSha256,receipts.find(r=>r.device==='tablet'&&r.theme===companion.theme).screens[0].sha256);
      }
    }
    }
  }
  const reportUi=(await read(captures.get('reports').uiEvidence)).toString();
  assert.ok(compose?/reports-period-trigger/i.test(reportUi)&&/net cash flow/i.test(reportUi)&&/cashflow trend/i.test(reportUi):coherent?/financial snapshot/i.test(reportUi)&&/net cash flow|net flow/i.test(reportUi):reportUi.includes('Migawka finansowa')&&reportUi.includes('Przepływ netto'),'Reports frame contains actual settled financial content, not a loader');
  const expenseUi=(await read(captures.get('add-expense').uiEvidence)).toString();
  assert.ok(compose?/add_transaction_amount/i.test(expenseUi)&&/add_transaction_save/i.test(expenseUi):coherent?/add expense/i.test(expenseUi)&&!/text="Calculator"/i.test(expenseUi):expenseUi.includes('Dodaj wydatek')&&!expenseUi.includes('text="Kalkulator"'),'The actual full expense form is visible, not the quick-entry calculator');
  for(const shot of allShots){
    const raw=await read(shot.original),asset=await read(shot.asset),xml=await read(shot.uiEvidence);
    assert.equal(hash(raw),shot.sha256,'Unedited native PNG: '+shot.id);
    assert.equal(hash(asset),shot.sha256);
    assert.equal(hash(xml),shot.uiSha256);
    assert.equal(shot.edited,false);
    assert.equal(raw.readUInt32BE(16),shot.width);
    assert.equal(raw.readUInt32BE(20),shot.height);
    assert.equal(shot.width*20,shot.height*9);
    if(compose)assert.ok(JSON.parse(xml).some(n=>n.label==='daily-gallery-viewport' && n.bounds.join()==='0,0,1080,2400'));
    else assert.ok(xml.toString().includes('package="'+capture.runtime.packageName+'"'));
    assert.equal(shipped.get(shot.asset),shot.sha256);
    if(runs.size){
      const run=runs.get(shot.captureRun),source=run?.screens.find(s=>s.id===shot.id);
      assert.ok(source,'Raw source run for '+shot.id);
      assert.equal(source.sha256,shot.sha256);assert.equal(source.xmlSha256,shot.uiSha256);
      assert.equal(run.testApkSha256,shot.testApkSha256);assert.equal(run.testSourceSha256,shot.testSourceSha256);
      assert.equal(run.capturedAt,shot.capturedAt);
    }
    if(coherent)assert.equal(shot.original,shot.asset,'Only the intended full resolution screenshot is public');
    else assert.ok(!shipped.has(shot.original));
    assert.ok(!shipped.has(shot.uiEvidence),'Private QA evidence is not public');
  }
  assert.equal(capture.derivatives.length,allShots.length*2);
  for(const pin of capture.derivatives){
    const bytes=await read(pin.asset);
    assert.equal(hash(bytes),pin.sha256);
    assert.equal(bytes.toString('ascii',8,12),'WEBP');
    assert.equal(pin.width*20,pin.height*9);
    assert.ok(allShots.some(s=>s.sha256===pin.sourceSha256));
    assert.equal(shipped.get(pin.asset),pin.sha256);
  }
  const phone={window:{}};
  vm.runInNewContext((await read('phone-preview-data.js')).toString(),phone);
  const data=phone.window.KOVA_PHONE_DATA,ids=new Set(captures.keys());
  assert.equal(Object.keys(data.ui).length,27);
  for(const shot of allShots){
    const id=shot.id,screen=data.screens.find(s=>s.id===id)||data.overrides[id];
    assert.ok(screen,'A native screen has preview metadata: '+id);
    assert.equal(screen.image,captures.get(id).asset);
    assert.equal(screen.captureDate,shot.capturedAt);
    assert.equal(screen.width,shot.width);
    assert.equal(screen.height,shot.height);
    assert.ok(Array.isArray(screen.hotspots),'Explicit hotspots prevent invented bounding boxes');
    const hierarchy=(await read(shot.uiEvidence)).toString();
    const hotspots=shot.theme==='light'?(screen.lightHotspots??screen.hotspots):screen.hotspots;
    for(const [index,route] of hotspots.entries()){
      assert.ok(ids.has(route.target)||route.target==='back','Unknown route '+route.target);
      const [x,y,w,h]=route.bounds;
      assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=1080&&y+h<=2400,`Bounds within 1080×2400: ${id}`);
      const [left,top,right,bottom]=route.sourceBounds;
      if(compose){
        assert.ok(JSON.parse(hierarchy).some(row=>row.action&&row.label===route.uiLabel&&row.bounds.join()===route.sourceBounds.join()),'Genuine Compose action: '+id+' / '+route.target);
        assert.deepEqual([x,y,w,h],[left,top,right-left,bottom-top]);
      } else assert.ok(hierarchy.includes(`bounds="[${left},${top}][${right},${bottom}]"`),'Hotspot has a real native UI bounding box: '+id);
      assert.ok(route.uiLabel?.trim(),'Hotspot has a native source label');
      for(const other of hotspots.slice(index+1)){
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
    assert.ok(copy.storyDemo.includes(capture.capturedAt),'Current capture date disclosed in the story in '+lang);
    assert.ok(copy.featurePreviewNote?.trim(),'Fictional-data disclosure in feature previews: '+lang);
  }
  assert.equal(captures.get('work').capturedAt,capture.capturedAt,'Work simulator screenshot remains part of the pinned native capture set');
  for(const [index,id] of expected.slice(0,8).entries())assert.equal(ctx.slides[index].image,captures.get(id).asset);
  const html=(await read('index.html')).toString();
  for(const id of ['home','add-expense','budgets','income-goal']){
    assert.ok(html.includes(captures.get(id).asset.replace('/screenshots/','/screenshots/thumbs/').replace('.png','-720.webp')),'Current story/hero appearance: '+id);
  }
  // Work is linked from the feature explorer and simulator.
  const simulatorWork=data.screens.find(s=>s.id==='work')||data.overrides.work;
  assert.equal(simulatorWork.image,captures.get('work').asset);
  const workThumb=simulatorWork.image.replace('/screenshots/','/screenshots/thumbs/').replace('.png','-720.webp');
  assert.ok(capture.derivatives.some(p=>p.asset===workThumb&&shipped.get(workThumb)===p.sha256),'Pinned Work simulator thumbnail remains published');
  assert.equal((html.match(/<figure data-screen-index=/g)||[]).length,8);
  assert.ok(html.includes('aria-labelledby="lightbox-title"'));
  for(const link of html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*data-lightbox="([^"]+)"[^>]*>/g))assert.equal(link[1],link[2]);
  assert.equal((html.match(/<button\b[^>]*\bdata-lightbox="/g)||[]).length,0,'All no-JS zoom controls are genuine image links');
  assert.ok(!manifest.files.some(p=>/^assets\/screenshots\/(?:thumbs\/)?(?:beta-nov|offline-demo|preview-|kova-work-income)/.test(p.path)));
  return {result:'PASS',version:capture.appVersionName,sourceCommit:capture.sourceCommit,phoneDestinations:captures.size,
    actualPhoneImages:allShots.length,otherDeviceImages:coherent?capture.companions.length+capture.watchScreens.length:0,
    derivatives:capture.derivatives.length,synthetic:true,publicQAData:false,languages:27};
}
