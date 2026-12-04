// Local, code-native OG artwork. Requires Sharp only to regenerate the PNG.
// Text, shapes, original vector logo and a provenance-pinned Android capture;
// no browser, network, generated UI, or financial data replacement.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);
let sharp;
try {sharp=require('sharp');} catch {sharp=createRequire(join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/_kova.cjs'))('sharp');}
const root=fileURLToPath(new URL('../',import.meta.url));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const config=JSON.parse(await readFile(join(root,'release-config.json'),'utf8'));
const alpha=Boolean(config.closedTest?.testingUrl);
const native=config.presentationEvidence.endsWith('-native/provenance.json');
const evidence=native?config.presentationEvidence:'qa/artifacts/phone-refresh-2026-12-01/provenance.json';
const provenance=JSON.parse(await readFile(join(root,evidence),'utf8'));
// Social previews have a fixed dark background even for a light-mode viewer.
const pin=(provenance.alternates??provenance.screenshots).find(s=>s.id==='home');
const screenshot=pin.asset;
const original=await readFile(join(root,screenshot));
assert.ok(pin,'Capture must have documented provenance');
assert.equal(hash(original),pin.sha256);
assert.equal(provenance.data,'FICTIONAL_SYNTHETIC_ONLY');
const sourceMeta=await sharp(original).metadata();
assert.equal(sourceMeta.width*20,sourceMeta.height*9,'Native app screen is 9:20');

const width=1200,height=630;
const screen={width:243,height:540,left:844,top:38};
assert.equal(screen.width*20,screen.height*9);
const colors={paper:'#0B0C09',ink:'#F8F4EC',muted:'#C5BAA8',accent:'#F8BB45',tint:'#34290F',surface:'#16160F',line:'#343126',lineStrong:'#504638'};
const svg=markup=>Buffer.from(markup);
const background=svg(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <radialGradient id="halo" cx="82%" cy="42%" r="58%"><stop offset="0" stop-color="#34290F" stop-opacity=".9"/><stop offset=".74" stop-color="#0B0C09" stop-opacity="0"/></radialGradient>
    <linearGradient id="frame" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#60513B"/><stop offset=".48" stop-color="#28251B"/><stop offset="1" stop-color="#504638"/></linearGradient>
  </defs>
  <rect width="1200" height="630" fill="${colors.paper}"/>
  <rect width="1200" height="630" fill="url(#halo)"/>
  <circle cx="966" cy="309" r="267" fill="none" stroke="${colors.accent}" stroke-opacity=".105"/>
  <circle cx="966" cy="309" r="244" fill="none" stroke="${colors.accent}" stroke-opacity=".055"/>
  <path d="M72 153H693" stroke="${colors.line}" fill="none"/>
  <g font-family="Segoe UI, DejaVu Sans, Arial, sans-serif">
    <text x="142" y="91" fill="${colors.ink}" font-size="36" font-weight="700" letter-spacing="7">KOVA</text>
    <text x="143" y="116" fill="${colors.muted}" font-size="13" font-weight="600" letter-spacing="2.3">MONEY &amp; BUDGET</text>
    <text x="69" y="246" fill="${colors.ink}" font-size="58" font-weight="700" letter-spacing="-2">Budgets and spending</text>
    <text x="69" y="318" fill="${colors.accent}" font-size="67" font-weight="700" letter-spacing="-2">on your phone.</text>
    <text x="73" y="382" fill="${colors.muted}" font-size="25" font-weight="400">Track expenses, income and budget limits.</text>
    <text x="73" y="419" fill="${colors.muted}" font-size="25" font-weight="400">Financial records are stored on your phone.</text>
    <rect x="72" y="465" width="170" height="42" rx="13" fill="${colors.tint}" stroke="#665232"/>
    <circle cx="91" cy="486" r="4" fill="${colors.accent}"/>
    <text x="103" y="492" fill="${colors.accent}" font-size="15" font-weight="700" letter-spacing=".7">${alpha?'ALPHA TEST':'ANDROID BETA'}</text>
    <text x="258" y="492" fill="${colors.ink}" font-size="16" font-weight="500">${alpha?'Closed test on Google Play':'Closed test applications open'}</text>
    <text x="73" y="578" fill="${colors.muted}" font-size="18" font-weight="500">kovacompass.app</text>
    <text x="965.5" y="611" text-anchor="middle" fill="${colors.muted}" font-size="14">${native?'Development preview':'Earlier beta preview'} · fictional data</text>
  </g>
  <rect x="828" y="29" width="275" height="566" rx="39" fill="#000000" fill-opacity=".16"/>
  <rect x="834" y="27" width="263" height="562" rx="31" fill="url(#frame)" stroke="#665232" stroke-width="1"/>
  <rect x="838" y="31" width="255" height="554" rx="28" fill="#0B0C09"/>
  <rect x="1097" y="137" width="3" height="56" rx="1.5" fill="#504638"/>
</svg>`);

const logoBytes=await readFile(join(root,'assets/logo.svg'));
const logo=await sharp(logoBytes).resize({width:53}).png().toBuffer();
const mask=svg(`<svg xmlns="http://www.w3.org/2000/svg" width="${screen.width}" height="${screen.height}"><rect width="100%" height="100%" rx="22" fill="white"/></svg>`);
const phone=await sharp(original).resize(screen.width,screen.height).ensureAlpha().composite([{input:mask,blend:'dest-in'}]).png().toBuffer();
const output=await sharp(background).composite([
  {input:logo,left:73,top:63},
  {input:phone,left:screen.left,top:screen.top}
]).removeAlpha().png({compressionLevel:9,adaptiveFiltering:true}).toBuffer();
const meta=await sharp(output).metadata();
assert.deepEqual([meta.width,meta.height],[width,height]);
assert.equal(hash(await readFile(join(root,screenshot))),pin.sha256,'Source remains unchanged');
const asset='assets/social/kova.png';
await writeFile(join(root,asset),output);
const reportDir=native?evidence.replace(/\/provenance\.json$/,''):'qa/artifacts/visual-audit-2026-12-01';
await mkdir(join(root,reportDir),{recursive:true});
const report={result:'PASS_CODE_NATIVE_COMPOSITE',asset,width,height,bytes:output.length,sha256:hash(output),sourceScreenshot:screenshot,sourceSha256:pin.sha256,sourceDate:pin.capturedAt,sourceEvidence:evidence,sourceAppPixelsUnchanged:true,composition:'Aspect-preserving resized screenshot, with only outer device-corner mask; real vector logo; local text and vector decoration',palette:colors,published:false};
await writeFile(join(root,reportDir,'social-preview.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));
