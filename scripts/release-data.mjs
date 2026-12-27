// Only this validated, public subset may be shipped to the browser.
import {sha256} from './asset-versioning.mjs';
export const officialTestingUrl='https://play.google.com/apps/testing/com.kova.budget';

// Gallery images describe one dated QA run, not necessarily today's development build.
export function verifyPresentationPin(config,capture) {
 if(!/^[a-f0-9]{40}$/.test(config.presentationSource)||capture.sourceCommit!==config.presentationSource||
    !/^\d+(?:\.\d+)+$/.test(config.presentationVersionName)||capture.appVersionName!==config.presentationVersionName||
    !Number.isSafeInteger(config.presentationVersionCode)||config.presentationVersionCode<1||Number(capture.appVersionCode)!==config.presentationVersionCode||
    capture.data!=='FICTIONAL_SYNTHETIC_ONLY'||capture.status!=='PASS')
  throw Error('Native presentation must match its verified capture version, source commit and synthetic-data evidence.');
}

// Every selected public app capture must have exactly one evidence pin, and
// its published bytes must still be identical to the reviewed source asset.
export async function verifyPublicAssetPins(pins,expectedPaths,readAsset,label='Public capture') {
 const indexed=new Map(pins.map(pin=>[pin.asset,pin.sha256]));
 if(indexed.size!==pins.length||indexed.size!==expectedPaths.length||new Set(expectedPaths).size!==expectedPaths.length||expectedPaths.some(path=>!indexed.has(path)))
  throw Error(label+' evidence does not match the exact asset allowlist');
 for(const path of expectedPaths){
  const expected=indexed.get(path);
  if(!/^[a-f0-9]{64}$/.test(expected)||sha256(await readAsset(path))!==expected)
   throw Error(label+' SHA-256 pin mismatch: '+path);
 }
}

// Historical, independently captured cards. Retain the native source checks
// for offline QA, but no longer publish these or the prior payment component.
export const featureCaptureEvidence='qa/artifacts/feature-preview-2026-12-04/feature-captures-provenance.json';
// The dated asset namespace describes the fictional ledger's reference day,
// not the wall-clock date of each frame (the run may finish after midnight).
export const featureFixtureAsOf='2026-12-04';
const featureCaptureDays=[featureFixtureAsOf,'2026-12-05'];
const featureCaptureTimezone='Europe/Warsaw';
export const featureCaptureIds=Object.freeze(['expenses','budgets','goals','accounts','payments','work','calendar','reports']);
const featureCaptureThemes=['dark','light'];
const featureCaptureWidths=[360,720];
function featureCapturePath(id,theme,width){
 const name=`current-20261204-${theme}-feature-${id}`;
 return width?`assets/features/thumbs/${name}-${width}.webp`:`assets/features/${name}.png`;
}
export const featureCaptureAssets=Object.freeze(featureCaptureThemes.flatMap(theme=>featureCaptureIds.flatMap(id=>[
 featureCapturePath(id,theme),...featureCaptureWidths.map(width=>featureCapturePath(id,theme,width))
])));
export const retiredFeatureCaptureAssets=Object.freeze([...featureCaptureAssets,...featureCaptureThemes.flatMap(theme=>[
 `assets/features/current-20261204-${theme}-payment-suggestions.png`,
 ...featureCaptureWidths.map(width=>`assets/features/thumbs/current-20261204-${theme}-payment-suggestions-${width}.webp`)
])]);

const warsawDate=new Intl.DateTimeFormat('sv-SE',{timeZone:featureCaptureTimezone,year:'numeric',month:'2-digit',day:'2-digit'});
function captureInstant(value,label){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|\+00:00)$/.test(value)||!Number.isFinite(Date.parse(value)))
  throw Error('Invalid UTC feature capture timestamp: '+label);
 const millis=Date.parse(value),day=warsawDate.format(new Date(millis));
 if(!featureCaptureDays.includes(day))throw Error('Feature capture timestamp outside reviewed calendar days: '+label);
 return {millis,day};
}

