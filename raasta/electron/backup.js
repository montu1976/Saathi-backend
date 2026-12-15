const fs = require('fs');
const path = require('path');
const JSZip = require('jszip');
const nodemailer = require('nodemailer');
const {
  exportAllTables,
  exportSummaryTables,
  importAllTables,
  getAdminProfile,
  getMeta,
  setMeta,
} = require('./db');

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

function parseCsv(text) {
  const lines = String(text || '')
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((line) => line.length);
  if (!lines.length) return [];
  const parseLine = (line) => {
    const out = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (inQuotes) {
        if (ch === '"' && line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cur += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        out.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur);
    return out;
  };
  const headers = parseLine(lines[0]);
  return lines
    .slice(1)
    .map((line) => {
      const values = parseLine(line);
      const row = {};
      headers.forEach((h, i) => {
        row[h] = values[i] ?? '';
      });
      return row;
    })
    .filter((row) => Object.values(row).some((v) => String(v || '').trim() !== ''));
}

async function buildSummaryZipBuffer() {
  const data = exportSummaryTables();
  const zip = new JSZip();
  const folder = zip.folder('raasta-summary');
  folder.file('agents.csv', rowsToCsv(data.agents));
  folder.file('parties.csv', rowsToCsv(data.parties));
  folder.file('payments.csv', rowsToCsv(data.payments));
  folder.file('driver_payments.csv', rowsToCsv(data.driver_payments));
  folder.file(
    'readme.txt',
    `Raasta summary CSV backup generated at ${new Date().toISOString()}\nContains agents, parties, payments.\n`
  );
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

async function buildFullBackupZipBuffer() {
  const data = exportAllTables();
  const zip = new JSZip();
  const folder = zip.folder('raasta-backup');
  folder.file(
    'manifest.json',
    JSON.stringify(
      {
        format: 'raasta-full-backup',
        version: 1,
        generatedAt: new Date().toISOString(),
        tables: Object.keys(data),
      },
      null,
      2
    )
  );
  for (const [table, rows] of Object.entries(data)) {
    folder.file(`${table}.csv`, rowsToCsv(rows));
  }
  folder.file(
    'readme.txt',
    `Raasta full backup generated at ${new Date().toISOString()}\nRestore this zip via CHALLAN → Backup → Upload data.\n`
  );
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

/** @deprecated alias for Sunday email — full backup */
async function buildBackupZipBuffer() {
  return buildFullBackupZipBuffer();
}

async function writeBackupZip(targetPath) {
  const buffer = await buildFullBackupZipBuffer();
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, buffer);
  return targetPath;
}

async function writeBackupBundle({ folderPath }) {
  if (!folderPath) throw new Error('Folder path is required for backup files');
  fs.mkdirSync(folderPath, { recursive: true });
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const summaryName = `raasta-summary-csv-${stamp}.zip`;
  const fullName = `raasta-full-backup-${stamp}.zip`;
  const summaryPath = path.join(folderPath, summaryName);
  const fullPath = path.join(folderPath, fullName);
  fs.writeFileSync(summaryPath, await buildSummaryZipBuffer());
  fs.writeFileSync(fullPath, await buildFullBackupZipBuffer());
  return { summaryPath, fullPath, summaryName, fullName };
}

async function emailBackupFiles({ toEmail, attachments }) {
  const profile = getAdminProfile();
  if (!profile) throw new Error('Admin profile not configured');
  if (!profile.email || !profile.email_password) {
    throw new Error('Email and email password are required in Settings for backup');
  }
  const to = toEmail || profile.email;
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
    to,
    subject: 'data backup of raasta',
    text: 'Attached: (1) summary CSV zip (agents, parties, payments) and (2) full Raasta restore backup.',
    attachments,
  });
  return { ok: true, to };
}

async function createBackup({ folderPath = '', email = '' }) {
  if (!folderPath && !email) {
    throw new Error('Enter an email and/or a laptop folder path.');
  }

  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const summaryBuf = await buildSummaryZipBuffer();
  const fullBuf = await buildFullBackupZipBuffer();
  const summaryName = `raasta-summary-csv-${stamp}.zip`;
  const fullName = `raasta-full-backup-${stamp}.zip`;

  const result = { emailed: false, written: false, summaryPath: null, fullPath: null, emailTo: null };

  if (folderPath) {
    const written = await writeBackupBundle({ folderPath });
    result.written = true;
    result.summaryPath = written.summaryPath;
    result.fullPath = written.fullPath;
  }

  if (email) {
    await emailBackupFiles({
      toEmail: email,
      attachments: [
        { filename: summaryName, content: summaryBuf, contentType: 'application/zip' },
        { filename: fullName, content: fullBuf, contentType: 'application/zip' },
      ],
    });
    result.emailed = true;
    result.emailTo = email;
  }

  setMeta('last_manual_backup_at', new Date().toISOString());
  return result;
}

async function emailBackup() {
  const stamp = new Date().toISOString().slice(0, 10);
  const summaryBuf = await buildSummaryZipBuffer();
  const fullBuf = await buildFullBackupZipBuffer();
  await emailBackupFiles({
    attachments: [
      {
        filename: `raasta-summary-csv-${stamp}.zip`,
        content: summaryBuf,
        contentType: 'application/zip',
      },
      {
        filename: `raasta-full-backup-${stamp}.zip`,
        content: fullBuf,
        contentType: 'application/zip',
      },
    ],
  });
  setMeta('last_backup_email_at', new Date().toISOString());
  setMeta('last_backup_email_date', stamp);
  return { ok: true, filename: `raasta-full-backup-${stamp}.zip` };
}

async function restoreFromZipBuffer(buffer) {
  const zip = await JSZip.loadAsync(buffer);
  const names = Object.keys(zip.files);
  const data = {};
  const tables = [
    'admin_profile',
    'stations',
    'agents',
    'drivers',
    'challans',
    'challan_items',
    'payment_receipts',
    'driver_payments',
    'custom_fields',
  ];

  for (const table of tables) {
    const match = names.find(
      (n) =>
        n === `${table}.csv` ||
        n.endsWith(`/${table}.csv`) ||
        n.endsWith(`\\${table}.csv`)
    );
    if (!match) continue;
    const text = await zip.file(match).async('string');
    data[table] = parseCsv(text);
  }

  if (!Object.keys(data).length) {
    throw new Error('Not a Raasta full backup (no table CSVs found). Use the full-backup zip, not the summary CSV zip.');
  }

  return importAllTables(data);
}

async function restoreFromFile(filePath) {
  if (!filePath) throw new Error('Backup file path required');
  if (!fs.existsSync(filePath)) throw new Error('Backup file not found');
  const buffer = fs.readFileSync(filePath);
  return restoreFromZipBuffer(buffer);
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
  buildFullBackupZipBuffer,
  buildSummaryZipBuffer,
  writeBackupZip,
  writeBackupBundle,
  createBackup,
  restoreFromFile,
  restoreFromZipBuffer,
  emailBackup,
  maybeRunSundayBackup,
  rowsToCsv,
};
