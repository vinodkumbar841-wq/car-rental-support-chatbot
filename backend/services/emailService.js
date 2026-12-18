const nodemailer = require('nodemailer');

function isSmtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

/**
 * Send transactional email when SMTP is configured.
 * Returns { sent: boolean, configured: boolean, message: string }.
 */
async function sendEmail({ to, subject, html, text }) {
  if (!isSmtpConfigured()) {
    return {
      sent: false,
      configured: false,
      message: 'SMTP email service is not configured in environment variables.',
    };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject,
    text,
    html,
  });

  return {
    sent: true,
    configured: true,
    message: 'Email sent successfully.',
  };
}

module.exports = { isSmtpConfigured, sendEmail };
