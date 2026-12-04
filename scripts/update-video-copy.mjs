import {readFileSync, writeFileSync} from 'node:fs';
import vm from 'node:vm';

// Keep the embedded presentation understandable before it loads any third-party
// content. Order: video kicker, title, intro, play, disclosure, fallback, iframe title.
const rows={
  pl:['Film','Zobacz KOVA w akcji','Obejrzyj krótką prezentację aplikacji KOVA bezpośrednio na tej stronie.','Odtwórz film','Odtwarzacz YouTube łączy się z Google dopiero po kliknięciu przycisku. YouTube może wtedy używać plików cookie lub zapisywać dane w przeglądarce.','Obejrzyj na YouTube','KOVA — prezentacja aplikacji na YouTube'],
  en:['Video','See KOVA in action','Watch a short introduction to the KOVA app right here on this page.','Play video','The YouTube player connects to Google only after you click the button. YouTube may then use cookies or store data in your browser.','Watch on YouTube','KOVA — app presentation on YouTube'],
  ru:['Видео','Посмотрите KOVA в действии','Посмотрите короткую презентацию приложения KOVA прямо на этой странице.','Воспроизвести видео','Проигрыватель YouTube подключается к Google только после нажатия кнопки. После этого YouTube может использовать файлы cookie или сохранять данные в браузере.','Смотреть на YouTube','KOVA — презентация приложения на YouTube'],
  uk:['Відео','Погляньте на KOVA в дії','Перегляньте коротку презентацію застосунку KOVA просто на цій сторінці.','Відтворити відео','Програвач YouTube підключається до Google лише після натискання кнопки. Після цього YouTube може використовувати файли cookie або зберігати дані в браузері.','Переглянути на YouTube','KOVA — презентація застосунку на YouTube'],
  zh:['视频','看看 KOVA 如何运作','直接在此页面观看 KOVA 应用的简短介绍。','播放视频','只有点击按钮后，YouTube 播放器才会连接到 Google。届时 YouTube 可能会使用 Cookie 或在浏览器中存储数据。','在 YouTube 上观看','KOVA 应用的 YouTube 介绍视频'],
  yue:['影片','睇吓 KOVA 點樣運作','直接喺呢個網頁睇 KOVA 應用程式嘅簡短介紹。','播放影片','撳掣之後，YouTube 播放器先會連接 Google。之後 YouTube 可能會使用 Cookie 或喺瀏覽器儲存資料。','喺 YouTube 觀看','KOVA 應用程式嘅 YouTube 介紹影片'],
  es:['Vídeo','Descubre KOVA en acción','Mira una breve presentación de la aplicación KOVA directamente en esta página.','Reproducir vídeo','El reproductor de YouTube solo se conecta con Google al pulsar el botón. A partir de ese momento, YouTube puede usar cookies o guardar datos en el navegador.','Ver en YouTube','KOVA — presentación de la aplicación en YouTube'],
  ar:['فيديو','شاهد KOVA أثناء الاستخدام','شاهد عرضًا قصيرًا لتطبيق KOVA مباشرةً على هذه الصفحة.','تشغيل الفيديو','لا يتصل مشغّل YouTube بخدمة Google إلا بعد النقر على الزر. وقد يستخدم YouTube بعدها ملفات تعريف الارتباط أو يخزن بيانات في متصفحك.','المشاهدة على YouTube','KOVA — عرض التطبيق على YouTube'],
  hi:['वीडियो','KOVA को काम करते देखें','इसी पेज पर KOVA ऐप का छोटा परिचय देखें।','वीडियो चलाएँ','YouTube प्लेयर बटन पर क्लिक करने के बाद ही Google से जुड़ता है। इसके बाद YouTube कुकी का उपयोग कर सकता है या आपके ब्राउज़र में डेटा सहेज सकता है।','YouTube पर देखें','KOVA — YouTube पर ऐप का परिचय'],
  bn:['ভিডিও','KOVA কীভাবে কাজ করে দেখুন','এই পৃষ্ঠাতেই KOVA অ্যাপের সংক্ষিপ্ত পরিচিতি দেখুন।','ভিডিও চালান','বোতামে ক্লিক করার পরেই YouTube প্লেয়ার Google-এর সঙ্গে সংযোগ করে। এরপর YouTube কুকি ব্যবহার করতে পারে বা আপনার ব্রাউজারে তথ্য সংরক্ষণ করতে পারে।','YouTube-এ দেখুন','KOVA — YouTube-এ অ্যাপের পরিচিতি'],
  pt:['Vídeo','Veja o KOVA em ação','Assista a uma breve apresentação do aplicativo KOVA diretamente nesta página.','Reproduzir vídeo','O player do YouTube só se conecta ao Google após o clique no botão. A partir daí, o YouTube pode usar cookies ou armazenar dados no seu navegador.','Assistir no YouTube','KOVA — apresentação do aplicativo no YouTube'],
  ja:['動画','KOVA の使い方を見る','このページで KOVA アプリの短い紹介動画をご覧ください。','動画を再生','ボタンを押した後にのみ、YouTube プレーヤーが Google に接続します。その後、YouTube が Cookie を使用したり、ブラウザーにデータを保存したりする場合があります。','YouTube で見る','KOVA — YouTube のアプリ紹介動画'],
  pnb:['ویڈیو','ویکھو KOVA کیویں کم کردا اے','ایس صفحے تے ای KOVA ایپ دی چھوٹی جیہی پیشکش ویکھو۔','ویڈیو چلاؤ','بٹن دباؤن توں بعد ای YouTube پلیئر Google نال جڑدا اے۔ فیر YouTube کوکیاں ورت سکدا اے یا تہاڈے براؤزر وچ ڈیٹا رکھ سکدا اے۔','YouTube تے ویکھو','KOVA — YouTube تے ایپ دی پیشکش'],
  jv:['Video','Delengen KOVA nalika digunakake','Tonton presentasi cekak aplikasi KOVA langsung ing kaca iki.','Puter video','Pamuter YouTube nyambung menyang Google mung sawise tombol diklik. Sawise kuwi, YouTube bisa nggunakake kuki utawa nyimpen data ing browser.','Tonton ing YouTube','KOVA — presentasi aplikasi ing YouTube'],
  ko:['동영상','KOVA가 작동하는 모습을 확인하세요','이 페이지에서 바로 KOVA 앱의 짧은 소개 영상을 보세요.','동영상 재생','YouTube 플레이어는 버튼을 클릭한 후에만 Google에 연결됩니다. 이후 YouTube가 쿠키를 사용하거나 브라우저에 데이터를 저장할 수 있습니다.','YouTube에서 보기','KOVA — YouTube 앱 소개 영상'],
  de:['Video','Erlebe KOVA in Aktion','Sieh dir direkt auf dieser Seite eine kurze Vorstellung der KOVA-App an.','Video abspielen','Der YouTube-Player verbindet sich erst nach dem Klick auf die Schaltfläche mit Google. Danach kann YouTube Cookies verwenden oder Daten im Browser speichern.','Auf YouTube ansehen','KOVA — App-Vorstellung auf YouTube'],
  fr:['Vidéo','Découvrez KOVA en action','Regardez une courte présentation de l’application KOVA directement sur cette page.','Lire la vidéo','Le lecteur YouTube se connecte à Google uniquement après un clic sur le bouton. YouTube peut ensuite utiliser des cookies ou stocker des données dans votre navigateur.','Regarder sur YouTube','KOVA — présentation de l’application sur YouTube'],
  te:['వీడియో','KOVA ఎలా పనిచేస్తుందో చూడండి','ఈ పేజీలోనే KOVA యాప్‌ చిన్న పరిచయాన్ని చూడండి.','వీడియోను ప్లే చేయండి','బటన్‌ను నొక్కిన తర్వాత మాత్రమే YouTube ప్లేయర్ Googleకు కనెక్ట్ అవుతుంది. ఆ తర్వాత YouTube కుకీలను ఉపయోగించవచ్చు లేదా మీ బ్రౌజర్‌లో డేటాను నిల్వ చేయవచ్చు.','YouTubeలో చూడండి','KOVA — YouTubeలో యాప్‌ పరిచయం'],
  mr:['व्हिडिओ','KOVA कसे काम करते ते पाहा','याच पृष्ठावर KOVA ॲपचा छोटा परिचय पाहा.','व्हिडिओ सुरू करा','बटणावर क्लिक केल्यानंतरच YouTube प्लेअर Google शी जोडला जातो. त्यानंतर YouTube कुकीज वापरू शकते किंवा तुमच्या ब्राउझरमध्ये डेटा जतन करू शकते.','YouTube वर पाहा','KOVA — YouTube वर ॲपचा परिचय'],
  tr:['Video','KOVA’yı iş başında görün','KOVA uygulamasının kısa tanıtımını doğrudan bu sayfada izleyin.','Videoyu oynat','YouTube oynatıcısı yalnızca düğmeye tıkladığınızda Google’a bağlanır. Bundan sonra YouTube çerez kullanabilir veya tarayıcınızda veri depolayabilir.','YouTube’da izle','KOVA — YouTube uygulama tanıtımı'],
  ur:['ویڈیو','دیکھیں KOVA کیسے کام کرتی ہے','اسی صفحے پر KOVA ایپ کا مختصر تعارف دیکھیں۔','ویڈیو چلائیں','YouTube پلیئر بٹن پر کلک کرنے کے بعد ہی Google سے جڑتا ہے۔ اس کے بعد YouTube کوکیز استعمال کر سکتا ہے یا آپ کے براؤزر میں ڈیٹا محفوظ کر سکتا ہے۔','YouTube پر دیکھیں','KOVA — YouTube پر ایپ کا تعارف'],
  vi:['Video','Xem KOVA hoạt động như thế nào','Xem video giới thiệu ngắn về ứng dụng KOVA ngay trên trang này.','Phát video','Trình phát YouTube chỉ kết nối với Google sau khi bạn nhấn nút. Sau đó, YouTube có thể sử dụng cookie hoặc lưu dữ liệu trong trình duyệt của bạn.','Xem trên YouTube','KOVA — video giới thiệu ứng dụng trên YouTube'],
  ta:['காணொளி','KOVA எப்படிச் செயல்படுகிறது என்பதைப் பாருங்கள்','இந்தப் பக்கத்திலேயே KOVA செயலியின் சிறிய அறிமுகத்தைக் காணுங்கள்.','காணொளியை இயக்கவும்','பொத்தானைக் கிளிக் செய்த பிறகே YouTube இயக்கி Google உடன் இணைகிறது. அதன் பிறகு YouTube குக்கிகளைப் பயன்படுத்தலாம் அல்லது உங்களது உலாவியில் தரவுகளைச் சேமிக்கலாம்.','YouTube இல் பார்க்கவும்','KOVA — YouTube இல் செயலியின் அறிமுகம்'],
  it:['Video','Guarda KOVA in azione','Guarda una breve presentazione dell’app KOVA direttamente su questa pagina.','Riproduci il video','Il lettore di YouTube si connette a Google solo dopo aver premuto il pulsante. Da quel momento, YouTube può utilizzare cookie o memorizzare dati nel browser.','Guarda su YouTube','KOVA — presentazione dell’app su YouTube'],
  fa:['ویدیو','ببینید KOVA چگونه کار می‌کند','معرفی کوتاه برنامهٔ KOVA را مستقیماً در همین صفحه تماشا کنید.','پخش ویدیو','پخش‌کنندهٔ YouTube فقط پس از کلیک روی دکمه به Google متصل می‌شود. از آن پس ممکن است YouTube از کوکی استفاده کند یا داده‌هایی را در مرورگر شما ذخیره کند.','تماشا در YouTube','KOVA — معرفی برنامه در YouTube'],
  sw:['Video','Tazama jinsi KOVA inavyofanya kazi','Tazama video fupi ya kutambulisha programu ya KOVA moja kwa moja kwenye ukurasa huu.','Cheza video','Kicheza video cha YouTube huunganishwa na Google baada tu ya kubofya kitufe. Kisha YouTube inaweza kutumia vidakuzi au kuhifadhi data kwenye kivinjari chako.','Tazama kwenye YouTube','KOVA — utambulisho wa programu kwenye YouTube'],
  ms:['Video','Lihat cara KOVA berfungsi','Tonton pengenalan ringkas aplikasi KOVA terus pada halaman ini.','Mainkan video','Pemain YouTube hanya menyambung kepada Google selepas anda mengklik butang. Selepas itu, YouTube mungkin menggunakan kuki atau menyimpan data dalam pelayar anda.','Tonton di YouTube','KOVA — pengenalan aplikasi di YouTube'],
};
// The watch gallery and photo lightbox still show screenshots.
// Order: watch gallery heading, app-screen lightbox label, optional video action.
const labels={
  pl:['Ekrany','Ekrany aplikacji','Zobacz film'],
  en:['Screens','App screens','See the video'],
  ru:['Экраны','Экраны приложения','Посмотреть видео'],
  uk:['Екрани','Екрани застосунку','Переглянути відео'],
  zh:['界面','应用界面','观看视频'],
  yue:['畫面','應用程式畫面','睇影片'],
  es:['Pantallas','Pantallas de la aplicación','Ver el vídeo'],
  ar:['الشاشات','شاشات التطبيق','شاهد الفيديو'],
  hi:['स्क्रीन','ऐप की स्क्रीन','वीडियो देखें'],
  bn:['স্ক্রিন','অ্যাপের স্ক্রিন','ভিডিওটি দেখুন'],
  pt:['Telas','Telas do aplicativo','Ver o vídeo'],
  ja:['画面','アプリの画面','動画を見る'],
  pnb:['سکریناں','ایپ دیاں سکریناں','ویڈیو ویکھو'],
  jv:['Layar','Layar aplikasi','Delengen video'],
  ko:['화면','앱 화면','동영상 보기'],
  de:['Screenshots','App-Bildschirme','Video ansehen'],
  fr:['Écrans','Écrans de l’application','Voir la vidéo'],
  te:['స్క్రీన్‌లు','యాప్ స్క్రీన్‌లు','వీడియో చూడండి'],
  mr:['स्क्रीन','ॲपच्या स्क्रीन','व्हिडिओ पाहा'],
  tr:['Ekranlar','Uygulama ekranları','Videoyu izle'],
  ur:['اسکرینیں','ایپ کی اسکرینیں','ویڈیو دیکھیں'],
  vi:['Màn hình','Màn hình ứng dụng','Xem video'],
  ta:['திரைகள்','செயலியின் திரைகள்','காணொளியைக் காணுங்கள்'],
  it:['Schermate','Schermate dell’app','Guarda il video'],
  fa:['صفحه‌ها','صفحه‌های برنامه','تماشای ویدیو'],
  sw:['Skrini','Skrini za programu','Tazama video'],
  ms:['Skrin','Skrin aplikasi','Tonton video'],
};
const closePlayer={
  pl:'Zamknij odtwarzacz',
  en:'Close player',
  ru:'Закрыть проигрыватель',
  uk:'Закрити програвач',
  zh:'关闭播放器',
  yue:'關閉播放器',
  es:'Cerrar reproductor',
  ar:'إغلاق المشغّل',
  hi:'प्लेयर बंद करें',
  bn:'প্লেয়ার বন্ধ করুন',
  pt:'Fechar player',
  ja:'プレーヤーを閉じる',
  pnb:'پلیئر بند کرو',
  jv:'Tutup pamuter',
  ko:'플레이어 닫기',
  de:'Player schließen',
  fr:'Fermer le lecteur',
  te:'ప్లేయర్‌ను మూసివేయండి',
  mr:'प्लेअर बंद करा',
  tr:'Oynatıcıyı kapat',
  ur:'پلیئر بند کریں',
  vi:'Đóng trình phát',
  ta:'இயக்கியை மூடவும்',
  it:'Chiudi il lettore',
  fa:'بستن پخش‌کننده',
  sw:'Funga kicheza video',
  ms:'Tutup pemain video',
};
// Inline playback depends on YouTube and the live site's hosting headers. Do
// not promise that it will work; the ordinary YouTube link stays available.
const videoAvailability={
  pl:['Obejrzyj krótką prezentację aplikacji KOVA.','Odtwarzanie bezpośrednio na stronie jest obecnie niedostępne. Film możesz obejrzeć na YouTube.'],
  en:['Watch a short introduction to KOVA.','Playback on this website is currently unavailable. You can watch the video on YouTube.'],
  ru:['Посмотрите короткую презентацию приложения KOVA.','Воспроизведение на этом сайте пока недоступно. Видео можно посмотреть на YouTube.'],
  uk:['Перегляньте коротку презентацію застосунку KOVA.','Відтворення безпосередньо на цьому сайті наразі недоступне. Ви можете переглянути відео на YouTube.'],
  zh:['观看 KOVA 应用的简短介绍。','目前无法直接在此网站播放视频。你可以在 YouTube 上观看。'],
  yue:['睇吓 KOVA 應用程式嘅簡短介紹。','目前未可以直接喺呢個網站播放影片。你可以去 YouTube 觀看。'],
  es:['Mira una breve presentación de la aplicación KOVA.','La reproducción en este sitio web no está disponible en este momento. Puedes ver el vídeo en YouTube.'],
  ar:['شاهد عرضًا قصيرًا لتطبيق KOVA.','التشغيل مباشرةً على هذا الموقع غير متاح حاليًا. يمكنك مشاهدة الفيديو على YouTube.'],
  hi:['KOVA ऐप का छोटा परिचय देखें।','इस वेबसाइट पर अभी वीडियो चलाना उपलब्ध नहीं है। आप इसे YouTube पर देख सकते हैं।'],
  bn:['KOVA অ্যাপের সংক্ষিপ্ত পরিচিতি দেখুন।','এই ওয়েবসাইটে সরাসরি ভিডিও চালানো এখন সম্ভব নয়। আপনি YouTube-এ ভিডিওটি দেখতে পারেন।'],
  pt:['Assista a uma breve apresentação do aplicativo KOVA.','A reprodução diretamente neste site está indisponível no momento. Você pode assistir ao vídeo no YouTube.'],
  ja:['KOVA アプリの短い紹介動画をご覧ください。','現在、このサイト上では動画を再生できません。YouTube でご覧いただけます。'],
  pnb:['KOVA ایپ دی چھوٹی جیہی پیشکش ویکھو۔','فی الحال ایس ویب سائٹ اُتے ویڈیو نہیں چل سکدی۔ تسی ویڈیو YouTube تے ویکھ سکدے او۔'],
  jv:['Tonton presentasi cekak aplikasi KOVA.','Saiki video ora bisa diputer langsung ing situs iki. Sampeyan bisa nonton video ing YouTube.'],
  ko:['KOVA 앱의 짧은 소개 영상을 보세요.','현재 이 웹사이트에서 동영상을 재생할 수 없습니다. YouTube에서 동영상을 시청할 수 있습니다.'],
  de:['Sieh dir eine kurze Vorstellung der KOVA-App an.','Die Wiedergabe direkt auf dieser Website ist zurzeit nicht verfügbar. Du kannst das Video auf YouTube ansehen.'],
  fr:['Regardez une courte présentation de l’application KOVA.','La lecture directement sur ce site est actuellement indisponible. Vous pouvez regarder la vidéo sur YouTube.'],
  te:['KOVA యాప్‌ చిన్న పరిచయాన్ని చూడండి.','ప్రస్తుతం ఈ వెబ్‌సైట్‌లో నేరుగా వీడియోను ప్లే చేయడం అందుబాటులో లేదు. YouTubeలో వీడియోను చూడవచ్చు.'],
  mr:['KOVA ॲपचा छोटा परिचय पाहा.','या वेबसाइटवर सध्या व्हिडिओ थेट पाहता येत नाही. तुम्ही तो YouTube वर पाहू शकता.'],
  tr:['KOVA uygulamasının kısa tanıtımını izleyin.','Şu anda bu web sitesinde doğrudan oynatma kullanılamıyor. Videoyu YouTube’da izleyebilirsiniz.'],
  ur:['KOVA ایپ کا مختصر تعارف دیکھیں۔','اس ویب سائٹ پر فی الحال ویڈیو براہِ راست نہیں چل سکتی۔ آپ اسے YouTube پر دیکھ سکتے ہیں۔'],
  vi:['Xem video giới thiệu ngắn về ứng dụng KOVA.','Hiện chưa thể phát video trực tiếp trên trang web này. Bạn có thể xem video trên YouTube.'],
  ta:['KOVA செயலியின் சிறிய அறிமுகத்தைக் காணுங்கள்.','தற்போது இந்த இணையதளத்தில் நேரடியாகக் காணொளியை இயக்க முடியாது. YouTube இல் காணொளியைக் காணலாம்.'],
  it:['Guarda una breve presentazione dell’app KOVA.','La riproduzione direttamente su questo sito non è al momento disponibile. Puoi guardare il video su YouTube.'],
  fa:['معرفی کوتاه برنامهٔ KOVA را تماشا کنید.','پخش مستقیم ویدیو در این وب‌سایت در حال حاضر در دسترس نیست. می‌توانید ویدیو را در YouTube تماشا کنید.'],
  sw:['Tazama video fupi ya kutambulisha programu ya KOVA.','Kwa sasa video haiwezi kuchezwa moja kwa moja kwenye tovuti hii. Unaweza kuitazama kwenye YouTube.'],
  ms:['Tonton pengenalan ringkas aplikasi KOVA.','Buat masa ini, video tidak dapat dimainkan terus di laman ini. Anda boleh menonton video di YouTube.'],
};

