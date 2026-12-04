// Fresh headless browser, production artifact and CSP. Fulfill the requested
// YouTube document with a local fixture; never send a real third-party request.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';
import {browserSession,delay} from './browser-session.mjs';

const origin='https://kovacompass.app';
const videoId='kSQAEnmcP94';
const watch='https://www.youtube.com/watch?v='+videoId;
const embedOrigin='https://www.youtube-nocookie.com';
const embedPath='/embed/'+videoId;
const read=name=>readFile(new URL('../'+name,import.meta.url));
const csp=(await read('dist/_headers')).toString().match(/Content-Security-Policy: (.+)/)?.[1];
assert.ok(csp,'Public CSP must be available');
assert.equal(csp.match(/(?:^|;\s*)frame-src ([^;]+)/)?.[1],embedOrigin,'Allow exactly the privacy-enhanced player origin in frame-src');
assert.match(csp,/script-src 'self';/);
assert.match(csp,/connect-src 'self';/);
assert.match(csp,/img-src 'self' data:;/);

const dictionaries=JSON.parse((await read('landing.js')).toString().match(/const dictionaries = (\{[\s\S]*?\n\});/)?.[1]);
const translations={pl:dictionaries.pl,en:dictionaries.en,ar:JSON.parse(await read('locales/ar.json')).home};
const browser=await browserSession();
const intercepted=[],probes=[],unexpected=[],errors=[];
const oldCsp=csp.replace(/frame-src\s+[^;]+;\s*/,'');
let servedCsp=csp,headCsp=csp,headStatus=200,caseQuery='';
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.xml':'application/xml','.webmanifest':'application/manifest+json','.md':'text/plain; charset=utf-8','.txt':'text/plain; charset=utf-8'};
try {
  // Serve files directly from dist with the generated production CSP. This
  // catches actual iframe blocking and is independent of the preview server.
  browser.on(async message=>{
    if(message.method==='Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description??message.params.exceptionDetails.text);
    if(message.method!=='Fetch.requestPaused')return;
    const {requestId,request}=message.params;
    const u=new URL(request.url);
    const reply=(bytes,contentType,headers=[],status=200)=>browser.send('Fetch.fulfillRequest',{requestId,responseCode:status,responseHeaders:[{name:'Content-Type',value:contentType},{name:'Cache-Control',value:'no-store'},...headers],body:Buffer.from(bytes).toString('base64')});
    try {
      if(u.origin===origin){
        const path=u.pathname==='/'?'index.html':decodeURIComponent(u.pathname.slice(1));
        assert.ok(!path.includes('..')&&!path.includes('\\')&&/^[a-z0-9_./-]+$/i.test(path),'Bounded public path');
        if(request.method==='HEAD'){
          probes.push(u.href);
          await reply('','text/html; charset=utf-8',headCsp?[{name:'Content-Security-Policy',value:headCsp}]:[],headStatus);
          return;
        }
        const bytes=await read('dist/'+path);
        await reply(bytes,types[extname(path)]??'application/octet-stream',[{name:'Content-Security-Policy',value:servedCsp},{name:'Referrer-Policy',value:'strict-origin-when-cross-origin'}]);
      }else if(u.origin===embedOrigin&&u.pathname===embedPath){
        await reply('<!doctype html><html lang="en"><title>Mock video transport</title><p>Video player document fixture</p></html>','text/html; charset=utf-8');
        intercepted.push(u.href);
      }else{
        unexpected.push(u.href);
        await browser.send('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'});
      }
    }catch(error){
      // Rapidly closing a preview or scrolling past lazy media may cancel a
      // paused document/image request before CDP can fulfill it. No network
      // transfer occurred; the interception ID has already been retired.
      if(String(error).includes('Invalid InterceptionId'))return;
      if(!u.pathname.endsWith('/favicon.ico'))errors.push(String(error));
      try{await browser.send('Fetch.fulfillRequest',{requestId,responseCode:404});}catch(replyError){if(!String(replyError).includes('Invalid InterceptionId'))errors.push(String(replyError));}
    }
  });
  await browser.send('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]});
  const evaluate=browser.evaluate;
  const section='document.querySelector("#video-demo [data-video-preview]")';
  const route=(lang,anchor='video-demo')=>origin+(lang==='pl'?'/':'/index-'+lang+'.html')+'?lang='+lang+caseQuery+'#'+anchor;
  const activate=async()=>{
    // Include text and native keycode so Chromium executes the default
    // activation of a focused button, not only dispatching a synthetic event.
    await browser.send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',text:'\r',unmodifiedText:'\r',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13});
    await browser.send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13});
  };
  const visit=async(lang,scripts=true,mode='embed',anchor='video-demo')=>{
    await browser.send('Page.navigate',{url:route(lang,anchor)});
    await browser.until(`location.href===${JSON.stringify(route(lang,anchor))} && document.readyState==='complete' && document.documentElement.lang===${JSON.stringify(lang)} && Boolean(${section}) ${scripts?' && Boolean(window.KOVA_ANALYTICS)':''}`);
    if(scripts)await browser.until(`${section}.dataset.videoMode===${JSON.stringify(mode)}`);
    await delay(150);
  };
  const before=async(lang,width,scripts=true,mode='embed')=>{
    const copy=translations[lang];
    await browser.until(`(() => {const poster=${section}.querySelector('[data-video-poster]');return poster?.complete&&poster.naturalWidth>0;})()`);
    const status=await evaluate(`(() => {
      const section=document.querySelector('#video-demo'), preview=${section}, viewport=preview.querySelector('[data-video-viewport]'), play=preview.querySelector('[data-youtube-play]'), watch=preview.querySelector('[data-video-watch]'), stop=preview.querySelector('[data-youtube-stop]'),poster=preview.querySelector('[data-video-poster]'),privacy=preview.querySelector('[data-i18n=videoPrivacy]'),notice=preview.querySelector('[data-video-unavailable]');
      const visible=e=>e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
      const watchRect=watch.getBoundingClientRect(),posterRect=viewport.getBoundingClientRect(),noticeRect=notice.getBoundingClientRect();
      const r=preview.getBoundingClientRect(),width=document.documentElement.clientWidth;return {
        iframes:section.querySelectorAll('iframe').length,
        preconnect:[...document.querySelectorAll('link[rel=preconnect], link[rel=dns-prefetch], link[rel=prefetch], link[rel=preload]')].map(e=>e.href).filter(h=>/^https?:/.test(h)&&!h.startsWith(location.origin)),
        play:play&&[play.tagName,play.innerText.trim(),visible(play),play.offsetHeight,play.offsetWidth,document.getElementById(play.getAttribute('aria-describedby'))?.getAttribute('data-i18n')],
        watch:watch&&[watch.href,watch.innerText.trim(),visible(watch)],
        watchPlacement:{inPoster:viewport.contains(watch),inActions:!!watch.closest('.video-actions'),fitsPoster:watchRect.left>=posterRect.left-1&&watchRect.right<=posterRect.right+1&&watchRect.top>=posterRect.top-1&&watchRect.bottom<=posterRect.bottom+1,fitsScreen:watchRect.left>=-1&&watchRect.right<=width+1&&watchRect.top>=-1&&watchRect.bottom<=innerHeight+1,noticeBefore:noticeRect.top<=watchRect.top,width:watchRect.width,height:watchRect.height,target:watch.target,rel:watch.rel,description:document.getElementById(watch.getAttribute('aria-describedby'))?.getAttribute('data-i18n')??null,rect:[watchRect.left,watchRect.top,watchRect.right,watchRect.bottom]},
        stop:stop&&[stop.innerText.trim(),visible(stop)],
        poster:poster&&[poster.complete,poster.naturalWidth,new URL(poster.src).origin],
        privacy:privacy&&[privacy.innerText.trim(),visible(privacy)],
        notice:notice&&[notice.innerText.trim(),visible(notice)],
        mode:preview.dataset.videoMode,
        videoTitle:document.querySelector('#video-demo [data-i18n=videoTitle]')?.innerText.trim(),
        videoCopy:document.querySelector('#video-demo [data-i18n=videoCopy]')?.innerText.trim(),
        legacy:document.querySelector('#screens')?.querySelectorAll('[data-phone-preview],#all-screens').length,
        heroLink:document.querySelector('#top [data-i18n=watchVideo]')?.closest('a')?.getAttribute('href'),
        noOverflow:document.documentElement.scrollWidth<=width+1&&r.left>=-1&&r.right<=width+1&&r.width>0,
        overflowing:[...document.querySelectorAll('body *')].map(e=>[e,e.getBoundingClientRect()]).filter(([e,r])=>r.right>width+1&&r.width&&getComputedStyle(e).position!=='fixed').slice(0,8).map(([e,r])=>[e.tagName,e.className?.baseVal??e.className,Math.round(r.right)]),
        lang:document.documentElement.lang, width,innerWidth,
        analyticsPaused:!window.KOVA_ANALYTICS||!window.KOVA_ANALYTICS.isEnabled()
      };})()`);
    assert.equal(status.lang,lang);
    // Desktop scrollbars consume part of the layout viewport; mobile must
    // retain the requested width exactly (rather than zooming to overflow).
    if(width<=600)assert.equal(status.width,width);else assert.ok(status.width<=width&&status.width>=width-20);
    assert.equal(status.iframes,0,lang+': no iframe initially');
    assert.equal(status.legacy,2,lang+': existing interactive and static phone presentation preserved');
    assert.equal(status.heroLink,'#video-demo',lang+': main presentation link scrolls to the video');
    assert.deepEqual(status.preconnect,[],lang+': no external resource hints');
    assert.equal(status.analyticsPaused,true,lang+': analytics remains disabled');
    assert.equal(status.noOverflow,true,lang+': player placeholder fits ('+JSON.stringify(status.overflowing)+')');
    assert.equal(status.videoTitle,copy.videoTitle);
    assert.equal(status.videoCopy,copy.videoCopy);
    assert.equal(status.privacy[0],copy.videoPrivacy);
    assert.equal(status.notice[0],copy.videoUnavailable);
    assert.deepEqual(status.watch,[watch,copy.videoWatch,true],lang+': external fallback remains visible');
    assert.equal(status.watchPlacement.target,'_blank');
    assert.ok(status.watchPlacement.rel.split(/\s+/).includes('noopener')&&status.watchPlacement.rel.split(/\s+/).includes('noreferrer'));
    assert.deepEqual(status.stop,[copy.videoStop,false],lang+': no inactive player stop shown');
    assert.ok(status.poster[0]&&status.poster[1]>0&&status.poster[2]===origin,lang+': locally hosted poster decodes');
    if(scripts)assert.equal(status.mode,mode);
    if(scripts&&mode==='embed'){
      assert.equal(status.play[0],'BUTTON');
      assert.equal(status.play[1],copy.videoPlay);
      assert.equal(status.play[2],true);
      assert.ok(status.play[3]>=44&&status.play[4]>=44,lang+': accessible play target');
      assert.equal(status.play[5],'videoPrivacy',lang+': accessible play action discloses external resource');
      assert.equal(status.privacy[1],true);assert.equal(status.notice[1],false);
      assert.equal(status.watchPlacement.inPoster,false,lang+': embed action does not compete with play overlay');
      assert.equal(status.watchPlacement.inActions,true,lang+': direct external alternative remains in player actions');
      assert.equal(status.watchPlacement.description,null,lang+': no hidden fallback description in embed mode');
    }else{
      assert.equal(status.play[2],false,lang+': unavailable player control stays hidden');
      assert.equal(status.privacy[1],false);assert.equal(status.notice[1],true);
      assert.ok(status.watchPlacement.inPoster&&!status.watchPlacement.inActions&&status.watchPlacement.fitsPoster,lang+': fallback CTA is centered within the local poster, not below it');
      assert.ok(status.watchPlacement.fitsScreen,lang+': fallback CTA is immediately reachable after following #video-demo: '+JSON.stringify(status.watchPlacement.rect));
      assert.equal(status.watchPlacement.noticeBefore,true,lang+': availability information comes before the fallback action');
      assert.equal(status.watchPlacement.description,'videoUnavailable',lang+': fallback link is associated with its availability notice');
      assert.ok(status.watchPlacement.width>=44&&status.watchPlacement.height>=44,lang+': clear touch target');
    }
    return status;
  };
  const passed=[];
  // Three representative locales, both desktop and mobile, including RTL.
  for(const lang of ['pl','en','ar'])for(const width of [1440,360,320]){
    caseQuery='&qa=allowed-'+lang+'-'+width;
    await browser.send('Emulation.setDeviceMetricsOverride',{width,height:width<=600?800:1000,deviceScaleFactor:1,mobile:width<=600});
    const baseline=intercepted.length;
    await visit(lang);
    await before(lang,width);
    assert.equal(intercepted.length,baseline,lang+': no YouTube document request before active choice');
    assert.deepEqual(unexpected,[],lang+': no unintended third-party request');
    // The main hero button jumps to this section; internal navigation is safe.
    await evaluate(`history.replaceState(null,'',${JSON.stringify(route(lang,'top'))});document.querySelector('#top [data-i18n=watchVideo]').closest('a').click()`);
    await browser.until(`location.href===${JSON.stringify(route(lang))}`);
    await browser.until(`document.querySelector('#video-demo').getBoundingClientRect().top < innerHeight`);
    await evaluate(`${section}.querySelector('[data-youtube-play]').focus()`);
    assert.equal(await evaluate(`document.activeElement===${section}.querySelector('[data-youtube-play]')`),true);
    // Native keyboard activation, without programmatic click/navigation.
    await activate();
    await browser.until(`Boolean(${section}.querySelector('iframe')) && ${section}.querySelector('iframe').src.includes(${JSON.stringify(videoId)})`);
    for(let i=0;i<100&&intercepted.length===baseline;i++)await delay(30);
    assert.equal(intercepted.length,baseline+1,lang+': production CSP permits exactly one player document request after activation');
    const result=await evaluate(`(() => {const preview=${section}, f=preview.querySelector('iframe'), r=f.getBoundingClientRect(), watch=preview.querySelector('[data-video-watch]'), stop=preview.querySelector('[data-youtube-stop]'),width=document.documentElement.clientWidth;return {
      count:preview.querySelectorAll('iframe').length,
      src:f.src, title:f.title, fullscreen:f.hasAttribute('allowfullscreen')||f.allow.split(';').some(value=>value.trim()==='fullscreen'),
      fits:r.width>0&&r.height>0&&r.left>=-1&&r.right<=width+1&&document.documentElement.scrollWidth<=width+1,
      page:location.href, watch:watch.href, watchInActions:!!watch.closest('.video-actions'), stop:[stop.innerText.trim(),stop.getClientRects().length>0]
    };})()`);
    assert.equal(result.count,1);
    assert.equal(result.page,route(lang),lang+': no top-level navigation');
    assert.equal(result.title,translations[lang].videoFrameTitle);
    assert.ok(result.fullscreen,lang+': fullscreen supported');
    assert.ok(result.fits,lang+': iframe fits viewport');
    assert.equal(result.watch,watch);
    assert.equal(result.watchInActions,true,lang+': direct YouTube alternative remains accessible during inline video');
    assert.deepEqual(result.stop,[translations[lang].videoStop,true],lang+': localized player stop accessible');
    const url=new URL(result.src);
    assert.equal(url.origin,embedOrigin);
    assert.equal(url.pathname,embedPath);
    assert.equal(url.searchParams.get('autoplay'),'1');
    assert.equal(url.searchParams.get('playsinline'),'1');
    assert.equal(result.src,intercepted.at(-1));
    await evaluate(`${section}.querySelector('[data-youtube-stop]').focus()`);
    await activate();
    await browser.until(`!${section}.querySelector('iframe') && !${section}.querySelector('[data-youtube-play]').hidden`);
    await delay(100);
    const reset=await evaluate(`(() => {const play=${section}.querySelector('[data-youtube-play]'),stop=${section}.querySelector('[data-youtube-stop]');return play.getClientRects().length>0&&document.activeElement===play&&stop.getClientRects().length===0;})()`);
    assert.equal(reset,true,lang+': stop removes external iframe and restores keyboard focus');
    assert.equal(intercepted.length,baseline+1,lang+': no automatic reload after stopping playback');
    passed.push({lang,width,keyboard:true,inline:true,privacyBeforeClick:true,stopRestoresPlay:true});
  }
  // The actual current host originally sent a restrictive default-src with
  // no frame-src. Never expose a player that the browser will prevent loading.
  for(const entry of [
    {name:'old-host-desktop',width:1440,get:oldCsp,head:oldCsp,status:200},
    {name:'old-host-mobile',width:360,get:oldCsp,head:oldCsp,status:200},
    {name:'intersecting-policies',width:360,get:csp+', '+oldCsp,head:csp+', '+oldCsp,status:200},
    {name:'failed-head',width:360,get:csp,head:null,status:405},
    {name:'missing-policy',width:360,get:csp,head:null,status:200}
  ]){
    await browser.send('Emulation.setDeviceMetricsOverride',{width:entry.width,height:entry.width>600?1000:800,deviceScaleFactor:1,mobile:entry.width<=600});
    servedCsp=entry.get;headCsp=entry.head;headStatus=entry.status;caseQuery='&qa='+entry.name;
    const baseline=intercepted.length;
    await visit('pl',true,'fallback');await before('pl',entry.width,true,'fallback');
    // Even an attempted programmatic activation cannot create a hidden iframe.
    await evaluate(`${section}.querySelector('[data-youtube-play]').click()`);await delay(100);
    assert.equal(await evaluate(`${section}.querySelectorAll('iframe').length`),0,entry.name);
    assert.equal(intercepted.length,baseline,entry.name+': no Google request');
    passed.push({lang:'pl',width:entry.width,hostPolicy:entry.name,fallback:true,noGoogle:true,overlayVisible:true});
  }
  // Prove the browser's enforcement event handles stale/disagreeing HEAD
  // headers. This should recover the poster instead of leaving a blank frame.
  servedCsp=oldCsp;headCsp=csp;headStatus=200;caseQuery='&qa=stale-head';
  const staleBaseline=intercepted.length;
  await visit('pl');await before('pl',360);
  await evaluate(`${section}.querySelector('[data-youtube-play]').focus()`);await activate();
  await browser.until(`${section}.dataset.videoMode==='fallback' && !${section}.querySelector('iframe')`);
  await before('pl',360,true,'fallback');
  assert.equal(await evaluate(`document.activeElement===${section}.querySelector('[data-video-watch]')`),true,'Failed embed transfers focus to direct watch fallback');
  assert.equal(intercepted.length,staleBaseline,'Enforced policy prevents third-party request');
  passed.push({lang:'pl',width:360,hostPolicy:'stale-head',fallback:true,noGoogle:true,violationRecovered:true});

  servedCsp=csp;headCsp=csp;headStatus=200;
  await browser.send('Emulation.setScriptExecutionDisabled',{value:true});
  await browser.send('Emulation.setDeviceMetricsOverride',{width:320,height:800,deviceScaleFactor:1,mobile:true});
  const baseline=intercepted.length;
  const probeBaseline=probes.length;
  for(const lang of ['pl','en','ar']){
    caseQuery='&qa=no-js-'+lang;
    // The disabled-script CDP mode sometimes omits initial fragment scroll;
    // use the actual hero link as a visitor would, with native pointer input.
    await visit(lang,false,'fallback','top');
    const point=await evaluate(`(() => {const a=document.querySelector('#top a[href="#video-demo"]');a.scrollIntoView({block:'center',behavior:'instant'});const r=a.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()`);
    await browser.send('Input.dispatchMouseEvent',{type:'mouseMoved',...point});
    await browser.send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...point});
    await browser.send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...point});
    await browser.until(`location.href===${JSON.stringify(route(lang))} && (()=>{const r=${section}.querySelector('[data-video-watch]').getBoundingClientRect();return r.top>=-1&&r.bottom<=innerHeight+1;})()`);
    await before(lang,320,false);
    assert.equal(intercepted.length,baseline,lang+': no-JavaScript page never loads iframe');
    passed.push({lang,width:320,noJavaScript:true,watchFallback:true});
  }
  assert.equal(probes.length,probeBaseline,'No-JavaScript pages need no host probe');
  assert.equal(probes.length,15,'Exactly one same-site HEAD per enabled page in 9 allowed + 6 restricted/mismatch visits');
  assert.deepEqual(unexpected,[],'No unexpected external traffic');
  assert.deepEqual(errors,[],'No runtime or fixture errors');
  console.log(JSON.stringify({result:'PASS',cases:passed.length,interceptedVideoDocuments:intercepted.length,sameOriginHeadProbes:probes.length,unexpectedExternal:unexpected.length,passed,scope:'Real headless browser and production/old/mismatched CSP; YouTube iframe transport mocked, no live playback or third-party requests.'}));
} finally {await browser.close();}
