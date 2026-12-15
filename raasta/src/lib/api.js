async function call(channel, payload) {
  if (!window.raasta?.invoke) {
    throw new Error('Raasta desktop bridge unavailable. Run inside Electron.');
  }
  const result = await window.raasta.invoke(channel, payload);
  if (!result?.ok) {
    throw new Error(result?.error || 'Unknown error');
  }
  return result.data;
}

export const api = {
  getBootstrap: () => call('app:getBootstrap'),
  saveAdmin: (profile) => call('admin:save', profile),
  getAdmin: () => call('admin:get'),

  listStations: () => call('stations:list'),
  addStation: (payload) => call('stations:add', payload),
  deleteStation: (id) => call('stations:delete', id),

  listAgents: () => call('agents:list'),
  addAgent: (payload) => call('agents:add', payload),
  deleteAgent: (id) => call('agents:delete', id),

  listDrivers: () => call('drivers:list'),
  getDriver: (id) => call('drivers:get', id),
  saveDriver: (payload) => call('drivers:save', payload),
  deleteDriver: (id) => call('drivers:delete', id),
  uploadIdProof: (payload) => call('drivers:uploadIdProof', payload),

  listFields: () => call('fields:list'),
  addField: (name) => call('fields:add', name),
  deleteField: (id) => call('fields:delete', id),

  challanFilename: (date, station) => call('challans:filename', { date, station }),
  saveChallan: (payload) => call('challans:save', payload),
  getChallan: (id) => call('challans:get', id),
  listChallans: (filters) => call('challans:list', filters),
  findChallan: (station, date) => call('challans:find', { station, date }),
  findChallanByAgent: (agent, date) => call('challans:findByAgent', { agent, date }),
  listChallansByMonth: (month) => call('challans:listByMonth', month),
  deleteChallan: (id) => call('challans:delete', id),
  searchChallans: (filters) => call('challans:search', filters),

  receivePayment: (payload) => call('payments:receive', payload),
  listReceipts: () => call('payments:listReceipts'),
  updateReceipt: (row) => call('payments:update', row),
  deleteReceipt: (id) => call('payments:delete', id),

  listDriverPayments: () => call('driverPayments:list'),
  saveDriverPayments: (rows) => call('driverPayments:saveMany', rows),
  updateDriverPayment: (row) => call('driverPayments:update', row),
  deleteDriverPayment: (id) => call('driverPayments:delete', id),
  driverStatement: (driverId, month) => call('driverPayments:statement', { driverId, month }),

  exportZip: () => call('backup:exportZip'),
  chooseBackupFolder: () => call('backup:chooseFolder'),
  chooseRestoreFile: () => call('backup:chooseRestoreFile'),
  createBackup: (payload) => call('backup:create', payload),
  restoreBackup: (path) => call('backup:restore', { path }),
  emailBackupNow: () => call('backup:emailNow'),
  sundayCheck: () => call('backup:sundayCheck'),
  print: () => call('print:silent'),
};

export const PURPOSES = ['Diesel', 'Repair', 'Salary', 'Misc'];

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function monthISO(date = new Date()) {
  return date.toISOString().slice(0, 7);
}

export function money(n) {
  const v = Number(n) || 0;
  return v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
