import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import Message from '../components/Message';

const blank = {
  name: '',
  phone: '',
  address: '',
  date_joined: '',
  salary: '',
  driver_id: '',
  id_proof_path: '',
};

export default function DriversInput() {
  const [form, setForm] = useState(blank);
  const [rows, setRows] = useState([]);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [editingId, setEditingId] = useState(null);

  async function load() {
    setRows(await api.listDrivers());
  }

  useEffect(() => {
    load().catch((e) => setErr(e.message));
  }, []);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function onFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    let binary = '';
    bytes.forEach((b) => {
      binary += String.fromCharCode(b);
    });
    const dataBase64 = btoa(binary);
    const path = await api.uploadIdProof({
      driverId: editingId || 'new',
      fileName: file.name,
      dataBase64,
    });
    setForm((f) => ({ ...f, id_proof_path: path }));
    setMsg(`ID proof saved: ${file.name}`);
  }

  async function save(e) {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await api.saveDriver({
        ...form,
        id: editingId || undefined,
        salary: Number(form.salary) || 0,
      });
      setForm(blank);
      setEditingId(null);
      await load();
      setMsg('Driver saved.');
    } catch (error) {
      setErr(error.message);
    }
  }

  function edit(row) {
    setEditingId(row.id);
    setForm({
      name: row.name || '',
      phone: row.phone || '',
      address: row.address || '',
      date_joined: row.date_joined || '',
      salary: row.salary ?? '',
      driver_id: row.driver_id || '',
      id_proof_path: row.id_proof_path || '',
    });
  }

  async function remove(id) {
    if (!confirm('Delete this driver?')) return;
    await api.deleteDriver(id);
    await load();
  }

  return (
    <div className="panel stack">
      <h2>Input Driver Details</h2>
      <p className="subtitle">Name and phone are mandatory. ID proof accepts image or PDF.</p>
      <Message type="error">{err}</Message>
      <Message type="ok">{msg}</Message>
      <form className="stack" onSubmit={save}>
        <div className="grid-2">
          <div className="field">
            <label>Name *</label>
            <input value={form.name} onChange={set('name')} required />
          </div>
          <div className="field">
            <label>Phone *</label>
            <input value={form.phone} onChange={set('phone')} required />
          </div>
          <div className="field">
            <label>Address</label>
            <input value={form.address} onChange={set('address')} />
          </div>
          <div className="field">
            <label>Date joined</label>
            <input type="date" value={form.date_joined} onChange={set('date_joined')} />
          </div>
          <div className="field">
            <label>Salary</label>
            <input type="number" step="0.01" value={form.salary} onChange={set('salary')} />
          </div>
          <div className="field">
            <label>ID</label>
            <input value={form.driver_id} onChange={set('driver_id')} />
          </div>
          <div className="field">
            <label>Upload ID proof</label>
            <input type="file" accept="image/*,.pdf,application/pdf" onChange={onFile} />
          </div>
        </div>
        {form.id_proof_path && <p className="muted">Stored proof: {form.id_proof_path}</p>}
        <div className="row-actions">
          <button className="btn" type="submit">
            {editingId ? 'Update driver' : 'Save driver'}
          </button>
          {editingId && (
            <button
              className="btn secondary"
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(blank);
              }}
            >
              Cancel edit
            </button>
          )}
        </div>
      </form>
      <div className="table-wrap">
        <table className="sheet">
          <thead>
            <tr>
              <th>Name</th>
              <th>Phone</th>
              <th>Salary</th>
              <th>Joined</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.name}</td>
                <td>{r.phone}</td>
                <td>{r.salary}</td>
                <td>{r.date_joined || '—'}</td>
                <td className="row-actions">
                  <button className="btn secondary" type="button" onClick={() => edit(r)}>
                    Edit
                  </button>
                  <button className="btn danger" type="button" onClick={() => remove(r.id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
