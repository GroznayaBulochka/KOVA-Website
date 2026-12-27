import assert from 'node:assert/strict';
import path from 'node:path/posix';
import {readFile} from 'node:fs/promises';
import {sha256} from '../scripts/asset-versioning.mjs';

const root = new URL('../', import.meta.url);
const read = p => readFile(new URL(p, root));
const json = async p => JSON.parse((await read(p)).toString().replace(/^\uFEFF/, ''));
const themes = ['dark', 'light'];
const watchViews = ['add-expense','add-income','goals','work','work-active','work-break','shopping','tasks','overview','category','accounts','categories'];
const historical = 'qa/artifacts/wear-showcase-2026-12-04';
const legacyPresentation = 'qa/artifacts/presentation-2026-12-02-native/provenance.json';
const release = await json('release-config.json');
assert.match(release.presentationEvidence, /^qa\/artifacts\/[\w-]+\/provenance\.json$/);
const proof = await json(release.presentationEvidence);
const compose = proof.schema === 'compose-gallery-v1';
const coherent = compose || proof.schema === 'coherent-device-gallery-v1';
if (!coherent) assert.equal(release.presentationEvidence, legacyPresentation, 'Unknown provenance schema');
const base = coherent ? path.dirname(release.presentationEvidence) : historical;
const dist = await json('dist/build-manifest.json');
const shipped = new Map(dist.files.map(f => [f.path, f.sha256]));
const html = (await read('dist/index.html')).toString();
const css = (await read('dist/phone-preview.css')).toString();

