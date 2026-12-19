/* Aneker · comportamiento común a todas las páginas: idioma, tema, menú y suscripción al Blog */
(function () {
  var root = document.documentElement;
  var T = {
    es: { errEmailEmpty: 'Escribe tu email.', errEmail: 'Revisa el email: parece que falta algo (por ejemplo, nombre@empresa.es).', sending: 'Enviando…', newsPh: 'Tu correo de trabajo',
      newsOk: 'Solicitud registrada. Te hemos enviado una confirmación por correo.',
      newsOkNoMail: 'Solicitud registrada. No hemos podido enviarte la confirmación, pero ya consta.',
      newsFail: 'No se ha podido registrar la solicitud. Inténtalo de nuevo o escríbenos a hola@aneker.es.',
      toDark: 'Cambiar a modo oscuro', toLight: 'Cambiar a modo claro' },
    en: { errEmailEmpty: 'Enter your email.', errEmail: 'Check the email address: something seems to be missing (e.g. name@company.com).', sending: 'Sending…', newsPh: 'Your work email',
      newsOk: 'Request registered. We have sent you a confirmation by email.',
      newsOkNoMail: 'Request registered. We could not send the confirmation, but you are on the list.',
      newsFail: 'Your request could not be registered. Try again or write to hola@aneker.es.',
      toDark: 'Switch to dark mode', toLight: 'Switch to light mode' }
  };
  function $(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function id(x) { return document.getElementById(x); }
  function save(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lang() { return root.getAttribute('data-lang') === 'en' ? 'en' : 'es'; }
  function dark() { return root.getAttribute('data-theme') === 'dark'; }
  function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }
  function setErr(input, msg) {
    id(input.getAttribute('aria-describedby').split(' ')[0]).textContent = msg || '';
    if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  }
  window.AK = { $: $, id: id, lang: lang, validEmail: validEmail, setErr: setErr };

  /* ---------- Idioma y tema ---------- */
  var themeBtn = id('themeBtn'), news = id('news'), newsMail = id('n-email');
  function labelTheme() { themeBtn.setAttribute('aria-label', dark() ? T[lang()].toLight : T[lang()].toDark); }
  function setLang(l) {
    root.setAttribute('data-lang', l);
    root.setAttribute('lang', l);
    $('[data-set-lang]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-set-lang') === l ? 'true' : 'false'); });
    $('[data-label-' + l + ']').forEach(function (e) { e.setAttribute('aria-label', e.getAttribute('data-label-' + l)); });
    newsMail.placeholder = T[l].newsPh;
    labelTheme();
    save('ak-lang', l);
    document.dispatchEvent(new Event('ak:lang'));
  }
  $('[data-set-lang]').forEach(function (b) { b.addEventListener('click', function () { setLang(b.getAttribute('data-set-lang')); }); });
  themeBtn.addEventListener('click', function () {
    var next = dark() ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    labelTheme();
    save('ak-theme', next);
  });

  /* ---------- Menú móvil ---------- */
  var bar = id('bar'), menuBtn = id('menuBtn');
  function setMenu(open) {
    bar.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    $('[data-when]', menuBtn).forEach(function (s) { s.hidden = (s.getAttribute('data-when') === 'open') !== open; });
  }
  menuBtn.addEventListener('click', function () { setMenu(!bar.classList.contains('open')); });
  id('menu').addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && bar.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });
  document.addEventListener('click', function (e) { if (bar.classList.contains('open') && !bar.contains(e.target)) setMenu(false); });

  /* ---------- Suscripción al Blog: se registra y se confirma por correo ---------- */
  var newsTime = Date.now(), newsBtn = news.querySelector('button'), newsDone = id('ok-news');
  news.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var t = T[lang()], v = newsMail.value.trim(), ok = validEmail(v);
    newsDone.textContent = '';
    setErr(newsMail, ok ? '' : (v ? t.errEmail : t.errEmailEmpty));
    if (!ok) { newsMail.focus(); return; }
    newsBtn.disabled = true;
    newsDone.textContent = t.sending;
    setTimeout(function () {
      fetch('/api/suscripcion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ email: v, lang: lang(), _gotcha: news.elements._gotcha.value, _timestamp: newsTime })
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok || !d.ok) throw new Error('HTTP ' + r.status); return d; });
      }).then(function (d) {
        newsMail.value = '';
        newsDone.textContent = d.correo === false ? t.newsOkNoMail : t.newsOk;
      }).catch(function () {
        newsDone.textContent = '';
        setErr(newsMail, t.newsFail);
      }).finally(function () { newsBtn.disabled = false; });
    }, Math.max(0, 2200 - (Date.now() - newsTime)));
  });

  id('year').textContent = new Date().getFullYear();
  setLang(lang());
})();
