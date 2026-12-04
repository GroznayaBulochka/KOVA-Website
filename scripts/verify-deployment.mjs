// Read-only HTTP verification against the manifest from the exact uploaded artifact.
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {sha256} from './asset-versioning.mjs';

// Cloudflare's enforced HTTP policy, not the repository _headers file, decides
// whether the iframe can run. Both narrowly allowed inline playback and a
// strict, owner-retained fallback policy are safe; no broadening is accepted.
const requiredCsp={
 'default-src':["'self'"],
 'script-src':["'self'"],
 'style-src':["'self'","'unsafe-inline'"],
 'img-src':["'self'",'data:'],
 'connect-src':["'self'"],
 'object-src':["'none'"],
 'base-uri':["'none'"],
 'frame-ancestors':["'none'"],
 'form-action':["'none'"]
};
export function publicFramePolicy(value){
 if(!value?.trim())return null;
 const allowed='https://www.youtube-nocookie.com';let permitsEmbed=true;
 for(const rawPolicy of value.split(',')){
  const directives=new Map();
  for(const entry of rawPolicy.split(';').map(d=>d.trim()).filter(Boolean)){
   const [key,...values]=entry.split(/\s+/);
   if(directives.has(key)||(!Object.hasOwn(requiredCsp,key)&&key!=='frame-src'))return null;
   directives.set(key,values);
  }
  for(const [key,expected] of Object.entries(requiredCsp)){
   const selected=directives.get(key);
   if(!selected||selected.length!==expected.length||expected.some(token=>!selected.includes(token)))return null;
  }
  const frame=directives.get('frame-src');
  if(frame&&(frame.length!==1||![allowed,"'self'","'none'"].includes(frame[0])))return null;
  permitsEmbed=permitsEmbed&&frame?.[0]===allowed;
 }
 return permitsEmbed?'EMBED_ALLOWED':'BLOCKED_FALLBACK';
}
const blocksIndex=value=>/(?:^|[,:\s])(?:noindex|none)(?=$|[,\s])/i.test(value||'');
const revalidates=value=>/(?:^|[,\s])(?:no-cache|no-store|max-age=0)(?=$|[,\s])/i.test(value||'');

