import { useEffect, useMemo, useState } from 'react';
import { api, PURPOSES, todayISO } from '../lib/api';
import Message from '../components/Message';

function emptyDriverRow() {
  return {
    mode: 'driver',
    driver_id: '',
    payment_date: todayISO(),
    stop_name: '',
    amount_collected: '',
    retain1_amount: '',
    retain1_purpose: 'Diesel',
    retain2_amount: '',
    retain2_purpose: 'Misc',
    amount_to_company: '',
  };
}

function emptyCompanyRow() {
  return {
    mode: 'company',
    driver_id: '',
    payment_date: todayISO(),
    amount_given: '',
    purpose: 'Diesel',
  };
}

export default function DriverPayments() {
  const [mode, setMode] = useState('driver');
  const [drivers, setDrivers] = useState([]);
  const [driverRows, setDriverRows] = useState([emptyDriverRow()]);
  const [companyRows, setCompanyRows] = useState([emptyCompanyRow()]);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api.listDrivers().then(setDrivers).catch((e) => setErr(e.message));
  }, []);

  const active = mode === 'driver' ? driverRows : companyRows;
  const setActive = mode === 'driver' ? setDriverRows : setCompanyRows;

  function updateRow(index, key, value) {
    setActive((rows) => rows.map((r, i) => (i === index ? { ...r, [key]: value } : r)));
  }

  function addRow() {
    setActive((rows) => [...rows, mode === 'driver' ? emptyDriverRow() : emptyCompanyRow()]);
  }

  function removeRow(index) {
    setActive((rows) => rows.filter((_, i) => i !== index));
  }

  const driverOptions = useMemo(
    () => drivers.map((d) => ({ value: String(d.id), label: d.name })),
    [drivers]
  );

  async function save() {
    setErr('');
    setMsg('');
    const rows = (mode === 'driver' ? driverRows : companyRows)
      .filter((r) => r.driver_id)
      .map((r) => ({ ...r, driver_id: Number(r.driver_id), mode }));
    if (!rows.length) {
      setErr('Add at least one row with a driver selected.');
      return;
    }
    try {
      await api.saveDriverPayments(rows);
      setMsg(`Saved ${rows.length} payment row(s).`);
      if (mode === 'driver') setDriverRows([emptyDriverRow()]);
      else setCompanyRows([emptyCompanyRow()]);
    } catch (error) {
      setErr(error.message);
    }
  }

  return (
    <div className="panel stack">
      <h2>Enter Payments</h2>
      <p className="subtitle">Driver mode is spreadsheet-like with two retain heads. Company mode records amounts given to drivers.</p>
      <div className="toolbar no-print">
        <button className={`btn ${mode === 'driver' ? '' : 'secondary'}`} type="button" onClick={() => setMode('driver')}>
          Driver
        </button>
        <button className={`btn ${mode === 'company' ? '' : 'secondary'}`} type="button" onClick={() => setMode('company')}>
          Company
        </button>
        <button className="btn secondary" type="button" onClick={addRow}>
          Add row
        </button>
        <button className="btn" type="button" onClick={save}>
          Save payments
        </button>
      </div>
      <Message type="error">{err}</Message>
      <Message type="ok">{msg}</Message>
      <div className="table-wrap">
        {mode === 'driver' ? (
          <table className="sheet">
            <thead>
              <tr>
                <th>Driver name</th>
                <th>Date</th>
                <th>Stop Name</th>
                <th>Amount collected</th>
                <th>Retained #1</th>
                <th>Purpose #1</th>
                <th>Retained #2</th>
                <th>Purpose #2</th>
                <th>Given to company</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {driverRows.map((row, index) => (
                <tr key={index}>
                  <td>
                    <select value={row.driver_id} onChange={(e) => updateRow(index, 'driver_id', e.target.value)}>
                      <option value="">Select</option>
                      {driverOptions.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input type="date" value={row.payment_date} onChange={(e) => updateRow(index, 'payment_date', e.target.value)} />
                  </td>
                  <td>
                    <input value={row.stop_name} onChange={(e) => updateRow(index, 'stop_name', e.target.value)} />
                  </td>
                  <td>
                    <input type="number" value={row.amount_collected} onChange={(e) => updateRow(index, 'amount_collected', e.target.value)} />
                  </td>
                  <td>
                    <input type="number" value={row.retain1_amount} onChange={(e) => updateRow(index, 'retain1_amount', e.target.value)} />
                  </td>
                  <td>
                    <select value={row.retain1_purpose} onChange={(e) => updateRow(index, 'retain1_purpose', e.target.value)}>
                      {PURPOSES.map((p) => (
                        <option key={p}>{p}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input type="number" value={row.retain2_amount} onChange={(e) => updateRow(index, 'retain2_amount', e.target.value)} />
                  </td>
                  <td>
                    <select value={row.retain2_purpose} onChange={(e) => updateRow(index, 'retain2_purpose', e.target.value)}>
                      {PURPOSES.map((p) => (
                        <option key={p}>{p}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input type="number" value={row.amount_to_company} onChange={(e) => updateRow(index, 'amount_to_company', e.target.value)} />
                  </td>
                  <td>
                    <button className="btn danger" type="button" onClick={() => removeRow(index)}>
                      ×
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="sheet">
            <thead>
              <tr>
                <th>Driver name</th>
                <th>Date</th>
                <th>Amount given</th>
                <th>Purpose</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {companyRows.map((row, index) => (
                <tr key={index}>
                  <td>
                    <select value={row.driver_id} onChange={(e) => updateRow(index, 'driver_id', e.target.value)}>
                      <option value="">Select</option>
                      {driverOptions.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input type="date" value={row.payment_date} onChange={(e) => updateRow(index, 'payment_date', e.target.value)} />
                  </td>
                  <td>
                    <input type="number" value={row.amount_given} onChange={(e) => updateRow(index, 'amount_given', e.target.value)} />
                  </td>
                  <td>
                    <select value={row.purpose} onChange={(e) => updateRow(index, 'purpose', e.target.value)}>
                      {PURPOSES.map((p) => (
                        <option key={p}>{p}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <button className="btn danger" type="button" onClick={() => removeRow(index)}>
                      ×
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
