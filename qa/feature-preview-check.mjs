// Verify the localized, no-JS disclosure cards and every published screenshot
// against its native-capture evidence. CI uses only website files, no emulator.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {languages,file} from '../scripts/seo.mjs';
import {sha256} from '../scripts/asset-versioning.mjs';
import {galleryFeaturePaths as expectedPaths,galleryFeatureScreens,verifyGalleryFeatures} from '../scripts/release-data.mjs';

const root=new URL('../',import.meta.url),
  read=name=>readFile(new URL(name,root)),
  readText=async name=>(await read(name)).toString(),
  json=async name=>JSON.parse(await readText(name));
const config=await json('release-config.json');
const proof=await json(config.presentationEvidence);
const {screenshots,derivatives}=await verifyGalleryFeatures(proof,read,config);
const manifest=await json('dist/build-manifest.json');
const shipped=new Map(manifest.files.map(p=>[p.path,p.sha256]));
const screens={expenses:'featureExpenses',budgets:'featureBudgets',goals:'featureGoals',accounts:'featureAccounts',payments:'featurePaymentSuggestions',work:'featureWork',calendar:'featureCalendar',reports:'featureReports'};
assert.deepEqual(galleryFeatureScreens,{expenses:'add-expense',budgets:'budgets',goals:'income-goal',accounts:'accounts',payments:'recurring',work:'work',calendar:'calendar',reports:'reports'});
assert.equal(screenshots.length,16);
assert.equal(derivatives.length,32);
const distinct=new Set();
for(const pin of [...screenshots,...derivatives]){
  assert.ok(!distinct.has(pin.asset),'Every card has its own corresponding app screen');
  distinct.add(pin.asset);
  assert.equal(sha256(await read('dist/'+pin.asset)),pin.sha256,`Published bytes ${pin.asset}`);
  assert.equal(shipped.get(pin.asset),pin.sha256,`Published manifest ${pin.asset}`);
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
  assert.doesNotMatch(section,/assets\/features\//,`${lang}: old gallery images are not published`);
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
    const {width,height}=screenshots.find(pin=>pin.id===galleryFeatureScreens[id]);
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
      assert.ok(copy.featurePaymentPreviewNote.includes('USD'),`${lang}: recurring payment example currency`);
    }
  }
  const scripts=JSON.parse(html.match(/<script type="application\/json" id="kova-runtime-scripts">([^<]+)<\/script>/)[1]);
  assert.ok(scripts.some(name=>name.startsWith('feature-preview.js?')),`${lang}: enhancement script belongs to this build`);
}
console.log(JSON.stringify({result:'PASS',languages:languages.length,featureCards:8,stableStage:1,duplicateWorkBlock:0,correspondingNativeAssetPins:distinct.size,featurePreview:proof.schema,capturedAt:proof.capturedAt,appVersionCode:proof.appVersionCode,serverRendered:true}));
