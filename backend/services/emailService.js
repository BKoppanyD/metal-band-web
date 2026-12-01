const nodemailer = require('nodemailer');
const { pool } = require('../config/db');

let cachedTransporter = null;

function isSmtpConfigured() {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_HOST.trim() !== '' &&
      process.env.SMTP_USER &&
      process.env.SMTP_USER.trim() !== '' &&
      process.env.SMTP_PASS &&
      process.env.SMTP_PASS.trim() !== ''
  );
}

function getTransporter() {
  if (!isSmtpConfigured()) {
    return null;
  }

  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST.trim(),
      port: Number(process.env.SMTP_PORT) || 587,
      secure: String(process.env.SMTP_SECURE).toLowerCase() === 'true',
      auth: {
        user: process.env.SMTP_USER.trim(),
        pass: process.env.SMTP_PASS.trim()
      }
    });
  }

  return cachedTransporter;
}

async function resolveManagementEmail() {
  if (process.env.MANAGEMENT_EMAIL && process.env.MANAGEMENT_EMAIL.trim() !== '') {
    return process.env.MANAGEMENT_EMAIL.trim();
  }

  try {
    const [rows] = await pool.execute(
      'SELECT booking_email FROM site_settings WHERE id = 1 LIMIT 1'
    );
    if (rows.length > 0 && rows[0].booking_email) {
      return rows[0].booking_email;
    }
  } catch (err) {
    // Fallback cím
  }

  return 'berekoppany@gmail.com';
}

async function getEmailStatus() {
  const managementEmail = await resolveManagementEmail();
  return {
    configured: isSmtpConfigured(),
    host: isSmtpConfigured() ? process.env.SMTP_HOST.trim() : null,
    port: isSmtpConfigured() ? Number(process.env.SMTP_PORT) || 587 : null,
    from: process.env.SMTP_FROM || 'ASHEN VEIL Web <berekoppany@gmail.com>',
    managementEmail
  };
}

async function sendMailSafe({ to, subject, text, html, replyTo }) {
  const from = process.env.SMTP_FROM || '"ASHEN VEIL Web" <berekoppany@gmail.com>';
  const transporter = getTransporter();

  if (!transporter) {
    console.log('\n================ [EMAIL FALLBACK - KONZOL LOG] ================');
    console.log(`Címzett:  ${to}`);
    if (replyTo) console.log(`Válasz:   ${replyTo}`);
    console.log(`Tárgy:    ${subject}`);
    console.log('Tartalom:\n' + text);
    console.log('===============================================================\n');
    return { mode: 'console_fallback', delivered: false };
  }

  const info = await transporter.sendMail({
    from,
    to,
    replyTo,
    subject,
    text,
    html
  });

  console.log(`[EMAIL ELKÜLDVE]: ${subject} -> ${to} (ID: ${info.messageId})`);
  return { mode: 'smtp', delivered: true, messageId: info.messageId };
}

async function sendBookingNotification({
  sender_name,
  sender_email,
  subject,
  category,
  message
}) {
  const managementEmail = await resolveManagementEmail();
  const categoryUpper = String(category || 'booking').toUpperCase();

  const textBody = [
    `Új üzenet érkezett az ASHEN VEIL weboldalon (${categoryUpper})`,
    '',
    `Feladó: ${sender_name} <${sender_email}>`,
    `Kategória: ${categoryUpper}`,
    `Tárgy: ${subject}`,
    '',
    'Üzenet:',
    message
  ].join('\n');

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; background:#09090b; color:#ffffff; padding:24px; border-radius:8px;">
      <h2 style="color:#dc2626; margin-top:0;">ASHEN VEIL — Új ${categoryUpper} üzenet</h2>
      <p><strong>Feladó:</strong> ${sender_name} (${sender_email})</p>
      <p><strong>Tárgy:</strong> ${subject}</p>
      <hr style="border-color:#24242c;" />
      <p style="white-space:pre-wrap; line-height:1.6;">${message}</p>
    </div>
  `;

  return sendMailSafe({
    to: managementEmail,
    replyTo: sender_email,
    subject: `[ASHEN VEIL ${categoryUpper}] ${subject}`,
    text: textBody,
    html: htmlBody
  });
}

async function sendSubscriberWelcome({ email, language = 'hu' }) {
  const isEn = language === 'en';
  const subject = isEn
    ? 'Welcome to ASHEN VEIL VIP Drop Alerts'
    : 'Üdv az ASHEN VEIL VIP Drop-értesítő listáján!';

  const textBody = isEn
    ? 'Thanks for joining ASHEN VEIL VIP Alerts. You will be the first to receive new single premieres, early ticket links, and limited merch drops.'
    : 'Köszönjük, hogy feliratkoztál az ASHEN VEIL VIP listájára! Elsőként értesülsz az új dalpremierekről, koncertjegyekről és a limitált merch dropokról.';

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; background:#09090b; color:#ffffff; padding:24px; border-radius:8px;">
      <h2 style="color:#dc2626; margin-top:0;">ASHEN VEIL — VIP</h2>
      <p style="line-height:1.6;">${textBody}</p>
    </div>
  `;

  return sendMailSafe({
    to: email,
    subject,
    text: textBody,
    html: htmlBody
  });
}

async function sendTestEmail() {
  const managementEmail = await resolveManagementEmail();
  const timestamp = new Date().toLocaleString('hu-HU');

  return sendMailSafe({
    to: managementEmail,
    subject: '[ASHEN VEIL] Nodemailer teszt értesítés',
    text: `Ez egy teszt e-mail az ASHEN VEIL Admin Panelről (${timestamp}). A levelezési pipeline rendben működik.`,
    html: `
      <div style="font-family: Arial, sans-serif; background:#09090b; color:#ffffff; padding:24px; border-radius:8px;">
        <h2 style="color:#dc2626; margin-top:0;">ASHEN VEIL — Teszt értesítés</h2>
        <p>A Nodemailer értesítő rendszer megfelelően működik (${timestamp}).</p>
      </div>
    `
  });
}

module.exports = {
  getEmailStatus,
  sendBookingNotification,
  sendSubscriberWelcome,
  sendTestEmail
};