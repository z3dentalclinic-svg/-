/* planner.js — kp_ui 0.6 (2026-12-21: страна, по которой Google Ads данных не даёт, — как без планировщика); kp_ui 0.5 (2026-12-17: строки через T() — английский интерфейс, i18n.js); kp_ui 0.3 (Andrew, 2026-11-28): данные планировщика ключевых слов Google в таблице результатов.
   0.4 (Andrew, 2026-12-11): плавающая кнопка «Скачать» у отмеченных ключей тоже выгружает Excel с метриками —
        те же колонки, что «Скачать Excel», только отмеченные ключи, в порядке таблицы (раньше — .txt с одними ключами).
        Без данных планировщика — Excel «Ключ / Кластер»; без SheetJS — .txt, как раньше. «Копировать» не менялось.
   0.3: (1) значения метрик — тем же шрифтом и цветом, что ключи (светло-серый читался плохо); прочерки остаются бледными;
        (2) сортировка по клику на заголовок колонки: частота, конкуренция, ставка верха, цена клика, цена лида —
            сначала по убыванию, второй клик — по возрастанию, третий — исходный порядок; клик по «Ключ» — исходный порядок.
            Сортируются ключи внутри каждого кластера, сами кластеры местами не меняются; строки без значения — всегда внизу.
        (3) счётчик «сырых» в прямом режиме = ключи парсера + новые идеи планировщика (всё, что зашло в фильтры);
            раньше считал только парсер, и «отсеяно» получалось больше «сырых». В релевантном режиме сервер уже считает оба источника.
   0.2: колонка «цена лида» = цена клика ÷ конверсия сайта; конверсия по умолчанию 3 % (практика Andrew: 3–5 %),
        пользователь меняет её в строке над таблицей, значение запоминается в браузере.
   Подключение в index.html одной строкой перед </body>, после основного скрипта:
       <script src="planner.js"></script>
   Что делает (только отображение, запросов к серверу не шлёт, логику страницы не меняет):
     • колонка «частота / мес» заполняется числами; рядом появляются колонки «конкуренция», «ставка верха», «цена клика», «цена лида»;
     • у ключа, пришедшего из планировщика Google, метка «Google»; у ключа, найденного и парсером, и Google, — «парсер + Google»;
       без метки — ключ только из парсера. То же в списке отсеянных;
     • строка-сводка над таблицей: сколько ключей добавил планировщик;
     • Excel-выгрузка дополняется теми же колонками и источником ключа.
   Данные берутся из ответа сервера (filteredData.planner, filteredData.keywords_sources) — их кладёт
   бэкенд (utils/keyword_planner.py kp_0.1, relevant_worker 0.7). Нет этих полей (модуль на сервере не настроен,
   старый сохранённый прогон) — файл ничего не делает, страница выглядит как до него.
   Полная трассировка (каким слоем срезан каждый ключ и откуда он пришёл) — в JSON-выгрузке:
   planner.by_source, keywords_sources, _trace.blocked_keywords[ключ].source.
   Отключение: убрать строку подключения. */
