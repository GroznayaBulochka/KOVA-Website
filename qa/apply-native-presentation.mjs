// Synchronize site references after the provenance-checked native capture import.
// The route map refers only to real UI hierarchy bounds verified in captured XML.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import vm from 'node:vm';
const root=new URL('../',import.meta.url),read=name=>readFile(new URL(name,root),'utf8');
const write=(name,body)=>writeFile(new URL(name,root),body);
const evidence=process.argv[2];
assert.match(evidence,/^qa\/artifacts\/presentation-\d{4}-\d{2}-\d{2}-native\/provenance\.json$/);
const capture=JSON.parse(await read(evidence));
const routeMap=JSON.parse(await read(evidence.replace('provenance.json','routes.json')));
const shots=new Map(capture.screenshots.map(p=>[p.id,p]));
assert.equal(capture.status,'PASS');
const mapping={
  'beta-nov21-home':'home','offline-demo-home':'home',
  'beta-nov21-accounts':'accounts','offline-demo-accounts':'accounts',
  'beta-nov21-transactions':'transactions','offline-demo-transactions':'transactions',
  'beta-nov21-budgets':'budgets','offline-demo-budgets':'budgets',
  'offline-demo-recurring':'recurring','offline-demo-reports':'reports',
  'offline-demo-calendar':'calendar','offline-demo-notes':'notes','kova-work-income':'work',
  'beta-nov15-income':'income-goal','preview-income-goal':'income-goal',
  'beta-nov15-income-detail':'income-detail','preview-income-detail':'income-detail',
  'beta-nov21-add-expense':'add-expense','preview-settings':'settings'
};
const refs=text=>text.replace(/assets\/screenshots\/(thumbs\/)?([a-z0-9-]+?)(-(360|720))?\.(png|webp)/g,(path,thumb,key,size)=>{
  const id=mapping[key];if(!id)return path;
  const shot=shots.get(id);assert.ok(shot,id);
  return thumb?shot.asset.replace('/screenshots/','/screenshots/thumbs/').replace('.png',size+'.webp'):shot.asset;
});
const dataSource=await read('phone-preview-data.js'),ctx={window:{}};
vm.runInNewContext(dataSource,ctx);const data=JSON.parse(JSON.stringify(ctx.window.KOVA_PHONE_DATA));
const allowed=new Set([...shots.keys(),'back']);
function normalize(route,shot,xml){
  assert.ok(allowed.has(route.target),'Unknown destination '+route.target);
  const [x,y,r,b]=route.sourceBounds;
  assert.ok([x,y,r,b].every(Number.isInteger)&&x>=0&&y>=0&&r>x&&b>y&&r<=shot.width&&b<=shot.height);
  const needle='bounds="['+x+','+y+']['+r+','+b+']"';
  assert.ok(xml.includes(needle),shot.id+': actual XML bounds not found '+needle);
  const scaleX=1080/shot.width,scaleY=2400/shot.height;
  return {target:route.target,bounds:[Math.round(x*scaleX),Math.round(y*scaleY),Math.round(r*scaleX)-Math.round(x*scaleX),Math.round(b*scaleY)-Math.round(y*scaleY)],sourceBounds:route.sourceBounds,uiLabel:route.uiLabel};
}
const overrides={};
for(const shot of shots.values()){
  assert.ok(Array.isArray(routeMap[shot.id]),'Explicit route map for '+shot.id);
  const xml=await read(shot.uiEvidence);
  const meta={image:shot.asset,captureDate:shot.capturedAt,width:shot.width,height:shot.height,
    hotspots:routeMap[shot.id].map(route=>normalize(route,shot,xml))};
  const extra=data.screens.find(s=>s.id===shot.id);
  if(extra)Object.assign(extra,meta);
  else if(shot.id==='more-scroll')data.screens.push({id:'more-scroll',titleKey:'more',captionKey:'more_subtitle',icon:'workspace',catalog:false,...meta});
  else overrides[shot.id]=meta;
}
data.overrides=overrides;
const config=JSON.parse(await read('release-config.json'));
assert.equal(config.appVersionName,capture.appVersionName);assert.equal(config.appVersionCode,Number(capture.appVersionCode));assert.ok(capture.sourceCommit.startsWith(config.appVersionSourceRevision));
Object.assign(config,{presentationEvidence:evidence,presentationLanguage:capture.runtime.language,presentationScreens:shots.size,presentationVersionName:capture.appVersionName,presentationVersionCode:Number(capture.appVersionCode),presentationSource:capture.sourceCommit});
let html=refs(await read('index.html'));
html=html.replace(/<img\b[^>]*assets\/screenshots\/(?:thumbs\/)?current-\d{8}-[a-z0-9-]+[^>]*>/g,tag=>{
  const pin=[...shots.values()].find(s=>tag.includes(s.asset.split('/').pop().replace('.png','-'))||tag.includes(s.asset));
  if(!pin)return tag;
  return tag.replace(/\bwidth="\d+"/,`width="${pin.width}"`).replace(/\bheight="\d+"/,`height="${pin.height}"`);
});
await write('index.html',html);
await write('landing.js',refs(await read('landing.js')));
await write('phone-preview.js',refs(await read('phone-preview.js')).replaceAll("captureDate:'2026-10-29',",''));
await write('phone-preview-data.js','// Captured screen coordinates and localized preview labels.\nwindow.KOVA_PHONE_DATA = Object.freeze('+JSON.stringify(data,null,2)+');\n');
await write('release-config.json',JSON.stringify(config,null,2)+'\n');
console.log(JSON.stringify({result:'PASS_NATIVE_REFERENCES_SYNCED',screens:shots.size,routes:Object.values(routeMap).flat().length,language:capture.runtime.language}));
