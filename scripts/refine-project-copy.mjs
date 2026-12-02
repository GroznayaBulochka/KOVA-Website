import {readFileSync,writeFileSync} from 'node:fs';
import vm from 'node:vm';

// The project pages explain release and contact details, rather than using
// another set of promotional headlines.
const rows={
  pl:['Plan pierwszego wydania','Zmiany w aplikacji','Kontakt z zespołem'],
  en:['Plan for the first release','Changes in the app','Contact the team'],
  ru:['План первого выпуска','Изменения в приложении','Связь с командой'],
  uk:['План першого випуску','Зміни в застосунку','Зв’язок із командою'],
  zh:['首个版本计划','应用变化','联系团队'],
  yue:['首個版本計劃','應用程式改動','聯絡團隊'],
  es:['Plan de la primera versión','Cambios en la aplicación','Contactar con el equipo'],
  pt:['Plano da primeira versão','Mudanças no aplicativo','Contato com a equipe'],
  fr:['Plan de la première version','Évolutions de l’application','Contacter l’équipe'],
  de:['Plan für die erste Veröffentlichung','Änderungen in der App','Kontakt zum Team'],
  it:['Piano per la prima versione','Modifiche nell’app','Contatta il team'],
  ar:['خطة الإصدار الأول','التغييرات في التطبيق','التواصل مع الفريق'],
  fa:['برنامه انتشار نسخه اول','تغییرات برنامه','تماس با تیم'],
  tr:['İlk sürüm planı','Uygulamadaki değişiklikler','Ekiple iletişim'],
  ja:['初回リリースの計画','アプリの変更点','チームへのお問い合わせ'],
  ko:['첫 출시 계획','앱 변경 사항','팀에 문의하기'],
  vi:['Kế hoạch cho bản phát hành đầu tiên','Thay đổi trong ứng dụng','Liên hệ với đội ngũ'],
  ms:['Pelan keluaran pertama','Perubahan dalam aplikasi','Hubungi pasukan'],
  sw:['Mpango wa toleo la kwanza','Mabadiliko katika programu','Wasiliana na timu'],
  jv:['Rencana rilis kapisan','Owah-owahan ing aplikasi','Hubungi tim'],
  hi:['पहली रिलीज़ की योजना','ऐप में बदलाव','टीम से संपर्क करें'],
  bn:['প্রথম সংস্করণ প্রকাশের পরিকল্পনা','অ্যাপে পরিবর্তন','দলের সঙ্গে যোগাযোগ'],
  pnb:['پہلی ریلیز دی منصوبہ بندی','ایپ وچ تبدیلیاں','ٹیم نال رابطہ'],
  ur:['پہلی ریلیز کا منصوبہ','ایپ میں تبدیلیاں','ٹیم سے رابطہ'],
  te:['మొదటి విడుదల ప్రణాళిక','యాప్‌లో మార్పులు','బృందాన్ని సంప్రదించండి'],
  ta:['முதல் வெளியீட்டுத் திட்டம்','செயலியில் மாற்றங்கள்','குழுவைத் தொடர்பு கொள்ளவும்'],
  mr:['पहिल्या आवृत्तीची योजना','ॲपमधील बदल','टीमशी संपर्क'],
};

const root=new URL('../',import.meta.url);
const read=name=>readFileSync(new URL(name,root),'utf8');
const write=(name,value)=>writeFileSync(new URL(name,root),value,'utf8');
const json=name=>JSON.parse(read(name));
const writeJson=(name,value)=>write(name,JSON.stringify(value,null,2)+'\n');
const landing=read('landing.js');
const home=vm.runInNewContext(landing.slice(landing.indexOf('  const dictionaries'),landing.indexOf('  const videoSlides'))+';dictionaries;');
const content=read('project-content.js');
const projects={window:{}};
vm.runInNewContext(content,projects);
const all=projects.window.KOVA_PROJECT_PAGES;
const source=json('qa/artifacts/localization/source.json');
const base=['pl','en','ru'];
for(const lang of Object.keys(json('language-registry.json'))) {
  const [roadmap,updates,contact]=rows[lang];
  const file='locales/'+lang+'.json';
  const locale=base.includes(lang)
    ? {home:home[lang],projects:Object.fromEntries(Object.entries(all).map(([page,languages])=>[page,languages[lang]]))}
    : json(file);
  const p=locale.projects;
  const h=locale.home;
  p.status.title=h.closingTitle;
  p.roadmap.title=roadmap;
  p.security.title=h.securityTitle;
  p.updates.title=updates;
  p.updates.intro=h.featureAccountsCopy+' '+h.storyGoalCopy;
  p.contact.title=contact;
  if(lang==='en') source.projects=p;
  if(!base.includes(lang)) writeJson(file,locale);
}
const start=content.indexOf('window.KOVA_PROJECT_PAGES = ');
const end=content.indexOf('for (const [code,data]',start);
if(start<0||end<=start) throw new Error('Cannot locate project copy.');
write('project-content.js',content.slice(0,start)+'window.KOVA_PROJECT_PAGES = '+JSON.stringify(all,null,2)+';\n'+content.slice(end));
writeJson('qa/artifacts/localization/source.json',source);
console.log('Updated descriptive project headings in 27 languages.');