function pngSize(bytes) {
  assert.equal(bytes.subarray(0,8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(bytes.toString('ascii',12,16), 'IHDR');
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
}
function losslessWebpSize(bytes) {
  // The importer emits single, non-animated VP8L frames without an image-library dependency in CI.
  assert.equal(bytes.toString('ascii',0,4), 'RIFF');
  assert.equal(bytes.readUInt32LE(4), bytes.length - 8);
  assert.equal(bytes.toString('ascii',8,16), 'WEBPVP8L');
  assert.equal(bytes[20], 0x2f);
  const size = bytes.readUInt32LE(21);
  return [(size & 0x3fff) + 1, ((size >>> 14) & 0x3fff) + 1];
}
function requireThemes(rows, label, key) {
  assert.deepEqual(rows.map(s => s.theme).sort(), themes, label + ': exactly one image per theme');
  assert.equal(new Set(rows.map(s => s[key])).size, themes.length, label + ': themes cannot reuse one image');
}
// Old evidence is still auditable; it must not be used as if it were the new matching ledger.
const legacy = await json(historical + '/provenance.json');
requireThemes(legacy.screenshots, 'Historical Wear captures', 'sourceSha256');
for (const s of legacy.screenshots) {
  assert.equal(s.source, historical + '/' + s.theme + '.png');
  const raw = await read(s.source);
  assert.equal(sha256(raw), s.sourceSha256);
  assert.deepEqual(pngSize(raw), [legacy.width, legacy.height]);
}
const companions = coherent ? proof.companions : legacy.screenshots.map(s =>
  ({...s, device:'wear', width:legacy.width, height:legacy.height}));
const forms = coherent ? ['tablet','wear'] : ['wear'];
assert.equal(companions.length, forms.length * themes.length);
if (coherent) {
  assert.equal(proof.status, 'PASS');
  assert.equal(proof.data, 'FICTIONAL_SYNTHETIC_ONLY');
  assert.equal(proof.runtime.currency, 'USD');
  // These run in dependency-free CI as well as the separate real-browser theme matrix.
  const faceRules = [...css.matchAll(/([^{}]+\.wear-watch)\s*\{([^{}]*--wear-screen:[^{}]*)\}/g)];
  assert.ok(faceRules.some(([_,rule,body]) => !rule.includes(':root') && body.includes('home-dark.webp')),
    'Light website defaults to a dark watch screenshot');
  assert.ok(faceRules.some(([_,rule,body]) => rule.includes('[data-theme=dark]') && body.includes('home-light.webp')),
    'A manual dark website uses a light watch screenshot');
  assert.ok(faceRules.some(([_,rule,body]) => rule.includes(':not([data-theme])') && body.includes('home-light.webp')),
    'System mode can flip the watch even without JS');
  const tabletPicture = html.match(/<a\b[^>]*\bclass="[^"]*\bhero-tablet\b[^"]*"[^>]*>[\s\S]*?<\/a>/)?.[0];
  assert.match(tabletPicture || '', /<source\b[^>]*media="\(prefers-color-scheme:\s*dark\)"[^>]*srcset="assets\/preview\/tablet\/home-light\.webp/);
  assert.match(tabletPicture || '', /<img\b[^>]*src="assets\/preview\/tablet\/home-dark\.webp/);
  if(compose){
    assert.equal(proof.wearEvidence,'ROBOLECTRIC_NATIVE_COMPOSE');
    const projection=await json(base+'/wear/projection.json');
    assert.equal(projection.home.balanceMinor,proof.projection.balanceMinor);
    assert.equal(projection.home.currency,proof.runtime.currency);
    assert.equal(projection.home.asOf,proof.fixture.asOf);
    const all=[...companions.filter(p=>p.device==='wear'),...proof.watchScreens];
    assert.deepEqual(all.map(s=>s.id+'-'+s.theme).sort(),[...watchViews,'home'].flatMap(id=>themes.map(t=>id+'-'+t)).sort());
    assert.equal(new Set(all.map(s=>s.sourceSha256)).size,all.length);
    for(const s of all){
      assert.equal(s.device,'wear');
      assert.equal(s.source,base+'/wear/'+s.theme+'/'+s.id+'.png');
      assert.equal(s.uiEvidence,s.source.replace('.png','.txt'));
      assert.equal(s.asset,'assets/wear/'+s.id+'-'+s.theme+'.webp');
      const [raw,webp,out,tree]=await Promise.all([read(s.source),read(s.asset),read('dist/'+s.asset),read(s.uiEvidence)]);
      assert.equal(sha256(raw),s.sourceSha256);
      assert.equal(sha256(tree),s.uiSha256);
      assert.ok(tree.toString().includes('wear-viewport'));
      assert.deepEqual(pngSize(raw),[384,384]);
      assert.deepEqual(losslessWebpSize(webp),pngSize(raw));
      assert.equal(sha256(webp),s.sha256);
      assert.equal(sha256(out),s.sha256);
      assert.equal(shipped.get(s.asset),s.sha256);
      assert.ok(html.includes(s.asset+'?v='+dist.version));
    }
  } else {
  const native = base + '/wear/native/';
  const capture = await json(native + 'capture.json');
  assert.equal(capture.package, 'com.kova.budget.wearqa');
  assert.equal(capture.locale, 'en-US');
  assert.equal(capture.currency, 'USD');
  assert.equal(capture.sourceCommit, proof.sourceCommit);
  assert.equal(capture.instrumentation, 'com.kova.budget.wear.WatchGalleryCaptureTest.photographMatchingHome');
  for (const [label,hash] of Object.entries({app:capture.appApkSha256,test:capture.instrumentationApkSha256,
    harness:capture.instrumentationSourceSha256})) assert.match(hash, /^[\da-f]{64}$/, label);
  assert.equal(capture.fixture, 'projection.json');
  assert.equal(sha256(await read(native + capture.fixture)), capture.fixtureSha256, 'Preserve the exact Wear runner input');
  assert.deepEqual(await json(native + capture.fixture), proof.projection, 'The same captured ledger on three devices');
  requireThemes(capture.screenshots, 'Native watch records', 'sha256');
  for (const s of capture.screenshots) {
    const companion = companions.find(r => r.device === 'wear' && r.theme === s.theme);
    assert.ok(companion, 'Missing shipped Wear companion');
    assert.equal(s.sha256, companion.sourceSha256, 'Native recorder must match original Wear pixels');
    assert.ok(!legacy.screenshots.some(l=>l.sourceSha256 === s.sha256), 'Do not reuse the previous $123.45 samples');
    assert.deepEqual([capture.width,capture.height], [companion.width,companion.height]);
    assert.equal(s.result, s.theme + '.log');
    const log = (await read(native + s.result)).toString();
    assert.match(log, /^com\.kova\.budget\.wear\.WatchGalleryCaptureTest:\.\s*$/m);
    assert.match(log, /^OK \(1 test\)\s*$/m);
    assert.doesNotMatch(log, /FAILURES!!!|INSTRUMENTATION_FAILED|Process crashed|Tests run: 0|AssumptionViolated/);
  }
  const extra = await json(native + 'screens.json');
  const extraProjection = await json(native + 'routes-projection.json');
  assert.deepEqual(extraProjection.home,proof.projection);
  assert.equal(sha256(await read(native+'routes-projection.json')),extra.projectionSha256);
  assert.equal(extra.sourceCommit,proof.sourceCommit);
  assert.equal(extra.locale, 'en-US');
  assert.equal(extra.currency, 'USD');
  assert.equal(extra.instrumentation,'com.kova.budget.wear.WatchOtherScreensCaptureTest.photographRealRoutes');
  const expected = watchViews.flatMap(v=>themes.map(t=>v+'-'+t)).sort();
  assert.deepEqual(proof.watchScreens.map(s=>s.id+'-'+s.theme).sort(),expected);
  assert.deepEqual(extra.screenshots.map(s=>s.id+'-'+s.theme).sort(),expected);
  assert.equal(new Set(proof.watchScreens.map(s => s.sourceSha256)).size,expected.length);
  for(const t of themes){
    const log=(await read(native+'routes-'+t+'.log')).toString();
    assert.match(log,/^com\.kova\.budget\.wear\.WatchOtherScreensCaptureTest:\.\s*$/m);
    assert.match(log,/^OK \(1 test\)\s*$/m);
    assert.doesNotMatch(log,/FAILURES!!!|Process crashed|AssumptionViolated/);
  }
  for(const s of proof.watchScreens){
    assert.equal(s.device,'wear');
    assert.equal(s.source,base+'/wear/'+s.theme+'/'+s.id+'.png');
    assert.equal(s.asset,'assets/wear/'+s.id+'-'+s.theme+'.webp');
    const record = extra.screenshots.find(r=>r.id===s.id&&r.theme===s.theme);
    const [raw,webp,out,xml]=await Promise.all([read(s.source),read(s.asset),read('dist/'+s.asset),read(s.uiEvidence)]);
    assert.equal(sha256(raw),s.sourceSha256);
    assert.equal(record.sha256,s.sourceSha256);
    assert.equal(sha256(xml),s.uiSha256);
    assert.equal(record.uiSha256,s.uiSha256);
    assert.ok(xml.toString().includes('package="com.kova.budget.wearqa"'));
    assert.ok(!/\bPLN\b|\bzł\b/i.test(xml.toString()));
    assert.equal(record.bytes,raw.length);
    assert.equal(s.width,s.height);
    assert.deepEqual(pngSize(raw),[s.width,s.height]);
    assert.deepEqual(losslessWebpSize(webp),pngSize(raw));
    assert.equal(sha256(webp),s.sha256);
    assert.equal(sha256(out),s.sha256);
    assert.equal(shipped.get(s.asset),s.sha256);
    assert.ok(html.includes(s.asset+'?v='+dist.version),'Reachable versioned Wear gallery capture: '+s.asset);
  }
  }
}
for (const form of forms) {
  const shots = companions.filter(s => s.device === form);
  requireThemes(shots, form, 'sha256');
  requireThemes(shots, form + ' originals', 'sourceSha256');
  const required = themes.map(t=>'assets/'+form+'/home-'+t+'.webp');
  if(coherent && form==='wear')required.push(...proof.watchScreens.map(s=>s.asset));
  assert.deepEqual([...shipped.keys()].filter(k=>k.startsWith('assets/'+form+'/')).sort(),
    required.sort(), 'Only approved companion assets ship');
  for (const s of shots) {
    assert.equal(s.source,compose&&form==='wear'?base+'/wear/'+s.theme+'/home.png':[base,...(coherent?[form]:[]),s.theme+'.png'].join('/'));
    assert.equal(s.asset, 'assets/'+form+'/home-'+s.theme+'.webp');
    assert.ok(Number.isInteger(s.width) && s.width>0 && Number.isInteger(s.height) && s.height>0);
    assert.ok(form === 'wear' ? s.width === s.height : s.width > s.height, 'Companion form factor');
    const [raw, asset, output] = await Promise.all([read(s.source),read(s.asset),read('dist/'+s.asset)]);
    assert.equal(sha256(raw), s.sourceSha256, s.source);
    assert.deepEqual(pngSize(raw), [s.width,s.height]);
    assert.equal(sha256(asset), s.sha256, s.asset);
    assert.deepEqual(losslessWebpSize(asset), pngSize(raw));
    assert.equal(sha256(output), s.sha256);
    assert.equal(shipped.get(s.asset), s.sha256, 'Manifest pin: '+s.asset);
    const preview=s.asset.replace('/'+form+'/','/preview/'+form+'/');
    assert.ok((form==='wear'?css:html).includes(preview+'?v='+dist.version), 'UI references fitted '+preview);
    assert.ok(html.includes(s.asset+'?v='+dist.version),'Zoom links to full size '+s.asset);
    const pin=proof.heroPreviews.find(p=>p.asset===preview);
    assert.equal(pin.sourceSha256,s.sha256);
    assert.equal(sha256(await read('dist/'+preview)),pin.sha256);
    assert.ok(pin.size<asset.length,'Hero uses a smaller image');
    if(form==='tablet'){
      assert.equal(s.uiEvidence, base+'/tablet/'+s.theme+(compose?'.json':'.xml'));
      assert.equal(sha256(await read(s.uiEvidence)),s.uiSha256,'Tablet screenshot has genuine native UI evidence');
    }
  }
}
assert.ok(![...shipped.keys()].some(p=>p.startsWith('qa/')),'Do not deploy the QA evidence');
const preview = html.match(/<article\b[^>]*\bid="wear"[^>]*>[\s\S]*?<\/article>/)?.[0];
assert.ok(preview?.includes('data-i18n="wearAvailability"'),'Wear preview must retain the availability disclosure');
assert.doesNotMatch(preview,/play\.google\.com|data-release-download/,'A watch preview is not a Play download');
console.log(JSON.stringify({result:'PASS',themes,forms,verifiedNativeFiles:true,active:base}));
