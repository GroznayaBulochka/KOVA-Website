// Import a completed, isolated native Android QA feature-photo run. No app
// interaction, fabricated screenshots, cropping, retouching or publication.
// Usage: node scripts/import-feature-captures.mjs <capture-directory>
// The capture directory must contain result.json (native-feature-capture-input-v1)
// and the 16 hash-pinned original PNGs named in that manifest.
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile,access,realpath} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {resolve,dirname,join,sep} from 'node:path';
import {homedir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {featureFixtureAsOf,verifyFeatureCaptureChronology} from './release-data.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const ids=['expenses','budgets','goals','accounts','payments','work','calendar','reports'];
const themes=['dark','light'];
const sizes='(max-width:560px) 180px, 205px';
const evidencePath='qa/artifacts/feature-preview-2026-12-04/feature-captures-provenance.json';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const validHash=(value,label)=>assert.match(value??'',/^[a-f0-9]{64}$/i,label+' is required');
const nonempty=(value,label)=>assert.ok(typeof value==='string'&&value.trim(),label+' is required');
assert.ok(process.argv[2]&&process.argv.length===3,'Provide the completed QA capture directory (not an arbitrary image directory).');
const source=await realpath(resolve(process.argv[2]));
const inside=path=>{
  const normalize=value=>process.platform==='win32'?value.toLowerCase():value;
  return normalize(path).startsWith(normalize(source+sep));
};
async function sourceBytes(name,extensions){
  assert.equal(typeof name,'string','Capture input path must be a relative filename');
  assert.match(name,/^[a-zA-Z0-9._/-]+$/,'Unsafe capture input path');
  assert.ok(!name.startsWith('/')&&!name.split('/').some(part=>!part||part==='.'||part==='..'),'Capture input must remain inside its evidence directory');
  assert.ok(extensions.some(ext=>name.toLowerCase().endsWith(ext)),'Unexpected capture input extension');
  const path=await realpath(resolve(source,name));
  assert.ok(inside(path),'Capture input resolves outside its evidence directory');
  return readFile(path);
}
const manifestBytes=await sourceBytes('result.json',['.json']);
const run=JSON.parse(manifestBytes.toString('utf8'));
assert.equal(run.schema,'native-feature-capture-input-v1');
assert.equal(run.status,'PASS','Only a completed passed native capture may be imported');
assert.equal(run.data,'FICTIONAL_SYNTHETIC_ONLY');
// The asset names stay on the synthetic ledger's as-of date. Actual native
// screenshots may fall on either side of midnight in the same reviewed run.
assert.equal(run.fixtureAsOf,featureFixtureAsOf,'Fixture reference date must match this feature set');
verifyFeatureCaptureChronology(run);
assert.equal(run.actualDeviceNotificationsRead,false);
assert.equal(run.userFinancialRecordsRead,false);
assert.equal(run.userFinancialRecordsWritten,false);
assert.equal(run.paymentsExecuted,0);
assert.match(run.sourceCommit??'',/^[a-f0-9]{40}$/i,'Full 40-digit capture source revision required');
nonempty(run.appVersionName,'App version name');
assert.ok(Number.isInteger(Number(run.appVersionCode))&&Number(run.appVersionCode)>0,'App version code required');
for(const key of ['targetApkSha256','testApkSha256','testSourceSha256'])validHash(run[key],key);
nonempty(run.captureScope,'Capture scope');
assert.ok((typeof run.fixture==='string'&&run.fixture.trim())||(run.fixture&&typeof run.fixture==='object'&&Object.keys(run.fixture).length),'Verified synthetic fixture description required');
let sourceSnapshot;
assert.ok(run.sourceSnapshot&&typeof run.sourceSnapshot==='object','Actual app working-tree snapshot evidence required');
{
  const snapshot=run.sourceSnapshot;
  assert.match(snapshot.baseCommit??'',/^[a-f0-9]{40}$/i,'Full 40-digit snapshot base commit required');
  assert.equal(snapshot.baseCommit.toLowerCase(),run.sourceCommit.toLowerCase(),'Snapshot base must match capture source revision');
  nonempty(snapshot.scope,'Source snapshot scope');
  assert.ok(Array.isArray(snapshot.modifiedSourceFiles),'Snapshot modifiedSourceFiles must be an array');
  const unique=new Set();
  const modifiedSourceFiles=snapshot.modifiedSourceFiles.map(entry=>{
    assert.match(entry.path??'',/^[a-zA-Z0-9._/-]+$/,'Snapshot path must be relative to the app source');
    assert.ok(!entry.path.startsWith('/')&&!entry.path.split('/').some(part=>!part||part==='.'||part==='..'),'Unsafe snapshot source path');
    assert.ok(!unique.has(entry.path),'Duplicate snapshot source path');unique.add(entry.path);
    validHash(entry.sha256,'Snapshot source file SHA-256');
    return {path:entry.path,sha256:entry.sha256.toLowerCase()};
  });
  sourceSnapshot={baseCommit:snapshot.baseCommit.toLowerCase(),scope:snapshot.scope,modifiedSourceFiles};
}
if(run.testSource){
  const bytes=await sourceBytes(run.testSource,['.kt','.java','.mjs','.ps1']);
  assert.equal(hash(bytes),run.testSourceSha256.toLowerCase(),'Capture test source differs from its manifest pin');
}
assert.ok(Array.isArray(run.screenshots),'Capture manifest has no screenshot records');
assert.equal(run.screenshots.length,ids.length*themes.length,'Exactly eight separate feature screenshots in each theme are required');
const inputByKey=new Map();
for(const pin of run.screenshots){
  assert.ok(ids.includes(pin.id)&&themes.includes(pin.theme),'Unexpected feature ID/theme');
  const key=pin.id+'/'+pin.theme;
  assert.ok(!inputByKey.has(key),'Duplicate capture '+key);
  inputByKey.set(key,pin);
}

const require=createRequire(import.meta.url);
const sharpPaths=[...(process.env.KOVA_SHARP_PATH?[process.env.KOVA_SHARP_PATH]:[]),'.',join(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules')];
const sharp=require(require.resolve('sharp',{paths:sharpPaths}));
const screens=[],derivatives=[],outputs=[];
const dimensions={};
const assetFor=(id,theme)=>`assets/features/current-20261204-${theme}-feature-${id}.png`;
for(const id of ids)for(const theme of themes){
  const pin=inputByKey.get(id+'/'+theme);
  assert.ok(pin,`Missing ${theme} ${id} capture`);
  validHash(pin.sha256,`${id}/${theme} PNG SHA-256`);
  nonempty(pin.captureMethod,`${id}/${theme} native capture method`);
  const png=await sourceBytes(pin.png,['.png']);
  assert.equal(hash(png),pin.sha256.toLowerCase(),`${id}/${theme}: original PNG hash differs from native QA manifest`);
  const meta=await sharp(png).metadata();
  assert.equal(meta.format,'png',`${id}/${theme}: not a PNG`);
  assert.equal(meta.width,Number(pin.width),`${id}/${theme}: native width mismatch`);
  assert.equal(meta.height,Number(pin.height),`${id}/${theme}: native height mismatch`);
  assert.ok(meta.width>=720&&meta.height>=1600&&meta.width/meta.height>=.34&&meta.width/meta.height<=.56,`${id}/${theme}: expected full-size portrait Android capture`);
  const dim=[meta.width,meta.height];
  if(dimensions[id])assert.deepEqual(dim,dimensions[id],`${id}: light and dark should use the same device viewport`);
  else dimensions[id]=dim;
  const proof={id,theme,source:pin.png,asset:assetFor(id,theme),sha256:hash(png),width:meta.width,height:meta.height,bytes:png.length,edited:false,captureMethod:pin.captureMethod,
    ...(pin.capturedAt!==undefined?{capturedAt:pin.capturedAt}:{}),...(pin.capturedAtUtc!==undefined?{capturedAtUtc:pin.capturedAtUtc}:{})};
  if(pin.uiEvidence){
    validHash(pin.uiSha256,`${id}/${theme} UI evidence SHA-256`);
    const ui=await sourceBytes(pin.uiEvidence,['.xml','.json','.txt','.log']);
    assert.equal(hash(ui),pin.uiSha256.toLowerCase(),`${id}/${theme}: UI evidence hash mismatch`);
    proof.uiEvidence=pin.uiEvidence;proof.uiSha256=hash(ui);
  }else assert.ok(!pin.uiSha256,`${id}/${theme}: UI evidence hash supplied without a file`);
  for(const key of ['targetApkSha256','testApkSha256','testSourceSha256'])if(pin[key]){validHash(pin[key],`${id}/${theme} ${key}`);proof[key]=pin[key].toLowerCase();}
  for(const key of ['language','exampleCurrency','captureScope'])if(pin[key]){nonempty(pin[key],`${id}/${theme} ${key}`);proof[key]=pin[key];}
  if(pin.fontScale!==undefined){assert.ok(Number.isFinite(pin.fontScale)&&pin.fontScale>0);proof.fontScale=pin.fontScale;}
  screens.push(proof);outputs.push({path:proof.asset,bytes:png});
  for(const width of [360,720]){
    const asset=proof.asset.replace('/features/','/features/thumbs/').replace('.png','-'+width+'.webp');
    const bytes=await sharp(png).resize({width}).webp({quality:90,effort:5}).toBuffer();
    const result=await sharp(bytes).metadata();
    assert.equal(result.format,'webp');assert.equal(result.width,width);
    assert.equal(result.height,Math.round(meta.height*width/meta.width),`${id}/${theme}: derivative must preserve aspect ratio`);
    derivatives.push({id,theme,asset,width:result.width,height:result.height,bytes:bytes.length,sha256:hash(bytes),sourceSha256:proof.sha256,transformation:'Aspect-preserving resize and WebP encoding; original PNG unchanged'});
    outputs.push({path:asset,bytes});
  }
}
assert.equal(screens.length,16);assert.equal(derivatives.length,32);
assert.equal(new Set(screens.map(screen=>screen.sha256)).size,16,'Each feature/theme must have a distinct native screenshot, not a reused image');
assert.equal(new Set(outputs.map(entry=>entry.path)).size,48);

// Validate the real source markup before writing any assets. In the unlikely
// event a component capture has a different native aspect ratio, update ONLY
// its width/height attributes in both theme markup copies and rerun.
const html=await readFile(resolve(root,'index.html'),'utf8');
for(const id of ids){
  const [width,height]=dimensions[id];
  const markup=html.match(new RegExp(`<details\\b[^>]*\\bdata-feature-preview="${id}"[^>]*>[\\s\\S]*?<\\/details>`))?.[0];
  assert.ok(markup,`Missing source feature card ${id}`);
  const tags=[...markup.matchAll(/<img\b[^>]*>/g)].map(m=>m[0]);
  assert.equal(tags.length,2,`${id}: both primary and no-JavaScript image copies required`);
  for(const tag of tags){
    assert.ok(tag.includes(`width="${width}" height="${height}"`),`${id}: update its two source image dimensions to ${width} × ${height}, then rerun the importer`);
    assert.ok(tag.includes(`sizes="${sizes}"`),`${id}: source card must use its actual presentation size hint`);
  }
  for(const entry of outputs.filter(entry=>entry.path.includes(`-feature-${id}.`)||entry.path.includes(`-feature-${id}-`)))assert.ok(markup.includes(entry.path),`${id}: source card missing ${entry.path}`);
}

const appEvidence={sourceCommit:run.sourceCommit.toLowerCase(),appVersionName:run.appVersionName,appVersionCode:Number(run.appVersionCode),targetApkSha256:run.targetApkSha256.toLowerCase(),testApkSha256:run.testApkSha256.toLowerCase(),testSourceSha256:run.testSourceSha256.toLowerCase(),sourceSnapshot};
const {sourceSnapshot:_,...appAliases}=appEvidence;
const themeCaptures=run.themeCaptures&&Object.fromEntries(Object.entries(run.themeCaptures).map(([theme,timing])=>[theme,{
  capturedAt:timing.capturedAt,...(timing.startedAtUtc!==undefined?{startedAtUtc:timing.startedAtUtc}:{}),...(timing.finishedAtUtc!==undefined?{finishedAtUtc:timing.finishedAtUtc}:{})
}]));
const provenance={schema:'native-feature-preview-v1',status:'PASS',data:'FICTIONAL_SYNTHETIC_ONLY',fixtureAsOf:run.fixtureAsOf,capturedAt:run.capturedAt,scope:run.captureScope,
  ...(run.captureTimezone!==undefined?{captureTimezone:run.captureTimezone}:{}),...(run.capturedAtUtc!==undefined?{capturedAtUtc:run.capturedAtUtc}:{}),...(themeCaptures?{themeCaptures}:{}),
  ...appAliases,appEvidence,sourceManifestSha256:hash(manifestBytes),fixture:run.fixture,
  actualDeviceNotificationsRead:false,userFinancialRecordsRead:false,userFinancialRecordsWritten:false,paymentsExecuted:0,
  ...(run.language?{language:run.language}:{}),...(run.exampleCurrency?{exampleCurrency:run.exampleCurrency}:{}),...(run.testResult?{testResult:run.testResult}:{}),
  captureMethod:'Native app PNG bytes unchanged; only proportional WebP derivatives generated',screenshots:screens,derivatives,published:false};
verifyFeatureCaptureChronology(provenance);
outputs.push({path:evidencePath,bytes:Buffer.from(JSON.stringify(provenance,null,2)+'\n')});

// No output is written until every PNG, hash, viewport, derivative and source
// card passed preflight. Never overwrite an earlier proof or capture.
for(const output of outputs){
  try{await access(resolve(root,output.path));throw Error('Feature capture output already exists: '+output.path);}
  catch(error){if(error.code!=='ENOENT')throw error;}
}
for(const output of outputs){
  const path=resolve(root,output.path);
  await mkdir(dirname(path),{recursive:true});
  await writeFile(path,output.bytes,{flag:'wx'});
}
console.log(JSON.stringify({result:'PASS',schema:provenance.schema,evidence:evidencePath,screenshots:screens.length,derivatives:derivatives.length,dimensions,fixtureAsOf:provenance.fixtureAsOf,capturedAt:provenance.capturedAt,sourceCommit:run.sourceCommit,appVersionName:run.appVersionName,appVersionCode:Number(run.appVersionCode),published:false}));
