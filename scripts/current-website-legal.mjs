// Product copy can still use the app resources. The October draft exporter
// is retired: it neither sanitizes private addresses nor preserves alpha text.
import {readFile,readdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('..',import.meta.url));
const decode=s=>s.replace(/^<!\[CDATA\[|\]\]>$/g,'').replaceAll('&amp;','&').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&quot;','"').replaceAll('&apos;',"'").replaceAll("\\'","'").replaceAll('\\"','"').replaceAll('\\n',' ');
// Keep both exports for legacy callers, but never let a future change in
// product approvals re-enable copying private drafts to this website.
export function websiteDraftsMayBeMirrored() {
 return false;
}
export async function currentAppProductStrings(lang) {
 const folder=lang==='en'?'values':({pnb:'values-b+pnb',yue:'values-b+yue',zh:'values-zh-rCN'}[lang]||'values-'+lang);
 const resources={};
 for(const selected of (lang==='zh'?['values-zh','values-zh-rCN']:[folder])) {
  const dir=resolve(root,'../KOVA-App/app/src/main/res',selected);
  for(const file of (await readdir(dir)).filter(n=>n.endsWith('.xml')))for(const match of (await readFile(resolve(dir,file),'utf8')).matchAll(/<string\s+name="([^"]+)"[^>]*>([\s\S]*?)<\/string>/g))resources[match[1]]=decode(match[2]);
 }
 return resources;
}
export async function websiteLegalDraft() {
 throw Error('Legacy draft export disabled. Use only separately sanitized closed-alpha documents.');
}
