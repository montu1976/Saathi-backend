import { useEffect, useState } from 'react';
import { api, todayISO, money } from '../lib/api';
import Message from '../components/Message';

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
        setMsg(`Payment applied to challan ${result.applied.filename} (field 11).`);
      } else {
        setMsg('Payment recorded. No matching challan for station+date; receipt saved for reference.');
      }
      setAmount('');
      setReceipts(await api.listReceipts());
    } catch (error) {
      setErr(error.message);
    }
  }

  return (
    <div className="panel stack">
      <h2>Payment Received</h2>
      <p className="subtitle">
        Station + date apply the amount into Payment Received (field 11) on the matching challan. At least Station or Agent is required.
      </p>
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
            </tr>
          </thead>
          <tbody>
            {receipts.map((r) => (
              <tr key={r.id}>
                <td>{r.receipt_date}</td>
                <td>{r.station_name || '—'}</td>
                <td>{r.agent_name || '—'}</td>
                <td>{money(r.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
