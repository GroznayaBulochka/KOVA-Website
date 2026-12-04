import {readFileSync, writeFileSync} from 'node:fs';
import vm from 'node:vm';

// Keep the Alpha access explanation consistent across the localized landing
// pages, the current status page and search snippets. The Play testing URL
// itself is controlled by the release configuration, not by translations.
const rows={
  pl:['Dołącz do testów alfa','Poproś o dostęp e-mailem','Testy alfa','Zamknięte testy alfa KOVA',"Zamknięte testy alfa KOVA na telefon w Google Play — dostęp dla zatwierdzonych kont.",'Otwórz link do testów w Google Play na koncie, które ma do nich dostęp. Jeśli nie możesz dołączyć, napisz na contact@kovacompass.app, podając adres używany w Google Play. Nie wysyłaj haseł ani danych finansowych.','Aplikacja nie jest jeszcze dostępna publicznie.'],
  en:['Join the alpha test','Request access by email','Alpha testing','KOVA closed alpha test',"KOVA’s closed phone alpha on Google Play is open to approved accounts.",'Open the Google Play testing link with an account that has access. If you cannot join, email contact@kovacompass.app with the address you use for Google Play. Do not send passwords or financial details.','The app is not publicly available yet.'],
  ru:['Присоединиться к альфа-тесту','Запросить доступ по почте','Альфа-тест','Закрытое альфа-тестирование KOVA',"Закрытая альфа-версия KOVA для телефона доступна в Google Play участникам с одобренными аккаунтами.",'Откройте ссылку на тест в Google Play с аккаунта, у которого есть доступ. Если не удаётся присоединиться, напишите на contact@kovacompass.app, указав адрес, который используете в Google Play. Не отправляйте пароли или финансовые данные.','Приложение пока недоступно для публичного скачивания.'],
  uk:['Приєднатися до альфа-тесту','Запросити доступ поштою','Альфа-тест','Закрите альфа-тестування KOVA',"Закрита альфа-версія KOVA для телефона доступна в Google Play учасникам зі схваленими обліковими записами.",'Відкрийте посилання на тест у Google Play з облікового запису, який має доступ. Якщо не можете приєднатися, напишіть на contact@kovacompass.app, вказавши адресу, яку використовуєте в Google Play. Не надсилайте паролі чи фінансові дані.','Застосунок ще не доступний для публічного завантаження.'],
  zh:['加入 Alpha 测试','通过邮件申请访问','Alpha 测试','KOVA 封闭 Alpha 测试',"KOVA 手机版正在 Google Play 进行封闭 Alpha 测试，仅限获准的账户参加。",'请使用有权限的账号打开 Google Play 测试链接。如果无法加入，请发送邮件至 contact@kovacompass.app，并注明你在 Google Play 使用的邮箱地址。请勿发送密码或财务数据。','应用尚未公开发布。'],
  yue:['加入 Alpha 測試','電郵申請測試資格','Alpha 測試','KOVA 封閉 Alpha 測試',"KOVA 手機版正喺 Google Play 做封閉 Alpha 測試，只限獲批嘅帳戶參加。",'請用有權限嘅帳戶打開 Google Play 測試連結。如果加入唔到，請電郵 contact@kovacompass.app，同時寫低你喺 Google Play 用嘅電郵地址。唔好傳送密碼或財務資料。','應用程式仲未公開推出。'],
  es:['Únete a la prueba alfa','Solicitar acceso por correo','Prueba alfa','Prueba alfa cerrada de KOVA',"La prueba alfa cerrada de KOVA para teléfonos está disponible en Google Play para las cuentas autorizadas.",'Abre el enlace de prueba de Google Play con una cuenta que tenga acceso. Si no puedes unirte, escribe a contact@kovacompass.app indicando el correo que usas en Google Play. No envíes contraseñas ni datos financieros.','La aplicación aún no está disponible públicamente.'],
  ar:['انضم إلى اختبار ألفا','اطلب الوصول عبر البريد','اختبار ألفا','اختبار ألفا المغلق لتطبيق KOVA',"اختبار ألفا المغلق لتطبيق KOVA على الهواتف في Google Play متاح للحسابات المعتمدة فقط.",'افتح رابط الاختبار في Google Play باستخدام حساب لديه صلاحية الوصول. إذا لم تتمكن من الانضمام، راسلنا على contact@kovacompass.app مع ذكر البريد الإلكتروني الذي تستخدمه في Google Play. لا ترسل كلمات مرور أو بيانات مالية.','التطبيق غير متاح للجمهور بعد.'],
  hi:['अल्फ़ा परीक्षण में शामिल हों','ईमेल से पहुँच का अनुरोध करें','अल्फ़ा परीक्षण','KOVA का बंद अल्फ़ा परीक्षण',"फ़ोन के लिए KOVA का बंद अल्फ़ा परीक्षण Google Play पर सिर्फ़ स्वीकृत खातों के लिए है।",'Google Play परीक्षण लिंक उस खाते से खोलें जिसे परीक्षण की अनुमति है। शामिल न हो पाने पर Google Play में इस्तेमाल होने वाला ईमेल पता बताते हुए contact@kovacompass.app पर लिखें। पासवर्ड या वित्तीय जानकारी न भेजें।','ऐप अभी सार्वजनिक रूप से उपलब्ध नहीं है।'],
  bn:['আলফা পরীক্ষায় যোগ দিন','ইমেইলে প্রবেশাধিকার চান','আলফা পরীক্ষা','KOVA-র সীমিত আলফা পরীক্ষা',"ফোনের জন্য KOVA-এর সীমিত আলফা পরীক্ষা Google Play-এ শুধু অনুমোদিত অ্যাকাউন্টের জন্য চালু আছে।",'যে অ্যাকাউন্টের অনুমতি আছে তা দিয়ে Google Play-এর পরীক্ষার লিঙ্ক খুলুন। যোগ দিতে না পারলে Google Play-এ ব্যবহৃত ইমেইল ঠিকানা জানিয়ে contact@kovacompass.app-এ লিখুন। পাসওয়ার্ড বা আর্থিক তথ্য পাঠাবেন না।','অ্যাপটি এখনও সবার জন্য উন্মুক্ত নয়।'],
  pt:['Participar do teste alfa','Solicitar acesso por e-mail','Teste alfa','Teste alfa fechado da KOVA',"O teste alfa fechado do KOVA para celulares está disponível no Google Play para contas autorizadas.",'Abra o link de testes do Google Play com uma conta que tenha acesso. Se não conseguir participar, escreva para contact@kovacompass.app informando o e-mail que usa no Google Play. Não envie senhas nem dados financeiros.','O aplicativo ainda não está disponível ao público.'],
  ja:['アルファテストに参加','メールでアクセスを申請','アルファテスト','KOVA クローズドアルファテスト',"KOVA スマートフォン版の Google Play クローズドアルファテストには、承認されたアカウントで参加できます。",'参加権限のあるアカウントで Google Play のテストリンクを開いてください。参加できない場合は、Google Play で使用するメールアドレスを添えて contact@kovacompass.app にご連絡ください。パスワードや金融情報は送信しないでください。','アプリはまだ一般公開されていません。'],
  pnb:['الفا آزمائش وچ شامل ہوو','ای میل راہیں رسائی منگو','الفا آزمائش','KOVA دی بند الفا آزمائش',"Google Play اُتے فون لئی KOVA دا بند الفا ٹیسٹ صرف منظورشدہ کھاتیاں لئی اے۔",'Google Play دا آزمائش لنک ایسے کھاتے نال کھولو جیہدے کول اجازت اے۔ جے شامل نہیں ہو سکدے، Google Play وچ ورتیا جان والا ای میل پتہ دس کے contact@kovacompass.app تے لکھو۔ پاس ورڈ یا مالی جانکاری نہ گھلو۔','ایپ ہجے عوام لئی دستیاب نہیں۔'],
  jv:['Melu tes alfa','Nyuwun akses liwat email','Tes alfa','Tes alfa winates KOVA',"Tes alfa tertutup KOVA kanggo telpon ing Google Play mung bisa diakses nganggo akun sing wis disetujoni.",'Bukak pranala tes Google Play nganggo akun sing duwe akses. Yen ora bisa melu, kirim email menyang contact@kovacompass.app lan tulis alamat email sing digunakake ing Google Play. Aja ngirim sandhi utawa data keuangan.','Aplikasi iki durung kasedhiya kanggo umum.'],
  ko:['알파 테스트 참여','이메일로 접근 권한 요청','알파 테스트','KOVA 비공개 알파 테스트',"휴대전화용 KOVA의 Google Play 비공개 알파 테스트에는 승인된 계정으로 참여할 수 있습니다.",'접근 권한이 있는 계정으로 Google Play 테스트 링크를 여세요. 참여할 수 없다면 Google Play에서 사용하는 이메일 주소를 명시해 contact@kovacompass.app으로 문의하세요. 비밀번호나 금융 정보는 보내지 마세요.','앱은 아직 일반에 공개되지 않았습니다.'],
  de:['Am Alpha-Test teilnehmen','Zugang per E-Mail anfragen','Alpha-Test','Geschlossener Alpha-Test von KOVA',"Die geschlossene Alpha von KOVA für Smartphones ist bei Google Play für freigeschaltete Konten verfügbar.",'Öffne den Google-Play-Testlink mit einem Konto, das Zugriff hat. Falls du nicht teilnehmen kannst, schreibe an contact@kovacompass.app und nenne deine für Google Play verwendete E-Mail-Adresse. Sende keine Passwörter oder Finanzdaten.','Die App ist noch nicht öffentlich verfügbar.'],
  fr:['Participer au test alpha','Demander un accès par e-mail','Test alpha','Test alpha fermé de KOVA',"L’alpha fermée de KOVA pour téléphone est accessible sur Google Play aux comptes autorisés.",'Ouvre le lien de test Google Play avec un compte qui y a accès. Si tu ne peux pas participer, écris à contact@kovacompass.app en indiquant l’adresse utilisée sur Google Play. N’envoie pas de mots de passe ni de données financières.','L’application n’est pas encore accessible au public.'],
  te:['ఆల్ఫా పరీక్షలో చేరండి','ఈమెయిల్ ద్వారా యాక్సెస్ కోరండి','ఆల్ఫా పరీక్ష','KOVA పరిమిత ఆల్ఫా పరీక్ష',"ఫోన్‌ల కోసం KOVA నిర్వహించే Google Play క్లోజ్డ్ ఆల్ఫా పరీక్ష ఆమోదం పొందిన ఖాతాలకు మాత్రమే అందుబాటులో ఉంది.",'అనుమతి ఉన్న ఖాతాతో Google Play పరీక్ష లింక్‌ను తెరవండి. చేరలేకపోతే, Google Playలో ఉపయోగించే ఈమెయిల్ చిరునామాను పేర్కొంటూ contact@kovacompass.appకు ఈమెయిల్ చేయండి. పాస్‌వర్డ్‌లు లేదా ఆర్థిక వివరాలు పంపవద్దు.','యాప్ ఇంకా ప్రజలకు అందుబాటులో లేదు.'],
  mr:['अल्फा चाचणीत सहभागी व्हा','ईमेलद्वारे प्रवेशाची विनंती करा','अल्फा चाचणी','KOVA ची मर्यादित अल्फा चाचणी',"फोनसाठी KOVA ची Google Play वरील बंद अल्फा चाचणी फक्त मान्यताप्राप्त खात्यांसाठी आहे.",'प्रवेश असलेल्या खात्यातून Google Play चाचणीची लिंक उघडा. सहभागी होता येत नसल्यास, Google Play साठी वापरत असलेला ईमेल पत्ता नमूद करून contact@kovacompass.app वर लिहा. पासवर्ड किंवा आर्थिक माहिती पाठवू नका.','ॲप अद्याप सार्वजनिकपणे उपलब्ध नाही.'],
  tr:['Alfa testine katıl','E-postayla erişim iste','Alfa testi','KOVA kapalı alfa testi',"KOVA telefon uygulamasının Google Play’deki kapalı alfa testine yalnızca onaylı hesaplar katılabilir.",'Google Play test bağlantısını erişim izni olan hesabınla aç. Katılamıyorsan Google Play’de kullandığın e-posta adresini belirterek contact@kovacompass.app adresine yaz. Şifre veya finansal bilgi gönderme.','Uygulama henüz herkese açık değil.'],
  ur:['الفا آزمائش میں شامل ہوں','ای میل سے رسائی کی درخواست کریں','الفا آزمائش','KOVA کی بند الفا آزمائش',"Google Play پر فون کے لیے KOVA کی بند الفا آزمائش صرف منظور شدہ اکاؤنٹس کے لیے دستیاب ہے۔",'Google Play کا آزمائشی لنک ایسے اکاؤنٹ سے کھولیں جسے رسائی حاصل ہو۔ شامل نہ ہو سکیں تو Google Play کے لیے استعمال ہونے والا اپنا ای میل پتہ بتاتے ہوئے contact@kovacompass.app پر لکھیں۔ پاس ورڈ یا مالی معلومات نہ بھیجیں۔','ایپ ابھی عوام کے لیے دستیاب نہیں ہے۔'],
  vi:['Tham gia thử nghiệm alpha','Yêu cầu quyền truy cập qua email','Thử nghiệm alpha','Thử nghiệm alpha kín của KOVA',"Đợt thử nghiệm alpha kín của KOVA trên Google Play dành cho điện thoại và chỉ mở cho các tài khoản đã được duyệt.",'Mở liên kết thử nghiệm Google Play bằng tài khoản có quyền truy cập. Nếu không tham gia được, hãy gửi email đến contact@kovacompass.app, ghi rõ địa chỉ email dùng trên Google Play. Không gửi mật khẩu hoặc dữ liệu tài chính.','Ứng dụng chưa được phát hành công khai.'],
  ta:['ஆல்பா சோதனையில் சேரவும்','மின்னஞ்சலில் அணுகலைக் கோரவும்','ஆல்பா சோதனை','KOVA வரையறுக்கப்பட்ட ஆல்பா சோதனை',"தொலைபேசிக்கான KOVA மூடிய ஆல்ஃபா சோதனையில் Google Play மூலம் அங்கீகரிக்கப்பட்ட கணக்குகள் மட்டுமே பங்கேற்க முடியும்.",'அணுகல் அனுமதி உள்ள கணக்கில் Google Play சோதனை இணைப்பைத் திறக்கவும். சேர முடியாவிட்டால், Google Play-இல் பயன்படுத்தும் மின்னஞ்சல் முகவரியைக் குறிப்பிட்டு contact@kovacompass.app-க்கு எழுதவும். கடவுச்சொற்களையோ நிதித் தகவல்களையோ அனுப்ப வேண்டாம்.','செயலி இன்னும் பொதுவில் கிடைக்கவில்லை.'],
  it:['Partecipa al test alpha','Richiedi l’accesso via e-mail','Test alpha','Test alpha chiuso di KOVA',"L’alpha chiusa di KOVA per telefono è disponibile su Google Play per gli account autorizzati.",'Apri il link del test Google Play con un account che ha accesso. Se non riesci a partecipare, scrivi a contact@kovacompass.app indicando l’indirizzo e-mail che usi su Google Play. Non inviare password o dati finanziari.','L’app non è ancora disponibile al pubblico.'],
  fa:['به آزمایش آلفا بپیوندید','درخواست دسترسی از طریق ایمیل','آزمایش آلفا','آزمایش آلفای محدود KOVA',"آزمایش بسته آلفای KOVA برای گوشی در Google Play فقط برای حساب‌های تأییدشده در دسترس است.",'پیوند آزمایش Google Play را با حسابی که مجوز دسترسی دارد باز کنید. اگر نمی‌توانید بپیوندید، با ذکر ایمیلی که در Google Play استفاده می‌کنید، به contact@kovacompass.app پیام دهید. گذرواژه یا اطلاعات مالی ارسال نکنید.','برنامه هنوز به‌صورت عمومی در دسترس نیست.'],
  sw:['Jiunge na jaribio la alfa','Omba ufikiaji kwa barua pepe','Jaribio la alfa','Jaribio funge la alfa la KOVA',"Jaribio la alfa la faragha la KOVA kwa simu kwenye Google Play ni la akaunti zilizoidhinishwa pekee.",'Fungua kiungo cha majaribio cha Google Play kwa akaunti iliyo na ufikiaji. Ikiwa huwezi kujiunga, tuma barua pepe kwa contact@kovacompass.app ukitaja anwani unayotumia kwenye Google Play. Usitume nywila au taarifa za kifedha.','Programu bado haijatolewa kwa umma.'],
  ms:['Sertai ujian alfa','Mohon akses melalui e-mel','Ujian alfa','Ujian alfa tertutup KOVA',"Ujian alfa tertutup KOVA untuk telefon di Google Play hanya dibuka kepada akaun yang diluluskan.",'Buka pautan ujian Google Play menggunakan akaun yang mempunyai akses. Jika anda tidak dapat menyertai, tulis ke contact@kovacompass.app dengan menyertakan alamat e-mel yang digunakan di Google Play. Jangan hantar kata laluan atau butiran kewangan.','Aplikasi belum tersedia kepada umum.'],
};

