import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import Message from '../components/Message';

export default function EditFields() {
  const [unlocked, setUnlocked] = useState(false);
  const [password, setPassword] = useState('');
  const [fields, setFields] = useState([]);
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (unlocked) api.listFields().then(setFields).catch((e) => setErr(e.message));
  }, [unlocked]);

  function unlock(e) {
    e.preventDefault();
    setErr('');
    if (password !== 'admin') {
      setErr('Incorrect password.');
      return;
    }
    setUnlocked(true);
  }

  async function add(e) {
    e.preventDefault();
    setErr('');
    setMsg('');
    if (!confirm('Add this field? It will apply only to future challans.')) return;
    try {
      setFields(await api.addField(name));
      setName('');
      setMsg('Field added for future challans.');
    } catch (error) {
      setErr(error.message);
    }
  }

  async function remove(id, fieldName) {
    if (!confirm(`Delete field “${fieldName}”? Existing challans keep their saved values; new challans will not show this field.`)) {
      return;
    }
    setFields(await api.deleteField(id));
    setMsg('Field deleted for future challans.');
  }

  if (!unlocked) {
    return (
      <form className="panel stack" onSubmit={unlock} style={{ maxWidth: 420 }}>
        <h2>Edit Fields (Admin)</h2>
        <p className="subtitle">Enter admin password to manage custom challan fields.</p>
        <Message type="error">{err}</Message>
        <div className="field">
          <label>Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus />
        </div>
        <button className="btn" type="submit">
          Unlock
        </button>
      </form>
    );
  }

  return (
    <div className="panel stack">
      <h2>Edit Fields (Admin)</h2>
      <p className="subtitle">Add or delete custom fields by name. Changes apply only to future challans.</p>
      <Message type="error">{err}</Message>
      <Message type="ok">{msg}</Message>
      <form className="toolbar" onSubmit={add}>
        <div className="field">
          <label>Field name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <button className="btn" type="submit">
          Add field
        </button>
      </form>
      <div className="table-wrap">
        <table className="sheet">
          <thead>
            <tr>
              <th>Field</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {fields.map((f) => (
              <tr key={f.id}>
                <td>{f.name}</td>
                <td>
                  <button className="btn danger" type="button" onClick={() => remove(f.id, f.name)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {!fields.length && (
              <tr>
                <td colSpan={2} className="muted">
                  No custom fields.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
