const nodemailer = require('nodemailer');
const Settings = require('../models/settingsModel');

const createTransporter = async () => {
  // Lấy SMTP settings từ database
  const smtpSettings = await Settings.getSmtpSettings();
  
  let smtpHost, smtpPort, smtpUser, smtpPass, smtpSecure, smtpFrom;
  
  if (smtpSettings && smtpSettings.enabled) {
    smtpHost = smtpSettings.host;
    smtpPort = smtpSettings.port;
    smtpUser = smtpSettings.user;
    smtpPass = smtpSettings.pass;
    smtpSecure = smtpSettings.secure;
    smtpFrom = smtpSettings.from;
  }
  
  // Chỉ fallback về .env nếu không có trong database (để tương thích ngược)
  if (!smtpHost) smtpHost = process.env.SMTP_HOST;
  if (!smtpPort) smtpPort = parseInt(process.env.SMTP_PORT || '587', 10);
  if (!smtpUser) smtpUser = process.env.SMTP_USER;
  if (!smtpPass) smtpPass = process.env.SMTP_PASS;
  if (smtpSecure === undefined) smtpSecure = process.env.SMTP_SECURE === 'true';
  if (!smtpFrom) smtpFrom = process.env.SMTP_FROM;
  
  if (!smtpHost || !smtpUser) {
    throw new Error('SMTP configuration is missing. Vui lòng cấu hình trong Admin Settings (/admin/settings)');
  }

  return nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpSecure,
    auth: {
      user: smtpUser,
      pass: smtpPass
    }
  });
};

const sendEmail = async ({ to, subject, html, text }) => {
  const transporter = await createTransporter();
  const settings = await Settings.findOne();
  const fromEmail = settings?.email?.fromEmail || process.env.SMTP_FROM || '"MindMirror AI" <no-reply@mindmirror.com>';

  await transporter.sendMail({
    from: fromEmail,
    to,
    subject,
    text,
    html
  });
};

module.exports = { sendEmail };

