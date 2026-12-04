import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {sha256} from '../scripts/asset-versioning.mjs';

const root=new URL('../',import.meta.url);
const read=path=>readFile(new URL(path,root));
const evidence='qa/artifacts/wear-showcase-2026-12-04';
const {screenshots}=JSON.parse(await read(evidence+'/provenance.json'));
const manifest=JSON.parse(await read('dist/build-manifest.json'));
const shipped=new Map(manifest.files.map(({path,sha256})=>[path,sha256]));
const themes=['dark','light'];

// These approved derivatives are simple lossless VP8L stills (no codec dependency in CI).
function losslessWebpDimensions(bytes){
  assert.equal(bytes.toString('ascii',0,4),'RIFF');
  assert.equal(bytes.readUInt32LE(4),bytes.length-8);
  assert.equal(bytes.toString('ascii',8,16),'WEBPVP8L');
  assert.equal(bytes[20],0x2f);
  const size=bytes.readUInt32LE(21);
  return [(size&0x3fff)+1,((size>>>14)&0x3fff)+1];
}

assert.deepEqual(screenshots.map(shot=>shot.theme).sort(),themes);
assert.equal(new Set(screenshots.map(shot=>shot.sha256)).size,2,'Distinct watch themes');
assert.deepEqual([...shipped.keys()].filter(path=>path.startsWith('assets/wear/')).sort(),
  themes.map(theme=>'assets/wear/home-'+theme+'.webp'),'Only the two approved watch derivatives ship');
assert.ok(![...shipped.keys()].some(path=>path.startsWith('qa/')),'Do not publish QA sources');
const css=(await read('dist/phone-preview.css')).toString();
for(const shot of screenshots){
  assert.equal(shot.source,evidence+'/'+shot.theme+'.png');
  assert.equal(shot.asset,'assets/wear/home-'+shot.theme+'.webp');
  const [original,asset,output]=await Promise.all([read(shot.source),read(shot.asset),read('dist/'+shot.asset)]);
  assert.equal(sha256(original),shot.sourceSha256,shot.source);
  assert.equal(original.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(original.toString('ascii',12,16),'IHDR');
  assert.deepEqual([original.readUInt32BE(16),original.readUInt32BE(20)],[384,384]);
  assert.equal(sha256(asset),shot.sha256,shot.asset);
  assert.deepEqual(losslessWebpDimensions(asset),[384,384]);
  assert.equal(sha256(output),shot.sha256,'Built watch image: '+shot.theme);
  assert.equal(shipped.get(shot.asset),shot.sha256,'Manifest pin: '+shot.theme);
  assert.ok(css.includes(shot.asset+'?v='+manifest.version),'Theme references built image: '+shot.theme);
}
const html=(await read('dist/index.html')).toString();
const preview=html.match(/<article\b[^>]*\bid="wear"[^>]*>[\s\S]*?<\/article>/)?.[0];
assert.ok(preview?.includes('data-i18n="wearAvailability"'),'Watch preview retains its availability disclosure');
assert.doesNotMatch(preview,/play\.google\.com|data-release-download/,'A watch preview is not a Play download');
console.log(JSON.stringify({result:'PASS',themes,dimensions:'384x384',sourceAndBuildHashesVerified:true}));