// Validate capturedAt separately from the fixed as-of date. Per-frame dates
// and the actual local run windows are optional but must never contradict one
// another. No date is synthesized for any frame without its own evidence.
export function verifyFeatureCaptureChronology(proof){
 if(proof?.fixtureAsOf!==featureFixtureAsOf||!featureCaptureDays.includes(proof.capturedAt)||
    proof.captureTimezone!==undefined&&proof.captureTimezone!==featureCaptureTimezone)
  throw Error('Invalid feature fixture reference date or actual capture date/timezone');
 const checkDay=(day,label)=>{
  if(!featureCaptureDays.includes(day)||day>proof.capturedAt)throw Error('Feature capture date outside reviewed run: '+label);
  return day;
 };
 const dated=[];
 if(proof.capturedAtUtc!==undefined&&captureInstant(proof.capturedAtUtc,'run').day!==proof.capturedAt)
  throw Error('Feature run timestamp does not match local capture date');
 if(proof.fixture?.asOf!==undefined&&proof.fixture.asOf!==featureFixtureAsOf)throw Error('Feature fixture as-of date changed');
 for(const theme of featureCaptureThemes){
  const asOf=proof.fixture?.themes?.[theme]?.fixture?.asOf;
  if(asOf!==undefined&&asOf!==featureFixtureAsOf)throw Error('Feature fixture as-of date changed: '+theme);
 }
 const themeWindows=new Map();
 if(proof.themeCaptures!==undefined){
  if(!proof.themeCaptures||typeof proof.themeCaptures!=='object'||Array.isArray(proof.themeCaptures)||
     !Object.keys(proof.themeCaptures).length||Object.keys(proof.themeCaptures).some(theme=>!featureCaptureThemes.includes(theme)))
   throw Error('Invalid feature theme capture chronology');
  for(const [theme,timing] of Object.entries(proof.themeCaptures)){
   if(!timing||typeof timing!=='object'||Array.isArray(timing))throw Error('Invalid feature theme timing: '+theme);
   const day=checkDay(timing.capturedAt,theme);
   const start=timing.startedAtUtc===undefined?null:captureInstant(timing.startedAtUtc,theme+' start');
   const finish=timing.finishedAtUtc===undefined?null:captureInstant(timing.finishedAtUtc,theme+' finish');
   if(start&&start.day>day||finish&&finish.day!==day||start&&finish&&start.millis>finish.millis)
    throw Error('Feature theme timestamps contradict local capture date or chronology: '+theme);
   themeWindows.set(theme,{day,start,finish});dated.push(day);
  }
 }
 const screenshots=Array.isArray(proof.screenshots)?proof.screenshots:[];
 for(const pin of screenshots){
  const label=pin.id+'/'+pin.theme;
  const day=pin.capturedAt===undefined?null:checkDay(pin.capturedAt,label);
  const instant=pin.capturedAtUtc===undefined?null:captureInstant(pin.capturedAtUtc,label);
  if(instant&&instant.day!==day)throw Error('Feature screenshot timestamp does not match local capture date: '+label);
  const timing=themeWindows.get(pin.theme);
  // The Android file mtime may have only second-level precision. Allow a
  // one-second boundary tolerance versus the host runner's subsecond clock.
  if(day&&timing&&(day>timing.day||timing.start&&day<timing.start.day)||
     instant&&timing&&(timing.start&&instant.millis<timing.start.millis-1000||timing.finish&&instant.millis>timing.finish.millis+1000))
   throw Error('Feature screenshot outside its theme capture window: '+label);
  if(day)dated.push(day);
 }
 const allFramesDated=screenshots.length>0&&screenshots.every(pin=>pin.capturedAt!==undefined);
 if(dated.length&&(themeWindows.size===featureCaptureThemes.length||allFramesDated)&&dated.sort().at(-1)!==proof.capturedAt)
  throw Error('Feature run capture date must match newest evidenced theme/frame');
}

