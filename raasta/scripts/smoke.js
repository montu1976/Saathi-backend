const fs = require('fs');
const os = require('os');
const path = require('path');
const { app } = require('electron');
const db = require('../electron/db');
const backup = require('../electron/backup');

app.whenReady().then(async () => {
  try {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'raasta-'));
    db.initDb(tmp);
    db.saveAdminProfile({
      email: 'a@b.com',
      email_password: 'x',
      name: 'Admin',
      phone: '999',
      username: 'admin',
    });
    db.addStation({ name: 'Naankpara' });
    db.addStation({ name: 'Delhi' });
    db.addAgent({ name: 'Ramesh', station_name: 'Naankpara' });
    const driver = db.saveDriver({ name: 'Suresh', phone: '888', salary: 20000 });
    const fn = db.challanFilename('2026-10-15', 'Naankpara');
    if (fn !== '1510NAA26') throw new Error('filename ' + fn);
    const challan = db.saveChallan({
      from_station: 'Naankpara',
      to_station: 'Delhi',
      truck_number: 'HR55',
      driver_name: 'Suresh',
      agent_name: 'Ramesh',
      challan_date: '2026-10-15',
      total_basis: 'weight',
      items: [
        {
          item_date: '2026-10-15',
          gr_number: 'G1',
          party_name: 'Party',
          receiver: 'Recv',
          item_agent: 'Ramesh',
          packages: 10,
          contents: 'Rice',
          weight: 100,
          rate: 5,
        },
      ],
    });
    if (challan.filename !== '1510NAA26') throw new Error('saved fn');
    if (challan.totals.sumTotal !== 500) throw new Error('total amount');
    db.applyPaymentReceived({
      station_name: 'Naankpara',
      receipt_date: '2026-10-15',
      amount: 200,
      agent_name: 'Ramesh',
    });
    const after = db.getChallan(challan.id);
    if (after.totals.sumReceived !== 200) throw new Error('payment');
    if (after.totals.balanceLeft !== 300) throw new Error('balance');
    db.saveDriverPayments([
      {
        mode: 'driver',
        driver_id: driver.id,
        payment_date: '2026-10-10',
        amount_collected: 1000,
        retain1_amount: 500,
        retain1_purpose: 'Salary',
        retain2_amount: 100,
        retain2_purpose: 'Diesel',
        amount_to_company: 400,
      },
    ]);
    const st = db.getDriverStatement(driver.id, '2026-10');
    if (st.totals.receivedAsSalary !== 500) throw new Error('salary');
    if (st.totals.balanceSalaryLeft !== 19500) throw new Error('bal sal');
    const byAgent = db.findChallanByAgentDate('Ramesh', '2026-10-15');
    if (!byAgent || byAgent.id !== challan.id) throw new Error('agent find');
    const monthRows = db.listChallansByMonth('2026-10');
    if (!monthRows.length) throw new Error('month list');
    if (monthRows[0].challan_date < monthRows[monthRows.length - 1].challan_date) {
      throw new Error('month list should be newest first');
    }
    const stmt = db.getDriverStatement(driver.id, '2026-10');
    if (!stmt.totals.byPurpose || stmt.totals.byPurpose.Salary !== 500) {
      throw new Error('purpose totals');
    }
    const outDir = path.join(tmp, 'backups');
    const written = await backup.writeBackupBundle({ folderPath: outDir });
    if (!fs.existsSync(written.summaryPath) || !fs.existsSync(written.fullPath)) {
      throw new Error('backup bundle missing');
    }
    const restored = await backup.restoreFromFile(written.fullPath);
    if (!restored.ok) throw new Error('restore failed');
    const again = db.getChallan(challan.id);
    if (!again || again.filename !== '1510NAA26') throw new Error('restore data');
    console.log(
      'SMOKE_OK',
      JSON.stringify({
        fn,
        balance: after.totals.balanceLeft,
        month: monthRows.length,
        summary: written.summaryName,
        full: written.fullName,
      })
    );
    app.exit(0);
  } catch (err) {
    console.error('SMOKE_FAIL', err);
    app.exit(1);
  }
});
