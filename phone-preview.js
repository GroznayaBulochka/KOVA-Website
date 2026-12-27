// Screen navigation only: genuine captures, fictional data, no financial operations.
(() => {
  'use strict';
  const host=document.querySelector('[data-phone-preview]');
  if(!host||!window.KOVA_PREVIEW_CONTENT||!window.KOVA_PHONE_DATA)return;
  const data=window.KOVA_PHONE_DATA;
  const baseIds=['home','accounts','transactions','budgets','recurring','reports','calendar','notes','work'];
  const icons=['home','wallet','chart','wallet','calendar','chart','calendar','file','briefcase'];
  const ids=[...baseIds,...data.screens.map(s=>s.id),'more'];
  const content=()=>window.KOVA_PREVIEW_CONTENT();
  const ui=()=>data.ui[content().language];
  const asset=path=>window.KOVA_ASSET_URL?.(path)||path;
  const capture=path=>window.KOVA_CAPTURES?.url(path)||path;
  const svg=name=>`<svg class="icon" aria-hidden="true"><use href="assets/icons.svg#${name}"></use></svg>`;
  const screens=()=>{
    const {language,copy,slides}=content();
    return [...slides.map((s,i)=>({id:baseIds[i],title:s.title[language],caption:s.caption[language],image:s.image,icon:icons[i],...data.overrides?.[baseIds[i]]})),
      {id:'work',title:copy.featureWork,caption:copy.featureWorkCopy,image:'assets/screenshots/current-20261227-dark-work-profile.png',icon:'briefcase',...data.overrides?.work},
      ...data.screens.map(s=>({...s,title:ui()[s.titleKey]+(s.titleSuffixKey?' — '+ui()[s.titleSuffixKey]:''),caption:s.captionCopyKey?copy[s.captionCopyKey]:s.captionKey?ui()[s.captionKey]:copy.featureGoalsCopy})),
      {id:'more',title:ui().more,caption:ui().more_subtitle,icon:'workspace',...data.overrides?.more}];
  };
  let current='home',history=[],revision=0,ready=false,pending=null;
  host.innerHTML=`<div class="phone-preview-info"><p class="phone-preview-label"></p><h3 data-phone-title></h3><p data-phone-caption></p><p class="phone-preview-instruction"></p><div class="phone-shortcuts"><button type="button" data-phone-shortcut="back">${svg('chevron-left')}<span></span></button><button type="button" data-phone-shortcut="home">${svg('home')}<span></span></button><button type="button" data-phone-shortcut="more">${svg('workspace')}<span></span></button></div></div><div class="phone-preview-device"><div class="demo-phone"><div class="phone-display" role="group" tabindex="-1"><img data-phone-image width="1080" height="2400" alt=""><div class="phone-hotspots"></div><section class="phone-screen-menu" hidden><header class="phone-menu-heading"><button type="button" data-phone-back>${svg('chevron-left')}</button><img src="${asset('assets/logo.svg')}" alt="KOVA" width="28" height="28"><span>KOVA</span></header><div class="phone-menu-scroll"><h4></h4><p></p><nav class="phone-screen-list"></nav></div><nav class="phone-bottom-nav"><button type="button" data-phone-home>${svg('home')}<span></span></button><button type="button" data-phone-notes>${svg('file')}<span></span></button><button type="button" data-phone-more aria-current="page">${svg('workspace')}<span></span></button></nav></section></div></div><a class="phone-original" data-phone-original href="#" hidden></a><p class="phone-preview-status" aria-live="polite" aria-atomic="true"></p></div>`;
  // A web-only screen selector gives access to all captured views, including
  // native menu entries that would require scrolling beyond a static capture.
  host.querySelector('.phone-preview-info').insertAdjacentHTML?.('beforeend',`<button class="phone-menu-part" type="button" data-phone-menu-part hidden></button><details class="phone-catalog"><summary></summary><nav class="phone-catalog-list"></nav></details>`);
  const stage=host.querySelector('.phone-display'),image=host.querySelector('[data-phone-image]'),hotspots=host.querySelector('.phone-hotspots'),menu=host.querySelector('.phone-screen-menu'),catalog=host.querySelector('.phone-screen-list'),status=host.querySelector('.phone-preview-status');
  const screenPicker=host.querySelector('.phone-catalog'),screenPickerList=host.querySelector('.phone-catalog-list');
  const menuPart=host.querySelector('[data-phone-menu-part]');
  const thumbnail=(screen,width)=>asset('assets/screenshots/thumbs/'+new URL(capture(screen.image),location.href).pathname.split('/').pop().replace('.png','-'+width+'.webp'));
  // The host starts hidden, so the first frame has no measured width. Reuse
  // the hero's actual candidate only if its version, theme and screen match.
  let near=!window.IntersectionObserver;
  const needsLarge=()=>(stage.clientWidth||354)*(window.devicePixelRatio||2)>360;
  function imageUrl(screen){
    if(!near&&screen.id==='home'){
      const hero=document.querySelector('.hero-device img')?.currentSrc;
      if(hero&&[360,720].some(w=>new URL(thumbnail(screen,w),location.href).href===hero))return hero;
    }
    return thumbnail(screen,needsLarge()?720:360);
  }
  // Upgrade in place as the simulator approaches. A resolution change must
  // not rebuild hotspots, move focus, or commit a new navigation entry.
  async function sharpen(){
    if(!near||!ready||pending||image.hidden||!needsLarge()||!image.src.includes('-360.webp'))return;
    const ticket=revision,larger=new Image();
    larger.src=image.src.replace('-360.webp','-720.webp');
    try{await larger.decode();}catch{return;} // The smaller frame remains usable offline.
    if(ticket===revision)image.src=larger.src;
  }
  if(window.IntersectionObserver){
    new IntersectionObserver(([entry])=>{
      near=entry.isIntersecting;
      if(near)sharpen();
    },{rootMargin:'320px 0px'}).observe(stage);
  }
  if(window.ResizeObserver)new ResizeObserver(sharpen).observe(stage);
  function hit(target,bounds,label){
    if(target!=='back'&&!ids.includes(target))return;
    const button=document.createElement('button');button.type='button';button.className='phone-hotspot';
    button.dataset.phoneTarget=target;button.setAttribute('aria-label',label);button.title=label;
    const [x,y,w,h]=bounds;
    Object.assign(button.style,{left:x/1080*100+'%',top:y/2400*100+'%',width:w/1080*100+'%',height:h/2400*100+'%'});
    button.addEventListener('click',()=>target==='back'?back():show(target,{focus:true}));hotspots.append(button);
  }
  function renderHotspots(){
    const {copy}=content(),all=screens(),screen=all.find(s=>s.id===current),title=id=>all.find(s=>s.id===id)?.title;
    hotspots.replaceChildren();
    const nativeBounds=window.KOVA_CAPTURES?.theme()==='light'?(screen.lightHotspots||screen.hotspots):screen.hotspots;
    if(nativeBounds){
      for(const {target,bounds} of nativeBounds)hit(target,bounds,target==='back'?copy.previous:title(target));
      return;
    }
    if(current==='more')return;
    // Native capture coordinate system: 1080 x 2400.
    if(!['home','notes'].includes(current))hit('back',[32,80,155,155],copy.previous);
    if(current!=='work'){
      hit('home',[63,2169,238,126],title('home'));
      hit('notes',[301,2169,238,126],title('notes'));
      hit('more',[778,2169,239,126],ui().more);
    }
  }
  function renderText(){
    const {language,copy,demo}=content(),all=screens(),screen=all.find(s=>s.id===current);
    host.querySelector('.phone-preview-label').textContent=demo+(screen.captureDate?' · '+screen.captureDate:'');
    host.querySelector('[data-phone-title]').textContent=screen.title;
    host.querySelector('[data-phone-caption]').textContent=screen.caption;
    host.querySelector('.phone-preview-instruction').textContent=copy.galleryHint;
    image.alt=screen.title+' — KOVA, '+demo;
    const original=host.querySelector('[data-phone-original]');
    if(original){
      original.hidden=!screen.image;
      if(screen.image)original.href=asset(capture(screen.image));
      original.textContent=(window.KOVA_TRANSLATIONS?.[language]?.extra.enlarge||({pl:'Powiększ',en:'Enlarge',ru:'Увеличить'})[language]||copy.navScreens)+': '+screen.title;
    }
    stage.setAttribute('aria-label',screen.title);
    catalog.setAttribute('aria-label',copy.tourChapters);
    menu.querySelector('h4').textContent=ui().more;
    menu.querySelector('.phone-menu-scroll>p').textContent=ui().more_subtitle;
    menu.dir=window.KOVA_LANGUAGES.rtl.has(language)?'rtl':'ltr';
    host.querySelector('[data-phone-back]').setAttribute('aria-label',copy.previous);
    for(const id of ['home','notes','more']){
      const button=host.querySelector('[data-phone-'+id+']');
      const label=id==='more'?ui().more:all.find(s=>s.id===id).title;
      button.querySelector('span').textContent=label;button.setAttribute('aria-label',label);
    }
    for(const id of ['back','home','more']){
      const button=host.querySelector(`[data-phone-shortcut="${id}"]`);
      const label=id==='back'?copy.previous:id==='more'?ui().more:all.find(s=>s.id===id).title;
      button.querySelector('span').textContent=label;button.setAttribute('aria-label',label);
    }
    host.querySelector('[data-phone-shortcut="back"]').disabled=history.length===0;
    const makeEntry=s=>{
      const button=document.createElement('button');button.type='button';button.dataset.phoneScreen=s.id;
      button.innerHTML=svg(s.icon)+'<span></span>';
      button.querySelector('span').textContent=s.title;
      if(s.id===current)button.setAttribute('aria-current','page');
      button.addEventListener('click',()=>show(s.id,{focus:true}));
      return button;
    };
    const options=all.filter(s=>s.id!=='more'&&s.catalog!==false);
    // The old HTML representation is only a fallback if no real menu capture
    // has been provided. A native More image is treated like any other screen.
    const hasNativeMenu=all.some(s=>s.id==='more'&&s.image);
    catalog.replaceChildren(...(hasNativeMenu?[]:options.map(makeEntry)));
    if(screenPicker&&screenPickerList){
      screenPicker.querySelector('summary').textContent=copy.tourChapters;
      screenPickerList.setAttribute('aria-label',copy.tourChapters);
      screenPickerList.replaceChildren(...options.map(makeEntry));
      screenPicker.hidden=!hasNativeMenu;
    }
    if(menuPart){
      menuPart.hidden=!all.some(s=>s.id==='more-scroll')||!['more','more-scroll'].includes(current);
      menuPart.textContent=ui().more+' · '+(current==='more-scroll'?copy.previous:copy.next);
    }
    image.hidden=current==='more'&&!screen.image;
    hotspots.hidden=current==='more'&&!screen.image;
    menu.hidden=current!=='more'||!!screen.image;
    status.textContent=screen.title;
    renderHotspots();host.dataset.phoneScreen=current;
  }
  async function show(id,{focus=false,historyMode='push'}={}){
    const screen=screens().find(s=>s.id===id);if(!screen)return false;
    const ticket=++revision;pending={id,focus,historyMode};stage.setAttribute('aria-busy','true');
    let preload;
    if(screen.image){
      preload=new Image();preload.src=imageUrl(screen);
      try{await preload.decode();}catch{
        if(ticket!==revision)return false;
        pending=null;stage.removeAttribute('aria-busy');status.textContent=content().error;return false;
      }
    }
    if(ticket!==revision)return false;
    // History and the rendered view commit together only after the latest
    // image has decoded. A superseded or failed request changes neither.
    pending=null;
    if(historyMode==='reset')history=[];
    else if(historyMode==='back')history.pop();
    else if(historyMode==='push'&&current!==id)history=[...history,current].slice(-30);
    current=id;if(preload){image.setAttribute('width',String(screen.width||1080));image.setAttribute('height',String(screen.height||2400));image.src=preload.src;}
    renderText();stage.removeAttribute('aria-busy');
    host.hidden=false;document.getElementById('all-screens').hidden=true;ready=true;
    sharpen();
    if(focus){
      stage.focus({preventScroll:true});
      const bounds=stage.getBoundingClientRect();
      if(bounds.top<90||bounds.bottom>innerHeight-10)stage.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    }
    return true;
  }
  window.addEventListener?.('kova:capture-theme',()=>{
    if(pending)show(pending.id,pending);
    else if(ready)show(current,{historyMode:'preserve'});
  });
  async function back(){
    if(!history.length)return false;
    return show(history.at(-1),{historyMode:'back',focus:true});
  }
  host.querySelector('[data-phone-back]').addEventListener('click',back);
  for(const id of ['home','notes','more'])host.querySelector('[data-phone-'+id+']').addEventListener('click',()=>show(id,{focus:true}));
  for(const id of ['back','home','more'])host.querySelector(`[data-phone-shortcut="${id}"]`).addEventListener('click',()=>id==='back'?back():show(id,{focus:true}));
  menuPart?.addEventListener('click',()=>current==='more-scroll'&&history.at(-1)==='more'?back():show(current==='more-scroll'?'more':'more-scroll',{focus:true}));
  host.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&history.length){
      event.preventDefault();event.stopPropagation();back();
    }
  });
  window.KOVA_PHONE_PREVIEW=Object.freeze({
    async open(){
      if(!await show('home',{historyMode:'reset'}))return false;
      const target=matchMedia('(max-width:650px)').matches?stage:host;
      target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
      stage.focus({preventScroll:true});return true;
    },
    refresh(){if(ready)renderText();}
  });
  // The enhancement replaces a taller/shorter static gallery. Keep a direct
  // fragment link aligned after the first real screen loads, without overriding
  // intentional manual navigation or browser back/forward scroll restoration.
  const initialHash=location.hash;
  const fromHistory=performance.getEntriesByType('navigation')[0]?.type==='back_forward';
  let interacted=false;
  const rememberInput=()=>{interacted=true;};
  const intentEvents=['pointerdown','wheel','touchstart','keydown'];
  for(const event of intentEvents)window.addEventListener(event,rememberInput,{passive:true,once:true});
  show('home').then(()=>{
    requestAnimationFrame(()=>{
      if(initialHash&&!fromHistory&&!interacted&&location.hash===initialHash){
        let target;
        try{target=document.getElementById(decodeURIComponent(initialHash.slice(1)));}catch{}
        target?.scrollIntoView({block:'start',behavior:'instant'});
      }
      for(const event of intentEvents)window.removeEventListener(event,rememberInput);
    });
  });
})();
