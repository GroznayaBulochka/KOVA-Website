import {readFileSync, writeFileSync} from 'node:fs';
import vm from 'node:vm';
import {currentAppProductStrings} from './current-website-legal.mjs';

// Each line: localized metadata, Premium offline limit, fiction disclosure,
// and the Free feature "debts". Screen dates are changed only explicitly
// after new genuine app captures have been added to the site.
const rows = {
  pl: ['KOVA na Androida: ręczne zapisywanie wydatków, przychodów i budżetów na urządzeniu. Trwają zapisy do zamkniętego testu beta.', 'Premium może działać offline do 48 h po sprawdzeniu w Google Play. Restart lub istotna zmiana zegara wymaga kolejnego sprawdzenia. Dane i podstawowe funkcje Free pozostają dostępne.', 'Fikcyjne dane demonstracyjne', 'Długi'],
  en: ['KOVA for Android: manually record expenses, income and budgets on your device. Applications are open for the closed beta.', 'Premium can remain available offline for up to 48 h after a Google Play check. A restart or significant clock change requires another check. Financial records and basic Free features remain available.', 'Fictional demo data', 'Debts'],
  ru: ['KOVA для Android: ручной учёт расходов, доходов и бюджетов на устройстве. Идёт набор в закрытый бета-тест.', 'Доступ к Premium может сохраняться без интернета до 48 ч после проверки в Google Play. Перезапуск или существенное изменение времени требуют новой проверки. Записи и базовые функции Free остаются доступны.', 'Вымышленные демонстрационные данные', 'Долги'],
  uk: ['KOVA для Android: ручний облік витрат, доходів і бюджетів на пристрої. Триває набір на закритий бета-тест.', 'Доступ до Premium може зберігатися офлайн до 48 год після перевірки в Google Play. Перезапуск або значна зміна часу потребують повторної перевірки. Записи та базові функції Free залишаються доступними.', 'Вигадані демонстраційні дані', 'Борги'],
  zh: ['KOVA Android 应用：在设备上手动记录支出、收入和预算。封闭测试版正在接受报名。', '在 Google Play 验证后，Premium 离线可用时间最长为 48 小时。重启或系统时间显著改变后需要重新验证。财务记录和基本 Free 功能仍可使用。', '虚构演示数据', '债务'],
  yue: ['KOVA Android 應用程式：喺裝置上手動記錄開支、收入同預算。封閉測試版接受報名。', '經 Google Play 驗證之後，Premium 離線可用時間最長為 48 小時。重新啟動或者系統時間有重大變動，就需要重新驗證。財務記錄同基本 Free 功能仍然可以使用。', '虛構示範數據', '債務'],
  es: ['KOVA para Android: registra manualmente gastos, ingresos y presupuestos en tu dispositivo. Inscripciones abiertas para la beta cerrada.', 'Premium puede seguir disponible sin conexión hasta 48 h después de la verificación en Google Play. Reiniciar o cambiar significativamente la hora requiere otra verificación. Los registros y las funciones básicas de Free siguen disponibles.', 'Datos ficticios de demostración', 'Deudas'],
  pt: ['KOVA para Android: registre manualmente despesas, receitas e orçamentos no seu dispositivo. Inscrições abertas para a beta fechada.', 'O Premium pode continuar disponível offline por até 48 h após a verificação no Google Play. Reiniciar ou alterar significativamente o relógio exige nova verificação. Os registros financeiros e as funções básicas do Free continuam disponíveis.', 'Dados fictícios de demonstração', 'Dívidas'],
  fr: ['KOVA pour Android : saisissez manuellement dépenses, revenus et budgets sur votre appareil. Inscriptions ouvertes à la bêta fermée.', 'Premium peut rester disponible hors ligne jusqu’à 48 h après une vérification par Google Play. Un redémarrage ou une modification importante de l’horloge nécessite une nouvelle vérification. Les données et fonctions de base Free restent accessibles.', 'Données fictives de démonstration', 'Dettes'],
  de: ['KOVA für Android: Ausgaben, Einnahmen und Budgets manuell auf dem Gerät erfassen. Anmeldung für die geschlossene Beta läuft.', 'Premium kann nach einer Prüfung über Google Play bis zu 48 Std. offline verfügbar bleiben. Ein Neustart oder eine erhebliche Änderung der Systemzeit erfordert eine neue Prüfung. Finanzaufzeichnungen und grundlegende Free-Funktionen bleiben verfügbar.', 'Fiktive Demodaten', 'Schulden'],
  it: ['KOVA per Android: registra manualmente spese, entrate e budget sul tuo dispositivo. Iscrizioni aperte per la beta chiusa.', 'Premium può rimanere disponibile offline fino a 48 ore dopo una verifica tramite Google Play. Un riavvio o una modifica significativa dell’orologio richiede una nuova verifica. I dati finanziari e le funzioni Free di base rimangono disponibili.', 'Dati dimostrativi fittizi', 'Debiti'],
  ar: ['KOVA لنظام Android: تسجيل النفقات والدخل والميزانيات يدويًا على جهازك. التسجيل مفتوح للاختبار التجريبي المغلق.', 'قد يبقى Premium متاحًا دون اتصال لمدة تصل إلى 48 ساعة بعد التحقق عبر Google Play. تتطلب إعادة التشغيل أو تغيير الساعة بشكل كبير تحققًا آخر. تظل السجلات والوظائف الأساسية في Free متاحة.', 'بيانات عرض توضيحي خيالية', 'الديون'],
  fa: ['KOVA برای Android: ثبت دستی هزینه‌ها، درآمد و بودجه روی دستگاه شما. ثبت‌نام برای نسخه آزمایشی محدود ادامه دارد.', 'پس از تأیید Google Play، دسترسی آفلاین به Premium ممکن است تا ۴۸ ساعت برقرار بماند. راه‌اندازی مجدد یا تغییر عمده ساعت به تأیید دوباره نیاز دارد. سوابق مالی و امکانات اصلی Free همچنان در دسترس هستند.', 'داده‌های نمایشی خیالی', 'بدهی‌ها'],
  tr: ['Android için KOVA: harcamaları, gelirleri ve bütçeleri cihazınızda elle kaydedin. Kapalı beta kaydı açık.', 'Premium, Google Play kontrolünün ardından en fazla 48 saat çevrimdışı kullanılabilir. Yeniden başlatma veya saatin önemli ölçüde değişmesi yeni bir kontrol gerektirir. Finans kayıtları ve temel Free işlevleri kullanılabilir kalır.', 'Hayalî demo verileri', 'Borçlar'],
  ja: ['Android 向け KOVA：支出、収入、予算を端末で手動記録。クローズドベータテストへの参加を受け付けています。', 'Google Play での確認後、Premium は最長48時間オフラインで利用できる場合があります。再起動や時計を大幅に変更した場合は再確認が必要です。金融記録と基本の Free 機能は引き続き利用できます。', '架空のデモデータ', '負債'],
  ko: ['Android용 KOVA: 기기에서 지출, 수입, 예산을 수동으로 기록하세요. 비공개 베타 테스트 참가 신청 중입니다.', 'Google Play 확인 후 Premium을 최대 48시간 오프라인으로 이용할 수 있습니다. 기기를 다시 시작하거나 시간이 크게 변경되면 재확인이 필요합니다. 금융 기록과 기본 Free 기능은 계속 이용할 수 있습니다.', '가상의 데모 데이터', '부채'],
  vi: ['KOVA cho Android: ghi thủ công chi tiêu, thu nhập và ngân sách trên thiết bị. Đang nhận đăng ký thử nghiệm beta kín.', 'Premium có thể tiếp tục dùng ngoại tuyến tối đa 48 giờ sau khi xác minh qua Google Play. Cần xác minh lại sau khi khởi động lại hoặc thay đổi đáng kể đồng hồ. Hồ sơ tài chính và các chức năng Free cơ bản vẫn khả dụng.', 'Dữ liệu minh họa hư cấu', 'Các khoản nợ'],
  ms: ['KOVA untuk Android: rekod perbelanjaan, pendapatan dan bajet secara manual pada peranti. Pendaftaran beta tertutup dibuka.', 'Premium mungkin kekal tersedia di luar talian sehingga 48 jam selepas semakan Google Play. Mula semula atau perubahan jam yang besar memerlukan semakan semula. Rekod kewangan dan fungsi asas Free kekal tersedia.', 'Data demo rekaan', 'Hutang'],
  sw: ['KOVA ya Android: rekodi matumizi, mapato na bajeti mwenyewe kwenye kifaa chako. Usajili wa beta funge umefunguliwa.', 'Premium inaweza kupatikana bila intaneti kwa hadi saa 48 baada ya ukaguzi wa Google Play. Kuwasha upya au kubadilisha saa kwa kiwango kikubwa kunahitaji ukaguzi mwingine. Rekodi za fedha na vipengele vya msingi vya Free vinabaki kupatikana.', 'Data ya majaribio iliyobuniwa', 'Madeni'],
  jv: ['KOVA kanggo Android: cathet pengeluaran, pemasukan lan anggaran kanthi manual ing pirantimu. Pendaftaran beta tertutup dibukak.', 'Premium bisa tetep kasedhiya offline nganti 48 jam sawise dipriksa ing Google Play. Miwiti maneh utawa owah-owahan jam sing gedhe mbutuhake pamriksan maneh. Cathetan keuangan lan fitur dasar Free tetep kasedhiya.', 'Data demo rekaan', 'Utang'],
  hi: ['Android के लिए KOVA: अपने डिवाइस पर खर्च, आय और बजट खुद दर्ज करें। बंद बीटा परीक्षण का पंजीकरण खुला है।', 'Google Play में जाँच के बाद Premium 48 घंटे तक ऑफलाइन उपलब्ध रह सकता है। डिवाइस रीस्टार्ट करने या घड़ी में बड़ा बदलाव करने पर दोबारा जाँच आवश्यक है। वित्तीय रिकॉर्ड और बुनियादी Free सुविधाएँ उपलब्ध रहती हैं।', 'काल्पनिक डेमो डेटा', 'कर्ज़'],
  bn: ['Android-এ KOVA: নিজের ডিভাইসে খরচ, আয় ও বাজেট নিজে লিখে রাখুন। বন্ধ বিটা পরীক্ষার নিবন্ধন চলছে।', 'Google Play-এ যাচাইয়ের পরে Premium সর্বোচ্চ ৪৮ ঘণ্টা অফলাইনে পাওয়া যেতে পারে। পুনরায় চালু করলে বা ঘড়িতে বড় পরিবর্তন হলে আবার যাচাই প্রয়োজন। আর্থিক রেকর্ড ও মূল Free বৈশিষ্ট্যগুলি উপলব্ধ থাকে।', 'কাল্পনিক ডেমো ডেটা', 'ঋণ'],
  pnb: ['Android لئی KOVA: خرچے، آمدن تے بجٹ اپنے آلے تے ہتھ نال لکھو۔ بند بیٹا آزمائش دی رجسٹریشن کھلی اے۔', 'Google Play تے جانچ توں بعد Premium 48 گھنٹے تک آف لائن دستیاب رہ سکدا اے۔ آلہ دوبارہ چلاؤن یا گھڑی وچ وڈی تبدیلی لئی نویں جانچ چاہیدی اے۔ مالی ریکارڈ تے بنیادی Free سہولتاں دستیاب رہندیاں نیں۔', 'فرضی نمونہ ڈیٹا', 'قرضے'],
  ur: ['Android کے لیے KOVA: اپنے آلے پر اخراجات، آمدنی اور بجٹ دستی طور پر درج کریں۔ بند بیٹا آزمائش کی رجسٹریشن جاری ہے۔', 'Google Play کی جانچ کے بعد Premium 48 گھنٹے تک آف لائن دستیاب رہ سکتا ہے۔ آلہ دوبارہ شروع کرنے یا گھڑی میں نمایاں تبدیلی پر دوبارہ جانچ درکار ہے۔ مالی ریکارڈ اور بنیادی Free خصوصیات دستیاب رہتی ہیں۔', 'فرضی ڈیمو ڈیٹا', 'قرضے'],
  te: ['Android కోసం KOVA: ఖర్చులు, ఆదాయం, బడ్జెట్లను మీ పరికరంలో స్వయంగా నమోదు చేయండి. క్లోజ్డ్ బీటా నమోదు తెరిచి ఉంది.', 'Google Play తనిఖీ తర్వాత Premium 48 గంటల వరకు ఆఫ్‌లైన్‌లో అందుబాటులో ఉండవచ్చు. పరికరాన్ని పునఃప్రారంభించినా లేదా గడియారంలో గణనీయమైన మార్పు చేసినా మళ్లీ తనిఖీ అవసరం. ఆర్థిక రికార్డులు, ప్రాథమిక Free సదుపాయాలు అందుబాటులో ఉంటాయి.', 'కల్పిత డెమో డేటా', 'రుణాలు'],
  ta: ['Android-க்கான KOVA: செலவுகள், வருமானம், பட்ஜெட்டுகளை உங்கள் சாதனத்தில் கைமுறையாகப் பதிவு செய்யுங்கள். மூடிய பீட்டா சோதனைக்குப் பதிவு செய்யலாம்.', 'Google Play சரிபார்ப்புக்குப் பிறகு Premium 48 மணி நேரம் வரை ஆஃப்லைனில் கிடைக்கலாம். மறுதொடக்கம் அல்லது கடிகாரத்தில் குறிப்பிடத்தக்க மாற்றத்திற்கு மீண்டும் சரிபார்க்க வேண்டும். நிதிப் பதிவுகளும் அடிப்படை Free அம்சங்களும் கிடைக்கும்.', 'கற்பனை விளக்கத் தரவுகள்', 'கடன்கள்'],
  mr: ['Android साठी KOVA: खर्च, उत्पन्न आणि बजेट आपल्या डिव्हाइसवर स्वतः नोंदवा. बंद बीटा चाचणीसाठी नोंदणी सुरू आहे.', 'Google Play तपासणीनंतर Premium 48 तासांपर्यंत ऑफलाइन उपलब्ध राहू शकते. डिव्हाइस पुन्हा सुरू केल्यास किंवा घड्याळात मोठा बदल केल्यास पुन्हा तपासणी आवश्यक आहे. आर्थिक नोंदी आणि मूलभूत Free वैशिष्ट्ये उपलब्ध राहतात.', 'काल्पनिक डेमो डेटा', 'कर्जे'],
};
const screenHints = {
  pl: 'Dotknij aktywnego przycisku na ekranie lub wybierz ekran z listy.',
  en: 'Tap an active button on the screen or select a screen from the list.',
  ru: 'Нажмите активную кнопку на экране или выберите экран из списка.',
  uk: 'Торкніться активної кнопки на екрані або виберіть екран зі списку.',
  zh: '点击屏幕上的可用按钮，或从列表中选择界面。',
  yue: '撳畫面上嘅可用按鈕，或者喺列表揀一個畫面。',
  es: 'Toca un botón activo de la pantalla o elige una pantalla de la lista.',
  pt: 'Toque em um botão ativo na tela ou escolha uma tela da lista.',
  fr: 'Touchez un bouton actif à l’écran ou sélectionnez un écran dans la liste.',
  de: 'Tippen Sie auf eine aktive Schaltfläche oder wählen Sie einen Bildschirm aus der Liste.',
  it: 'Tocca un pulsante attivo sullo schermo o scegli una schermata dall’elenco.',
  ar: 'اضغط على زر نشط على الشاشة أو اختر شاشة من القائمة.',
  fa: 'روی یک دکمه فعال در صفحه بزنید یا صفحه‌ای از فهرست انتخاب کنید.',
  tr: 'Ekrandaki etkin bir düğmeye dokunun veya listeden bir ekran seçin.',
  ja: '画面の有効なボタンをタップするか、一覧から画面を選択してください。',
  ko: '화면의 활성 버튼을 누르거나 목록에서 화면을 선택하세요.',
  vi: 'Chạm vào nút đang hoạt động trên màn hình hoặc chọn một màn hình trong danh sách.',
  ms: 'Ketik butang aktif pada skrin atau pilih skrin daripada senarai.',
  sw: 'Gusa kitufe kinachofanya kazi kwenye skrini au chagua skrini kutoka kwenye orodha.',
  jv: 'Tutul tombol aktif ing layar utawa pilih layar saka dhaptar.',
  hi: 'स्क्रीन पर सक्रिय बटन टैप करें या सूची से कोई स्क्रीन चुनें।',
  bn: 'স্ক্রিনের সক্রিয় বোতামে ট্যাপ করুন অথবা তালিকা থেকে স্ক্রিন বেছে নিন।',
  pnb: 'سکرین تے فعال بٹن دباؤ یا فہرست وچوں کوئی سکرین چنو۔',
  ur: 'اسکرین پر فعال بٹن دبائیں یا فہرست سے اسکرین منتخب کریں۔',
  te: 'స్క్రీన్‌పై పనిచేసే బటన్‌ను నొక్కండి లేదా జాబితా నుంచి స్క్రీన్‌ను ఎంచుకోండి.',
  ta: 'திரையில் செயல்படும் பொத்தானைத் தொடவும் அல்லது பட்டியலிலிருந்து ஒரு திரையைத் தேர்வு செய்யவும்.',
  mr: 'स्क्रीनवरील कार्यरत बटण दाबा किंवा यादीतून स्क्रीन निवडा.',
};

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');
const write = (name, value) => writeFileSync(new URL(name, root), value, 'utf8');
const json = name => JSON.parse(read(name));
const writeJson = (name, value) => write(name, JSON.stringify(value, null, 2) + '\n');
const codes = Object.keys(json('language-registry.json'));
const base = ['pl', 'en', 'ru'];
const screens = process.argv.includes('--screens');
let date,workDate;
if (screens) {
  const release=json('release-config.json');
  if (!release.presentationEvidence.endsWith('-native/provenance.json')) throw new Error('Current native captures must be integrated before updating capture dates.');
  const capture=json(release.presentationEvidence);
  if (capture.status!=='PASS'||capture.appVersionName!==release.appVersionName||!capture.sourceCommit?.startsWith(release.appVersionSourceRevision)) throw new Error('Verified current native presentation evidence required.');
  const dates=[...new Set(capture.screenshots.map(shot=>shot.capturedAt))].sort();
  date=dates.length===1?dates[0]:dates[0]+' – '+dates.at(-1);
  workDate=capture.screenshots.find(shot=>shot.id==='work').capturedAt;
}
let landing = read('landing.js');
const dictStart = landing.indexOf('  const dictionaries');
const slideStart = landing.indexOf('  const videoSlides');
const slideEnd = landing.indexOf('  for (const [code', slideStart);
if (dictStart < 0 || slideStart < dictStart || slideEnd < slideStart) throw new Error('Unable to find landing copy.');
const dict = vm.runInNewContext(landing.slice(dictStart, slideStart) + ';dictionaries;');
const slides = vm.runInNewContext(landing.slice(slideStart, slideEnd) + ';videoSlides;');
const source = json('qa/artifacts/localization/source.json');

