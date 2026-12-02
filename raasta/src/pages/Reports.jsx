import { useEffect, useState } from 'react';
import { api, money } from '../lib/api';
import Message from '../components/Message';

export default function Reports({ companyHeader }) {
  const [stations, setStations] = useState([]);
  const [agents, setAgents] = useState([]);
  const [filters, setFilters] = useState({
    date_from: '',
    date_to: '',
    party_name: '',
    agent_name: '',
    month: '',
    station_name: '',
    truck_number: '',
  });
  const [rows, setRows] = useState([]);
  const [err, setErr] = useState('');

  useEffect(() => {
    Promise.all([api.listStations(), api.listAgents()])
      .then(([s, a]) => {
        setStations(s);
        setAgents(a);
      })
      .catch((e) => setErr(e.message));
  }, []);

  const set = (key) => (e) => setFilters((f) => ({ ...f, [key]: e.target.value }));

  async function run() {
    setErr('');
    try {
      setRows(await api.searchChallans(filters));
    } catch (error) {
      setErr(error.message);
    }
  }

  return (
    <div className="panel stack">
      <h2>Generate Reports</h2>
      <p className="subtitle">Filter by date range, party, agent, month, station, or truck number.</p>
      <Message type="error">{err}</Message>
      <div className="toolbar no-print">
        <div className="field">
          <label>From date</label>
          <input type="date" value={filters.date_from} onChange={set('date_from')} />
        </div>
        <div className="field">
          <label>To date</label>
          <input type="date" value={filters.date_to} onChange={set('date_to')} />
        </div>
        <div className="field">
          <label>Month</label>
          <input type="month" value={filters.month} onChange={set('month')} />
        </div>
        <div className="field">
          <label>Party name</label>
          <input value={filters.party_name} onChange={set('party_name')} />
        </div>
        <div className="field">
          <label>Agent</label>
          <select value={filters.agent_name} onChange={set('agent_name')}>
            <option value="">Any</option>
            {agents.map((a) => (
              <option key={a.id}>{a.name}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Station</label>
          <select value={filters.station_name} onChange={set('station_name')}>
            <option value="">Any</option>
            {stations.map((s) => (
              <option key={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Truck number</label>
          <input value={filters.truck_number} onChange={set('truck_number')} />
        </div>
        <button className="btn" type="button" onClick={run}>
          Run report
        </button>
        <button className="btn secondary" type="button" onClick={() => window.print()}>
          Print
        </button>
      </div>

      <div className="print-header">
        <h3 style={{ margin: 0 }}>{companyHeader || 'SAI ASHOK TRANSPORT'}</h3>
        <p className="muted">Challan report</p>
      </div>

      <div className="table-wrap">
        <table className="sheet">
          <thead>
            <tr>
              <th>Filename</th>
              <th>Date</th>
              <th>From</th>
              <th>To</th>
              <th>Truck</th>
              <th>Driver</th>
              <th>Agent</th>
              <th>Amount</th>
              <th>Received</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.filename}</td>
                <td>{r.challan_date}</td>
                <td>{r.from_station}</td>
                <td>{r.to_station}</td>
                <td>{r.truck_number}</td>
                <td>{r.driver_name}</td>
                <td>{r.agent_name}</td>
                <td>{money(r.total_amount)}</td>
                <td>{money(r.total_received)}</td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={9} className="muted">
                  No rows. Adjust filters and run report.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
