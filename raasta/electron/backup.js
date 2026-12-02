const fs = require('fs');
const path = require('path');
const JSZip = require('jszip');
const nodemailer = require('nodemailer');
const { exportAllTables, getAdminProfile, getMeta, setMeta } = require('./db');

function rowsToCsv(rows) {
  if (!rows || !rows.length) return '';
  const headers = Object.keys(rows[0]);
  const escape = (value) => {
    if (value === null || value === undefined) return '';
    const str = String(value);
    if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
    return str;
  };
  const lines = [headers.join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => escape(row[h])).join(','));
  }
  return lines.join('\n');
}

async function buildBackupZipBuffer() {
  const data = exportAllTables();
  const zip = new JSZip();
  const folder = zip.folder('raasta-backup');
  for (const [table, rows] of Object.entries(data)) {
    folder.file(`${table}.csv`, rowsToCsv(rows));
  }
  folder.file(
    'readme.txt',
    `Raasta data backup generated at ${new Date().toISOString()}\nContains CSV exports of all local tables.\n`
  );
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

async function writeBackupZip(targetPath) {
  const buffer = await buildBackupZipBuffer();
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, buffer);
  return targetPath;
}

async function emailBackup() {
  const profile = getAdminProfile();
  if (!profile) throw new Error('Admin profile not configured');
  if (!profile.email || !profile.email_password) {
    throw new Error('Email and email password are required in Settings for backup');
  }

  const buffer = await buildBackupZipBuffer();
  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `raasta-backup-${stamp}.zip`;

  const transporter = nodemailer.createTransport({
    host: profile.smtp_host || 'smtp.gmail.com',
    port: Number(profile.smtp_port) || 587,
    secure: Boolean(profile.smtp_secure),
    auth: {
      user: profile.email,
      pass: profile.email_password,
    },
  });

  await transporter.sendMail({
    from: profile.email,
    to: profile.email,
    subject: 'data backup of raasta',
    text: 'Attached is the automatic Sunday data backup from Raasta (offline CRM).',
    attachments: [
      {
        filename,
        content: buffer,
        contentType: 'application/zip',
      },
    ],
  });

  setMeta('last_backup_email_at', new Date().toISOString());
  setMeta('last_backup_email_date', stamp);
  return { ok: true, filename };
}

function isSunday(date = new Date()) {
  return date.getDay() === 0;
}

async function maybeRunSundayBackup() {
  if (!isSunday()) {
    return { ran: false, reason: 'not_sunday' };
  }
  const today = new Date().toISOString().slice(0, 10);
  const last = getMeta('last_backup_email_date');
  if (last === today) {
    return { ran: false, reason: 'already_sent_today' };
  }
  try {
    const result = await emailBackup();
    return { ran: true, ...result };
  } catch (err) {
    setMeta('last_backup_email_error', String(err.message || err));
    return { ran: false, reason: 'error', error: String(err.message || err) };
  }
}

module.exports = {
  buildBackupZipBuffer,
  writeBackupZip,
  emailBackup,
  maybeRunSundayBackup,
  rowsToCsv,
};
