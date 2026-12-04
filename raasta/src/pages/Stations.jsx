import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import Message from '../components/Message';

export default function Stations() {
  const [rows, setRows] = useState([]);
  const [name, setName] = useState('');
  const [type, setType] = useState('both');
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  async function load() {
    setRows(await api.listStations());
  }

  useEffect(() => {
    load().catch((e) => setErr(e.message));
  }, []);

  async function add(e) {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      setRows(await api.addStation({ name, type }));
      setName('');
      setMsg('Station added. Available in From/To dropdowns on Create Challan.');
    } catch (error) {
      setErr(error.message);
    }
  }

  async function remove(id) {
    if (!confirm('Delete this station?')) return;
    setRows(await api.deleteStation(id));
  }

  return (
    <div className="panel stack">
      <h2>Input Station Names</h2>
      <p className="subtitle">Stations feed From Station and To Station dropdowns when creating challans.</p>
      <Message type="error">{err}</Message>
      <Message type="ok">{msg}</Message>
      <form className="toolbar" onSubmit={add}>
        <div className="field">
          <label>Station name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div className="field">
          <label>Use as</label>
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="both">From &amp; To</option>
            <option value="from">From only</option>
            <option value="to">To only</option>
          </select>
        </div>
        <button className="btn" type="submit">
          Add station
        </button>
      </form>
      <div className="table-wrap">
        <table className="sheet">
          <thead>
            <tr>
              <th>Name</th>
              <th>Type</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.name}</td>
                <td>{r.type}</td>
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
                  No stations yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
