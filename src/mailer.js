const nodemailer = require('nodemailer');
const dns = require('dns').promises;
const { tr } = require('./i18n');
// Server sering tidak punya rute IPv6 (error ENETUNREACH). Resolve hostname ke IPv4 sendiri,
// lalu sambungkan ke IP itu; sertifikat TLS tetap diverifikasi terhadap nama host aslinya.
let tx = null, txAt = 0;
async function transport() {
  const host = process.env.SMTP_HOST;
  if (!host) return null;
  if (tx && Date.now() - txAt < 10 * 60 * 1000) return tx; // resolve ulang tiap 10 menit
  let target = host;
  try { target = (await dns.lookup(host, { family: 4 })).address; }
  catch (e) { console.warn(`[mail] alamat IPv4 untuk ${host} tidak ditemukan (${e.code || e.message}), memakai nama host`); }
  tx = nodemailer.createTransport({
    host: target, port: +process.env.SMTP_PORT || 587, secure: process.env.SMTP_SECURE === 'true',
    servername: host, tls: { servername: host },
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  txAt = Date.now();
  return tx;
}
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function layout(lang, title, body, link, linkText) {
  return `<div style="background:#f4f6f5;padding:24px;font-family:Arial,sans-serif;color:#17222b"><div style="max-width:520px;margin:auto;background:#fff;border:1px solid #e3e8e6;border-radius:12px;padding:24px">
  <div style="font-weight:700;color:#0f766e;margin-bottom:12px">Taskflow</div><h2 style="margin:0 0 10px;font-size:18px">${esc(title)}</h2>
  <div style="font-size:14px;line-height:1.6">${body}</div>
  ${link ? `<p style="margin:20px 0 0"><a href="${esc(link)}" style="background:#0f766e;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:600">${esc(linkText || tr(lang, 'm.open'))}</a></p>` : ''}
  </div><p style="text-align:center;font-size:12px;color:#6a7781">${esc(tr(lang, 'm.footer'))}</p></div>`;
}

async function sendMail(to, subject, html) {
  const x = await transport();
  if (!x) { console.log(`[mail] SMTP belum dikonfigurasi, email dilewati: "${subject}" -> ${to}`); return false; }
  try { await x.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, html }); return true; }
  catch (e) { console.error(`[mail] gagal kirim ke ${to}:`, e.message); return false; }
}
module.exports = { sendMail, layout, esc };