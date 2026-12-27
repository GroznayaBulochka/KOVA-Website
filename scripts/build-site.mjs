// Public output is an allowlist. Never deploy the repository root.
import { readFile, writeFile, mkdir, copyFile, readdir, unlink, lstat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import {pages,languages,file,prepareRenderer,sitemap,robots} from './seo.mjs';
import {publicRelease,verifyPresentationPin,verifyPublicAssetPins,featureCaptureEvidence,verifyGalleryFeatures,retiredFeatureCaptureAssets,verifyFeatureCapturePins} from './release-data.mjs';
import {buildVersion,versionReferences,sha256} from './asset-versioning.mjs';
import {publicationBlockers} from './publication-policy.mjs';
const root = fileURLToPath(new URL('..',import.meta.url));
const config = JSON.parse(await readFile(resolve(root,'release-config.json'),'utf8'));
await writeFile(resolve(root,'release-public.js'),'// Generated from release-config.json.\nwindow.KOVA_RELEASE = '+JSON.stringify(publicRelease(config))+';\n');
if (process.argv.includes('--release')) {
  const missing = publicationBlockers(config);
  if (missing.length) { console.error('BLOCKED: '+missing.join(', ')); process.exit(2); }
  await (await import('../qa/alpha-documents.mjs')).verifyAlphaDocuments();
}
const isRelease=process.argv.includes('--release');
const renderSeo=await prepareRenderer(new URL('../',import.meta.url));
const legacyScreens=[
  ...['home','accounts','transactions','budgets','recurring','reports','calendar','notes'].map(id=>`assets/screenshots/offline-demo-${id}.png`),
  'assets/screenshots/kova-work-income.png',
  ...['beta-nov21-home','beta-nov21-accounts','beta-nov21-transactions','beta-nov21-budgets','beta-nov21-add-expense','beta-nov15-income','beta-nov15-income-detail'].flatMap(id=>[`assets/screenshots/${id}.png`,...[360,720].map(width=>`assets/screenshots/thumbs/${id}-${width}.webp`)]),
  ...['income-goal','savings-goal','settings','income-detail','savings-detail'].map(id=>`assets/screenshots/preview-${id}.png`),
  ...['income-goal','savings-goal','settings','income-detail','savings-detail'].flatMap(id=>[360,720].map(width=>`assets/screenshots/thumbs/preview-${id}-${width}.webp`)),
  ...['offline-demo-home','offline-demo-accounts','offline-demo-transactions','offline-demo-budgets','offline-demo-recurring','offline-demo-reports','offline-demo-calendar','offline-demo-notes','kova-work-income'].flatMap(id=>[360,720].map(width=>`assets/screenshots/thumbs/${id}-${width}.webp`))
];
let publicScreens=legacyScreens;
let publicTablets=[];
const heroPreviews=['tablet','wear'].flatMap(device=>['dark','light'].map(theme=>'assets/preview/'+device+'/home-'+theme+'.webp'));
let publicWatchScreens=[];
const existingGalleryHashes=new Set();
const nativeScreenPath=/^assets\/screenshots\/(?:current-\d{8}-[a-z0-9-]+\.png|thumbs\/current-\d{8}-[a-z0-9-]+-(?:360|720)\.webp)$/;
const nativeCapture=/^qa\/artifacts\/presentation-\d{4}-\d{2}-\d{2}-native\/provenance\.json$/.test(config.presentationEvidence);
if(nativeCapture){
  const capture=JSON.parse(await readFile(resolve(root,config.presentationEvidence),'utf8'));
  verifyPresentationPin(config,capture);
  const phonePins=[...capture.screenshots,...(capture.alternates??[]),...capture.derivatives];
  for(const pin of [...capture.screenshots,...(capture.alternates??[])])existingGalleryHashes.add(pin.sha256);
  publicScreens=phonePins.map(pin=>pin.asset);
  if(['coherent-device-gallery-v1','compose-gallery-v1'].includes(capture.schema)){
    publicTablets=['assets/tablet/home-dark.webp','assets/tablet/home-light.webp'];
    if(!publicTablets.every(path=>capture.companions.some(pin=>pin.asset===path)))
      throw Error('Both native tablet themes are required.');
    const watchPages='add-expense add-income goals work work-active work-break shopping tasks overview category accounts categories'.split(' ');
    publicWatchScreens=watchPages.flatMap(id=>['light','dark'].map(theme=>'assets/wear/'+id+'-'+theme+'.webp'));
    if(capture.watchScreens?.length!==publicWatchScreens.length||!publicWatchScreens.every(asset=>capture.watchScreens.some(pin=>pin.asset===asset)))
      throw Error('The wearable gallery requires a verified native shot for each view and theme.');
    await verifyPublicAssetPins(capture.companions,[...publicTablets,'assets/wear/home-dark.webp','assets/wear/home-light.webp'],name=>readFile(resolve(root,name)),'Native companion');
    await verifyPublicAssetPins(capture.watchScreens,publicWatchScreens,name=>readFile(resolve(root,name)),'Native Wear');
    await verifyPublicAssetPins(capture.heroPreviews,heroPreviews,name=>readFile(resolve(root,name)),'Fitted hero images');
    for (const preview of capture.heroPreviews) {
      const source=capture.companions.find(pin=>pin.asset===preview.asset.replace('/preview/','/'));
      if(!source || preview.sourceSha256!==source.sha256 || preview.width*source.height!==preview.height*source.width)
        throw Error('Hero preview does not match companion original: '+preview.asset);
    }
  }
  if(publicScreens.length!==new Set(publicScreens).size||publicScreens.some(path=>!nativeScreenPath.test(path)))
    throw Error('Unexpected public native screenshot path.');
  await verifyPublicAssetPins(phonePins,publicScreens,name=>readFile(resolve(root,name)),'Native phone');
}
// The eight feature panels are a verified subset of publicScreens. Keep the
// retired independent capture run checked offline only, never on the site.
await verifyGalleryFeatures(JSON.parse(await readFile(resolve(root,config.presentationEvidence),'utf8')),name=>readFile(resolve(root,name)),config);
const featureProof=JSON.parse(await readFile(resolve(root,featureCaptureEvidence),'utf8'));
const formerFeatureEvidence='qa/artifacts/feature-preview-2026-12-04/payment-suggestions-provenance.json';
const formerFeatureProof=JSON.parse(await readFile(resolve(root,formerFeatureEvidence),'utf8'));
for(const pin of formerFeatureProof.screenshots)existingGalleryHashes.add(pin.sha256);
await verifyFeatureCapturePins(featureProof,name=>readFile(resolve(root,name)),{disallowedSourceHashes:existingGalleryHashes});
// This synthetic Home walkthrough is independent of the historical multi-device demo.
const tourEvidence='qa/home-tour-20261227.json';
const tour=JSON.parse(await readFile(resolve(root,tourEvidence),'utf8'));
const tourFiles=['home','summary','overview','work'].flatMap(id=>['light','dark'].flatMap(theme=>{
  const name='current-20261227-'+theme+'-'+id;
  return ['assets/screenshots/'+name+'.png', ...[360,720].map(w=>'assets/screenshots/thumbs/'+name+'-'+w+'.webp')];
}));
if(tour.synthetic!==true||tour.privateData!==false||tour.capture!=='LOCAL_ROBOLECTRIC_COMPOSE'||tour.capturedAt!=='2026-12-27')
  throw Error('Home tour requires dated, synthetic-only Compose screenshots');
await verifyPublicAssetPins(tour.assets,tourFiles,name=>readFile(resolve(root,name)),'Home tour');
const files=[
  ...tourFiles.filter(path=>!publicScreens.includes(path)),
  ...pages.map(p=>p+'.html'),
  'product-story.css','product-story.js','phone-preview.css','landing.css','site-ui.css','theme.css','styles.css','workspace.css',
  'phone-preview-data.js','phone-preview.js','site-video.js','feature-preview.js','site-theme.js','language-config.js','language-options.js','landing.js','site-shell.js','site-consent.js','site-seo.js','language-picker.js','project-content.js','project-pages.js','legal-document.js','document-language.js','runtime-bootstrap.js','release-public.js','site-release.js',
  'site.webmanifest','CNAME','assets/logo.svg','assets/icons.svg','assets/hero-visual.webp','assets/social/kova.png','assets/video/kova-demo.jpg',
  'assets/wear/home-dark.webp','assets/wear/home-light.webp',
  ...heroPreviews,...publicWatchScreens,...publicTablets,...publicScreens,
  ...languages.filter(l=>!['pl','en','ru'].includes(l)).map(l=>`locales/${l}.json`),
  ...['privacy-policy','terms-of-service'].flatMap(k=>languages.map(l=>`legal/${k}-${l}.md`))
];
// Fail on unexpected output instead of deleting or accidentally shipping old private files.
const out=resolve(root,'dist');
const generated=['robots.txt','_headers','sitemap.xml','build-manifest.json',...pages.flatMap(p=>languages.filter(l=>l!=='pl').map(l=>file(p,l)))];
const permitted=new Set([...files,...generated]);
const assets=new Set(files.filter(name=>!name.endsWith('.html')&&name!=='CNAME'));
const inputs=await Promise.all([...files,tourEvidence,featureCaptureEvidence,formerFeatureEvidence,...(nativeCapture?[config.presentationEvidence]:[]),'language-registry.json','seo-locales.json','release-config.json','scripts/seo.mjs','scripts/render-screen-gallery.mjs','scripts/build-site.mjs','scripts/publication-policy.mjs','scripts/asset-versioning.mjs','scripts/release-data.mjs'].map(async name=>[name,await readFile(resolve(root,name))]));
const version=buildVersion([...inputs,['mode',isRelease?'release':'preview']]);
async function list(dir,prefix='') {
  let entries; try { entries=await readdir(dir,{withFileTypes:true}); } catch(e) { if(e.code==='ENOENT')return []; throw e; }
  const result=[];
  for(const e of entries) {
    const name=prefix+e.name;
    if(e.isSymbolicLink())throw new Error('Symlink in output: '+name);
    if(e.isDirectory())result.push(...await list(resolve(dir,e.name),name+'/')); else result.push(name);
  }
  return result;
}
const existing=await list(out);
// Retire only previously generated, now unused public files whose bytes
// match the prior manifest. The source translations.js is still generated
// for local/source preview; it is never needed by the production locale loader.
// The six previous payment component assets likewise retire from dist only.
const obsolete=existing.filter(name=>!permitted.has(name)&&(name==='translations.js'||retiredFeatureCaptureAssets.includes(name)||nativeCapture&&(legacyScreens.includes(name)||nativeScreenPath.test(name))));
if(obsolete.length){
  const previous=JSON.parse(await readFile(resolve(out,'build-manifest.json'),'utf8'));
  const pins=new Map(previous.files.map(pin=>[pin.path,pin.sha256]));
  for(const name of obsolete){
    const path=resolve(out,name);
    if(!(await lstat(path)).isFile()||sha256(await readFile(path))!==pins.get(name))
      throw Error('Old generated output does not match previous manifest: '+name);
  }
  for(const name of obsolete)await unlink(resolve(out,name));
}
for(const name of await list(out)) if(!permitted.has(name))throw new Error('Unexpected output file; inspect before rebuilding: '+name);
await mkdir(out,{recursive:true});
const pins=[];
for(const name of files) {
  const dest=resolve(out,name); await mkdir(dirname(dest),{recursive:true});
  if(name.endsWith('.html')) {
    let html=await readFile(resolve(root,name),'utf8');
    html=html.replace(/<a\b[^>]*\bdata-local-workspace\b[^>]*>[\s\S]*?<\/a>/g,'');
    html=html.replace('</head>','<script src="site-seo.js"></script>\n</head>');
    const page=name.slice(0,-5);
    for(const language of languages){
      const target=file(page,language);
      const rendered=(await renderSeo(html,page,language,config.canonicalOrigin,isRelease)).replace(/(<code data-development-version>)[^<]*(<\/code>)/g,(_,start,end)=>start+config.appVersionName+end);
      const scripts=[];
      let optimized=rendered.replace(/<script\b[^>]*src="([^"]+)"[^>]*\bdefer[^>]*><\/script>/g,(tag,src)=>{if(src!=='translations.js')scripts.push(src);return '';});
      if(/(?:src|href)="translations\.js(?:[?"#])/.test(optimized))throw Error('Unexpected public reference to retired all-language bundle: '+target);
      optimized=optimized.replace('</body>',`<script type="application/json" id="kova-runtime-scripts">${JSON.stringify(scripts)}</script><script src="runtime-bootstrap.js" defer></script>\n</body>`);
      // Keep the intentionally public support address readable without JS and
      // prevent Cloudflare's email rewriting from changing the pinned artifact.
      // https://developers.cloudflare.com/waf/tools/scrape-shield/email-address-obfuscation/
      optimized=optimized.replace(/(<body\b[^>]*>)/,'$1<!--email_off-->').replace('</body>','<!--/email_off--></body>');
      optimized=optimized.replace('</head>',`<meta name="kova-build" content="${version}">\n</head>`);
      optimized=versionReferences(optimized,assets,version);
      await writeFile(resolve(out,target),optimized);
      if(language!=='pl')pins.push({file:target,bytes:Buffer.byteLength(optimized),sha256:createHash('sha256').update(optimized).digest('hex')});
    }
  } else if(/\.(?:js|css|webmanifest)$/.test(name)) {
    const source=await readFile(resolve(root,name),'utf8');
    await writeFile(dest,versionReferences(source,assets,version,{imagesOnly:name.endsWith('.js')}));
  } else await copyFile(resolve(root,name),dest);
  const bytes=await readFile(dest); pins.push({file:name,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
}
await writeFile(resolve(out,'robots.txt'),robots(config.canonicalOrigin,isRelease));
// Preview exposes an empty sitemap, never a sitemap advertising draft URLs.
await writeFile(resolve(out,'sitemap.xml'),isRelease?sitemap(config.canonicalOrigin):'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"/>\n');
await writeFile(resolve(out,'_headers'),`/*
  Cache-Control: no-cache
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-src https://www.youtube-nocookie.com; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  X-Frame-Options: DENY
${isRelease?'':'  X-Robots-Tag: noindex, nofollow'}
/legal/*
  X-Robots-Tag: noindex, nofollow
`);
// No private configuration or local paths in this public manifest.
const manifestFiles=[];
for(const name of (await list(out)).filter(name=>name!=='build-manifest.json').sort()) {
  const bytes=await readFile(resolve(out,name));
  manifestFiles.push({path:name,bytes:bytes.length,sha256:sha256(bytes)});
}
await writeFile(resolve(out,'build-manifest.json'),JSON.stringify({version,mode:isRelease?'release':'preview',files:manifestFiles},null,2)+'\n');
await mkdir(resolve(root,'qa/artifacts/release-2026-10-21'),{recursive:true});
await writeFile(resolve(root,'qa/artifacts/release-2026-10-21/build.json'),JSON.stringify({mode:isRelease?'release':'preview',published:false,generatedAt:new Date().toISOString(),files:pins,excluded:['workspace.html','workspace.js','workspace-access.js','translations.js','qa','scripts','.git','.well-known/security.txt','old intro and excluded-feature screenshots'],blockers:config},null,2));
console.log(JSON.stringify({result:'PASS',mode:isRelease?'release':'preview',version,publicFiles:manifestFiles.length+1,output:out,published:false}));