const root=new URL('../',import.meta.url);
const read=name=>readFileSync(new URL(name,root),'utf8');
const write=(name,value)=>writeFileSync(new URL(name,root),value,'utf8');
const json=name=>JSON.parse(read(name));
const writeJson=(name,value)=>write(name,JSON.stringify(value,null,2)+'\n');
const addCookieDisclosure=(html,privacy)=>{
  const marker='data-youtube-privacy-disclosure';
  const card='<article class="document-card" '+marker+'><h2>YouTube</h2><p>'+privacy+'</p></article>';
  if(html.includes(marker))return html.replace(/<article\b[^>]*\bdata-youtube-privacy-disclosure[^>]*>[\s\S]*?<\/article>/,()=>card);
  const next='<article class="document-card wide">';
  if(!html.includes(next))throw Error('Missing document card insertion marker');
  return html.replace(next,()=>card+next);
};
const appendDisclosure=(text,privacy)=>text.endsWith(privacy)?text:text+' '+privacy;
const updateWebsiteDisclosure=(locale,privacy)=>{
  locale.cookies=addCookieDisclosure(locale.cookies,privacy);
  locale.legal.analyticsCopy=appendDisclosure(locale.legal.analyticsCopy,privacy);
  locale.projects.security.cards[4][1]=appendDisclosure(locale.projects.security.cards[4][1],privacy);
};
const codes=Object.keys(json('language-registry.json'));
if(codes.length!==Object.keys(rows).length||codes.some(c=>rows[c]?.length!==7||labels[c]?.length!==3||!closePlayer[c]||videoAvailability[c]?.length!==2)) throw Error('Missing localized video copy');
const landing=read('landing.js');
const start=landing.indexOf('  const dictionaries'),end=landing.indexOf('  const videoSlides');
if(start<0||end<=start)throw Error('Missing source dictionaries');
const home=vm.runInNewContext(landing.slice(start,end)+';dictionaries;');
const source=json('qa/artifacts/localization/source.json');
for(const lang of codes){
  const [videoKicker,videoTitle,,videoPlay,videoPrivacy,videoWatch,videoFrameTitle]=rows[lang];
  const [videoCopy,videoUnavailable]=videoAvailability[lang];
  const base=Object.hasOwn(home,lang);
  const locale=base?null:json('locales/'+lang+'.json');
  const dictionary=base?home[lang]:locale.home;
  const [wearGalleryTitle,galleryTitle,videoAction]=labels[lang];
  Object.assign(dictionary,{videoKicker,videoTitle,videoCopy,videoUnavailable,videoPlay,videoPrivacy,videoWatch,videoFrameTitle,videoStop:closePlayer[lang],wearGalleryTitle,galleryTitle,videoAction});
  dictionary.faqWebsiteA=appendDisclosure(dictionary.faqWebsiteA,videoPrivacy);
  if(base){
    if(lang==='en'){
      source.home=dictionary;
      updateWebsiteDisclosure(source,videoPrivacy);
    }
  }else{
    updateWebsiteDisclosure(locale,videoPrivacy);
    writeJson('locales/'+lang+'.json',locale);
  }
}
write('landing.js',landing.slice(0,start)+'  const dictionaries = '+JSON.stringify(home,null,2)+';\n'+landing.slice(end));
writeJson('qa/artifacts/localization/source.json',source);
console.log('Localized video presentation copy in '+codes.length+' languages.');
