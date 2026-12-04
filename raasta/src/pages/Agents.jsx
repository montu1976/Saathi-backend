import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import Message from '../components/Message';

export default function Agents() {
  const [rows, setRows] = useState([]);
  const [stations, setStations] = useState([]);
  const [name, setName] = useState('');
  const [stationId, setStationId] = useState('');
  const [err, setErr] = useState('');

  async function load() {
    const [a, s] = await Promise.all([api.listAgents(), api.listStations()]);
    setRows(a);
    setStations(s);
  }

  useEffect(() => {
    load().catch((e) => setErr(e.message));
  }, []);

  async function add(e) {
    e.preventDefault();
    setErr('');
    try {
      setRows(
        await api.addAgent({
          name,
          station_id: stationId ? Number(stationId) : null,
        })
      );
      setName('');
      setStationId('');
    } catch (error) {
      setErr(error.message);
    }
  }

  async function remove(id) {
    if (!confirm('Delete this agent?')) return;
    setRows(await api.deleteAgent(id));
  }

  return (
    <div className="panel stack">
      <h2>Input Agent Names</h2>
      <p className="subtitle">Agents appear in Payment Received, Create Challan, and Reports.</p>
      <Message type="error">{err}</Message>
      <form className="toolbar" onSubmit={add}>
        <div className="field">
          <label>Agent name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div className="field">
          <label>Station</label>
          <select value={stationId} onChange={(e) => setStationId(e.target.value)}>
            <option value="">— optional —</option>
            {stations.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <button className="btn" type="submit">
          Add agent
        </button>
      </form>
      <div className="table-wrap">
        <table className="sheet">
          <thead>
            <tr>
              <th>Agent</th>
              <th>Station</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.name}</td>
                <td>{r.station_name || r.linked_station || '—'}</td>
                <td>
                  <button className="btn danger" type="button" onClick={() => remove(r.id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={3} className="muted">
                  No agents yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
