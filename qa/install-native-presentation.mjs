// Import real, isolated Android QA captures without touching app pixels.
// Input: a completed fixture run, never an arbitrary screenshot directory.
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile,access} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const source=resolve(process.argv[2]||'');
assert.ok(process.argv[2], 'Provide the completed QA capture directory');
const readSource=path=>readFile(resolve(source,path));
const config=JSON.parse(await readFile(resolve(root,'release-config.json'),'utf8'));
const result=JSON.parse(await readSource('result.json'));
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const ids=['home','accounts','transactions','budgets','recurring','reports',
  'calendar','notes','work','income-goal','income-detail','add-expense','settings','more'];
assert.match(result.status,/^PASS[\w_]*$/);
assert.match(result.sourceCommit,/^[\da-f]{7,40}$/);
assert.ok(result.sourceCommit.startsWith(config.appVersionSourceRevision),'Capture source revision must match verified application source');
assert.equal(result.appVersionName,config.appVersionName);
assert.equal(Number(result.appVersionCode),config.appVersionCode);
assert.match(result.targetApkSha256,/^[a-f0-9]{64}$/i);
assert.match(result.testApkSha256,/^[a-f0-9]{64}$/i);
assert.equal(result.data,'FICTIONAL_SYNTHETIC_ONLY');
assert.equal(result.runtime.premium,'INSTRUMENTATION_ONLY_MOCK_NOT_PLAY');
assert.equal(result.runtime.startupReadyLogObserved,true,'Actual production startup reached Ready');
assert.equal(result.payments,0);
assert.ok(result.fixture.status.startsWith('PASS'));
const fixtureBytes=await readSource('fixture.json');
assert.deepEqual(JSON.parse(fixtureBytes),result.fixture,'Verified fixture record must match runner result');
let testSource;
try{testSource=await readSource('OfflineOrdinaryNavigationQualificationTest.kt');}
catch(e){if(e.code!=='ENOENT')throw e;testSource=await readFile(resolve(root,'../KOVA-App/app/src/androidTestPhoneFreeV1/java/com/kova/budget/qualification/OfflineOrdinaryNavigationQualificationTest.kt'));}
assert.equal(sha256(testSource),result.testSourceSha256,'Exact native capture test source');
assert.ok(result.runtime.language==='pl'||result.runtime.language==='en');
assert.match(result.capturedAt,/^\d{4}-\d{2}-\d{2}$/);
const evidence='qa/artifacts/presentation-'+result.capturedAt+'-native';
const out=resolve(root,evidence);
// Never overwrite previous verified run evidence or published asset originals.
try{await access(resolve(out,'provenance.json'));throw Error('Completed native evidence already exists');}
catch(e){if(e.code!=='ENOENT')throw e;}
const require=createRequire(import.meta.url);
let sharp;
try{sharp=require('sharp');}catch{sharp=createRequire(join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/_kova.cjs'))('sharp');}
const pins=result.screens.map(s=>typeof s==='string'?{id:s,png:s+'.png',xml:s+'.xml'}:s);
assert.deepEqual([...new Set(pins.map(p=>p.id))].sort(),pins.map(p=>p.id).sort());
for(const id of ids)assert.ok(pins.some(p=>p.id===id),'Missing current screen '+id);
function safePath(value){assert.match(value,/^[\w/-]+\.(?:png|xml|json|kt|log|txt)$/);assert.ok(!value.startsWith('/')&&!value.includes('..'));return value;}
const captures=[];
for(const pin of pins){
  assert.match(pin.id,/^[a-z][a-z0-9-]*$/);
  const png=await readSource(safePath(pin.png||pin.id+'.png'));
  const xml=await readSource(safePath(pin.xml||pin.id+'.xml'));
  if(pin.sha256)assert.equal(sha256(png),pin.sha256,'Runner PNG pin: '+pin.id);
  if(pin.xmlSha256)assert.equal(sha256(xml),pin.xmlSha256,'Runner XML pin: '+pin.id);
  const {width,height,format}=await sharp(png).metadata();
  assert.equal(format,'png');
  assert.equal(width*20,height*9,`Expected a full 9:20 phone display: ${pin.id}: ${width} × ${height}`);
  assert.ok(width>=720&&height>=1600);
  assert.ok(xml.toString('utf8').includes('package="'+result.runtime.packageName+'"'),`Actual application UI: ${pin.id}`);
  const capturedAt=pin.capturedAt||result.capturedAt;
  assert.match(capturedAt,/^\d{4}-\d{2}-\d{2}$/);
  const asset='assets/screenshots/current-'+capturedAt.replaceAll('-','')+'-'+pin.id+'.png';
  const original=evidence+'/raw/'+pin.id+'.png';
  const uiEvidence=evidence+'/raw/'+pin.id+'.xml';
  captures.push({pin,png,xml,asset,original,uiEvidence,width,height,capturedAt});
}
const screenshots=[],derivatives=[];
await mkdir(resolve(out,'raw'),{recursive:true});
for(const {pin,png,xml,asset,original,uiEvidence,width,height,capturedAt} of captures){
  for(const [path,bytes] of [[asset,png],[original,png],[uiEvidence,xml]]){
    await mkdir(dirname(resolve(root,path)),{recursive:true});
    await writeFile(resolve(root,path),bytes,{flag:'wx'});
  }
  const sha=sha256(png);
  screenshots.push({id:pin.id,asset,original,uiEvidence,uiSha256:sha256(xml),sha256:sha,
    width,height,bytes:png.length,capturedAt,edited:false,captureRun:pin.captureRun||'main',
    testApkSha256:pin.testApkSha256||result.testApkSha256,testSourceSha256:pin.testSourceSha256||result.testSourceSha256});
  for(const w of [360,720]){
    const thumb=asset.replace('/screenshots/','/screenshots/thumbs/').replace('.png','-'+w+'.webp');
    const bytes=await sharp(png).resize({width:w}).webp({quality:85,effort:5}).toBuffer();
    const meta=await sharp(bytes).metadata();
    await mkdir(dirname(resolve(root,thumb)),{recursive:true});
    await writeFile(resolve(root,thumb),bytes,{flag:'wx'});
    derivatives.push({asset:thumb,width:meta.width,height:meta.height,sourceSha256:sha,sha256:sha256(bytes),bytes:bytes.length,
      transformation:'Aspect-preserving resize and WebP encoding; no edits to the native PNG'});
  }
}
for(const path of new Set(['result.json',...(result.evidenceFiles||[]).filter(name=>name!=='fixture.json')])){
  const name=safePath(path);
  const output=resolve(out,name);
  await mkdir(dirname(output),{recursive:true});await writeFile(output,await readSource(name),{flag:'wx'});
}
await writeFile(resolve(out,'fixture.json'),fixtureBytes,{flag:'wx'});
await writeFile(resolve(out,'OfflineOrdinaryNavigationQualificationTest.kt'),testSource,{flag:'wx'});
const provenance={...result,captureMethod:'UiDevice.takeScreenshot; unchanged PNG bytes',screenshots,derivatives,published:false};
await writeFile(resolve(out,'provenance.json'),JSON.stringify(provenance,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({status:'CURRENT_NATIVE_CAPTURES_IMPORTED',evidence,version:result.appVersionName,sourceCommit:result.sourceCommit,
  screens:screenshots.length,derivatives:derivatives.length,published:false}));