// Prepare before writing; if a resource is missing we leave all files alone.
const locales = {};
for (const code of codes) {
  if (!rows[code]) throw new Error(`Missing copy for ${code}`);
  const [description, offline, demo, debts] = rows[code];
  const s = await currentAppProductStrings(code);
  const locale = base.includes(code) ? {
    home: dict[code],
    slides: slides.map(slide => Object.fromEntries(['title', 'caption', 'copy'].map(key => [key, slide[key][code]]))),
  } : json(`locales/${code}.json`);
  const {home, slides: localized} = locale;
  const need = (...keys) => keys.map(key => {
    if (!s[key]) throw new Error(`Missing app feature: ${code}/${key}`);
    return s[key];
  });
  const localStoragePolicy = need('product_local_body')[0];
  home.securityCopy = localStoragePolicy + ' ' + offline;
  if (!home.planFreeTwo.includes(debts)) home.planFreeTwo += ' · ' + debts;
  const [reports, forecast, score, worth, ocr, tax, vault, life, prices] =
    need('reports_title', 'feature_forecast_title', 'feature_kova_score_title', 'feature_net_worth_title',
      'premium_compare_ocr', 'feature_tax_center_title', 'vault_title', 'life_planner_title', 'feature_price_history_title');
  home.planPremiumTwo = [reports, forecast, score.includes('KOVA') ? score : score + ' KOVA', worth].join(' · ');
  home.planPremiumThree = [ocr.includes('OCR') ? ocr : ocr + ' (OCR)', tax, vault, life, prices].join(' · ');
  if (!base.includes(code)) locale.seo.descriptions.index = description;
  if (screens) {
    home.galleryHint = screenHints[code];
    home.storyDemo = demo + ' · ' + home.betaVersionLabel + ' · ' + date;
    home.workScreenNote = demo + ' · Pro · ' + workDate;
    home.screenWorkCopy = demo + ' · ' + workDate;
    home.tourNote = home.clarityCopy;
    home.altHome = 'KOVA: ' + localized[0].title + ' — ' + demo;
    home.altFeatures = home.altHome;
    home.altProfile = 'KOVA: ' + localized[1].title + ' — ' + demo;
    home.altWork = 'KOVA: ' + home.featureWork + ' · Pro — ' + demo;
    // Feature explanations independent of the actual amounts, personal names
    // or individual example bill/note titles in a particular capture.
    localized[0].copy = localStoragePolicy;
    localized[1].copy = home.featureAccountsCopy;
    localized[2].copy = home.aboutSpendingCopy;
    localized[3].copy = home.aboutGoalsCopy;
    localized[4].caption = need('feature_recurring_payments_desc')[0];
    localized[5].caption = need('income','expenses','net_cashflow_label').join(' · ');
    localized[5].copy = home.featureReportsCopy.replace(/^Pro · /, '');
    localized[7].copy = need('feature_notes_desc')[0];
  }
  if (base.includes(code)) {
    for (let i = 0; i < localized.length; i++) {
      for (const key of ['title', 'caption', 'copy']) slides[i][key][code] = localized[i][key];
    }
    if (code === 'en') {
      source.home = home;
      source.slides = localized;
      source.seo.descriptions.index = description;
    }
  }
  else locales[code] = locale;
}

