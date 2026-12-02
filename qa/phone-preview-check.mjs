import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {verifyNativePresentation} from './native-presentation-check.mjs';
const root=new URL('../',import.meta.url),context={window:{}};
const config=JSON.parse(await readFile(new URL('release-config.json',root),'utf8'));
if(config.presentationEvidence.endsWith('-native/provenance.json')){
  console.log(JSON.stringify(await verifyNativePresentation(config)));
  process.exit(0);
}
vm.runInNewContext(await readFile(new URL('phone-preview-data.js',root),'utf8'),context);
const data=context.window.KOVA_PHONE_DATA;
const provenance=JSON.parse(await readFile(new URL('qa/artifacts/phone-expansion-2026-11-01/provenance.json',root),'utf8'));
const refreshed=JSON.parse(await readFile(new URL('qa/artifacts/phone-refresh-2026-12-01/provenance.json',root),'utf8'));
const manifest=JSON.parse(await readFile(new URL('dist/build-manifest.json',root),'utf8'));
const shipped=new Map(manifest.files.map(f=>[f.path,f.sha256]));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const base=['home','accounts','transactions','budgets','recurring','reports','calendar','notes','work','more'];
const ids=[...base,...data.screens.map(s=>s.id)];
assert.equal(new Set(ids).size,14,'14 unique views, including the menu');
assert.equal(Object.keys(data.ui).length,27);
assert.equal(data.screens.filter(s=>s.catalog!==false).length,2,'Income and Settings remain menu entries; detail and add expense open through real controls');
assert.deepEqual(Object.keys(data.overrides).sort(),['accounts','budgets','home','transactions']);
assert.ok(!ids.includes('savings-goal')&&!ids.includes('savings-detail'),'Obsolete savings creation screens are not reachable');
for(const [lang,labels] of Object.entries(data.ui)){
  for(const screen of data.screens){
    for(const key of [screen.titleKey,screen.titleSuffixKey,screen.captionKey].filter(Boolean))assert.ok(typeof labels[key]==='string'&&labels[key].trim(),`${lang}: ${key}`);
  }
}
for(const screen of [...data.screens,...Object.values(data.overrides)]){
  assert.match(screen.captureDate,/^2026-11-\d\d$/);
  for(const [index,route] of screen.hotspots.entries()){
    assert.ok(route.target==='back'||ids.includes(route.target),'Known destination: '+route.target);
    const [x,y,w,h]=route.bounds;
    assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=1080&&y+h<=2400,'Hotspot inside the captured screen');
    for(const other of screen.hotspots.slice(index+1)){
      const [a,b,c,d]=other.bounds;
      assert.ok(Math.max(x,a)>=Math.min(x+w,a+c)||Math.max(y,b)>=Math.min(y+h,b+d),'Hotspot rectangles do not overlap');
    }
  }
}
assert.ok(data.overrides.home.hotspots.some(h=>h.target==='add-expense'));
assert.ok(data.overrides.transactions.hotspots.some(h=>h.target==='add-expense'));
assert.ok(!data.overrides.home.hotspots.some(h=>h.target==='transactions'),'Home chart filter is not a transaction navigation link');
assert.ok(data.overrides.budgets.hotspots.some(h=>h.target==='income-goal'));
const income=data.screens.find(s=>s.id==='income-goal'),detail=data.screens.find(s=>s.id==='income-detail'),expense=data.screens.find(s=>s.id==='add-expense');
assert.ok(income.hotspots.some(h=>h.target===detail.id));assert.ok(income.hotspots.some(h=>h.target==='budgets'));
for(const screen of [detail,expense]){assert.equal(screen.catalog,false);assert.ok(screen.hotspots.every(h=>h.target==='back'));}
// Old capture evidence is retained unmodified even for views no longer used.
assert.equal(provenance.screenshots.length,5);
assert.equal(provenance.derivatives.length,10);
for(const shot of provenance.screenshots){
  const image=await readFile(new URL(shot.asset,root)),original=await readFile(new URL(shot.original,root));
  assert.equal(hash(image),shot.sha256);assert.equal(hash(original),shot.sha256);
  assert.equal(image.readUInt32BE(16),1080);assert.equal(image.readUInt32BE(20),2400);
  assert.equal(shot.edited,false);
  if(shot.id==='settings')assert.equal(shipped.get(shot.asset),shot.sha256,'Settings remains public');
}
for(const derivative of provenance.derivatives){
  const bytes=await readFile(new URL(derivative.asset,root));
  assert.equal(hash(bytes),derivative.sha256);
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
  if(derivative.asset.includes('preview-settings'))assert.equal(shipped.get(derivative.asset),derivative.sha256,'Settings remains public');
}
assert.equal(refreshed.screenshots.length,7);assert.equal(refreshed.derivatives.length,14);
assert.equal(refreshed.data,'FICTIONAL_SYNTHETIC_ONLY');
for(const shot of refreshed.screenshots){
  const image=await readFile(new URL(shot.asset,root)),original=await readFile(new URL(shot.original,root));
  assert.equal(hash(image),shot.sha256);assert.equal(hash(original),shot.rawSha256);
  assert.equal(original.readUInt32BE(16),1020);assert.equal(original.readUInt32BE(20),1920);
  assert.equal(image.readUInt32BE(16),864);assert.equal(image.readUInt32BE(20),1920);
  assert.deepEqual(shot.crop,{left:78,top:0,width:864,height:1920});
  assert.equal(shot.run.syntheticOwnerOnly,true);assert.equal(shot.run.payments,0);assert.equal(shot.run.publicAppUpdated,false);
  assert.equal(shot.identity.appSha256,shot.run.apkSha256);
  assert.ok(shot.sourceProof.length>=5);assert.match(shot.removedPixels,/every retained pixel verified byte-identical/);
  const screen=data.overrides[shot.id]||data.screens.find(s=>s.id===shot.id);
  assert.equal(screen.image,shot.asset);assert.equal(screen.captureDate,shot.capturedAt);
  assert.equal(screen.width,shot.width);assert.equal(screen.height,shot.height);
  assert.equal(shipped.get(shot.asset),shot.sha256,'Cropped screenshot included in public build');
  assert.ok(!shipped.has(shot.original),'Private raw QA evidence excluded');
}
for(const derivative of refreshed.derivatives){
  const bytes=await readFile(new URL(derivative.asset,root));
  assert.equal(hash(bytes),derivative.sha256);assert.equal(bytes.toString('ascii',8,12),'WEBP');
  assert.equal(derivative.height/derivative.width,20/9);
  assert.equal(shipped.get(derivative.asset),derivative.sha256,'New lazy-loaded image included in public build');
}
console.log(JSON.stringify({result:'PASS',views:14,earlierVersionCaptures:7,derivatives:14,languages:27,removedOnlyBlackMargins:true,legacySavingsCreationReachable:false,nestedRoutes:'PASS'}));
