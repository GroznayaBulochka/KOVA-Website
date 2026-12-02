(() => {
 'use strict';
 const config=window.KOVA_RELEASE;
 if(!config)return;
 const base={pl:{followLaunch:'Dołącz do testów alfa',alphaAccess:'Poproś o dostęp e-mailem',downloadApp:'Pobierz z Google Play'},en:{followLaunch:'Join the alpha test',alphaAccess:'Request access by email',downloadApp:'Get it on Google Play'},ru:{followLaunch:'Присоединиться к альфа-тесту',alphaAccess:'Запросить доступ по почте',downloadApp:'Скачать в Google Play'}};
 function sync(){
  const lang=document.documentElement.lang;
  const copy=window.KOVA_TRANSLATIONS?.[lang]?.home||base[lang]||base.en;
  for(const node of document.querySelectorAll('[data-development-version]'))node.textContent=config.developmentVersion;
  for(const link of document.querySelectorAll('[data-alpha-access]'))link.href=config.applicationUrl;
  for(const link of document.querySelectorAll('[data-primary-cta]')){
   link.href=config.available?config.storeUrl:(config.testingUrl||config.applicationUrl);
   link.dataset.ctaAction=config.available?'google_play':'closed_test';
   const key=config.available?'downloadApp':(config.testingUrl?'followLaunch':'alphaAccess');
   const label=link.querySelector('[data-primary-cta-label]');
   if(label){label.dataset.i18n=key;label.textContent=copy[key];}
  }
 }
 sync();new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
})();
