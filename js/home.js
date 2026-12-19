/* ===== CONFIGURACIÓN: cambia aquí tus datos ===== */
var CONFIG = {
  email: 'hola@aneker.es',
  calendar: '', // Enlace de Calendly. Vacío = el enlace no se muestra.
  formEndpoint: '/api/contact',
  newsEndpoint: '/api/suscripcion'
};
/* ================================================ */

(function () {
  var root = document.documentElement;
  function $(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function id(x) { return document.getElementById(x); }

  var T = {
    es: {
      title: 'Aneker · Consultoría en procesos, gestión documental e IA',
      desc: 'Consultora de procesos, gestión documental e inteligencia artificial. Más de 35 años de experiencia. Otra mirada. Mejores resultados.',
      errName: 'Escribe tu nombre.',
      errEmailEmpty: 'Escribe tu email para que podamos responderte.',
      errEmail: 'Revisa el email: parece que falta algo (por ejemplo, nombre@empresa.es).',
      errMsg: 'Cuéntanos brevemente qué necesitas.',
      consent: 'Para enviar el mensaje, marca la casilla de la política de privacidad.',
      fix: 'Revisa los campos marcados.',
      sending: 'Enviando…',
      ok: 'Gracias, hemos recibido tu mensaje. Te hemos enviado una confirmación por correo.',
      fail: 'No se ha podido enviar el mensaje. Tu texto sigue en el formulario.',
      failMail: 'Enviarlo por email',
      chars: ' caracteres restantes',
      subject: 'Contacto desde aneker.es',
      newsPh: 'Tu correo de trabajo',
      newsOk: 'Solicitud registrada. Te hemos enviado una confirmación por correo.',
      newsOkNoMail: 'Solicitud registrada. No hemos podido enviarte la confirmación, pero ya consta.',
      newsFail: 'No se ha podido registrar la solicitud. Inténtalo de nuevo o escríbenos a hola@aneker.es.',
      toDark: 'Cambiar a modo oscuro',
      toLight: 'Cambiar a modo claro'
    },
    en: {
      title: 'Aneker · Process, document management and AI consulting',
      desc: 'Consultancy in processes, document management and artificial intelligence. More than 35 years of experience. A different view. Better results.',
      errName: 'Enter your name.',
      errEmailEmpty: 'Enter your email so we can reply.',
      errEmail: 'Check the email address: something seems to be missing (e.g. name@company.com).',
      errMsg: 'Tell us briefly what you need.',
      consent: 'To send your message, tick the privacy policy box.',
      fix: 'Please check the highlighted fields.',
      sending: 'Sending…',
      ok: 'Thank you, we have received your message and sent you a confirmation by email.',
      fail: 'Your message could not be sent. Your text is still in the form.',
      failMail: 'Send it by email',
      chars: ' characters left',
      subject: 'Contact from aneker.es',
      newsPh: 'Your work email',
      newsOk: 'Request registered. We have sent you a confirmation by email.',
      newsOkNoMail: 'Request registered. We could not send the confirmation, but you are on the list.',
      newsFail: 'Your request could not be registered. Try again or write to hola@aneker.es.',
      toDark: 'Switch to dark mode',
      toLight: 'Switch to light mode'
    }
  };
  function lang() { return root.getAttribute('data-lang') === 'en' ? 'en' : 'es'; }
  function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }

  /* ---------- Idioma ---------- */
  var select = id('f-topic'), news = id('news'), newsMail = id('n-email');
  function setLang(l) {
    root.setAttribute('data-lang', l);
    root.setAttribute('lang', l);
    document.title = T[l].title;
    document.querySelector('meta[name="description"]').setAttribute('content', T[l].desc);
    $('[data-set-lang]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-set-lang') === l ? 'true' : 'false'); });
    $('[data-label-' + l + ']').forEach(function (e) { e.setAttribute('aria-label', e.getAttribute('data-label-' + l)); });
    // El tema elegido se conserva: cada idioma tiene las opciones en el mismo orden
    var all = Array.prototype.slice.call(select.options);
    var mine = all.filter(function (o) { return o.getAttribute('data-l') === l; });
    var cur = select.selectedOptions[0];
    var pos = cur ? all.filter(function (o) { return o.getAttribute('data-l') === cur.getAttribute('data-l'); }).indexOf(cur) : 0;
    all.forEach(function (o) { o.disabled = mine.indexOf(o) === -1; });
    mine[Math.max(0, pos)].selected = true;
    newsMail.placeholder = T[l].newsPh;
    labelTheme();
    try { localStorage.setItem('ak-lang', l); } catch (e) {}
  }
  $('[data-set-lang]').forEach(function (b) { b.addEventListener('click', function () { setLang(b.getAttribute('data-set-lang')); }); });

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

  /* ---------- Tema (se comparte con el Cuaderno y las páginas legales) ---------- */
  var themeBtn = id('themeBtn');
  function dark() { return root.getAttribute('data-theme') === 'dark'; }
  function labelTheme() { id('themeBtn').setAttribute('aria-label', dark() ? T[lang()].toLight : T[lang()].toDark); }
  themeBtn.addEventListener('click', function () {
    var next = dark() ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    labelTheme();
    try { localStorage.setItem('ak-theme', next); } catch (e) {}
  });

  /* ---------- Preguntas: solo una abierta ---------- */
  var qs = $('.faq h3 button');
  function openQ(q) {
    qs.forEach(function (b) {
      b.setAttribute('aria-expanded', b === q ? 'true' : 'false');
      id(b.getAttribute('aria-controls')).hidden = b !== q;
    });
  }
  qs.forEach(function (b) { b.addEventListener('click', function () { openQ(b.getAttribute('aria-expanded') === 'true' ? null : b); }); });
  openQ(qs[0]);

  /* ---------- Aparición al hacer scroll (Safari y Firefox) ---------- */
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var native = window.CSS && CSS.supports && CSS.supports('animation-timeline: view()');
  if (!reduce && !native && 'IntersectionObserver' in window) {
    root.classList.add('io');
    var watch = function (sel, margin) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
      }, { rootMargin: margin });
      $(sel).forEach(function (e) { io.observe(e); });
    };
    watch('.rv', '0px 0px -8% 0px');
    watch('.ink', '0px 0px -35% 0px');
  }

  /* ---------- Formulario de contacto ---------- */
  if (CONFIG.calendar) { id('lnkCal').href = CONFIG.calendar; id('calItem').hidden = false; }
  $('[data-topic]').forEach(function (a) {
    a.addEventListener('click', function () {
      $('option[data-l="' + lang() + '"]', select)[+a.getAttribute('data-topic')].selected = true;
    });
  });

  var form = id('contactForm'), status = id('formStatus'), counter = id('c-message');
  var submitBtn = form.querySelector('button[type="submit"]');
  var formLoadTime = Date.now(); // Antispam: el servidor rechaza envíos en menos de 3 s
  var F = { name: id('f-name'), email: id('f-email'), message: id('f-message'), consent: id('f-consent') };

  function setStatus(kind, text, extra) {
    status.className = 'status' + (kind ? ' is-' + kind : '');
    status.textContent = text || '';
    if (extra) { status.appendChild(document.createTextNode(' ')); status.appendChild(extra); }
  }
  function setErr(input, msg) {
    id(input.getAttribute('aria-describedby').split(' ')[0]).textContent = msg || '';
    if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  }
  function validate(t) {
    var errs = [], email = F.email.value.trim();
    function check(input, msg) { setErr(input, msg); if (msg) errs.push(input); }
    check(F.name, F.name.value.trim() ? '' : t.errName);
    check(F.email, !email ? t.errEmailEmpty : (validEmail(email) ? '' : t.errEmail));
    check(F.message, F.message.value.trim() ? '' : t.errMsg);
    check(F.consent, F.consent.checked ? '' : t.consent);
    return errs;
  }
  [F.name, F.email, F.message].forEach(function (inp) {
    inp.addEventListener('input', function () { if (inp.getAttribute('aria-invalid') === 'true' && inp.value.trim()) setErr(inp, ''); });
  });
  F.email.addEventListener('blur', function () {
    var v = F.email.value.trim();
    if (v && !validEmail(v)) setErr(F.email, T[lang()].errEmail);
  });
  F.consent.addEventListener('change', function () { if (F.consent.checked) setErr(F.consent, ''); });
  F.message.addEventListener('input', function () {
    var left = 5000 - F.message.value.length;
    counter.hidden = left > 500;
    counter.textContent = left + T[lang()].chars;
  });

  function mailtoLink(t, d, topicLabel) {
    var body = d.name + (d.company ? ' (' + d.company + ')' : '') + '\n' + d.email + (topicLabel ? '\n' + topicLabel : '') + '\n\n' + d.message;
    var a = document.createElement('a');
    a.href = 'mailto:' + CONFIG.email + '?subject=' + encodeURIComponent(t.subject + (topicLabel ? ': ' + topicLabel : '')) + '&body=' + encodeURIComponent(body);
    a.textContent = t.failMail + ' (' + CONFIG.email + ')';
    return a;
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var t = T[lang()], fd = new FormData(form);
    if (fd.get('_gotcha')) return; // Honeypot
    var errs = validate(t);
    if (errs.length) { setStatus('err', t.fix); errs[0].focus(); return; }

    var opt = select.selectedOptions[0];
    var topicLabel = opt && opt.value ? opt.textContent : '';
    var d = {
      name: F.name.value.trim(), email: F.email.value.trim(), company: (fd.get('company') || '').trim(),
      topic: opt ? opt.value : '', message: F.message.value.trim(),
      consent: true, _gotcha: '', _timestamp: formLoadTime
    };
    setStatus('info', t.sending);
    submitBtn.disabled = true;
    // Si se rellena muy rápido (autocompletado), esperamos lo justo para no chocar con el antispam
    setTimeout(function () {
      fetch(CONFIG.formEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(d)
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (data) {
          if (!r.ok || !data.ok) throw new Error(data.error || ('HTTP ' + r.status));
        });
      }).then(function () {
        form.reset();
        setLang(lang());
        counter.hidden = true;
        setStatus('ok', t.ok);
        formLoadTime = Date.now();
      }).catch(function () {
        setStatus('err', t.fail, mailtoLink(t, d, topicLabel));
      }).finally(function () { submitBtn.disabled = false; });
    }, Math.max(0, 3200 - (Date.now() - formLoadTime)));
  });

  /* ---------- Suscripción al Cuaderno: se registra y se confirma por correo ---------- */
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
      fetch(CONFIG.newsEndpoint, {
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
