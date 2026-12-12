const nodemailer = require('nodemailer');
const logger = require('../utils/logger');

let transporter = null;
function getTransporter() {
  if (!process.env.SMTP_HOST) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT, 10) || 587,
      secure: parseInt(process.env.SMTP_PORT, 10) === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
  }
  return transporter;
}

/** Returns true when an email was actually handed to the SMTP server. */
async function sendEmail(to, subject, text) {
  const t = getTransporter();
  if (!t) return false;
  try {
    await t.sendMail({ from: process.env.EMAIL_FROM, to, subject, text });
    return true;
  } catch (e) {
    logger.error('email failed', e.message);
    return false;
  }
}
module.exports = { sendEmail };
