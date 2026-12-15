const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const db = require('./db');
const backup = require('./backup');

let mainWindow;
let splashWindow = null;
let sundayTimer = null;

function userDataPath() {
  return app.getPath('userData');
}

function uploadsDir() {
  const dir = path.join(userDataPath(), 'uploads');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function appIconPath() {
  const candidates = [
    path.join(__dirname, 'icon.png'),
    path.join(__dirname, '..', 'build', 'icon.png'),
    path.join(process.resourcesPath || '', 'branding', 'icon.png'),
  ];
  return candidates.find((p) => p && fs.existsSync(p));
}

function createSplash() {
  const icon = appIconPath();
  splashWindow = new BrowserWindow({
    width: 480,
    height: 320,
    frame: false,
    resizable: false,
    movable: true,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    show: true,
    title: 'Raasta',
    backgroundColor: '#f7f8fa',
    ...(icon ? { icon } : {}),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  splashWindow.loadFile(path.join(__dirname, 'splash.html'));
}

function closeSplash() {
  if (splashWindow && !splashWindow.isDestroyed()) {
    splashWindow.close();
  }
  splashWindow = null;
}

function createWindow() {
  const icon = appIconPath();
  createSplash();

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 1024,
    minHeight: 700,
    title: 'Raasta',
    backgroundColor: '#f7f8fa',
    show: false,
    ...(icon ? { icon } : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  const reveal = () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.show();
    closeSplash();
  };

  mainWindow.once('ready-to-show', () => {
    // Keep splash visible briefly so branding registers on fast loads
    setTimeout(reveal, 700);
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

function registerIpc() {
  const wrap = (fn) => async (_event, payload) => {
    try {
      return { ok: true, data: await fn(payload) };
    } catch (err) {
      return { ok: false, error: String(err.message || err) };
    }
  };

  ipcMain.handle('app:getBootstrap', wrap(async () => ({
    hasAdmin: db.hasAdminProfile(),
    profile: db.getAdminProfile(),
    customFields: db.listCustomFields(),
    userDataPath: userDataPath(),
  })));

  ipcMain.handle('admin:save', wrap(async (payload) => db.saveAdminProfile(payload || {})));
  ipcMain.handle('admin:get', wrap(async () => db.getAdminProfile()));

  ipcMain.handle('stations:list', wrap(async () => db.listStations()));
  ipcMain.handle('stations:add', wrap(async (payload) => db.addStation(payload || {})));
  ipcMain.handle('stations:delete', wrap(async (id) => db.deleteStation(id)));

  ipcMain.handle('agents:list', wrap(async () => db.listAgents()));
  ipcMain.handle('agents:add', wrap(async (payload) => db.addAgent(payload || {})));
  ipcMain.handle('agents:delete', wrap(async (id) => db.deleteAgent(id)));

  ipcMain.handle('drivers:list', wrap(async () => db.listDrivers()));
  ipcMain.handle('drivers:get', wrap(async (id) => db.getDriver(id)));
  ipcMain.handle('drivers:save', wrap(async (payload) => db.saveDriver(payload || {})));
  ipcMain.handle('drivers:delete', wrap(async (id) => db.deleteDriver(id)));
  ipcMain.handle(
    'drivers:uploadIdProof',
    wrap(async (payload) => {
      const { driverId, fileName, dataBase64 } = payload || {};
      if (!fileName || !dataBase64) throw new Error('File required');
      const safe = String(fileName).replace(/[^a-zA-Z0-9._-]/g, '_');
      const dest = path.join(uploadsDir(), `driver-${driverId || 'new'}-${Date.now()}-${safe}`);
      fs.writeFileSync(dest, Buffer.from(dataBase64, 'base64'));
      return dest;
    })
  );

  ipcMain.handle('fields:list', wrap(async () => db.listCustomFields()));
  ipcMain.handle('fields:add', wrap(async (name) => db.addCustomField(name)));
  ipcMain.handle('fields:delete', wrap(async (id) => db.deleteCustomField(id)));

  ipcMain.handle('challans:filename', wrap(async (payload) =>
    db.challanFilename(payload.date, payload.station)
  ));
  ipcMain.handle('challans:save', wrap(async (payload) => db.saveChallan(payload || {})));
  ipcMain.handle('challans:get', wrap(async (id) => db.getChallan(id)));
  ipcMain.handle('challans:list', wrap(async (filters) => db.listChallans(filters || {})));
  ipcMain.handle('challans:find', wrap(async (payload) =>
    db.findChallanByStationDate(payload.station, payload.date)
  ));
  ipcMain.handle('challans:findByAgent', wrap(async (payload) =>
    db.findChallanByAgentDate(payload.agent, payload.date)
  ));
  ipcMain.handle('challans:listByMonth', wrap(async (month) => db.listChallansByMonth(month)));
  ipcMain.handle('challans:delete', wrap(async (id) => db.deleteChallan(id)));
  ipcMain.handle('challans:search', wrap(async (filters) => db.searchChallans(filters || {})));

  ipcMain.handle('payments:receive', wrap(async (payload) => db.applyPaymentReceived(payload || {})));
  ipcMain.handle('payments:listReceipts', wrap(async () => db.listPaymentReceipts()));
  ipcMain.handle('payments:update', wrap(async (row) => db.updatePaymentReceipt(row || {})));
  ipcMain.handle('payments:delete', wrap(async (id) => db.deletePaymentReceipt(id)));

  ipcMain.handle('driverPayments:list', wrap(async () => db.listDriverPayments()));
  ipcMain.handle('driverPayments:saveMany', wrap(async (rows) => db.saveDriverPayments(rows || [])));
  ipcMain.handle('driverPayments:update', wrap(async (row) => db.updateDriverPayment(row || {})));
  ipcMain.handle('driverPayments:delete', wrap(async (id) => db.deleteDriverPayment(id)));
  ipcMain.handle('driverPayments:statement', wrap(async (payload) =>
    db.getDriverStatement(payload.driverId, payload.month)
  ));

  ipcMain.handle(
    'backup:exportZip',
    wrap(async () => {
      const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
        title: 'Export Raasta full backup',
        defaultPath: `raasta-full-backup-${new Date().toISOString().slice(0, 10)}.zip`,
        filters: [{ name: 'Zip', extensions: ['zip'] }],
      });
      if (canceled || !filePath) return { canceled: true };
      await backup.writeBackupZip(filePath);
      return { canceled: false, path: filePath };
    })
  );

  ipcMain.handle(
    'backup:chooseFolder',
    wrap(async () => {
      const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
        title: 'Choose folder for backup files',
        properties: ['openDirectory', 'createDirectory'],
      });
      if (canceled || !filePaths?.length) return { canceled: true };
      return { canceled: false, path: filePaths[0] };
    })
  );

  ipcMain.handle(
    'backup:chooseRestoreFile',
    wrap(async () => {
      const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
        title: 'Choose Raasta full backup to restore',
        properties: ['openFile'],
        filters: [{ name: 'Raasta backup', extensions: ['zip'] }],
      });
      if (canceled || !filePaths?.length) return { canceled: true };
      return { canceled: false, path: filePaths[0] };
    })
  );

  ipcMain.handle(
    'backup:create',
    wrap(async (payload) => backup.createBackup(payload || {}))
  );

  ipcMain.handle(
    'backup:restore',
    wrap(async (payload) => backup.restoreFromFile(payload?.path))
  );

  ipcMain.handle('backup:emailNow', wrap(async () => backup.emailBackup()));
  ipcMain.handle('backup:sundayCheck', wrap(async () => backup.maybeRunSundayBackup()));

  ipcMain.handle('shell:openPath', wrap(async (p) => shell.openPath(p)));
  ipcMain.handle('print:silent', wrap(async () => {
    if (!mainWindow) return false;
    mainWindow.webContents.print({ silent: false, printBackground: true });
    return true;
  }));
}

function scheduleSundayBackupCheck() {
  const run = async () => {
    const result = await backup.maybeRunSundayBackup();
    if (mainWindow && result.ran) {
      mainWindow.webContents.send('backup:status', result);
    } else if (mainWindow && result.reason === 'error') {
      mainWindow.webContents.send('backup:status', result);
    }
  };
  run();
  // Check every hour while app is open
  sundayTimer = setInterval(run, 60 * 60 * 1000);
}

app.whenReady().then(() => {
  db.initDb(userDataPath());
  registerIpc();
  createWindow();
  scheduleSundayBackupCheck();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (sundayTimer) clearInterval(sundayTimer);
  if (process.platform !== 'darwin') app.quit();
});