for (const [code, locale] of Object.entries(locales)) writeJson(`locales/${code}.json`, locale);
// Re-read runtime in case another task fixed the gallery while app strings
// were loading. Base text and runtime have different ownership.
landing = read('landing.js');
const a = landing.indexOf('  const dictionaries'), b = landing.indexOf('  const videoSlides');
const c = landing.indexOf('  for (const [code', b);
const liveSlides = vm.runInNewContext(landing.slice(b, c) + ';videoSlides;');
if (liveSlides.length !== slides.length) throw new Error('Slide count changed; run this update after integration.');
if (screens) for (let i = 0; i < slides.length; i++) for (const key of ['title', 'caption', 'copy']) {
  liveSlides[i][key] = slides[i][key];
}
write('landing.js', landing.slice(0, a) + '  const dictionaries = ' + JSON.stringify(dict, null, 2) + ';\n' +
  '  const videoSlides = ' + JSON.stringify(liveSlides, null, 2) + ';\n' + landing.slice(c));
writeJson('qa/artifacts/localization/source.json', source);
let seo = read('scripts/seo.mjs');
const seoStart = seo.indexOf('const descriptions=');
if (seoStart < 0) throw new Error('Cannot locate SEO descriptions');
const before = seo.slice(0, seoStart), after = seo.slice(seoStart);
seo = before + after.replace(/  "index": \[\s*[\s\S]*?\n  \],/, '  "index": ' + JSON.stringify(base.map(code => rows[code][0]), null, 4).replace(/\n\]/g, '\n  ]') + ',');
write('scripts/seo.mjs', seo);
console.log(`Updated feature scope, privacy explanation and homepage SEO in ${codes.length} languages${screens ? '; renewed screen captions and dates' : ''}.`);
