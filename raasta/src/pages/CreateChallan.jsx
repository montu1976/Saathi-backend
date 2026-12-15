import { useEffect, useMemo, useState } from 'react';
import { api, todayISO, money } from '../lib/api';
import Message from '../components/Message';
import PrintPreview from '../components/PrintPreview';
import ChallanPrintSheet from '../components/ChallanPrintSheet';

function blankItem(date, customFields, agentName = '') {
  const custom = {};
  (customFields || []).forEach((f) => {
    custom[f.name] = '';
  });
  return {
    serial_number: 1,
    item_date: date,
    gr_number: '',
    party_name: '',
    receiver: '',
    item_agent: agentName,
    packages: '',
    contents: '',
    weight: '',
    rate: '',
    total_by_rate: 0,
    total_by_packages: 0,
    total_amount: 0,
    payment_received: 0,
    custom_fields: custom,
  };
}

function withDerived(item, basis = null) {
  const weight = Number(item.weight) || 0;
  const rate = Number(item.rate) || 0;
  const packages = Number(item.packages) || 0;
  const total_by_rate = weight * rate;
  const total_by_packages = packages * rate;
  let total_amount = Number(item.total_amount) || 0;
  if (basis === 'packages') total_amount = total_by_packages;
  else if (basis === 'weight') total_amount = total_by_rate;
  return {
    ...item,
    total_by_rate,
    total_by_packages,
    total_amount,
  };
}

function applyBasis(items, basis) {
  return items.map((item, index) => ({
    ...withDerived(item, basis),
    serial_number: index + 1,
  }));
}

