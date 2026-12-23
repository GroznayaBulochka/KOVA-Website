import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {verifyAlphaDocuments,revision} from './alpha-documents.mjs';
import {publicationBlockers} from '../scripts/publication-policy.mjs';
import {officialTestingUrl,publicRelease} from '../scripts/release-data.mjs';
import {prepareRenderer,languages,file,robots,sitemap} from '../scripts/seo.mjs';
const read=name=>readFile(new URL('../'+name,import.meta.url),'utf8');
const checks=[];const check=(label,fn)=>{fn();checks.push(label);};
const config=JSON.parse(await read('release-config.json'));
check('Current contract and honest availability',()=>{
 assert.equal(config.contract,'KOVA_PHONE_LOCAL_FREEMIUM_V1');assert.equal(config.productModel,'FREE_BASE_OPTIONAL_PREMIUM');
 assert.equal(config.publicDownloadAvailable,false);assert.equal(config.premium.price,null);assert.equal(config.premium.salesAvailable,false);
 assert.equal(config.publisher,'Vladyslav Konohrai');assert.equal(config.brand,'KOVA Development');
 const release=publicRelease(config);
 assert.equal(release.available,false);assert.equal(release.storeUrl,null);assert.equal(release.testingUrl,officialTestingUrl);
 assert.equal(release.applicationUrl,'mailto:contact@kovacompass.app?subject=KOVA%20Android%20beta');
});
check('Unverified Play links cannot enable downloads',()=>{
 assert.throws(()=>publicRelease({...config,publicDownloadAvailable:true,storeUrl:'https://example.com'}));
 assert.throws(()=>publicRelease({...config,publicDownloadAvailable:true,storeListingVerified:true,storeUrl:officialTestingUrl}));
 assert.throws(()=>publicRelease({...config,publicDownloadAvailable:true,storeUrl:'https://play.google.com/store/apps/details?id=com.kova.budget'}));
 assert.equal(publicRelease({...config,publicDownloadAvailable:true,storeListingVerified:true,storeUrl:'https://play.google.com/store/apps/details?id=com.kova.budget'}).available,true);
});
check('Only the official test opt-in destination is accepted; email remains the fallback',()=>{
 for(const testingUrl of ['https://example.com','http://play.google.com/apps/testing/com.kova.budget','https://play.google.com/apps/testing/com.example.budget',officialTestingUrl+'?source=test',officialTestingUrl+'#fragment','https://play.google.com/store/apps/details?id=com.kova.budget']){
  assert.throws(()=>publicRelease({...config,closedTest:{...config.closedTest,testingUrl}}));
 }
 const fallback=publicRelease({...config,closedTest:{...config.closedTest,testingUrl:null}});
 assert.equal(fallback.testingUrl,null);assert.equal(fallback.applicationUrl,publicRelease(config).applicationUrl);
});
const legalPins=await verifyAlphaDocuments({dist:true});
assert.equal(legalPins.length,54);
for(const {path} of legalPins)checks.push(path+': closed-alpha source and output match public pins');
const render=await prepareRenderer(new URL('../',import.meta.url));
const output=new URL('artifacts/content-refresh-2026-10-29/production-samples/',import.meta.url);await mkdir(output,{recursive:true});
for(const language of languages){
 const html=await read('dist/'+file('index',language));
 check(language+': official alpha opt-in and private email fallback are usable without JavaScript',()=>{
  const anchors=[...html.matchAll(/<a\b[^>]*>/g)].map(m=>m[0]);
  const primary=anchors.filter(a=>/\sdata-primary-cta(?=\s|>)/.test(a));
  assert.equal(primary.length,2);
  assert.ok(primary.some(a=>a.includes('href="'+officialTestingUrl+'"')&&a.includes('data-cta-location="hero"')));
  assert.ok(primary.every(a=>a.includes('data-cta-action="closed_test"')&&!a.includes('/store/apps/details')));
  for(const a of primary)if(a.includes('target="_blank"'))assert.match(a,/rel="(?=[^"]*\bnoopener\b)(?=[^"]*\bnoreferrer\b)[^"]*"/);
  assert.equal((html.match(/data-webmail-compose/g)||[]).length,2);
  assert.ok(primary.some(a=>a.includes('href="'+officialTestingUrl+'"')&&a.includes('data-cta-location="closing"')));
  const fallbacks=anchors.filter(a=>/\sdata-alpha-access(?=\s|>)/.test(a));
  assert.equal(fallbacks.length,2);
  assert.ok(fallbacks.every(a=>a.includes('href="'+publicRelease(config).applicationUrl+'"')&&a.includes('data-i18n="alphaAccess"')));
  assert.ok(html.includes('id="closed-test"')&&html.includes('contact@kovacompass.app'));
 });
 check(language+': static Free/Premium and one clear launch action',()=>{
  assert.ok(html.includes('data-primary-cta'));assert.ok(html.includes('KOVA Premium'));
  assert.ok(!html.includes('<script src="translations.js"'));assert.ok(html.includes('runtime-bootstrap.js'));
  assert.ok(html.includes('srcset='));assert.ok(html.includes('data-i18n="heroPrivacy"'));
  assert.ok(html.includes('https://www.instagram.com/kova_money/'));
  assert.ok(!html.includes('data-i18n-alt="undefined"'));
 });
 const status=await read('dist/'+file('status',language));
 check(language+': development source version is separate from dated captures',()=>{
  assert.ok(status.includes(config.appVersionName+' ('+config.appVersionCode+')'));
  assert.ok(html.includes('data-development-version>'+config.appVersionName+'<'));
 });
 for(const page of ['privacy','terms']){
  const legal=await read('dist/'+file(page,language));
  check(`${page}/${language}: current product facts precede the alpha document without JS`,()=>{
   const facts=legal.match(/<div data-product-notes>([\s\S]*?)<\/div>/)?.[1];
   assert.ok(facts?.includes(revision));
   assert.doesNotMatch(facts, /<p>\s*(?:null|undefined)?\s*<\/p>/i);
   assert.ok(facts.includes('href="/'+file('security',language)),'Link to localized sharing and sync details');
   assert.ok(legal.indexOf('data-product-notes')<legal.indexOf('data-legal-source'));
   assert.ok(page==='privacy' ? facts.includes('Frankfurter') && facts.includes('NBP') : facts.includes('KOVA Pro'));
  });
  check(`${page}/${language}: dated alpha content and working document links`,()=>{
   assert.ok(legal.includes(revision));assert.ok(!legal.includes('href="#"'));
   assert.ok(legal.includes('KOVA Split') && legal.includes('1.0.10.0.0.0'), 'Split and tester pass must be present in the full text');
  });
 }
}
for(const [page,language] of [['index','pl'],['index','en'],['status','en'],['privacy','en'],['404','pl']]){
 const html=await render(await read(page+'.html'),page,language,config.canonicalOrigin,true);
 await writeFile(new URL(file(page,language),output),html.replace(/^[ \t]+$/gm,''));
 check(`${page}/${language}: production sample generated`,()=>{assert.ok(html.includes('rel="canonical"')||page==='404');assert.ok(html.includes('og:image'));assert.ok(!html.includes('OWNER_INPUT_REQUIRED'));});
}
await writeFile(new URL('robots.txt',output),robots(config.canonicalOrigin,true));await writeFile(new URL('sitemap.xml',output),sitemap(config.canonicalOrigin));
await writeFile(new URL('README.txt',output),'Verification samples only, not a deployable release. No approval flags were changed. Deploy only dist/ produced by the gated build:public command.\n');
const websiteBlockers=publicationBlockers(config);
const productBlockers=publicationBlockers({...config,publicationProfile:'PRODUCT_LAUNCH'});
check('Owner-approved prelaunch site can publish; product launch remains gated',()=>{assert.deepEqual(websiteBlockers,[]);assert.ok(productBlockers.includes('legalApproved'));assert.ok(productBlockers.includes('operatorLegalQualified'));assert.ok(productBlockers.includes('supportContactOperationallyVerified'));});
const report={result:'PASS',checks:checks.length,passed:checks,languages:languages.length,alphaDocuments:legalPins.length,releaseBuild:{websiteBlockers,productBlockers},productionSamples:'Verification only; not deployed',published:false};
await writeFile(new URL('artifacts/content-refresh-2026-10-29/contracts.json',import.meta.url),JSON.stringify(report,null,2));
console.log(JSON.stringify({result:'PASS',checks:checks.length,alphaDocuments:legalPins.length,websiteReady:websiteBlockers.length===0,productLaunchBlocked:productBlockers.length>0}));
