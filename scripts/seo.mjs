import {renderScreen,renderWearHome,renderWearGallery} from './render-screen-gallery.mjs';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {publicRelease} from './release-data.mjs';
export const languageNames=JSON.parse(await readFile(new URL('../language-registry.json',import.meta.url),'utf8'));
export const languages=Object.keys(languageNames);
const translations=Object.fromEntries(await Promise.all(languages.filter(l=>!['pl','en','ru'].includes(l)).map(async l=>[l,JSON.parse(await readFile(new URL(`../locales/${l}.json`,import.meta.url),'utf8'))])));
// Google accepts ISO 639-1 language groups, with optional script/region.
// Keep actual document languages yue/pnb in HTML and JSON-LD, and target
// their Chinese/Punjabi language groups in search annotations.
export const seoLocales=JSON.parse(await readFile(new URL('../seo-locales.json',import.meta.url),'utf8'));
export const hreflang=lang=>seoLocales[lang].hreflang;
if (languages.some(l=>!seoLocales[l]) || Object.keys(seoLocales).length!==languages.length) throw new Error('SEO locale registry does not match website languages');
const rtl=new Set(['ar','pnb','ur','fa']);
export const pages=['index','status','roadmap','updates','security','contact','delete-account','privacy','terms','cookies','404'];
export const noindexPages=new Set(['privacy','terms','cookies','404']);
export const file=(page,lang)=>`${page}${lang==='pl'?'':'-'+lang}.html`;
export const urlPath=(page,lang)=>page==='index'&&lang==='pl'?'/':'/'+file(page,lang);
const titles={
  "404": [
    "Nie znaleziono strony — KOVA",
    "Page Not Found — KOVA",
    "Страница не найдена — KOVA"
  ],
  "index": [
    "KOVA: Money & Budget — finanse na Androida, Free + Premium",
    "KOVA: Money & Budget — Android finances, Free + Premium",
    "KOVA: Money & Budget — Android финансы, Бесплатно + Premium"
  ],
  "status": [
    "KOVA na Androida — status aplikacji i dostępność",
    "KOVA for Android — App Status & Availability",
    "KOVA для Android — статус и доступность приложения"
  ],
  "roadmap": [
    "KOVA — plan wydania na Androida, Free i Premium",
    "KOVA — Free and Premium Android Release Roadmap",
    "KOVA — бесплатно и план выпуска Premium Android"
  ],
  "updates": [
    "KOVA — aktualności i rozwój aplikacji finansowej",
    "KOVA — Finance App News & Development Updates",
    "KOVA — новости и развитие финансового приложения"
  ],
  "security": [
    "KOVA — lokalne dane finansowe, prywatność i Premium",
    "KOVA — Local Financial Data, Privacy & Premium",
    "KOVA — локальные финансовые данные, конфиденциальность и Premium"
  ],
  "contact": [
    "Kontakt z KOVA — wsparcie i pytania o aplikację",
    "Contact KOVA — App Support & Questions",
    "Контакты KOVA — поддержка и вопросы о приложении"
  ],
  "delete-account": [
    "KOVA — usuwanie lokalnych danych i profilu",
    "KOVA — Delete Local Data & Profiles",
    "KOVA — удаление локальных данных и профиля"
  ],
  "privacy": [
    "Polityka prywatności KOVA — aplikacja i strona",
    "KOVA Privacy Policy — App & Website",
    "Политика конфиденциальности KOVA — приложение и сайт"
  ],
  "terms": [
    "Regulamin KOVA Free i Premium",
    "KOVA Free & Premium Terms",
    "Условия KOVA Free и Premium"
  ],
  "cookies": [
    "KOVA — analityka jest wyłączona",
    "KOVA — analytics is paused",
    "KOVA — аналитика отключена"
  ]
};
const descriptions={
  "404": [
    "Ta strona KOVA nie istnieje. Wróć do aplikacji, aktualności lub kontaktu.",
    "This KOVA page does not exist. Return to the app overview, updates or contact.",
    "Этой страницы KOVA нет. Вернитесь к обзору приложения, новостям или контактам."
  ],
  "index": [
    "Śledź wydatki, przychody i cele w KOVA na Androida i zobacz, jak wygląda KOVA Wear na zegarku. Zamknięte testy alfa KOVA na telefon w Google Play — dostęp dla zatwierdzonych kont.",
    "Track spending, income and goals with KOVA for Android and take a first look at KOVA Wear. KOVA’s closed phone alpha on Google Play is open to approved accounts.",
    "Ведите учёт расходов, доходов и целей в KOVA для Android и посмотрите, как выглядит KOVA Wear на часах. Закрытая альфа-версия KOVA для телефона доступна в Google Play участникам с одобренными аккаунтами."
  ],
  "status": [
    "Zamknięte testy alfa KOVA w Google Play — dostęp dla zatwierdzonych kont. Aplikacja nie jest jeszcze dostępna publicznie.",
    "KOVA closed alpha testing on Google Play — access for approved accounts. The app is not publicly available yet.",
    "Закрытый альфа-тест KOVA в Google Play — доступ для одобренных аккаунтов. Приложение пока недоступно для публичного скачивания."
  ],
  "roadmap": [
    "Śledź przygotowania KOVA na Androida: darmowa baza lokalna, opcjonalne Premium, końcowe sprawdzenia i Google Play. Bez niepotwierdzonej daty premiery.",
    "Follow preparation of KOVA’s Android release: a free local base, optional Premium, final checks and Google Play. No unconfirmed launch date.",
    "Следите за подготовкой выпуска Android для KOVA: бесплатная локальная база, дополнительный Premium, финальные проверки и Google Play. Нет неподтвержденной даты запуска."
  ],
  "updates": [
    "Aktualności projektu KOVA: aplikacja finansowa offline na Androida, sprawdzone ekrany, eksport danych i przygotowania do pierwszego wydania.",
    "KOVA project updates: offline Android finances, authentic app screens, data export and progress toward the first public release.",
    "Новости проекта KOVA: финансы офлайн на Android, реальные экраны, экспорт данных и подготовка первого публичного выпуска."
  ],
  "security": [
    "KOVA: Domyślnie dane są lokalne. Ty wybierasz, co udostępnić rodzinie lub innym urządzeniom.",
    "KOVA: Your records stay local by default. You choose what to share with other devices or family members.",
    "KOVA: По умолчанию данные хранятся локально. Вы выбираете, чем поделиться с семьёй или другими устройствами."
  ],
  "contact": [
    "Kontakt z wydawcą KOVA: contact@kovacompass.app. Pytania o aplikację, zgłaszanie problemów i sprawy prywatności. Nie przesyłaj danych finansowych.",
    "Contact KOVA at contact@kovacompass.app for app questions, issue reports and privacy requests. Please do not send financial data.",
    "Связь с KOVA: contact@kovacompass.app. Вопросы о приложении, сообщения об ошибках и обращения по приватности. Не отправляйте финансовые данные."
  ],
  "delete-account": [
    "Zarządzaj lokalnymi danymi, profilami i eksportami KOVA. Odnowienie Premium obsługuje oddzielnie Google Play; odinstalowanie nie anuluje subskrypcji.",
    "Manage and delete local KOVA data, profiles and exports. Premium renewal is managed separately in Google Play; uninstalling does not cancel it.",
    "Управляйте и удаляйте локальные данные, профили и экспорт KOVA. Продление Premium управляется отдельно в Google Play; удаление не отменяет его."
  ],
  "privacy": [
    "Polityka prywatności KOVA: dane lokalne, udostępnianie, synchronizacja, eksport i kontakt. Analityka strony jest wyłączona.",
    "KOVA Privacy Policy: local data, sharing, device sync, exports and contact. Website analytics is disabled.",
    "Политика конфиденциальности KOVA: локальные данные, обмен, синхронизация, экспорт и контакты. Аналитика сайта отключена."
  ],
  "terms": [
    "Regulamin KOVA Free i Premium: funkcje lokalne, opcjonalna subskrypcja, zakupy i przywracanie przez Google Play, kopie zapasowe i ograniczenia szacunków.",
    "KOVA Free and Premium terms: local features, optional subscription, purchases and restoration via Google Play, backups and the limits of estimates.",
    "Условия KOVA Free и Premium: локальные функции, подписка по выбору, покупки и восстановление через Google Play, резервные копии и ограничения расчётов."
  ],
  "cookies": [
    "KOVA: analityka Google Analytics i cookies analityczne są wyłączone. Pozostają ustawienia języka i techniczne ustawienia prywatności.",
    "KOVA: Google Analytics and analytics cookies are disabled. Language and technical privacy settings remain available.",
    "KOVA: Google Analytics и аналитические cookies отключены. Сохраняются настройки языка и технические настройки приватности."
  ]
};
export const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const json=value=>JSON.stringify(value).replace(/</g,'\\u003c');
export function metadata(page,lang,origin){
 const index=['pl','en','ru'].indexOf(lang),canonical=origin+urlPath(page,lang);
 const title=translations[lang]?.seo.titles[page] || titles[page][index];
 const description=translations[lang]?.seo.descriptions[page] || descriptions[page][index];
 const ogLocale=seoLocales[lang].ogLocale;
 const imageAlt=translations[lang]?.home.altHome || {pl:'KOVA: ekran aplikacji z fikcyjnymi danymi demonstracyjnymi',en:'KOVA: app overview screen with fictional demo finances',ru:'KOVA: экран приложения с вымышленными демонстрационными данными'}[lang];
 const website={'@type':'WebSite','@id':origin+'/#website',url:origin+'/',name:'KOVA',inLanguage:languages};
 const schema={'@context':'https://schema.org','@graph':[
   website,
   {'@type':page==='contact'?'ContactPage':'WebPage','@id':canonical+'#page',url:canonical,name:title,description,inLanguage:lang,isPartOf:{'@id':website['@id']},
    ...(page==='index'?{mainEntity:{'@id':origin+'/#app'}}:{})},
   ...(page==='index'?[{'@type':'MobileApplication','@id':origin+'/#app',name:'KOVA',applicationCategory:'FinanceApplication',operatingSystem:'Android',description,url:canonical,image:origin+'/assets/social/kova.png',
    screenshot:['home','overview','reports','calendar'].map(id=>origin+'/assets/screenshots/current-20261227-dark-'+id+'.png')
   }]:[]),
   ...(page!=='index'&&page!=='404'?[{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'KOVA',item:origin+urlPath('index',lang)},{'@type':'ListItem',position:2,name:title,item:canonical}]}]:[])
 ]};
 return {title,description,canonical,schema,ogLocale,imageAlt};
}
export function seoHead(page,lang,origin,isRelease){
 const m=metadata(page,lang,origin);
 const locales=Object.fromEntries(languages.map(l=>[l,metadata(page,l,origin)]));
 return `<!-- KOVA SEO: generated from the release contract; no invented reviews/offers. -->
<title>${escape(m.title)}</title>
<meta name="description" content="${escape(m.description)}">
<meta name="robots" content="${isRelease&&!noindexPages.has(page)?'index,follow,max-image-preview:large':'noindex,follow'}">
${page==='404'?'':`<link rel="canonical" href="${escape(m.canonical)}">`}
${page==='404'?'':languages.map(l=>`<link rel="alternate" hreflang="${hreflang(l)}" href="${origin+urlPath(page,l)}">`).join('\n')+`\n<link rel="alternate" hreflang="x-default" href="${origin+urlPath(page,'pl')}">`}
<meta property="og:type" content="website"><meta property="og:site_name" content="KOVA">
<meta property="og:title" content="${escape(m.title)}"><meta property="og:description" content="${escape(m.description)}">
<meta property="og:url" content="${escape(m.canonical)}"><meta property="og:locale" content="${m.ogLocale}">
${languages.filter(l=>l!==lang).map(l=>`<meta property="og:locale:alternate" content="${seoLocales[l].ogLocale}">`).join('\n')}
<meta property="og:image" content="${origin}/assets/social/kova.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:type" content="image/png"><meta property="og:image:alt" content="${escape(m.imageAlt)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escape(m.title)}"><meta name="twitter:description" content="${escape(m.description)}"><meta name="twitter:image" content="${origin}/assets/social/kova.png"><meta name="twitter:image:alt" content="${escape(m.imageAlt)}">
<script type="application/ld+json" id="kova-structured-data">${json(m.schema)}</script>
<script type="application/json" id="kova-seo-data">${json({page,language:lang,locales})}</script>`;
}
export function sitemap(origin){return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.filter(p=>!noindexPages.has(p)).flatMap(p=>languages.map(l=>`  <url><loc>${origin+urlPath(p,l)}</loc></url>`)).join('\n')}\n</urlset>\n`;}
export function robots(origin,isRelease){return isRelease?`User-agent: *\nAllow: /\nDisallow: /workspace.html\nDisallow: /qa/\nDisallow: /scripts/\nSitemap: ${origin}/sitemap.xml\n`:'User-agent: *\nDisallow: /\n';}

// Reuse exact shipping translations/renderers, not a second marketing content source.
export async function prepareRenderer(root){
 const read=name=>readFile(new URL(name,root),'utf8');
 const landing=await read('landing.js'),projects=await read('project-content.js'),legal=await read('legal-document.js');
 const release=publicRelease(JSON.parse(await read('release-config.json')));
 const context={window:{KOVA_TRANSLATIONS:translations}};
 const shell=await read('site-shell.js');
 vm.runInNewContext(shell.slice(shell.indexOf('  const labels'),shell.indexOf('  const page'))+';window.shellLabels=labels;window.renderHeader=renderHeader;window.renderContext=renderContext;window.renderFooter=renderFooter;',context);
 vm.runInNewContext(landing.slice(landing.indexOf('  const dictionaries'),landing.indexOf('  const supported'))+';window.home=dictionaries;window.slides=videoSlides;',context);
 vm.runInNewContext(projects,context);
 vm.runInNewContext(legal.slice(legal.indexOf('  const escapeHtml'),legal.indexOf('  let loadRevision'))+';window.renderMarkdown=renderMarkdown;window.renderProductNotes=renderProductNotes;',context);
 vm.runInNewContext(legal.slice(legal.indexOf('  const websiteCopy'),legal.indexOf('  for (const [lang'))+';window.websiteCopy=websiteCopy;window.reviewCopy=reviewCopy;window.productNotes=productNotes;',context);
 for(const [code,data] of Object.entries(translations)) {context.window.websiteCopy[code]=[data.legal.analyticsTitle,data.legal.analyticsCopy];context.window.reviewCopy[code]=data.review;}
 const projectJs=await read('project-pages.js');
 vm.runInNewContext(projectJs.slice(projectJs.indexOf('  const esc'),projectJs.indexOf('  const initial'))+';window.renderProject=render;',context);
 return async function render(html,page,lang,origin,isRelease){
  const content=context.window;
  html=html.replace('<html lang="pl">',`<html lang="${lang}" data-static-language="${lang}"${rtl.has(lang)?' dir="rtl"':''}>`);
  const shell=content.shellLabels[lang];
  html=html.replace(/(<small>)(?:Oficjalna strona projektu|Official project|Official project website)(<\/small>)/g,`$1${escape(shell.official)}$2`);
  html=html.replace(/(<a class="document-back"[^>]*>)[\s\S]*?<\/a>/,`$1${escape(shell.home)}</a>`);
  html=html.replace(/aria-label="(?:Język strony|Language|Język)"/g,`aria-label="${escape(shell.language)}"`).replace(/(<span class="sr-only">)(?:Język strony|Language)(<\/span>)/g,`$1${escape(shell.language)}$2`);
  if(page==='index'){
   const copy=content.home[lang];
   // Match the runtime CTA to the validated release contract, also without JS.
   const primaryUrl=release.available?release.storeUrl:(release.testingUrl||release.applicationUrl);
   const primaryAction=release.available?'google_play':'closed_test';
   const primaryLabel=release.available?'downloadApp':(release.testingUrl?'followLaunch':'alphaAccess');
   html=html.replace(/<a\b[^>]*>/g,link=>{
    if(/\sdata-primary-cta(?=\s|>)/.test(link))return link.replace(/\bhref="[^"]*"/,`href="${escape(primaryUrl)}"`).replace(/\bdata-cta-action="[^"]*"/,`data-cta-action="${primaryAction}"`);
    if(/\sdata-alpha-access(?=\s|>)/.test(link))return link.replace(/\bhref="[^"]*"/,`href="${escape(release.applicationUrl)}"`);
    return link;
   });
   html=html.replace(/<span\b[^>]*\sdata-primary-cta-label(?=\s|>)[^>]*>/g,label=>label.replace(/\bdata-i18n="[^"]*"/,`data-i18n="${primaryLabel}"`));
   html=html.replace(/<([a-z][a-z0-9]*)\b([^>]*\bdata-i18n(?:-html)?="([^"]+)"[^>]*)>[\s\S]*?<\/\1>/g,(all,tag,attrs,key)=>copy[key]===undefined?all:`<${tag}${attrs}>${attrs.includes('data-i18n-html')?copy[key]:escape(copy[key])}</${tag}>`);
   html=html.replace(/<img\b[^>]*data-i18n-alt="([^"]+)"[^>]*>/g,(all,key)=>all.replace(/ alt="[^"]*"/,` alt="${escape(copy[key])}"`));
   html=html.replace(/<[a-z][a-z0-9]*\b[^>]*\bdata-i18n-aria="([^"]+)"[^>]*>/g,(tag,key)=>{
    if(typeof copy[key]!=='string'||!copy[key].trim())throw Error('Missing accessible home label '+lang+'/'+key);
    const aria=`aria-label="${escape(copy[key])}"`;
    return /\saria-label="[^"]*"/.test(tag)?tag.replace(/\saria-label="[^"]*"/,' '+aria):tag.replace(/>$/,' '+aria+'>');
   });
   html=html.replace(/<figure class="wear-preview-model">[\s\S]*?<\/figure>/,()=>renderWearHome(copy))
     .replace(/<section class="wear-gallery"[^>]*>[\s\S]*?<\/section>/,()=>renderWearGallery(copy));
   const demo=translations[lang]?.extra.demo || {pl:'fikcyjne dane demonstracyjne',en:'fictional demo data',ru:'вымышленные данные'}[lang];
   html=html.replace(/<figure data-screen-index="(\d+)">[\s\S]*?<\/figure>/g,(_,n)=>renderScreen(content.slides[Number(n)],Number(n),lang,demo));
  }else if(content.KOVA_PROJECT_PAGES[page]){
   html=html.replace(/<div data-project-content>[\s\S]*<\/div>\s*<\/main>/,`<div data-project-content>${content.renderProject(content.KOVA_PROJECT_PAGES[page][lang])}</div>\n</main>`);
  }else if(page==='cookies'){
   if(translations[lang]) html=html.replace('</main>',translations[lang].cookies+'\n</main>');
   html=html.replace(/(<section data-doc-lang="([^"]+)"[^>]*?)(?: hidden)?(>)/g,(_,start,l,end)=>start+(l===lang?'':' hidden')+end);
  }else if(['privacy','terms'].includes(page)){
   const kind=page==='privacy'?'privacy-policy':'terms-of-service';
   const notes=translations[lang]?.productNotes || content.productNotes[lang];
   html=html.replace('<div data-product-notes></div>',()=>'<div data-product-notes>'+content.renderProductNotes(notes,kind,lang,content.KOVA_PROJECT_PAGES.security[lang].label)+'</div>');
   const document=content.renderMarkdown(await read(`legal/${kind}-${lang}.md`));
   const h1=/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(document);
   html=html.replace(/(<h1[^>]*data-legal-page-heading>)[\s\S]*?<\/h1>/,`$1${h1?.[1]||metadata(page,lang,origin).title}</h1>`);
   html=html.replace(/(<article[^>]*data-legal-content[^>]*>)[\s\S]*?<\/article>/,`$1${document.replace(/<h1[^>]*>[\s\S]*?<\/h1>/,'')}</article>`).replace('aria-busy="true"','aria-busy="false"');
   html=html.replace(/(<summary data-legal-copy="analyticsTitle">)[\s\S]*?<\/summary>/,`$1${escape(content.websiteCopy[lang][0])}</summary>`).replace(/(<p data-legal-copy="analyticsCopy">)[\s\S]*?<\/p>/,`$1${escape(content.websiteCopy[lang][1])}</p>`);
   const documentSource=translations[lang]?.legal.source || {pl:'Dokument dla zamkniętej alfy',en:'Document for the closed alpha',ru:'Документ для закрытого альфа-тестирования'}[lang];
   html=html.replace(/(<span data-legal-copy="source">)[\s\S]*?<\/span>/,`$1${escape(documentSource)}</span>`);
   const publicUrl=/data-public-document-url="([^"]+)"/.exec(html)?.[1]||'';
   if(publicUrl!==`https://kovacompass.app/${page}.html?lang=en`)throw new Error(`Unapproved public document URL: ${page}`);
   html=html.replace(/(<p[^>]*data-legal-review[^>]*>)[\s\S]*?<\/p>/,`$1${escape(content.reviewCopy[lang])} ${translations[lang]?.extra.publicAddress || {pl:'Publiczny adres EN: ',en:'Public EN address: ',ru:'Публичный адрес EN: '}[lang]}<a data-public-document-link href="${escape(publicUrl)}" target="_blank" rel="noopener noreferrer">${escape(publicUrl)}</a></p>`);
   html=html.replace(/href="legal\/[^\"]+" data-legal-source/,`href="legal/${kind}-${lang}.md" data-legal-source`);
  }
  html=html.replace(/(<select\b[^>]*(?:id="site-language"|data-project-language|data-document-language|data-legal-language)[^>]*>)[\s\S]*?<\/select>/g,(_,start)=>start+languages.map(l=>`<option value="${l}"${l===lang?' selected':''}>${escape(languageNames[l])}</option>`).join('')+'</select>');
  const select=/<select\b[\s\S]*?<\/select>/.exec(html)?.[0];
  html=html.replace(/<header\b[\s\S]*?<\/header>/,content.renderHeader(lang,page,select));
  // The static document is fully navigable before the optional UI scripts load.
  html=html.replace(/<main\b[^>]*>/,tag=>/\bid="main"/.test(tag)?tag:tag.replace(/>$/, ' id="main">'));
  if(!html.includes('class="skip-link"'))html=html.replace(/<body\b[^>]*>/,tag=>`${tag}<a class="skip-link" href="#main" data-shell-label="skip">${escape(shell.skip)}</a>`);
  if(page!=='index') html=html.replace(/<a class="document-back"[^>]*>[\s\S]*?<\/a>/,`<div data-site-context>${content.renderContext(lang,page)}</div>`);
  html=html.replace(/<option value="(pl|en|ru)"(?: selected)?>/g,(_,l)=>`<option value="${l}"${l===lang?' selected':''}>`);
  html=html.replace(/<meta (?:name="(?:robots|description|twitter:[^"]+)"|property="og:[^"]+")[^>]*>/g,'').replace(/<title>[\s\S]*?<\/title>/,'');
  html=html.replace(/(<meta name="theme-color" content=")[^"]+(" media="\(prefers-color-scheme: (light|dark)\)">)/g,(_,prefix,suffix,mode)=>`${prefix}${mode==='dark'?'#0b0c09':'#fafaf8'}${suffix}`);
  html=html.replace('</head>',seoHead(page,lang,origin,isRelease)+'\n</head>');
  const footer=content.renderFooter(lang);
  html=/<footer\b[\s\S]*?<\/footer>/.test(html)?html.replace(/<footer\b[\s\S]*?<\/footer>/,()=>footer):html.replace('</body>',footer+'\n</body>');
  html=html.replace(/href="([^"]+)"/g,(all,href)=>{
   if(!/^(?:[a-z-]+\.html)(?:[?#]|$)/.test(href))return all;
   const url=new URL(href,origin+'/'); const target=url.pathname.slice(1,-5);
   if(!pages.includes(target))return all;
   const explicit=url.searchParams.get('lang');url.searchParams.delete('lang');
   const targetLanguage=languages.includes(explicit)?explicit:lang;
   if(targetLanguage==='pl')url.searchParams.set('lang','pl');
   return `href="${urlPath(target,targetLanguage)}${url.search}${url.hash}"`;
  });
  // Crawlable links, also usable with scripts disabled; no hidden keyword content.
  const navigation=`<nav class="seo-language-links" id="site-languages" aria-label="${escape(shell.language)}"><p>${escape(shell.language)}</p><div class="seo-language-list">${languages.map(l=>`<a data-language-link hreflang="${l}" lang="${l}" href="${urlPath(page,l)}${l==='pl'?'?lang=pl':''}"${l===lang?' aria-current="page"':''}>${escape(languageNames[l])}</a>`).join('')}</div></nav>`;
  html=html.replace('</main>',navigation+'\n</main>');
  return html;
 };
}
