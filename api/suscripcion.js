// POST /api/suscripcion: formulario «Recibe los artículos del Cuaderno» del pie.
// Sigue el mismo recorrido que una solicitud de demo de Nagare:
// 1) valida y filtra bots; 2) registra la solicitud; 3) avisa a Aneker y confirma al solicitante.
//
// Variables: las SMTP_* y MAIL_TO del formulario de contacto. Para guardar además en base de
// datos: SUPABASE_URL y SUPABASE_SERVICE_KEY (tabla en supabase/20261219_aneker_suscripciones.sql).
// Sin ellas, el registro es el aviso que llega a MAIL_TO.
const nodemailer = require('nodemailer');

const EMAIL_RE = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/;
const VENTANA_MS = 10 * 60 * 1000;
const MAX_POR_IP = 5;
const porIp = new Map();

function demasiadas(ip) {
  const ahora = Date.now();
  const recientes = (porIp.get(ip) || []).filter(t => ahora - t < VENTANA_MS);
  recientes.push(ahora);
  porIp.set(ip, recientes);
  return recientes.length > MAX_POR_IP;
}

const escapar = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Devuelve 'nueva', 'repetida' o 'sin-configurar'. Lanza si la base de datos falla.
async function guardar(fila) {
  const { SUPABASE_URL } = process.env;
  const clave = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY; // mismos nombres que Nagare
  if (!SUPABASE_URL || !clave) return 'sin-configurar';
  const r = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/aneker_suscripciones`, {
    method: 'POST',
    headers: { apikey: clave, Authorization: `Bearer ${clave}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify(fila),
    signal: AbortSignal.timeout(8000)
  });
  if (r.ok) return 'nueva';
  if (r.status === 409) return 'repetida';
  throw new Error(`Supabase ${r.status}`);
}

const TEXTOS = {
  es: {
    asunto: 'Te has suscrito al Cuaderno de Aneker',
    titulo: 'Suscripción recibida',
    parrafos: [
      'Hola,',
      'Gracias por tu interés. Hemos registrado tu correo y te avisaremos cuando publiquemos un artículo nuevo sobre procesos, gestión documental e IA.',
      'Mientras tanto, puedes leer los artículos ya publicados.'
    ],
    boton: 'Ir al Cuaderno',
    baja: 'Recibes este correo porque alguien ha escrito esta dirección en aneker.es. Si no has sido tú, o quieres darte de baja, responde con la palabra BAJA.',
    privacidad: 'Política de privacidad',
    firma: 'El equipo de Aneker'
  },
  en: {
    asunto: 'You have subscribed to the Aneker Notebook',
    titulo: 'Subscription received',
    parrafos: [
      'Hello,',
      'Thank you for your interest. We have registered your email and will let you know when we publish a new article on processes, document management and AI. Articles are written in Spanish.',
      'In the meantime, you can read the articles already published.'
    ],
    boton: 'Go to the Notebook',
    baja: 'You are receiving this email because someone entered this address at aneker.es. If it wasn’t you, or you want to unsubscribe, reply with the word UNSUBSCRIBE.',
    privacidad: 'Privacy policy',
    firma: 'The Aneker team'
  }
};

