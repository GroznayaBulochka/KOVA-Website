# KOVA — końcowy audyt strony przed publikacją (2026-12-04)

Zakres: publiczna strona informacyjna przed premierą; bez zatwierdzania regulaminu, uruchamiania sprzedaży, zmiany aplikacji Android ani ustawień kont Google lub hostingu.

## Wyniki weryfikacji

| Obszar | Kryterium weryfikacji | Wynik |
|---|---|---|
| Wygląd i responsywność | Jasny/ciemny motyw, rzeczywiste widoki na 320, 360, 390, 768 i 1440 px, spójne strony projektu i dokumentów | PASS |
| Nawigacja | Docelowe sekcje, film, Wear, FAQ, menu, klawiatura i zachowanie języka | PASS |
| Funkcje | 8 funkcji, 248 przełączeń paneli w 27 językach, zgodne opisy i autentyczne ekrany z fikcyjnymi danymi | PASS |
| Prezentacja aplikacji | Interaktywny telefon, aktywne przejścia, katalog, galeria Wear, powiększanie, grupowanie ekranów funkcji | PASS |
| Dostępność | Obsługa dotyku i klawiatury, zlokalizowane nazwy elementów, widoczny fokus, alternatywy bez JavaScript | PASS w badanych scenariuszach |
| Lokalizacja | 27 wersji językowych; 10 824 zweryfikowane ciągi tłumaczeń | PASS |
| SEO | 297 wariantów stron; 189 adresów do indeksowania; canonical, hreflang, sitemap, metadane; projekty dokumentów pozostają noindex | PASS techniczny |
| Prywatność | GA4 wyłączone; przed aktywacją odtwarzacza brak ruchu do YouTube; brak danych finansowych użytkownika | PASS |
| Wydajność | Trzy zimne pomiary przeglądarkowe, 390×844, symulowane 4G i 4× wolniejsze CPU: mediana LCP 1,496 s, CLS 0,00231 | PASS w warunkach testu |
| Film na domenie | Odtwarzacz lokalny i polityka umożliwiająca osadzanie sprawdzone; rzeczywisty hosting blokuje zewnętrzne ramki. Użytkownik zdecydował nie modyfikować hostingu | **Bezpieczny link zastępczy, brak inline na domenie** |

Wyniki 85 scenariuszy przeglądarkowych i 248 przełączeń funkcji: 0 wykrytych usterek, błędów wykonania, brakujących zasobów i niezamierzonych żądań zewnętrznych. Dodatkowe testy odtwarzacza: 18 scenariuszy (w tym rzeczywista blokada CSP, widoczny przycisk na miniaturze i przywrócenie użytecznego linku); panel funkcji: 48 scenariuszy myszy, dotyku, klawiatury, RTL i no-JS. Weryfikacja przygotowania do publikacji: 381 kontroli; blokada niezatwierdzonego wydania produktu zachowana.

Dokładny przygotowany artefakt produkcyjny po ostatniej korekcie: `e2e3f531e3d48e6a8f63` (531 plików). Wszystkie 47 grup testów witryny przeszło ponownie na tym artefakcie, w tym 856 kontroli zasobów i polityk publikacji. Na poprzednim artefakcie produkcyjnym (`d23d36fb25d114271bca`) sprawdzono również 84 przypadki nawigacji z rzeczywistymi kliknięciami. Kontrola 297 stron i 189 adresów do indeksowania na końcowym artefakcie produkcyjnym: PASS, zero błędów. Po sprawdzeniu pierwszej publikacji na domenie przeniesiono komunikat o niedostępnym osadzaniu nad miniaturę, a bezpośredni link do YouTube na środek miniatury, aby był widoczny bez zbędnego przewijania. Za weryfikację rzeczywistej publikacji odpowiada odrębny krok GitHub Actions, porównujący pliki i nagłówki publicznej domeny z manifestem wdrożenia.

## Ograniczenia i granice oceny

Ocena opisuje ustalone kryteria i rzeczywiście wykonane testy, nie obietnicę idealnego wyglądu na każdym istniejącym urządzeniu ani gwarancję pozycji w Google. Pomiar wydajności nie jest pomiarem terenowym ani wynikiem Lighthouse. Publiczne odtwarzanie filmu bez przekierowania pozostaje jedynym nieukończonym elementem pierwotnego zakresu funkcjonalnego; wymaga osobnego zezwolenia na precyzyjny host odtwarzacza w CSP. Zachowano ochronę hostingu zgodnie z decyzją właściciela.

Zrzuty przedstawiają zweryfikowaną wersję rozwojową z 4 grudnia 2026 r. i fikcyjne dane. Nie zastępują testów nowszego, nadal rozwijanego kodu Androida. Nie zatwierdzono żadnego dokumentu prawnego i nie uruchomiono sprzedaży ani analityki.

## Dowody

- `../ux-audit-2026-12-04/runtime/report.json` — rzeczywista macierz przeglądarkowa, build preview `663e73da000bc67f0738`.
- `../ux-audit-2026-12-04/runtime/features-1440-pl.png` — widok panelu funkcji w jasnym motywie.
- `../audit-2026-10-24/performance-after-2026-12-04.json` — pomiary wydajności.
- `SITE-BUILD-AUDIT.md` — szczegółowa kontrola budowania, hostingu, prywatności i SEO.
- `production-indexing.json` — kontrola dokładnego lokalnego buildu produkcyjnego przed wysłaniem.
