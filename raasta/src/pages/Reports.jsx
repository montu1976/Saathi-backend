import { useEffect, useMemo, useState } from 'react';
import { api, money, todayISO } from '../lib/api';
import Message from '../components/Message';
import PrintPreview from '../components/PrintPreview';
import ReportPrintSheet from '../components/ReportPrintSheet';
import { MONTH_NAMES } from '../lib/letterhead';

export default function Reports() {
  const currentYear = new Date().getFullYear();
  const years = useMemo(() => {
    const list = [];
    for (let y = currentYear + 1; y >= currentYear - 10; y -= 1) list.push(y);
    return list;
  }, [currentYear]);

  const [stations, setStations] = useState([]);
  const [agents, setAgents] = useState([]);
  const [filters, setFilters] = useState({
    date_from: todayISO(),
    date_to: '',
    party_name: '',
    agent_name: '',
    month: '',
    station_name: '',
    truck_number: '',
  });
  const [monthYear, setMonthYear] = useState(String(currentYear));
  const [monthNum, setMonthNum] = useState('');
  const [rows, setRows] = useState([]);
  const [err, setErr] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    Promise.all([api.listStations(), api.listAgents()])
      .then(([s, a]) => {
        setStations(s);
        setAgents(a);
      })
      .catch((e) => setErr(e.message));
  }, []);

  useEffect(() => {
    if (monthYear && monthNum) {
      setFilters((f) => ({ ...f, month: `${monthYear}-${monthNum}` }));
    } else {
      setFilters((f) => ({ ...f, month: '' }));
    }
  }, [monthYear, monthNum]);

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
      <Message type="error">{err}</Message>
      <div className="toolbar no-print">
        <div className="field">
          <label>Date From</label>
          <input type="date" value={filters.date_from} onChange={set('date_from')} />
        </div>
        <div className="field">
          <label>Date To</label>
          <input type="date" value={filters.date_to} onChange={set('date_to')} />
        </div>
        <div className="field month-picker">
          <label>Month</label>
          <select value={monthYear} onChange={(e) => setMonthYear(e.target.value)}>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <div className="month-grid">
            {MONTH_NAMES.map((name, index) => {
              const value = String(index + 1).padStart(2, '0');
              return (
                <button
                  key={name}
                  type="button"
                  className={`btn month-btn ${monthNum === value ? 'active' : ''}`}
                  onClick={() => setMonthNum((prev) => (prev === value ? '' : value))}
                >
                  {name.slice(0, 3)}
                </button>
              );
            })}
          </div>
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
        <button className="btn secondary" type="button" onClick={() => setPreviewOpen(true)} disabled={!rows.length}>
          Print preview
        </button>
      </div>

      <div className="table-wrap">
        <table className="sheet">
          <thead>
            <tr>
              <th>S.No</th>
              <th>Challan No</th>
              <th>Date</th>
              <th>From</th>
              <th>To</th>
              <th>Truck</th>
              <th>Driver</th>
              <th>Agent</th>
              <th>Total</th>
              <th>Received</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, index) => (
              <tr key={r.id}>
                <td>{index + 1}</td>
                <td>{r.filename}</td>
                <td>{r.challan_date}</td>
                <td>{r.from_station}</td>
                <td>{r.to_station}</td>
                <td>{r.truck_number}</td>
                <td>{r.driver_name}</td>
                <td>{r.agent_name}</td>
                <td className="money">{money(r.total_amount)}</td>
                <td className="money">{money(r.total_received)}</td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={10} className="muted">
                  No rows.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <PrintPreview open={previewOpen} title="Report print preview" onClose={() => setPreviewOpen(false)}>
        <ReportPrintSheet rows={rows} filters={filters} />
      </PrintPreview>
    </div>
  );
}