const root=new URL('../',import.meta.url);
const read=name=>readFileSync(new URL(name,root),'utf8');
const write=(name,value)=>writeFileSync(new URL(name,root),value,'utf8');
const json=name=>JSON.parse(read(name));
const writeJson=(name,value)=>write(name,JSON.stringify(value,null,2)+'\n');
const registry=json('language-registry.json');
const codes=Object.keys(registry),base=['pl','en','ru'];
if(codes.length!==Object.keys(rows).length||codes.some(c=>rows[c]?.length!==7)) throw Error('Missing localized alpha copy');
const landing=read('landing.js');
const start=landing.indexOf('  const dictionaries'),end=landing.indexOf('  const videoSlides');
const home=vm.runInNewContext(landing.slice(start,end)+';dictionaries;');
const projectContent=read('project-content.js');
const ctx={window:{}};
vm.runInNewContext(projectContent,ctx);
const projects=ctx.window.KOVA_PROJECT_PAGES;
const source=json('qa/artifacts/localization/source.json');
const seo=read('scripts/seo.mjs');
const before=seo.indexOf('const descriptions='),after=seo.indexOf('\n};',before)+2;
const descriptions=vm.runInNewContext(seo.slice(before,after+1)+';descriptions;');
const locales={};
for(const lang of codes){
  const [cta,email,kicker,title,note,instructions,notPublic]=rows[lang];
  const locale=base.includes(lang)
    ?{home:home[lang],projects:Object.fromEntries(Object.entries(projects).map(([p,l])=>[p,l[lang]]))}
    :json('locales/'+lang+'.json');
  const {home:h,projects:p}=locale;
  const full=instructions+' '+notPublic;
  Object.assign(h,{followLaunch:cta,alphaAccess:email,heroKicker:'KOVA: Money & Budget · Android · '+kicker,
    releaseNote:note,closingTitle:title,closingCopy:full,faqDownloadA:full,launchChannel:'contact@kovacompass.app'});
  p.status.title=title;
  p.status.intro=note+' '+notPublic;
  p.status.cards[3]=[title,instructions];
  for(const page of Object.values(p)){
    for(const action of page.actions||[]) if(action[1]==='index.html#closed-test')action[0]=cta;
  }
  // The November update is dated history; don't rewrite it as a new claim.
  // Keep the contact page's original public-release guidance.
  const originalIndex=locale.seo?.descriptions.index??descriptions.index[base.indexOf(lang)];
  const finance=originalIndex.match(/^.*?[.。۔।]/u)?.[0];
  if(!finance)throw Error('Missing local-finance search description: '+lang);
  const seoIndex=finance+' '+note;
  const seoStatus=p.status.intro;
  if(base.includes(lang)){
    descriptions.index[base.indexOf(lang)]=seoIndex;
    descriptions.status[base.indexOf(lang)]=seoStatus;
    if(lang==='en'){
      source.home=h;
      source.projects=p;
      source.seo.descriptions.index=seoIndex;
      source.seo.descriptions.status=seoStatus;
    }
  }else{
    locale.seo.descriptions.index=seoIndex;
    locale.seo.descriptions.status=seoStatus;
    locales[lang]=locale;
  }
}
for(const [lang,locale] of Object.entries(locales))writeJson('locales/'+lang+'.json',locale);
write('landing.js',landing.slice(0,start)+'  const dictionaries = '+JSON.stringify(home,null,2)+';\n'+landing.slice(end));
const startProject=projectContent.indexOf('window.KOVA_PROJECT_PAGES = ');
const endProject=projectContent.indexOf('for (const [code,data]',startProject);
write('project-content.js',projectContent.slice(0,startProject)+'window.KOVA_PROJECT_PAGES = '+JSON.stringify(projects,null,2)+';\n'+projectContent.slice(endProject));
write('scripts/seo.mjs',seo.slice(0,before)+'const descriptions='+JSON.stringify(descriptions,null,2)+';'+seo.slice(after+1));
writeJson('qa/artifacts/localization/source.json',source);
console.log('Localized alpha testing copy in '+codes.length+' languages.');