function actualCaptureDimensions(bytes,path){
 if(path.endsWith('.png')){
  if(bytes.length<24||bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||bytes.toString('ascii',12,16)!=='IHDR')
   throw Error('Invalid PNG feature capture: '+path);
  return [bytes.readUInt32BE(16),bytes.readUInt32BE(20)];
 }
 if(bytes.length<30||bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP')
  throw Error('Invalid WebP feature derivative: '+path);
 const chunk=bytes.toString('ascii',12,16);
 if(chunk==='VP8X')return [bytes.readUIntLE(24,3)+1,bytes.readUIntLE(27,3)+1];
 if(chunk==='VP8 '&&bytes.subarray(23,26).toString('hex')==='9d012a')
  return [bytes.readUInt16LE(26)&0x3fff,bytes.readUInt16LE(28)&0x3fff];
 if(chunk==='VP8L'&&bytes[20]===0x2f){
  const bits=bytes.readUInt32LE(21);
  return [(bits&0x3fff)+1,((bits>>>14)&0x3fff)+1];
 }
 throw Error('Unsupported WebP feature derivative geometry: '+path);
}

export async function verifyFeatureCapturePins(proof,readAsset,{disallowedSourceHashes=[]}={}){
 if(proof?.schema!=='native-feature-preview-v1'||proof.status!=='PASS'||proof.data!=='FICTIONAL_SYNTHETIC_ONLY'||
    proof.actualDeviceNotificationsRead!==false||proof.userFinancialRecordsRead!==false||proof.userFinancialRecordsWritten!==false||proof.paymentsExecuted!==0||
    !proof.appEvidence||typeof proof.appEvidence!=='object'||Array.isArray(proof.appEvidence))
  throw Error('Feature captures lack isolated synthetic-only native evidence');
 verifyFeatureCaptureChronology(proof);
 const nonempty=value=>typeof value==='string'&&value.trim().length>0;
 const described=value=>nonempty(value)||(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length>0);
 const evidence=proof.appEvidence,apkKeys=['targetApkSha256','testApkSha256','testSourceSha256'];
 const snapshot=evidence.sourceSnapshot;
 if(!/^[a-f0-9]{40}$/.test(evidence.sourceCommit)||!/^\d+(?:\.\d+)+$/.test(evidence.appVersionName)||
    !Number.isSafeInteger(evidence.appVersionCode)||evidence.appVersionCode<1||apkKeys.some(key=>!/^[a-f0-9]{64}$/.test(evidence[key]))||
    !snapshot||typeof snapshot!=='object'||!(/^[a-f0-9]{40}$/i.test(snapshot.baseCommit)&&snapshot.baseCommit.toLowerCase()===evidence.sourceCommit)||
    !nonempty(snapshot.scope)||!Array.isArray(snapshot.modifiedSourceFiles)||
    !nonempty(proof.scope)||!described(proof.fixture)||
    !/^[a-f0-9]{64}$/.test(proof.sourceManifestSha256))
  throw Error('Feature captures lack exact native source, APK, test and synthetic fixture evidence');
 const sourcePaths=new Set();
 for(const {path,sha256:pin} of snapshot.modifiedSourceFiles){
  if(typeof path!=='string'||!(/^[a-zA-Z0-9._/-]+$/.test(path))||path.split('/').some(part=>!part||part==='.'||part==='..')||
     sourcePaths.has(path)||!/^[a-f0-9]{64}$/.test(pin))
   throw Error('Feature captures lack exact native source snapshot file evidence');
  sourcePaths.add(path);
 }
 for(const key of ['sourceCommit','appVersionName','appVersionCode',...apkKeys]){
  if(proof[key]!==undefined&&proof[key]!==evidence[key])
   throw Error('Feature capture app evidence conflicts with source identity: '+key);
 }
 if(!Array.isArray(proof.screenshots)||proof.screenshots.length!==featureCaptureThemes.length*featureCaptureIds.length||
    !Array.isArray(proof.derivatives)||proof.derivatives.length!==featureCaptureThemes.length*featureCaptureIds.length*featureCaptureWidths.length)
  throw Error('Feature capture evidence does not match the exact asset allowlist');
 const imageHashes=proof.screenshots.map(pin=>pin.sha256);
 const disallowed=new Set(disallowedSourceHashes);
 if(new Set(imageHashes).size!==imageHashes.length||imageHashes.some(hash=>disallowed.has(hash)))
  throw Error('Feature cards require distinct new native captures, not reused screenshots');
 const allPins=[...proof.screenshots,...proof.derivatives];
 const sourcePins=new Map(proof.screenshots.map(pin=>[pin.asset,pin]));
 const indexed=new Map(allPins.map(pin=>[pin.asset,pin]));
 for(const theme of featureCaptureThemes)for(const id of featureCaptureIds){
  const path=featureCapturePath(id,theme),original=sourcePins.get(path);
  if(!original||original.id!==id||original.theme!==theme||original.edited!==false||
     !Number.isSafeInteger(original.width)||original.width<720||!Number.isSafeInteger(original.height)||original.height<1600||
     original.width/original.height<.34||original.width/original.height>.56||!nonempty(original.captureMethod))
   throw Error('Feature original lacks verified native geometry: '+path);
  for(const key of apkKeys)if(original[key]!==undefined&&(!/^[a-f0-9]{64}$/.test(original[key])||original[key]!==evidence[key]&&!nonempty(original.captureScope)))
   throw Error('Feature original lacks a valid identified alternate capture: '+path);
  for(const width of featureCaptureWidths){
   const asset=featureCapturePath(id,theme,width),pin=indexed.get(asset);
   if(!pin||pin.id!==id||pin.theme!==theme||pin.width!==width||pin.height!==Math.round(original.height*width/original.width)||pin.sourceSha256!==original.sha256)
    throw Error('Feature derivative lacks matching original geometry/hash: '+asset);
  }
 }
 for(const id of featureCaptureIds){
  const [dark,light]=featureCaptureThemes.map(theme=>sourcePins.get(featureCapturePath(id,theme)));
  if(dark.width!==light.width||dark.height!==light.height)throw Error('Feature themes use different capture viewports: '+id);
 }
 await verifyPublicAssetPins(allPins,featureCaptureAssets,async path=>{
  const bytes=await readAsset(path),pin=indexed.get(path);
  const [width,height]=actualCaptureDimensions(bytes,path);
  if(bytes.length!==pin.bytes||width!==pin.width||height!==pin.height)
   throw Error('Feature capture dimensions/size mismatch: '+path);
  return bytes;
 },'Native feature');
}

// The feature explorer now reuses the same verified frames and browser cache
// as the interactive phone. The Home tour's "work" is not a work profile.
export const galleryFeatureScreens=Object.freeze({
 expenses:'add-expense',budgets:'budgets',goals:'income-goal',accounts:'accounts',
 payments:'recurring',work:'work',calendar:'calendar',reports:'reports'
});
const galleryFeatureDate='2026-12-27';
export function galleryFeaturePaths(id,theme){
 const screen=galleryFeatureScreens[id];
 if(!Object.hasOwn(galleryFeatureScreens,id)||!featureCaptureThemes.includes(theme))
  throw Error('Unknown feature or capture theme: '+id+'/'+theme);
 const name='current-'+galleryFeatureDate.replaceAll('-','')+'-'+theme+'-'+(screen==='work'?'work-profile':screen);
 return ['assets/screenshots/'+name+'.png',...featureCaptureWidths.map(width=>'assets/screenshots/thumbs/'+name+'-'+width+'.webp')];
}

export async function verifyGalleryFeatures(proof,readAsset,config){
 verifyPresentationPin(config,proof);
 if(proof.schema!=='compose-gallery-v1'||proof.privateData!==false||proof.payments!==0||proof.capturedAt!==galleryFeatureDate)
  throw Error('Features require dated, synthetic-only Compose gallery evidence');
 const originals=[...proof.screenshots,...proof.alternates];
 const inputs=[...originals,...proof.derivatives];
 const byAsset=new Map(inputs.map(pin=>[pin.asset,pin]));
 if(byAsset.size!==inputs.length)throw Error('Duplicate gallery capture path');
 const screenshots=[],derivatives=[],paths=[];
 for(const [id,screen] of Object.entries(galleryFeatureScreens)){
  for(const theme of featureCaptureThemes){
   const [original,...thumbs]=galleryFeaturePaths(id,theme);
   const pin=byAsset.get(original);
   if(!pin||!originals.includes(pin)||pin.id!==screen||pin.theme!==theme||pin.edited!==false||
      pin.width!==1080||pin.height!==2400||pin.capturedAt!==undefined&&pin.capturedAt!==proof.capturedAt||
      pin.original!==undefined&&pin.original!==original)
    throw Error('Feature requires an unedited, dated phone capture: '+original);
   screenshots.push(pin);
   paths.push(original,...thumbs);
   for(const [i,path] of thumbs.entries()){
    const thumb=byAsset.get(path),width=featureCaptureWidths[i];
    if(!thumb||!proof.derivatives.includes(thumb)||thumb.sourceSha256!==pin.sha256||
       thumb.width!==width||thumb.height!==Math.round(pin.height*width/pin.width))
     throw Error('Gallery feature thumbnail lacks matching original geometry/hash: '+path);
    derivatives.push(thumb);
   }
  }
 }
 const pins=[...screenshots,...derivatives];
 if(new Set(pins.map(pin=>pin.sha256)).size!==pins.length)throw Error('Duplicate feature image');
 await verifyPublicAssetPins(pins,paths,async path=>{
  const bytes=await readAsset(path),pin=byAsset.get(path);
  const [width,height]=actualCaptureDimensions(bytes,path);
  if(width!==pin.width||height!==pin.height||pin.bytes!==undefined&&bytes.length!==pin.bytes)
   throw Error('Feature preview dimensions/size mismatch: '+path);
  return bytes;
 },'Gallery feature');
 return {screenshots,derivatives};
}

export function validClosedTestingUrl(url) {
 return url==null||url===officialTestingUrl;
}

export function publicRelease(config) {
 const followUrl='https://www.instagram.com/kova_money/';
 if(config.followUrl!==followUrl)throw Error('Review the launch channel before changing it');
 let validStore=false;
 try{const url=new URL(config.storeUrl);validStore=url.origin==='https://play.google.com'&&url.pathname==='/store/apps/details'&&url.searchParams.get('id')==='com.kova.budget'&&!url.username&&!url.password;}catch{}
 if(config.publicDownloadAvailable&&(!validStore||config.storeListingVerified!==true))throw Error('Downloads require a verified official Google Play listing');
 if(config.supportEmail!=='contact@kovacompass.app'||config.closedTest?.emailSubject!=='KOVA Android beta')throw Error('Review the closed-test application mailbox');
 const testingUrl=config.closedTest.testingUrl??null;
 if(!validClosedTestingUrl(testingUrl))throw Error('Closed testing requires the official KOVA Google Play opt-in URL');
 const applicationUrl='mailto:'+config.supportEmail+'?subject='+encodeURIComponent(config.closedTest.emailSubject);
 if(config.appVersionScope!=='DEVELOPMENT_SOURCE_NOT_PUBLIC_PLAY'||!/^\d+(?:\.\d+)+$/.test(config.appVersionName)||!Number.isSafeInteger(config.appVersionCode)||config.appVersionCode<1)throw Error('Development version must be explicitly distinguished from the Play listing');
 return {available:config.publicDownloadAvailable===true&&validStore&&config.storeListingVerified===true,storeUrl:validStore?config.storeUrl:null,followUrl,testingUrl,applicationUrl,developmentVersion:config.appVersionName,developmentVersionCode:config.appVersionCode};
}
