import { useEffect, useMemo, useState } from 'react';
import { api, todayISO } from '../lib/api';
import Message from '../components/Message';
import ChallanEditorModal from '../components/ChallanEditorModal';
import IconButton, { EditIcon, DeleteIcon, PrintIcon } from '../components/IconButton';
import Toast from '../components/Toast';
import PrintPreview from '../components/PrintPreview';
import ChallanPrintSheet from '../components/ChallanPrintSheet';
import { MONTH_NAMES } from '../lib/letterhead';

export default function EditChallan() {
  const currentYear = new Date().getFullYear();
  const years = useMemo(() => {
    const list = [];
    for (let y = currentYear + 1; y >= currentYear - 10; y -= 1) list.push(y);
    return list;
  }, [currentYear]);

  const [stations, setStations] = useState([]);
  const [agents, setAgents] = useState([]);
  const [station, setStation] = useState('');
  const [date, setDate] = useState(todayISO());
  const [agentFilter, setAgentFilter] = useState('');
  const [monthYear, setMonthYear] = useState(String(currentYear));
  const [monthNum, setMonthNum] = useState(String(new Date().getMonth() + 1).padStart(2, '0'));
  const [monthList, setMonthList] = useState([]);
  const [customFields, setCustomFields] = useState([]);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [toast, setToast] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorDraft, setEditorDraft] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewChallan, setPreviewChallan] = useState(null);

  async function refreshMonthList() {
    if (!monthYear || !monthNum) {
      setMonthList([]);
      return;
    }
    const month = `${monthYear}-${monthNum}`;
    setMonthList(await api.listChallansByMonth(month));
  }

  useEffect(() => {
    Promise.all([api.listStations(), api.listFields(), api.listAgents()])
      .then(([s, f, a]) => {
        setStations(s);
        setCustomFields(f);
        setAgents(a);
      })
      .catch((e) => setErr(e.message));
  }, []);

  useEffect(() => {
    refreshMonthList().catch((e) => setErr(e.message));
  }, [monthYear, monthNum]);

  async function lookupByStationDate() {
    setErr('');
    setMsg('');
    if (!station || !date) {
      setErr('Select station and date.');
      return;
    }
    try {
      const found = await api.findChallan(station, date);
      if (!found) {
        setErr('No challan found for that station and date.');
        return;
      }
      openEditor(found);
    } catch (error) {
      setErr(error.message);
    }
  }

  async function lookupByAgentDate() {
    setErr('');
    setMsg('');
    if (!agentFilter || !date) {
      setErr('Select agent and date.');
      return;
    }
    try {
      const found = await api.findChallanByAgent(agentFilter, date);
      if (!found) {
        setErr('No challan found for that agent and date.');
        return;
      }
      openEditor(found);
    } catch (error) {
      setErr(error.message);
    }
  }

  async function openFromList(row) {
    setErr('');
    try {
      const full = await api.getChallan(row.id);
      openEditor(full);
    } catch (error) {
      setErr(error.message);
    }
  }

  function openEditor(challan) {
    setEditorDraft(challan);
    setEditorOpen(true);
  }

  async function printFromList(row) {
    setErr('');
    try {
      const full = await api.getChallan(row.id);
      setPreviewChallan(full);
      setPreviewOpen(true);
    } catch (error) {
      setErr(error.message);
    }
  }

  async function persistFromModal(payload) {
    const saved = await api.saveChallan(payload);
    setMsg(`Saved ${saved.filename}`);
    await refreshMonthList();
    return saved;
  }

  async function deleteRow(row) {
    if (!confirm('Do you really want to delete this challan?')) return;
    setErr('');
    try {
      await api.deleteChallan(row.id);
      setMsg(`Deleted ${row.filename}`);
      setToast(`Deleted ${row.filename}`);
      if (editorDraft?.id === row.id) {
        setEditorOpen(false);
        setEditorDraft(null);
      }
      await refreshMonthList();
    } catch (error) {
      setErr(error.message);
    }
  }

  return (
    <div className="panel stack page-enter">
      <h2>Edit / View / Print</h2>

      <div className="toolbar no-print lookup-bar">
        <div className="field">
          <label>Year</label>
          <select value={monthYear} onChange={(e) => setMonthYear(e.target.value)}>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
        <div className="field" style={{ minWidth: 220 }}>
          <label>Month</label>
          <div className="month-grid">
            {MONTH_NAMES.map((name, idx) => {
              const value = String(idx + 1).padStart(2, '0');
              return (
                <button
                  key={name}
                  type="button"
                  className={`btn month-btn ${monthNum === value ? '' : 'secondary'}`}
                  onClick={() => setMonthNum(value)}
                >
                  {name.slice(0, 3)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="toolbar no-print">
        <div className="field">
          <label>Station</label>
          <select value={station} onChange={(e) => setStation(e.target.value)}>
            <option value="">Select</option>
            {stations.map((s) => (
              <option key={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Date</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <button className="btn secondary" type="button" onClick={lookupByStationDate}>
          Open by station + date
        </button>
        <span className="or-sep">OR</span>
      </div>

      <div className="toolbar no-print">
        <div className="field">
          <label>Agent</label>
          <select value={agentFilter} onChange={(e) => setAgentFilter(e.target.value)}>
            <option value="">Select</option>
            {agents.map((a) => (
              <option key={a.id}>{a.name}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Date</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <button className="btn secondary" type="button" onClick={lookupByAgentDate}>
          Open by agent + date
        </button>
      </div>

      <Message type="error">{err}</Message>
      <Message type="ok">{msg}</Message>

      <div className="table-wrap no-print">
        <table className="sheet">
          <thead>
            <tr>
              <th>Date</th>
              <th>Challan No</th>
              <th>From</th>
              <th>To</th>
              <th>Truck</th>
              <th>Driver</th>
              <th>Agent</th>
              <th style={{ width: 128 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {monthList.map((row) => (
              <tr key={row.id}>
                <td>{row.challan_date}</td>
                <td>{row.filename}</td>
                <td>{row.from_station}</td>
                <td>{row.to_station}</td>
                <td>{row.truck_number}</td>
                <td>{row.driver_name}</td>
                <td>{row.agent_name}</td>
                <td>
                  <div className="icon-row">
                    <IconButton title="Edit" onClick={() => openFromList(row)}>
                      <EditIcon />
                    </IconButton>
                    <IconButton title="Print" onClick={() => printFromList(row)}>
                      <PrintIcon />
                    </IconButton>
                    <IconButton title="Delete" variant="danger" onClick={() => deleteRow(row)}>
                      <DeleteIcon />
                    </IconButton>
                  </div>
                </td>
              </tr>
            ))}
            {!monthList.length && (
              <tr>
                <td colSpan={8} className="muted">
                  No challans for this month.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <ChallanEditorModal
        open={editorOpen}
        title="Edit challan"
        initial={editorDraft}
        agents={agents}
        customFields={customFields}
        onClose={() => setEditorOpen(false)}
        onSave={persistFromModal}
        onAfterSave={(notice) => setToast(notice)}
        playTruckAnim={false}
      />

      <PrintPreview
        open={previewOpen}
        title="Challan print preview"
        onClose={() => {
          setPreviewOpen(false);
          setPreviewChallan(null);
        }}
      >
        <ChallanPrintSheet challan={previewChallan} />
      </PrintPreview>

      <Toast message={toast} onClose={() => setToast('')} ms={1800} />
    </div>
  );
}
