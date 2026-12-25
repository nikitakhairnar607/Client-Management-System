// Thin wrapper around nodemailer. If SMTP_* env vars aren't set, emails are
// simply logged to the backend console instead of failing — this keeps every
// feature that depends on email (new-lead alerts, OTP login) fully usable on
// a local install with zero mail setup.
require('dotenv').config();

let transporter = null;
const smtpConfigured = !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

if (smtpConfigured) {
  try {
    // Lazy-require so the app still runs if nodemailer isn't installed yet.
    const nodemailer = require('nodemailer');
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  } catch (err) {
    console.warn('⚠️  nodemailer not available, emails will be logged to console instead:', err.message);
    transporter = null;
  }
}

async function sendMail({ to, subject, html, text }) {
  if (!to) return { sent: false, reason: 'no recipient' };

  if (!transporter) {
    console.log('\n📧 [DEV EMAIL — SMTP not configured, printing instead of sending]');
    console.log(`   To: ${to}`);
    console.log(`   Subject: ${subject}`);
    console.log(`   Body: ${text || html}`);
    console.log('   (Set SMTP_HOST / SMTP_USER / SMTP_PASS in backend/.env to send real emails)\n');
    return { sent: false, reason: 'smtp not configured', loggedToConsole: true };
  }

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to,
      subject,
      html,
      text,
    });
    return { sent: true };
  } catch (err) {
    console.error('Failed to send email:', err.message);
    return { sent: false, reason: err.message };
  }
}

module.exports = { sendMail, smtpConfigured };
