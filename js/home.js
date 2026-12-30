/* ===== CONFIGURACIÓN: cambia aquí tus datos ===== */
var CONFIG = {
  email: 'hola@aneker.es',
  calendar: '', // Enlace de Calendly. Vacío = el enlace no se muestra.
  formEndpoint: '/api/contact'
};
/* ================================================ */

(function () {
  var root = document.documentElement;
  var $ = AK.$, id = AK.id, lang = AK.lang, validEmail = AK.validEmail, setErr = AK.setErr; // de site.js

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
      subject: 'Contacto desde aneker.es'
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
      subject: 'Contact from aneker.es'
    }
  };

  /* ---------- Textos que no son HTML: título, descripción y temas del formulario ---------- */
  var select = id('f-topic');
  function syncLang() {
    var l = lang();
    document.title = T[l].title;
    document.querySelector('meta[name="description"]').setAttribute('content', T[l].desc);
    // El tema elegido se conserva: cada idioma tiene las opciones en el mismo orden
    var all = Array.prototype.slice.call(select.options);
    var mine = all.filter(function (o) { return o.getAttribute('data-l') === l; });
    var cur = select.selectedOptions[0];
    var pos = cur ? all.filter(function (o) { return o.getAttribute('data-l') === cur.getAttribute('data-l'); }).indexOf(cur) : 0;
    all.forEach(function (o) { o.disabled = mine.indexOf(o) === -1; });
    mine[Math.max(0, pos)].selected = true;
  }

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
        syncLang();
        counter.hidden = true;
        setStatus('ok', t.ok);
        formLoadTime = Date.now();
      }).catch(function () {
        setStatus('err', t.fail, mailtoLink(t, d, topicLabel));
      }).finally(function () { submitBtn.disabled = false; });
    }, Math.max(0, 3200 - (Date.now() - formLoadTime)));
  });

  document.addEventListener('ak:lang', syncLang);
  syncLang();
})();


/* Hero: la gráfica sigue viva mientras la página está abierta
   (onda suave continua + las barras reaccionan al ratón o al dedo). */
(function () {
  var bars = document.querySelector('.hero .bars');
  var chart = bars && bars.closest('.hero'); // zona que escucha al ratón: todo el hero
  if (!bars || !chart || !window.requestAnimationFrame) return;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var items = [].slice.call(bars.children), n = items.length;
  var base = items.map(function (el) { return parseFloat(el.style.getPropertyValue('--h')) || 1; });
  var target = null, pos = null, raf = 0, ready = false, onScreen = true;

  function reset() {
    items.forEach(function (el) { el.style.transform = ''; el.classList.remove('hot'); });
  }
  function frame(t) {
    raf = 0;
    if (!ready || calm.matches || !onScreen || document.hidden) return;
    // el puntero se mueve con suavidad hacia donde está el ratón
    if (target === null) pos = null;
    else pos = pos === null ? target : pos + (target - pos) * 0.18;
    var hot = pos === null ? -1 : Math.round(pos);
    for (var i = 0; i < n; i++) {
      var w = Math.sin(t / 850 - i * 0.24) * 0.5 + 0.5;           // onda 0..1
      var h = base[i] * (0.95 + 0.1 * w) + 1.6 * w;                 // respiración
      if (pos !== null) { var d = i - pos; h += 24 * Math.exp(-d * d / 20); } // colina bajo el ratón
      if (h > 100) h = 100;
      items[i].style.transform = 'scaleY(' + (h / base[i]).toFixed(3) + ')';
      if ((i === hot) !== items[i].classList.contains('hot')) items[i].classList.toggle('hot');
    }
    raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && ready && !calm.matches) raf = requestAnimationFrame(frame); }
  function point(e) {
    var r = bars.getBoundingClientRect();
    var x = (e.clientX - r.left) / r.width;
    target = x < 0 || x > 1 ? null : x * (n - 1);
    kick();
  }
  chart.addEventListener('pointermove', point);
  chart.addEventListener('pointerdown', point);
  chart.addEventListener('pointerleave', function () { target = null; });
  document.addEventListener('visibilitychange', kick);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { onScreen = en[0].isIntersecting; kick(); }).observe(bars);
  }
  var onCalm = function () { if (calm.matches) reset(); else kick(); };
  if (calm.addEventListener) calm.addEventListener('change', onCalm); else if (calm.addListener) calm.addListener(onCalm);
  // empieza cuando termina el crecimiento inicial de las barras
  setTimeout(function () { bars.classList.add('live'); ready = true; kick(); }, calm.matches ? 0 : 3300);
})();


/* Carrusel de ejemplos (Mebuki / Nagare): pestañas, deslizar con el dedo
   y paso automático cada 8 s, que se para al pasar el ratón o al tocarlo. */
(function () {
  var track = document.getElementById('demoTrack');
  if (!track) return;
  var slides = [].slice.call(track.querySelectorAll('.slide'));
  var tabs = [].slice.call(document.querySelectorAll('.demo-tab'));
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var cur = 0, timer = 0, held = false;
  function mark(i) { cur = i; tabs.forEach(function (t, k) { t.setAttribute('aria-pressed', k === i ? 'true' : 'false'); }); }
  function go(i) { i = (i + slides.length) % slides.length; track.scrollTo({ left: slides[i].offsetLeft - slides[0].offsetLeft, behavior: calm.matches ? 'auto' : 'smooth' }); mark(i); }
  tabs.forEach(function (t) { t.addEventListener('click', function () { held = true; stop(); go(+t.getAttribute('data-go')); }); });
  track.addEventListener('scroll', function () {
    var i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    if (i !== cur && slides[i]) mark(i);
  }, { passive: true });
  track.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
  });
  function stop() { clearInterval(timer); timer = 0; }
  function start() { if (!timer && !held && !calm.matches && !document.hidden) timer = setInterval(function () { go(cur + 1); }, 8000); }
  var box = track.closest('.demo');
  box.addEventListener('pointerenter', stop); box.addEventListener('pointerleave', start);
  box.addEventListener('focusin', stop); box.addEventListener('focusout', start);
  track.addEventListener('touchstart', function () { held = true; stop(); }, { passive: true });
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
  start();
})();
