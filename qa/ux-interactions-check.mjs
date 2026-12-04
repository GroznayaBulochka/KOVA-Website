// Isolated controller behavior: no browser, network or filesystem writes.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const read=name=>readFile(new URL('../'+name,import.meta.url),'utf8');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function deferred(){let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};}
function element(){
  const selectors=new Map(),attrs=new Map(),classes=new Set(),handlers=new Map();
  return {dataset:{},style:{},children:[],textContent:'',hidden:false,disabled:false,focused:0,
    setAttribute:(key,value)=>attrs.set(key,value),getAttribute:key=>attrs.get(key),hasAttribute:key=>attrs.has(key),removeAttribute:key=>attrs.delete(key),
    classList:{contains:key=>classes.has(key),remove:key=>classes.delete(key),toggle(key,force=!classes.has(key)){force?classes.add(key):classes.delete(key);return force;}},
    addEventListener:(key,handler)=>handlers.set(key,handler),removeEventListener:key=>handlers.delete(key),fire(key,event={}){return handlers.get(key)?.(event);},
    querySelector(selector){if(!selectors.has(selector))selectors.set(selector,element());return selectors.get(selector);},
    append(...nodes){this.children.push(...nodes);},replaceChildren(...nodes){this.children=nodes;},focus(){this.focused++;},
    getBoundingClientRect:()=>({top:120,bottom:600}),scrollIntoView(){},contains:()=>true};
}
function keyEvent(key){return {key,prevented:false,stopped:false,preventDefault(){this.prevented=true;},stopPropagation(){this.stopped=true;}};}

