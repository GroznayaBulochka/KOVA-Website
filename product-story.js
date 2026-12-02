// Native scroll; no interception, timers or third-party animation dependencies.
(() => {
  'use strict';
  const section=document.querySelector('.product-story');
  if(!section||typeof IntersectionObserver==='undefined'||typeof ResizeObserver==='undefined')return;
  const steps=[...section.querySelectorAll('[data-story-step]')],images=[...section.querySelectorAll('[data-story-image]')],links=[...section.querySelectorAll('[data-story-link]')];
  const visual=section.querySelector('.story-visual'),toggle=section.querySelector('[data-story-motion]'),count=section.querySelector('[data-story-count]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),space=matchMedia('(min-width:801px) and (min-height:650px)');
  let enabled=false,intersecting=false,frame=0,manualOff=false,disposed=false;
  function update(){
    frame=0;if(!enabled||disposed)return;
    const point=innerHeight*.55,centers=steps.map(s=>{const b=s.getBoundingClientRect();return b.top+b.height/2;});
    const active=centers.reduce((best,y,i)=>Math.abs(y-point)<Math.abs(centers[best]-point)?i:best,0);
    const progress=Math.max(0,Math.min(1,(point-centers[0])/Math.max(1,centers.at(-1)-centers[0])));
    section.dataset.storyActive=String(active);
    section.style.setProperty('--story-progress',String(.06+progress*.94));
    section.style.setProperty('--story-rotate',`${progress<.5?-2+progress*8:4-progress*4}deg`);
    section.style.setProperty('--story-y',`${Math.sin(progress*Math.PI)*-8}px`);
    images.forEach((s,i)=>{s.classList.toggle('is-current',i===active);s.setAttribute('aria-hidden',String(i!==active));});
    links.forEach((a,i)=>i===active?a.setAttribute('aria-current','step'):a.removeAttribute('aria-current'));
    count.textContent='0'+(active+1);
  }
  function schedule(){if(enabled&&intersecting&&!frame&&!document.hidden)frame=requestAnimationFrame(update);}
  function configure(){
    if(disposed)return;
    const next=space.matches&&!reduced.matches&&!manualOff;
    toggle.checked=next;toggle.disabled=!space.matches||reduced.matches;
    toggle.closest('label').hidden=!space.matches;
    document.documentElement.classList.toggle('product-motion-off',manualOff||reduced.matches);
    enabled=next;section.classList.toggle('story-enhanced',enabled);visual.hidden=!enabled;
    if(frame){cancelAnimationFrame(frame);frame=0;}
    if(enabled)update();else{delete section.dataset.storyActive;links.forEach(a=>a.removeAttribute('aria-current'));}
  }
  function onToggle(){
    if(toggle.disabled)return;
    const first=steps.find(s=>s.getBoundingClientRect().bottom>innerHeight*.5);
    const priorTop=first?.getBoundingClientRect().top;
    manualOff=!toggle.checked;configure();
    if(first&&priorTop!==undefined)window.scrollBy({top:first.getBoundingClientRect().top-priorTop,behavior:'instant'});
  }
  function visibility(){if(document.hidden&&frame){cancelAnimationFrame(frame);frame=0;}else schedule();}
  const observer=new IntersectionObserver(entries=>{intersecting=entries[0].isIntersecting;schedule();},{rootMargin:'160px'});
  observer.observe(section);
  const resize=new ResizeObserver(()=>{if(enabled)update();});resize.observe(section);
  toggle.closest('label').hidden=false;toggle.addEventListener('change',onToggle);
  reduced.addEventListener('change',configure);space.addEventListener('change',configure);
  window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule,{passive:true});
  window.addEventListener('hashchange',schedule);document.addEventListener('visibilitychange',visibility);
  window.addEventListener('pageshow',configure);
  function pagehide(e){
    if(frame)cancelAnimationFrame(frame);frame=0;
    if(e.persisted)return;
    disposed=true;observer.disconnect();resize.disconnect();toggle.removeEventListener('change',onToggle);
    reduced.removeEventListener('change',configure);space.removeEventListener('change',configure);
    window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);
    window.removeEventListener('hashchange',schedule);window.removeEventListener('pageshow',configure);window.removeEventListener('pagehide',pagehide);document.removeEventListener('visibilitychange',visibility);
  }
  window.addEventListener('pagehide',pagehide);
  configure();
})();
