import { useEffect, useState } from 'react';
import { api, money, monthISO } from '../lib/api';
import Message from '../components/Message';
import PrintPreview from '../components/PrintPreview';
import DriverPrintSheet from '../components/DriverPrintSheet';
import LetterheadBlock from '../components/LetterheadBlock';

export default function ViewDriver() {
  const [drivers, setDrivers] = useState([]);
  const [driverId, setDriverId] = useState('');
  const [month, setMonth] = useState(monthISO());
  const [statement, setStatement] = useState(null);
  const [err, setErr] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    api.listDrivers().then(setDrivers).catch((e) => setErr(e.message));
  }, []);

  async function load({ openPrint = true } = {}) {
    setErr('');
    if (!driverId) {
      setErr('Select a driver.');
      return;
    }
    try {
      const data = await api.driverStatement(Number(driverId), month);
      setStatement(data);
      if (openPrint) setPreviewOpen(true);
    } catch (error) {
      setErr(error.message);
    }
  }

  const purposeEntries = Object.entries(statement?.totals?.byPurpose || {});

  return (
    <div className="panel stack page-enter">
      <h2>View Driver</h2>
      <div className="toolbar no-print">
        <div className="field">
          <label>Driver</label>
          <select value={driverId} onChange={(e) => setDriverId(e.target.value)}>
            <option value="">Select driver</option>
            {drivers.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Month</label>
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        </div>
        <button className="btn" type="button" onClick={() => load({ openPrint: true })}>
          Load &amp; print
        </button>
        <button
          className="btn secondary"
          type="button"
          onClick={() => setPreviewOpen(true)}
          disabled={!statement}
        >
          Print preview
        </button>
      </div>
      <Message type="error">{err}</Message>
      {statement && (
        <div className="stack">
          <div className="print-header invoice-sheet" style={{ padding: '0.85rem 1rem' }}>
            <LetterheadBlock />
            <p className="muted" style={{ margin: '0.35rem 0 0', textAlign: 'center' }}>
              Driver monthly statement — {statement.month}
            </p>
          </div>
          <div className="grid-2">
            <div>
              <strong>{statement.driver.name}</strong>
              <div className="muted">Phone: {statement.driver.phone}</div>
            </div>
            <div>
              <div>
                Monthly salary: ₹ <span className="money">{money(statement.totals.monthlySalary)}</span>
              </div>
              <div>
                Balance salary left: ₹ <span className="money">{money(statement.totals.balanceSalaryLeft)}</span>
              </div>
            </div>
          </div>

          <div className="purpose-totals">
            <h3 style={{ margin: '0 0 0.5rem', fontSize: '1rem' }}>Totals by purpose</h3>
            <div className="purpose-grid">
              {purposeEntries.map(([name, value]) => (
                <div key={name} className="purpose-chip">
                  <span>{name}</span>
                  <strong className="money">₹ {money(value)}</strong>
                </div>
              ))}
              {!purposeEntries.length && <div className="muted">No purpose totals this month.</div>}
            </div>
          </div>

          <div className="table-wrap">
            <table className="sheet">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Mode</th>
                  <th>Stop</th>
                  <th>Collected</th>
                  <th>Retained</th>
                  <th>To company / Given</th>
                  <th>Purpose</th>
                </tr>
              </thead>
              <tbody>
                {statement.payments.map((p) => (
                  <tr key={p.id}>
                    <td>{p.payment_date}</td>
                    <td>{p.mode}</td>
                    <td>{p.stop_name || '—'}</td>
                    <td className="money">{p.mode === 'driver' ? money(p.amount_collected) : '—'}</td>
                    <td className="money">
                      {p.mode === 'driver'
                        ? `${money(p.retain1_amount)} (${p.retain1_purpose || '—'}) / ${money(p.retain2_amount)} (${
                            p.retain2_purpose || '—'
                          })`
                        : '—'}
                    </td>
                    <td className="money">
                      {p.mode === 'driver' ? money(p.amount_to_company) : money(p.amount_given)}
                    </td>
                    <td>{p.mode === 'company' ? p.purpose : '—'}</td>
                  </tr>
                ))}
                {!statement.payments.length && (
                  <tr>
                    <td colSpan={7} className="muted">
                      No payments this month.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="grid-2">
            <div>
              Money collected: ₹ <span className="money">{money(statement.totals.moneyCollected)}</span>
            </div>
            <div>
              Amount retained: ₹ <span className="money">{money(statement.totals.amountRetained)}</span>
            </div>
            <div>
              Owed / net: ₹ <span className="money">{money(statement.totals.owed)}</span>
            </div>
            <div>
              Received as salary: ₹ <span className="money">{money(statement.totals.receivedAsSalary)}</span>
            </div>
            <div>
              Received as other purposes: ₹{' '}
              <span className="money">{money(statement.totals.receivedAsOther)}</span>
            </div>
            <div className="balance-hl" style={{ padding: '0.4rem 0.6rem', borderRadius: 8 }}>
              Balance salary left: ₹ <span className="money">{money(statement.totals.balanceSalaryLeft)}</span>
            </div>
          </div>
        </div>
      )}

      <PrintPreview open={previewOpen} title="Driver statement print preview" onClose={() => setPreviewOpen(false)}>
        <DriverPrintSheet statement={statement} />
      </PrintPreview>
    </div>
  );
}