// Phone selection, nested views, failure and superseded requests.
{
  const host=element(),gallery=element(),stage=host.querySelector('.phone-display');
  const pending=[],listeners=new Map();let captureMode='dark';
  const names=['home','accounts','transactions','budgets','recurring','reports','calendar','notes'];
  const slides=names.map(id=>({title:{en:id},caption:{en:id},image:`assets/screenshots/test-${id}.png`}));
  const copy={featureWork:'work',featureWorkCopy:'work',featureGoalsCopy:'goals',previous:'Back',galleryHint:'Explore',tourChapters:'Screens'};
  const window={KOVA_PREVIEW_CONTENT:()=>({language:'en',copy,slides,demo:'Test only',error:'Image failed'}),KOVA_LANGUAGES:{rtl:new Set()},KOVA_PHONE_DATA:{ui:{en:{more:'More',more_subtitle:'Screens',detail:'Detail'}},screens:[{id:'detail',titleKey:'detail',image:'assets/screenshots/test-detail.png',icon:'file',catalog:false,hotspots:[{target:'back',bounds:[0,0,100,100]}]}],overrides:{more:{image:'assets/screenshots/test-more.png',hotspots:[{target:'transactions',bounds:[0,0,100,100]}]},transactions:{hotspots:[{target:'detail',bounds:[0,0,100,100]}]}}},addEventListener(){},removeEventListener(){}};
  window.KOVA_CAPTURES={theme:()=>captureMode,url:path=>path.replace('test-','test-'+captureMode+'-')};
  window.addEventListener=(name,fn)=>listeners.set(name,fn);
  window.KOVA_PHONE_DATA.overrides.more.lightHotspots=[{target:'accounts',bounds:[108,240,100,100]}];
  const context={window,document:{querySelector:()=>host,getElementById:()=>gallery,createElement:()=>element()},URL,location:new URL('https://example.test/'),innerHeight:900,matchMedia:()=>({matches:false}),performance:{getEntriesByType:()=>[]},requestAnimationFrame:fn=>fn(),Image:class{decode(){return pending.shift()?.promise||Promise.resolve();}}};
  vm.runInNewContext(await read('phone-preview.js'),context);await tick();
  const back=host.querySelector('[data-phone-shortcut="back"]'),more=host.querySelector('[data-phone-shortcut="more"]'),home=host.querySelector('[data-phone-shortcut="home"]');
  const catalog=host.querySelector('.phone-catalog-list'),hotspots=host.querySelector('.phone-hotspots'),status=host.querySelector('.phone-preview-status');
  const current=()=>host.dataset.phoneScreen;
  assert.equal(current(),'home');assert.equal(back.disabled,true);assert.equal(gallery.hidden,true);assert.match(host.innerHTML,/role="group"/);
  const rootEscape=keyEvent('Escape');host.fire('keydown',rootEscape);assert.equal(rootEscape.prevented,false);
  await more.fire('click');assert.equal(current(),'more');assert.ok(!catalog.children.some(button=>button.dataset.phoneScreen==='detail'));assert.equal(host.querySelector('.phone-screen-menu').hidden,true);assert.equal(host.querySelector('[data-phone-image]').hidden,false);
  await hotspots.children.find(button=>button.dataset.phoneTarget==='transactions').fire('click');assert.equal(current(),'transactions');
  const arrow=keyEvent('ArrowRight');host.fire('keydown',arrow);await tick();assert.equal(arrow.prevented,false);assert.equal(current(),'transactions');
  await hotspots.children.find(button=>button.dataset.phoneTarget==='detail').fire('click');assert.equal(current(),'detail');
  const childEscape=keyEvent('Escape');host.fire('keydown',childEscape);await tick();assert.equal(childEscape.prevented,true);assert.equal(childEscape.stopped,true);assert.equal(current(),'transactions');
  await back.fire('click');assert.equal(current(),'more');await back.fire('click');assert.equal(current(),'home');assert.equal(back.disabled,true);
  await more.fire('click');await catalog.children.find(button=>button.dataset.phoneScreen==='accounts').fire('click');
  assert.equal(await window.KOVA_PHONE_PREVIEW.open(),true);assert.equal(current(),'home');assert.equal(back.disabled,true);assert.ok(stage.focused>0);
  // A missed image must not change either the view or its Back state.
  await more.fire('click');const failed=deferred();pending.push(failed);
  const attempt=catalog.children.find(button=>button.dataset.phoneScreen==='accounts').fire('click');failed.reject(new Error('offline'));await attempt;
  assert.equal(current(),'more');assert.equal(status.textContent,'Image failed');assert.equal(back.disabled,false);
  // A stale request cannot pop the history or mutate the visible screen.
  const delayed=deferred();pending.push(delayed);const old=back.fire('click');
  await home.fire('click');delayed.resolve();await old;assert.equal(current(),'home');
  await back.fire('click');assert.equal(current(),'more');
  await back.fire('click');assert.equal(current(),'home');assert.equal(back.disabled,true);
  // A palette switch during a navigation commits only the latest palette, once,
  // with the intended destination/history and that capture's own native bounds.
  const slow=deferred();pending.push(slow);const navigation=more.fire('click');
  captureMode='light';listeners.get('kova:capture-theme')();await tick();
  slow.resolve();await navigation;
  assert.equal(current(),'more');assert.match(host.querySelector('[data-phone-image]').src,/test-light-more-720\.webp$/);
  assert.match(host.querySelector('[data-phone-original]').href,/test-light-more\.png$/);
  assert.equal(hotspots.children[0].dataset.phoneTarget,'accounts');assert.equal(hotspots.children[0].style.left,'10%');
  captureMode='dark';listeners.get('kova:capture-theme')();await tick();
  assert.equal(hotspots.children[0].dataset.phoneTarget,'transactions');
  await back.fire('click');assert.equal(current(),'home');assert.equal(back.disabled,true);
}

