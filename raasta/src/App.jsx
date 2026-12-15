import { useEffect, useMemo, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { api } from './lib/api';
import { LETTERHEAD } from './lib/letterhead';
import SetupAdmin from './pages/SetupAdmin';
import Settings from './pages/Settings';
import Stations from './pages/Stations';
import Agents from './pages/Agents';
import EditFields from './pages/EditFields';
import DriversInput from './pages/DriversInput';
import DriverPayments from './pages/DriverPayments';
import ViewDriver from './pages/ViewDriver';
import CreateChallan from './pages/CreateChallan';
import EditChallan from './pages/EditChallan';
import PaymentReceived from './pages/PaymentReceived';
import Reports from './pages/Reports';
import Backup from './pages/Backup';
import Message from './components/Message';

const CHALLAN_LINKS = [
  { path: '/challan/create', label: 'Create Challan' },
  { path: '/challan/edit', label: 'Edit / View / Print' },
  { path: '/challan/payment', label: 'Payment Received' },
  { path: '/challan/stations', label: 'Input Station Names' },
  { path: '/challan/agents', label: 'Input Agent Names' },
  { path: '/challan/reports', label: 'Generate Reports' },
  { path: '/challan/fields', label: 'Edit Fields (Admin)' },
  { path: '/challan/backup', label: 'Backup' },
];

const DRIVER_LINKS = [
  { path: '/drivers/input', label: 'Input Driver Details' },
  { path: '/drivers/payments', label: 'Enter Payments' },
  { path: '/drivers/view', label: 'View Driver' },
];

export default function App() {
  const [boot, setBoot] = useState({ loading: true, hasAdmin: false, profile: null, error: '' });
  const [backupNote, setBackupNote] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  const area = location.pathname.startsWith('/drivers') ? 'drivers' : 'challan';

  async function refreshBoot() {
    const data = await api.getBootstrap();
    setBoot({
      loading: false,
      hasAdmin: data.hasAdmin,
      profile: data.profile,
      error: '',
    });
  }

  useEffect(() => {
    refreshBoot().catch((e) =>
      setBoot({ loading: false, hasAdmin: false, profile: null, error: e.message })
    );
    if (window.raasta?.on) {
      return window.raasta.on('backup:status', (status) => {
        if (status?.ran) setBackupNote(`Sunday backup emailed (${status.filename}).`);
        else if (status?.reason === 'error') setBackupNote(`Sunday backup failed: ${status.error}`);
      });
    }
    return undefined;
  }, []);

  const companyHeader = boot.profile?.company_header || LETTERHEAD.company;
  const sideLinks = useMemo(() => (area === 'drivers' ? DRIVER_LINKS : CHALLAN_LINKS), [area]);

  if (boot.loading) {
    return (
      <div className="setup-screen">
        <div className="panel setup-card">
          <p className="brand-mark">Raasta</p>
          <p className="muted">Loading local data…</p>
        </div>
      </div>
    );
  }

  if (boot.error && !window.raasta) {
    return (
      <div className="setup-screen">
        <div className="panel setup-card">
          <p className="brand-mark">Raasta</p>
          <Message type="error">
            Desktop bridge not found. Start with <code>npm run dev</code> inside the <code>raasta</code> folder (Electron).
          </Message>
        </div>
      </div>
    );
  }

  if (!boot.hasAdmin) {
    return <SetupAdmin onDone={() => refreshBoot()} />;
  }

  return (
    <div className="app-shell">
      <header className="topbar no-print">
        <div className="brand">
          <h1>Raasta</h1>
          <span>{LETTERHEAD.company}</span>
        </div>
        <nav className="nav-areas">
          <button
            type="button"
            className={`nav-tab ${area === 'challan' ? 'active' : ''}`}
            onClick={() => navigate('/challan/create')}
          >
            CHALLAN
          </button>
          <button
            type="button"
            className={`nav-tab ${area === 'drivers' ? 'active' : ''}`}
            onClick={() => navigate('/drivers/input')}
          >
            DRIVERS
          </button>
        </nav>
        <div className="top-actions">
          <button className="btn secondary" type="button" onClick={() => navigate('/settings')}>
            Settings
          </button>
        </div>
      </header>
      {backupNote && (
        <div className="no-print" style={{ padding: '0.5rem 1.25rem' }}>
          <Message type="ok">{backupNote}</Message>
        </div>
      )}
      <div className="layout">
        <aside className="sidebar no-print">
          <h3>{area === 'drivers' ? 'Drivers' : 'Challan'}</h3>
          {sideLinks.map((link) => (
            <button
              key={link.path}
              type="button"
              className={`side-link side-link-3d ${location.pathname === link.path ? 'active' : ''}`}
              onClick={() => navigate(link.path)}
            >
              {link.label}
            </button>
          ))}
        </aside>
        <main className="content page-enter" key={location.pathname}>
          <Routes>
            <Route path="/" element={<Navigate to="/challan/create" replace />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/challan/create" element={<CreateChallan />} />
            <Route path="/challan/edit" element={<EditChallan />} />
            <Route path="/challan/payment" element={<PaymentReceived />} />
            <Route path="/challan/stations" element={<Stations />} />
            <Route path="/challan/agents" element={<Agents />} />
            <Route path="/challan/reports" element={<Reports />} />
            <Route path="/challan/fields" element={<EditFields />} />
            <Route path="/challan/backup" element={<Backup />} />
            <Route path="/drivers/input" element={<DriversInput />} />
            <Route path="/drivers/payments" element={<DriverPayments />} />
            <Route path="/drivers/view" element={<ViewDriver companyHeader={companyHeader} />} />
            <Route path="*" element={<Navigate to="/challan/create" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