function confirmacion(idioma) {
  const t = TEXTOS[idioma];
  const html = `<!DOCTYPE html>
<html lang="${idioma}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Aneker</title></head>
<body style="margin:0;padding:0;background:#F5F4F2;font-family:Archivo,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F4F2;padding:32px 12px;"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#FFFFFF;border:1px solid #E5E5E5;border-radius:20px;">
<tr><td style="padding:36px 40px 0;font-size:26px;font-weight:800;color:#111111;letter-spacing:-.5px;">ane<span style="color:#D7261E;">k</span>er</td></tr>
<tr><td style="padding:28px 40px 36px;color:#555555;font-size:16px;line-height:1.6;">
<h1 style="margin:0 0 20px;font-size:26px;line-height:1.25;font-weight:600;color:#111111;">${t.titulo}</h1>
${t.parrafos.map(p => `<p style="margin:0 0 16px;">${p}</p>`).join('\n')}
<p style="margin:28px 0;"><a href="https://aneker.es/cuaderno/" style="display:inline-block;background:#111111;color:#FFFFFF;text-decoration:none;font-weight:600;padding:14px 24px;border-radius:999px;">${t.boton}</a></p>
<p style="margin:0;"><strong style="color:#111111;">${t.firma}</strong></p>
</td></tr>
<tr><td style="padding:22px 40px;border-top:1px solid #E5E5E5;font-size:13px;line-height:1.6;color:#666666;">${t.baja}<br><a href="https://aneker.es/privacidad/" style="color:#2B6CA8;">${t.privacidad}</a></td></tr>
</table></td></tr></table>
</body></html>`;
  const text = [t.titulo, '', ...t.parrafos.flatMap(p => [p, '']), 'https://aneker.es/cuaderno/', '', t.firma, '', '--', t.baja, `${t.privacidad}: https://aneker.es/privacidad/`].join('\n');
  return { subject: t.asunto, text, html };
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  const body = req.body || {};

  // Campo trampa relleno: se responde como si hubiera ido bien, sin registrar ni enviar nada
  if (typeof body._gotcha === 'string' && body._gotcha.trim()) return res.status(200).json({ ok: true });
  if (!(Date.now() - Number(body._timestamp) >= 2000)) return res.status(400).json({ ok: false, error: 'Too fast' });

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  if (demasiadas(ip)) return res.status(429).json({ ok: false, error: 'Too many requests' });

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (email.length > 254 || !EMAIL_RE.test(email)) return res.status(400).json({ ok: false, error: 'Invalid email' });
  const idioma = body.lang === 'en' ? 'en' : 'es';

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_TO } = process.env;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS || !MAIL_TO) {
    console.error('Suscripción: falta la configuración SMTP');
    return res.status(500).json({ ok: false, error: 'Server configuration error' });
  }

  let registro;
  try {
    registro = await guardar({ email, idioma, origen: 'aneker.es' });
  } catch (e) {
    console.error('Suscripción: no se pudo guardar:', e.message);
    registro = 'error';
  }
  if (registro === 'repetida') return res.status(200).json({ ok: true });

  const transporte = nodemailer.createTransport({
    host: SMTP_HOST, port: Number(SMTP_PORT), secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS }
  });
  const fecha = new Date().toLocaleString('es-ES', { timeZone: 'Europe/Madrid', dateStyle: 'full', timeStyle: 'short' });
  const estado = {
    'nueva': 'Guardada en la tabla aneker_suscripciones.',
    'sin-configurar': 'La base de datos no está configurada: este correo es el único registro.',
    'error': 'No se pudo guardar en la base de datos: este correo es el único registro.'
  }[registro];

  // Primero el aviso interno: si no hay base de datos, es lo que deja constancia.
  let avisado = false;
  try {
    await transporte.sendMail({
      from: { name: 'Web Aneker', address: SMTP_USER }, to: MAIL_TO, replyTo: email,
      subject: `Nueva solicitud: suscripción al Cuaderno (${email})`,
      text: `NUEVA SOLICITUD: SUSCRIPCIÓN AL CUADERNO\n\nCorreo: ${email}\nIdioma: ${idioma}\nFecha: ${fecha}\n\n${estado}`,
      html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#111111"><h2 style="margin:0 0 12px">Nueva solicitud: suscripción al Cuaderno</h2><p><b>Correo:</b> ${escapar(email)}<br><b>Idioma:</b> ${idioma}<br><b>Fecha:</b> ${escapar(fecha)}</p><p style="color:#666666">${estado}</p></div>`
    });
    avisado = true;
  } catch (e) {
    console.error('Suscripción: falló el aviso interno:', e.message);
  }
  if (!avisado && registro !== 'nueva') return res.status(500).json({ ok: false, error: 'Not registered' });

  // La solicitud ya consta: si solo falla la confirmación, se indica sin dar error.
  let correo = true;
  try {
    await transporte.sendMail({ from: { name: 'Aneker', address: SMTP_USER }, to: email, replyTo: MAIL_TO, ...confirmacion(idioma) });
  } catch (e) {
    correo = false;
    console.error('Suscripción: falló la confirmación:', e.message);
  }
  return res.status(200).json({ ok: true, correo });
};