// Mobile menu uses native fragment navigation while setting visible focus.
{
  const source=await read('site-shell.js'),fragment=source.slice(source.indexOf('  const nav=header.querySelector'),source.indexOf('  header.dataset.menuReady'));
  const header=element(),nav=header.querySelector('.public-nav'),toggle=header.querySelector('.public-menu'),first=nav.querySelector('a'),section=element(),heading=section.querySelector('h1,h2,h3');
  section.matches=()=>false;header.querySelectorAll=()=>[];
  let scheduled;
  const doc=element();doc.getElementById=id=>id==='features'?section:null;
  vm.runInNewContext(fragment,{header,document:doc,URL,location:new URL('https://example.test/?lang=en'),matchMedia:()=>({addEventListener(){}}),requestAnimationFrame:fn=>{scheduled=fn;}});
  toggle.fire('click');assert.equal(first.focused,1);assert.equal(toggle.getAttribute('aria-expanded'),'true');
  nav.fire('click',{target:{closest:()=>({href:'#features'})},button:0});assert.equal(nav.classList.contains('open'),false);assert.equal(toggle.getAttribute('aria-expanded'),'false');
  assert.equal(heading.getAttribute('tabindex'),'-1');assert.equal(heading.focused,0);scheduled();assert.equal(heading.focused,1);
  toggle.fire('click');const escape=keyEvent('Escape');doc.fire('keydown',escape);assert.equal(escape.prevented,true);assert.equal(toggle.focused,1);
  toggle.fire('click');scheduled=null;nav.fire('click',{target:{closest:()=>({href:'status.html?lang=en'})},button:0});assert.equal(scheduled,null);
}

// Locale retry removes a stale error; old requests cannot clear a newer busy state.
{
  const requests=new Map(),doc=element(),select=element();let note=null,change;
  const main={prepend(node){note=node;node.remove=()=>{note=null;};}};
  doc.documentElement={lang:'en'};doc.querySelector=selector=>selector==='main'?main:selector==='[data-locale-error]'?note:null;
  doc.getElementById=()=>({textContent:'[]'});doc.body=element();doc.createElement=()=>element();
  doc.addEventListener=(event,listener)=>{if(event==='change')change=listener;};
  select.value='en';select.matches=()=>true;
  const dispatch=()=>{let stopped=false;const result=change({target:select,stopImmediatePropagation(){stopped=true;}});if(!stopped)doc.documentElement.lang=select.value;return result;};
  select.dispatchEvent=dispatch;
  const window={KOVA_LANGUAGES:{initial:()=> 'en'},dispatchEvent(){}};
  const valid={ok:true,json:async()=>({home:{},shell:{},projects:{},consent:{},legal:{error:'Try again'}})};
  const fetch=path=>{const wait=deferred();requests.set(path,wait);return wait.promise;};
  vm.runInNewContext(await read('runtime-bootstrap.js'),{window,document:doc,fetch,URL,location:new URL('https://example.test/'),Event:class{},CustomEvent:class{}});await tick();
  select.value='de';const fail=dispatch();requests.get('locales/de.json').reject(Error('offline'));await fail;assert.ok(note);assert.equal(select.value,'en');assert.equal(select.hasAttribute('aria-busy'),false);
  select.value='de';const retry=dispatch();requests.get('locales/de.json').resolve(valid);await retry;assert.equal(doc.documentElement.lang,'de');assert.equal(note,null);assert.equal(select.hasAttribute('aria-busy'),false);
  select.value='fr';const first=dispatch();select.value='uk';const second=dispatch();
  requests.get('locales/fr.json').resolve(valid);await first;assert.equal(doc.documentElement.lang,'de');assert.equal(select.getAttribute('aria-busy'),'true');
  requests.get('locales/uk.json').resolve(valid);await second;assert.equal(doc.documentElement.lang,'uk');assert.equal(select.hasAttribute('aria-busy'),false);
}
console.log(JSON.stringify({result:'PASS',scenarios:['phone native nested navigation, root and reset, failure, stale transition, inverse-theme switch during navigation with theme-specific hotspots','mobile menu destination focus and Escape','locale failure, retry and overlapping requests']}));
