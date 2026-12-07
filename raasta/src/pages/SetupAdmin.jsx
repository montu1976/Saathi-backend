import { useState } from 'react';
import { api } from '../lib/api';
import Message from '../components/Message';
import { DEFAULT_COMPANY_HEADER } from '../lib/letterhead';

const empty = {
  name: '',
  email: '',
  email_password: '',
  phone: '',
  username: '',
  company_header: DEFAULT_COMPANY_HEADER,
  smtp_host: 'smtp.gmail.com',
  smtp_port: 587,
  smtp_secure: false,
};

export default function SetupAdmin({ onDone }) {
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!form.name || !form.email || !form.email_password || !form.username || !form.phone) {
      setError('Please fill all required admin fields.');
      return;
    }
    setBusy(true);
    try {
      await api.saveAdmin({
        ...form,
        smtp_port: Number(form.smtp_port) || 587,
        smtp_secure: Boolean(form.smtp_secure),
      });
      onDone();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="setup-screen">
      <form className="panel setup-card stack" onSubmit={submit}>
        <p className="brand-mark">Raasta</p>
        <h2>Create admin profile</h2>
        <p className="subtitle">
          First launch setup for SAI ASHOK TRANSPORT. All values stay on this computer and remain editable in Settings.
        </p>
        <Message type="error">{error}</Message>
        <div className="grid-2">
          <div className="field">
            <label>Name *</label>
            <input value={form.name} onChange={set('name')} autoFocus />
          </div>
          <div className="field">
            <label>Username *</label>
            <input value={form.username} onChange={set('username')} />
          </div>
          <div className="field">
            <label>Phone *</label>
            <input value={form.phone} onChange={set('phone')} />
          </div>
          <div className="field">
            <label>Email *</label>
            <input type="email" value={form.email} onChange={set('email')} />
          </div>
          <div className="field">
            <label>Email password *</label>
            <input type="password" value={form.email_password} onChange={set('email_password')} />
          </div>
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label>Company print header</label>
            <textarea rows={4} value={form.company_header} onChange={set('company_header')} />
          </div>
          <div className="field">
            <label>SMTP host</label>
            <input value={form.smtp_host} onChange={set('smtp_host')} />
          </div>
          <div className="field">
            <label>SMTP port</label>
            <input type="number" value={form.smtp_port} onChange={set('smtp_port')} />
          </div>
        </div>
        <p className="muted">
          Gmail and similar providers often need an app password. SMTP settings are editable later for Sunday backup email.
        </p>
        <button className="btn" type="submit" disabled={busy}>
          {busy ? 'Saving…' : 'Create admin & continue'}
        </button>
      </form>
    </div>
  );
}
