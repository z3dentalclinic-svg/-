/* pay.js — pay_ui 0.3 (2026-12-17: строки через T() — английский интерфейс, i18n.js); pay_ui 0.2 (Andrew, 2026-11-24; 0.2 от 2026-11-27 — произвольная сумма пополнения): пополнение баланса картой через Paddle и кнопка «Удалить аккаунт».
   Дополнение к приложению (app v2.1 / v2.2), подключается ОДНОЙ строкой в самом конце index.html, перед </body>:
       <script src="pay.js"></script>
   Откат = убрать эту строку. Сам index.html не меняется.

   Что делает:
   • «Пополнить» в кабинете: если на сервере оплата включена (pay_0.1, переменные PADDLE_* в Render) — окно с суммами
     и оплата картой в окне Paddle; деньги зачисляет сервер по уведомлению Paddle, страница только ждёт и показывает
     новый баланс. Если оплата выключена — работает прежняя заявка владельцу.
   • Кабинет → «Профиль»: блок «Удалить аккаунт». Подтверждение — ввести слово УДАЛИТЬ. Сервер закрывает вход,
     возвращает неиспользованные внесённые деньги и стирает все данные.
   Опирается на то, что уже есть в приложении: API, apiMode, getKey, setKey, _rawFetch, esc, CAB.topup, CAB.load,
   окно #cmodal / #cmbg, блок #cabBox, вкладки #cabTabs. */
