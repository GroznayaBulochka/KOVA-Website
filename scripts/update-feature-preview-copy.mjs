import {readFileSync,writeFileSync} from 'node:fs';
import vm from 'node:vm';

const hints={
  pl:'Najedź kursorem lub wybierz funkcję, aby zobaczyć jej ekran i opis.',
  en:'Hover over or select a feature to see its screen and description.',
  ru:'Наведите курсор на функцию или выберите её, чтобы увидеть её экран и описание.',
  uk:'Наведіть курсор на функцію або виберіть її, щоб побачити її екран і опис.',
  zh:'将鼠标悬停在功能上或选择该功能，即可查看其界面和说明。',
  yue:'將滑鼠移到功能上或者揀選功能，就可以睇到相關畫面同介紹。',
  es:'Pasa el cursor por encima de una función o selecciónala para ver su pantalla y descripción.',
  ar:'مرّر المؤشر فوق ميزة أو اخترها لرؤية شاشتها ووصفها.',
  hi:'किसी फ़ीचर की स्क्रीन और विवरण देखने के लिए उस पर कर्सर ले जाएँ या उसे चुनें।',
  bn:'কোনো ফিচারের স্ক্রিন ও বিবরণ দেখতে সেটির ওপর কার্সর রাখুন বা ফিচারটি নির্বাচন করুন।',
  pt:'Passe o cursor sobre uma função ou selecione-a para ver a tela e a descrição.',
  ja:'機能にカーソルを合わせるか選択すると、その画面と説明が表示されます。',
  pnb:'سکرین تے تفصیل ویکھن لئی فیچر اُتے کرسر لے جاؤ یا اوہنوں چُنو۔',
  jv:'Arahake kursor menyang fitur utawa pilih fitur kanggo ndeleng layar lan katrangane.',
  ko:'기능에 마우스를 올리거나 기능을 선택하면 해당 화면과 설명을 볼 수 있습니다.',
  de:'Fahre mit dem Mauszeiger über eine Funktion oder wähle sie aus, um ihren Bildschirm und ihre Beschreibung zu sehen.',
  fr:'Survolez une fonction ou sélectionnez-la pour voir son écran et sa description.',
  te:'ఫీచర్ స్క్రీన్ మరియు వివరణను చూడటానికి దానిపై కర్సర్‌ను ఉంచండి లేదా దాన్ని ఎంచుకోండి.',
  mr:'सुविधेची स्क्रीन आणि वर्णन पाहण्यासाठी तिच्यावर कर्सर न्या किंवा ती निवडा.',
  tr:'Ekranını ve açıklamasını görmek için imleci bir özelliğin üzerine getirin veya özelliği seçin.',
  ur:'فیچر کی اسکرین اور تفصیل دیکھنے کے لیے اس پر کرسر لے جائیں یا اسے منتخب کریں۔',
  vi:'Di chuột qua hoặc chọn một tính năng để xem màn hình và mô tả của tính năng đó.',
  ta:'ஓர் அம்சத்தின் திரையையும் விளக்கத்தையும் காண அதன் மீது சுட்டியை வைக்கவும் அல்லது அதைத் தேர்ந்தெடுக்கவும்.',
  it:'Passa il cursore su una funzione o selezionala per vedere la sua schermata e la descrizione.',
  fa:'برای دیدن صفحه و توضیحات یک قابلیت، نشانگر را روی آن ببرید یا آن را انتخاب کنید.',
  sw:'Elekeza kishale juu ya kipengele au kichague ili kuona skrini na maelezo yake.',
  ms:'Letakkan kursor di atas ciri atau pilih ciri untuk melihat skrin dan keterangannya.',
};
const paymentNotes={
  pl:'Przykładowy widok podpowiedzi płatności · Fikcyjne dane · EN · PLN',
  en:'Example payment-suggestion screen · Fictional data · EN · PLN',
  ru:'Пример экрана подсказок платежей · Вымышленные данные · EN · PLN',
  uk:'Приклад екрана підказок платежів · Вигадані дані · EN · PLN',
  zh:'付款建议示例界面 · 虚构数据 · EN · PLN',
  yue:'付款建議示範畫面 · 虛構數據 · EN · PLN',
  es:'Ejemplo de pantalla de sugerencias de pago · Datos ficticios · EN · PLN',
  ar:'مثال على شاشة اقتراحات الدفع · بيانات خيالية · EN · PLN',
  hi:'भुगतान सुझावों की उदाहरण स्क्रीन · काल्पनिक डेटा · EN · PLN',
  bn:'পেমেন্টের পরামর্শের নমুনা স্ক্রিন · কাল্পনিক ডেটা · EN · PLN',
  pt:'Exemplo de tela de sugestões de pagamento · Dados fictícios · EN · PLN',
  ja:'支払い提案画面の例 · 架空のデータ · EN · PLN',
  pnb:'ادائیگی دیاں تجاویز دی نمونہ سکرین · فرضی ڈیٹا · EN · PLN',
  jv:'Conto layar saran pambayaran · Data rekaan · EN · PLN',
  ko:'결제 제안 예시 화면 · 가상 데이터 · EN · PLN',
  de:'Beispielansicht für Zahlungsvorschläge · Fiktive Daten · EN · PLN',
  fr:'Exemple d’écran de suggestions de paiement · Données fictives · EN · PLN',
  te:'చెల్లింపు సూచనల నమూనా స్క్రీన్ · కల్పిత డేటా · EN · PLN',
  mr:'पेमेंटच्या सूचनांची नमुना स्क्रीन · काल्पनिक डेटा · EN · PLN',
  tr:'Örnek ödeme önerileri ekranı · Hayalî veriler · EN · PLN',
  ur:'ادائیگی کی تجاویز کی نمونہ اسکرین · فرضی ڈیٹا · EN · PLN',
  vi:'Màn hình mẫu gợi ý thanh toán · Dữ liệu hư cấu · EN · PLN',
  ta:'பணம் செலுத்தல் பரிந்துரைகளின் மாதிரித் திரை · கற்பனைத் தரவுகள் · EN · PLN',
  it:'Esempio di schermata dei suggerimenti di pagamento · Dati fittizi · EN · PLN',
  fa:'نمونهٔ صفحهٔ پیشنهادهای پرداخت · داده‌های خیالی · EN · PLN',
  sw:'Mfano wa skrini ya mapendekezo ya malipo · Data iliyobuniwa · EN · PLN',
  ms:'Contoh skrin cadangan pembayaran · Data rekaan · EN · PLN',
};
const root=new URL('../',import.meta.url);
const read=name=>readFileSync(new URL(name,root),'utf8');
const write=(name,value)=>writeFileSync(new URL(name,root),value,'utf8');
const json=name=>JSON.parse(read(name));
const writeJson=(name,value)=>write(name,JSON.stringify(value,null,2)+'\n');
const codes=Object.keys(json('language-registry.json'));
if(codes.length!==Object.keys(hints).length||codes.some(code=>!hints[code]||!paymentNotes[code]))throw Error('Missing feature preview copy');
const landing=read('landing.js');
const start=landing.indexOf('  const dictionaries'),end=landing.indexOf('  const videoSlides');
if(start<0||end<=start)throw Error('Missing source dictionaries');
const home=vm.runInNewContext(landing.slice(start,end)+';dictionaries;');
const source=json('qa/artifacts/localization/source.json');
for(const lang of codes){
  const base=Object.hasOwn(home,lang);
  const locale=base?null:json('locales/'+lang+'.json');
  const dictionary=base?home[lang]:locale.home;
  const note=dictionary.storyDemo.split(' · ')[0];
  if(note===dictionary.storyDemo)throw Error('Missing demo-data disclosure: '+lang);
  Object.assign(dictionary,{featurePreviewHint:hints[lang],featurePreviewNote:note,featurePaymentPreviewNote:paymentNotes[lang]});
  if(lang==='en')source.home=dictionary;
  if(locale)writeJson('locales/'+lang+'.json',locale);
}
write('landing.js',landing.slice(0,start)+'  const dictionaries = '+JSON.stringify(home,null,2)+';\n'+landing.slice(end));
writeJson('qa/artifacts/localization/source.json',source);
console.log('Localized feature card guidance in '+codes.length+' languages.');
