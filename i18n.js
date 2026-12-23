/* i18n.js — i18n 0.2 (Andrew, 2026-12-17): английский язык интерфейса парсера. 0.2: фразы app v2.3 (открытие прогона, «не по теме»).
   Подключается ОДНОЙ строкой в <head> index.html, ДО основного скрипта:
       <script src="i18n.js?v=2"></script>
   Откат = убрать эту строку: в index.html и дополнениях есть запасные функции-пустышки, страница снова только на русском.

   Как устроено:
     • в коде страницы русские строки обёрнуты в T('…'). Язык русский — T возвращает строку как есть, ничего не меняется;
       язык английский — T ищет фразу в словаре EN ниже. Фрагмент HTML переводится по фразам, теги не трогаются;
     • статичная разметка (шапка, кнопки, вкладки) переводится один раз при загрузке — I18N.dom();
     • TS(текст) — сообщения, которые присылает сервер на русском (ошибки, названия операций, строки выписки);
     • TR(текст) — причины отсева ключей (их пишут фильтры).
   Данные не переводятся никогда: ключи, сиды, названия кластеров, проектов, интентов и портрет остаются как есть.
   Нет фразы в словаре — показывается русский текст, а сама фраза попадает в I18N.miss (видно в консоли: I18N.miss).

   Какой язык при открытии: ?lang=en / ?lang=ru в адресе → выбранный раньше в этом браузере → первый визит:
   в браузере уже есть ключ доступа (человек работал в русской версии) — русский, новый человек — английский, как весь сайт.
   Выбор: меню языка в шапке или Кабинет → Настройки. Хранится в браузере (localStorage fgs_lang).

   Новый язык = ещё один словарь рядом с EN и строка в LANGS. */