(function () {
  'use strict';
  // var BUILD = 'kp_ui 0.1';
  // var BUILD = 'kp_ui 0.2';
  // var BUILD = 'kp_ui 0.3';
  // var BUILD = 'kp_ui 0.4';
  // var BUILD = 'kp_ui 0.5';
  // var BUILD = 'kp_ui 0.6';
  // var BUILD = 'kp_ui 0.7';   // 0.7 (2026-12-21): в Excel «Частота Google / мес»
  var BUILD = 'kp_ui 0.8';   // 0.8 (2026-12-21): строка над таблицей — «Результаты собраны из поисковой системы Google» для всех стран
  var T = window.T || function (s) { return s; }, UI_LANG = window.UI_LANG || 'ru';   // i18n 0.1: нет i18n.js — язык русский
  window.KP_UI_BUILD = BUILD;

  // kp_ui 0.6 (2026-12-21, Andrew: «вообще не надо ничего там писать»): по стране, где Google Ads данных планировщика не даёт
  // (Россия; сервер kp_0.2 отвечает «Google Ads не даёт данных планировщика по стране XX»), страница — как без планировщика:
  // ни строки над таблицей, ни пустых колонок Google, Excel — как без модуля.
  function noCountryData(P) { return /не да[её]т данных планировщика/.test(String((P && P.ideas_error) || '') + ' ' + String((P && P.metrics_error) || '')); }
  function norm(s) { return String(s == null ? '' : s).toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim(); }
  function run() { try { return (typeof filteredData !== 'undefined' && filteredData) ? filteredData : null; } catch (e) { return null; } }
  function clusters() { try { return (typeof lastClusterData !== 'undefined' && lastClusterData) ? lastClusterData : null; } catch (e) { return null; } }
  function num(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, UI_LANG === 'en' ? ',' : ' '); }
  function money(v) { return (v == null || isNaN(v)) ? null : Number(v).toFixed(2); }

  // ── конверсия сайта для расчёта цены лида (0.2) ──
  var CR_DEFAULT = 3, CR_KEY = 'kp_cr';
  function getCR() {
    var v = NaN;
    try { v = parseFloat(localStorage.getItem(CR_KEY)); } catch (e) { /* хранилище недоступно — значение по умолчанию */ }
    return (v > 0 && v <= 100) ? v : CR_DEFAULT;
  }
  function setCR(v) {
    v = parseFloat(String(v).replace(',', '.'));
    if (!(v > 0 && v <= 100)) return false;
    try { localStorage.setItem(CR_KEY, String(v)); } catch (e) { /* не запомнится между визитами */ }
    return true;
  }
  function lead(m) {                         // цена лида = цена клика ÷ конверсия
    if (!m || m.cpc == null || isNaN(m.cpc)) return null;
    return Number(m.cpc) / (getCR() / 100);
  }

  // ── стили (один раз) ──
  function css() {
    if (document.getElementById('kpStyle')) return;
    var s = document.createElement('style');
    s.id = 'kpStyle';
    s.textContent =
      '.kpx{display:none}' +
      '.kpb{display:inline-block;margin-left:10px;padding:1px 8px;border-radius:9px;background:#EEF2F7;color:#475569;' +
        'font-family:var(--font,inherit);font-size:11px;font-weight:500;letter-spacing:.2px;vertical-align:middle;white-space:nowrap}' +
      '.kpb.both{background:#ECFDF5;color:#047857}' +
      '#kpBar{margin:0 0 12px;padding:10px 16px;border-radius:12px;background:#fff;color:#4B5563;font-size:13px;' +
        'box-shadow:0 1px 1px rgba(15,23,42,.03),0 6px 22px -6px rgba(15,23,42,.10)}' +
      '#kpBar b{color:#111827;font-weight:600}' +
      '#kpBar .src{color:#111827;font-size:14px}' +                       // 0.8: «Результаты собраны из поисковой системы Google»
      '#kpBar .src b{font-weight:700}' +
      '#kpBar .kpb{margin-left:0;margin-right:4px}' +
      '#kpBar label{white-space:nowrap}' +
      '#kpBar input{width:58px;margin:0 4px;padding:3px 6px;border:1px solid #D6D3CB;border-radius:6px;background:#fff;' +
        'font-family:var(--mono,monospace);font-size:13px;color:#111827;text-align:right}' +
      '#kpBar input:focus{outline:none;border-color:#047857}' +
      '#clusterContent.kp-on .kpx.lead{color:#111827}' +
      '@media (min-width:1000px){' +
        // '#clusterContent.kp-on .khead,#clusterContent.kp-on .kr{grid-template-columns:40px minmax(0,1fr) 110px 120px 150px 130px 140px!important}' +   // до kp_ui 0.7
        // 0.7: «частота Google / мес» в одну строку — колонка частоты шире (110 → 150px)
        // '#clusterContent.kp-on .khead,#clusterContent.kp-on .kr{grid-template-columns:40px minmax(0,1fr) 150px 120px 150px 130px 140px!important}' +   // до kp_ui 0.8
        '#clusterContent.kp-on .khead,#clusterContent.kp-on .kr{grid-template-columns:40px minmax(0,1fr) 165px 120px 150px 130px 140px!important}' +   // 0.8: место под стрелку сортировки
        '#clusterContent.kp-on .khead span:nth-child(3){white-space:nowrap}' +
        '#clusterContent.kp-on .kpx{display:flex;align-items:center;justify-content:center;height:100%;border-left:1px solid #ECE9E2;' +
          'font-family:var(--mono,monospace);font-size:15px;color:#111827}' +                 // 0.3: как у ключей (было 13.5px #6B7280)
        '#clusterContent.kp-on .kr .kpx.nil{color:#C9C7C1}' +
        '#clusterContent.kp-on .khead .kpx{font-family:inherit;font-size:10.5px;color:#9CA3AF;white-space:nowrap}' +
      '}' +
      // 0.5: уже 1000px колонки планировщика скрыты, но «.khead span:last-child» из index.html показывал последнюю («цена лида»)
      // поверх первого ключа и забирал оформление у «частоты» — прячем её и возвращаем оформление третьей ячейке
      '@media (max-width:999.98px){' +
        '#clusterContent.kp-on .khead .kpx{display:none}' +
        '#clusterContent.kp-on .khead span:nth-child(3){display:flex;align-items:center;justify-content:center;height:100%;border-left:1px solid #ECE9E2;text-align:center}' +
      '}' +
      '@media (max-width:760px){#clusterContent.kp-on .khead span:nth-child(3){font-size:9px;letter-spacing:.3px;line-height:1.2}}' +
      '#clusterContent.kp-on .kr .fr.has{color:#111827;font-size:15px}' +
      '#clusterContent.kp-on .kr .fr:not(.has){color:#C9C7C1}' +
      '#clusterContent.kp-on .khead span.kps{cursor:pointer;user-select:none}' +
      '#clusterContent.kp-on .khead span.kps:hover{color:#4B5563}' +
      '#clusterContent.kp-on .khead span.kps.on{color:#047857;font-weight:600}';
    document.head.appendChild(s);
  }

  // ── индексы по нормализованному ключу ──
  function indexes(d) {
    var P = d && d.planner, M = (P && P.metrics) || {}, S = (d && d.keywords_sources) || {}, m = {}, s = {}, k;
    for (k in M) if (Object.prototype.hasOwnProperty.call(M, k)) m[norm(k)] = M[k];
    for (k in S) if (Object.prototype.hasOwnProperty.call(S, k)) s[norm(k)] = S[k];
    return { m: m, s: s };
  }
  // источник ключа: 'planner' — только планировщик, 'both' — и парсер, и планировщик, '' — только парсер
  function origin(ids) {
    if (!ids || !ids.length || ids.indexOf('planner') < 0) return '';
    return ids.length > 1 ? 'both' : 'planner';
  }
  function badge(kind) {
    var b = document.createElement('span');
    b.className = 'kpb' + (kind === 'both' ? ' both' : '');
    b.textContent = kind === 'both' ? T('парсер + Google') : 'Google';
    b.title = kind === 'both' ? T('Ключ найден и парсером, и планировщиком Google') : T('Ключ пришёл из планировщика Google');
    return b;
  }
  function setBadge(cell, kind) {
    if (!cell) return;
    var old = cell.querySelector('.kpb');
    if (old) old.remove();
    if (kind) cell.appendChild(badge(kind));
  }
  var COMP = { LOW: T('низкая'), MEDIUM: T('средняя'), HIGH: T('высокая') };
  var MONTHS = [T('янв'), T('фев'), T('мар'), T('апр'), T('май'), T('июн'), T('июл'), T('авг'), T('сен'), T('окт'), T('ноя'), T('дек')];
  function seasonTitle(m) {
    if (!m) return T('Google не дал данных по этому ключу');
    var t = [];
    if (m.monthly && m.monthly.length) {
      t.push(T('По месяцам: ') + m.monthly.map(function (x) { return MONTHS[x[1] - 1] + ' ' + String(x[0]).slice(2) + ' — ' + num(x[2]); }).join(', '));
    }
    if (m.merged_with && m.merged_with.length) t.push(T('Google считает тем же ключом: ') + m.merged_with.join(', '));
    return t.join('\n') || T('Среднее число запросов в месяц за 12 месяцев');
  }
  function cell(text, title) {
    var c = document.createElement('span');
    c.className = 'kpx';
    c.textContent = text;
    if (title) c.title = title;
    return c;
  }

  // ── таблица кластеров ──
  function decorate() {
    var host = document.getElementById('clusterContent');
    if (!host) return;
    var d = run(), P = d && d.planner;
    var bar = document.getElementById('kpBar');
    // if (!P || !P.metrics) {                  // до kp_ui 0.6
    if (!P || !P.metrics || noCountryData(P)) {   // данных планировщика нет — страница как до модуля
      host.classList.remove('kp-on');
      // if (bar) bar.remove();                   // до kp_ui 0.8
      css(); summary(host, d, null);              // 0.8: строка с источником — и без данных планировщика
      return;
    }
    css();
    host.classList.add('kp-on');
    var ix = indexes(d), cur = P.currency || '';
    var rows = host.querySelectorAll('.kr'), i;
    for (i = 0; i < rows.length; i++) {
      var row = rows[i], inp = row.querySelector('input.kwsel');
      if (!inp) continue;
      var key = norm(inp.getAttribute('data-kw')), m = ix.m[key];
      var fr = row.querySelector('.fr');
      if (fr) {
        var has = m && m.volume != null;
        fr.textContent = has ? num(m.volume) : '—';
        fr.title = seasonTitle(m);
        fr.classList.toggle('has', !!has);
      }
      var old = row.querySelectorAll('.kpx'), j;
      for (j = 0; j < old.length; j++) old[j].remove();
      var ci = m && m.competition_index != null ? String(m.competition_index) + (COMP[m.competition] ? ' · ' + COMP[m.competition] : '') : '—';
      var lo = m ? money(m.bid_low) : null, hi = m ? money(m.bid_high) : null;
      var bid = (lo != null && hi != null) ? lo + '–' + hi : (hi != null ? T('до ') + hi : (lo != null ? T('от ') + lo : '—'));
      var cpc = m ? money(m.cpc) : null;
      row.appendChild(cell(ci, T('Индекс конкуренции Google Ads: 0 — нет рекламодателей, 100 — максимум')));
      row.appendChild(cell(bid, T('Ставка для показа вверху страницы: нижняя и верхняя граница') + (cur ? ', ' + cur : '')));
      row.appendChild(cell(cpc != null ? cpc : '—', T('Средняя цена клика по данным Google Ads') + (cur ? ', ' + cur : '')));
      // 0.3: значения для сортировки (пусто = значения нет) и исходное место строки в кластере
      row._kp = [m && m.volume != null ? m.volume : null, m && m.competition_index != null ? m.competition_index : null,
                 m && m.bid_high != null ? m.bid_high : (m && m.bid_low != null ? m.bid_low : null), m && m.cpc != null ? m.cpc : null, lead(m)];
      if (row._kpi == null) row._kpi = i;
      var ld = lead(m), lc = cell(ld != null ? money(ld) : '—',
        T('Расчёт: цена клика ÷ конверсия сайта ') + getCR() + T(' %. Это оценка, не данные Google; конверсию можно изменить над таблицей'));
      if (ld != null) lc.className += ' lead';
      row.appendChild(lc);
      var kx = row.querySelectorAll('.kpx'), q;                 // 0.3: прочерки — бледные
      for (q = 0; q < kx.length; q++) if (kx[q].textContent === '—') kx[q].className += ' nil';
      setBadge(row.querySelector('.k'), origin(ix.s[key]));
    }
    var heads = host.querySelectorAll('.khead');
    for (i = 0; i < heads.length; i++) {
      if (heads[i].querySelector('.kpx')) continue;
      var third = heads[i].children[2];
      if (third) third.title = T('Среднее число запросов в месяц по данным Google Ads');
      heads[i].appendChild(cell(T('конкуренция')));
      heads[i].appendChild(cell(T('ставка верха') + (cur ? ', ' + cur : '')));
      heads[i].appendChild(cell(T('цена клика') + (cur ? ', ' + cur : '')));
      heads[i].appendChild(cell(T('цена лида') + (cur ? ', ' + cur : ''), T('Цена клика ÷ конверсия сайта')));
    }
    sortable(host);
    applySort(host);
    summary(host, d, P);
    rawCounter(d, P);
  }

  // ── 0.3: счётчик «сырых» в прямом режиме — вместе с идеями планировщика ──
  function rawCounter(d, P) {
    var el = document.getElementById('stRaw');
    if (!el || d.method !== 'apply-filters' || !(P.ideas_new > 0)) return;
    var parser = P.parser_count || 0;
    try { if (typeof allKws !== 'undefined' && allKws && allKws.length) parser = allKws.length; } catch (e) { /* берём число с сервера */ }
    el.textContent = parser + P.ideas_new;
    el.title = T('Парсер: ') + parser + T(', планировщик Google: ') + P.ideas_new;
  }

  // ── 0.3: сортировка по клику на заголовок ──
  var sortState = { col: -1, dir: 0 };          // col: 0 частота, 1 конкуренция, 2 ставка, 3 цена клика, 4 цена лида; dir: -1 убыв., 1 возр., 0 нет
  function sortable(host) {
    var heads = host.querySelectorAll('.khead'), h, c;
    for (h = 0; h < heads.length; h++) {
      var sp = heads[h].children;
      for (c = 1; c < sp.length; c++) {
        if (sp[c]._kpBound) continue;
        sp[c]._kpBound = true;
        sp[c].className += ' kps';
        if (!sp[c]._kpLabel) sp[c]._kpLabel = sp[c].textContent;
        if (!sp[c]._kpHTML) sp[c]._kpHTML = sp[c].innerHTML;   // 0.8: подпись с разметкой («частота <b>Google</b> / мес»)
        sp[c].addEventListener('click', (function (col) {
          return function () {
            if (col < 0) { sortState = { col: -1, dir: 0 }; }                       // «Ключ» — исходный порядок
            else if (sortState.col !== col) { sortState = { col: col, dir: -1 }; }
            else if (sortState.dir === -1) { sortState.dir = 1; }
            else { sortState = { col: -1, dir: 0 }; }
            applySort(host);
          };
        })(c - 2));                                                               // c=1 «Ключ» → -1, c=2 частота → 0 …
        if (c > 1) sp[c].title = (sp[c].title ? sp[c].title + '. ' : '') + T('Нажмите, чтобы отсортировать');
        else sp[c].title = T('Нажмите, чтобы вернуть исходный порядок');
      }
    }
  }
  function applySort(host) {
    var cls = host.querySelectorAll('.cl'), n, col = sortState.col, dir = sortState.dir;
    for (n = 0; n < cls.length; n++) {
      var rows = Array.prototype.slice.call(cls[n].querySelectorAll('.kr'));
      if (rows.length < 2) continue;
      rows.sort(function (a, b) {
        if (col < 0 || !dir) return (a._kpi || 0) - (b._kpi || 0);
        var x = a._kp ? a._kp[col] : null, y = b._kp ? b._kp[col] : null;
        if (x == null && y == null) return (a._kpi || 0) - (b._kpi || 0);
        if (x == null) return 1;                                                  // без значения — всегда внизу
        if (y == null) return -1;
        return x === y ? (a._kpi || 0) - (b._kpi || 0) : (x - y) * dir;
      });
      for (var r = 0; r < rows.length; r++) cls[n].appendChild(rows[r]);          // строки — последние дети кластера
    }
    var heads = host.querySelectorAll('.khead'), h, c;
    for (h = 0; h < heads.length; h++) {
      var sp = heads[h].children;
      for (c = 2; c < sp.length; c++) {
        var on = (c - 2) === col && dir;
        // if (sp[c]._kpLabel) sp[c].textContent = sp[c]._kpLabel + (on ? (dir < 0 ? ' \u25BC' : ' \u25B2') : '');   // до kp_ui 0.8
        if (sp[c]._kpHTML) sp[c].innerHTML = sp[c]._kpHTML + (on ? (dir < 0 ? ' \u25BC' : ' \u25B2') : '');
        else if (sp[c]._kpLabel) sp[c].textContent = sp[c]._kpLabel + (on ? (dir < 0 ? ' \u25BC' : ' \u25B2') : '');
        sp[c].classList.toggle('on', !!on);
      }
    }
  }

  // ── строка-сводка над таблицей ──
  function summary(host, d, P) {
    var bar = document.getElementById('kpBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'kpBar';
      host.parentNode.insertBefore(bar, host);
    }
    // до kp_ui 0.8: сколько ключей добавил планировщик и сколько совпало с парсером
    // var by = P.by_source || {}, pl = by.planner || {}, both = by.both || {};
    // var parts = [];
    // if (P.ideas_error) {
    //   parts.push(T('Планировщик Google сейчас не ответил — в результате только ключи парсера.'));
    // } else {
    //   parts.push(T('<span class="kpb">Google</span> планировщик добавил <b>') + (pl.valid || 0) + '</b> ' + plural(pl.valid || 0, T('ключ'), T('ключа'), T('ключей')) +
    //              T(', которых не нашёл парсер'));
    //   if (both.valid) parts.push(T('<span class="kpb both">парсер + Google</span> совпало <b>') + both.valid + '</b>');
    // }
    // 0.8 (Andrew 21.12): вместо этого — откуда результаты; без данных планировщика (P = null) строка только из этого
    var parts = ['<span class="src">' + T('Результаты собраны из поисковой системы {G}').replace('{G}', '<b>Google</b>') + '</span>'];
    if (!P) { bar.innerHTML = parts[0]; return; }
    if (P.metrics_error) parts.push(T('частота и ставки сейчас недоступны'));
    else parts.push(T('частота, конкуренция и ставки — данные Google Ads') + (P.currency ? ', ' + P.currency : ''));
    // 0.2: конверсия сайта для колонки «цена лида» — меняется пользователем, запоминается в браузере
    parts.push(T('<label title="Цена лида = цена клика ÷ конверсия сайта в заявку. По умолчанию ') + CR_DEFAULT +
               T(' %; впишите свою">конверсия сайта<input id="kpCR" type="number" min="0.1" max="100" step="0.1" value="') + getCR() + '">%</label>');
    bar.innerHTML = parts.join(' · ');
    var inp = document.getElementById('kpCR');
    if (inp) inp.onchange = function () {
      if (setCR(inp.value)) decorate(); else inp.value = getCR();
    };
  }
  function plural(n, one, few, many) {
    if (UI_LANG === 'en') return Math.abs(n) === 1 ? one : many;
    var a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) return many;
    if (b > 1 && b < 5) return few;
    if (b === 1) return one;
    return many;
  }

  // ── список отсеянных: метка источника ──
  function decorateBlocked() {
    var d = run();
    if (!d || !d.planner || !d.keywords_sources) return;
    css();
    var ix = indexes(d), rows = document.querySelectorAll('.xr'), i;
    for (i = 0; i < rows.length; i++) {
      var inp = rows[i].querySelector('input[data-kw]');
      if (!inp) continue;
      setBadge(rows[i].querySelector('.k'), origin(ix.s[norm(inp.getAttribute('data-kw'))]));
    }
  }

  // ── Excel: те же колонки и источник ──
  function exportWithPlanner(original) {
    return function () {
      var d = run(), P = d && d.planner;
      // if (!P || !P.metrics || !window.XLSX) return original.apply(this, arguments);   // до kp_ui 0.6
      if (!P || !P.metrics || noCountryData(P) || !window.XLSX) return original.apply(this, arguments);
      try {
        var ix = indexes(d), cur = P.currency ? ', ' + P.currency : '';
        // var rows = [[T('Ключ'), T('Кластер'), T('Частота / мес'), T('Конкуренция (0–100)'), T('Ставка верха от') + cur, T('Ставка верха до') + cur, T('Цена клика') + cur, T('Цена лида при конверсии ') + getCR() + ' %' + cur, T('Источник')]];   // до kp_ui 0.7
        var rows = [[T('Ключ'), T('Кластер'), T('Частота Google / мес'), T('Конкуренция (0–100)'), T('Ставка верха от') + cur, T('Ставка верха до') + cur, T('Цена клика') + cur, T('Цена лида при конверсии ') + getCR() + ' %' + cur, T('Источник')]];
        var inCl = {}, lc = clusters(), cl = (lc && lc.clusters) || {};
        Object.keys(cl).forEach(function (n) { (cl[n] || []).forEach(function (k) { inCl[k] = n === 'UNASSIGNED' ? T('Без кластера') : n; }); });
        (d.keywords || []).forEach(function (k) {
          var text = typeof k === 'string' ? k : (k && (k.query || k.keyword)) || '';
          var m = ix.m[norm(text)] || {}, o = origin(ix.s[norm(text)]);
          rows.push([text, inCl[text] || '',
            m.volume != null ? m.volume : '', m.competition_index != null ? m.competition_index : '',
            m.bid_low != null ? m.bid_low : '', m.bid_high != null ? m.bid_high : '', m.cpc != null ? m.cpc : '',
            lead(m) != null ? Math.round(lead(m) * 100) / 100 : '',
            o === 'planner' ? 'Google' : (o === 'both' ? T('парсер + Google') : T('парсер'))]);
        });
        var wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(rows);
        ws['!cols'] = [{ wch: 48 }, { wch: 34 }, { wch: 14 }, { wch: 20 }, { wch: 18 }, { wch: 18 }, { wch: 16 }, { wch: 26 }, { wch: 18 }];
        XLSX.utils.book_append_sheet(wb, ws, T('Ключи'));
        var seedEl = document.getElementById('seed');
        XLSX.writeFile(wb, 'fgs_' + ((seedEl && seedEl.value.trim().replace(/\s+/g, '_')) || 'run') + '.xlsx');
      } catch (e) {
        if (window.console) console.warn('[planner.js] excel:', e);
        return original.apply(this, arguments);
      }
    };
  }

  // ── 0.4: плавающая «Скачать» у отмеченных ключей — Excel с теми же колонками, что «Скачать Excel» ──
  function exportSelected(ks) {
    // var d = run(), P = d && d.planner, hasM = !!(P && P.metrics);   // до kp_ui 0.6
    var d = run(), P = d && d.planner, hasM = !!(P && P.metrics) && !noCountryData(P);
    var want = {}, seen = {}, order = [];
    ks.forEach(function (k) { if (k && k !== '*') want[k] = true; });
    ((d && d.keywords) || []).forEach(function (k) {                      // порядок — как в таблице
      var text = typeof k === 'string' ? k : (k && (k.query || k.keyword)) || '';
      if (want[text] && !seen[text]) { seen[text] = true; order.push(text); }
    });
    Object.keys(want).forEach(function (k) { if (!seen[k]) order.push(k); }); // отмеченные вне списка — в конец
    var ix = hasM ? indexes(d) : null, cur = hasM && P.currency ? ', ' + P.currency : '';
    var rows = hasM
      // ? [[T('Ключ'), T('Кластер'), T('Частота / мес'), T('Конкуренция (0–100)'), T('Ставка верха от') + cur, T('Ставка верха до') + cur, T('Цена клика') + cur, T('Цена лида при конверсии ') + getCR() + ' %' + cur, T('Источник')]]   // до kp_ui 0.7
      ? [[T('Ключ'), T('Кластер'), T('Частота Google / мес'), T('Конкуренция (0–100)'), T('Ставка верха от') + cur, T('Ставка верха до') + cur, T('Цена клика') + cur, T('Цена лида при конверсии ') + getCR() + ' %' + cur, T('Источник')]]
      : [[T('Ключ'), T('Кластер')]];
    var inCl = {}, lc = clusters(), cl = (lc && lc.clusters) || {};
    Object.keys(cl).forEach(function (n) { (cl[n] || []).forEach(function (k) { inCl[k] = n === 'UNASSIGNED' ? T('Без кластера') : n; }); });
    order.forEach(function (text) {
      if (!hasM) { rows.push([text, inCl[text] || '']); return; }
      var m = ix.m[norm(text)] || {}, o = origin(ix.s[norm(text)]);
      rows.push([text, inCl[text] || '',
        m.volume != null ? m.volume : '', m.competition_index != null ? m.competition_index : '',
        m.bid_low != null ? m.bid_low : '', m.bid_high != null ? m.bid_high : '', m.cpc != null ? m.cpc : '',
        lead(m) != null ? Math.round(lead(m) * 100) / 100 : '',
        o === 'planner' ? 'Google' : (o === 'both' ? T('парсер + Google') : T('парсер'))]);
    });
    var wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = hasM
      ? [{ wch: 48 }, { wch: 34 }, { wch: 14 }, { wch: 20 }, { wch: 18 }, { wch: 18 }, { wch: 16 }, { wch: 26 }, { wch: 18 }]
      : [{ wch: 48 }, { wch: 34 }];
    XLSX.utils.book_append_sheet(wb, ws, T('Ключи'));
    var seedEl = document.getElementById('seed');
    XLSX.writeFile(wb, 'fgs_keys_' + ((seedEl && seedEl.value.trim().replace(/\s+/g, '_')) || 'run') + '.xlsx');
    return order.length;
  }
  // перехват клика до обработчика страницы (фаза захвата); при ошибке страница скачивает .txt как раньше
  function hookFab() {
    var fab = document.getElementById('selfab');
    if (!fab || fab.__kp) return;
    fab.__kp = true;
    fab.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!b || b.getAttribute('data-a') !== 'dl' || !window.XLSX) return;
      var sel = (typeof selectedKws !== 'undefined' && selectedKws) ? Array.from(selectedKws) : [];
      if (!sel.length) return;
      try {
        var n = exportSelected(sel);
        e.stopImmediatePropagation();
        if (typeof fabSay === 'function') fabSay(T('Скачано: ') + n);
      } catch (err) { if (window.console) console.warn('[planner.js] fab excel:', err); }
    }, true);
  }

  // ── подключение к странице: обёртки над её функциями, сами функции не меняются ──
  function wrap(name, after) {
    var original = window[name];
    if (typeof original !== 'function' || original.__kp) return false;
    var w = function () {
      var r = original.apply(this, arguments);
      try { after(); } catch (e) { if (window.console) console.warn('[planner.js] ' + name + ':', e); }
      return r;
    };
    w.__kp = true;
    window[name] = w;
    return true;
  }
  function install() {
    wrap('renderClusters', decorate);
    wrap('filterBlocked', decorateBlocked);
    if (typeof window.exportXLSX === 'function' && !window.exportXLSX.__kp) {
      var x = exportWithPlanner(window.exportXLSX);
      x.__kp = true;
      window.exportXLSX = x;
    }
    hookFab();                                  // 0.4
    try { decorate(); decorateBlocked(); } catch (e) { /* таблицы ещё нет */ }
  }
  window.KP_UI = { decorate: decorate, decorateBlocked: decorateBlocked, build: BUILD };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();
})();
