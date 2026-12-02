// QA overview of exact native PNGs. Originals are never modified.
import {readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);
assert.ok(input&&output,'Usage: render-native-contact-sheet <capture-directory> <output.jpg>');
const require=createRequire(import.meta.url);
let sharp;
try{sharp=require('sharp');}catch{sharp=createRequire(join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/_kova.cjs'))('sharp');}
const result=JSON.parse(await readFile(resolve(input,'result.json'),'utf8'));
const columns=4,cellWidth=270,cellHeight=640,margin=18,shotWidth=252,shotHeight=560;
const width=columns*cellWidth+2*margin,height=Math.ceil(result.screens.length/columns)*cellHeight+2*margin;
const layers=[];
const labels=[];
for(const [i,shot] of result.screens.entries()){
  const left=margin+(i%columns)*cellWidth+9,top=margin+Math.floor(i/columns)*cellHeight;
  const png=await readFile(resolve(input,shot.file||shot.png||shot.id+'.png'));
  layers.push({input:await sharp(png).resize(shotWidth,shotHeight,{fit:'contain',background:'#0b0c09'}).png().toBuffer(),left,top:top+42});
  labels.push(`<text x="${left}" y="${top+27}" fill="#f8f4ec" font-family="Segoe UI,Arial" font-size="17" font-weight="600">${shot.id}</text>`);
}
layers.push({input:Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${labels.join('')}</svg>`),left:0,top:0});
const jpeg=await sharp({create:{width,height,channels:3,background:'#191711'}}).composite(layers).jpeg({quality:90}).toBuffer();
await writeFile(resolve(output),jpeg,{flag:'wx'});
console.log(JSON.stringify({result:'CONTACT_SHEET_RENDERED',screens:result.screens.length,width,height,sourcePixelsUnchanged:true}));
