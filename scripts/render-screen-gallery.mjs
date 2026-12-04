// The same markup is used by the Polish source gallery and all localized builds.
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sizes='(max-width:600px) 68vw, (max-width:900px) 28vw, 250px';
export function renderScreen(slide,index,lang,demo){
  if(!/^assets\/screenshots\/current-\d{8}-dark-[\w-]+\.png$/.test(slide.image))throw new Error('Unrecognized native capture: '+slide.image);
  const dark=slide.image,light=dark.replace('-dark-','-light-');
  const thumb=(path,width)=>path.replace('screenshots/','screenshots/thumbs/').replace('.png','-'+width+'.webp');
  const set=path=>thumb(path,360)+' 360w, '+thumb(path,720)+' 720w';
  const title=esc(slide.title[lang]),alt=esc(slide.title[lang]+' — KOVA, '+demo);
  const picture='<picture class="app-capture"><source data-light-capture media="(prefers-color-scheme: dark)" srcset="'+set(light)+'" sizes="'+sizes+'"><img src="'+thumb(dark,360)+'" srcset="'+set(dark)+'" sizes="'+sizes+'" alt="'+alt+'" loading="lazy" width="1080" height="2400"></picture>';
  // The alternate link is parsed only without JS; both pictures select exactly
  // the same candidate, so there is no second full-resolution download.
  return '<figure data-screen-index="'+index+'"><a class="capture-default" href="'+dark+'" data-lightbox="'+dark+'" aria-label="'+title+'">'+picture+'</a><noscript><a class="capture-system-dark" href="'+light+'" aria-label="'+title+'">'+picture+'</a></noscript><figcaption><b>'+title+'</b><span>'+esc(slide.caption?.[lang]||slide.copy[lang])+'</span></figcaption></figure>';
}

const wearMain=[['add-expense','wearShotExpense'],['add-income','wearShotIncome'],['goals','wearShotGoals'],['shopping','wearShotShopping'],['tasks','wearShotTasks'],['work','wearShotWork'],['work-active','wearShotActive'],['work-break','wearShotBreak']];
const wearExtra=[['overview','wearShotOverview'],['category','wearShotCategory'],['accounts','wearShotAccounts'],['categories','wearShotCategories']];
function watchLinks(id,key,copy,model=false){
  const dark='assets/wear/'+id+'-dark.webp',light='assets/wear/'+id+'-light.webp';
  const label=esc(copy[key]),picture='<picture class="app-capture"><source data-light-capture media="(prefers-color-scheme: dark)" srcset="'+light+'"><img src="'+dark+'" alt="'+label+'" data-i18n-alt="'+key+'" width="384" height="384" loading="lazy" decoding="async"></picture>';
  const content=model?'<span class="wear-watch"><span class="wear-bezel"><span class="wear-native-face">'+picture+'</span></span></span>':picture+'<span class="wear-card-label" aria-hidden="true" data-i18n="'+key+'">'+label+'</span>';
  const css=model?'wear-model-link':'wear-card';
  return '<a class="capture-default '+css+'" data-wear-screen="'+id+'" href="'+dark+'" data-lightbox="'+dark+'" data-lightbox-group="wear">'+content+'</a><noscript><a class="capture-system-dark '+css+'" href="'+light+'">'+content+'</a></noscript>';
}
export function renderWearHome(copy){
  return '<figure class="wear-preview-model">'+watchLinks('home','wearHomeAlt',copy,true)+'</figure>';
}
export function renderWearGallery(copy){
  const cards=entries=>'<ul class="wear-cards">'+entries.map(([id,key])=>'<li>'+watchLinks(id,key,copy)+'</li>').join('')+'</ul>';
  return '<section class="wear-gallery" aria-labelledby="wear-gallery-title"><header><div><p class="eyebrow">Wear OS</p><h3 id="wear-gallery-title" data-i18n="wearGalleryTitle">'+esc(copy.wearGalleryTitle)+'</h3></div><small dir="ltr">EN · USD</small></header>'+cards(wearMain)+'<details class="wear-other"><summary><span data-i18n="wearMoreScreens">'+esc(copy.wearMoreScreens)+'</span><svg class="icon" aria-hidden="true"><use href="assets/icons.svg#chevron-down"></use></svg></summary>'+cards(wearExtra)+'</details></section>';
}
