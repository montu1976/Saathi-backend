import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import Message from '../components/Message';

export default function Settings() {
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.getAdmin().then(setForm).catch((e) => setErr(e.message));
  }, []);

  if (!form) {
    return (
      <div className="panel">
        <h2>Settings</h2>
        <Message type="error">{err}</Message>
        <p className="muted">Loading profile…</p>
      </div>
    );
  }

  const set = (key) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
  };

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    setErr('');
    try {
      const saved = await api.saveAdmin({
        ...form,
        smtp_port: Number(form.smtp_port) || 587,
        smtp_secure: Boolean(form.smtp_secure),
      });
      setForm(saved);
      setMsg('Settings saved.');
    } catch (error) {
      setErr(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function exportZip() {
    setErr('');
    setMsg('');
    try {
      const result = await api.exportZip();
      if (!result.canceled) setMsg(`Exported to ${result.path}`);
    } catch (error) {
      setErr(error.message);
    }
  }

  async function emailNow() {
    setErr('');
    setMsg('');
    try {
      const result = await api.emailBackupNow();
      setMsg(`Backup emailed (${result.filename}).`);
    } catch (error) {
      setErr(error.message);
    }
  }

  return (
    <form className="panel stack" onSubmit={save}>
      <h2>Settings</h2>
      <p className="subtitle">Admin profile, company header, SMTP for Sunday backup.</p>
      <Message type="ok">{msg}</Message>
      <Message type="error">{err}</Message>
      <div className="grid-2">
        <div className="field">
          <label>Name</label>
          <input value={form.name || ''} onChange={set('name')} />
        </div>
        <div className="field">
          <label>Username</label>
          <input value={form.username || ''} onChange={set('username')} />
        </div>
        <div className="field">
          <label>Phone</label>
          <input value={form.phone || ''} onChange={set('phone')} />
        </div>
        <div className="field">
          <label>Email</label>
          <input type="email" value={form.email || ''} onChange={set('email')} />
        </div>
        <div className="field">
          <label>Email password</label>
          <input type="password" value={form.email_password || ''} onChange={set('email_password')} />
        </div>
        <div className="field" style={{ gridColumn: '1 / -1' }}>
          <label>Company print header (editable notes; print uses official letterhead layout)</label>
          <textarea rows={4} value={form.company_header || ''} onChange={set('company_header')} />
        </div>
        <div className="field">
          <label>SMTP host</label>
          <input value={form.smtp_host || ''} onChange={set('smtp_host')} />
        </div>
        <div className="field">
          <label>SMTP port</label>
          <input type="number" value={form.smtp_port || 587} onChange={set('smtp_port')} />
        </div>
      </div>
      <label className="muted">
        <input type="checkbox" checked={Boolean(form.smtp_secure)} onChange={set('smtp_secure')} /> Use SMTPS (port 465)
      </label>
      <p className="muted">
        Sunday backup (while Raasta is open) emails a CSV zip to this address with subject “data backup of raasta”.
        For Gmail, use an app password. If the app is closed on Sunday, open it once or use Export / Email backup now.
      </p>
      <div className="row-actions">
        <button className="btn" type="submit" disabled={busy}>
          Save settings
        </button>
        <button className="btn secondary" type="button" onClick={exportZip}>
          Export CSV zip
        </button>
        <button className="btn secondary" type="button" onClick={emailNow}>
          Email backup now
        </button>
      </div>
    </form>
  );
}