export default function CreateChallan() {
  const [stations, setStations] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [agents, setAgents] = useState([]);
  const [customFields, setCustomFields] = useState([]);
  const [fromStation, setFromStation] = useState('');
  const [toStation, setToStation] = useState('');
  const [truckNumber, setTruckNumber] = useState('');
  const [driverName, setDriverName] = useState('');
  const [agentName, setAgentName] = useState('');
  const [challanDate, setChallanDate] = useState(todayISO());
  const [items, setItems] = useState([blankItem(todayISO(), [])]);
  const [filename, setFilename] = useState('');
  const [totalBasis, setTotalBasis] = useState(null);
  const [basisChosen, setBasisChosen] = useState(false);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [savedId, setSavedId] = useState(null);
  const [calcOpen, setCalcOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewChallan, setPreviewChallan] = useState(null);

  useEffect(() => {
    Promise.all([api.listStations(), api.listDrivers(), api.listAgents(), api.listFields()])
      .then(([s, d, a, f]) => {
        setStations(s);
        setDrivers(d);
        setAgents(a);
        setCustomFields(f);
        setItems([blankItem(todayISO(), f)]);
      })
      .catch((e) => setErr(e.message));
  }, []);

  useEffect(() => {
    if (!fromStation || !challanDate) return;
    api
      .challanFilename(challanDate, fromStation)
      .then(setFilename)
      .catch(() => setFilename(''));
  }, [fromStation, challanDate]);

  const fromOptions = stations.filter((s) => s.type === 'from' || s.type === 'both');
  const toOptions = stations.filter((s) => s.type === 'to' || s.type === 'both');

  const totals = useMemo(() => {
    const sumPackages = items.reduce((s, i) => s + (Number(i.packages) || 0), 0);
    const sumWeight = items.reduce((s, i) => s + (Number(i.weight) || 0), 0);
    const sumTotal = items.reduce((s, i) => s + (Number(i.total_amount) || 0), 0);
    const sumReceived = items.reduce((s, i) => s + (Number(i.payment_received) || 0), 0);
    return { sumPackages, sumWeight, sumTotal, sumReceived, balanceLeft: sumTotal - sumReceived };
  }, [items]);

  function updateItem(index, key, value) {
    setItems((rows) =>
      rows.map((row, i) => {
        if (i !== index) return row;
        if (key.startsWith('custom:')) {
          const field = key.slice(7);
          return { ...row, custom_fields: { ...row.custom_fields, [field]: value } };
        }
        const next = { ...row, [key]: value };
        return withDerived(next, basisChosen ? totalBasis : null);
      })
    );
  }

  function addItem() {
    setItems((rows) => [
      ...rows,
      { ...blankItem(challanDate, customFields, agentName), serial_number: rows.length + 1 },
    ]);
  }

  function removeItem(index) {
    setItems((rows) =>
      rows
        .filter((_, i) => i !== index)
        .map((r, i) => ({ ...r, serial_number: i + 1 }))
    );
  }

  function runWithBasis(action, basis, sourceItems = items) {
    const nextItems = applyBasis(sourceItems, basis);
    setItems(nextItems);
    setTotalBasis(basis);
    setBasisChosen(true);
    if (action === 'save') return persist(nextItems, basis);
    if (action === 'preview') {
      openPreview(nextItems, basis);
      return null;
    }
    return null;
  }

  function requestAction(action) {
    setErr('');
    if (basisChosen && totalBasis) {
      runWithBasis(action, totalBasis);
      return;
    }
    setPendingAction(action);
    setCalcOpen(true);
  }

  async function confirmBasis(basis) {
    setCalcOpen(false);
    const action = pendingAction;
    setPendingAction(null);
    await runWithBasis(action, basis);
  }

  function buildPayload(nextItems, basis) {
    return {
      id: savedId || undefined,
      filename,
      from_station: fromStation,
      to_station: toStation,
      truck_number: truckNumber,
      driver_name: driverName,
      agent_name: agentName,
      challan_date: challanDate,
      total_basis: basis,
      items: nextItems.map((item, index) => ({
        ...item,
        serial_number: index + 1,
        payment_received: Number(item.payment_received) || 0,
      })),
    };
  }

  async function persist(nextItems, basis) {
    setErr('');
    setMsg('');
    try {
      const saved = await api.saveChallan(buildPayload(nextItems, basis));
      setSavedId(saved.id);
      setFilename(saved.filename);
      setItems(saved.items);
      setTotalBasis(saved.total_basis || basis);
      setBasisChosen(true);
      setMsg(`Challan saved as ${saved.filename}`);
      return saved;
    } catch (error) {
      setErr(error.message);
      return null;
    }
  }

  function openPreview(nextItems, basis) {
    setPreviewChallan({
      ...buildPayload(nextItems, basis),
      items: nextItems,
    });
    setPreviewOpen(true);
  }

  function startNew() {
    setSavedId(null);
    setFilename('');
    setFromStation('');
    setToStation('');
    setTruckNumber('');
    setDriverName('');
    setAgentName('');
    setChallanDate(todayISO());
    setItems([blankItem(todayISO(), customFields)]);
    setTotalBasis(null);
    setBasisChosen(false);
    setMsg('');
    setErr('');
  }

  return (
    <div className="panel stack">
      <h2>Create Challan</h2>
      <Message type="error">{err}</Message>
      <Message type="ok">{msg}</Message>

      <div className="grid-3">
        <div className="field">
          <label>From station</label>
          <select value={fromStation} onChange={(e) => setFromStation(e.target.value)}>
            <option value="">Select</option>
            {fromOptions.map((s) => (
              <option key={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>To station</label>
          <select value={toStation} onChange={(e) => setToStation(e.target.value)}>
            <option value="">Select</option>
            {toOptions.map((s) => (
              <option key={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Date</label>
          <input type="date" value={challanDate} onChange={(e) => setChallanDate(e.target.value)} />
        </div>
        <div className="field">
          <label>Truck Number</label>
          <input value={truckNumber} onChange={(e) => setTruckNumber(e.target.value)} />
        </div>
        <div className="field">
          <label>Driver Name</label>
          <select value={driverName} onChange={(e) => setDriverName(e.target.value)}>
            <option value="">Select / type below</option>
            {drivers.map((d) => (
              <option key={d.id}>{d.name}</option>
            ))}
          </select>
          <input
            style={{ marginTop: 6 }}
            placeholder="Or type driver name"
            value={driverName}
            onChange={(e) => setDriverName(e.target.value)}
          />
        </div>
        <div className="field">
          <label>Agent</label>
          <select value={agentName} onChange={(e) => setAgentName(e.target.value)}>
            <option value="">Select</option>
            {agents.map((a) => (
              <option key={a.id}>{a.name}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Challan No. / filename</label>
          <input value={filename} onChange={(e) => setFilename(e.target.value.toUpperCase())} />
        </div>
      </div>

      <div className="toolbar no-print">
        <button className="btn secondary" type="button" onClick={addItem}>
          Add row
        </button>
        <button className="btn" type="button" onClick={() => requestAction('save')}>
          Save challan
        </button>
        <button className="btn secondary" type="button" onClick={() => requestAction('preview')}>
          Print preview
        </button>
        <button className="btn ghost" type="button" onClick={startNew}>
          New challan
        </button>
        {basisChosen && (
          <span className="muted">
            Total uses {totalBasis === 'packages' ? 'Packages × Rate' : 'Weight × Rate'}
          </span>
        )}
      </div>

      <div className="table-wrap">
        <table className="sheet">
          <thead>
            <tr>
              <th>S.No</th>
              <th>GR No</th>
              <th>Sender</th>
              <th>Receiver</th>
              <th>Agent</th>
              <th>No. of Packages</th>
              <th>Content</th>
              <th>Weight</th>
              <th>Rate</th>
              <th>Total</th>
              <th>Payment Received</th>
              {customFields.map((f) => (
                <th key={f.id}>{f.name}</th>
              ))}
              <th className="no-print"></th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => (
              <tr key={index}>
                <td>{index + 1}</td>
                <td>
                  <input value={item.gr_number} onChange={(e) => updateItem(index, 'gr_number', e.target.value)} />
                </td>
                <td>
                  <input value={item.party_name} onChange={(e) => updateItem(index, 'party_name', e.target.value)} />
                </td>
                <td>
                  <input value={item.receiver} onChange={(e) => updateItem(index, 'receiver', e.target.value)} />
                </td>
                <td>
                  <input
                    value={item.item_agent}
                    onChange={(e) => updateItem(index, 'item_agent', e.target.value)}
                    list="agent-options"
                  />
                </td>
                <td>
                  <input type="number" value={item.packages} onChange={(e) => updateItem(index, 'packages', e.target.value)} />
                </td>
                <td>
                  <input value={item.contents} onChange={(e) => updateItem(index, 'contents', e.target.value)} />
                </td>
                <td>
                  <input type="number" value={item.weight} onChange={(e) => updateItem(index, 'weight', e.target.value)} />
                </td>
                <td>
                  <input type="number" value={item.rate} onChange={(e) => updateItem(index, 'rate', e.target.value)} />
                </td>
                <td>{money(item.total_amount)}</td>
                <td className="muted">{money(item.payment_received)}</td>
                {customFields.map((f) => (
                  <td key={f.id}>
                    <input
                      value={item.custom_fields?.[f.name] || ''}
                      onChange={(e) => updateItem(index, `custom:${f.name}`, e.target.value)}
                    />
                  </td>
                ))}
                <td className="no-print">
                  <button className="btn danger" type="button" onClick={() => removeItem(index)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={5}>Totals</td>
              <td>{money(totals.sumPackages)}</td>
              <td></td>
              <td>{money(totals.sumWeight)}</td>
              <td></td>
              <td>{money(totals.sumTotal)}</td>
              <td>{money(totals.sumReceived)}</td>
              <td colSpan={customFields.length + 1} className="balance-hl">
                Balance left: {money(totals.balanceLeft)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      <datalist id="agent-options">
        {agents.map((a) => (
          <option key={a.id} value={a.name} />
        ))}
      </datalist>

      {calcOpen && (
        <div className="calc-prompt no-print">
          <div className="calc-card stack">
            <h3 style={{ margin: 0 }}>Calculate Total</h3>
            <p className="muted" style={{ margin: 0 }}>
              Choose once for this challan: Weight × Rate or Packages × Rate.
            </p>
            <div className="row-actions">
              <button className="btn" type="button" onClick={() => confirmBasis('weight')}>
                Weight × Rate
              </button>
              <button className="btn secondary" type="button" onClick={() => confirmBasis('packages')}>
                Packages × Rate
              </button>
              <button
                className="btn ghost"
                type="button"
                onClick={() => {
                  setCalcOpen(false);
                  setPendingAction(null);
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <PrintPreview open={previewOpen} title="Challan print preview" onClose={() => setPreviewOpen(false)}>
        <ChallanPrintSheet challan={previewChallan} />
      </PrintPreview>
    </div>
  );
}
