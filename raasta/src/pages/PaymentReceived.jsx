import { useEffect, useState } from 'react';
import { api, todayISO, money } from '../lib/api';
import Message from '../components/Message';
import IconButton, { EditIcon, DeleteIcon } from '../components/IconButton';
import Toast from '../components/Toast';

export default function PaymentReceived() {
  const [stations, setStations] = useState([]);
  const [agents, setAgents] = useState([]);
  const [station, setStation] = useState('');
  const [agent, setAgent] = useState('');
  const [date, setDate] = useState(todayISO());
  const [amount, setAmount] = useState('');
  const [receipts, setReceipts] = useState([]);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [toast, setToast] = useState('');
  const [editing, setEditing] = useState(null);

  async function load() {
    const [s, a, r] = await Promise.all([api.listStations(), api.listAgents(), api.listReceipts()]);
    setStations(s);
    setAgents(a);
    setReceipts(r);
  }

  useEffect(() => {
    load().catch((e) => setErr(e.message));
  }, []);

  async function submit(e) {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const result = await api.receivePayment({
        station_name: station,
        agent_name: agent,
        receipt_date: date,
        amount,
      });
      if (result.applied) {
        setMsg(`Payment applied to challan ${result.applied.filename}.`);
      } else {
        setMsg('Payment recorded.');
      }
      setAmount('');
      setToast('Payment saved');
      setReceipts(await api.listReceipts());
    } catch (error) {
      setErr(error.message);
    }
  }

  async function saveEdit(e) {
    e.preventDefault();
    setErr('');
    try {
      await api.updateReceipt({
        ...editing,
        amount: Number(editing.amount) || 0,
      });
      setEditing(null);
      setToast('Payment updated');
      setReceipts(await api.listReceipts());
    } catch (error) {
      setErr(error.message);
    }
  }

  async function remove(row) {
    if (!confirm('Do you really want to delete this payment?')) return;
    try {
      await api.deleteReceipt(row.id);
      setToast('Payment deleted');
      setReceipts(await api.listReceipts());
    } catch (error) {
      setErr(error.message);
    }
  }

  return (
    <div className="panel stack page-enter">
      <h2>Payment Received</h2>
      <Message type="error">{err}</Message>
      <Message type="ok">{msg}</Message>
      <form className="toolbar" onSubmit={submit}>
        <div className="field">
          <label>Station</label>
          <select value={station} onChange={(e) => setStation(e.target.value)}>
            <option value="">—</option>
            {stations.map((s) => (
              <option key={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Date *</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </div>
        <div className="field">
          <label>Amount *</label>
          <input type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </div>
        <div className="field">
          <label>Agent</label>
          <select value={agent} onChange={(e) => setAgent(e.target.value)}>
            <option value="">—</option>
            {agents.map((a) => (
              <option key={a.id}>{a.name}</option>
            ))}
          </select>
        </div>
        <button className="btn" type="submit">
          Apply payment
        </button>
      </form>
      <div className="table-wrap">
        <table className="sheet">
          <thead>
            <tr>
              <th>Date</th>
              <th>Station</th>
              <th>Agent</th>
              <th>Amount</th>
              <th style={{ width: 100 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {receipts.map((r) => (
              <tr key={r.id}>
                <td>{r.receipt_date}</td>
                <td>{r.station_name || '—'}</td>
                <td>{r.agent_name || '—'}</td>
                <td className="money">{money(r.amount)}</td>
                <td>
                  <div className="icon-row">
                    <IconButton
                      title="Edit"
                      onClick={() =>
                        setEditing({
                          id: r.id,
                          station_name: r.station_name || '',
                          receipt_date: r.receipt_date,
                          amount: r.amount,
                          agent_name: r.agent_name || '',
                        })
                      }
                    >
                      <EditIcon />
                    </IconButton>
                    <IconButton title="Delete" variant="danger" onClick={() => remove(r)}>
                      <DeleteIcon />
                    </IconButton>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="modal-overlay no-print">
          <form className="modal-sheet calc-card stack" onSubmit={saveEdit}>
            <h3 style={{ margin: 0 }}>Edit payment</h3>
            <div className="field">
              <label>Station</label>
              <input value={editing.station_name} onChange={(e) => setEditing({ ...editing, station_name: e.target.value })} />
            </div>
            <div className="field">
              <label>Date</label>
              <input
                type="date"
                value={editing.receipt_date}
                onChange={(e) => setEditing({ ...editing, receipt_date: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Amount</label>
              <input
                type="number"
                step="0.01"
                value={editing.amount}
                onChange={(e) => setEditing({ ...editing, amount: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Agent</label>
              <input value={editing.agent_name} onChange={(e) => setEditing({ ...editing, agent_name: e.target.value })} />
            </div>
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
