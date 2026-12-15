import { useState } from 'react';
import { api } from '../lib/api';
import Message from '../components/Message';

export default function Backup() {
  const [mode, setMode] = useState('backup');
  const [email, setEmail] = useState('');
  const [folderPath, setFolderPath] = useState('');
  const [restorePath, setRestorePath] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  async function pickFolder() {
    setErr('');
    try {
      const result = await api.chooseBackupFolder();
      if (!result.canceled) setFolderPath(result.path);
    } catch (error) {
      setErr(error.message);
    }
  }

  async function pickRestore() {
    setErr('');
    try {
      const result = await api.chooseRestoreFile();
      if (!result.canceled) setRestorePath(result.path);
    } catch (error) {
      setErr(error.message);
    }
  }

  async function runBackup() {
    setErr('');
    setMsg('');
    if (!email.trim() && !folderPath.trim()) {
      setErr('Enter an email and/or a laptop folder path.');
      return;
    }
    setBusy(true);
    try {
      const result = await api.createBackup({
        email: email.trim(),
        folderPath: folderPath.trim(),
      });
      const parts = [];
      if (result.written) {
        parts.push(`Saved summary CSV zip and full backup to folder:\n${result.summaryPath}\n${result.fullPath}`);
      }
      if (result.emailed) {
        parts.push(`Emailed both files to ${result.emailTo}.`);
      }
      setMsg(parts.join('\n\n'));
    } catch (error) {
      setErr(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function runRestore() {
    setErr('');
    setMsg('');
    if (!restorePath) {
      setErr('Choose a Raasta full backup zip to restore.');
      return;
    }
    if (!confirm('Restore will replace local Raasta data with the backup. Continue?')) return;
    setBusy(true);
    try {
      const result = await api.restoreBackup(restorePath);
      setMsg(`Restore complete. Tables loaded: ${(result.tables || []).join(', ')}`);
    } catch (error) {
      setErr(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel stack">
      <h2>Backup</h2>
      <div className="toolbar no-print">
        <button
          type="button"
          className={`btn ${mode === 'backup' ? '' : 'secondary'}`}
          onClick={() => setMode('backup')}
        >
          Backup data
        </button>
        <button
          type="button"
          className={`btn ${mode === 'upload' ? '' : 'secondary'}`}
          onClick={() => setMode('upload')}
        >
          Upload data
        </button>
      </div>
      <Message type="error">{err}</Message>
      <Message type="ok">{msg}</Message>

      {mode === 'backup' ? (
        <div className="stack">
          <p className="muted" style={{ margin: 0 }}>
            Creates two files: (1) summary CSV zip — agents, parties, payments; (2) full Raasta backup zip for later restore.
          </p>
          <div className="grid-2">
            <div className="field">
              <label>Email (optional)</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Send both files to this address"
              />
            </div>
            <div className="field">
              <label>Laptop folder path (optional)</label>
              <div className="row-actions" style={{ alignItems: 'stretch' }}>
                <input
                  style={{ flex: 1 }}
                  value={folderPath}
                  onChange={(e) => setFolderPath(e.target.value)}
                  placeholder="C:\\Users\\...\\RaastaBackups"
                />
                <button className="btn secondary" type="button" onClick={pickFolder}>
                  Browse
                </button>
              </div>
            </div>
          </div>
          <button className="btn" type="button" disabled={busy} onClick={runBackup}>
            {busy ? 'Working…' : 'Create backup files'}
          </button>
        </div>
      ) : (
        <div className="stack">
          <p className="muted" style={{ margin: 0 }}>
            Pick a full Raasta backup zip (`raasta-full-backup-….zip`) to restore. Summary CSV zips cannot be restored.
          </p>
          <div className="field">
            <label>Backup file</label>
            <div className="row-actions" style={{ alignItems: 'stretch' }}>
              <input
                style={{ flex: 1 }}
                value={restorePath}
                onChange={(e) => setRestorePath(e.target.value)}
                placeholder="Choose full backup zip"
              />
              <button className="btn secondary" type="button" onClick={pickRestore}>
                Browse
              </button>
            </div>
          </div>
          <button className="btn" type="button" disabled={busy} onClick={runRestore}>
            {busy ? 'Restoring…' : 'Restore from backup'}
          </button>
        </div>
      )}
    </div>
  );
}