(function () {
  'use strict';
  // var BUILD = 'i18n 0.1';
  // var BUILD = 'i18n 0.2';
  // var BUILD = 'i18n 0.3';   // 0.3 (2026-12-21): названия 14 стран RU-версии
  // var BUILD = 'i18n 0.4';   // 0.4 (2026-12-21): «Результаты по Google», «частота Google / мес»
  // var BUILD = 'i18n 0.5';   // 0.5 (2026-12-21): «Результаты собраны из поисковой системы Google»
  var BUILD = 'i18n 0.6';   // 0.6 (2026-12-23): «ОАЭ» в меню страны
  var SLOT = 'fgs_lang', BACK = 'fgs_lang_back';
  var LANGS = { ru: { name: 'Русский', locale: 'ru-RU' }, en: { name: 'English', locale: 'en-GB' } };

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* не запомнится между визитами */ } }
  function pick() {
    var q = /[?&]lang=([a-z]{2})\b/.exec(location.search), l = q && LANGS[q[1]] ? q[1] : lsGet(SLOT);
    if (!LANGS[l]) l = lsGet('sa_access_token') ? 'ru' : 'en';
    lsSet(SLOT, l);
    return l;
  }
  var LANG = pick();

  // ══════════════ словарь: фразы интерфейса ══════════════
  // Ключ с пробелами по краям — точное совпадение со строкой кода (нужно, когда одно слово переводится по-разному).
  var EN = {
    // шапка, меню
    'FGS — закрытая бета': 'FGS — closed beta',
    'Закрытая бета-версия': 'Closed beta',
    'Поиск': 'Search', 'История': 'History', 'Баланс': 'Balance', 'Настройки': 'Settings',
    'Демо-прогон появится позже': 'The demo run is coming later', 'Демо': 'Demo',
    'Другие языки — после беты': 'More languages after the beta',
    'Войти': 'Sign in', 'Профиль': 'Profile', 'Рефералы': 'Referrals', 'Сменить ключ': 'Change key', 'Выйти': 'Sign out',
    // строка поиска
    'Русский': 'Russian', 'Українська': 'Ukrainian',
    'Украина': 'Ukraine', 'Польша': 'Poland', 'Германия': 'Germany', 'Появится после беты': 'Coming after the beta',
    // rg_ui 0.2 (2026-12-21): страны RU-версии в меню страны
    'Россия': 'Russia', 'Беларусь': 'Belarus', 'Казахстан': 'Kazakhstan', 'Узбекистан': 'Uzbekistan', 'Кыргызстан': 'Kyrgyzstan',
    'Таджикистан': 'Tajikistan', 'Туркменистан': 'Turkmenistan', 'Азербайджан': 'Azerbaijan', 'Армения': 'Armenia', 'Грузия': 'Georgia',
    'Молдова': 'Moldova', 'Литва': 'Lithuania', 'Латвия': 'Latvia', 'Эстония': 'Estonia',
    'ОАЭ': 'UAE',   // i18n 0.6 (2026-12-23)
    // app v2.4 (2026-12-21): источник результатов и частоты
    'Результаты по': 'Results from', 'частота Google / мес': 'Google searches / mo', 'Частота Google / мес': 'Google searches / mo',
    'Результаты собраны из поисковой системы {G}': 'Results collected from the {G} search engine',   // app v2.5
    'Без проекта': 'No project', '+ Новый проект': '+ New project',
    'Ваша тема': 'Your topic',
    'Прямой': 'Direct', 'Поиск строго по ключу': 'Strictly your words',
    'Релевантный': 'Relevant', 'Поиск по синонимам': 'Plus close formulations',
    'Минус из семантики': 'Negatives: this run', 'Минус-слова из этого прогона': 'Negative keywords from this run',
    'Минус полный': 'Negatives: all sources', 'Минус-слова из всех источников': 'Negative keywords from all sources',
    'Список интентов': 'Intents', 'Все намерения поиска по теме': 'Every search intent in the topic',
    'Карта контента': 'Content map', 'Какие страницы нужны сайту': 'Which pages your site needs',
    'Портрет клиента': 'Customer portrait', 'Кто ваш клиент и что ему важно': 'Who your customer is and what matters to them',
    // сводка и вкладки
    'сырых': 'collected', 'чистых': 'clean', 'отсеяно': 'filtered out', 'кластеров': 'clusters', 'время': 'time', 'итого': 'total',
    'минуса': 'negatives', 'минуса $': 'negatives $', 'интенты': 'intents', 'интенты $': 'intents $',
    'страницы': 'pages', 'страницы $': 'pages $', 'портрет': 'portrait', 'портрет $': 'portrait $',
    'Кластеры': 'Clusters', 'Минус-слова': 'Negative keywords', 'Интенты': 'Intents', 'Страницы': 'Pages',
    'Скачать Excel': 'Download Excel',
    'Отметьте ключи, по которым будете рекламироваться:': 'Tick the keywords you will advertise on:',
    'выбрано': 'selected', 'все': 'all', 'снять': 'clear',
    'Отметить все отсеянные': 'Select all filtered out', 'Отсеяно фильтрами': 'Filtered out',
    'Разблокировать': 'Restore', 'Разблокировать ·': 'Restore ·', 'Разблокированные вручную': 'Restored manually',
    'Ключ': 'Keyword', 'причина': 'reason',
    'Отметьте ключи в кластерах и нажмите «Минус из семантики» или «Минус полный».':
      'Tick keywords in the clusters, then press “Negatives: this run” or “Negatives: all sources”.',
    'Нажмите «Список интентов» — все намерения поиска по теме.': 'Press “Intents” to see every search intent in the topic.',
    'После «Списка интентов» нажмите «Карта контента» — какие страницы нужны сайту.':
      'After “Intents”, press “Content map” to see which pages your site needs.',
    'Нажмите «Портрет клиента». Если интенты ещё не собраны, они соберутся автоматически.':
      'Press “Customer portrait”. If the intents are not collected yet, they will be collected automatically.',
    'История поисков': 'Search history',
    'Копировать отмеченные ключи': 'Copy selected keywords', 'Скачать отмеченные ключи': 'Download selected keywords',
    // вход
    'Вход': 'Sign in', 'Новому аккаунту — стартовый баланс, чтобы попробовать сервис.': 'New accounts get a starting balance to try the service.',
    'или ключ доступа': 'or an access key',
    'Введите ключ, который вам прислали. Он запоминается только в этом браузере.': 'Enter the key you were sent. It is remembered only in this browser.',
    'placeholder:ключ': 'access key', 'Забыть ключ': 'Forget key', 'Отмена': 'Cancel', 'Сохранить': 'Save',
    'Google не передал подтверждение. Попробуйте ещё раз.': 'Google did not send a confirmation. Please try again.',
    'Входим…': 'Signing in…', 'Сервер не отвечает. Попробуйте ещё раз.': 'The server is not responding. Please try again.',
    'Не удалось войти.': 'Could not sign in.', 'Аккаунт создан. На балансе': 'Account created. Your balance:',
    'Ключ не подошёл (возможно, его сменили в Render). Введите новый.': 'This key did not work (it may have been replaced). Enter the new one.',
    // очередь, проекты, сохранённый прогон
    'В очереди: перед вами': 'In the queue, ahead of you:', 'запуск': 'run', 'запуска': 'runs', 'запусков': 'runs',
    '· ожидание': '· waiting', ' с': ' s', ' с.': ' s.', 'ожидание в очереди:': 'time in the queue:', 'Ожидание очереди': 'Waiting in the queue',
    'В сохранённом прогоне нет этой операции': 'The saved run does not have this step',
    'Название проекта (вложенные папки — в кабинете):': 'Project name (subfolders can be added in History):',
    'Не удалось создать проект': 'Could not create the project', 'сервер не отвечает': 'the server is not responding',
    'Не удалось открыть прогон:': 'Could not open the run:', 'Открыт сохранённый прогон «': 'Opened the saved run “', '» от': '” from',
    '. Новые операции по нему тарифицируются как обычно.': '. New steps on it are charged as usual.',
    'Открываем прогон': 'Opening the run', 'Загружаем сохранённые результаты…': 'Loading the saved results…', 'Загружено': 'Loaded',
    'Прогон не загрузился: сервер не отвечает. Попробуйте ещё раз.': 'The run did not load: the server is not responding. Please try again.',
    // кабинет
    'Сервер не отвечает. Если это первый запрос за долгое время — подождите минуту и повторите.':
      'The server is not responding. Wait a minute and try again.',
    'Нужен ключ доступа': 'Please sign in', 'Кабинет открывается по ключу, который вам прислали.': 'Sign in to open your account.',
    'Ввести ключ': 'Sign in', 'Ключ не подошёл. Введите заново.': 'This key did not work. Enter it again.',
    'Не получилось загрузить': 'Could not load', 'Повторить': 'Try again',
    'На балансе': 'Balance', 'Списано всего': 'Total spent', 'Заявка на пополнение отправлена': 'Top-up request sent', 'Пополнить': 'Top up',
    'Владелец': 'Owner', 'Суперпользователь': 'Superuser', '· без лимитов': '· no limits', 'расход сегодня · запусков': 'spent today · runs',
    'Все поиски': 'All searches', 'Вложенная папка': 'Add a subfolder', 'Переименовать': 'Rename', 'Удалить': 'Delete',
    'Проекты': 'Projects', '+ Проект': '+ Project', 'Поиск по сиду': 'Search by topic', 'Загрузка…': 'Loading…',
    'Ничего не найдено.': 'Nothing found.', 'Здесь пока пусто.': 'Nothing here yet.', '(без сида)': '(no topic)',
    '· релевантный': '· relevant', '· без проекта': '· no project',
    'Все операции по сиду: поиск и запущенные модули': 'Everything run for this topic: the search and the modules',
    'всего по сиду': 'total for topic', 'Открыть': 'Open', 'В папку': 'Move', 'Изменить отзыв': 'Edit feedback', 'Отзыв': 'Feedback',
    'тестер': 'tester', 'суперпользователь': 'superuser', 'владелец': 'owner',
    'Имя': 'Name', 'Почта': 'Email', 'Доступ': 'Access', 'Изменить': 'Edit', 'Новый ключ': 'New key',
    '«Новый ключ» — если ключ утёк или потерян: старый перестанет работать сразу, новый нужно ввести в окне «Ключ» на всех своих устройствах.':
      'Use “New key” if your key was leaked or lost: the old one stops working at once, and the new one has to be entered in the sign-in window on all your devices.',
    'появится к релизу': 'coming with the release',
    'Валюта': 'Currency', 'Все суммы в сервисе показываются в выбранной валюте.': 'All amounts in the service are shown in this currency.',
    'Курс 1 $ =': 'Rate: $1 =', ' на ': ' as of ',
    '. Баланс ведётся в долларах, пересчёт — только для показа.': '. Your balance is kept in US dollars; the conversion is for display only.',
    'Язык интерфейса': 'Interface language', 'Остальные языки появятся к релизу.': 'More languages are coming with the release.',
    'Проект по умолчанию': 'Default project', 'Подставляется в поиск перед запуском.': 'Filled in on the search screen before a run.',
    'Цветовая схема': 'Colour scheme', 'Светлая': 'Light', 'Тёмная': 'Dark',
    'Приглашённый получает': 'The person you invite gets', 'на баланс, вы —': 'on their balance, and you get',
    'после его первого пополнения.': 'after their first top-up.',
    'Ваш код': 'Your code', 'Скопировать': 'Copy', 'Приглашено': 'Invited', 'Начислено': 'Earned',
    'Закрытая бета: регистрация по коду откроется вместе с публичным запуском. Код уже ваш и не изменится.':
      'Closed beta: sign-up by code opens with the public launch. The code is already yours and will not change.',
    'Ошибка': 'Error', 'Пополнить баланс': 'Top up your balance',
    'Оплата ещё не подключена: заявка уходит владельцу, он пополняет вручную.': 'Card payments are not connected yet: your request goes to the owner, who tops up the balance manually.',
    'Сумма, $': 'Amount, $', 'Комментарий (необязательно)': 'Comment (optional)', 'Отправить заявку': 'Send request',
    'Папка внутри «': 'Folder inside “', 'Новый проект': 'New project', 'Проект → папка → подпапка, до трёх уровней.': 'Project → folder → subfolder, up to three levels.',
    'Название': 'Name', 'Создать': 'Create', 'Введите название': 'Enter a name',
    'Удалить «': 'Delete “', 'Вложенные папки удалятся вместе с ней. Поиски не пропадут — переедут на уровень выше.':
      'Its subfolders will be deleted too. Searches are kept and move one level up.',
    'Переместить «': 'Move “', 'Папка': 'Folder', 'Переместить': 'Move',
    'Отзыв о поиске «': 'Feedback on the search “',
    'Что было хорошо, что не так: мусор в ключах, неверные кластеры, странные интенты. Это читает владелец.':
      'What was good and what was not: junk keywords, wrong clusters, odd intents. The owner reads this.',
    'Текст': 'Text', 'Отправить': 'Send', 'Удалить из истории «': 'Delete from history “',
    'Результат станет недоступен. Деньги за него не возвращаются.': 'The result will no longer be available. Its cost is not refunded.',
    'Выпустить новый ключ?': 'Issue a new key?',
    'Старый перестанет работать сразу — в том числе в этом браузере, пока вы не введёте новый.': 'The old key stops working at once, including in this browser, until you enter the new one.',
    'Выпустить': 'Issue', 'Я сохранил': 'I have saved it',
    'Здесь он уже подставлен. На других устройствах введите его в окне «Ключ».': 'It is already in use here. On your other devices, enter it in the sign-in window.',
    'Скопировано': 'Copied', 'Скопируйте вручную:': 'Copy it manually:',
    // полоса баланса
    '· Баланс': '· Balance', 'списано': 'spent', 'из': 'of', '· последняя операция': '· last step',
    'Баланс исчерпан — пополнить может владелец.': 'Your balance is used up. Top it up to continue.',
    'Для нового запуска нужно не менее': 'A new run needs at least', '(супер)': '(super)', '· без ограничений': '· no limits',
    '· расход сегодня': '· spent today', '· запусков': '· runs', 'конвейер': 'search run', '(запусков:': '(runs:', 'поиск': 'search',
    // запуск поиска
    'ключей)': 'keywords)', '\u26a0\ufe0f Похоже, в сиде опечатка:': '\u26a0\ufe0f There may be a typo in your topic:',
    'Продолжить с «': 'Continue with “', 'Оставить как есть': 'Keep as typed', 'Введите сид!': 'Enter a topic first.', 'Поиск…': 'Searching…',
    'Ошибка парсинга:': 'Search error:', 'Парсинг:': 'Collected:', 'уник. ключей. Запускаем фильтры...': 'unique keywords. Filtering…',
    '\u2705 Сид исправлен автоматически:': '\u2705 Your topic was corrected automatically:',
    '. Если это не опечатка — поправьте сид и запустите заново.': '. If it was not a typo, edit the topic and run it again.',
    'Сид исправлен: «': 'Topic corrected: “', '». Запускаем фильтры...': '”. Filtering…',
    'Фильтры:': 'Filters:', 'blocked. Кластеризация...': 'blocked. Clustering…', 'Ошибка фильтрации:': 'Filtering error:',
    'Предупреждения:': 'Warnings:', 'Готово.': 'Done.', 'кластеров.': 'clusters.', '. Ожидание в очереди:': '. Time in the queue:', 'Ожидание в очереди:': 'Time in the queue:',
    'Релевантный поиск: сид в парсер ‖ генерация, варианты по очереди, фильтры по конвейеру...': 'Relevant search: collecting close formulations…',
    'Ошибка релевантного поиска:': 'Relevant search error:', 'Релевантный поиск:': 'Relevant search:',
    'L2.5 $ (цепь': 'L2.5 $ (chain', '+ кросс': '+ cross',
    'Варианты в работу (': 'Variants used (', 'Генерация:': 'Generation:', 'Генерация': 'Generation', '| Кластер': '| Cluster',
    '| откат на JSON': '| JSON fallback', '| цепочка': '| chain', 'Источник': 'Source', 'Запрос': 'Query', 'Сырых': 'Collected', 'Дедуп': 'Dedup',
    'В фильтры': 'To filters', 'Кросс L2.5': 'Cross L2.5', 'Парсинг': 'Collecting', 'Фильтры': 'Filters', 'фильтры:': 'filters:',
    'Срезано перекрёстным L2.5 против исходного сида (': 'Cut by the cross-check against the original topic (', 'Семьи (': 'Families (',
    'Этапы: сид ‖ генерация': 'Stages: topic ‖ generation', 's | варианты по очереди': 's | variants', 's | ожидание хвоста фильтров': 's | waiting for filters',
    '| фильтры внахлёст с парсингом (сэкономлено конвейером)': '| filters overlapping collection (time saved)',
    '| снято дедупом до фильтров': '| removed as duplicates before filters', 'ключей': 'keywords', '| всего': '| total', 'VALID с источниками (': 'VALID with sources (',
    // таблица
    'Кластеры не получены': 'No clusters received', 'Частота появится после беты': 'Search volume is coming after the beta',
    'Выбрать кластер целиком': 'Select the whole cluster', 'Без кластера': 'No cluster', 'частота / мес': 'searches / mo',
    'Отсеянных нет': 'Nothing was filtered out', 'Не удалось прочитать файл:': 'Could not read the file:', 'неизвестная ошибка': 'unknown error',
    'Файл пустой': 'The file is empty', 'ключей загружено. Запустите парсер.': 'keywords loaded. Start a search.', 'Ошибка разбора CSV:': 'CSV parsing error:',
    'общих': 'in common', 'Нет ключей': 'No keywords', 'Нет данных': 'No data yet. Run a search first.', 'Ключ;Статус': 'Keyword;Status',
    // минус-слова
    'Считаю: семантика + генерация с поиском (до 2 минут)…': 'Working: this run + generation with search (up to 2 minutes)…', 'Считаю…': 'Working…',
    'Минус-слова, широкий поиск': 'Negative keywords: all sources', 'Минус-слова из семантики': 'Negative keywords: this run',
    'Анализ семантики, затем генерация с поиском — до 2 минут': 'Analysing the keywords, then generating with search. Up to 2 minutes',
    'Анализ семантики — до минуты': 'Analysing the keywords. Up to a minute',
    'Готово,': 'Done,', 'Минуса:': 'Negatives:', 'минус-слов': 'negative words', 'фраз': 'phrases', 'семантика': 'this run', 'широкий': 'wide', 'оба': 'both',
    'снято шитом': 'protected', 'гео выброшено': 'locations skipped', 'в цензор': 'checked', 'перекрыто': 'covered', 'цена': 'cost',
    'Копировать минуса': 'Copy negatives', 'Копировать фразы': 'Copy phrases', 'Скачать JSON': 'Download JSON', 'спец ·': 'spec ·', 'перекрыто:': 'covered by:',
    'Фразовые минуса из инфо-запросов': 'Phrase negatives from informational searches',
    'Срез цензора — не минус': 'Rejected on review: not negatives', 'Срез цензора — фразы, не минус': 'Rejected on review: phrases, not negatives',
    'Защищено выбранными ключами': 'Protected by your selected keywords', 'Остаток без минуса': 'Left without a negative',
    'Широкий: снято шитом (слово в выбранном ключе)': 'Wide: protected (the word is in a selected keyword)', 'Широкий: срезано цензором': 'Wide: rejected on review',
    'Широкий: не про сид (LLM-1)': 'Wide: not about the topic', 'Широкий: срезано фильтрами': 'Wide: cut by filters',
    // интенты
    'Нет VALID-ключей для карты интентов': 'There are no clean keywords to build intents from',
    'Интенты: Gemini → Claude → GPT, карта + размножение (до 4 минут)…': 'Intents: building the map (up to 4 minutes)…',
    'Собираем карту: предмет, варианты, этапы пути, группы запросов — до 4 минут': 'Building the map: subject, variants, journey stages, query groups. Up to 4 minutes',
    'Интенты:': 'Intents:', 'групп': 'groups', 'запросов моделей': 'model queries', 'этапов': 'stages', 'вариантов': 'variants', 'признаков)': 'attributes)',
    'городов': 'cities', 'интентов': 'intents', '(потолок!)': '(limit reached)', 'ключей разложено': 'keywords sorted',
    'якорь / по ключам / вериф. / срезано': 'anchor / by keywords / verified / cut', 'вериф. ·': 'verif. ·', 'ошибка': 'error',
    'кандидатов': 'candidates', ', оставлено': ', kept', ', срезано': ', cut', 'ткн ·': 'tok ·', 'построил': 'built', 'добавил': 'added', ': групп': ': groups',
    ', запросов': ', queries', ', ключей': ', keywords', ', вариантов': ', variants', ', признаков': ', attributes', ', городов': ', cities',
    'Копировать интенты (TSV)': 'Copy intents (TSV)', 'Предмет:': 'Subject:', 'бренд': 'brand', 'нарицательное': 'generic', 'Варианты:': 'Variants:',
    'Этапы пути клиента:': 'Customer journey:', 'Особенности ниши:': 'Niche specifics:', 'Города:': 'Cities:', 'под-групп ·': 'sub-groups ·', 'ключей ·': 'keywords ·',
    'общий этап': 'common stage', 'по вариантам': 'by variant', 'ключ. ·': 'kw ·', 'запр. ·': 'queries ·', 'инт.': 'intents', 'ключ': 'keyword', 'ключа': 'keywords',
    'Ошибка прохода': 'Pass error', 'Сырой ответ прохода': 'Raw answer of pass',
    'макро-группа\tпод-группа\tинтент\tтип\tscope\tисточник\tвариант\tгород\tисходный запрос': 'macro group\tsub-group\tintent\ttype\tscope\tsource\tvariant\tcity\toriginal query',
    'проход': 'pass',
    // карта контента
    'Сначала «Список интентов»': 'Run “Intents” first', 'Страницы: дерево + распределение…': 'Pages: tree + distribution…',
    'Строим дерево страниц и раскладываем запросы': 'Building the page tree and sorting the queries into it', 'Страницы:': 'Pages:',
    'страниц': 'pages', 'поколений)': 'generations)', 'генериков': 'generic', 'сравнений': 'comparisons', 'распределено': 'assigned', '(ключей': '(keywords',
    'волны 1 / 2 / 3': 'waves 1 / 2 / 3', 'слияние тем: ошибка, страницы = под-группы': 'topic merge failed, pages = sub-groups',
    'Скачать xlsx': 'Download xlsx', 'Копировать (TSV)': 'Copy (TSV)', 'хаб': 'hub', 'вариант': 'variant', 'поколение': 'generation', 'генерик': 'generic',
    'сравнение': 'comparison', 'волна': 'wave', 'инт. ·': 'intents ·', 'кл.': 'kw', 'стр.': 'pages', 'блоки на странице:': 'blocks on the page:', 'под-группы:': 'sub-groups:',
    'Узел': 'Node', 'Тип': 'Type', 'Родитель': 'Parent', 'Вариант': 'Variant', 'Поколение': 'Generation', 'Период': 'Period', 'Блоки на странице': 'Blocks on the page',
    'Волна': 'Wave', 'Интентов': 'Intents', 'Ключей': 'Keywords', 'Интент': 'Intent', 'Макро-группа': 'Macro group', 'Под-группа': 'Sub-group', 'Страница': 'Page',
    'Библиотека xlsx не загрузилась (нет интернета?) — используйте «Копировать (TSV)»': 'The xlsx library did not load (no internet?). Use “Copy (TSV)” instead.',
    'Дерево': 'Tree', 'Распределение': 'Distribution',
    // портрет
    'Портрет: сначала собираю интенты…': 'Portrait: collecting intents first…',
    'Шаг 1 из 2 — собираем интенты: предмет, этапы пути, группы запросов (до 4 минут)': 'Step 1 of 2: collecting intents: subject, journey stages, query groups (up to 4 minutes)',
    'Портрет: интенты не собраны': 'Portrait: intents were not collected', 'Интенты не собраны — портрет не построен': 'Intents were not collected, so the portrait was not built',
    'Шаг 2 из 2 — строим портрет по собранным интентам (до минуты)': 'Step 2 of 2: building the portrait from the intents (up to a minute)',
    'Строим портрет по собранным интентам — до минуты': 'Building the portrait from the collected intents. Up to a minute',
    'Портрет: один вызов модели (до минуты)…': 'Portrait: working (up to a minute)…', 'Портрет:': 'Portrait:', 'категорий': 'categories',
    'под-групп на входе': 'sub-groups used', 'токены in / out': 'tokens in / out', 'Копировать (Markdown)': 'Copy (Markdown)',
    'Библиотека xlsx не загрузилась (нет интернета?) — используйте «Копировать (Markdown)»': 'The xlsx library did not load (no internet?). Use “Copy (Markdown)” instead.',
    'Категория': 'Category', 'Подробности': 'Details', 'Портрет': 'Portrait', '— столица (': '— capital (',
    // окно прогресса
    'Подбираем синонимы и собираем подсказки': 'Finding close formulations and collecting suggestions', 'Группируем в кластеры': 'Grouping into clusters',
    'Собираем подсказки': 'Collecting suggestions', 'Чистим: гео, тема, дубли': 'Cleaning: locations, topic, duplicates', 'Готово за': 'Done in', 'шаг': 'step',
    'Поиск · Релевантный': 'Search · Relevant', 'Поиск · Прямой': 'Search · Direct',
    'Отметьте ключи в таблице': 'Tick keywords in the table', 'Скопировано:': 'Copied:', 'Не удалось скопировать': 'Could not copy', 'Скачано:': 'Downloaded:',
    'под вопросом': 'uncertain', 'не прошёл фильтры': 'did not pass the filters', 'не по теме': 'not about the topic', 'Кластер': 'Cluster', 'Ключи': 'Keywords',
    'Сначала выберите ключи': 'Select keywords first',
    'Отметьте галочками ключи, по которым будете рекламироваться, — минус-слова строятся от них.': 'Tick the keywords you will advertise on. Negative keywords are built from them.',
    // переключение языка
    'Дождитесь окончания операции — потом переключите язык.': 'Wait until the current operation finishes, then switch the language.',
    'Страница перезагрузится, отметки на ключах сбросятся. Переключить язык?': 'The page will reload and your ticked keywords will be cleared. Switch the language?',
    // pay.js
    'УДАЛИТЬ': 'DELETE', 'Сервер не отвечает. Подождите минуту и повторите.': 'The server is not responding. Wait a minute and try again.',
    'Окно оплаты не запустилось. Обновите страницу и повторите.': 'The payment window did not start. Refresh the page and try again.',
    'Окно оплаты не загрузилось. Проверьте интернет или блокировщик рекламы.': 'The payment window did not load. Check your connection or ad blocker.',
    'Оплата прошла': 'Payment received', 'Зачисляем на баланс — обычно несколько секунд…': 'Adding it to your balance. This usually takes a few seconds…',
    'Готово': 'Done', 'Зачислено': 'Added', '. На балансе': '. Your balance is now',
    'Оплата принята, но зачисление задерживается. Деньги не потеряются: баланс обновится сам, обычно в течение нескольких минут. Если этого не произошло — напишите нам.':
      'Your payment was accepted, but adding it to the balance is taking longer than usual. The money is safe: the balance will update by itself, usually within a few minutes. If it does not, write to us.',
    'Сумма от': 'From', ' до ': ' to ', 'за одно пополнение. Оплата картой — в защищённом окне Paddle.': 'per top-up. You pay by card in a secure Paddle window.',
    'К сумме может добавиться налог вашей страны — итог покажет окно оплаты.': 'Tax for your country may be added; the payment window shows the total.',
    'Неиспользованный остаток внесённых денег возвращается по запросу в течение': 'Unused money you paid in is refunded on request within', 'дней.': 'days.',
    'Тестовый режим: деньги не списываются.': 'Test mode: no money is charged.', 'Оплатить': 'Pay',
    'Введите сумму от': 'Enter an amount from', ', с шагом': ', in steps of', 'Не получилось открыть оплату': 'Could not open the payment window',
    'Неиспользованные внесённые деньги —': 'The unused money you paid in —', '— вернутся на карту, с которой вы платили, в течение': '— will be returned to your card within',
    'Стартовый бонус (': 'The starting bonus (', ') сгорит и при повторной регистрации не выдаётся.': ') will be lost and is not given again if you sign up later.',
    'Удалить аккаунт навсегда?': 'Delete your account for good?',
    'Сотрутся все поиски и их результаты, проекты, отзывы, настройки и сам аккаунт.': 'All searches and their results, projects, feedback, settings and the account itself will be erased.',
    'Восстановить ничего будет нельзя — корзины нет.': 'Nothing can be restored afterwards.',
    'Чтобы подтвердить, введите слово': 'To confirm, type the word', 'Удалить навсегда': 'Delete for good', 'Аккаунт удалён': 'Account deleted',
    'Все ваши данные стёрты.': 'All your data has been erased.', 'Возврат': 'A refund of', 'оформлен — деньги придут на карту в течение': 'is on its way: the money will reach your card within',
    'Закрыть': 'Close', 'Не получилось удалить': 'Could not delete the account', 'Удаление аккаунта': 'Delete account',
    'Аккаунт и все данные стираются навсегда. Неиспользованные внесённые деньги возвращаются на карту.': 'Your account and all its data are erased for good. Unused money you paid in is returned to your card.',
    'Удалить аккаунт': 'Delete account',
    // planner.js
    'парсер + Google': 'FGS + Google', 'парсер': 'FGS', 'Ключ найден и парсером, и планировщиком Google': 'Found by both FGS and Google Keyword Planner',
    'Ключ пришёл из планировщика Google': 'This keyword came from Google Keyword Planner',
    'низкая': 'low', 'средняя': 'medium', 'высокая': 'high',
    'янв': 'Jan', 'фев': 'Feb', 'мар': 'Mar', 'апр': 'Apr', 'май': 'May', 'июн': 'Jun', 'июл': 'Jul', 'авг': 'Aug', 'сен': 'Sep', 'окт': 'Oct', 'ноя': 'Nov', 'дек': 'Dec',
    'Google не дал данных по этому ключу': 'Google has no data for this keyword', 'По месяцам:': 'By month:', 'Google считает тем же ключом:': 'Google treats these as the same keyword:',
    'Среднее число запросов в месяц за 12 месяцев': 'Average monthly searches over 12 months', 'до ': 'up to ', 'от ': 'from ',
    'Индекс конкуренции Google Ads: 0 — нет рекламодателей, 100 — максимум': 'Google Ads competition index: 0 means no advertisers, 100 is the maximum',
    'Ставка для показа вверху страницы: нижняя и верхняя граница': 'Top-of-page bid: low and high range', 'Средняя цена клика по данным Google Ads': 'Average cost per click, from Google Ads',
    'Расчёт: цена клика ÷ конверсия сайта': 'Estimate: cost per click ÷ site conversion rate',
    '%. Это оценка, не данные Google; конверсию можно изменить над таблицей': '%. This is an estimate, not Google data; you can change the conversion rate above the table',
    'Среднее число запросов в месяц по данным Google Ads': 'Average monthly searches, from Google Ads',
    'конкуренция': 'competition', 'ставка верха': 'top bid', 'цена клика': 'CPC', 'цена лида': 'cost per lead', 'Цена клика ÷ конверсия сайта': 'Cost per click ÷ site conversion rate',
    'Парсер:': 'FGS:', ', планировщик Google:': ', Google Keyword Planner:', 'Нажмите, чтобы отсортировать': 'Click to sort', 'Нажмите, чтобы вернуть исходный порядок': 'Click to restore the original order',
    'Планировщик Google сейчас не ответил — в результате только ключи парсера.': 'Google Keyword Planner did not respond, so the results contain only keywords found by FGS.',
    'планировщик добавил': 'Keyword Planner added', ', которых не нашёл парсер': ' that FGS did not find', 'совпало': 'matched',
    'частота и ставки сейчас недоступны': 'search volume and bids are unavailable right now', 'частота, конкуренция и ставки — данные Google Ads': 'volume, competition and bids are from Google Ads',
    'Цена лида = цена клика ÷ конверсия сайта в заявку. По умолчанию': 'Cost per lead = cost per click ÷ the share of visitors who become leads. Default:', '%; впишите свою': '%; enter your own',
    'конверсия сайта': 'site conversion rate',
    'Частота / мес': 'Searches / mo', 'Конкуренция (0–100)': 'Competition (0–100)', 'Ставка верха от': 'Top bid, low', 'Ставка верха до': 'Top bid, high', 'Цена клика': 'CPC',
    'Цена лида при конверсии': 'Cost per lead at conversion rate',
    // ledger.js
    'Сегодня,': 'Today,', 'Вчера,': 'Yesterday,', 'Зачисление': 'Credit', 'Операция': 'Step', 'Платежи': 'Payments', 'Платежей пока нет.': 'No payments yet.'
  };

  // ══════════════ сообщения сервера (access_gate, cabinet, payments, модули) ══════════════
  var EN_SRV = {
    'парсинг': 'search', 'фильтры': 'filters', 'кластеры': 'clusters', 'минуса': 'negatives', 'интенты': 'intents', 'страницы': 'pages', 'портрет': 'portrait',
    'коммерческий': 'commercial', 'информационный': 'informational', 'навигационный': 'navigational', 'инструмент': 'tool', 'сравнение': 'comparison', 'локальный': 'local',   // типы интентов
    'Стартовый баланс': 'Starting balance', 'Пополнение картой': 'Card top-up', 'Возврат на карту': 'Refund to card', 'Пополнение владельцем': 'Top-up by the owner', 'Корректировка владельцем': 'Adjustment by the owner',
    'Ошибка обработки ответа, операция не тарифицируется — сообщите владельцу': 'The response could not be processed. You were not charged; please let us know.',
    'Только для владельца': 'Owner only', 'Регистрация ещё не открыта': 'Registration is not open yet', 'Слишком много попыток, подождите 10 минут': 'Too many attempts. Wait 10 minutes.',
    'Слишком много неверных ключей, подождите': 'Too many wrong keys. Please wait.', 'Укажите имя': 'Enter a name', 'Код недействителен или уже использован': 'This code is invalid or already used',
    'Нужен токен доступа': 'Please sign in', 'Вход ещё не открыт': 'Sign-in is not open yet', 'Вход через Google не настроен': 'Google sign-in is not set up', 'Нет подтверждения от Google': 'No confirmation from Google',
    'Google не отвечает, попробуйте ещё раз': 'Google is not responding. Please try again.', 'На сегодня регистрация закрыта, попробуйте завтра': 'Registration is closed for today. Please try tomorrow.',
    'Доступ отключён владельцем': 'Access was switched off by the owner', 'Доступ отключён': 'Access is switched off', 'Ворота не настроены': 'Access is not set up on the server', 'Неверный ключ': 'Wrong key',
    'Дождитесь завершения предыдущей операции': 'Wait until the previous operation finishes',
    'Сервер занят, очередь не продвинулась за 10 минут — попробуйте позже': 'The server is busy and the queue has not moved for 10 minutes. Please try later.',
    'Баланс исчерпан. Пополните баланс.': 'Your balance is used up. Please top it up.',
    'Прогон не найден': 'Run not found', 'Такой операции в прогоне нет': 'This run does not have that step', 'Файл результата не найден': 'The result file was not found', 'Папка не найдена': 'Folder not found',
    'Укажите название': 'Enter a name', 'Родительская папка не найдена': 'The parent folder was not found', 'Нельзя переместить папку внутрь себя': 'A folder cannot be moved into itself',
    'Этот язык пока недоступен (закрытая бета)': 'This language is not available yet (closed beta)', 'Неизвестная схема': 'Unknown colour scheme', 'Неизвестная валюта': 'Unknown currency',
    'У владельца нет профиля в базе': 'The owner has no profile record', 'Имя не может быть пустым': 'The name cannot be empty', 'Нечего менять': 'Nothing to change', 'Ключ владельца меняется в Render': 'The owner key is changed on the server',
    'Поставьте оценку или напишите текст': 'Give a rating or write some text', 'Баланс есть только у тестера': 'This account has no balance', 'Сумма от $1 до $1000': 'The amount must be from $1 to $1000',
    'Заявка уже отправлена, владелец её видит': 'Your request has already been sent; the owner can see it', 'Не найдено': 'Not found', 'Файл не найден': 'File not found',
    'Доступно только пользователям с балансом': 'Available only to accounts with a balance', 'Оплата ещё не подключена': 'Payments are not connected yet', 'Оплата не подключена': 'Payments are not connected', 'Платёж не найден': 'Payment not found',
    'Удаление не подтверждено': 'The deletion was not confirmed', 'Идёт операция — дождитесь её окончания и повторите': 'An operation is running. Wait until it finishes and try again.',
    'seed пустой': 'The topic is empty', 'нет сидов': 'The topic is empty', 'карта интентов пустая — сначала «Список интентов»': 'There are no intents yet. Run “Intents” first.', 'map.groups пустой — сначала «Список интентов»': 'There are no intents yet. Run “Intents” first.',
    'keywords пустой — нет VALID для карты интентов': 'There are no clean keywords to build intents from', 'модель вернула пустой ответ': 'The model returned an empty answer'
  };
  var EN_SRV_RX = [
    [/^Недостаточно средств: для запуска нужно не менее (\S+), на балансе (\S+)\. Пополните баланс\.$/, 'Not enough money: a run needs at least $1, and your balance is $2. Please top it up.'],
    [/^Глубже (\d+) уровней нельзя$/, 'No more than $1 levels of folders'],
    [/^Сумма пополнения — от (\S+) до (\S+), с шагом (\S+)$/, 'A top-up must be from $1 to $2, in steps of $3'],
    [/^вход Google не удался: (.*)$/, 'Google sign-in failed: $1']
  ];

  // ══════════════ причины отсева: шаблон фильтра → короткая причина; значение в кавычках сохраняется ══════════════
  var Q = "'([^']*)'";
  var EN_RSN = [
    // место
    ["^Слово " + Q + " — это город в ([A-Z]+), а мы парсим ([A-Z]+)", "outside the market: '$1' ($2)"],
    ["^(?:сокращение города|малый город|регион|страна|Чужой город(?: \\(биграмм\\))?|Чужая страна(?: \\(биграмм\\))?|Geox-регион):? " + Q, "outside the market: '$1'"],
    ["^Обрезанный иностранный город: " + Q, "outside the market: '$1'"],
    ["^район чужого города: " + Q, "district of another city: '$1'"],
    ["^район " + Q, "district in another country: '$1'"],
    ["^область чужого города", 'region of another city'],
    ["^2\\+ города: (.*)$", 'two or more cities: $1'],
    ["^природный объект: " + Q, "natural feature, not a market location: '$1'"],
    ["^оккупированная территория: " + Q, "occupied territory: '$1'"],
    ["^гео не существует: (.*)$", "no such place: '$1'"],
    ["^гео-сид: в ключе нет гео сида$", 'the location from your topic is missing'],
    ["^Обрезанный город: " + Q, "cut-off city name: '$1'"],
    ["^неизвестный объект " + Q, "unknown word: '$1'"],
    ["^Ритейлер чужого региона: " + Q, "retailer from another market: '$1'"],
    // язык
    ["^(?:Не русский язык|UA-слово в kw|языковой мисматч|Смешанный алфавит)", 'another language'],
    // тема
    ["^семантическое несоответствие SEED", 'not about the topic'],
    ["^(?:Несовместимость категории|Семантическая несовместимость)", 'not about the topic'],
    ["^нет действия сида", 'the action from your topic is missing'],
    ["^seed не найден \\+ другие числа", 'a different model or version'],
    ["^seed не найден \\+ модель сида", 'a different model'],
    ["^seed не найден \\+ нет бренда", 'a different brand'],
    ["^seed не найден", 'your topic is missing in the keyword'],
    ["^Brand collision: (.*)$", 'several brands: $1'],
    ["^⚠️? ?Конфликт интентов", 'a different intent'],
    // мусор подсказок
    ["^(?:дубль seed целиком|запрос = seed|Запрос совпадает с seed.*)$", 'same as your topic'],
    ["^(?:эхо seed|Эхо seed|хвост целиком из слов seed)", 'repeats the words of your topic'],
    ["^(?:повтор подряд|Дублирование слов|Дублирование лемм): " + Q, "repeated word: '$1'"],
    ["^(?:токен-спецсимвол|одиночный символ|однобуквенный шум|Мусорный токен|Мусорный суффикс|Техмусор|Голое число|Паразит на числе)", 'technical junk'],
    ["^(?:Обрывок|Висячий модификатор|Генитив-сирота|Голый инфинитив|Копула)", 'unfinished phrase'],
    ["^(?:Грамматика|неправильная грамматическая форма)", 'broken grammar'],
    ["^Мета-вопрос", 'a general question, not a search for the topic'],
    ["^Hard-Blacklist", 'blacklisted word'],
    ["^не найдено ни в одном ведре$", 'not matched']
  ].map(function (p) { return [new RegExp(p[0]), p[1]]; });

  // ══════════════ функции ══════════════
  var CYR = /[А-Яа-яЁёІіЇїЄєҐґ]/, SEG = /[^<>"]*[А-Яа-яЁё][^<>"]*/g;
  var miss = {}, memo = {};
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function quotes(s) { return s.replace(/«/g, '\u201C').replace(/»/g, '\u201D'); }
  function phrase(x) {                                           // одна фраза: точное совпадение → без пробелов по краям
    if (has(EN, x)) return EN[x];
    var c = x.trim();
    if (!has(EN, c)) { miss[c] = (miss[c] || 0) + 1; return x; }
    var i = x.indexOf(c);
    return x.slice(0, i) + EN[c] + x.slice(i + c.length);
  }
  function T(s) {
    if (LANG === 'ru' || typeof s !== 'string') return s;
    if (has(memo, s)) return memo[s];
    var r = has(EN, s) ? EN[s] : quotes(s.replace(SEG, phrase));
    return (memo[s] = r);
  }
  function TS(s) {
    if (LANG === 'ru' || typeof s !== 'string' || !CYR.test(s)) return s;
    var c = s.trim();
    if (has(EN_SRV, c)) return EN_SRV[c];
    for (var i = 0; i < EN_SRV_RX.length; i++) if (EN_SRV_RX[i][0].test(c)) return c.replace(EN_SRV_RX[i][0], EN_SRV_RX[i][1]);
    if (has(EN, c)) return EN[c];
    return s;                                                    // незнакомое сообщение — как прислал сервер
  }
  function TR(s) {
    if (LANG === 'ru' || typeof s !== 'string' || !CYR.test(s)) return s;
    var out = [];
    s.split('; ').forEach(function (p) {
      p = p.trim();
      for (var i = 0; i < EN_RSN.length; i++) {
        var m = EN_RSN[i][0].exec(p);
        if (m) { p = EN_RSN[i][1].replace(/\$(\d)/g, function (_, n) { return m[n] || ''; }); if (out.indexOf(p) < 0) out.push(p); return; }
      }
      if (!CYR.test(p.replace(/'[^']*'/g, '')) && p) out.push(p);  // кириллица только в самом слове из ключа — оставить
    });
    return out.join('; ') || EN['не прошёл фильтры'];
  }
  // статичная разметка: тексты, title / placeholder / aria-label, data-n у подписей цен
  function dom(root) {
    if (LANG !== 'ru') {
      var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, list = [];
      while ((n = w.nextNode())) if (CYR.test(n.nodeValue) && !/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName) && !n.parentNode.closest('[data-i18n-skip]')) list.push(n);
      list.forEach(function (t) { t.nodeValue = quotes(phrase(t.nodeValue)); });
      ['title', 'placeholder', 'aria-label', 'data-n'].forEach(function (a) {
        [].forEach.call(root.querySelectorAll('[' + a + ']'), function (el) {
          var v = el.getAttribute(a);
          if (!CYR.test(v) || el.closest('[data-i18n-skip]')) return;
          el.setAttribute(a, has(EN, a + ':' + v) ? EN[a + ':' + v] : quotes(phrase(v)));
        });
      });
      document.title = T(document.title);
    }
    document.documentElement.lang = LANG;
    var cur = document.getElementById('slCur'); if (cur) cur.textContent = LANG.toUpperCase();
    [].forEach.call(document.querySelectorAll('[data-lang]'), function (el) { el.classList.toggle('on', el.getAttribute('data-lang') === LANG); });
    show();
  }
  function show() { document.documentElement.classList.remove('i18n-wait'); }

  // ── переключение: выбор запоминается, страница перезагружается; открытый прогон открывается заново из истории (бесплатно) ──
  function set(l) {
    var box = document.getElementById('slang'); if (box) box.classList.remove('open');
    if (!LANGS[l] || l === LANG) return;
    var op = document.getElementById('opProgress'), btn = document.getElementById('runBtn');
    if ((btn && btn.disabled) || (op && op.classList.contains('show') && !/\bhint\b|\bdone\b|\berr\b/.test(op.className))) {
      alert(T('Дождитесь окончания операции — потом переключите язык.')); return;
    }
    if (typeof selectedKws !== 'undefined' && selectedKws.size && !confirm(T('Страница перезагрузится, отметки на ключах сбросятся. Переключить язык?'))) return;
    lsSet(SLOT, l);
    var back = {}, tab = document.querySelector('#cabTabs button.on');
    try { if (typeof filteredData !== 'undefined' && filteredData && RUN_ID && getKey()) back.run = RUN_ID; } catch (e) { /* прогона нет */ }
    if (document.documentElement.getAttribute('data-view') === 'cab' && tab) back.tab = tab.getAttribute('data-t');
    try { sessionStorage.setItem(BACK, JSON.stringify(back)); } catch (e) { /* откроется чистый экран поиска */ }
    try { history.replaceState(null, '', location.pathname + location.search.replace(/([?&])lang=[a-z]{2}&?/, '$1').replace(/[?&]$/, '')); } catch (e) { /* адрес останется как был */ }
    location.reload();
  }
  function back() {                                              // что было открыто до переключения; читается один раз
    var b = null;
    try { b = JSON.parse(sessionStorage.getItem(BACK) || 'null'); sessionStorage.removeItem(BACK); } catch (e) { /* нечего возвращать */ }
    return b || {};
  }

  window.UI_LANG = LANG;
  window.UI_LOCALE = LANGS[LANG].locale;
  window.T = T; window.TS = TS; window.TR = TR;
  window.I18N = { build: BUILD, lang: LANG, langs: LANGS, dom: dom, set: set, back: back, miss: miss };

  if (LANG !== 'ru') {                                           // чтобы не мелькнул русский текст до перевода разметки
    var st = document.createElement('style');
    st.textContent = 'html.i18n-wait body{visibility:hidden}';
    document.head.appendChild(st);
    document.documentElement.classList.add('i18n-wait');
    setTimeout(show, 3000);                                      // страховка: страница покажется в любом случае
  }
})();
