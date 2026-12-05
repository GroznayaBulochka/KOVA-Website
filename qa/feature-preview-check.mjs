// Verify the localized, no-JS disclosure cards and every published screenshot
// against its native-capture evidence. CI uses only website files, no emulator.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {languages,file} from '../scripts/seo.mjs';
import {sha256} from '../scripts/asset-versioning.mjs';
import {featureFixtureAsOf,verifyFeatureCaptureChronology} from '../scripts/release-data.mjs';

const root=new URL('../',import.meta.url),
  read=name=>readFile(new URL(name,root)),
  readText=async name=>(await read(name)).toString(),
  json=async name=>JSON.parse(await readText(name));
const featureProof=await json('qa/artifacts/feature-preview-2026-12-04/feature-captures-provenance.json');
const manifest=await json('dist/build-manifest.json');
const shipped=new Map(manifest.files.map(p=>[p.path,p.sha256]));
const screens={expenses:'featureExpenses',budgets:'featureBudgets',goals:'featureGoals',accounts:'featureAccounts',payments:'featurePaymentSuggestions',work:'featureWork',calendar:'featureCalendar',reports:'featureReports'};
const distinct=new Set();
const expectedPaths=(id,theme)=>{
  const prefix=`current-20261204-${theme}-feature-${id}`;
  return [`assets/features/${prefix}.png`,... [360,720].map(width=>`assets/features/thumbs/${prefix}-${width}.webp`)];
};
assert.equal(featureProof.schema,'native-feature-preview-v1');
assert.equal(featureProof.status,'PASS');
assert.equal(featureProof.data,'FICTIONAL_SYNTHETIC_ONLY');
assert.equal(featureProof.fixtureAsOf,featureFixtureAsOf);
verifyFeatureCaptureChronology(featureProof);
assert.equal(featureProof.actualDeviceNotificationsRead,false);
assert.equal(featureProof.userFinancialRecordsRead,false);
assert.equal(featureProof.userFinancialRecordsWritten,false);
assert.equal(featureProof.paymentsExecuted,0);
assert.match(featureProof.sourceManifestSha256,/^[a-f0-9]{64}$/i);
assert.match(featureProof.appEvidence.sourceCommit,/^[a-f0-9]{40}$/i);
for(const key of ['sourceCommit','appVersionName','appVersionCode','targetApkSha256','testApkSha256','testSourceSha256'])assert.equal(featureProof[key],featureProof.appEvidence[key],`Capture identity alias ${key}`);
for(const key of ['targetApkSha256','testApkSha256','testSourceSha256'])assert.match(featureProof.appEvidence[key],/^[a-f0-9]{64}$/i);
assert.equal(featureProof.appEvidence.sourceSnapshot.baseCommit,featureProof.sourceCommit);
assert.ok(Array.isArray(featureProof.appEvidence.sourceSnapshot.modifiedSourceFiles));
assert.equal(featureProof.screenshots.length,16);
assert.equal(featureProof.derivatives.length,32);
const dims={};
for(const id of Object.keys(screens))for(const theme of ['dark','light']){
  const [original,...thumbs]=expectedPaths(id,theme);
  const pin=featureProof.screenshots.find(p=>p.id===id&&p.theme===theme);
  assert.ok(pin,`${id}/${theme}: actual native capture proof required`);
  assert.equal(pin.asset,original);
  assert.equal(pin.edited,false);
  assert.ok(pin.captureMethod?.trim(),`${id}/${theme}: real native capture method`);
  const png=await read(pin.asset);
  assert.equal(png.readUInt32BE(16),pin.width);
  assert.equal(png.readUInt32BE(20),pin.height);
  assert.equal(png.length,pin.bytes);
  if(dims[id])assert.deepEqual([pin.width,pin.height],dims[id],`${id}: consistent theme viewport`);else dims[id]=[pin.width,pin.height];
  const expected=[pin,...thumbs.map((asset,index)=>{
    const item=featureProof.derivatives.find(p=>p.id===id&&p.theme===theme&&p.asset===asset);
    assert.ok(item,`${id}/${theme}: missing proportional derivative ${asset}`);
    assert.equal(item.sourceSha256,pin.sha256);
    assert.equal(item.width,[360,720][index]);
    assert.equal(item.height,Math.round(pin.height*item.width/pin.width));
    return item;
  })];
  for(const item of expected){
    const asset=item.asset;
    assert.ok(!distinct.has(asset),'Every card has its own corresponding app screen');distinct.add(asset);
    const bytes=await read(asset);assert.equal(bytes.length,item.bytes,`Native asset size ${asset}`);
    assert.equal(sha256(bytes),item.sha256,`Source pin ${asset}`);
    assert.equal(sha256(await read('dist/'+asset)),item.sha256,`Published bytes ${asset}`);
    assert.equal(shipped.get(asset),item.sha256,`Published manifest ${asset}`);
  }
}
assert.equal(distinct.size,48);
assert.ok(shipped.has('feature-preview.js'));
assert.ok(![...shipped.keys()].some(path=>path.startsWith('qa/')),'QA evidence not public');
const landing=await readText('landing.js'),dictionary={window:{}};
vm.runInNewContext(landing.slice(landing.indexOf('  const dictionaries'),landing.indexOf('  const videoSlides'))+';this.home=dictionaries;',dictionary);
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
for(const lang of languages){
  const html=await readText('dist/'+file('index',lang));
  const copy=dictionary.home[lang]||(await json('locales/'+lang+'.json')).home;
  const section=html.match(/<section\b[^>]*\bid="features"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(section,`${lang}: feature section exists`);
  assert.equal((section.match(/data-feature-preview=/g)||[]).length,8,`${lang}: exactly eight disclosed cards`);
  assert.equal((section.match(/\bdata-feature-explorer(?=[\s>])/g)||[]).length,1,`${lang}: a single feature explorer`);
  assert.equal((section.match(/\bdata-feature-stage(?=[\s>])/g)||[]).length,1,`${lang}: a single stable panel stage`);
  assert.match(section,/<div\b(?=[^>]*\bdata-feature-stage(?=[\s>]))(?=[^>]*\bhidden(?=[\s>]))[^>]*>\s*<\/div>/,`${lang}: hidden empty stage before enhancement, native fallback remains usable`);
  assert.doesNotMatch(html,/<article\b[^>]*\bclass="[^"]*\bwork-highlight\b/,`${lang}: work is presented once in the feature explorer, not repeated in a separate block`);
  assert.ok(section.includes(esc(copy.featurePreviewHint)));
  assert.doesNotMatch(section,/assets\/screenshots\//,`${lang}: feature-specific captures are independent of the pinned phone gallery`);
  for(const [id,key] of Object.entries(screens)){
    const markup=section.match(new RegExp(`<details\\b[^>]*\\bdata-feature-preview="${id}"[^>]*>[\\s\\S]*?<\\/details>`))?.[0];
    assert.ok(markup,`${lang}/${id}: native disclosure element`);
    assert.match(markup,/<summary>[\s\S]+?<\/summary>/);
    assert.ok(markup.includes('data-feature-content'));
    for(const k of [key,key+'Copy',id==='payments'?'featurePaymentPreviewNote':'featurePreviewNote']){
      assert.ok(copy[k]?.trim(),`${lang}/${id}: translated ${k}`);
      assert.ok(markup.includes(`data-i18n="${k}">${esc(copy[k])}</`),`${lang}/${id}: complete server-rendered copy ${k}`);
    }
    assert.ok(markup.includes(`alt="${esc(copy[key])}" data-i18n-alt="${key}"`),`${lang}/${id}: translated accessible image title`);
    assert.match(markup,/<img\b[^>]*loading="lazy"/);
    const [width,height]=dims[id];
    const images=[...markup.matchAll(/<img\b[^>]*>/g)].map(m=>m[0]);
    assert.equal(images.length,2,`${lang}/${id}: original and no-JS image`);
    for(const image of images){
      assert.ok(image.includes(`width="${width}" height="${height}"`),`${lang}/${id}: native dimensions`);
      assert.ok(image.includes('sizes="(max-width:560px) 180px, 205px"'),`${lang}/${id}: truthful responsive image-size hint`);
    }
    for(const theme of ['dark','light'])for(const asset of expectedPaths(id,theme))assert.ok(markup.includes(`${asset}?v=${manifest.version}`),`${lang}/${id}: correct versioned ${theme} asset ${asset}`);
    const darkFile=expectedPaths(id,'dark')[0]+'?v='+manifest.version;
    assert.ok(markup.includes(`href="${darkFile}" data-lightbox="${darkFile}"`),`${lang}/${id}: full original screenshot link`);
    assert.ok(markup.includes(`href="${expectedPaths(id,'light')[0]}?v=${manifest.version}"`),`${lang}/${id}: full alternate original screenshot link`);
    assert.ok(markup.includes('<noscript>'),`${lang}/${id}: screenshot available without JavaScript`);
    assert.doesNotMatch(markup,/\b(?:src|srcset|href)="https?:\/\//i,`${lang}/${id}: no external screenshot dependency`);
    if(id==='payments'){
      const currency=featureProof.screenshots.find(p=>p.id===id&&p.theme==='dark')?.exampleCurrency||featureProof.exampleCurrency;
      if(currency)assert.ok(copy.featurePaymentPreviewNote.includes(currency),`${lang}: the payment example caption must use the actual fixture currency ${currency}`);
    }
  }
  const scripts=JSON.parse(html.match(/<script type="application\/json" id="kova-runtime-scripts">([^<]+)<\/script>/)[1]);
  assert.ok(scripts.some(name=>name.startsWith('feature-preview.js?')),`${lang}: enhancement script belongs to this build`);
}
console.log(JSON.stringify({result:'PASS',languages:languages.length,featureCards:8,stableStage:1,duplicateWorkBlock:0,correspondingNativeAssetPins:distinct.size,featurePreview:'separate synthetic-only native feature capture set',fixtureAsOf:featureProof.fixtureAsOf,capturedAt:featureProof.capturedAt,appVersionCode:featureProof.appVersionCode,serverRendered:true}));
