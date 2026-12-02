// Select two improved native frames from a separate verified test run while
// keeping both original run identities, unchanged screenshots and fixture.
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile,access} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
const [mainPath,refinedPath,outPath]=process.argv.slice(2);
assert.ok(mainPath&&refinedPath&&outPath,'Usage: combine-native-captures <main-run> <refined-run> <new-output>');
const out=resolve(outPath),hash=b=>createHash('sha256').update(b).digest('hex');
try{await access(out);throw Error('Refusing to overwrite an existing capture directory');}catch(e){if(e.code!=='ENOENT')throw e;}
const testName='OfflineOrdinaryNavigationQualificationTest.kt';
const load=async path=>{
  const dir=resolve(path),read=name=>readFile(resolve(dir,name));
  const bytes=await read('result.json'),result=JSON.parse(bytes),fixture=JSON.parse(await read('fixture.json'));
  assert.equal(result.status,'PASS');assert.equal(result.data,'FICTIONAL_SYNTHETIC_ONLY');assert.equal(result.payments,0);
  assert.equal(result.runtime.premium,'INSTRUMENTATION_ONLY_MOCK_NOT_PLAY');assert.equal(result.runtime.startupReadyLogObserved,true);
  assert.deepEqual(result.fixture,fixture);assert.equal(fixture.status,'PASS');
  assert.equal(hash(await read(testName)),result.testSourceSha256);
  return {dir,read,bytes,result,fixture};
};
const main=await load(mainPath),refined=await load(refinedPath);
for(const key of ['sourceCommit','appVersionName','appVersionCode','targetApkSha256'])assert.equal(refined.result[key],main.result[key],key);
for(const key of ['packageName','language','theme','premium'])assert.equal(refined.result.runtime[key],main.result.runtime[key],key);
for(const [key,value] of Object.entries(main.fixture))assert.deepEqual(refined.fixture[key],value,'Identical deterministic synthetic fixture: '+key);
assert.equal(refined.fixture.matchesMainFixtureOracle,true,'Refined run independently matched the original account balances and transaction count');
const replacements=new Set(refined.result.screens.map(s=>s.id));
assert.ok(replacements.has('reports')&&replacements.has('add-expense'));
assert.ok([...replacements].every(id=>['reports','add-expense','work'].includes(id)));
assert.equal(replacements.size,refined.result.screens.length);
assert.ok(main.result.screens.length>=14);
const write=async(name,bytes)=>{const path=resolve(out,name);await mkdir(dirname(path),{recursive:true});await writeFile(path,bytes,{flag:'wx'});};
const evidenceFiles=['fixture.json','observations.json','target-startup.log','instrumentation-result.log'];
const runs=[];
for(const [id,run] of [['main',main],['refined',refined]]){
  const dir='runs/'+id;
  for(const name of ['result.json',testName,...evidenceFiles]){
    const bytes=await run.read(name);
    await write(dir+'/'+name,bytes);
  }
  runs.push({id,resultFile:dir+'/result.json',resultSha256:hash(run.bytes),capturedAt:run.result.capturedAt,
    targetApkSha256:run.result.targetApkSha256,testApkSha256:run.result.testApkSha256,testSourceSha256:run.result.testSourceSha256,
    testSourceFile:dir+'/'+testName});
}
for(const name of [testName,...evidenceFiles])await write(name,await main.read(name));
const screens=[];
for(const first of main.result.screens){
  const id=first.id,runId=replacements.has(id)?'refined':'main',run=runId==='main'?main:refined;
  const selected=run.result.screens.find(s=>s.id===id);
  const png=await run.read(selected.file||selected.png||id+'.png'),xml=await run.read(selected.xml||id+'.xml');
  assert.equal(hash(png),selected.sha256);assert.equal(hash(xml),selected.xmlSha256);
  await write(id+'.png',png);await write(id+'.xml',xml);
  screens.push({...selected,file:id+'.png',xml:id+'.xml',captureRun:runId,capturedAt:run.result.capturedAt,
    testApkSha256:run.result.testApkSha256,testSourceSha256:run.result.testSourceSha256});
}
const result={...main.result,status:'PASS',capturedAt:[main.result.capturedAt,refined.result.capturedAt].sort().at(-1),
  finishedAt:refined.result.finishedAt,screens,runs,
  qualificationScope:'TARGETED_NATIVE_WEBSITE_PRESENTATION_AND_SETTLED_REPORT_EXPENSE_REFINEMENT',
  presentationScope:'All screens from same exact app APK and identical fictional fixture; selected frames recaptured from normal UI for visual readiness, no pixels changed.',
  evidenceFiles:[...evidenceFiles,...runs.flatMap(run=>['result.json',testName,...evidenceFiles].map(name=>'runs/'+run.id+'/'+name))]};
await write('result.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({result:'PASS_NATIVE_RUN_COMBINATION',screens:screens.length,sourceCommit:result.sourceCommit,replaced:[...replacements],runs:runs.map(r=>r.id)}));
