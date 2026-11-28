/* planner.js — kp_ui 0.1 (Andrew, 2026-11-28): данные планировщика ключевых слов Google в таблице результатов.
   Подключение в index.html одной строкой перед </body>, после основного скрипта:
       <script src="planner.js"></script>
   Что делает (только отображение, запросов к серверу не шлёт, логику страницы не меняет):
     • колонка «частота / мес» заполняется числами; рядом появляются колонки «конкуренция», «ставка верха», «цена клика»;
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
  var BUILD = 'kp_ui 0.1';
  window.KP_UI_BUILD = BUILD;

  function norm(s) { return String(s == null ? '' : s).toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim(); }
  function run() { try { return (typeof filteredData !== 'undefined' && filteredData) ? filteredData : null; } catch (e) { return null; } }
  function clusters() { try { return (typeof lastClusterData !== 'undefined' && lastClusterData) ? lastClusterData : null; } catch (e) { return null; } }
  function num(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function money(v) { return (v == null || isNaN(v)) ? null : Number(v).toFixed(2); }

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
      '#kpBar .kpb{margin-left:0;margin-right:4px}' +
      '@media (min-width:1000px){' +
        '#clusterContent.kp-on .khead,#clusterContent.kp-on .kr{grid-template-columns:40px minmax(0,1fr) 120px 130px 160px 140px!important}' +
        '#clusterContent.kp-on .kpx{display:flex;align-items:center;justify-content:center;height:100%;border-left:1px solid #ECE9E2;' +
          'font-family:var(--mono,monospace);font-size:13.5px;color:#6B7280}' +
        '#clusterContent.kp-on .khead .kpx{font-family:inherit;font-size:10.5px;color:#9CA3AF;white-space:nowrap}' +
      '}' +
      '#clusterContent.kp-on .kr .fr.has{color:#111827}';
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
    b.textContent = kind === 'both' ? 'парсер + Google' : 'Google';
    b.title = kind === 'both' ? 'Ключ найден и парсером, и планировщиком Google' : 'Ключ пришёл из планировщика Google';
    return b;
  }
  function setBadge(cell, kind) {
    if (!cell) return;
    var old = cell.querySelector('.kpb');
    if (old) old.remove();
    if (kind) cell.appendChild(badge(kind));
  }
  var COMP = { LOW: 'низкая', MEDIUM: 'средняя', HIGH: 'высокая' };
  var MONTHS = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  function seasonTitle(m) {
    if (!m) return 'Google не дал данных по этому ключу';
    var t = [];
    if (m.monthly && m.monthly.length) {
      t.push('По месяцам: ' + m.monthly.map(function (x) { return MONTHS[x[1] - 1] + ' ' + String(x[0]).slice(2) + ' — ' + num(x[2]); }).join(', '));
    }
    if (m.merged_with && m.merged_with.length) t.push('Google считает тем же ключом: ' + m.merged_with.join(', '));
    return t.join('\n') || 'Среднее число запросов в месяц за 12 месяцев';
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
    if (!P || !P.metrics) {                     // данных планировщика нет — страница как до модуля
      host.classList.remove('kp-on');
      if (bar) bar.remove();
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
      var bid = (lo != null && hi != null) ? lo + '–' + hi : (hi != null ? 'до ' + hi : (lo != null ? 'от ' + lo : '—'));
      var cpc = m ? money(m.cpc) : null;
      row.appendChild(cell(ci, 'Индекс конкуренции Google Ads: 0 — нет рекламодателей, 100 — максимум'));
      row.appendChild(cell(bid, 'Ставка для показа вверху страницы: нижняя и верхняя граница' + (cur ? ', ' + cur : '')));
      row.appendChild(cell(cpc != null ? cpc : '—', 'Средняя цена клика по данным Google Ads' + (cur ? ', ' + cur : '')));
      setBadge(row.querySelector('.k'), origin(ix.s[key]));
    }
    var heads = host.querySelectorAll('.khead');
    for (i = 0; i < heads.length; i++) {
      if (heads[i].querySelector('.kpx')) continue;
      var third = heads[i].children[2];
      if (third) third.title = 'Среднее число запросов в месяц по данным Google Ads';
      heads[i].appendChild(cell('конкуренция'));
      heads[i].appendChild(cell('ставка верха' + (cur ? ', ' + cur : '')));
      heads[i].appendChild(cell('цена клика' + (cur ? ', ' + cur : '')));
    }
    summary(host, d, P);
  }

  // ── строка-сводка над таблицей ──
  function summary(host, d, P) {
    var bar = document.getElementById('kpBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'kpBar';
      host.parentNode.insertBefore(bar, host);
    }
    var by = P.by_source || {}, pl = by.planner || {}, both = by.both || {};
    var parts = [];
    if (P.ideas_error) {
      parts.push('Планировщик Google сейчас не ответил — в результате только ключи парсера.');
    } else {
      parts.push('<span class="kpb">Google</span> планировщик добавил <b>' + (pl.valid || 0) + '</b> ' + plural(pl.valid || 0, 'ключ', 'ключа', 'ключей') +
                 ', которых не нашёл парсер');
      if (both.valid) parts.push('<span class="kpb both">парсер + Google</span> совпало <b>' + both.valid + '</b>');
    }
    if (P.metrics_error) parts.push('частота и ставки сейчас недоступны');
    else parts.push('частота, конкуренция и ставки — данные Google Ads' + (P.currency ? ', ' + P.currency : ''));
    bar.innerHTML = parts.join(' · ');
  }
  function plural(n, one, few, many) {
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
      if (!P || !P.metrics || !window.XLSX) return original.apply(this, arguments);
      try {
        var ix = indexes(d), cur = P.currency ? ', ' + P.currency : '';
        var rows = [['Ключ', 'Кластер', 'Частота / мес', 'Конкуренция (0–100)', 'Ставка верха от' + cur, 'Ставка верха до' + cur, 'Цена клика' + cur, 'Источник']];
        var inCl = {}, lc = clusters(), cl = (lc && lc.clusters) || {};
        Object.keys(cl).forEach(function (n) { (cl[n] || []).forEach(function (k) { inCl[k] = n === 'UNASSIGNED' ? 'Без кластера' : n; }); });
        (d.keywords || []).forEach(function (k) {
          var text = typeof k === 'string' ? k : (k && (k.query || k.keyword)) || '';
          var m = ix.m[norm(text)] || {}, o = origin(ix.s[norm(text)]);
          rows.push([text, inCl[text] || '',
            m.volume != null ? m.volume : '', m.competition_index != null ? m.competition_index : '',
            m.bid_low != null ? m.bid_low : '', m.bid_high != null ? m.bid_high : '', m.cpc != null ? m.cpc : '',
            o === 'planner' ? 'Google' : (o === 'both' ? 'парсер + Google' : 'парсер')]);
        });
        var wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(rows);
        ws['!cols'] = [{ wch: 48 }, { wch: 34 }, { wch: 14 }, { wch: 20 }, { wch: 18 }, { wch: 18 }, { wch: 16 }, { wch: 18 }];
        XLSX.utils.book_append_sheet(wb, ws, 'Ключи');
        var seedEl = document.getElementById('seed');
        XLSX.writeFile(wb, 'fgs_' + ((seedEl && seedEl.value.trim().replace(/\s+/g, '_')) || 'run') + '.xlsx');
      } catch (e) {
        if (window.console) console.warn('[planner.js] excel:', e);
        return original.apply(this, arguments);
      }
    };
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
    try { decorate(); decorateBlocked(); } catch (e) { /* таблицы ещё нет */ }
  }
  window.KP_UI = { decorate: decorate, decorateBlocked: decorateBlocked, build: BUILD };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();
})();
