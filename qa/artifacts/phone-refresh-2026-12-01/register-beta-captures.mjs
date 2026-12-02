// Reproducible registration of genuine, earlier-version Android QA captures.
// Requires sibling app evidence and sharp only for this one-time asset refresh.
import assert from 'node:assert/strict';
import {readFile,writeFile,readdir,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import vm from 'node:vm';

const root=new URL('../../../',import.meta.url);
const app=new URL('../KOVA-App/',root);
const evidence=new URL('docs/release/ui-remediation-20261102/',app);
const require=createRequire(import.meta.url);
let sharp;
try { sharp=require('sharp'); } catch { sharp=createRequire(join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/_kova.cjs'))('sharp'); }
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const json=async path=>JSON.parse(await readFile(new URL(path,evidence),'utf8'));
const qa='qa/artifacts/phone-refresh-2026-12-01/';
const crop={left:78,top:0,width:864,height:1920};
const nov21=(id,file,run,review)=>({id,file:`native/native-dark-api25-20261121-${run}/${file}.png`,run:`native-dark-api25-20261121-${run}`,review:`pass2-${review}-verification.json`,date:'2026-11-21',basename:`beta-nov21-${id}`});
const tap=(id,folder,run,review,date,basename)=>({id,file:`captures/${folder}/screen.png`,record:`captures/${folder}/capture.json`,run,review,date,basename});
const captures=[
  nov21('home','home-00',519,208),
  nov21('accounts','accounts-00',521,209),
  nov21('transactions','transactions-00',523,211),
  nov21('budgets','goals-expenses-00',525,212),
  tap('add-expense','pass2-523-31-add-form','native-dark-api25-20261121-523','pass2-211-verification.json','2026-11-21','beta-nov21-add-expense'),
  tap('income-goal','privacy438-22-income-revealed','native-dark-api25-20261115-438','goals183-native-verification.json','2026-11-15','beta-nov15-income'),
  tap('income-detail','privacy438-23-income-detail-revealed','native-dark-api25-20261115-438','goals183-native-verification.json','2026-11-15','beta-nov15-income-detail')
];
const screenshots=[],derivatives=[];
await mkdir(new URL('raw/',import.meta.url),{recursive:true});
await mkdir(new URL('assets/screenshots/thumbs/',root),{recursive:true});
for(const capture of captures){
  const raw=await readFile(new URL(capture.file,evidence));
  const run=await json(`runs/${capture.run}/result.json`);
  const identity=await json(`runs/${capture.run}/installed-identity.json`);
  const ready=await json(`native/${capture.run}/manual-ready.json`);
  assert.equal(ready.package,'com.kova.budget.offlinequalification');
  assert.equal(ready.scope,'SYNTHETIC_OWNER_MOCK_PRO_NO_PURCHASES_NO_EXTERNAL_MESSAGES');
  assert.equal(run.syntheticOwnerOnly,true);assert.equal(run.payments,0);assert.equal(run.publicAppUpdated,false);
  assert.equal(run.apkSha256,identity.appSha256);assert.equal(run.premium,'INSTRUMENTATION_ONLY_MOCK_ACTIVE_NOT_A_PLAY_PURCHASE');
  assert.equal(run.api,25);assert.equal(run.pageSize,4096);assert.equal(run.theme,'dark');
  const sourceProof=[];
  for(const path of [`runs/${capture.run}/result.json`,`runs/${capture.run}/installed-identity.json`,`native/${capture.run}/manual-ready.json`,capture.review]){
    const bytes=await readFile(new URL(path,evidence));sourceProof.push({path,sha256:hash(bytes)});
  }
  if(capture.record){
    const record=await json(capture.record);
    assert.equal(record.imageSha256,hash(raw));assert.equal(record.qaSha256,identity.appSha256);assert.equal(record.interactiveRun,capture.run);assert.match(record.scope,/synthetic test owner/);
    sourceProof.push({path:capture.record,sha256:hash(await readFile(new URL(capture.record,evidence)))});
  }else{
    const folder=`native/${capture.run}/`,inventory=await json(folder+'inventory.json'),methods=await readFile(new URL(folder+'capture-methods.txt',evidence),'utf8');
    const basename=capture.file.split('/').pop();
    assert.ok(inventory.some(row=>row.routeMatched&&row.pages.some(page=>page.image===basename)));
    assert.ok(methods.includes(basename+': shell-screencap-fallback'));
    for(const path of [folder+'inventory.json',folder+'capture-methods.txt',capture.file.replace(/\.png$/,'.xml')])sourceProof.push({path,sha256:hash(await readFile(new URL(path,evidence)))});
  }
  // The host-produced capture is a true 9:20 Android view letterboxed to
  // 1020x1920. Prove every removed pixel is black and preserve every UI pixel.
  const decoded=await sharp(raw).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(decoded.info.width,1020);assert.equal(decoded.info.height,1920);assert.equal(decoded.info.channels,4);
  for(let y=0;y<1920;y++)for(let x=0;x<1020;x++)if(x<78||x>=942){
    const i=(y*1020+x)*4;
    assert.equal(decoded.data[i],0);assert.equal(decoded.data[i+1],0);assert.equal(decoded.data[i+2],0);assert.equal(decoded.data[i+3],255);
  }
  const png=await sharp(raw).extract(crop).png().toBuffer();
  const result=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(result.info.width,864);assert.equal(result.info.height,1920);
  for(let y=0;y<1920;y++)assert.ok(result.data.subarray(y*864*4,(y+1)*864*4).equals(decoded.data.subarray((y*1020+78)*4,(y*1020+942)*4)),'Every retained app pixel is unchanged');
  const original=qa+'raw/'+capture.basename+'.png',asset='assets/screenshots/'+capture.basename+'.png';
  await writeFile(new URL(original,root),raw);await writeFile(new URL(asset,root),png);
  screenshots.push({id:capture.id,asset,original,capturedAt:capture.date,sourceFile:'../KOVA-App/docs/release/ui-remediation-20261102/'+capture.file,sourceProof,rawSha256:hash(raw),sha256:hash(png),rawWidth:1020,rawHeight:1920,width:864,height:1920,crop,removedPixels:'Opaque black side bars only; every retained pixel verified byte-identical after RGBA decoding',identity,run,scope:'Earlier-version genuine Android QA example, synthetic owner; not current shipping UI or Play entitlement evidence'});
  for(const width of [360,720]){
    const path=`assets/screenshots/thumbs/${capture.basename}-${width}.webp`;
    const bytes=await sharp(png).resize({width}).webp({quality:84,effort:5}).toBuffer();
    await writeFile(new URL(path,root),bytes);
    derivatives.push({asset:path,sourceSha256:hash(png),sha256:hash(bytes),width,height:width/9*20,bytes:bytes.length,transformation:'Aspect-preserving resize and WebP encoding; no UI modification'});
  }
}
const provenance={registeredAt:'2026-12-01',data:'FICTIONAL_SYNTHETIC_ONLY',captureScope:'Historical real Android screenshots from QA700 (2026-11-21) and QA585 (2026-11-15). Not the exact December shipping version.',fixture:'Nov21: Daily account/Savings, 15,678.15 PLN total; 6,500 PLN received; 856.30 PLN monthly expenses; within 1,500 PLN limit. Nov15 independent example: income goal target 5,000 PLN, recorded 6,500 PLN. No real financial data or purchases.',screenshots,derivatives,published:false};
await writeFile(new URL('provenance.json',import.meta.url),JSON.stringify(provenance,null,2)+'\n');

const context={window:{}};
vm.runInNewContext(await readFile(new URL('phone-preview-data.js',root),'utf8'),context);
const data=context.window.KOVA_PHONE_DATA;
for(const [lang,labels] of Object.entries(data.ui)){
  const dir=new URL('app/src/main/res/'+({en:'values',zh:'values-zh-rCN',yue:'values-b+yue',pnb:'values-b+pnb'}[lang]||'values-'+lang)+'/',app);
  const xml=(await Promise.all((await readdir(dir)).filter(f=>f.endsWith('.xml')).map(f=>readFile(new URL(f,dir),'utf8')))).join('\n');
  const raw=xml.match(/<string name="add_expense_subtitle"[^>]*>([\s\S]*?)<\/string>/)?.[1];
  assert.ok(raw,`${lang}: add expense label exists`);
  labels.add_expense=raw.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/\\'/g,"'");
}
const hit=(target,bounds)=>({target,bounds});
// Bounds measured in the Android XML 1080x2400 coordinate system. The native
// 864x1920 image crop has the identical 9:20 ratio. Buttons with no matching
// captured screen deliberately stay read-only (e.g. filters, Scan and editing).
const nav=[hit('home',[63,2106,238,126]),hit('notes',[301,2106,238,126]),hit('more',[778,2106,239,126])];
const systemBack=hit('back',[131,2274,210,126]);
const navWithBack=back=>[hit('back',back),...nav,systemBack];
const byId=id=>screenshots.find(s=>s.id===id);
const shown=(id,hotspots)=>({image:byId(id).asset,captureDate:byId(id).capturedAt,width:byId(id).width,height:byId(id).height,hotspots});
data.overrides={
  home:shown('home',[...nav,hit('add-expense',[791,1822,242,242])]),
  accounts:shown('accounts',navWithBack([32,89,126,126])),
  transactions:shown('transactions',[...navWithBack([63,105,126,126]),hit('add-expense',[789,1152,228,126])]),
  budgets:shown('budgets',[...navWithBack([37,79,126,126]),hit('income-goal',[380,226,321,126])])
};
const olderSettings=data.screens.find(s=>s.id==='settings');
assert.ok(olderSettings);
data.screens=[
  {id:'income-goal',titleKey:'income_goal_tab',captionKey:'income_goal_description',icon:'chart',...shown('income-goal',[...navWithBack([37,79,126,126]),hit('budgets',[42,226,321,126]),hit('income-detail',[42,1148,996,223])])},
  {...olderSettings,captureDate:'2026-11-01'},
  {id:'income-detail',titleKey:'income_goal_tab',titleSuffixKey:'details',captionKey:'income_goal_description',catalog:false,icon:'chart',...shown('income-detail',[hit('back',[0,0,1080,1100]),hit('back',[928,1270,132,132]),systemBack])},
  {id:'add-expense',titleKey:'add_expense',captionCopyKey:'featureExpensesCopy',catalog:false,icon:'wallet',...shown('add-expense',[hit('back',[42,105,126,126]),systemBack])}
];
delete data.links; // Remove legacy savings creation/dead navigation completely.
await writeFile(new URL('phone-preview-data.js',root),'// Navigation labels from app resources; earlier-version captures have independent provenance in qa/artifacts.\nwindow.KOVA_PHONE_DATA = '+JSON.stringify(data,null,2)+';\n');
console.log(JSON.stringify({result:'PASS',captures:screenshots.length,derivatives:derivatives.length,dimensions:[864,1920],removedOnlyBlackMargins:true,retainedPixelsUnchanged:true,savingsCreationReachable:false}));
