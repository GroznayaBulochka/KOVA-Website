// One-time, scoped content migration: preserve every locale key unrelated to
// the website's already-existing local theme preference.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';

const notice={
  pl:'Ręcznie wybrany jasny lub ciemny motyw jest zapisywany lokalnie w przeglądarce. Tryb automatyczny nie zapisuje tej preferencji.',
  en:'If you choose light or dark mode manually, your preference is stored locally in the browser. Automatic mode does not store a theme preference.',
  ru:'Выбранная вручную светлая или тёмная тема сохраняется локально в браузере. Автоматический режим не сохраняет настройку темы.',
  ar:'إذا اخترت الوضع الفاتح أو الداكن يدويًا، يُحفَظ تفضيلك محليًا في المتصفح. لا يحفظ الوضع التلقائي تفضيل المظهر.',
  bn:'হালকা বা গাঢ় থিম নিজে বেছে নিলে সেই পছন্দটি ব্রাউজারে স্থানীয়ভাবে সংরক্ষিত হয়। স্বয়ংক্রিয় মোডে থিমের পছন্দ সংরক্ষিত হয় না।',
  de:'Wenn Sie den hellen oder dunklen Modus manuell wählen, wird diese Einstellung lokal im Browser gespeichert. Im automatischen Modus wird keine Designeinstellung gespeichert.',
  es:'Si eliges manualmente el modo claro u oscuro, tu preferencia se guarda de forma local en el navegador. El modo automático no guarda una preferencia de tema.',
  fa:'اگر حالت روشن یا تیره را به‌صورت دستی انتخاب کنید، این ترجیح به‌صورت محلی در مرورگر ذخیره می‌شود. در حالت خودکار ترجیح پوسته ذخیره نمی‌شود.',
  fr:'Si vous choisissez manuellement le mode clair ou sombre, cette préférence est enregistrée localement dans le navigateur. Le mode automatique n’enregistre aucune préférence de thème.',
  hi:'यदि आप हल्का या गहरा मोड स्वयं चुनते हैं, तो यह पसंद ब्राउज़र में स्थानीय रूप से सहेजी जाती है। स्वचालित मोड में थीम की पसंद सहेजी नहीं जाती।',
  it:'Se scegli manualmente la modalità chiara o scura, la preferenza viene salvata in locale nel browser. La modalità automatica non salva alcuna preferenza di tema.',
  ja:'ライトまたはダークモードを手動で選択すると、その設定がブラウザー内にローカル保存されます。自動モードではテーマ設定を保存しません。',
  jv:'Yen sampeyan milih mode padhang utawa peteng kanthi manual, pilihan kasebut disimpen lokal ing browser. Mode otomatis ora nyimpen pilihan tema.',
  ko:'밝은 모드나 어두운 모드를 직접 선택하면 해당 설정이 브라우저에 로컬로 저장됩니다. 자동 모드에서는 테마 설정을 저장하지 않습니다.',
  mr:'तुम्ही हलका किंवा गडद मोड स्वतः निवडल्यास, ही पसंती ब्राउझरमध्ये स्थानिकरीत्या जतन केली जाते. स्वयंचलित मोडमध्ये थीमची पसंती जतन होत नाही.',
  ms:'Jika anda memilih mod cerah atau gelap secara manual, pilihan itu disimpan secara setempat dalam pelayar. Mod automatik tidak menyimpan pilihan tema.',
  pnb:'جے تسی روشن یا ہنیرا موڈ ہتھیں چُنو، ایہہ پسند براؤزر وچ مقامی طور تے محفوظ ہوندی اے۔ خودکار موڈ تھیم دی پسند محفوظ نئیں کردا۔',
  pt:'Se escolher manualmente o modo claro ou escuro, a preferência é guardada localmente no navegador. O modo automático não guarda uma preferência de tema.',
  sw:'Ukichagua mwenyewe hali ya mwanga au giza, chaguo lako huhifadhiwa ndani ya kivinjari. Hali ya kiotomatiki haihifadhi chaguo la mandhari.',
  ta:'வெளிர் அல்லது இருண்ட தோற்றத்தை நீங்களே தேர்ந்தெடுத்தால், அந்த விருப்பம் உலாவியில் உள்ளூராகச் சேமிக்கப்படும். தானியங்கி முறையில் தோற்ற விருப்பம் சேமிக்கப்படுவதில்லை.',
  te:'మీరు లైట్ లేదా డార్క్ మోడ్‌ను మాన్యువల్‌గా ఎంచుకుంటే, ఆ ప్రాధాన్యత బ్రౌజర్‌లో స్థానికంగా నిల్వ అవుతుంది. ఆటోమేటిక్ మోడ్ థీమ్ ప్రాధాన్యతను నిల్వ చేయదు.',
  tr:'Açık veya koyu modu elle seçerseniz tercihiniz tarayıcıda yerel olarak saklanır. Otomatik mod tema tercihini saklamaz.',
  uk:'Якщо ви виберете світлий або темний режим вручну, ця настройка зберігатиметься локально в браузері. Автоматичний режим не зберігає налаштування теми.',
  ur:'اگر آپ ہلکا یا گہرا موڈ دستی طور پر منتخب کریں تو یہ ترجیح براؤزر میں مقامی طور پر محفوظ ہوتی ہے۔ خودکار موڈ تھیم کی ترجیح محفوظ نہیں کرتا۔',
  vi:'Nếu bạn tự chọn chế độ sáng hoặc tối, tùy chọn đó được lưu cục bộ trong trình duyệt. Chế độ tự động không lưu tùy chọn giao diện.',
  yue:'如果你手動揀淺色或者深色模式，呢個偏好會儲存喺本機嘅瀏覽器入面。自動模式唔會儲存主題偏好。',
  zh:'如果您手动选择浅色或深色模式，该偏好将保存在浏览器本地。自动模式不保存主题偏好。'
};
const oldKeys='<p><code>kova_site_language</code>, <code>localStorage</code>, <code>kova_cookie_consent_v2</code></p>';
const newKeys='<p><code>kova_site_language</code>, <code>localStorage</code>, <code>kova_site_theme</code>, <code>kova_cookie_consent_v2</code></p>';
function updateCookies(html,code){
  if(html.includes('data-theme-preference-disclosure')){
    assert.ok(html.includes(notice[code])&&html.includes(newKeys),`${code}: existing theme disclosure`);
    return html;
  }
  assert.equal(html.split(oldKeys).length,2,`${code}: unique storage key list`);
  return html.replace(oldKeys,`<p data-theme-preference-disclosure>${notice[code]}</p>${newKeys}`);
}
function updateSecurity(security,code){
  assert.ok(Array.isArray(security.cards)&&security.cards.length===7,`${code}: standard security cards`);
  if(!security.cards[4][1].includes(notice[code]))security.cards[4][1]+=' '+notice[code];
}
const base=['pl','en','ru'];
for(const code of Object.keys(notice).filter(code=>!base.includes(code))){
  const file='locales/'+code+'.json',locale=JSON.parse(await readFile(file,'utf8'));
  locale.cookies=updateCookies(locale.cookies,code);
  updateSecurity(locale.projects.security,code);
  await writeFile(file,JSON.stringify(locale,null,2)+'\n');
}
let html=await readFile('cookies.html','utf8');
for(const code of base){
  const pattern=new RegExp(`<section data-doc-lang="${code}"[^>]*>[\\s\\S]*?<\\/section>`);
  assert.ok(pattern.test(html),`${code}: cookie section`);
  html=html.replace(pattern,part=>updateCookies(part,code));
}
await writeFile('cookies.html',html);
const projectFile='project-content.js',source=await readFile(projectFile,'utf8');
const prefix='window.KOVA_PROJECT_PAGES = ',start=source.indexOf(prefix)+prefix.length,end=source.indexOf('\n};',start)+2;
const projects=JSON.parse(source.slice(start,end));
for(const code of base)updateSecurity(projects.security[code],code);
await writeFile(projectFile,source.slice(0,start)+JSON.stringify(projects,null,2)+source.slice(end));
const schemaFile='qa/artifacts/localization/source.json',schema=JSON.parse(await readFile(schemaFile,'utf8'));
schema.cookies=updateCookies(schema.cookies,'en');
updateSecurity(schema.projects.security,'en');
await writeFile(schemaFile,JSON.stringify(schema,null,2)+'\n');
console.log(JSON.stringify({result:'PASS',themeDisclosures:Object.keys(notice).length}));
