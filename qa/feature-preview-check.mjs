// Verify the localized, no-JS disclosure cards and every published screenshot
// against its native-capture evidence. CI uses only website files, no emulator.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {languages,file} from '../scripts/seo.mjs';
import {sha256} from '../scripts/asset-versioning.mjs';

const root=new URL('../',import.meta.url),
  read=name=>readFile(new URL(name,root)),
  readText=async name=>(await read(name)).toString(),
  json=async name=>JSON.parse(await readText(name));
const release=await json('release-config.json');
const native=await json(release.presentationEvidence);
const component=await json('qa/artifacts/feature-preview-2026-12-04/payment-suggestions-provenance.json');
const manifest=await json('dist/build-manifest.json');
const shipped=new Map(manifest.files.map(p=>[p.path,p.sha256]));
const nativePins=new Map([...native.screenshots,...(native.alternates??[]),...native.derivatives].map(p=>[p.asset,p.sha256]));
const componentPins=new Map([...component.screenshots,...component.derivatives].map(p=>[p.asset,p.sha256]));
const screens={expenses:['add-expense','featureExpenses'],budgets:['budgets','featureBudgets'],goals:['income-goal','featureGoals'],accounts:['accounts','featureAccounts'],payments:['payment-suggestions','featurePaymentSuggestions'],work:['work','featureWork'],calendar:['calendar','featureCalendar'],reports:['reports','featureReports']};
const distinct=new Set();
const expectedPaths=(id,shot,theme)=>{
  const base=id==='payments'?'assets/features':'assets/screenshots',prefix=`current-20261204-${theme}-${shot}`;
  return [`${base}/${prefix}.png`,... [360,720].map(width=>`${base}/thumbs/${prefix}-${width}.webp`)];
};
assert.equal(component.schema,'native-component-preview-v1');
assert.equal(component.status,'PASS');
assert.equal(component.data,'FICTIONAL_SYNTHETIC_ONLY');
assert.equal(component.actualDeviceNotificationsRead,false);
assert.equal(component.financialRecordsWritten,false);
assert.equal(component.paymentsExecuted,0);
assert.equal(component.appEvidence.testResult,'OK (2 tests)');
for(const pin of component.screenshots){
  assert.equal(pin.edited,false);
  const png=await read(pin.asset);
  assert.equal(png.readUInt32BE(16),pin.width);
  assert.equal(png.readUInt32BE(20),pin.height);
}
for(const [id,[shot]] of Object.entries(screens))for(const theme of ['dark','light'])for(const asset of expectedPaths(id,shot,theme)){
  const proof=id==='payments'?componentPins:nativePins;
  assert.ok(proof.has(asset),`${id}: matching capture evidence for ${asset}`);
  assert.ok(!distinct.has(asset),'Every card has its own corresponding app screen');distinct.add(asset);
  assert.equal(sha256(await read(asset)),proof.get(asset),`Source pin ${asset}`);
  assert.equal(sha256(await read('dist/'+asset)),proof.get(asset),`Published bytes ${asset}`);
  assert.equal(shipped.get(asset),proof.get(asset),`Published manifest ${asset}`);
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
  for(const [id,[shot,key]] of Object.entries(screens)){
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
    for(const theme of ['dark','light'])for(const asset of expectedPaths(id,shot,theme))assert.ok(markup.includes(`${asset}?v=${manifest.version}`),`${lang}/${id}: correct versioned ${theme} asset ${asset}`);
    const darkFile=expectedPaths(id,shot,'dark')[0]+'?v='+manifest.version;
    assert.ok(markup.includes(`href="${darkFile}" data-lightbox="${darkFile}"`),`${lang}/${id}: full original screenshot link`);
    assert.ok(markup.includes('<noscript>'),`${lang}/${id}: screenshot available without JavaScript`);
    assert.doesNotMatch(markup,/\b(?:src|srcset|href)="https?:\/\//i,`${lang}/${id}: no external screenshot dependency`);
  }
  const scripts=JSON.parse(html.match(/<script type="application\/json" id="kova-runtime-scripts">([^<]+)<\/script>/)[1]);
  assert.ok(scripts.some(name=>name.startsWith('feature-preview.js?')),`${lang}: enhancement script belongs to this build`);
}
console.log(JSON.stringify({result:'PASS',languages:languages.length,featureCards:8,stableStage:1,duplicateWorkBlock:0,correspondingNativeAssetPins:distinct.size,paymentPreview:'supplemental synthetic-only component capture',serverRendered:true}));