(function () {
  var T = window.T || function (s) { return s; }, TS = window.TS || T, UI_LANG = window.UI_LANG || 'ru';   // i18n 0.1: нет i18n.js — язык русский
  // var BUILD = 'pay_ui 0.2';
  var BUILD = 'pay_ui 0.3';   // 0.2: произвольная сумма пополнения (2026-11-27)
  var WORD = T('УДАЛИТЬ');
  var cfg = null, cfgAt = 0, paddleLoading = null, waitingRef = null;
  var oldTopup = window.CAB && CAB.topup;

  function h(s) { return (typeof esc === 'function') ? esc(s) : String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function usd(v) { return '$' + (Math.round(v * 100) / 100).toFixed(2).replace(/\.00$/, ''); }

  async function call(method, path, body) {
    var opt = { method: method, headers: { 'Authorization': 'Bearer ' + getKey() } };
    if (body !== undefined) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
    var r;
    try { r = await (window._rawFetch || window.fetch.bind(window))(API[apiMode] + path, opt); }
    catch (e) { throw { status: 0, error: T('Сервер не отвечает. Подождите минуту и повторите.') }; }
    var d = {};
    try { d = await r.json(); } catch (e) {}
    if (!r.ok) throw { status: r.status, code: d.code, error: TS(d.error) || ('HTTP ' + r.status) };
    return d;
  }

  async function config(force) {
    if (cfg && !force && Date.now() - cfgAt < 5 * 60 * 1000) return cfg;
    try { cfg = await call('GET', '/cabinet/pay/config'); cfgAt = Date.now(); }
    catch (e) { cfg = { enabled: false, can_delete: false, off: true }; }   // старый сервер без pay_0.1 — всё по-старому
    return cfg;
  }

  // ─── окно (то же #cmodal, что у кабинета) ───
  function show(html) {
    var m = document.getElementById('cmodal');
    m.innerHTML = html;
    document.getElementById('cmbg').classList.add('on');
    return m;
  }
  function hide() { document.getElementById('cmbg').classList.remove('on'); }
  function errBox(text) {
    var e = document.getElementById('payErr');
    if (e) e.innerHTML = text ? '<div style="margin:12px 0 0;background:#FEF2F2;color:#B91C1C;padding:10px 12px;border-radius:8px;font-size:13px">' + h(text) + '</div>' : '';
  }

  // ─── Paddle.js: грузится только когда человек нажал «Пополнить» ───
  function loadPaddle() {
    if (paddleLoading) return paddleLoading;
    paddleLoading = new Promise(function (ok, fail) {
      var s = document.createElement('script');
      s.src = 'https://cdn.paddle.com/paddle/v2/paddle.js';
      s.onload = function () {
        try {
          if (cfg.sandbox) Paddle.Environment.set('sandbox');
          Paddle.Initialize({ token: cfg.client_token, eventCallback: onPaddleEvent });
          ok();
        } catch (e) { paddleLoading = null; fail({ error: T('Окно оплаты не запустилось. Обновите страницу и повторите.') }); }
      };
      s.onerror = function () { paddleLoading = null; fail({ error: T('Окно оплаты не загрузилось. Проверьте интернет или блокировщик рекламы.') }); };
      document.head.appendChild(s);
    });
    return paddleLoading;
  }

  function onPaddleEvent(ev) {
    if (ev && ev.name === 'checkout.completed' && waitingRef) waitPaid(waitingRef);
  }

  async function waitPaid(ref) {
    waitingRef = null;
    try { Paddle.Checkout.close(); } catch (e) {}
    show(T('<h3>Оплата прошла</h3><p id="payWait">Зачисляем на баланс — обычно несколько секунд…</p><div id="payErr"></div>') +
         T('<div class="ft"><button class="pbtn sm" id="payDone" disabled>Готово</button></div>'));
    var done = document.getElementById('payDone');
    done.onclick = hide;
    for (var i = 0; i < 45; i++) {                                 // до полутора минут
      await new Promise(function (r) { setTimeout(r, 2000); });
      var st;
      try { st = await call('GET', '/cabinet/pay/status?ref=' + encodeURIComponent(ref)); } catch (e) { continue; }
      if (st.status === 'paid') {
        var w = document.getElementById('payWait');
        if (w) w.textContent = T('Зачислено ') + usd(st.amount) + T('. На балансе ') + usd(st.balance.balance) + '.';
        done.disabled = false;
        try { CAB.load(); } catch (e) {}
        try { if (typeof accRefresh === 'function') accRefresh(); } catch (e) {}
        return;
      }
    }
    var w2 = document.getElementById('payWait');
    if (w2) w2.textContent = T('Оплата принята, но зачисление задерживается. Деньги не потеряются: баланс обновится сам, обычно в течение нескольких минут. Если этого не произошло — напишите нам.');
    done.disabled = false;
  }

  /* pay_ui 0.1 (точка отката): четыре фиксированные суммы кнопками, количество всегда 1
  //   async function topup() {
  //     var c = await config(true);
  //     if (!c.enabled) { if (oldTopup) oldTopup(); return; }           // оплата не подключена — прежняя заявка владельцу
  //     var btns = c.packs.map(function (a) {
  //       return '<button class="pbtn" data-a="' + a + '" style="min-width:86px">' + usd(a) + '</button>';
  //     }).join('');
  //     var m = show('<h3>Пополнить баланс</h3><p>Выберите сумму. Оплата картой — в защищённом окне Paddle.</p>' +
  //       '<div id="payPacks" style="display:flex;gap:10px;flex-wrap:wrap;margin:16px 0 4px">' + btns + '</div>' +
  //       '<p style="font-size:12.5px;color:#8A8A86;line-height:1.45;margin-top:12px">К сумме может добавиться налог вашей страны — итог покажет окно оплаты. ' +
  //       'Неиспользованный остаток внесённых денег возвращается по запросу в течение ' + c.refund_days + ' дней.' +
  //       (c.sandbox ? ' <b style="color:#B45309">Тестовый режим: деньги не списываются.</b>' : '') + '</p>' +
  //       '<div id="payErr"></div><div class="ft"><button class="chip" id="payCancel">Отмена</button></div>');
  //     document.getElementById('payCancel').onclick = hide;
  //     m.querySelectorAll('#payPacks button').forEach(function (b) {
  //       b.onclick = async function () {
  //         errBox('');
  //         m.querySelectorAll('#payPacks button').forEach(function (x) { x.disabled = true; });
  //         try {
  //           var s = await call('POST', '/cabinet/pay/start', { amount: parseFloat(b.dataset.a) });
  //           await loadPaddle();
  //           waitingRef = s.ref;
  //           hide();
  //           var o = { items: [{ priceId: s.price_id, quantity: 1 }], customData: { ref: s.ref }, settings: { displayMode: 'overlay', locale: 'ru' } };
  //           if (s.email) o.customer = { email: s.email };
  //           Paddle.Checkout.open(o);
  //         } catch (e) {
  //           m.querySelectorAll('#payPacks button').forEach(function (x) { x.disabled = false; });
  //           errBox(e.error || 'Не получилось открыть оплату');
  //         }
  //       };
  //     });
  //   }
  */
  // pay_ui 0.2: сумма произвольная, от c.min до c.max с шагом c.step; быстрые кнопки подставляют сумму в поле
  async function topup() {
    var c = await config(true);
    if (!c.enabled) { if (oldTopup) oldTopup(); return; }           // оплата не подключена — прежняя заявка владельцу
    var quick = (c.packs || []).map(function (a) {
      return '<button class="chip" data-a="' + a + '">' + usd(a) + '</button>';
    }).join('');
    var m = show(T('<h3>Пополнить баланс</h3><p>Сумма от ') + usd(c.min) + T(' до ') + usd(c.max) + T(' за одно пополнение. Оплата картой — в защищённом окне Paddle.</p>') +
      T('<label style="margin-top:14px">Сумма, $</label>') +
      '<input id="payAmt" type="number" inputmode="decimal" min="' + c.min + '" max="' + c.max + '" step="' + c.step + '" value="' + (c.packs && c.packs.length > 1 ? c.packs[1] : c.min) + '">' +
      '<div id="payPacks" style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 4px">' + quick + '</div>' +
      T('<p style="font-size:12.5px;color:#8A8A86;line-height:1.45;margin-top:12px">К сумме может добавиться налог вашей страны — итог покажет окно оплаты. ') +
      T('Неиспользованный остаток внесённых денег возвращается по запросу в течение ') + c.refund_days + T(' дней.') +
      (c.sandbox ? T(' <b style="color:#B45309">Тестовый режим: деньги не списываются.</b>') : '') + '</p>' +
      T('<div id="payErr"></div><div class="ft"><button class="chip" id="payCancel">Отмена</button><button class="pbtn sm" id="payGo">Оплатить</button></div>'));
    var inp = document.getElementById('payAmt'), go = document.getElementById('payGo');
    document.getElementById('payCancel').onclick = hide;
    m.querySelectorAll('#payPacks button').forEach(function (b) { b.onclick = function () { inp.value = b.dataset.a; errBox(''); inp.focus(); }; });
    function amount() {                                             // → сумма или null; запятая вместо точки принимается
      var v = parseFloat(String(inp.value).replace(',', '.'));
      if (!isFinite(v)) return null;
      v = Math.round(v * 100) / 100;
      var q = Math.round(v / c.step);
      if (v < c.min || v > c.max || Math.abs(q * c.step - v) > 0.004) return null;
      return v;
    }
    go.onclick = async function () {
      errBox('');
      var v = amount();
      if (v === null) { errBox(T('Введите сумму от ') + usd(c.min) + T(' до ') + usd(c.max) + T(', с шагом ') + usd(c.step) + '.'); return; }
      go.disabled = true;
      try {
        var s = await call('POST', '/cabinet/pay/start', { amount: v });
        await loadPaddle();
        waitingRef = s.ref;
        hide();
        var o = { items: [{ priceId: s.price_id, quantity: s.quantity || 1 }], customData: { ref: s.ref }, settings: { displayMode: 'overlay', locale: UI_LANG } };   // до 0.3: locale: 'ru'
        if (s.email) o.customer = { email: s.email };
        Paddle.Checkout.open(o);
      } catch (e) { go.disabled = false; errBox(e.error || T('Не получилось открыть оплату')); }
    };
    inp.onkeydown = function (e) { if (e.key === 'Enter') go.click(); };
    inp.focus(); inp.select();
  }

  // ─── удаление аккаунта ───
  async function askDelete() {
    var paid = 0, bonus = 0;
    try { var ov = await call('GET', '/cabinet/overview'); bonus = (ov.balance || {}).bonus_left || 0; } catch (e) {}
    var c = await config(true);
    paid = c.refundable || 0;                                      // сервер считает сам: только то, что внесено картой и не потрачено
    var money = paid >= 0.01
      ? T('<li>Неиспользованные внесённые деньги — <b>') + usd(paid) + T('</b> — вернутся на карту, с которой вы платили, в течение ') + c.refund_days + T(' дней.</li>')
      : '';
    var gift = bonus >= 0.01 ? T('<li>Стартовый бонус (') + usd(bonus) + T(') сгорит и при повторной регистрации не выдаётся.</li>') : '';
    show(T('<h3>Удалить аккаунт навсегда?</h3>') +
      '<ul style="margin:10px 0 0 18px;padding:0;font-size:13.5px;line-height:1.55;color:#374151">' +
      T('<li>Сотрутся все поиски и их результаты, проекты, отзывы, настройки и сам аккаунт.</li>') +
      T('<li>Восстановить ничего будет нельзя — корзины нет.</li>') + money + gift + '</ul>' +
      T('<label style="margin-top:16px">Чтобы подтвердить, введите слово ') + WORD + '</label>' +
      '<input id="payWord" type="text" autocomplete="off" spellcheck="false">' +
      T('<div id="payErr"></div><div class="ft"><button class="chip" id="payCancel">Отмена</button>') +
      T('<button class="pbtn sm" id="payDel" disabled style="background:#B91C1C">Удалить навсегда</button></div>'));
    var inp = document.getElementById('payWord'), del = document.getElementById('payDel');
    document.getElementById('payCancel').onclick = hide;
    inp.oninput = function () { del.disabled = inp.value.trim().toUpperCase() !== WORD; del.style.opacity = del.disabled ? '.45' : '1'; };
    inp.oninput(); inp.focus();
    del.onclick = async function () {
      del.disabled = true; errBox('');
      try {
        var r = await call('POST', '/cabinet/account/delete', { confirm: 'DELETE' });
        try { setKey(''); } catch (e) {}
        try { if (window.google && google.accounts && google.accounts.id) google.accounts.id.disableAutoSelect(); } catch (e) {}
        var m = show(T('<h3>Аккаунт удалён</h3><p>Все ваши данные стёрты.') +
          (r.refund >= 0.01 ? T(' Возврат ') + usd(r.refund) + T(' оформлен — деньги придут на карту в течение ') + r.refund_days + T(' дней.') : '') +
          T('</p><div class="ft"><button class="pbtn sm" id="payBye">Закрыть</button></div>'));
        m.querySelector('#payBye').onclick = function () { location.reload(); };
        document.getElementById('cmbg').onclick = function () { location.reload(); };
      } catch (e) { del.disabled = false; errBox(e.error || T('Не получилось удалить')); }
    };
  }

  // блок «Удалить аккаунт» дорисовывается во вкладке «Профиль» каждый раз, когда кабинет её перерисовал
  async function decorateProfile() {
    var box = document.getElementById('cabBox');
    var on = document.querySelector('#cabTabs button.on');
    if (!box || !on || on.dataset.t !== 'profile' || box.querySelector('#payDelZone') || !box.querySelector('.kv')) return;
    var c = await config();
    if (!c.can_delete) return;
    on = document.querySelector('#cabTabs button.on');
    if (!on || on.dataset.t !== 'profile' || box.querySelector('#payDelZone')) return;   // пока ждали ответ, вкладку сменили
    var z = document.createElement('div');
    z.id = 'payDelZone'; z.className = 'card narrow'; z.style.marginTop = '16px';
    z.innerHTML = T('<div class="cb2"><div style="font-weight:600;font-size:14px;color:#1F2937">Удаление аккаунта</div>') +
      T('<p class="hint" style="margin:6px 0 14px">Аккаунт и все данные стираются навсегда. Неиспользованные внесённые деньги возвращаются на карту.</p>') +
      T('<button class="chip dng" id="payDelBtn" style="border-color:#FCA5A5;color:#B91C1C">Удалить аккаунт</button></div>');
    box.appendChild(z);
    z.querySelector('#payDelBtn').onclick = askDelete;
  }

  function start() {
    if (!window.CAB || !document.getElementById('cabBox')) return;
    CAB.topup = topup;
    new MutationObserver(function () { decorateProfile(); }).observe(document.getElementById('cabBox'), { childList: true });
    window.PAY_UI = { build: BUILD, topup: topup, askDelete: askDelete, config: config };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
