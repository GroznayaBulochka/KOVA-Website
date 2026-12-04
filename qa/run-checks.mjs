import { spawnSync } from 'node:child_process';
import { readdir, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const cwd=fileURLToPath(new URL('..',import.meta.url));
// By default compare the live sibling app too, whenever available. A website
// patch can also be validated against its already-reviewed, pinned release
// contract (the same scope as CI, which checks out only this repository).
let appAvailable=!process.argv.includes('--website-only');
if(appAvailable)try{await access(new URL('../../KOVA-App/docs/release/local-freemium-legal',import.meta.url));}catch{appAvailable=false;}
const commands=[
 ['qa/static-check.mjs'],
 ['qa/localization-check.mjs'],
 ['qa/language-selection-check.mjs'],
 ['qa/theme-preference-check.mjs'],
 ['qa/public-contract-check.mjs',...(appAvailable?['../KOVA-App']:[])],
 ['qa/analysis-data-check.mjs'],
 ['qa/offline-content-check.mjs'],
 ['qa/presentation-check.mjs'],
 ['qa/phone-preview-check.mjs'],
 ['qa/video-preview-check.mjs'],
 ['qa/feature-preview-check.mjs'],
 ['qa/wear-showcase-check.mjs'],
 ['qa/product-story-check.mjs'],
 ['qa/ux-interactions-check.mjs'],
 ['qa/shared-shell-check.mjs'],
 ['qa/prelaunch-check.mjs'],
 ['qa/publication-policy-check.mjs'],
 ['qa/asset-versioning-check.mjs'],
 ['qa/analytics-contract.mjs'],
 ['qa/analytics-paused-check.mjs'],
 ['qa/seo-check.mjs'],
 ['qa/legal-links-check.mjs'],
 ['qa/workspace-access-check.mjs'],
 ['qa/workspace-preservation-check.mjs'],
 ...(await readdir(cwd)).filter(n=>n.endsWith('.js')).map(n=>['--check',n])
];
let failed=0;
for(const args of commands){
 const r=spawnSync(process.execPath,args,{cwd,encoding:'utf8'});
 console.log(JSON.stringify({command:['node',...args],exitCode:r.status,output:r.stdout.trim(),error:r.stderr.trim()}));
 if(r.status!==0)failed++;
}
console.log(JSON.stringify({checks:commands.length,failed,result:failed?'FAIL':'PASS',scope:appAvailable?'WEBSITE_AND_SIBLING_APP':'WEBSITE_ONLY'}));
process.exitCode=failed?1:0;
