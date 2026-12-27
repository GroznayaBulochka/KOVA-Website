(() => {
  'use strict';

  const dictionaries = {
  "pl": {
    "skip": "Przejdź do treści",
    "tagline": "Zarządzaj codziennymi finansami.",
    "language": "Język",
    "openMenu": "Otwórz menu",
    "close": "Zamknij",
    "navFeatures": "Funkcje",
    "navScreens": "Ekrany",
    "navSecurity": "Bezpieczeństwo",
    "navLegal": "Dokumenty",
    "navRoadmap": "Plan rozwoju",
    "heroKicker": "KOVA: Money & Budget · Android · Testy alfa",
    "heroTitle": "Budżet i wydatki<br><em>w telefonie.</em>",
    "homeTourKicker": "Nowy ekran główny",
    "homeTourTitle": "Ile zostanie po opłaceniu rachunków?",
    "homeTourBalance": "Saldo i wydatki",
    "homeTourBalanceCopy": "Wybierz konto i okres, żeby porównać przychody z wydatkami.",
    "homeTourSummary": "Wydatki według kategorii",
    "homeTourSummaryCopy": "Dotknij kategorii, żeby zobaczyć, które transakcje składają się na jej sumę.",
    "homeTourFinance": "Przegląd finansów",
    "homeTourFinanceCopy": "Sprawdź KOVA Score, prognozę salda i majątek netto w jednym miejscu.",
    "homeTourWork": "Praca i budżet",
    "homeTourWorkCopy": "Zobacz najbliższą zmianę, szacowane zarobki i kwotę, która może zostać po opłaceniu rachunków.",
    "heroCopy": "Zapisuj wydatki i przychody, ustawiaj limity oraz cele przychodowe. KOVA Premium pozwala też szacować dochód na podstawie godzin pracy i grafiku.",
    "heroPrivacy": "Domyślnie dane są lokalne. Ty wybierasz, co udostępnić rodzinie lub innym urządzeniom.",
    "projectStatus": "Sprawdź stan projektu",
    "watchVideo": "Zobacz aplikację",
    "pauseVideo": "Pauza",
    "playVideo": "Odtwórz",
    "releaseNote": "Zamknięte testy alfa KOVA na telefon w Google Play — dostęp dla zatwierdzonych kont.",
    "trustPrivacy": "Prywatność przede wszystkim",
    "trustPrivacyCopy": "Szyfrowana baza na urządzeniu",
    "trustReports": "Praktyczne podsumowania",
    "trustReportsCopy": "Raporty oparte na zapisanych danych",
    "trustOffline": "Działa offline",
    "trustOfflineCopy": "Podstawowe finanse pozostają dostępne",
    "trustLife": "Na co dzień",
    "trustLifeCopy": "Budżet, cele, praca i notatki",
    "featureExpenses": "Wydatki",
    "featureExpensesCopy": "Zapisuj wydatki, przypisuj je do kategorii i sprawdzaj, na co idą Twoje pieniądze.",
    "featureBudgets": "Budżety",
    "featureBudgetsCopy": "Ustal limity wydatków i na bieżąco sprawdzaj, ile możesz jeszcze wydać.",
    "featureWork": "Praca i dochód",
    "featureWorkCopy": "Pro · Zliczaj godziny pracy, szacuj dochód i uwzględniaj go w swoim budżecie.",
    "featureCalendar": "Kalendarz",
    "featureCalendarCopy": "Pro · Zbierz terminy rachunków, wpływów i innych zdarzeń finansowych w jednym kalendarzu.",
    "featureReports": "Raporty",
    "featureReportsCopy": "Pro · Przeglądaj raporty przychodów i wydatków oraz prognozy oparte na zapisanej historii. Dostępność analiz zależy od liczby danych.",
    "featureGoals": "Cele",
    "featureGoalsCopy": "Cele przychodowe i limity wydatków mogą mieć określony okres albo działać bezterminowo. Jeśli wybierzesz „Bez okresu”, postęp nie zeruje się wraz z początkiem miesiąca.",
    "clarityKicker": "Aplikacja",
    "clarityTitle": "Podgląd aplikacji",
    "clarityCopy": "Poznaj funkcje na prawdziwych ekranach KOVA z fikcyjnymi danymi. W tym podglądzie możesz przechodzić tylko między wybranymi ekranami. Nie zapisuje on danych.",
    "clarityAccounts": "Konta, transakcje i kategorie",
    "clarityReports": "Raporty oraz prognozy",
    "clarityWork": "Praca i dochód",
    "clarityGoals": "Cele i majątek netto",
    "clarityCurrency": "Wiele walut z właściwą precyzją",
    "clarityOffline": "Działanie offline dla podstawowych danych",
    "exploreScreens": "Poznaj ekrany",
    "screenOverview": "Ciemny motyw",
    "screenOverviewCopy": "Saldo i zapisany wydatek",
    "screenFeatures": "Jasny motyw",
    "screenFeaturesCopy": "Te same dane, inny wygląd",
    "screenWork": "Lokalne notatki",
    "screenWorkCopy": "Fikcyjne dane demonstracyjne · EN · USD · 2026-12-27",
    "securityKicker": "Prywatność",
    "securityTitle": "Dane finansowe na urządzeniu.",
    "securityCopy": "Domyślnie dane są lokalne. Ty wybierasz, co udostępnić rodzinie lub innym urządzeniom. Po weryfikacji zakupu w Google Play dostęp do Pro może działać offline do 48 godzin. Restart telefonu lub zmiana zegara może wymagać ponownej weryfikacji. Twoje dane i podstawowe narzędzia pozostają dostępne.",
    "securityModel": "Czytaj o bezpieczeństwie",
    "secureLocal": "Szyfrowanie lokalne",
    "secureOwner": "Izolacja danych",
    "secureOwnerCopy": "Rekordy są przypisane do użytkownika",
    "secureNoBank": "Bez haseł bankowych",
    "secureNoBankCopy": "KOVA nie łączy się z bankiem",
    "secureOnline": "Kopia i eksport",
    "secureOnlineCopy": "Ręczna kopia i eksport",
    "legalKicker": "Dokumenty",
    "legalTitle": "Dokumenty i zasady",
    "legalCopy": "Przeczytaj politykę prywatności i regulamin wersji testowej KOVA. Informacje o plikach cookie i analityce strony znajdziesz osobno.",
    "privacyTitle": "Polityka prywatności",
    "privacyCopy": "Lokalne finanse, zakupy Google Play i kontakt ze wsparciem.",
    "termsTitle": "Warunki korzystania",
    "termsCopy": "Darmowa baza, opcjonalne Premium i zasady subskrypcji.",
    "cookiesTitle": "Cookies",
    "cookiesCopy": "Ustawienia i pamięć przeglądarki.",
    "privacyShort": "Prywatność",
    "termsShort": "Warunki",
    "cookiesShort": "Cookies",
    "activeDevelopment": "Darmowa baza + opcjonalne Premium · przed premierą",
    "cookieSettings": "Ustawienia",
    "navFaq": "FAQ",
    "navStatus": "Projekt",
    "galleryHint": "Dotknij aktywnego przycisku na ekranie lub wybierz ekran z listy.",
    "secureLocalCopy": "Szyfrowana baza na urządzeniu",
    "projectKicker": "Pierwsze wydanie",
    "projectHeading": "Podstawowe funkcje bez opłat. Więcej z Premium.",
    "projectCopy": "KOVA: Money & Budget powstaje na Androida z podstawowymi funkcjami bez opłat i opcjonalnym Premium. Publiczne pobieranie i sprzedaż nie są jeszcze dostępne.",
    "availability": "Dostępność aplikacji",
    "roadmapLink": "Nad czym pracujemy",
    "updatesLink": "Ostatnie zmiany",
    "faqKicker": "Warto wiedzieć",
    "faqTitle": "Pytania o aplikację",
    "faqCopy": "Informacje o dostępności, danych i funkcjach.",
    "faqDownloadQ": "Czy mogę już pobrać KOVA?",
    "faqDownloadA": "Otwórz link do testów w Google Play na koncie, które ma do nich dostęp. Jeśli nie możesz dołączyć, napisz na contact@kovacompass.app, podając adres używany w Google Play. Nie wysyłaj haseł ani danych finansowych. Aplikacja nie jest jeszcze dostępna publicznie.",
    "faqOfflineQ": "Czy aplikacja działa bez internetu?",
    "faqOfflineA": "Dane finansowe i darmowa baza działają lokalnie. Opcjonalny zakup, przywracanie i odświeżanie dostępu Premium korzystają z Google Play i wymagają połączenia. Obecny dostęp Premium może wymagać ponownego sprawdzenia po maksymalnie 48 godzinach lub restarcie telefonu. Nie usuwa to danych ani nie blokuje podstawowego użycia i eksportu. Nie oferujemy synchronizacji finansów w chmurze ani połączenia z bankiem. Kursy walut. Przy przeliczaniu sald, wyświetlaniu kursów i wykresów KOVA może automatycznie pobierać publiczne tabele przez HTTPS z serwisów Frankfurter i NBP. Dostawcy widzą adres IP i dane techniczne zapytania. Nie wysyłamy im wybranej pary walut, kwot, danych kont ani transakcji. Kursy i historię aplikacja zapisuje na urządzeniu.",
    "faqBankQ": "Czy muszę podłączać konto bankowe?",
    "faqBankA": "Nie. KOVA nie wymaga haseł do banku. Konta w aplikacji służą do porządkowania zapisywanych przez Ciebie finansów. Po dobrowolnym włączeniu dostępu do powiadomień Androida KOVA lokalnie rozpoznaje wybrane płatności. Każdą sugestię sprawdzasz i zatwierdzasz samodzielnie.",
    "faqEstimateQ": "Czy prognozy i kwoty netto są gwarantowane?",
    "faqEstimateA": "Nie. To szacunki oparte na zapisanych danych i konfiguracji. Mogą różnić się od rzeczywistych wypłat i nie zastępują dokumentów pracodawcy ani indywidualnej porady.",
    "faqWebsiteQ": "Czy ta strona ma dostęp do moich finansów?",
    "faqWebsiteA": "Analityka strony i analityczne cookies są wyłączone. Witryna nie ma dostępu do finansów w aplikacji. Odtwarzacz YouTube łączy się z Google dopiero po kliknięciu przycisku. YouTube może wtedy używać plików cookie lub zapisywać dane w przeglądarce.",
    "altHome": "KOVA: Finanse na dziś — Fikcyjne dane demonstracyjne",
    "deviceTablet": "Tablet",
    "altTablet": "Tablet — KOVA: Finanse na dziś — Fikcyjne dane demonstracyjne",
    "altProfile": "KOVA: Konta — Fikcyjne dane demonstracyjne",
    "altFeatures": "KOVA: Finanse na dziś — Fikcyjne dane demonstracyjne",
    "altWork": "KOVA: Praca i dochód · Pro — Fikcyjne dane demonstracyjne",
    "previous": "Poprzedni ekran",
    "next": "Następny ekran",
    "navigation": "Nawigacja główna",
    "pageTitle": "KOVA — finanse w jednym miejscu",
    "faqFreeQ": "Czy KOVA będzie bezpłatna?",
    "faqFreeA": "Tak. Podstawowe funkcje codziennych finansów, kopia zapasowa oraz eksport pozostają bez opłat i nie wymagają konta KOVA. Opcjonalne KOVA Premium (oznaczane też jako Pro) daje dostęp do zaawansowanych narzędzi lokalnych. Po zakończeniu subskrypcji nadal masz dostęp do zapisanych danych, podstawowych funkcji, kopii zapasowej i zwykłego eksportu. W wersji Free sprawdzisz kursy walut i dołączysz do jednej rodziny. Utworzenie grupy, dołączenie do kolejnych rodzin i przejęcie roli właściciela wymaga KOVA Pro. Wygaśnięcie subskrypcji nie odbiera dotychczasowego członkostwa, ról ani możliwości dalszego udostępniania.",
    "tourNote": "Poznaj funkcje na prawdziwych ekranach KOVA z fikcyjnymi danymi. W tym podglądzie możesz przechodzić tylko między wybranymi ekranami. Nie zapisuje on danych.",
    "tourChapters": "Wybierz ekran prezentacji",
    "factAndroid": "Android 7.0+",
    "factOffline": "Podstawowe funkcje bez opłat",
    "factAccount": "Opcjonalne Premium",
    "faqBackupQ": "Jak zabezpieczyć dane i zmienić telefon?",
    "faqBackupA": "Ręczna kopia chroniona hasłem obejmuje obsługiwane rekordy i treść notatek, w tym osadzone obrazy i pliki. Nie jest kopią całej instalacji: nie przenosi kluczy, ustawień widżetów ani skrzynki powiadomień. Odnośnik do załącznika Sejfu lub zdjęcia paragonu nie zawiera pliku; zachowaj oryginał osobno. Osobny eksport notatki (np. TXT lub ZIP) lub paragonu do PDF nie jest chroniony hasłem tej kopii. Przed udostępnieniem sprawdź treść, załączniki i odbiorcę. Import po potwierdzeniu zastępuje obsługiwane dane wybranego profilu; zachowaj wcześniejszą kopię i upewnij się co do pliku oraz profilu docelowego.",
    "faqOcrQ": "Czy skanowanie paragonów działa offline?",
    "faqOcrA": "OCR używa modelu dołączonego do aplikacji. Możesz zrobić zdjęcie lub wybrać je z galerii przez selektor Androida. Rozpoznawanie może się pomylić — przed zapisem sprawdź kwotę, walutę i datę. Odmowa dostępu do aparatu nie blokuje wyboru pliku. Pro: Zapisane dane pozostają dostępne. Nowe operacje w tym module wymagają Premium. Backup i eksport pozostają bezpłatne.",
    "faqDeviceQ": "Na jakie urządzenia i dla kogo powstaje KOVA?",
    "faqDeviceA": "KOVA powstaje na telefony z Androidem 7.0 lub nowszym. Interfejs KOVA obsługuje 27 języków; weryfikacja zgodności i tłumaczeń trwa. Planowana grupa to osoby 13+, z uwzględnieniem wymagań sklepu i lokalnego prawa. Nie ma wersji na iOS. To podgląd wersji rozwojowej. Aplikacje na telefon i zegarek mają osobne zamknięte testy alfa w Google Play. Wersja na zegarek nie jest dostępna do publicznego pobrania.",
    "aboutKicker": "Czym jest KOVA?",
    "aboutTitle": "Ewidencja codziennych finansów.",
    "aboutCopy": "KOVA to aplikacja na Androida do ręcznego zapisywania finansów osobistych. Możesz porządkować transakcje, konta i budżety, a przy zmiennym dochodzie korzystać z opcjonalnych narzędzi Premium.",
    "aboutAudience": "Dla osób, które chcą prowadzić własne finanse, niezależnie od tego, czy mają stały, czy zmienny dochód.",
    "aboutForWhom": "Funkcje aplikacji",
    "aboutSpendingTitle": "Zapisywanie wydatków",
    "aboutSpendingCopy": "Dodawaj wydatki z kwotą, datą i kategorią. Przeglądaj zapisane transakcje według kategorii.",
    "aboutGoalsTitle": "Limity wydatków",
    "aboutGoalsCopy": "Ustal limity kategorii. Sprawdzaj, jaka część limitu została wykorzystana i ile pozostało w bieżącym okresie.",
    "aboutIncomeTitle": "Ewidencja czasu pracy",
    "aboutIncomeCopy": "Pro · Zapisuj godziny pracy i stawki, aby oszacować dochód z pracy. Szacunek może się różnić od wypłaty.",
    "aboutPrivacy": "KOVA zapisuje dane lokalnie. Nie wymaga konta w chmurze KOVA, nie łączy się z bankiem i nie korzysta z reklam ani analityki użycia. Google Play sprawdza zakupy online, również przy ponownym otwarciu aplikacji. Domyślnie dane są lokalne. Ty wybierasz, co udostępnić rodzinie lub innym urządzeniom.",
    "aboutAction": "Otwórz podgląd ekranów",
    "gmailCompose": "Napisz w Gmailu",
    "followLaunch": "Dołącz do testów alfa",
    "downloadApp": "Pobierz z Google Play",
    "launchChannel": "contact@kovacompass.app",
    "workScreenNote": "Fikcyjne dane demonstracyjne · Pro · EN · USD · 2026-12-27",
    "plansKicker": "Planowane na pierwsze wydanie",
    "plansTitle": "Zakres Free i Premium",
    "plansCopy": "Wersja testowa — możliwe błędy. Prawa konsumenta pozostają bez zmian. Analizy wymagają danych. Podatki: tylko obsługiwane kraje i lata. Bez synchronizacji w chmurze.",
    "planFreeTitle": "KOVA Free",
    "planFreeCopy": "Codzienne zapisy i kontrola nad własnymi danymi. Po dobrowolnym włączeniu dostępu do powiadomień Androida KOVA lokalnie rozpoznaje wybrane płatności. Każdą sugestię sprawdzasz i zatwierdzasz samodzielnie.",
    "planFreeOne": "Konta, transakcje i kategorie",
    "planFreeTwo": "Budżety · Cele · Stałe opłaty · Notatki · Długi · KOVA Split",
    "planFreeThree": "Szyfrowanie, backup i eksport danych · Kursy walut i dołączenie do jednej rodziny",
    "planPremiumTitle": "KOVA Premium",
    "planPremiumCopy": "Opcjonalna subskrypcja zaawansowanych narzędzi lokalnych. Codzienne finanse, Twoje dane i backup pozostają bezpłatne. Konto KOVA nie jest wymagane.",
    "planPremiumOne": "Praca i dochód · Kalendarz finansowy · Tworzenie rodzin, dodatkowe grupy i przejęcie roli właściciela",
    "planPremiumTwo": "Raporty · Prognoza · Wynik KOVA · Majątek netto",
    "planPremiumThree": "Lokalny OCR paragonów · Centrum podatkowe · Skarbiec · Planer życia · Historia cen",
    "plansNote": "KOVA Premium · Okres próbny można rozpocząć wyłącznie po potwierdzeniu w Google Play udostępnionej Ci oferty. 30 dni za darmo, potem cena pokazana w Google Play przed zakupem (Opłata co miesiąc / Opłata raz w roku). Subskrypcja odnawia się automatycznie, jeśli nie anulujesz jej przed końcem okresu próbnego. Dostępność określa Google Play.",
    "plansDetails": "Przeczytaj warunki subskrypcji",
    "closingKicker": "KOVA · Android",
    "closingTitle": "Zamknięte testy alfa KOVA",
    "closingCopy": "Otwórz link do testów w Google Play na koncie, które ma do nich dostęp. Jeśli nie możesz dołączyć, napisz na contact@kovacompass.app, podając adres używany w Google Play. Nie wysyłaj haseł ani danych finansowych. Aplikacja nie jest jeszcze dostępna publicznie.",
    "closingSecondary": "KOVA znajdziesz też na TikToku.",
    "forecastNote": "Dostęp do analiz w KOVA zależy od odpowiedniej historii danych. Subskrypcja Premium nie zastępuje wymagań dotyczących danych.",
    "faqDataQ": "Ile danych potrzebują poszczególne analizy?",
    "faqDataA": "<p>Wydatki i budżety możesz zapisywać od początku. Podstawowe raporty potrzebują 5 transakcji z co najmniej 3 różnych dni.</p><ul><li>Szacowanie zmiennych wydatków: minimum 7 dni obserwacji i 2 wydatki z ostatnich 3 miesięcy. To próg jednego składnika obliczeń, a nie całego Premium.</li><li>Rozszerzone raporty: minimum 60 dni historii, 75 transakcji, 20 dni z transakcjami oraz co najmniej 1 budżet lub cel. Wszystkie te warunki muszą być spełnione.</li><li>Prognozy: minimum 90 dni historii, 100 transakcji z 3 różnych miesięcy oraz regularny dochód lub płatność cykliczna (zapisana albo wykryta). Wszystkie te warunki muszą być spełnione.</li></ul><p>Zakup Premium nie zastępuje wymaganej historii. Liczą się dane zapisane w profilu, również prawidłowo zaimportowane; sama data instalacji nie wystarcza. Prognozy pozostają szacunkami.</p>",
    "storyGoalTitle": "Cel przychodu",
    "storyGoalCopy": "Ustal cel przychodu i śledź wpływy w wybranym okresie. To osobna funkcja — wydatki nie zwiększają realizacji tego celu.",
    "storyDemo": "Fikcyjne dane demonstracyjne · Wersja rozwojowa · EN · USD · 2026-12-27",
    "storyMotion": "Animacje przewijania",
    "betaVersionLabel": "Wersja rozwojowa",
    "featurePaymentSuggestions": "Stałe opłaty",
    "featurePaymentSuggestionsCopy": "Sprawdź, kiedy zapłacić czynsz, rachunki i subskrypcje, oraz przejrzyj historię płatności. KOVA nie wykonuje przelewów ani nie pobiera pieniędzy.",
    "featureAccounts": "Konta",
    "featureAccountsCopy": "Zarządzaj kontami, saldami i widocznością kont. Liczbę banknotów i monet możesz ewidencjonować niezależnie od salda.",
    "galleryHistoricalNote": "Podgląd pokazuje wybrane ekrany, bez możliwości wprowadzania lub zapisywania danych.",
    "alphaAccess": "Poproś o dostęp e-mailem",
    "wearKicker": "Wear OS",
    "wearTitle": "KOVA na zegarku",
    "wearOverview": "Na tarczy podsumowania widzisz saldo i udział kategorii. Zegarek pokazuje też postęp celów i wykorzystanie limitów z telefonu.",
    "wearActions": "Zapis wydatku lub przychodu potwierdza telefon. Na zegarku można odhaczać zakupy i zadania, a z Premium — rozpocząć lub zakończyć zmianę w pracy. Na sparowanym zegarku możesz też sprawdzać wspólne salda, cele i listy. Widok rodzinny jest tylko do odczytu.",
    "wearAppearance": "Zegarek może używać gradientu telefonu lub własnej pary kolorów. Jasny i ciemny motyw zależą od ustawień Wear OS.",
    "wearAvailability": "To podgląd wersji rozwojowej. Aplikacje na telefon i zegarek mają osobne zamknięte testy alfa w Google Play. Wersja na zegarek nie jest dostępna do publicznego pobrania.",
    "wearMoreScreens": "Pokaż więcej",
    "wearShotAccounts": "Wybierz konto",
    "wearShotActive": "Praca w toku",
    "wearShotBreak": "Przerwa",
    "wearShotCategories": "Wybierz kategorię",
    "wearShotCategory": "Kategoria",
    "wearShotExpense": "Dodaj wydatek",
    "wearShotGoals": "Cele i limity",
    "wearShotHome": "Łączne saldo",
    "wearShotIncome": "Dodaj przychód",
    "wearShotOverview": "Podgląd",
    "wearShotShopping": "Lista zakupów",
    "wearShotTasks": "Zadania",
    "wearShotWork": "Praca",
    "wearHomeAlt": "Ekran główny KOVA na zegarku z Wear OS",
    "videoPlay": "Odtwórz film",
    "videoPrivacy": "Odtwarzacz YouTube łączy się z Google dopiero po kliknięciu przycisku. YouTube może wtedy używać plików cookie lub zapisywać dane w przeglądarce.",
    "videoWatch": "Obejrzyj na YouTube",
    "videoFrameTitle": "KOVA — prezentacja aplikacji na YouTube",
    "wearGalleryTitle": "Ekrany",
    "galleryTitle": "Ekrany aplikacji",
    "videoStop": "Zamknij odtwarzacz",
    "videoKicker": "Film",
    "videoTitle": "Zobacz KOVA w akcji",
    "videoCopy": "Obejrzyj krótką prezentację aplikacji KOVA.",
    "videoAction": "Zobacz film",
    "featurePreviewHint": "Najedź kursorem lub wybierz funkcję, aby zobaczyć jej ekran i opis.",
    "featurePreviewNote": "Fikcyjne dane demonstracyjne",
    "featurePaymentPreviewNote": "Fikcyjne dane demonstracyjne · EN · USD",
    "videoUnavailable": "Odtwarzanie bezpośrednio na stronie jest obecnie niedostępne. Film możesz obejrzeć na YouTube."
  },
  "en": {
    "skip": "Skip to content",
    "tagline": "Manage your everyday finances.",
    "language": "Language",
    "openMenu": "Open menu",
    "close": "Close",
    "navFeatures": "Features",
    "navScreens": "Screens",
    "navSecurity": "Security",
    "navLegal": "Documents",
    "navRoadmap": "Roadmap",
    "heroKicker": "KOVA: Money & Budget · Android · Alpha testing",
    "heroTitle": "Budgets and spending<br><em>on your phone.</em>",
    "homeTourKicker": "New Home screen",
    "homeTourTitle": "What’s left after bills?",
    "homeTourBalance": "Balance and spending",
    "homeTourBalanceCopy": "Choose an account and a date range to compare income and expenses.",
    "homeTourSummary": "Spending by category",
    "homeTourSummaryCopy": "Tap a category to see the transactions behind the total.",
    "homeTourFinance": "Financial overview",
    "homeTourFinanceCopy": "See your KOVA Score, balance forecast and net worth in one place.",
    "homeTourWork": "Work and budget",
    "homeTourWorkCopy": "Check your next shift, estimated earnings and how much you could have left after bills.",
    "heroCopy": "Record spending and income, set limits and track income goals. KOVA Premium also lets you estimate earnings from work hours and schedules.",
    "heroPrivacy": "Your records stay local by default. You choose what to share with other devices or family members.",
    "projectStatus": "Check project status",
    "watchVideo": "See the app",
    "pauseVideo": "Pause",
    "playVideo": "Play",
    "releaseNote": "KOVA’s closed phone alpha on Google Play is open to approved accounts.",
    "trustPrivacy": "Privacy first",
    "trustPrivacyCopy": "Encrypted database on your device",
    "trustReports": "Practical summaries",
    "trustReportsCopy": "Reports based on recorded data",
    "trustOffline": "Works offline",
    "trustOfflineCopy": "Core finances remain available",
    "trustLife": "For everyday life",
    "trustLifeCopy": "Budgets, goals, work, and notes",
    "featureExpenses": "Expenses",
    "featureExpensesCopy": "Record expenses, organise them by category and see where your money goes.",
    "featureBudgets": "Budgets",
    "featureBudgetsCopy": "Set spending limits and keep track of how much you can still spend.",
    "featureWork": "Work & Income",
    "featureWorkCopy": "Pro · Track work hours, estimate income and include it in your budget.",
    "featureCalendar": "Calendar",
    "featureCalendarCopy": "Pro · Keep bill dates, incoming payments and other financial events in one calendar.",
    "featureReports": "Reports",
    "featureReportsCopy": "Pro · Review income and expense reports and forecasts based on recorded history. Analysis availability depends on the amount of data.",
    "featureGoals": "Goals",
    "featureGoalsCopy": "Income goals and spending limits can run for a set period or stay open-ended. Choose “No period” to keep progress from resetting at the start of a new month.",
    "clarityKicker": "The app",
    "clarityTitle": "App preview",
    "clarityCopy": "Explore real app screens with fictional data. Selected screens are interactive, but the preview does not save any data.",
    "clarityAccounts": "Accounts, transactions and categories",
    "clarityReports": "Reports and forecasts",
    "clarityWork": "Work & Income",
    "clarityGoals": "Goals and net worth",
    "clarityCurrency": "Multi-currency precision",
    "clarityOffline": "Offline access to core data",
    "exploreScreens": "Explore screens",
    "screenOverview": "Dark theme",
    "screenOverviewCopy": "Balance and a recorded expense",
    "screenFeatures": "Light theme",
    "screenFeaturesCopy": "The same data, a different look",
    "screenWork": "Local notes",
    "screenWorkCopy": "Fictional demo data · EN · USD · 2026-12-27",
    "securityKicker": "Privacy",
    "securityTitle": "Financial data on your device.",
    "securityCopy": "Your records stay local by default. You choose what to share with other devices or family members. A Google Play purchase check can keep Pro available offline for up to 48 hours. Restarting your phone or changing its clock may require another check. Your records and basic tools remain available.",
    "securityModel": "Read about security",
    "secureLocal": "Local encryption",
    "secureOwner": "Data isolation",
    "secureOwnerCopy": "Records are assigned to their owner",
    "secureNoBank": "No bank passwords",
    "secureNoBankCopy": "KOVA does not connect to your bank",
    "secureOnline": "Backup and export",
    "secureOnlineCopy": "Manual backup and export",
    "legalKicker": "Documents",
    "legalTitle": "Documents and policies",
    "legalCopy": "Read the Privacy Policy and Terms for the KOVA test version. Cookie and analytics information for this website is separate.",
    "privacyTitle": "Privacy Policy",
    "privacyCopy": "Local finances, Google Play purchases and support.",
    "termsTitle": "Terms of Use",
    "termsCopy": "Free base, optional Premium and subscription conditions.",
    "cookiesTitle": "Cookies",
    "cookiesCopy": "Browser settings and storage.",
    "privacyShort": "Privacy",
    "termsShort": "Terms",
    "cookiesShort": "Cookies",
    "activeDevelopment": "Free base + optional Premium · before launch",
    "cookieSettings": "Settings",
    "navFaq": "FAQ",
    "navStatus": "Project",
    "galleryHint": "Tap an active button on the screen or select a screen from the list.",
    "secureLocalCopy": "Encrypted database on your device",
    "projectKicker": "The first release",
    "projectHeading": "Free core features. More with Premium.",
    "projectCopy": "KOVA: Money & Budget is being developed for Android with free core features and optional Premium. Public downloads and sales are not available yet.",
    "availability": "App availability",
    "roadmapLink": "What we’re working on",
    "updatesLink": "Recent updates",
    "faqKicker": "Good to know",
    "faqTitle": "Questions about the app",
    "faqCopy": "Information about availability, data and features.",
    "faqDownloadQ": "Can I download KOVA yet?",
    "faqDownloadA": "Open the Google Play testing link with an account that has access. If you cannot join, email contact@kovacompass.app with the address you use for Google Play. Do not send passwords or financial details. The app is not publicly available yet.",
    "faqOfflineQ": "Does the app work without internet?",
    "faqOfflineA": "Financial records and the Free base work locally. Optional Premium purchase, restore and access refresh use Google Play and need connectivity. Current Premium access may require a new connected check after up to 48 hours or a phone restart. This does not delete your records or block basic use and export. No financial cloud sync or bank connection is offered. Exchange rates. KOVA can automatically download public tables from Frankfurter and NBP over HTTPS for conversions, charts and summaries. Providers see your IP address and technical request details, not your chosen pair, amounts or accounts. Rates and history are cached on your device.",
    "faqBankQ": "Do I need to connect my bank account?",
    "faqBankA": "No. KOVA does not ask for your bank passwords. Accounts in the app help organise the financial information you record. With optional Android notification access, KOVA recognises selected payments locally. You review and confirm each suggestion yourself.",
    "faqEstimateQ": "Are forecasts and net pay amounts guaranteed?",
    "faqEstimateA": "No. They are estimates based on recorded data and configuration. They may differ from actual payments and do not replace employer documents or individual advice.",
    "faqWebsiteQ": "Can this website access my finances?",
    "faqWebsiteA": "Website analytics and analytics cookies are disabled. The site cannot access financial records in the app. The YouTube player connects to Google only after you click the button. YouTube may then use cookies or store data in your browser.",
    "altHome": "KOVA: Your finances today — Fictional demo data",
    "deviceTablet": "Tablet",
    "altTablet": "Tablet — KOVA: Your finances today — Fictional demo data",
    "altProfile": "KOVA: Accounts — Fictional demo data",
    "altFeatures": "KOVA: Your finances today — Fictional demo data",
    "altWork": "KOVA: Work & Income · Pro — Fictional demo data",
    "previous": "Previous screen",
    "next": "Next screen",
    "navigation": "Main navigation",
    "pageTitle": "KOVA — finances in one place",
    "faqFreeQ": "Will KOVA be free?",
    "faqFreeA": "Yes. Core everyday finance features, backups and exports are free and do not require a KOVA account. Optional KOVA Premium (also labeled Pro) unlocks advanced local tools. Your saved records, core features, backup and ordinary export remain available when your subscription ends. Free includes exchange rates and joining one family. Creating a group, joining additional groups or becoming an owner requires KOVA Pro. Expiry does not remove existing memberships, roles or sharing.",
    "tourNote": "Explore real app screens with fictional data. Selected screens are interactive, but the preview does not save any data.",
    "tourChapters": "Choose a tour screen",
    "factAndroid": "Android 7.0+",
    "factOffline": "Free core features",
    "factAccount": "Optional Premium",
    "faqBackupQ": "How do I protect my data or change phones?",
    "faqBackupA": "A manual password-protected backup includes supported records and note content, including embedded images and files. It is not a device image: it excludes installation keys, widget settings and the notification inbox. A link to a Vault attachment or receipt photo does not contain its file; keep the original separately. A separate note export (such as TXT or ZIP) or receipt PDF is not protected by the backup password. Check the contents, attachments and recipient before sharing. After confirmation, import replaces the selected profile's supported data; keep an earlier copy and check the file and destination profile.",
    "faqOcrQ": "Does receipt scanning work offline?",
    "faqOcrA": "OCR uses a model bundled with the app. Take a photo or choose one from your gallery through the Android picker. Recognition can be wrong — check the amount, currency, and date before saving. Denying camera access does not block file selection. Pro: Saved records remain accessible. Premium is required for new operations in this module. Backup and export remain free.",
    "faqDeviceQ": "Which devices and audience is KOVA for?",
    "faqDeviceA": "KOVA is being prepared for Android phones running Android 7.0 or later. KOVA’s interface supports 27 languages; compatibility and language review are ongoing. Intended for ages 13+, subject to store and local requirements. There’s no iOS app. This is a development preview. The phone and watch apps have separate closed alpha tests on Google Play. The watch app isn’t available for public download.",
    "aboutKicker": "What is KOVA?",
    "aboutTitle": "A record of everyday finances.",
    "aboutCopy": "KOVA is an Android app for manually recording personal finances. Organize transactions, accounts and budgets, and use optional Premium tools if your income varies.",
    "aboutAudience": "For anyone who wants to keep their own financial records, whether their income is regular or variable.",
    "aboutForWhom": "App features",
    "aboutSpendingTitle": "Recording expenses",
    "aboutSpendingCopy": "Add expenses with an amount, date and category. Review recorded transactions by category.",
    "aboutGoalsTitle": "Spending limits",
    "aboutGoalsCopy": "Set category limits. Check how much of a limit you have used and what remains in the current period.",
    "aboutIncomeTitle": "Tracking work hours",
    "aboutIncomeCopy": "Pro · Record hours and pay rates to estimate earnings from work. The estimate may differ from your actual pay.",
    "aboutPrivacy": "KOVA stores your records locally without a KOVA cloud account, ads, analytics or a bank connection. Google Play checks purchases online, including when you reopen the app. Your records stay local by default. You choose what to share with other devices or family members.",
    "aboutAction": "Open the screen preview",
    "gmailCompose": "Compose in Gmail",
    "followLaunch": "Join the alpha test",
    "downloadApp": "Get it on Google Play",
    "launchChannel": "contact@kovacompass.app",
    "workScreenNote": "Fictional demo data · Pro · EN · USD · 2026-12-27",
    "plansKicker": "Planned for the first release",
    "plansTitle": "Free and Premium features",
    "plansCopy": "Test version — errors may occur. Consumer rights remain unchanged. Analyses need sufficient data. Tax tools cover supported countries and years only. No cloud sync.",
    "planFreeTitle": "KOVA Free",
    "planFreeCopy": "Everyday recording and control of your own data. With optional Android notification access, KOVA recognises selected payments locally. You review and confirm each suggestion yourself.",
    "planFreeOne": "Accounts, transactions and categories",
    "planFreeTwo": "Budgets · Goals · Recurring payments · Notes · Debts · KOVA Split",
    "planFreeThree": "Encryption, backup & data export · Exchange rates and joining one family",
    "planPremiumTitle": "KOVA Premium",
    "planPremiumCopy": "Optional subscription for advanced local tools. Everyday finance, your records and backup remain free. No KOVA account required.",
    "planPremiumOne": "Work & Income · Financial Calendar · Create a family, join more or take ownership",
    "planPremiumTwo": "Reports · Forecast · KOVA Score · Net Worth",
    "planPremiumThree": "Local receipt OCR · Tax Center · Vault · Life Planner · Price History",
    "plansNote": "KOVA Premium · Only an eligible offer shown by Google Play can start a trial, after you confirm the purchase there. 30 days free, then the price displayed by Google Play before purchase (Billed every month / Billed once a year). Automatically renews unless cancelled before the trial ends. Availability is determined by Google Play.",
    "plansDetails": "Read the subscription terms",
    "closingKicker": "KOVA · Android",
    "closingTitle": "KOVA closed alpha test",
    "closingCopy": "Open the Google Play testing link with an account that has access. If you cannot join, email contact@kovacompass.app with the address you use for Google Play. Do not send passwords or financial details. The app is not publicly available yet.",
    "closingSecondary": "You can also find KOVA on TikTok.",
    "forecastNote": "KOVA’s data-dependent analyses need enough relevant history. A Premium subscription does not replace those data requirements.",
    "faqDataQ": "How much data does each analysis need?",
    "faqDataA": "<p>You can record expenses and budgets from the start. Basic reports need 5 transactions across at least 3 different days.</p><ul><li>Variable spending estimate: at least 7 observation days and 2 expenses from the last 3 months. This is the threshold for one calculation component, not all of Premium.</li><li>Advanced reports: at least 60 days of history, 75 transactions, 20 days with transactions, and at least 1 budget or goal. All these conditions must be met.</li><li>Forecasts: at least 90 days of history, 100 transactions across 3 different months, and regular income or a recurring payment (recorded or detected). All these conditions must be met.</li></ul><p>Buying Premium does not replace the required history. Records in the profile count, including correctly imported data; the installation date alone is not enough. Forecasts remain estimates.</p>",
    "storyGoalTitle": "Income goal",
    "storyGoalCopy": "Set an income target and track incoming funds over your chosen period. This is separate from spending: expenses do not increase its progress.",
    "storyDemo": "Fictional demo data · Development version · EN · USD · 2026-12-27",
    "storyMotion": "Scroll animations",
    "betaVersionLabel": "Development version",
    "featurePaymentSuggestions": "Recurring payments",
    "featurePaymentSuggestionsCopy": "Check due dates and payment history for rent, bills and subscriptions. KOVA doesn’t transfer or collect money.",
    "featureAccounts": "Accounts",
    "featureAccountsCopy": "Manage accounts, balances and account visibility. You can record counts of notes and coins independently of the balance.",
    "galleryHistoricalNote": "The preview shows selected screens without allowing data entry or saving.",
    "alphaAccess": "Request access by email",
    "wearKicker": "Wear OS",
    "wearTitle": "KOVA on your watch",
    "wearOverview": "See your balance and the share for each category around the dial. Check progress on the goals and spending limits you set on your phone.",
    "wearActions": "Enter an expense or income on the watch; the phone confirms when it’s saved. Check off shopping items and tasks, or start and end a work shift with Premium. With a paired watch, you can also view shared family balances, goals and lists. Family views are read-only.",
    "wearAppearance": "Use the phone’s gradient or choose two colors just for the watch. Wear OS controls light and dark mode.",
    "wearAvailability": "This is a development preview. The phone and watch apps have separate closed alpha tests on Google Play. The watch app isn’t available for public download.",
    "wearMoreScreens": "Show more",
    "wearShotAccounts": "Choose account",
    "wearShotActive": "Working",
    "wearShotBreak": "On break",
    "wearShotCategories": "Choose category",
    "wearShotCategory": "Category",
    "wearShotExpense": "Add expense",
    "wearShotGoals": "Goals & limits",
    "wearShotHome": "Total balance",
    "wearShotIncome": "Add income",
    "wearShotOverview": "Overview",
    "wearShotShopping": "Shopping list",
    "wearShotTasks": "Tasks",
    "wearShotWork": "Work",
    "wearHomeAlt": "KOVA home screen on a Wear OS watch",
    "videoPlay": "Play video",
    "videoPrivacy": "The YouTube player connects to Google only after you click the button. YouTube may then use cookies or store data in your browser.",
    "videoWatch": "Watch on YouTube",
    "videoFrameTitle": "KOVA — app presentation on YouTube",
    "wearGalleryTitle": "Screens",
    "galleryTitle": "App screens",
    "videoStop": "Close player",
    "videoKicker": "Video",
    "videoTitle": "See KOVA in action",
    "videoCopy": "Watch a short introduction to KOVA.",
    "videoAction": "See the video",
    "featurePreviewHint": "Hover over or select a feature to see its screen and description.",
    "featurePreviewNote": "Fictional demo data",
    "featurePaymentPreviewNote": "Fictional demo data · EN · USD",
    "videoUnavailable": "Playback on this website is currently unavailable. You can watch the video on YouTube."
  },
  "ru": {
    "skip": "Перейти к содержимому",
    "tagline": "Учёт личных финансов.",
    "language": "Язык",
    "openMenu": "Открыть меню",
    "close": "Закрыть",
    "navFeatures": "Функции",
    "navScreens": "Экраны",
    "navSecurity": "Безопасность",
    "navLegal": "Документы",
    "navRoadmap": "Планы",
    "heroKicker": "KOVA: Money & Budget · Android · Альфа-тест",
    "heroTitle": "Бюджет и расходы<br><em>в телефоне.</em>",
    "homeTourKicker": "Обновлённый главный экран",
    "homeTourTitle": "Сколько останется после оплаты счетов?",
    "homeTourBalance": "Баланс и расходы",
    "homeTourBalanceCopy": "Выберите счёт и период, чтобы сравнить доходы и расходы.",
    "homeTourSummary": "Расходы по категориям",
    "homeTourSummaryCopy": "Нажмите на категорию, чтобы увидеть все операции, из которых складывается сумма.",
    "homeTourFinance": "Обзор финансов",
    "homeTourFinanceCopy": "Проверьте KOVA Score, прогноз баланса и чистую стоимость активов на одном экране.",
    "homeTourWork": "Работа и бюджет",
    "homeTourWorkCopy": "Посмотрите ближайшую смену, ожидаемый заработок и сколько может остаться после оплаты счетов.",
    "heroCopy": "Записывайте расходы и доходы, устанавливайте лимиты и цели по доходу. KOVA Premium также позволяет оценивать заработок на основе рабочих часов и графика.",
    "heroPrivacy": "По умолчанию данные хранятся локально. Вы выбираете, чем поделиться с семьёй или другими устройствами.",
    "projectStatus": "Статус проекта",
    "watchVideo": "Посмотреть приложение",
    "pauseVideo": "Пауза",
    "playVideo": "Воспроизвести",
    "releaseNote": "Закрытая альфа-версия KOVA для телефона доступна в Google Play участникам с одобренными аккаунтами.",
    "trustPrivacy": "Приватность прежде всего",
    "trustPrivacyCopy": "Зашифрованная база на устройстве",
    "trustReports": "Практичные итоги",
    "trustReportsCopy": "Отчёты на основе сохранённых данных",
    "trustOffline": "Работает офлайн",
    "trustOfflineCopy": "Основные финансы всегда доступны",
    "trustLife": "Для реальной жизни",
    "trustLifeCopy": "Бюджеты, цели, работа и заметки",
    "featureExpenses": "Расходы",
    "featureExpensesCopy": "Записывайте расходы, распределяйте их по категориям и узнавайте, на что уходят деньги.",
    "featureBudgets": "Бюджеты",
    "featureBudgetsCopy": "Устанавливайте лимиты расходов и следите, сколько ещё можно потратить.",
    "featureWork": "Работа и доход",
    "featureWorkCopy": "Pro · Учитывайте рабочие часы, оценивайте доход и включайте его в свой бюджет.",
    "featureCalendar": "Календарь",
    "featureCalendarCopy": "Pro · Соберите сроки оплаты счетов, поступления и другие финансовые события в одном календаре.",
    "featureReports": "Отчёты",
    "featureReportsCopy": "Pro · Просматривайте отчёты о доходах и расходах, а также прогнозы на основе истории записей. Доступность аналитики зависит от объёма данных.",
    "featureGoals": "Цели",
    "featureGoalsCopy": "Для целей по доходам и лимитов расходов можно указать период или выбрать «Без периода». Во втором случае прогресс не сбрасывается в начале месяца.",
    "clarityKicker": "Приложение",
    "clarityTitle": "Обзор приложения",
    "clarityCopy": "Настоящие экраны приложения с вымышленными данными. В обзоре доступны лишь отдельные переходы, сохранение данных невозможно.",
    "clarityAccounts": "Счета, транзакции и категории",
    "clarityReports": "Отчёты и прогнозы",
    "clarityWork": "Работа и доход",
    "clarityGoals": "Цели и капитал",
    "clarityCurrency": "Точность для разных валют",
    "clarityOffline": "Офлайн-доступ к основным данным",
    "exploreScreens": "Посмотреть экраны",
    "screenOverview": "Тёмная тема",
    "screenOverviewCopy": "Баланс и записанный расход",
    "screenFeatures": "Светлая тема",
    "screenFeaturesCopy": "Те же данные, другое оформление",
    "screenWork": "Локальные заметки",
    "screenWorkCopy": "Вымышленные демонстрационные данные · EN · USD · 2026-12-27",
    "securityKicker": "Приватность",
    "securityTitle": "Финансовые данные на вашем устройстве.",
    "securityCopy": "По умолчанию данные хранятся локально. Вы выбираете, чем поделиться с семьёй или другими устройствами. После проверки покупки в Google Play доступ к Pro без интернета возможен до 48 часов. Перезагрузка телефона или изменение времени могут потребовать новой проверки. Записи и основные функции остаются доступны.",
    "securityModel": "О безопасности",
    "secureLocal": "Локальное шифрование",
    "secureOwner": "Изоляция данных",
    "secureOwnerCopy": "Записи привязаны к владельцу",
    "secureNoBank": "Без банковских паролей",
    "secureNoBankCopy": "KOVA не подключается к банку",
    "secureOnline": "Резервная копия и экспорт",
    "secureOnlineCopy": "Ручное резервное копирование и экспорт",
    "legalKicker": "Документы",
    "legalTitle": "Документы и правила",
    "legalCopy": "Ознакомьтесь с политикой конфиденциальности и условиями тестовой версии KOVA. Сведения о файлах cookie и аналитике сайта приведены отдельно.",
    "privacyTitle": "Политика конфиденциальности",
    "privacyCopy": "Финансы на телефоне, покупки через Google Play и обращение в поддержку.",
    "termsTitle": "Условия использования",
    "termsCopy": "Бесплатные основные функции, необязательный Premium и условия подписки.",
    "cookiesTitle": "Файлы cookie",
    "cookiesCopy": "Настройки и хранилище браузера.",
    "privacyShort": "Приватность",
    "termsShort": "Условия",
    "cookiesShort": "Файлы cookie",
    "activeDevelopment": "Бесплатные основные функции + необязательный Premium · до выпуска",
    "cookieSettings": "Настройки",
    "navFaq": "Вопросы",
    "navStatus": "Проект",
    "galleryHint": "Нажмите активную кнопку на экране или выберите экран из списка.",
    "secureLocalCopy": "Зашифрованная база на устройстве",
    "projectKicker": "Первый выпуск",
    "projectHeading": "Основные функции бесплатно. Больше возможностей с Premium.",
    "projectCopy": "KOVA: Money & Budget разрабатывается для Android с бесплатными основными функциями и дополнительной подпиской Premium. Публичное скачивание и продажа пока недоступны.",
    "availability": "Доступность приложения",
    "roadmapLink": "Над чем мы работаем",
    "updatesLink": "Последние изменения",
    "faqKicker": "Полезно знать",
    "faqTitle": "Вопросы о приложении",
    "faqCopy": "Информация о доступности, данных и функциях.",
    "faqDownloadQ": "Можно ли уже скачать KOVA?",
    "faqDownloadA": "Откройте ссылку на тест в Google Play с аккаунта, у которого есть доступ. Если не удаётся присоединиться, напишите на contact@kovacompass.app, указав адрес, который используете в Google Play. Не отправляйте пароли или финансовые данные. Приложение пока недоступно для публичного скачивания.",
    "faqOfflineQ": "Работает ли приложение без интернета?",
    "faqOfflineA": "Финансовые данные и бесплатные основные функции работают на устройстве. Для покупки, восстановления и обновления доступа Premium нужны Google Play и интернет. В текущей версии повторная проверка может понадобиться не позднее чем через 48 часов или после перезагрузки телефона. Ваши записи сохраняются, а основные функции и экспорт остаются доступными. Синхронизации финансовых данных с облаком и подключения к банкам нет. Курсы валют. Для конвертации, графиков и сводок KOVA может автоматически загружать общедоступные таблицы Frankfurter и NBP по HTTPS. Поставщики видят IP-адрес и технические данные запроса, но не выбранную валютную пару, суммы, счета или операции. Курсы и история сохраняются на устройстве.",
    "faqBankQ": "Нужно ли подключать банковский счёт?",
    "faqBankA": "Нет. KOVA не запрашивает пароли от банка. Счета в приложении помогают упорядочить финансовые данные, которые вы записываете. При добровольном доступе к уведомлениям Android KOVA распознаёт отдельные платежи на устройстве. Каждую подсказку проверяете и подтверждаете вы сами.",
    "faqEstimateQ": "Гарантированы ли прогнозы и суммы нетто?",
    "faqEstimateA": "Нет. Это оценки на основе записанных данных и настроек. Они могут отличаться от фактических выплат и не заменяют документы работодателя или индивидуальную консультацию.",
    "faqWebsiteQ": "Есть ли у сайта доступ к моим финансам?",
    "faqWebsiteA": "Аналитика сайта и аналитические cookies отключены. Сайт не имеет доступа к финансовым записям приложения. Проигрыватель YouTube подключается к Google только после нажатия кнопки. После этого YouTube может использовать файлы cookie или сохранять данные в браузере.",
    "altHome": "KOVA: Финансы сегодня — Вымышленные демонстрационные данные",
    "deviceTablet": "Планшет",
    "altTablet": "Планшет — KOVA: Финансы сегодня — Вымышленные демонстрационные данные",
    "altProfile": "KOVA: Счета — Вымышленные демонстрационные данные",
    "altFeatures": "KOVA: Финансы сегодня — Вымышленные демонстрационные данные",
    "altWork": "KOVA: Работа и доход · Pro — Вымышленные демонстрационные данные",
    "previous": "Предыдущий экран",
    "next": "Следующий экран",
    "navigation": "Основная навигация",
    "pageTitle": "KOVA — финансы в одном месте",
    "faqFreeQ": "Будет ли KOVA бесплатной?",
    "faqFreeA": "Да. Основные функции для повседневных финансов, резервное копирование и экспорт бесплатны и не требуют аккаунта KOVA. Дополнительная подписка KOVA Premium (также обозначается Pro) открывает расширенные локальные инструменты. После окончания подписки сохраняется доступ к записям, основным функциям, резервным копиям и обычному экспорту. В Free доступны курсы валют и вступление в одну семью. Для создания группы, вступления в дополнительные семьи или получения роли владельца нужна подписка KOVA Pro. После её окончания сохраняются членство, роли и возможность обмена данными.",
    "tourNote": "Настоящие экраны приложения с вымышленными данными. В обзоре доступны лишь отдельные переходы, сохранение данных невозможно.",
    "tourChapters": "Выберите экран презентации",
    "factAndroid": "Android 7.0+",
    "factOffline": "Основные функции бесплатно",
    "factAccount": "Дополнительный Premium",
    "faqBackupQ": "Как защитить данные и сменить телефон?",
    "faqBackupA": "Ручная копия с паролем включает поддерживаемые записи и заметки со встроенными изображениями и файлами. Она не переносит ключи установки, настройки виджетов и список уведомлений. Ссылка на вложение Сейфа или фото чека не содержит самого файла; храните оригинал отдельно. Отдельный экспорт заметки (например, TXT или ZIP) или чека в PDF не защищён паролем копии. До отправки проверьте содержимое, вложения и получателя. После подтверждения импорт заменяет поддерживаемые данные выбранного профиля; сохраните прежнюю копию и проверьте файл и целевой профиль.",
    "faqOcrQ": "Работает ли сканирование чеков офлайн?",
    "faqOcrA": "OCR использует модель из состава приложения. Можно сделать фото или выбрать его из галереи через системный выбор Android. Распознавание может ошибаться — проверьте сумму, валюту и дату перед сохранением. Отказ в доступе к камере не блокирует выбор файла. Pro: Сохранённые данные остаются доступны. Для новых операций в этом модуле нужен Premium. Резервное копирование и экспорт остаются бесплатными.",
    "faqDeviceQ": "Для каких устройств и пользователей создаётся KOVA?",
    "faqDeviceA": "KOVA готовится для телефонов Android под управлением Android 7.0 или более поздней версии. Интерфейс KOVA поддерживает 27 языков; совместимость и языковая проверка продолжаются. Предназначено для пользователей от 13 лет с учётом требований магазина и местных правил. Версии для iOS нет. Это предварительный показ версии в разработке. Приложения для телефонов и часов проходят отдельные закрытые альфа-тесты в Google Play. Версии для часов в открытом доступе нет.",
    "aboutKicker": "Что такое KOVA?",
    "aboutTitle": "Учёт повседневных финансов.",
    "aboutCopy": "KOVA — приложение для Android для ручного учёта личных финансов. Ведите операции, счета и бюджеты, а при переменном доходе пользуйтесь дополнительными инструментами Premium.",
    "aboutAudience": "Для тех, кто хочет вести собственный учёт финансов, независимо от того, постоянный доход или переменный.",
    "aboutForWhom": "Функции приложения",
    "aboutSpendingTitle": "Учёт расходов",
    "aboutSpendingCopy": "Добавляйте расходы с указанием суммы, даты и категории. Просматривайте записанные операции по категориям.",
    "aboutGoalsTitle": "Лимиты расходов",
    "aboutGoalsCopy": "Устанавливайте лимиты категорий. Проверяйте, какая часть лимита использована и сколько осталось в текущем периоде.",
    "aboutIncomeTitle": "Учёт рабочего времени",
    "aboutIncomeCopy": "Pro · Записывайте рабочие часы и ставки, чтобы оценить заработок. Оценка может отличаться от фактической выплаты.",
    "aboutPrivacy": "KOVA хранит записи локально, не требует облачной учётной записи KOVA, не подключается к банку и не использует рекламу или аналитику использования. Google Play проверяет покупки через интернет, в том числе при повторном открытии приложения. По умолчанию данные хранятся локально. Вы выбираете, чем поделиться с семьёй или другими устройствами.",
    "aboutAction": "Открыть обзор экранов",
    "gmailCompose": "Написать в Gmail",
    "followLaunch": "Присоединиться к альфа-тесту",
    "downloadApp": "Скачать в Google Play",
    "launchChannel": "contact@kovacompass.app",
    "workScreenNote": "Вымышленные демонстрационные данные · Pro · EN · USD · 2026-12-27",
    "plansKicker": "Планируется к первому выпуску",
    "plansTitle": "Функции Free и Premium",
    "plansCopy": "В тестовой версии возможны ошибки. Права потребителя сохраняются. Для анализа нужны данные. Налоги: только поддерживаемые страны и годы. Без облачной синхронизации.",
    "planFreeTitle": "KOVA Free",
    "planFreeCopy": "Ежедневная запись и контроль собственных данных. При добровольном доступе к уведомлениям Android KOVA распознаёт отдельные платежи на устройстве. Каждую подсказку проверяете и подтверждаете вы сами.",
    "planFreeOne": "Счета, транзакции и категории",
    "planFreeTwo": "Бюджеты · Цели · Регулярные платежи · Заметки · Долги · KOVA Split",
    "planFreeThree": "Шифрование, резервные копии и экспорт · Курсы валют и вступление в одну семью",
    "planPremiumTitle": "KOVA Premium",
    "planPremiumCopy": "Необязательная подписка на расширенные локальные инструменты. Повседневный учёт, ваши данные и резервное копирование остаются бесплатными. Аккаунт KOVA не требуется.",
    "planPremiumOne": "Работа и доход · Финансовый календарь · Создание семей, дополнительные группы и получение роли владельца",
    "planPremiumTwo": "Отчеты · Прогноз · Оценка KOVA · Капитал",
    "planPremiumThree": "Локальное распознавание чеков (OCR) · Налоги · Хранилище · Планировщик жизни · История цен",
    "plansNote": "KOVA Premium · Пробный период начинается только после подтверждения покупки доступного вам предложения в Google Play. 30 дней бесплатно, затем цена, показанная Google Play перед покупкой (Оплата каждый месяц / Оплата раз в год). Подписка продлевается автоматически, если не отменить её до конца пробного периода. Доступность определяет Google Play.",
    "plansDetails": "Условия подписки",
    "closingKicker": "KOVA · Android",
    "closingTitle": "Закрытое альфа-тестирование KOVA",
    "closingCopy": "Откройте ссылку на тест в Google Play с аккаунта, у которого есть доступ. Если не удаётся присоединиться, напишите на contact@kovacompass.app, указав адрес, который используете в Google Play. Не отправляйте пароли или финансовые данные. Приложение пока недоступно для публичного скачивания.",
    "closingSecondary": "Вы также можете найти KOVA на TikTok.",
    "forecastNote": "Функции появляются по мере использования KOVA и добавления нужных данных. Это относится и к Pro: подписка не покажет анализ, зависящий от данных, пока не накопится достаточно подходящей истории.",
    "faqDataQ": "Сколько данных нужно для разных видов анализа?",
    "faqDataA": "<p>Записывать расходы и бюджеты можно с самого начала. Для базовых отчётов нужны 5 транзакций за минимум 3 разных дня.</p><ul><li>Оценка переменных расходов: минимум 7 дней наблюдения и 2 расхода за последние 3 месяца. Это порог одного компонента расчёта, а не всего Premium.</li><li>Расширенные отчёты: минимум 60 дней истории, 75 транзакций, 20 дней с транзакциями и хотя бы 1 бюджет или цель. Все условия должны выполняться одновременно.</li><li>Прогнозы: минимум 90 дней истории, 100 транзакций за 3 разных месяца и регулярный доход или повторяющийся платёж (записанный либо обнаруженный). Все условия должны выполняться одновременно.</li></ul><p>Покупка Premium не заменяет нужную историю. Учитываются записи профиля, включая корректно импортированные данные; одной даты установки недостаточно. Прогнозы остаются оценками.</p>",
    "storyGoalTitle": "Цель дохода",
    "storyGoalCopy": "Установите цель по доходу и отслеживайте поступления за выбранный период. Это отдельная функция: расходы не приближают достижение цели.",
    "storyDemo": "Вымышленные демонстрационные данные · Версия в разработке · EN · USD · 2026-12-27",
    "storyMotion": "Анимация при прокрутке",
    "betaVersionLabel": "Версия в разработке",
    "featurePaymentSuggestions": "Регулярные платежи",
    "featurePaymentSuggestionsCopy": "Проверяйте сроки и историю оплаты аренды, счетов и подписок. KOVA не переводит и не списывает деньги.",
    "featureAccounts": "Счета",
    "featureAccountsCopy": "Управляйте счетами, остатками и видимостью счетов. Количество банкнот и монет можно учитывать независимо от остатка.",
    "galleryHistoricalNote": "В обзоре показаны отдельные экраны без возможности вводить или сохранять данные.",
    "alphaAccess": "Запросить доступ по почте",
    "wearKicker": "Wear OS",
    "wearTitle": "KOVA на часах",
    "wearOverview": "На круговом экране видны баланс и доля каждой категории. Здесь же можно посмотреть прогресс по целям и лимитам расходов, заданным на телефоне.",
    "wearActions": "Введите расход или доход на часах — сохранение подтвердит телефон. На часах можно отмечать покупки и задачи, а с Premium — начинать и завершать рабочую смену. На сопряжённых часах также можно просматривать общие остатки, цели и списки. Семейные данные доступны только для чтения.",
    "wearAppearance": "Можно использовать градиент телефона или выбрать для часов два других цвета. Светлая и тёмная темы зависят от настроек Wear OS.",
    "wearAvailability": "Это предварительный показ версии в разработке. Приложения для телефонов и часов проходят отдельные закрытые альфа-тесты в Google Play. Версии для часов в открытом доступе нет.",
    "wearMoreScreens": "Показать ещё",
    "wearShotAccounts": "Выберите счёт",
    "wearShotActive": "Рабочая смена идёт",
    "wearShotBreak": "Перерыв",
    "wearShotCategories": "Выберите категорию",
    "wearShotCategory": "Категория",
    "wearShotExpense": "Добавить расход",
    "wearShotGoals": "Цели и лимиты",
    "wearShotHome": "Общий баланс",
    "wearShotIncome": "Добавить доход",
    "wearShotOverview": "Обзор",
    "wearShotShopping": "Список покупок",
    "wearShotTasks": "Задачи",
    "wearShotWork": "Работа",
    "wearHomeAlt": "Главный экран KOVA на часах с Wear OS",
    "videoPlay": "Воспроизвести видео",
    "videoPrivacy": "Проигрыватель YouTube подключается к Google только после нажатия кнопки. После этого YouTube может использовать файлы cookie или сохранять данные в браузере.",
    "videoWatch": "Смотреть на YouTube",
    "videoFrameTitle": "KOVA — презентация приложения на YouTube",
    "wearGalleryTitle": "Экраны",
    "galleryTitle": "Экраны приложения",
    "videoStop": "Закрыть проигрыватель",
    "videoKicker": "Видео",
    "videoTitle": "Посмотрите KOVA в действии",
    "videoCopy": "Посмотрите короткую презентацию приложения KOVA.",
    "videoAction": "Посмотреть видео",
    "featurePreviewHint": "Наведите курсор на функцию или выберите её, чтобы увидеть её экран и описание.",
    "featurePreviewNote": "Вымышленные демонстрационные данные",
    "featurePaymentPreviewNote": "Вымышленные демонстрационные данные · EN · USD",
    "videoUnavailable": "Воспроизведение на этом сайте пока недоступно. Видео можно посмотреть на YouTube."
  }
};
  const videoSlides = [
  {
    "id": "home",
    "image": "assets/screenshots/current-20261227-dark-home.png",
    "title": {
      "pl": "Finanse na dziś",
      "en": "Your finances today",
      "ru": "Финансы сегодня"
    },
    "caption": {
      "pl": "Główny panel i codzienny przegląd.",
      "en": "Main dashboard and daily overview.",
      "ru": "Основной экран и ежедневный обзор."
    },
    "copy": {
      "pl": "Twoje dane finansowe pozostają na tym urządzeniu. Nie potrzebujesz konta KOVA w chmurze, rejestracji ani synchronizacji finansów z chmurą.",
      "en": "Your financial records stay on this device. No KOVA cloud account, registration or financial cloud sync is required.",
      "ru": "Финансовые данные остаются на этом устройстве. Облачный аккаунт KOVA, регистрация и облачная синхронизация финансов не требуются."
    }
  },
  {
    "id": "accounts",
    "image": "assets/screenshots/current-20261227-dark-accounts.png",
    "title": {
      "pl": "Konta",
      "en": "Accounts",
      "ru": "Счета"
    },
    "caption": {
      "pl": "Zarządzaj saldami i widocznością kont.",
      "en": "Manage balances and account visibility.",
      "ru": "Управление балансами и видимостью счетов."
    },
    "copy": {
      "pl": "Zarządzaj kontami, saldami i widocznością kont. Liczbę banknotów i monet możesz ewidencjonować niezależnie od salda.",
      "en": "Manage accounts, balances and account visibility. You can record counts of notes and coins independently of the balance.",
      "ru": "Управляйте счетами, остатками и видимостью счетов. Количество банкнот и монет можно учитывать независимо от остатка."
    }
  },
  {
    "id": "transactions",
    "image": "assets/screenshots/current-20261227-dark-transactions.png",
    "title": {
      "pl": "Transakcje",
      "en": "Transactions",
      "ru": "Транзакции"
    },
    "caption": {
      "pl": "Śledź wydatki, przychody, przelewy i zwroty.",
      "en": "Track spending, income, transfers and refunds.",
      "ru": "Учет расходов, доходов, переводов и возвратов."
    },
    "copy": {
      "pl": "Dodawaj wydatki z kwotą, datą i kategorią. Przeglądaj zapisane transakcje według kategorii.",
      "en": "Add expenses with an amount, date and category. Review recorded transactions by category.",
      "ru": "Добавляйте расходы с указанием суммы, даты и категории. Просматривайте записанные операции по категориям."
    }
  },
  {
    "id": "budgets",
    "image": "assets/screenshots/current-20261227-dark-budgets.png",
    "title": {
      "pl": "Budżety i limity",
      "en": "Budgets and limits",
      "ru": "Бюджеты и лимиты"
    },
    "caption": {
      "pl": "Ustawiaj limity i śledź miesięczny postęp.",
      "en": "Set limits and track monthly progress.",
      "ru": "Лимиты и прогресс за месяц."
    },
    "copy": {
      "pl": "Ustal limity kategorii. Sprawdzaj, jaka część limitu została wykorzystana i ile pozostało w bieżącym okresie.",
      "en": "Set category limits. Check how much of a limit you have used and what remains in the current period.",
      "ru": "Устанавливайте лимиты категорий. Проверяйте, какая часть лимита использована и сколько осталось в текущем периоде."
    }
  },
  {
    "id": "recurring",
    "image": "assets/screenshots/current-20261227-dark-recurring.png",
    "title": {
      "pl": "Stałe opłaty",
      "en": "Recurring payments",
      "ru": "Регулярные платежи"
    },
    "caption": {
      "pl": "Śledź subskrypcje, czynsz i rachunki.",
      "en": "Track subscriptions, rent and repeating bills.",
      "ru": "Подписки, аренда и повторяющиеся счета."
    },
    "copy": {
      "pl": "Powtarzające się rachunki mają własne terminy i historię rozliczeń. KOVA porządkuje zapisy — nie wykonuje przelewów ani nie pobiera pieniędzy.",
      "en": "Recurring bills have their own due dates and payment history. KOVA organises records; it does not transfer or collect money.",
      "ru": "У повторяющихся счетов есть сроки и история оплаты. KOVA упорядочивает записи — не переводит и не списывает деньги."
    }
  },
  {
    "id": "reports",
    "image": "assets/screenshots/current-20261227-dark-reports.png",
    "title": {
      "pl": "Raporty · Pro",
      "en": "Reports · Pro",
      "ru": "Отчёты · Pro"
    },
    "caption": {
      "pl": "Przychody · Wydatki · Przepływ netto",
      "en": "Income · Expenses · Net Cash Flow",
      "ru": "Доходы · Расходы · Чистый поток"
    },
    "copy": {
      "pl": "Przeglądaj raporty przychodów i wydatków oraz prognozy oparte na zapisanej historii. Dostępność analiz zależy od liczby danych.",
      "en": "Review income and expense reports and forecasts based on recorded history. Analysis availability depends on the amount of data.",
      "ru": "Просматривайте отчёты о доходах и расходах, а также прогнозы на основе истории записей. Доступность аналитики зависит от объёма данных."
    }
  },
  {
    "id": "calendar",
    "image": "assets/screenshots/current-20261227-dark-calendar.png",
    "title": {
      "pl": "Kalendarz finansowy · Pro",
      "en": "Financial calendar · Pro",
      "ru": "Финансовый календарь · Pro"
    },
    "caption": {
      "pl": "Wydarzenia i terminy w jednym widoku",
      "en": "Events and due dates in one view",
      "ru": "События и сроки в одном месте"
    },
    "copy": {
      "pl": "Zapisane operacje i terminy opłat na osi miesiąca. Wybierz dzień, żeby zobaczyć jego zdarzenia bez przeszukiwania całej historii.",
      "en": "Recorded transactions and bill dates across the month. Select a day to see its events without searching the entire history.",
      "ru": "Операции и сроки платежей в течение месяца. Выберите день, чтобы увидеть его события без поиска по всей истории."
    }
  },
  {
    "id": "notes",
    "image": "assets/screenshots/current-20261227-dark-notes.png",
    "title": {
      "pl": "Notatki",
      "en": "Notes",
      "ru": "Заметки"
    },
    "caption": {
      "pl": "Plany, listy i codzienne sprawy",
      "en": "Plans, lists and everyday details",
      "ru": "Планы, списки и повседневные дела"
    },
    "copy": {
      "pl": "Zapisuj notatki, pomysły i kontekst finansowy.",
      "en": "Capture notes, ideas and linked finance context.",
      "ru": "Заметки, идеи и связанный финансовый контекст."
    }
  }
];
  for (const [code, data] of Object.entries(window.KOVA_TRANSLATIONS || {})) {
    dictionaries[code] = data.home;
    videoSlides.forEach((slide,index) => { for (const key of ['title','caption','copy']) slide[key][code] = data.slides[index][key]; });
  }
  window.addEventListener?.('kova:locale-loaded', ({detail:{code,data}}) => { dictionaries[code]=data.home; videoSlides.forEach((slide,index)=>{for(const key of ['title','caption','copy'])slide[key][code]=data.slides[index][key];}); });
  const supported = window.KOVA_LANGUAGES?.codes || Object.keys(dictionaries);
  let language = window.KOVA_LANGUAGES.initial();
  const copy = () => dictionaries[language];
  window.KOVA_PREVIEW_CONTENT = () => ({language,copy:copy(),slides:videoSlides,demo:window.KOVA_TRANSLATIONS?.[language]?.extra.demo || {pl:"fikcyjne dane demonstracyjne",en:"fictional demo data",ru:"вымышленные данные"}[language],error:window.KOVA_TRANSLATIONS?.[language]?.legal.error || {pl:"Nie udało się wczytać ekranu. Spróbuj ponownie.",en:"The screen could not be loaded. Please try again.",ru:"Не удалось загрузить экран. Повторите попытку."}[language]});
  const isLocalOwner = location.protocol === 'file:' || ['localhost', '127.0.0.1', '::1'].includes(location.hostname);

  function applyLanguage() {
    document.documentElement.lang = language;
    document.querySelector('#site-language').value = language;
    document.querySelectorAll('[data-i18n]').forEach(node => { const value = copy()[node.dataset.i18n]; if (value) node.textContent = value; });
    document.querySelectorAll('[data-i18n-html]').forEach(node => { const value = copy()[node.dataset.i18nHtml]; if (value) node.innerHTML = value; });
    document.querySelectorAll('[data-i18n-alt]').forEach(node => { node.alt = copy()[node.dataset.i18nAlt]; });
    document.querySelectorAll('[data-i18n-aria]').forEach(node => { const value=copy()[node.dataset.i18nAria]; if(value) node.setAttribute('aria-label',value); });
    document.querySelectorAll('[data-screen-index]').forEach(figure => {
      const slide = videoSlides[Number(figure.dataset.screenIndex)];
      figure.querySelector('b').textContent = slide.title[language];
      figure.querySelector('figcaption span').textContent = slide.caption?.[language] || slide.copy[language];
      figure.querySelector('img').alt = `${slide.title[language]} — ${(window.KOVA_TRANSLATIONS?.[language]?.extra.demo || {pl:'fikcyjne dane demonstracyjne',en:'fictional demo data',ru:'вымышленные данные'}[language])}`;
    });
    document.querySelectorAll('[data-lightbox]').forEach(button => { button.setAttribute('aria-label', `${(window.KOVA_TRANSLATIONS?.[language]?.extra.enlarge || {pl:'Powiększ',en:'Enlarge',ru:'Увеличить'}[language])}: ${button.querySelector('img').alt}`); });
    document.querySelector('.topbar .brand').setAttribute('aria-label', copy().pageTitle);
    document.querySelector('.hero-showcase').setAttribute('aria-label', copy().galleryTitle);
    document.querySelector('.feature-strip').setAttribute('aria-label', copy().navFeatures);
    document.querySelector('.menu-button').setAttribute('aria-label', copy().openMenu);
    document.title = copy().pageTitle;
    document.querySelector('meta[name="description"]').content = copy().heroCopy;
    document.querySelector('meta[property="og:title"]').content = copy().pageTitle;
    document.querySelector('meta[property="og:description"]').content = copy().heroCopy;
    document.querySelector('.main-nav').setAttribute('aria-label', copy().navigation);
    document.querySelector('[data-video-prev]').setAttribute('aria-label', copy().previous);
    document.querySelector('[data-video-next]').setAttribute('aria-label', copy().next);
    document.querySelector('.lightbox>button').setAttribute('aria-label', copy().close);
    document.querySelectorAll('[data-legal-link]').forEach(link => { link.href = `${link.dataset.legalLink}?lang=${language}`; });
    const url = new URL(location.href); url.searchParams.set('lang', language); history.replaceState(null, '', url);
    renderVideoSlide();
    window.KOVA_PHONE_PREVIEW?.refresh();
    window.dispatchEvent(new Event('kova:video-language'));
  }

  document.querySelectorAll('[data-local-workspace]').forEach(node => { node.hidden = !isLocalOwner; });
  document.querySelector('#site-language').addEventListener('change', event => { language = event.target.value; applyLanguage(); });

  const capture=path=>window.KOVA_CAPTURES?.url(path)||path;
  const lightbox = document.querySelector('.lightbox');
  const lightboxImage = lightbox.querySelector('img');
  const galleryLinks = [...document.querySelectorAll('[data-lightbox]')];
  // The same native screen can appear in the story and gallery. Count only
  // unique images; preserve direct image links for no-JS and modified clicks.
  const groupButtons=link=>[...new Map(galleryLinks.filter(candidate=>(candidate.dataset.lightboxGroup||'phone')===(link.dataset.lightboxGroup||'phone')).map(item=>[item.dataset.lightbox,item])).values()];
  let galleryButtons=[];
  let lightboxIndex=0,lightboxOpener;
  function showLightbox(index){
    lightboxIndex=(index+galleryButtons.length)%galleryButtons.length;
    const button=galleryButtons[lightboxIndex];
    lightboxImage.src=capture(button.dataset.lightbox);lightboxImage.alt=button.querySelector('img').alt;
    lightbox.querySelector('[data-lightbox-counter]').textContent=`${lightboxIndex+1} / ${galleryButtons.length}`;
    lightbox.querySelector('[data-lightbox-prev]').setAttribute('aria-label',copy().previous);
    lightbox.querySelector('[data-lightbox-next]').setAttribute('aria-label',copy().next);
  }
  galleryLinks.forEach(link => link.addEventListener('click', event => {
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0||typeof lightbox.showModal!=='function')return;
    event.preventDefault();
    lightboxOpener=link;
    galleryButtons=groupButtons(link);
    showLightbox(galleryButtons.findIndex(item=>item.dataset.lightbox===link.dataset.lightbox));
    lightbox.showModal();
  }));
  lightbox.querySelector('button').addEventListener('click', () => lightbox.close());
  lightbox.addEventListener('click', event => { if (event.target === lightbox) lightbox.close(); });
  lightbox.querySelector('[data-lightbox-prev]').addEventListener('click',()=>showLightbox(lightboxIndex-1));
  lightbox.querySelector('[data-lightbox-next]').addEventListener('click',()=>showLightbox(lightboxIndex+1));
  lightbox.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();showLightbox(event.key==='Home'?0:event.key==='End'?galleryButtons.length-1:lightboxIndex+(event.key==='ArrowLeft'?-1:1));});
  lightbox.addEventListener('close',()=>lightboxOpener?.focus({preventScroll:true}));

  const videoDialog = document.querySelector('[data-video-dialog]');
  const videoImage = document.querySelector('[data-video-image]');
  const videoTitle = document.querySelector('[data-video-title]');
  const videoCopy = document.querySelector('[data-video-copy]');
  const videoCounter = document.querySelector('[data-video-counter]');
  const videoProgress = document.querySelector('[data-video-progress]');
  const videoPlayLabel = document.querySelector('[data-video-play-label]');
  const videoPlayIcon = document.querySelector('[data-video-play] use');
  const videoChapters = document.querySelector('[data-video-chapters]');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let videoIndex = 0;
  let videoPlaying = false;
  let videoTimer;

  videoSlides.forEach((slide, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.videoChapter = String(index);
    button.addEventListener('click', () => {
      videoIndex = index;
      videoPlaying = false;
      renderVideoSlide();
      scheduleVideo();
    });
    videoChapters.append(button);
  });

  function renderVideoSlide() {
    const slide = videoSlides[videoIndex];
    if (!slide || !videoImage) return;
    if (videoDialog.open) videoImage.src = capture(slide.image);
    videoImage.alt = slide.title[language];
    videoTitle.textContent = slide.title[language];
    videoCopy.textContent = slide.copy[language];
    videoCounter.textContent = `${videoIndex + 1} / ${videoSlides.length}`;
    videoProgress.style.width = `${((videoIndex + 1) / videoSlides.length) * 100}%`;
    videoPlayLabel.textContent = videoPlaying ? copy().pauseVideo : copy().playVideo;
    videoPlayIcon.setAttribute('href', `assets/icons.svg#${videoPlaying ? 'pause' : 'play'}`);
    videoChapters.setAttribute('aria-label', copy().tourChapters);
    videoChapters.querySelectorAll('button').forEach((button, index) => {
      button.textContent = `${String(index + 1).padStart(2, '0')}  ${videoSlides[index].title[language]}`;
      button.setAttribute('aria-current', index === videoIndex ? 'step' : 'false');
    });
    if (videoDialog.open) videoChapters.querySelector('[aria-current="step"]').scrollIntoView({block:'nearest', inline:'nearest', behavior:reduceMotion ? 'instant' : 'smooth'});
    videoTitle.setAttribute('aria-live', videoPlaying ? 'off' : 'polite');
  }
  function scheduleVideo() {
    clearInterval(videoTimer);
    if (videoPlaying && videoDialog.open && !document.hidden) videoTimer = setInterval(() => {
      if (videoIndex === videoSlides.length - 1) { videoPlaying = false; clearInterval(videoTimer); }
      else videoIndex += 1;
      renderVideoSlide();
    }, 7000);
  }
  window.addEventListener?.('kova:capture-theme',()=>{
    if(lightbox.open)showLightbox(lightboxIndex);
    if(videoDialog.open)renderVideoSlide();
  });
  function changeVideo(direction) { videoIndex = (videoIndex + direction + videoSlides.length) % videoSlides.length; videoPlaying = false; renderVideoSlide(); scheduleVideo(); }
  document.querySelectorAll('[data-video-open]').forEach(button => button.addEventListener('click', async event => {
    if(button.tagName==='A'&&(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0))return;
    event.preventDefault();
    if(window.KOVA_PHONE_PREVIEW && await window.KOVA_PHONE_PREVIEW.open()){
      if(button.tagName==='A'&&button.hash&&location.hash!==button.hash)history.pushState(null,'',button.hash);
      return;
    }
    videoIndex = 0; videoPlaying = false; videoDialog.showModal(); renderVideoSlide(); scheduleVideo();
  }));
  document.querySelector('[data-video-close]').addEventListener('click', () => { clearInterval(videoTimer); videoDialog.close(); });
  document.querySelector('[data-video-prev]').addEventListener('click', () => changeVideo(-1));
  document.querySelector('[data-video-next]').addEventListener('click', () => changeVideo(1));
  document.querySelector('[data-video-play]').addEventListener('click', () => {
    if (!videoPlaying && videoIndex === videoSlides.length - 1) videoIndex = 0;
    videoPlaying = !videoPlaying;
    renderVideoSlide();
    scheduleVideo();
  });
  videoDialog.addEventListener('click', event => { if (event.target === videoDialog) { clearInterval(videoTimer); videoDialog.close(); } });
  videoDialog.addEventListener('close', () => clearInterval(videoTimer));
  document.addEventListener('visibilitychange', scheduleVideo);
  videoDialog.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') changeVideo(event.key === 'ArrowLeft' ? -1 : 1);
    else { videoIndex = event.key === 'Home' ? 0 : videoSlides.length - 1; videoPlaying = false; renderVideoSlide(); scheduleVideo(); }
  });

  // A direct FAQ link opens its answer, including after switching languages.
  const openLinkedAnswer = () => {
    if (location.hash === '#analysis-data') document.getElementById('analysis-data').open = true;
  };
  document.querySelectorAll('a[href="#analysis-data"]').forEach(link => link.addEventListener('click', () => {
    document.getElementById('analysis-data').open = true;
  }));
  window.addEventListener('hashchange', openLinkedAnswer);
  openLinkedAnswer();
  applyLanguage();
})();
