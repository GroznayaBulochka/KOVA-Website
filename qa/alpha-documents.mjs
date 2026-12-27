// Pin only the public, address-free documents. Never copy app files from this check.
// Regeneration is a separate, explicit action after both repositories have been updated.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,readdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {alphaDocumentState} from '../scripts/publication-policy.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
export const revision='2026-12-23';
const pinFile=resolve(root,'qa/closed-alpha-'+revision+'-pins.json');
const contract='KOVA_PHONE_LOCAL_FREEMIUM_V1';
const readJson=async path=>JSON.parse(await readFile(path,'utf8'));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const normalize=text=>text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');

// Report filenames, never the private string or the full document on failure.
// The Polish postcode check works on the website-only CI checkout too.
export function checkPublicText(text,name,postalAddress) {
  const address=postalAddress && normalize(postalAddress);
  if((address && normalize(text).includes(address)) || /(?<![\d-])\d{2}-\d{3}(?![\d-])/.test(text))
    throw Error(name+': possible private address in public document');
  if(/OWNER_INPUT_REQUIRED|\bDRAFTS?\b|\bSZKIC\b|ЧЕРНОВИК|Pending owner confirmation|Vadyslav Konohrai/i.test(text))
    throw Error(name+': obsolete document marker or publisher');
}
function validateDocument(text,name,page,postalAddress) {
  checkPublicText(text,name,postalAddress);
  const url='https://kovacompass.app/'+page+'.html?lang=en';
  for(const token of [revision,contract,'Vladyslav Konohrai','contact@kovacompass.app','('+url+')']){
    assert.ok(text.includes(token),name+': missing public alpha document field '+token);
  }
  assert.ok(text.startsWith('# ') && (text.match(/^## /gm)||[]).length>=10,name+': document outline');
}
async function collectPins(appRoot,dist) {
  const languages=Object.keys(await readJson(resolve(root,'language-registry.json'))).sort();
  assert.equal(languages.length,27);
  const owner=appRoot && await readJson(resolve(appRoot,'docs/release/OWNER_CONFIRMED_LEGAL_FACTS.json'));
  const postalAddress=owner?.publisher?.postalAddress;
  const artifacts=[];
  for(const [kind,page] of [['privacy-policy','privacy'],['terms-of-service','terms']]){
    for(const lang of languages){
      const name=kind+'-'+lang+'.md';
      const path='legal/'+name;
      const bytes=await readFile(resolve(root,path));
      validateDocument(bytes.toString('utf8'),path,page,postalAddress);
      const sha256=digest(bytes);
      if(appRoot){
        const source=await readFile(resolve(appRoot,'docs/release/local-freemium-legal',name));
        assert.equal(digest(source),sha256,path+': sanitized app and website documents differ');
      }
      if(dist){
        const shipped=await readFile(resolve(root,'dist',path));
        assert.equal(digest(shipped),sha256,path+': published bytes differ from source');
        const html=page+(lang==='pl'?'':'-'+lang)+'.html';
        const rendered=await readFile(resolve(root,'dist',html),'utf8');
        checkPublicText(rendered,html,postalAddress);
        assert.ok(rendered.includes(revision) && rendered.includes('Vladyslav Konohrai'),html+': alpha content missing');
        // Check the static page too: the downloadable Markdown may already be newer.
        const scope=bytes.toString('utf8').split(/^## /m,1)[0].split(/\r?\n/).find(line=>line.includes('KOVA Wear'));
        assert.ok(scope && rendered.includes(scope),html+': missing or stale Wear alpha notice');
        // The translated publication rule must not carry a second, stale revision date.
        const notice=rendered.match(/<p[^>]*data-legal-review[^>]*>([^<]*)/u)?.[1]?.trim();
        assert.ok(notice && !/\p{Nd}/u.test(notice),html+': missing or dated publication notice');
        assert.ok(rendered.includes('<time datetime="'+revision+'">'+revision+'</time>'),html+': wrong displayed revision');
      }
      artifacts.push({path,sha256});
    }
  }
  const names=artifacts.map(pin=>pin.path.slice('legal/'.length)).sort();
  for(const dir of dist ? ['legal','dist/legal'] : ['legal']){
    assert.deepEqual((await readdir(resolve(root,dir))).sort(),names,dir+': unexpected public document set');
  }
  return {contract,scope:alphaDocumentState,revision,artifacts};
}
export async function verifyAlphaDocuments({appRoot,dist=false}={}) {
  const pins=await readJson(pinFile);
  const expected=await collectPins(appRoot,dist);
  assert.deepEqual(pins,expected,'Closed-alpha documents must match the independent public pins');
  return expected.artifacts;
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const appRoot=resolve(root,'../KOVA-App');
  if(process.argv.length===3 && process.argv[2]==='--write-pins'){
    const pins=await collectPins(appRoot,false);
    await writeFile(pinFile,JSON.stringify(pins,null,2)+'\n');
    console.log('Pinned '+pins.artifacts.length+' sanitized closed-alpha documents. No documents copied.');
  }else{
    assert.equal(process.argv.length,2,'Usage: node qa/alpha-documents.mjs [--write-pins]');
    const pins=await verifyAlphaDocuments({appRoot});
    console.log('Verified '+pins.length+' closed-alpha documents against pins and app sources.');
  }
}
