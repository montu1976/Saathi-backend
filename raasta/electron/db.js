const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

let db;

function getDbPath(userDataPath) {
  const dataDir = path.join(userDataPath, 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  return path.join(dataDir, 'raasta.db');
}

function initDb(userDataPath) {
  if (db) return db;
  const dbPath = getDbPath(userDataPath);
  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  migrate(db);
  return db;
}

function getDb() {
  if (!db) throw new Error('Database not initialized');
  return db;
}

function migrate(database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS admin_profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      email TEXT NOT NULL,
      email_password TEXT NOT NULL DEFAULT '',
      name TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      username TEXT NOT NULL,
      company_header TEXT NOT NULL DEFAULT 'SAI ASHOK TRANSPORT',
      smtp_host TEXT NOT NULL DEFAULT 'smtp.gmail.com',
      smtp_port INTEGER NOT NULL DEFAULT 587,
      smtp_secure INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS stations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE COLLATE NOCASE,
      type TEXT NOT NULL DEFAULT 'both' CHECK (type IN ('from','to','both')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS agents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      station_id INTEGER,
      station_name TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (station_id) REFERENCES stations(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS drivers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      address TEXT DEFAULT '',
      date_joined TEXT DEFAULT '',
      salary REAL DEFAULT 0,
      driver_id TEXT DEFAULT '',
      id_proof_path TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS challans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL UNIQUE,
      from_station TEXT NOT NULL,
      to_station TEXT NOT NULL,
      truck_number TEXT NOT NULL DEFAULT '',
      driver_name TEXT NOT NULL DEFAULT '',
      agent_name TEXT NOT NULL DEFAULT '',
      challan_date TEXT NOT NULL,
      notes TEXT DEFAULT '',
      total_basis TEXT NOT NULL DEFAULT 'weight',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS challan_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      challan_id INTEGER NOT NULL,
      serial_number INTEGER NOT NULL,
      item_date TEXT NOT NULL,
      gr_number TEXT DEFAULT '',
      party_name TEXT DEFAULT '',
      receiver TEXT DEFAULT '',
      item_agent TEXT DEFAULT '',
      packages REAL DEFAULT 0,
      contents TEXT DEFAULT '',
      weight REAL DEFAULT 0,
      rate REAL DEFAULT 0,
      total_by_rate REAL DEFAULT 0,
      total_by_packages REAL DEFAULT 0,
      total_amount REAL DEFAULT 0,
      payment_received REAL DEFAULT 0,
      custom_fields TEXT DEFAULT '{}',
      FOREIGN KEY (challan_id) REFERENCES challans(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS payment_receipts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      station_name TEXT NOT NULL DEFAULT '',
      receipt_date TEXT NOT NULL,
      amount REAL NOT NULL,
      agent_name TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS driver_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mode TEXT NOT NULL CHECK (mode IN ('driver','company')),
      driver_id INTEGER NOT NULL,
      payment_date TEXT NOT NULL,
      stop_name TEXT DEFAULT '',
      amount_collected REAL DEFAULT 0,
      retain1_amount REAL DEFAULT 0,
      retain1_purpose TEXT DEFAULT '',
      retain2_amount REAL DEFAULT 0,
      retain2_purpose TEXT DEFAULT '',
      amount_to_company REAL DEFAULT 0,
      amount_given REAL DEFAULT 0,
      purpose TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS custom_fields (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE COLLATE NOCASE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_challans_station_date ON challans(from_station, challan_date);
    CREATE INDEX IF NOT EXISTS idx_challan_items_challan ON challan_items(challan_id);
    CREATE INDEX IF NOT EXISTS idx_driver_payments_driver ON driver_payments(driver_id, payment_date);
  `);

  ensureColumn(database, 'challans', 'total_basis', "TEXT NOT NULL DEFAULT 'weight'");
  ensureColumn(database, 'challan_items', 'receiver', "TEXT DEFAULT ''");
  ensureColumn(database, 'challan_items', 'item_agent', "TEXT DEFAULT ''");
  ensureColumn(database, 'challan_items', 'total_amount', 'REAL DEFAULT 0');
}

function ensureColumn(database, table, column, definition) {
  const cols = database.prepare(`PRAGMA table_info(${table})`).all();
  if (!cols.some((c) => c.name === column)) {
    database.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

function hasAdminProfile() {
  const row = getDb().prepare('SELECT id FROM admin_profile WHERE id = 1').get();
  return Boolean(row);
}

function getAdminProfile() {
  return getDb().prepare('SELECT * FROM admin_profile WHERE id = 1').get() || null;
}

function saveAdminProfile(profile) {
  const existing = getAdminProfile();
  if (existing) {
    getDb()
      .prepare(
        `UPDATE admin_profile SET
          email = @email,
          email_password = @email_password,
          name = @name,
          phone = @phone,
          username = @username,
          company_header = @company_header,
          smtp_host = @smtp_host,
          smtp_port = @smtp_port,
          smtp_secure = @smtp_secure,
          updated_at = datetime('now')
        WHERE id = 1`
      )
      .run({
        email: profile.email,
        email_password: profile.email_password ?? existing.email_password,
        name: profile.name,
        phone: profile.phone ?? '',
        username: profile.username,
        company_header: profile.company_header ?? existing.company_header,
        smtp_host: profile.smtp_host ?? existing.smtp_host,
        smtp_port: Number(profile.smtp_port ?? existing.smtp_port),
        smtp_secure: profile.smtp_secure ? 1 : 0,
      });
  } else {
    getDb()
      .prepare(
        `INSERT INTO admin_profile
          (id, email, email_password, name, phone, username, company_header, smtp_host, smtp_port, smtp_secure)
         VALUES (1, @email, @email_password, @name, @phone, @username, @company_header, @smtp_host, @smtp_port, @smtp_secure)`
      )
      .run({
        email: profile.email,
        email_password: profile.email_password ?? '',
        name: profile.name,
        phone: profile.phone ?? '',
        username: profile.username,
        company_header:
          profile.company_header ||
          'SAI ASHOK TRANSPORT CO.\nGSTIN: 07AFVFS8754DIZA\nMob: 9811094778, 9811523342\nShop No. 5, Rajinder Market, Gokhle Market, Behind petrol Pump, Delhi 110006',
        smtp_host: profile.smtp_host || 'smtp.gmail.com',
        smtp_port: Number(profile.smtp_port || 587),
        smtp_secure: profile.smtp_secure ? 1 : 0,
      });
  }
  return getAdminProfile();
}

function listStations() {
  return getDb().prepare('SELECT * FROM stations ORDER BY name COLLATE NOCASE').all();
}

function addStation({ name, type = 'both' }) {
  const trimmed = String(name || '').trim();
  if (!trimmed) throw new Error('Station name is required');
  getDb()
    .prepare('INSERT INTO stations (name, type) VALUES (?, ?)')
    .run(trimmed, type || 'both');
  return listStations();
}

function deleteStation(id) {
  getDb().prepare('DELETE FROM stations WHERE id = ?').run(id);
  return listStations();
}

function listAgents() {
  return getDb()
    .prepare(
      `SELECT a.*, s.name AS linked_station
       FROM agents a
       LEFT JOIN stations s ON s.id = a.station_id
       ORDER BY a.name COLLATE NOCASE`
    )
    .all();
}

function addAgent({ name, station_id = null, station_name = '' }) {
  const trimmed = String(name || '').trim();
  if (!trimmed) throw new Error('Agent name is required');
  let stationName = station_name;
  if (station_id) {
    const station = getDb().prepare('SELECT name FROM stations WHERE id = ?').get(station_id);
    if (station) stationName = station.name;
  }
  getDb()
    .prepare('INSERT INTO agents (name, station_id, station_name) VALUES (?, ?, ?)')
    .run(trimmed, station_id || null, stationName || '');
  return listAgents();
}

function deleteAgent(id) {
  getDb().prepare('DELETE FROM agents WHERE id = ?').run(id);
  return listAgents();
}

function listDrivers() {
  return getDb().prepare('SELECT * FROM drivers ORDER BY name COLLATE NOCASE').all();
}

function getDriver(id) {
  return getDb().prepare('SELECT * FROM drivers WHERE id = ?').get(id) || null;
}

function saveDriver(driver) {
  if (!driver.name || !String(driver.name).trim()) throw new Error('Driver name is required');
  if (!driver.phone || !String(driver.phone).trim()) throw new Error('Driver phone is required');
  if (driver.id) {
    getDb()
      .prepare(
        `UPDATE drivers SET
          name = @name, phone = @phone, address = @address, date_joined = @date_joined,
          salary = @salary, driver_id = @driver_id, id_proof_path = @id_proof_path,
          updated_at = datetime('now')
         WHERE id = @id`
      )
      .run({
        id: driver.id,
        name: String(driver.name).trim(),
        phone: String(driver.phone).trim(),
        address: driver.address || '',
        date_joined: driver.date_joined || '',
        salary: Number(driver.salary) || 0,
        driver_id: driver.driver_id || '',
        id_proof_path: driver.id_proof_path || '',
      });
    return getDriver(driver.id);
  }
  const info = getDb()
    .prepare(
      `INSERT INTO drivers (name, phone, address, date_joined, salary, driver_id, id_proof_path)
       VALUES (@name, @phone, @address, @date_joined, @salary, @driver_id, @id_proof_path)`
    )
    .run({
      name: String(driver.name).trim(),
      phone: String(driver.phone).trim(),
      address: driver.address || '',
      date_joined: driver.date_joined || '',
      salary: Number(driver.salary) || 0,
      driver_id: driver.driver_id || '',
      id_proof_path: driver.id_proof_path || '',
    });
  return getDriver(info.lastInsertRowid);
}

function deleteDriver(id) {
  getDb().prepare('DELETE FROM drivers WHERE id = ?').run(id);
  return listDrivers();
}

function listCustomFields() {
  return getDb().prepare('SELECT * FROM custom_fields ORDER BY name COLLATE NOCASE').all();
}

function addCustomField(name) {
  const trimmed = String(name || '').trim();
  if (!trimmed) throw new Error('Field name is required');
  getDb().prepare('INSERT INTO custom_fields (name) VALUES (?)').run(trimmed);
  return listCustomFields();
}

function deleteCustomField(id) {
  getDb().prepare('DELETE FROM custom_fields WHERE id = ?').run(id);
  return listCustomFields();
}

function challanFilename(dateStr, stationName) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) throw new Error('Invalid challan date');
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yy = String(d.getFullYear()).slice(-2);
  const letters = String(stationName || '')
    .replace(/[^a-zA-Z]/g, '')
    .slice(0, 3)
    .toUpperCase()
    .padEnd(3, 'X');
  return `${dd}${mm}${letters}${yy}`;
}

function calcItemTotals(item, basis = 'weight') {
  const weight = Number(item.weight) || 0;
  const rate = Number(item.rate) || 0;
  const packages = Number(item.packages) || 0;
  const total_by_rate = weight * rate;
  const total_by_packages = packages * rate;
  const chosen = basis === 'packages' ? total_by_packages : total_by_rate;
  const total_amount =
    item.total_amount !== undefined && item.total_amount !== null && item.total_amount !== ''
      ? Number(item.total_amount) || 0
      : chosen;
  return {
    total_by_rate,
    total_by_packages,
    total_amount,
  };
}

function getChallan(id) {
  const challan = getDb().prepare('SELECT * FROM challans WHERE id = ?').get(id);
  if (!challan) return null;
  const items = getDb()
    .prepare('SELECT * FROM challan_items WHERE challan_id = ? ORDER BY serial_number')
    .all(id)
    .map((row) => ({
      ...row,
      custom_fields: safeJson(row.custom_fields),
    }));
  return { ...challan, items, totals: computeChallanTotals(items) };
}

function findChallanByStationDate(station, date) {
  const row = getDb()
    .prepare(
      `SELECT id FROM challans
       WHERE lower(from_station) = lower(?) AND challan_date = ?
       ORDER BY id DESC LIMIT 1`
    )
    .get(station, date);
  return row ? getChallan(row.id) : null;
}

function findChallanByAgentDate(agent, date) {
  const row = getDb()
    .prepare(
      `SELECT c.id FROM challans c
       WHERE c.challan_date = ?
         AND (
           lower(c.agent_name) = lower(?)
           OR EXISTS (
             SELECT 1 FROM challan_items i
             WHERE i.challan_id = c.id AND lower(i.item_agent) = lower(?)
           )
         )
       ORDER BY c.id DESC LIMIT 1`
    )
    .get(date, agent, agent);
  return row ? getChallan(row.id) : null;
}

function listChallansByMonth(month) {
  if (!month || !/^\d{4}-\d{2}$/.test(month)) return [];
  return getDb()
    .prepare(
      `SELECT * FROM challans
       WHERE strftime('%Y-%m', challan_date) = ?
       ORDER BY challan_date DESC, id DESC`
    )
    .all(month);
}

function deleteChallan(id) {
  if (!id) throw new Error('Challan id required');
  getDb().prepare('DELETE FROM challans WHERE id = ?').run(id);
  return { ok: true };
}

function computeChallanTotals(items) {
  const sumPackages = items.reduce((s, i) => s + (Number(i.packages) || 0), 0);
  const sumWeight = items.reduce((s, i) => s + (Number(i.weight) || 0), 0);
  const sumByRate = items.reduce((s, i) => s + (Number(i.total_by_rate) || 0), 0);
  const sumByPackages = items.reduce((s, i) => s + (Number(i.total_by_packages) || 0), 0);
  const sumTotal = items.reduce((s, i) => {
    const amount = Number(i.total_amount);
    if (!Number.isNaN(amount) && amount !== 0) return s + amount;
    const byRate = Number(i.total_by_rate) || 0;
    const byPkg = Number(i.total_by_packages) || 0;
    return s + (byRate > 0 ? byRate : byPkg);
  }, 0);
  const sumReceived = items.reduce((s, i) => s + (Number(i.payment_received) || 0), 0);
  return {
    sumPackages,
    sumWeight,
    sumByRate,
    sumByPackages,
    sumTotal,
    sumReceived,
    balanceLeft: sumTotal - sumReceived,
  };
}

function safeJson(value) {
  if (!value) return {};
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return {};
  }
}

function saveChallan(payload) {
  const fromStation = String(payload.from_station || '').trim();
  const toStation = String(payload.to_station || '').trim();
  const challanDate = payload.challan_date || new Date().toISOString().slice(0, 10);
  if (!fromStation || !toStation) throw new Error('From and To stations are required');

  const filename = payload.filename || challanFilename(challanDate, fromStation);
  const items = Array.isArray(payload.items) ? payload.items : [];
  const totalBasis = payload.total_basis === 'packages' ? 'packages' : 'weight';

  const tx = getDb().transaction(() => {
    let challanId = payload.id || null;
    if (challanId) {
      getDb()
        .prepare(
          `UPDATE challans SET
            filename = @filename, from_station = @from_station, to_station = @to_station,
            truck_number = @truck_number, driver_name = @driver_name, agent_name = @agent_name,
            challan_date = @challan_date, notes = @notes, total_basis = @total_basis,
            updated_at = datetime('now')
           WHERE id = @id`
        )
        .run({
          id: challanId,
          filename,
          from_station: fromStation,
          to_station: toStation,
          truck_number: payload.truck_number || '',
          driver_name: payload.driver_name || '',
          agent_name: payload.agent_name || '',
          challan_date: challanDate,
          notes: payload.notes || '',
          total_basis: totalBasis,
        });
      getDb().prepare('DELETE FROM challan_items WHERE challan_id = ?').run(challanId);
    } else {
      const info = getDb()
        .prepare(
          `INSERT INTO challans
            (filename, from_station, to_station, truck_number, driver_name, agent_name, challan_date, notes, total_basis)
           VALUES (@filename, @from_station, @to_station, @truck_number, @driver_name, @agent_name, @challan_date, @notes, @total_basis)`
        )
        .run({
          filename,
          from_station: fromStation,
          to_station: toStation,
          truck_number: payload.truck_number || '',
          driver_name: payload.driver_name || '',
          agent_name: payload.agent_name || '',
          challan_date: challanDate,
          notes: payload.notes || '',
          total_basis: totalBasis,
        });
      challanId = info.lastInsertRowid;
    }

    const insertItem = getDb().prepare(
      `INSERT INTO challan_items
        (challan_id, serial_number, item_date, gr_number, party_name, receiver, item_agent, packages, contents,
         weight, rate, total_by_rate, total_by_packages, total_amount, payment_received, custom_fields)
       VALUES (@challan_id, @serial_number, @item_date, @gr_number, @party_name, @receiver, @item_agent, @packages, @contents,
         @weight, @rate, @total_by_rate, @total_by_packages, @total_amount, @payment_received, @custom_fields)`
    );

    items.forEach((item, index) => {
      const totals = calcItemTotals(item, totalBasis);
      insertItem.run({
        challan_id: challanId,
        serial_number: Number(item.serial_number) || index + 1,
        item_date: item.item_date || challanDate,
        gr_number: item.gr_number || '',
        party_name: item.party_name || '',
        receiver: item.receiver || '',
        item_agent: item.item_agent || '',
        packages: Number(item.packages) || 0,
        contents: item.contents || '',
        weight: Number(item.weight) || 0,
        rate: Number(item.rate) || 0,
        total_by_rate: totals.total_by_rate,
        total_by_packages: totals.total_by_packages,
        total_amount: totals.total_amount,
        payment_received: Number(item.payment_received) || 0,
        custom_fields: JSON.stringify(item.custom_fields || {}),
      });
    });

    return challanId;
  });

  const id = tx();
  return getChallan(id);
}

function listChallans({ station = '', date = '' } = {}) {
  let sql = 'SELECT * FROM challans WHERE 1=1';
  const params = [];
  if (station) {
    sql += ' AND (lower(from_station) = lower(?) OR lower(to_station) = lower(?))';
    params.push(station, station);
  }
  if (date) {
    sql += ' AND challan_date = ?';
    params.push(date);
  }
  sql += ' ORDER BY challan_date DESC, id DESC LIMIT 500';
  return getDb().prepare(sql).all(...params);
}

function searchChallans(filters = {}) {
  const {
    date_from = '',
    date_to = '',
    party_name = '',
    agent_name = '',
    station_name = '',
    truck_number = '',
    month = '',
  } = filters;

  let sql = `
    SELECT c.*,
      (SELECT COALESCE(SUM(payment_received),0) FROM challan_items WHERE challan_id = c.id) AS total_received,
      (SELECT COALESCE(SUM(
          CASE
            WHEN COALESCE(total_amount, 0) > 0 THEN total_amount
            WHEN total_by_rate > 0 THEN total_by_rate
            ELSE total_by_packages
          END
        ),0)
         FROM challan_items WHERE challan_id = c.id) AS total_amount
    FROM challans c
    WHERE 1=1`;
  const params = [];

  if (date_from) {
    sql += ' AND c.challan_date >= ?';
    params.push(date_from);
  }
  if (date_to) {
    sql += ' AND c.challan_date <= ?';
    params.push(date_to);
  }
  if (month) {
    sql += ` AND strftime('%Y-%m', c.challan_date) = ?`;
    params.push(month);
  }
  if (agent_name) {
    sql += ' AND lower(c.agent_name) LIKE lower(?)';
    params.push(`%${agent_name}%`);
  }
  if (station_name) {
    sql += ' AND (lower(c.from_station) LIKE lower(?) OR lower(c.to_station) LIKE lower(?))';
    params.push(`%${station_name}%`, `%${station_name}%`);
  }
  if (truck_number) {
    sql += ' AND lower(c.truck_number) LIKE lower(?)';
    params.push(`%${truck_number}%`);
  }
  if (party_name) {
    sql += ` AND EXISTS (
      SELECT 1 FROM challan_items i
      WHERE i.challan_id = c.id AND lower(i.party_name) LIKE lower(?)
    )`;
    params.push(`%${party_name}%`);
  }

  sql += ' ORDER BY c.challan_date DESC, c.id DESC LIMIT 1000';
  return getDb().prepare(sql).all(...params);
}

function applyPaymentReceived({ station_name = '', receipt_date, amount, agent_name = '' }) {
  if (!receipt_date) throw new Error('Please fill all details');
  if (amount === undefined || amount === null || amount === '') throw new Error('Please fill all details');
  const numericAmount = Number(amount);
  if (Number.isNaN(numericAmount)) throw new Error('Please fill all details');
  if (!String(station_name || '').trim() && !String(agent_name || '').trim()) {
    throw new Error('Please fill all details');
  }

  const info = getDb()
    .prepare(
      `INSERT INTO payment_receipts (station_name, receipt_date, amount, agent_name)
       VALUES (?, ?, ?, ?)`
    )
    .run(station_name || '', receipt_date, numericAmount, agent_name || '');

  let applied = null;
  if (String(station_name || '').trim()) {
    const challan = findChallanByStationDate(station_name, receipt_date);
    if (challan && challan.items.length) {
      // Apply to first item with room, else first item
      const target = challan.items[0];
      getDb()
        .prepare('UPDATE challan_items SET payment_received = COALESCE(payment_received,0) + ? WHERE id = ?')
        .run(numericAmount, target.id);
      applied = getChallan(challan.id);
    }
  }

  return {
    receiptId: info.lastInsertRowid,
    applied,
  };
}

function listPaymentReceipts() {
  return getDb()
    .prepare('SELECT * FROM payment_receipts ORDER BY receipt_date DESC, id DESC LIMIT 500')
    .all();
}

function updatePaymentReceipt(row) {
  if (!row?.id) throw new Error('Payment id required');
  getDb()
    .prepare(
      `UPDATE payment_receipts SET
        station_name = @station_name,
        receipt_date = @receipt_date,
        amount = @amount,
        agent_name = @agent_name
       WHERE id = @id`
    )
    .run({
      id: row.id,
      station_name: row.station_name || '',
      receipt_date: row.receipt_date,
      amount: Number(row.amount) || 0,
      agent_name: row.agent_name || '',
    });
  return getDb().prepare('SELECT * FROM payment_receipts WHERE id = ?').get(row.id);
}

function deletePaymentReceipt(id) {
  getDb().prepare('DELETE FROM payment_receipts WHERE id = ?').run(id);
  return { ok: true };
}

function listDriverPayments({ limit = 200 } = {}) {
  return getDb()
    .prepare(
      `SELECT dp.*, d.name AS driver_name
       FROM driver_payments dp
       LEFT JOIN drivers d ON d.id = dp.driver_id
       ORDER BY dp.payment_date DESC, dp.id DESC
       LIMIT ?`
    )
    .all(limit);
}

function saveDriverPayments(rows) {
  if (!Array.isArray(rows) || !rows.length) return [];
  const insert = getDb().prepare(
    `INSERT INTO driver_payments
      (mode, driver_id, payment_date, stop_name, amount_collected,
       retain1_amount, retain1_purpose, retain2_amount, retain2_purpose,
       amount_to_company, amount_given, purpose)
     VALUES (@mode, @driver_id, @payment_date, @stop_name, @amount_collected,
       @retain1_amount, @retain1_purpose, @retain2_amount, @retain2_purpose,
       @amount_to_company, @amount_given, @purpose)`
  );
  const tx = getDb().transaction((list) => {
    const ids = [];
    for (const row of list) {
      if (!row.driver_id || !row.payment_date) continue;
      const info = insert.run({
        mode: row.mode === 'company' ? 'company' : 'driver',
        driver_id: row.driver_id,
        payment_date: row.payment_date,
        stop_name: row.stop_name || '',
        amount_collected: Number(row.amount_collected) || 0,
        retain1_amount: Number(row.retain1_amount) || 0,
        retain1_purpose: row.retain1_purpose || '',
        retain2_amount: Number(row.retain2_amount) || 0,
        retain2_purpose: row.retain2_purpose || '',
        amount_to_company: Number(row.amount_to_company) || 0,
        amount_given: Number(row.amount_given) || 0,
        purpose: row.purpose || '',
      });
      ids.push(info.lastInsertRowid);
    }
    return ids;
  });
  return tx(rows);
}

function updateDriverPayment(row) {
  if (!row.id) throw new Error('Payment id required');
  getDb()
    .prepare(
      `UPDATE driver_payments SET
        driver_id = @driver_id, payment_date = @payment_date, stop_name = @stop_name,
        amount_collected = @amount_collected, retain1_amount = @retain1_amount,
        retain1_purpose = @retain1_purpose, retain2_amount = @retain2_amount,
        retain2_purpose = @retain2_purpose, amount_to_company = @amount_to_company,
        amount_given = @amount_given, purpose = @purpose
       WHERE id = @id`
    )
    .run({
      id: row.id,
      driver_id: row.driver_id,
      payment_date: row.payment_date,
      stop_name: row.stop_name || '',
      amount_collected: Number(row.amount_collected) || 0,
      retain1_amount: Number(row.retain1_amount) || 0,
      retain1_purpose: row.retain1_purpose || '',
      retain2_amount: Number(row.retain2_amount) || 0,
      retain2_purpose: row.retain2_purpose || '',
      amount_to_company: Number(row.amount_to_company) || 0,
      amount_given: Number(row.amount_given) || 0,
      purpose: row.purpose || '',
    });
  return getDb().prepare('SELECT * FROM driver_payments WHERE id = ?').get(row.id);
}

function deleteDriverPayment(id) {
  getDb().prepare('DELETE FROM driver_payments WHERE id = ?').run(id);
  return { ok: true };
}

function getDriverStatement(driverId, month) {
  const driver = getDriver(driverId);
  if (!driver) throw new Error('Driver not found');
  const ym = month || new Date().toISOString().slice(0, 7);
  const payments = getDb()
    .prepare(
      `SELECT * FROM driver_payments
       WHERE driver_id = ? AND strftime('%Y-%m', payment_date) = ?
       ORDER BY payment_date DESC, id DESC`
    )
    .all(driverId, ym);

  let collected = 0;
  let retained = 0;
  let toCompany = 0;
  let salaryReceived = 0;
  let otherReceived = 0;
  let companyGiven = 0;
  const byPurpose = {
    Diesel: 0,
    Repair: 0,
    Salary: 0,
    Misc: 0,
  };

  function addPurpose(purpose, amount) {
    const a = Number(amount) || 0;
    if (!a) return;
    const key = String(purpose || 'Misc').trim();
    const canon = ['Diesel', 'Repair', 'Salary', 'Misc'].find(
      (p) => p.toLowerCase() === key.toLowerCase()
    );
    if (canon) byPurpose[canon] += a;
    else {
      byPurpose[key] = (byPurpose[key] || 0) + a;
    }
    if ((canon || key).toLowerCase() === 'salary') salaryReceived += a;
    else otherReceived += a;
  }

  const lines = payments.map((p) => {
    if (p.mode === 'driver') {
      collected += Number(p.amount_collected) || 0;
      retained += (Number(p.retain1_amount) || 0) + (Number(p.retain2_amount) || 0);
      toCompany += Number(p.amount_to_company) || 0;
      addPurpose(p.retain1_purpose, p.retain1_amount);
      addPurpose(p.retain2_purpose, p.retain2_amount);
    } else {
      companyGiven += Number(p.amount_given) || 0;
      addPurpose(p.purpose, p.amount_given);
    }
    return p;
  });

  const monthlySalary = Number(driver.salary) || 0;
  const balanceSalary = monthlySalary - salaryReceived;
  const owed = collected - retained - toCompany;

  return {
    driver,
    month: ym,
    payments: lines,
    totals: {
      moneyCollected: collected,
      amountRetained: retained,
      amountToCompany: toCompany,
      owed,
      receivedAsSalary: salaryReceived,
      receivedAsOther: otherReceived,
      companyGiven,
      monthlySalary,
      balanceSalaryLeft: balanceSalary,
      byPurpose,
    },
  };
}

function getMeta(key) {
  const row = getDb().prepare('SELECT value FROM app_meta WHERE key = ?').get(key);
  return row ? row.value : null;
}

function setMeta(key, value) {
  getDb()
    .prepare(
      `INSERT INTO app_meta (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`
    )
    .run(key, String(value));
}

function exportAllTables() {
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
  const result = {};
  for (const table of tables) {
    result[table] = getDb().prepare(`SELECT * FROM ${table}`).all();
  }
  return result;
}

function exportSummaryTables() {
  const agents = getDb().prepare('SELECT * FROM agents ORDER BY name COLLATE NOCASE').all();
  const parties = getDb()
    .prepare(
      `SELECT DISTINCT party_name AS party_name, receiver
       FROM challan_items
       WHERE TRIM(COALESCE(party_name, '')) != ''
       ORDER BY party_name COLLATE NOCASE`
    )
    .all();
  const payments = getDb()
    .prepare(
      `SELECT * FROM payment_receipts
       ORDER BY receipt_date DESC, id DESC`
    )
    .all();
  const driverPayments = getDb()
    .prepare(
      `SELECT dp.*, d.name AS driver_name
       FROM driver_payments dp
       LEFT JOIN drivers d ON d.id = dp.driver_id
       ORDER BY dp.payment_date DESC, dp.id DESC`
    )
    .all();
  return { agents, parties, payments, driver_payments: driverPayments };
}

function clearTable(table) {
  getDb().prepare(`DELETE FROM ${table}`).run();
}

const NULLABLE_INT_COLS = {
  agents: ['id', 'station_id'],
  drivers: ['id'],
  stations: ['id'],
  challans: ['id'],
  challan_items: ['id', 'challan_id', 'serial_number'],
  payment_receipts: ['id'],
  driver_payments: ['id', 'driver_id'],
  custom_fields: ['id'],
  admin_profile: ['id'],
};

const REAL_COLS = {
  drivers: ['salary'],
  challan_items: [
    'packages',
    'weight',
    'rate',
    'total_by_rate',
    'total_by_packages',
    'total_amount',
    'payment_received',
  ],
  payment_receipts: ['amount'],
  driver_payments: [
    'amount_collected',
    'retain1_amount',
    'retain2_amount',
    'amount_to_company',
    'amount_given',
  ],
};

function normalizeImportRow(table, row) {
  const out = { ...row };
  for (const col of NULLABLE_INT_COLS[table] || []) {
    if (!(col in out)) continue;
    if (out[col] === '' || out[col] === undefined) out[col] = null;
    else if (out[col] !== null) out[col] = Number(out[col]);
  }
  for (const col of REAL_COLS[table] || []) {
    if (!(col in out)) continue;
    if (out[col] === '' || out[col] === undefined) out[col] = 0;
    else out[col] = Number(out[col]) || 0;
  }
  if (table === 'admin_profile') {
    out.id = 1;
    if (out.smtp_port === '' || out.smtp_port === undefined || out.smtp_port === null) {
      out.smtp_port = 587;
    } else {
      out.smtp_port = Number(out.smtp_port) || 587;
    }
    if (out.smtp_secure === '' || out.smtp_secure === undefined || out.smtp_secure === null) {
      out.smtp_secure = 0;
    } else {
      out.smtp_secure = Number(out.smtp_secure) ? 1 : 0;
    }
  }
  return out;
}

function importAllTables(data) {
  if (!data || typeof data !== 'object') throw new Error('Invalid backup data');
  const order = [
    'custom_fields',
    'stations',
    'agents',
    'drivers',
    'challans',
    'challan_items',
    'payment_receipts',
    'driver_payments',
    'admin_profile',
  ];

  const tx = getDb().transaction(() => {
    getDb().pragma('foreign_keys = OFF');
    clearTable('challan_items');
    clearTable('payment_receipts');
    clearTable('driver_payments');
    clearTable('challans');
    clearTable('agents');
    clearTable('drivers');
    clearTable('stations');
    clearTable('custom_fields');
    if (Array.isArray(data.admin_profile) && data.admin_profile.length) {
      clearTable('admin_profile');
    }

    for (const table of order) {
      const rows = data[table];
      if (!Array.isArray(rows) || !rows.length) continue;
      const cols = Object.keys(rows[0]);
      const placeholders = cols.map(() => '?').join(',');
      const sql = `INSERT OR REPLACE INTO ${table} (${cols.join(',')}) VALUES (${placeholders})`;
      const stmt = getDb().prepare(sql);
      for (const row of rows) {
        const hasValue = cols.some((c) => row[c] !== '' && row[c] !== null && row[c] !== undefined);
        if (!hasValue) continue;
        const normalized = normalizeImportRow(table, row);
        stmt.run(...cols.map((c) => normalized[c]));
      }
    }
    getDb().pragma('foreign_keys = ON');
  });
  tx();
  return { ok: true, tables: Object.keys(data).filter((k) => Array.isArray(data[k]) && data[k].length) };
}

module.exports = {
  initDb,
  getDb,
  getDbPath,
  hasAdminProfile,
  getAdminProfile,
  saveAdminProfile,
  listStations,
  addStation,
  deleteStation,
  listAgents,
  addAgent,
  deleteAgent,
  listDrivers,
  getDriver,
  saveDriver,
  deleteDriver,
  listCustomFields,
  addCustomField,
  deleteCustomField,
  challanFilename,
  getChallan,
  findChallanByStationDate,
  findChallanByAgentDate,
  listChallansByMonth,
  deleteChallan,
  saveChallan,
  listChallans,
  searchChallans,
  applyPaymentReceived,
  listPaymentReceipts,
  updatePaymentReceipt,
  deletePaymentReceipt,
  listDriverPayments,
  saveDriverPayments,
  updateDriverPayment,
  deleteDriverPayment,
  getDriverStatement,
  getMeta,
  setMeta,
  exportAllTables,
  exportSummaryTables,
  importAllTables,
};
