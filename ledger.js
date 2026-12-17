/* ledger.js — ledger_ui 0.2 (2026-12-17: строки через T() — английский интерфейс, i18n.js); ledger_ui 0.1 (Andrew, 2026-11-29): вкладка «Платежи» в кабинете — выписка как в банке.
Дополнение к приложению, подключается ОДНОЙ строкой в конце index.html, перед </body> (после pay.js):
<script src="ledger.js"></script>
Откат = убрать эту строку. Сам index.html и сервер не меняются (данные — уже существующий GET /cabinet/ledger, cabinet.py cab_0.3).

Что показывает: по дням, новые сверху. Пополнения — каждое отдельной строкой («Пополнение картой +$2.50»).
Списания — одной строкой на сид за день, без деталей по операциям («ремонт пылесосов −$0.20»): все операции
этого сида за день (парсинг, фильтры, кластеры, минуса, интенты, портрет…) суммируются.
Опирается на то, что уже есть в приложении: API, apiMode, getKey, _rawFetch, esc, moneyFmt, CAB, блоки #cabTabs / #cabBox. */
(function () {
// var BUILD = 'ledger_ui 0.1';
var BUILD = 'ledger_ui 0.2';
var T = window.T || function (s) { return s; }, TS = window.TS || T, UI_LOCALE = window.UI_LOCALE || 'ru-RU';   // i18n 0.1: нет i18n.js — язык русский
var TAB = 'payments';

function h(s) { return (typeof esc === 'function') ? esc(s) : String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function money(v) { return (typeof moneyFmt === 'function') ? moneyFmt(v, 2) : ((v < 0 ? '−' : '') + '$' + Math.abs(v).toFixed(2)); }
function signed(v) { return (v >= 0 ? '+' : '−') + money(Math.abs(v)); }
function dayKey(ts) { var d = new Date(ts * 1000); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function dayTitle(ts) {
  var d = new Date(ts * 1000), t = new Date(), y = new Date(); y.setDate(t.getDate() - 1);
  var s = d.toLocaleDateString(UI_LOCALE, {day: 'numeric', month: 'long', year: 'numeric'});
  if (dayKey(ts) === dayKey(t.getTime() / 1000)) return T('Сегодня, ') + s;
  if (dayKey(ts) === dayKey(y.getTime() / 1000)) return T('Вчера, ') + s;
  return s;
}
function hm(ts) { return new Date(ts * 1000).toLocaleTimeString(UI_LOCALE, {hour: '2-digit', minute: '2-digit'}); }

async function getLedger() {
  var r;
  try { r = await (window._rawFetch || window.fetch.bind(window))(API[apiMode] + '/cabinet/ledger?limit=3000', {headers: {'Authorization': 'Bearer ' + getKey()}}); }
  catch (e) { throw {error: T('Сервер не отвечает. Подождите минуту и повторите.')}; }
  var d = {};
  try { d = await r.json(); } catch (e) {}
  if (!r.ok) throw {error: TS(d.error) || ('HTTP ' + r.status)};
  return d;
}

// строки выписки → дни; списания одного сида за день склеиваются в одну строку
function group(rows) {
  var days = [], byDay = {};
  rows.forEach(function (r) {
    var k = dayKey(r.ts), D = byDay[k];
    if (!D) { D = byDay[k] = {ts: r.ts, items: [], bySeed: {}}; days.push(D); }
    if (r.kind === 'credit' || r.amount >= 0) {
      D.items.push({ts: r.ts, title: TS(r.title) || T('Зачисление'), amount: r.amount, credit: r.amount >= 0});
      return;
    }
    var name = (r.seed || '').trim() || TS(r.title) || T('Операция'), sk = name.toLowerCase();
    var it = D.bySeed[sk];
    if (!it) { it = D.bySeed[sk] = {ts: r.ts, title: name, amount: 0, credit: false}; D.items.push(it); }
    it.amount += r.amount;
    if (r.ts > it.ts) it.ts = r.ts; // время строки — последняя операция по сиду за день
  });
  days.forEach(function (D) { D.items.sort(function (a, b) { return b.ts - a.ts; }); });
  return days;
}

function css() {
  if (document.getElementById('ledgerCss')) return;
  var s = document.createElement('style');
  s.id = 'ledgerCss';
  s.textContent =
    '.cab .lg-day{display:flex;justify-content:space-between;padding:14px 22px 8px;font-size:12.5px;font-weight:600;color:#8A8A86;text-transform:none;border-top:1px solid #EEEDEA}' +
    '.cab .lg-day:first-child{border-top:0}' +
    '.cab .lg-row{display:flex;align-items:center;gap:14px;padding:9px 22px;font-size:14px;color:#1F2937}' +
    '.cab .lg-row .t{width:44px;flex:none;color:#8A8A86;font-variant-numeric:tabular-nums;font-size:13px}' +
    '.cab .lg-row .n{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.cab .lg-row .a{flex:none;font-variant-numeric:tabular-nums;font-weight:600}' +
    '.cab .lg-row .a.plus{color:#15803D}' +
    '.cab .lg-head{display:flex;justify-content:space-between;align-items:baseline;padding:18px 22px 6px}' +
    '.cab .lg-head h3{margin:0;font-size:16px;font-weight:600;color:#1F2937}' +
    '.cab .lg-head span{font-size:13px;color:#8A8A86}';
  document.head.appendChild(s);
}

async function show() {
  var box = document.getElementById('cabBox');
  if (!box) return;
  document.querySelectorAll('#cabTabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.t === TAB); });
  css();
  box.innerHTML = T('<div class="card narrow"><div class="empty">Загрузка…</div></div>');
  var d;
  try { d = await getLedger(); }
  catch (e) { box.innerHTML = '<div class="card narrow"><div class="empty">' + h(e.error || T('Не получилось загрузить')) + '</div></div>'; return; }
  if (!isOn()) return; // пока грузили, человек ушёл на другую вкладку
  var rows = d.rows || [];
  var head = T('<div class="lg-head"><h3>Платежи</h3>') + (d.balance ? T('<span>На балансе ') + money(d.balance.balance) + '</span>' : '') + '</div>';
  if (!rows.length) { box.innerHTML = '<div class="card narrow">' + head + T('<div class="empty">Платежей пока нет.</div></div>'); return; }
  var html = '';
  group(rows).forEach(function (D) {
    html += '<div class="lg-day"><span>' + h(dayTitle(D.ts)) + '</span></div>';
    D.items.forEach(function (it) {
      html += '<div class="lg-row"><span class="t">' + h(hm(it.ts)) + '</span><span class="n" title="' + h(it.title) + '">' + h(it.title) + '</span>' +
        '<span class="a' + (it.credit ? ' plus' : '') + '">' + signed(Math.round(it.amount * 100) / 100) + '</span></div>';
    });
  });
  box.innerHTML = '<div class="card narrow">' + head + html + '<div style="height:12px"></div></div>';
}

function isOn() { var b = document.querySelector('#cabTabs button[data-t="' + TAB + '"]'); return !!(b && b.classList.contains('on')); }

function start() {
  var tabs = document.getElementById('cabTabs');
  if (!tabs || !document.getElementById('cabBox') || tabs.querySelector('[data-t="' + TAB + '"]')) return;
  var b = document.createElement('button');
  b.dataset.t = TAB;
  b.textContent = T('Платежи');
  var bal = tabs.querySelector('[data-t="balance"]');
  if (bal && bal.nextSibling) tabs.insertBefore(b, bal.nextSibling); else tabs.appendChild(b);
  b.onclick = show;
  window.LEDGER_UI = {build: BUILD, show: show};
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
