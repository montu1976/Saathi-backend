import { useEffect, useMemo, useState } from 'react';
import { api, PURPOSES, todayISO, money } from '../lib/api';
import Message from '../components/Message';
import IconButton, { EditIcon, DeleteIcon } from '../components/IconButton';
import Toast from '../components/Toast';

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
  const [recent, setRecent] = useState([]);
  const [editing, setEditing] = useState(null);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [toast, setToast] = useState('');

  async function loadRecent() {
    setRecent(await api.listDriverPayments());
  }

  useEffect(() => {
    Promise.all([api.listDrivers(), api.listDriverPayments()])
      .then(([d, r]) => {
        setDrivers(d);
        setRecent(r);
      })
      .catch((e) => setErr(e.message));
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
      setToast('Payments saved');
      if (mode === 'driver') setDriverRows([emptyDriverRow()]);
      else setCompanyRows([emptyCompanyRow()]);
      await loadRecent();
    } catch (error) {
      setErr(error.message);
    }
  }

  async function removePayment(row) {
    if (!confirm('Do you really want to delete this payment?')) return;
    try {
      await api.deleteDriverPayment(row.id);
      setToast('Payment deleted');
      await loadRecent();
    } catch (error) {
      setErr(error.message);
    }
  }

  async function saveEdit(e) {
    e.preventDefault();
    try {
      await api.updateDriverPayment({
        ...editing,
        driver_id: Number(editing.driver_id),
        amount_collected: Number(editing.amount_collected) || 0,
        retain1_amount: Number(editing.retain1_amount) || 0,
        retain2_amount: Number(editing.retain2_amount) || 0,
        amount_to_company: Number(editing.amount_to_company) || 0,
        amount_given: Number(editing.amount_given) || 0,
      });
      setEditing(null);
      setToast('Payment updated');
      await loadRecent();
    } catch (error) {
      setErr(error.message);
    }
  }

  return (
    <div className="panel stack page-enter">
      <h2>Enter Payments</h2>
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

      <h3 style={{ margin: '0.5rem 0 0' }}>Recent payments</h3>
      <div className="table-wrap">
        <table className="sheet">
          <thead>
            <tr>
              <th>Date</th>
              <th>Driver</th>
              <th>Mode</th>
              <th>Amount</th>
              <th>Purpose / retain</th>
              <th style={{ width: 100 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {recent.map((r) => (
              <tr key={r.id}>
                <td>{r.payment_date}</td>
                <td>{r.driver_name || r.driver_id}</td>
                <td>{r.mode}</td>
                <td className="money">
                  {r.mode === 'driver'
                    ? money(r.amount_collected)
                    : money(r.amount_given)}
                </td>
                <td>
                  {r.mode === 'driver'
                    ? `${r.retain1_purpose || '—'} / ${r.retain2_purpose || '—'}`
                    : r.purpose || '—'}
                </td>
                <td>
                  <div className="icon-row">
                    <IconButton title="Edit" onClick={() => setEditing({ ...r, driver_id: String(r.driver_id) })}>
                      <EditIcon />
                    </IconButton>
                    <IconButton title="Delete" variant="danger" onClick={() => removePayment(r)}>
                      <DeleteIcon />
                    </IconButton>
                  </div>
                </td>
              </tr>
            ))}
            {!recent.length && (
              <tr>
                <td colSpan={6} className="muted">
                  No payments yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="modal-overlay no-print">
          <form className="modal-sheet calc-card stack" onSubmit={saveEdit}>
            <h3 style={{ margin: 0 }}>Edit payment</h3>
            <div className="field">
              <label>Driver</label>
              <select
                value={editing.driver_id}
                onChange={(e) => setEditing({ ...editing, driver_id: e.target.value })}
              >
                {driverOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Date</label>
              <input
                type="date"
                value={editing.payment_date}
                onChange={(e) => setEditing({ ...editing, payment_date: e.target.value })}
              />
            </div>
            {editing.mode === 'driver' ? (
              <>
                <div className="field">
                  <label>Amount collected</label>
                  <input
                    type="number"
                    value={editing.amount_collected}
                    onChange={(e) => setEditing({ ...editing, amount_collected: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Retain #1</label>
                  <input
                    type="number"
                    value={editing.retain1_amount}
                    onChange={(e) => setEditing({ ...editing, retain1_amount: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Purpose #1</label>
                  <select
                    value={editing.retain1_purpose || 'Diesel'}
                    onChange={(e) => setEditing({ ...editing, retain1_purpose: e.target.value })}
                  >
                    {PURPOSES.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Retain #2</label>
                  <input
                    type="number"
                    value={editing.retain2_amount}
                    onChange={(e) => setEditing({ ...editing, retain2_amount: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Purpose #2</label>
                  <select
                    value={editing.retain2_purpose || 'Misc'}
                    onChange={(e) => setEditing({ ...editing, retain2_purpose: e.target.value })}
                  >
                    {PURPOSES.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </div>
              </>
            ) : (
              <>
                <div className="field">
                  <label>Amount given</label>
                  <input
                    type="number"
                    value={editing.amount_given}
                    onChange={(e) => setEditing({ ...editing, amount_given: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Purpose</label>
                  <select
                    value={editing.purpose || 'Diesel'}
                    onChange={(e) => setEditing({ ...editing, purpose: e.target.value })}
                  >
                    {PURPOSES.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </div>
              </>
            )}
            <div className="row-actions">
              <button className="btn" type="submit">
                Save
              </button>
              <button className="btn ghost" type="button" onClick={() => setEditing(null)}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
      <Toast message={toast} onClose={() => setToast('')} />
    </div>
  );
}
