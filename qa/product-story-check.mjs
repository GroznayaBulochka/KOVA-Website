import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {languages,file} from '../scripts/seo.mjs';
const read=name=>readFile(new URL('../'+name,import.meta.url),'utf8');
const js=await read('product-story.js'),css=await read('product-story.css');
const release=JSON.parse(await read('release-config.json'));
const native=release.presentationEvidence.endsWith('-native/provenance.json')?JSON.parse(await read(release.presentationEvidence)):null;
const storyImages=native?['add-expense','budgets','income-goal'].map(id=>native.screenshots.find(s=>s.id===id).asset.split('/').pop().replace('.png','')):['beta-nov21-add-expense','beta-nov21-budgets','beta-nov15-income'];
const source=await read('landing.js'),dictionary={window:{}};
vm.runInNewContext(source.slice(source.indexOf('  const dictionaries'),source.indexOf('  const supported'))+';this.copy=dictionaries;',dictionary);
const keys=['storyGoalTitle','storyGoalCopy','storyDemo','storyMotion','betaVersionLabel','featurePaymentSuggestions','featurePaymentSuggestionsCopy','featureAccounts','featureAccountsCopy'];
for(const lang of languages){
  const copy=dictionary.copy[lang]||JSON.parse(await read('locales/'+lang+'.json')).home;
  const html=await read('dist/'+file('index',lang));
  for(const key of keys){assert.ok(copy[key]?.trim(),lang+': '+key);assert.ok(html.includes('data-i18n="'+key+'"'),lang+': rendered key '+key);}
  assert.equal((html.match(/data-story-step=/g)||[]).length,3);
  assert.equal((html.match(/class="capture-default story-static-device product-phone"/g)||[]).length,3);
  assert.equal((html.match(/class="capture-system-dark story-static-device product-phone"/g)||[]).length,3,'No-script dark theme has a matching full-size image for every story');
  assert.equal((html.match(/<h1\b/g)||[]).length,1);
  assert.ok(html.includes('<code data-development-version>'+release.appVersionName+'</code>'),lang+': source version follows release config');
  assert.match(html,/href="#screens" data-video-open/);
  for(const image of storyImages)assert.ok(html.includes(image+'-720.webp'));
}
assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
assert.ok(!/preventDefault|wheel|touchmove|setInterval/.test(js),'Native scroll without perpetual timers');
function harness({reduced=false,wide=true}={}){
  const listeners={},media={},observers=[],frames=new Map();let sequence=0,offset=0;
  const element=()=>({attrs:{},dataset:{},style:{setProperty(){}},classList:{values:new Set(),toggle(k,on){on?this.values.add(k):this.values.delete(k);},contains(k){return this.values.has(k);}},setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];},addEventListener(k,fn){this[k]=fn;},removeEventListener(k){delete this[k];}});
  const steps=[0,1,2].map(i=>({getBoundingClientRect:()=>({top:i*760-offset,height:760,bottom:(i+1)*760-offset})})),images=steps.map(element),links=steps.map(element),visual=element(),label=element(),count=element(),toggle=element();toggle.closest=()=>label;
  const section=element();section.querySelectorAll=s=>({'[data-story-step]':steps,'[data-story-image]':images,'[data-story-link]':links}[s]);section.querySelector=s=>({'.story-visual':visual,'[data-story-motion]':toggle,'[data-story-count]':count}[s]);
  const window={scrollBy(){},addEventListener:(k,f)=>listeners[k]=f,removeEventListener:k=>delete listeners[k]};
  const document={hidden:false,documentElement:element(),querySelector:()=>section,addEventListener:window.addEventListener,removeEventListener:window.removeEventListener};
  const context={window,document,innerHeight:900,matchMedia:q=>media[q]={matches:q.includes('reduce')?reduced:wide,addEventListener(k,fn){this.listener=fn;},removeEventListener(){delete this.listener;}},IntersectionObserver:class{constructor(fn){this.callback=fn;observers.push(this);}observe(){}disconnect(){this.disconnected=true;}},ResizeObserver:class{constructor(fn){this.callback=fn;observers.push(this);}observe(){}disconnect(){this.disconnected=true;}},requestAnimationFrame:fn=>{frames.set(++sequence,fn);return sequence;},cancelAnimationFrame:id=>frames.delete(id)};
  vm.runInNewContext(js,context);
  return {section,images,links,toggle,label,visual,document,listeners,media,observers,frames,scroll(y){offset=y;listeners.scroll?.();},flush(){for(const [id,fn] of frames){frames.delete(id);fn();}},setReduced(value){const m=Object.values(media)[0];m.matches=value;m.listener();},setWide(value){const m=Object.values(media)[1];m.matches=value;m.listener();}};
}
const h=harness();assert.equal(h.section.dataset.storyActive,'0');
h.observers[0].callback([{isIntersecting:true}]);h.flush();
h.scroll(760);h.flush();assert.equal(h.section.dataset.storyActive,'1');
h.scroll(1520);h.flush();assert.equal(h.section.dataset.storyActive,'2');
h.scroll(300);h.scroll(1000);h.scroll(0);assert.equal(h.frames.size,1);h.flush();assert.equal(h.section.dataset.storyActive,'0');
assert.equal(h.images.filter(i=>i.classList.contains('is-current')).length,1);
h.setReduced(true);assert.equal(h.visual.hidden,true);assert.equal(h.toggle.disabled,true);
h.setReduced(false);h.setWide(false);assert.equal(h.visual.hidden,true);assert.equal(h.label.hidden,true);assert.equal(h.toggle.disabled,true);assert.equal(h.toggle.checked,false);h.setWide(true);assert.equal(h.visual.hidden,false);assert.equal(h.label.hidden,false);assert.equal(h.toggle.disabled,false);assert.equal(h.toggle.checked,true);
h.toggle.checked=false;h.toggle.change();assert.equal(h.visual.hidden,true);h.toggle.checked=true;h.toggle.change();assert.equal(h.visual.hidden,false);
h.observers[0].callback([{isIntersecting:false}]);h.scroll(1500);assert.equal(h.frames.size,0);
h.listeners.pagehide({persisted:true});h.listeners.pageshow();assert.equal(h.section.dataset.storyActive,'2');h.listeners.pagehide({persisted:false});assert.ok(h.observers.every(o=>o.disconnected));assert.equal(h.listeners.scroll,undefined);
const reduced=harness({reduced:true}),small=harness({wide:false});
assert.equal(reduced.visual.hidden,true);assert.equal(reduced.toggle.disabled,true);assert.equal(reduced.toggle.checked,false);
assert.equal(small.visual.hidden,true);assert.equal(small.label.hidden,true);assert.equal(small.toggle.disabled,true);assert.equal(small.toggle.checked,false);
console.log(JSON.stringify({result:'PASS',languages:languages.length,staticScenes:3,runtimeScenarios:8}));