export async function verifyDeployment(origin,expected,{request=fetch,pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))}={}) {
 const base=new URL(origin);
 if(!['http:','https:'].includes(base.protocol)||base.username||base.password||base.pathname!=='/'||base.search||base.hash)throw Error('Use a plain HTTP(S) origin');
 const report={origin:base.origin,expectedVersion:expected.version,mode:expected.mode,checkedAt:new Date().toISOString(),checks:[],failures:[],warnings:[],videoFrameModes:{EMBED_ALLOWED:0,BLOCKED_FALLBACK:0}};
 async function inspect(path,pin,versioned=false){
  const url=new URL(path,base);if(versioned)url.searchParams.set('v',expected.version);
  try{
   let response,attempt;
   // A transient CDN 503 must not turn a completed deployment into a failure.
   // Persistent errors and any content mismatch still fail the strict hash check.
   for(attempt=1;attempt<=3;attempt++){
    response=await request(url,{headers:{'Cache-Control':'no-cache','User-Agent':'KOVA-deployment-check/1.0'},signal:AbortSignal.timeout(20000)});
    // The deploy API can finish before the new manifest reaches this edge.
    if(path==='build-manifest.json'&&response.ok&&attempt<3&&sha256(Buffer.from(await response.clone().arrayBuffer()))!==pin.sha256){
     await response.arrayBuffer();await pause(attempt*10000);continue;
    }
    if(![429,500,502,503,504].includes(response.status)||attempt===3)break;
    await response.arrayBuffer();await pause(attempt*1000);
   }
   const bytes=Buffer.from(await response.arrayBuffer());
   const row={path,url:String(url),status:response.status,attempts:attempt,sha256:sha256(bytes),cacheControl:response.headers.get('cache-control'),etag:response.headers.get('etag'),age:response.headers.get('age'),httpRobots:response.headers.get('x-robots-tag')};
   report.checks.push(row);
   const validStatus=response.ok||(path.startsWith('404')&&response.status===404);
   const fail=reason=>report.failures.push({path,status:row.status,reason});
   if(response.url&&new URL(response.url).origin!==base.origin)fail('Unexpected redirect away from the verified origin');
   if(response.headers.get('cf-mitigated')?.toLowerCase()==='challenge')fail('CDN browser challenge is blocking this resource');
   if(validStatus&&path.startsWith('legal/')&&!blocksIndex(row.httpRobots))fail('Raw legal draft is missing its HTTP noindex policy');
   // Cloudflare consumes the two email_off directives around <body>. Rebuild
   // only those exact bytes and require the original artifact hash, including
   // all link targets, email addresses and script content.
   if(row.sha256!==pin.sha256&&(path==='/'||path.endsWith('.html'))){
    const html=bytes.toString('utf8');
    if(!html.includes('<!--email_off-->')&&!html.includes('<!--/email_off-->')){
     const marked=html.replace(/(<body\b[^>]*>)/,'$1<!--email_off-->').replace('</body>','<!--/email_off--></body>');
     if(marked!==html&&sha256(Buffer.from(marked))===pin.sha256)row.emailDirectivesConsumed=true;
    }
   }
   if(!validStatus||(row.sha256!==pin.sha256&&!row.emailDirectivesConsumed))fail(validStatus?'Content differs from the prepared artifact':'HTTP error');
   const isHtml=path==='/'||path.endsWith('.html');
   if(validStatus&&(isHtml||['build-manifest.json','robots.txt','sitemap.xml'].includes(path))&&!revalidates(row.cacheControl))
    report.warnings.push({path,reason:'HTML or release metadata may stay cached; configure revalidation on the actual host/CDN',cacheControl:row.cacheControl});
   if(validStatus&&isHtml){
    const html=bytes.toString('utf8');
    // The pinned bytes include the correct per-language metadata. Ensure the
    // actual edge response doesn't override it with a site-wide indexing block.
    const robots=/<meta name="robots" content="([^"]+)"/.exec(html)?.[1];
    if(robots&&!blocksIndex(robots)&&blocksIndex(row.httpRobots))fail('HTTP X-Robots-Tag blocks an indexable localized page');
    const mode=publicFramePolicy(response.headers.get('content-security-policy'));
    if(!mode)fail('Live Content-Security-Policy does not preserve the approved same-origin restrictions');
    if(response.headers.get('x-content-type-options')?.toLowerCase()!=='nosniff')fail('Live X-Content-Type-Options must be nosniff');
    if(response.headers.get('x-frame-options')?.toUpperCase()!=='DENY')fail('Live X-Frame-Options must be DENY');
    if(response.headers.get('referrer-policy')!=='strict-origin-when-cross-origin')fail('Live Referrer-Policy is not the reviewed strict policy');
    const permissions=response.headers.get('permissions-policy')?.split(',').map(p=>p.trim())||[];
    if(permissions.length!==3||!['camera=()','microphone=()','geolocation=()'].every(p=>permissions.includes(p)))fail('Live Permissions-Policy must deny camera, microphone and geolocation use');
    if(/\bdata-video-preview\b/.test(html)){
     row.videoFramePolicy=mode||'INVALID';
     if(mode){
      report.videoFrameModes[mode]++;
      if(mode==='BLOCKED_FALLBACK'){
       const direct=[...html.matchAll(/<a\b[^>]*>/g)].some(([link])=>/\bdata-video-watch(?=[\s>])/.test(link)&&link.includes('href="https://www.youtube.com/watch?v=kSQAEnmcP94"'));
       if(!direct||!html.includes('data-video-unavailable'))fail('Blocked inline video requires the explicit localized fallback notice and direct YouTube watch link');
       report.warnings.push({path,reason:'Hosting retains a strict no-external-frame CSP; the site must show the manual YouTube link instead of inline playback'});
      }
     }
    }
   }
   return bytes;
  }catch(error){report.failures.push({path,reason:String(error.message)});return null;}
 }
 const manifestBytes=Buffer.from(JSON.stringify(expected,null,2)+'\n');
 await inspect('build-manifest.json',{sha256:sha256(manifestBytes)});
 // A missing/stale manifest already proves the requested build is not visible.
 if(!report.failures.length){
  const files=expected.files.filter(p=>!['CNAME','_headers'].includes(p.path));
  for(let i=0;i<files.length;i+=6)await Promise.all(files.slice(i,i+6).map(pin=>inspect(pin.path,pin,!/\.(?:html|txt|xml)$/.test(pin.path))));
  const index=files.find(p=>p.path==='index.html');if(index)await inspect('/',index);
  // HEAD only: verify unpublished paths and missing pages without retrieving
  // content even if the host were accidentally publishing private files.
  const denied=['workspace.html','workspace.js','workspace-access.js','.git/config','qa/public-contract-check.mjs','scripts/build-site.mjs','kova-deployment-unknown-page.html'];
  if(!expected.files.some(pin=>pin.path==='translations.js'))denied.push('translations.js');
  await Promise.all(denied.map(async path=>{
   const url=new URL(path,base);
   try{
    const response=await request(url,{method:'HEAD',headers:{'Cache-Control':'no-cache','User-Agent':'KOVA-deployment-check/1.0'},signal:AbortSignal.timeout(20000),redirect:'manual'});
    report.checks.push({path,url:String(url),status:response.status,probe:'NOT_PUBLIC'});
    if(response.status!==404)report.failures.push({path,status:response.status,reason:'Unpublished or unknown path must return HTTP 404'});
   }catch(error){report.failures.push({path,reason:String(error.message)});}
  }));
 }
 report.result=report.failures.length?'FAIL':'PASS';return report;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const arg=name=>{const i=process.argv.indexOf(name);return i<0?undefined:process.argv[i+1];};
 const origin=arg('--origin');if(!origin)throw Error('Required: --origin https://kovacompass.app');
 const expected=JSON.parse(await readFile(arg('--manifest')||'dist/build-manifest.json','utf8'));
 if(process.argv.includes('--require-release')&&expected.mode!=='release')throw Error('Production verification requires the release artifact');
 const report=await verifyDeployment(origin,expected);
 if(arg('--report'))await writeFile(arg('--report'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({result:report.result,origin:report.origin,version:expected.version,checked:report.checks.length,failures:report.failures,warnings:report.warnings.length,videoFrameModes:report.videoFrameModes}));
 process.exitCode=report.result==='PASS'?0:1;
}
