(() => {
  'use strict';

  const supported = new Set(window.KOVA_LANGUAGES.codes);
  const copy = {
    pl: { language:'Język', back:'Strona główna', source:'Dokument dla zamkniętej alfy', loading:'Ładowanie dokumentu…', error:'Nie udało się wczytać dokumentu.', privacy:'Prywatność', terms:'Warunki użycia', cookies:'Cookies' },
    en: { language:'Language', back:'Home', source:'Document for the closed alpha', loading:'Loading document…', error:'The document could not be loaded.', privacy:'Privacy', terms:'Terms of Use', cookies:'Cookies' },
    ru: { language:'Язык', back:'Главная', source:'Документ для закрытого альфа-тестирования', loading:'Загрузка документа…', error:'Не удалось загрузить документ.', privacy:'Конфиденциальность', terms:'Условия использования', cookies:'Файлы cookie' }
  };

  const documentKind = document.body.dataset.legalDocument;
  const websiteCopy = {
  "pl": [
    "Prywatność na tej stronie",
    "Analityka strony i analityczne cookies są wyłączone. Witryna może zapamiętać język, ale nie ma dostępu do finansów w aplikacji. Google Analytics 4: G-2LE3GWYDZM (OFF). Odtwarzacz YouTube łączy się z Google dopiero po kliknięciu przycisku. YouTube może wtedy używać plików cookie lub zapisywać dane w przeglądarce. contact@kovacompass.app."
  ],
  "en": [
    "Privacy on this website",
    "Website analytics and analytics cookies are disabled. The site may remember your language but cannot access financial records in the app. Google Analytics 4: G-2LE3GWYDZM (OFF). The YouTube player connects to Google only when you click the play button. YouTube may then use cookies or store data in your browser. contact@kovacompass.app."
  ],
  "ru": [
    "Приватность на этом сайте",
    "Аналитика сайта и аналитические cookies отключены. Сайт может запомнить язык, но не имеет доступа к финансовым записям приложения. Google Analytics 4: G-2LE3GWYDZM (OFF). Проигрыватель YouTube связывается с Google только после нажатия кнопки воспроизведения. После этого YouTube может использовать файлы cookie или сохранять данные в браузере. contact@kovacompass.app."
  ]
};
  const reviewCopy = {
  "pl": "17 grudnia 2026 r. · Obowiązuje od publikacji, bez działania wstecz.",
  "en": "17 December 2026 · Applies from publication, without retroactive effect.",
  "ru": "17 декабря 2026 г. · Действует с момента публикации, без обратной силы."
};
  const productNotes = {
  "pl": {
    "intro": "KOVA umożliwia udostępnianie w pobliżu, synchronizację urządzeń, pobieranie kursów walut i opcjonalne wyszukiwanie logo w internecie. Dokumenty obowiązują od publikacji.",
    "privacy": [
      [
        "Co widzi rodzina",
        "Domyślnie dane są lokalne. Ty wybierasz, co udostępnić rodzinie lub innym urządzeniom.",
        "Przed wyjściem z grupy cofnij udostępnianie i zsynchronizuj zmiany z każdym odbiorcą. Na własnych telefonach wyłącz ciągłą synchronizację po obu stronach. Zachowane pliki i kopie offline mogą pozostać. Wyczyszczenie tego telefonu nie usuwa danych z drugiego."
      ],
      [
        "Kursy walut i logo z internetu",
        "Kursy walut. Przy przeliczaniu sald, wyświetlaniu kursów i wykresów KOVA może automatycznie pobierać publiczne tabele przez HTTPS z serwisów Frankfurter i NBP. Dostawcy widzą adres IP i dane techniczne zapytania. Nie wysyłamy im wybranej pary walut, kwot, danych kont ani transakcji. Kursy i historię aplikacja zapisuje na urządzeniu.",
        "Gdy uruchomisz wyszukiwanie logo online, Wikidata otrzymuje wpisany tekst i język wyszukiwania. Obrazy pochodzą z Wikimedia Commons."
      ],
      [
        "Synchronizacja własnych telefonów",
        "Profil lokalny jest niezależny od konta Google Play. Przed synchronizacją lub usunięciem danych wykonaj osobną kopię zapasową.",
        "Ciągła synchronizacja jest domyślnie wyłączona. Gdy włączysz ją na obu telefonach, zmiany i usunięcia mogą być przenoszone także w tle, bez kolejnego kodu. Oba telefony przechowują lokalnie dane parowania i dane służące do porównania. Cofnięcie korzysta z zaszyfrowanej kopii i dotyczy tylko tego telefonu. Rozłączenie nie usuwa kopii na drugim telefonie."
      ]
    ],
    "terms": [
      [
        "Udostępnianie rodzinne i kursy walut",
        "W wersji Free sprawdzisz kursy walut i dołączysz do jednej rodziny. Utworzenie grupy, dołączenie do kolejnych rodzin i przejęcie roli właściciela wymaga KOVA Pro. Wygaśnięcie subskrypcji nie odbiera dotychczasowego członkostwa, ról ani możliwości dalszego udostępniania.",
        "KOVA nie wymienia pieniędzy. Zmiana waluty wyświetlania nie zmienia kwot ani walut pierwotnych wpisów. Podsumowania mogą korzystać z automatycznie pobieranych kursów. Sprawdź datę i źródło: zapisany kurs może być nieaktualny, a brak kursu nie oznacza zera. Przed zapisaniem transferu sprawdź rzeczywisty kurs lub obie kwoty.",
        "Przy zmianie waluty konta możesz zachować kwotę lub przeliczyć saldo po potwierdzonym kursie. Starsze wpisy pozostają w pierwotnej walucie na koncie archiwalnym z zerowym saldem, nieuwzględnianym w podsumowaniach. Późniejsze kursy nie zmieniają zapisanych przelewów."
      ],
      [
        "Zanim rozłączysz urządzenia",
        "Przed wyjściem z grupy cofnij udostępnianie i zsynchronizuj zmiany z każdym odbiorcą. Na własnych telefonach wyłącz ciągłą synchronizację po obu stronach. Zachowane pliki i kopie offline mogą pozostać. Wyczyszczenie tego telefonu nie usuwa danych z drugiego.",
        "Po weryfikacji zakupu w Google Play dostęp do Pro może działać offline do 48 godzin. Restart telefonu lub zmiana zegara może wymagać ponownej weryfikacji. Twoje dane i podstawowe narzędzia pozostają dostępne."
      ]
    ]
  },
  "en": {
    "intro": "KOVA supports nearby sharing, device sync, online exchange rates and optional logo searches. These documents apply from publication.",
    "privacy": [
      [
        "What your family sees",
        "Your records stay local by default. You choose what to share with other devices or family members.",
        "Unshare items and sync with each recipient before leaving. Disable continuous sync on both phones. Saved files, offline copies and data already received may remain. Clearing this phone does not erase the other phone."
      ],
      [
        "Online rates and logos",
        "Exchange rates. KOVA can automatically download public tables from Frankfurter and NBP over HTTPS for conversions, charts and summaries. Providers see your IP address and technical request details, not your chosen pair, amounts or accounts. Rates and history are cached on your device.",
        "When you request an online logo search, Wikidata receives the search text and language. Images come from Wikimedia Commons."
      ],
      [
        "Sync your own phones",
        "Your local profile is separate from your Google Play account. Keep an independent backup before syncing or deleting data.",
        "Continuous sync is off by default. When enabled on both phones it can propagate edits and deletions in the background without another code. Both phones store pairing information and comparison data locally. Undo uses an encrypted local copy and only affects this phone. Disconnecting does not erase the other phone’s copy."
      ]
    ],
    "terms": [
      [
        "Family sharing and exchange rates",
        "Free includes exchange rates and joining one family. Creating a group, joining additional groups or becoming an owner requires KOVA Pro. Expiry does not remove existing memberships, roles or sharing.",
        "KOVA does not exchange money. Changing the display currency preserves original transactions. Summaries can use automatically downloaded rates. Check the source and date: cached rates can be stale and missing rates are not zero. Check the actual rate or both amounts before recording a transfer.",
        "When changing an account’s currency, keep the number or convert the balance at a confirmed rate. Old entries remain in the original currency in a zero-balance archive outside totals. Later quotes do not change recorded transfers."
      ],
      [
        "Before you disconnect",
        "Unshare items and sync with each recipient before leaving. Disable continuous sync on both phones. Saved files, offline copies and data already received may remain. Clearing this phone does not erase the other phone.",
        "A Google Play purchase check can keep Pro available offline for up to 48 hours. Restarting your phone or changing its clock may require another check. Your records and basic tools remain available."
      ]
    ]
  },
  "ru": {
    "intro": "KOVA поддерживает обмен данными поблизости, синхронизацию устройств, загрузку курсов валют и поиск логотипов в интернете по запросу. Документы действуют с момента публикации.",
    "privacy": [
      [
        "Что видит семья",
        "По умолчанию данные хранятся локально. Вы выбираете, чем поделиться с семьёй или другими устройствами.",
        "Перед выходом из группы закройте доступ и синхронизируйте изменения с каждым получателем. Выключите постоянную синхронизацию на обоих телефонах. Сохранённые файлы и автономные копии могут остаться. Очистка данных одного телефона не удаляет их с другого."
      ],
      [
        "Курсы и логотипы из интернета",
        "Курсы валют. Для конвертации, графиков и сводок KOVA может автоматически загружать общедоступные таблицы Frankfurter и NBP по HTTPS. Поставщики видят IP-адрес и технические данные запроса, но не выбранную валютную пару, суммы, счета или операции. Курсы и история сохраняются на устройстве.",
        "Когда вы запускаете поиск логотипов в сети, Wikidata получает текст и язык запроса. Изображения загружаются с Wikimedia Commons."
      ],
      [
        "Синхронизация своих телефонов",
        "Локальный профиль не связан с аккаунтом Google Play. Перед синхронизацией или удалением данных сделайте отдельную резервную копию.",
        "Постоянная синхронизация по умолчанию выключена. Если включить её на обоих телефонах, изменения и удаления могут передаваться в фоне без нового кода. Оба телефона хранят данные сопряжения и данные для сравнения локально. Отмена использует зашифрованную локальную копию и действует только на этом телефоне. Отключение не стирает копию на другом устройстве."
      ]
    ],
    "terms": [
      [
        "Семейный доступ и курсы валют",
        "В Free доступны курсы валют и вступление в одну семью. Для создания группы, вступления в дополнительные семьи или получения роли владельца нужна подписка KOVA Pro. После её окончания сохраняются членство, роли и возможность обмена данными.",
        "KOVA не обменивает деньги. Смена валюты отображения сохраняет исходные операции. Сводки могут использовать автоматически загруженные курсы. Проверяйте источник и дату: сохранённые курсы могут устареть, а отсутствие курса не означает ноль. Перед записью перевода проверьте фактический курс или обе суммы.",
        "При смене валюты счёта можно сохранить сумму или пересчитать остаток по подтверждённому курсу. Прежние операции остаются в исходной валюте на архивном счёте с нулевым балансом, который не учитывается в итогах. Новые курсы не меняют записанные переводы."
      ],
      [
        "Перед отключением",
        "Перед выходом из группы закройте доступ и синхронизируйте изменения с каждым получателем. Выключите постоянную синхронизацию на обоих телефонах. Сохранённые файлы и автономные копии могут остаться. Очистка данных одного телефона не удаляет их с другого.",
        "После проверки покупки в Google Play доступ к Pro без интернета возможен до 48 часов. Перезагрузка телефона или изменение времени могут потребовать новой проверки. Записи и основные функции остаются доступны."
      ]
    ]
  }
};
  for (const [lang, [title, text]] of Object.entries(websiteCopy)) { copy[lang].analyticsTitle = title; copy[lang].analyticsCopy = text; }
  for (const [code,data] of Object.entries(window.KOVA_TRANSLATIONS || {})) {
    copy[code]=data.legal; reviewCopy[code]=data.review;
  }
  window.addEventListener('kova:locale-loaded', ({detail:{code,data}}) => {copy[code]=data.legal;reviewCopy[code]=data.review;});
  let language = window.KOVA_LANGUAGES.initial();

  const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[character]);
  const slug = value => value.toLowerCase().replace(/[`*_]/g, '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');

  function inline(source) {
    const tokens = [];
    const tokenized = String(source).replace(/`([^`]+)`|\[([^\]]+)]\(([^)]+)\)|\*\*(.+?)\*\*/g, (_, code, label, href, bold) => {
      let html;
      if (code !== undefined) html = `<code>${escapeHtml(code)}</code>`;
      else if (label !== undefined) {
        const appDocument = /^(privacy-policy|terms-of-service)-([a-z]{2,3})\.md$/.exec(href);
        const safeHref = appDocument ? `${appDocument[1] === 'privacy-policy' ? 'privacy' : 'terms'}.html?lang=${appDocument[2]}` : /^(?:https?:\/\/|#)/i.test(href) ? href : '#';
        const external = /^https?:\/\//i.test(safeHref) ? ' target="_blank" rel="noopener noreferrer"' : '';
        const publicDocument = /^https:\/\/kovacompass\.app\/(?:privacy|terms)\.html\?lang=en$/.test(safeHref) ? ' data-public-document-link' : '';
        html = `<a href="${escapeHtml(safeHref)}"${external}${publicDocument}>${escapeHtml(label)}</a>`;
      } else html = `<strong>${escapeHtml(bold)}</strong>`;
      const index = tokens.push(html) - 1;
      return `\u0000${index}\u0000`;
    });
    return escapeHtml(tokenized).replace(/\u0000(\d+)\u0000/g, (_, index) => tokens[Number(index)]);
  }

  function renderMarkdown(markdown) {
    const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
    const html = [];
    let paragraph = [];
    let list = null;
    const flushParagraph = () => { if (paragraph.length) { html.push(`<p>${inline(paragraph.join(' '))}</p>`); paragraph = []; } };
    const closeList = () => { if (list) { html.push(`</${list}>`); list = null; } };
    const openList = type => { if (list !== type) { closeList(); html.push(`<${type}>`); list = type; } };

    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index].trimEnd();
      if (!line.trim()) { flushParagraph(); closeList(); continue; }
      const heading = /^(#{1,4})\s+(.+)$/.exec(line);
      if (heading) { flushParagraph(); closeList(); const level = Math.min(heading[1].length, 3); html.push(`<h${level} id="${slug(heading[2])}">${inline(heading[2])}</h${level}>`); continue; }
      if (line.includes('|') && index + 1 < lines.length && /^\s*\|?(?:\s*:?-{3,}:?\s*\|)+\s*$/.test(lines[index + 1])) {
        flushParagraph(); closeList(); const rows = [line]; index += 2; while (index < lines.length && lines[index].includes('|') && lines[index].trim()) { rows.push(lines[index]); index += 1; } index -= 1;
        const cells = row => row.trim().replace(/^\||\|$/g, '').split('|').map(cell => cell.trim());
        html.push('<div class="legal-table-wrap"><table><thead><tr>', ...cells(rows[0]).map(cell => `<th>${inline(cell)}</th>`), '</tr></thead><tbody>');
        rows.slice(1).forEach(row => html.push('<tr>', ...cells(row).map(cell => `<td>${inline(cell)}</td>`), '</tr>'));
        html.push('</tbody></table></div>'); continue;
      }
      const unordered = /^\s*[-*]\s+(.+)$/.exec(line);
      if (unordered) { flushParagraph(); openList('ul'); html.push(`<li>${inline(unordered[1])}</li>`); continue; }
      const ordered = /^\s*\d+[.)]\s+(.+)$/.exec(line);
      if (ordered) { flushParagraph(); openList('ol'); html.push(`<li>${inline(ordered[1])}</li>`); continue; }
      const quote = /^\s*>\s?(.+)$/.exec(line);
      if (quote) { flushParagraph(); closeList(); html.push(`<blockquote>${inline(quote[1])}</blockquote>`); continue; }
      if (/^\s*---+\s*$/.test(line)) { flushParagraph(); closeList(); html.push('<hr>'); continue; }
      closeList(); paragraph.push(line.trim());
    }
    flushParagraph(); closeList();
    return html.join('');
  }

  // Product highlights are separate from the full terms and privacy policy.
  // The static HTML build calls this same renderer for visitors without JS.
  function renderProductNotes(notes, kind, lang, securityLabel) {
    const sections = kind === 'privacy-policy' ? notes.privacy : notes.terms;
    const details = sections.map(([title, ...paragraphs]) =>
      '<details class="legal-website-note"><summary>' + escapeHtml(title) + '</summary>' +
      paragraphs.map(text => '<p>' + escapeHtml(text) + '</p>').join('') + '</details>'
    ).join('');
    return '<p class="document-notice"><time datetime="2026-12-23">2026-12-23</time> · ' +
      escapeHtml(notes.intro) + '</p>' + details +
      '<p><a href="security.html?lang=' + encodeURIComponent(lang) + '">' + escapeHtml(securityLabel) + '</a></p>';
  }

  let loadRevision = 0;
  async function applyLanguage(nextLanguage) {
    const revision = ++loadRevision;
    language = supported.has(nextLanguage) ? nextLanguage : 'pl';
    document.documentElement.lang = language;
    document.querySelector('[data-legal-language]').value = language;
    document.querySelectorAll('[data-legal-copy]').forEach(node => { node.textContent = copy[language][node.dataset.legalCopy]; });
    document.querySelectorAll('[data-legal-link]').forEach(link => { const url = new URL(link.getAttribute('href'), location.href); url.searchParams.set('lang', language); link.href = `${url.pathname.split('/').pop()}${url.search}${url.hash}`; });
    const source = window.KOVA_ASSET_URL?.(`legal/${documentKind}-${language}.md`) || `legal/${documentKind}-${language}.md`;
    const sourceLink = document.querySelector('[data-legal-source]');
    sourceLink.href = source;
    const content = document.querySelector('[data-legal-content]');
    document.querySelector('.legal-toc')?.remove();
    const facts = document.querySelector('[data-product-notes]');
    const notes = window.KOVA_TRANSLATIONS?.[language]?.productNotes || productNotes[language];
    const securityLabel = window.KOVA_TRANSLATIONS?.[language]?.projects.security.label ||
      { pl:'Prywatność i bezpieczeństwo', en:'Privacy and security', ru:'Конфиденциальность и безопасность' }[language];
    if (facts && notes) facts.innerHTML = renderProductNotes(notes, documentKind, language, securityLabel);
    let reviewNotice = document.querySelector('[data-legal-review]');
    if (!reviewNotice) { reviewNotice = document.createElement('p'); reviewNotice.className = 'document-notice'; reviewNotice.dataset.legalReview = ''; content.before(reviewNotice); }
    reviewNotice.textContent = reviewCopy[language];
    const publicUrl = reviewNotice.dataset.publicDocumentUrl;
    if (/^https:\/\/kovacompass\.app\/(?:privacy|terms)\.html\?lang=en$/.test(publicUrl)) {
      reviewNotice.append(' ' + (window.KOVA_TRANSLATIONS?.[language]?.extra.publicAddress || {pl:'Publiczny adres EN: ',en:'Public EN address: ',ru:'Публичный адрес EN: '}[language]));
      const link = document.createElement('a');
      link.href = publicUrl;
      link.textContent = publicUrl;
      link.dataset.publicDocumentLink = '';
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      reviewNotice.append(link);
    }
    content.setAttribute('aria-busy', 'true');
    content.textContent = copy[language].loading;
    try {
      const response = await fetch(source, { cache:'no-store' });
      if (!response.ok) throw new Error(String(response.status));
      const markdown = await response.text();
      if (revision !== loadRevision) return;
      content.innerHTML = renderMarkdown(markdown);
      const firstHeading = content.querySelector('h1');
      const title = firstHeading?.textContent;
      if (title) { document.title = `${title} — KOVA`; document.querySelector('[data-legal-page-heading]').textContent = title; firstHeading.remove(); }
      const headings = [...content.querySelectorAll('h2')];
      if (headings.length) {
        const toc = document.createElement('details');
        toc.className = 'legal-toc';
        const heading = (window.KOVA_TRANSLATIONS?.[language]?.extra.contents || { pl:'Spis treści', en:'Contents', ru:'Содержание' }[language]);
        toc.innerHTML = `<summary>${heading}</summary><nav aria-label="${heading}">${headings.map(node => `<a href="#${escapeHtml(node.id)}">${escapeHtml(node.textContent)}</a>`).join('')}</nav>`;
        content.before(toc);
      }
    } catch (_) {
      if (revision !== loadRevision) return;
      content.textContent = copy[language].error;
    } finally {
      if (revision === loadRevision) { content.setAttribute('aria-busy', 'false'); window.dispatchEvent(new Event('kova:content-ready')); }
    }
  }

  document.querySelector('[data-legal-language]').addEventListener('change', event => {
    const url = new URL(location.href); url.searchParams.set('lang', event.target.value); history.replaceState(null, '', url);
    applyLanguage(event.target.value);
  });
  applyLanguage(language);
})();
