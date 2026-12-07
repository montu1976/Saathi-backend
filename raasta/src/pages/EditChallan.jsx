import { useEffect, useMemo, useState } from 'react';
import { api, money, todayISO } from '../lib/api';
import Message from '../components/Message';
import PrintPreview from '../components/PrintPreview';
import ChallanPrintSheet from '../components/ChallanPrintSheet';

function withDerived(item) {
  const weight = Number(item.weight) || 0;
  const rate = Number(item.rate) || 0;
  const packages = Number(item.packages) || 0;
  return {
    ...item,
    total_by_rate: weight * rate,
    total_by_packages: packages * rate,
  };
}

function applyBasis(items, basis) {
  return items.map((item, index) => {
    const derived = withDerived(item);
    return {
      ...derived,
      serial_number: index + 1,
      total_amount: basis === 'packages' ? derived.total_by_packages : derived.total_by_rate,
    };
  });
}

export default function EditChallan() {
  const [stations, setStations] = useState([]);
  const [agents, setAgents] = useState([]);
  const [station, setStation] = useState('');
  const [date, setDate] = useState(todayISO());
  const [challan, setChallan] = useState(null);
  const [customFields, setCustomFields] = useState([]);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [calcOpen, setCalcOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    Promise.all([api.listStations(), api.listFields(), api.listAgents()])
      .then(([s, f, a]) => {
        setStations(s);
        setCustomFields(f);
        setAgents(a);
      })
      .catch((e) => setErr(e.message));
  }, []);

  async function lookup() {
    setErr('');
    setMsg('');
    try {
      const found = await api.findChallan(station, date);
      if (!found) {
        setChallan(null);
        setErr('No challan found for that station and date.');
        return;
      }
      setChallan(found);
    } catch (error) {
      setErr(error.message);
    }
  }

  const totals = useMemo(() => {
    if (!challan) return null;
    const items = challan.items || [];
    const sumPackages = items.reduce((s, i) => s + (Number(i.packages) || 0), 0);
    const sumWeight = items.reduce((s, i) => s + (Number(i.weight) || 0), 0);
    const sumTotal = items.reduce((s, i) => s + (Number(i.total_amount) || 0), 0);
    const sumReceived = items.reduce((s, i) => s + (Number(i.payment_received) || 0), 0);
    return { sumPackages, sumWeight, sumTotal, sumReceived, balanceLeft: sumTotal - sumReceived };
  }, [challan]);

  function updateHeader(key, value) {
    setChallan((c) => ({ ...c, [key]: value }));
  }

  function updateItem(index, key, value) {
    setChallan((c) => ({
      ...c,
      items: c.items.map((row, i) => {
        if (i !== index) return row;
        if (key.startsWith('custom:')) {
          const field = key.slice(7);
          return { ...row, custom_fields: { ...(row.custom_fields || {}), [field]: value } };
        }
        return withDerived({ ...row, [key]: value, total_amount: key === 'total_amount' ? value : 0 });
      }),
    }));
  }

  function addItem() {
    setChallan((c) => ({
      ...c,
      items: [
        ...(c.items || []),
        {
          serial_number: (c.items || []).length + 1,
          item_date: c.challan_date || todayISO(),
          gr_number: '',
          party_name: '',
          receiver: '',
          item_agent: c.agent_name || '',
          packages: '',
          contents: '',
          weight: '',
          rate: '',
          total_amount: 0,
          payment_received: 0,
          custom_fields: {},
        },
      ],
    }));
  }

  function removeItem(index) {
    setChallan((c) => ({
      ...c,
      items: (c.items || [])
        .filter((_, i) => i !== index)
        .map((row, i) => ({ ...row, serial_number: i + 1 })),
    }));
  }

  function requestCalc(action) {
    setPendingAction(action);
    setCalcOpen(true);
  }

  async function confirmBasis(basis) {
    setCalcOpen(false);
    const nextItems = applyBasis(challan.items || [], basis);
    const next = { ...challan, total_basis: basis, items: nextItems };
    setChallan(next);
    if (pendingAction === 'save') {
      await persist(next);
    } else if (pendingAction === 'preview') {
      setPreviewOpen(true);
    }
    setPendingAction(null);
  }

  async function persist(payload) {
    setErr('');
    setMsg('');
    try {
      const saved = await api.saveChallan(payload);
      setChallan(saved);
      setMsg(`Saved ${saved.filename}`);
    } catch (error) {
      setErr(error.message);
    }
  }

  return (
    <div className="panel stack">
      <h2>Edit / View / Print Challan</h2>
      <div className="toolbar no-print">
        <div className="field">
          <label>Station (From)</label>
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
        <button className="btn" type="button" onClick={lookup}>
          Open
        </button>
        <button className="btn secondary" type="button" onClick={() => requestCalc('save')} disabled={!challan}>
          Save changes
        </button>
        <button className="btn secondary" type="button" onClick={() => requestCalc('preview')} disabled={!challan}>
          Print preview
        </button>
        <button className="btn ghost" type="button" onClick={addItem} disabled={!challan}>
          Add row
        </button>
      </div>
      <Message type="error">{err}</Message>
      <Message type="ok">{msg}</Message>

      {challan && (
        <div className="stack">
          <div className="grid-3">
            <div className="field">
              <label>Challan No.</label>
              <input value={challan.filename || ''} onChange={(e) => updateHeader('filename', e.target.value)} />
            </div>
            <div className="field">
              <label>From</label>
              <input value={challan.from_station} onChange={(e) => updateHeader('from_station', e.target.value)} />
            </div>
            <div className="field">
              <label>To</label>
              <input value={challan.to_station} onChange={(e) => updateHeader('to_station', e.target.value)} />
            </div>
            <div className="field">
              <label>Date</label>
              <input type="date" value={challan.challan_date} onChange={(e) => updateHeader('challan_date', e.target.value)} />
            </div>
            <div className="field">
              <label>Truck</label>
              <input value={challan.truck_number} onChange={(e) => updateHeader('truck_number', e.target.value)} />
            </div>
            <div className="field">
              <label>Driver</label>
              <input value={challan.driver_name} onChange={(e) => updateHeader('driver_name', e.target.value)} />
            </div>
            <div className="field">
              <label>Agent</label>
              <input value={challan.agent_name || ''} onChange={(e) => updateHeader('agent_name', e.target.value)} />
            </div>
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
                  <th>Packages</th>
                  <th>Content</th>
                  <th>Weight</th>
                  <th>Rate</th>
                  <th>Total</th>
                  <th>Payment Recd</th>
                  {customFields.map((f) => (
                    <th key={f.id}>{f.name}</th>
                  ))}
                  <th className="no-print"></th>
                </tr>
              </thead>
              <tbody>
                {(challan.items || []).map((item, index) => (
                  <tr key={item.id || index}>
                    <td>{index + 1}</td>
                    <td>
                      <input value={item.gr_number || ''} onChange={(e) => updateItem(index, 'gr_number', e.target.value)} />
                    </td>
                    <td>
                      <input value={item.party_name || ''} onChange={(e) => updateItem(index, 'party_name', e.target.value)} />
                    </td>
                    <td>
                      <input value={item.receiver || ''} onChange={(e) => updateItem(index, 'receiver', e.target.value)} />
                    </td>
                    <td>
                      <input
                        value={item.item_agent || ''}
                        onChange={(e) => updateItem(index, 'item_agent', e.target.value)}
                        list="edit-agent-options"
                      />
                    </td>
                    <td>
                      <input type="number" value={item.packages} onChange={(e) => updateItem(index, 'packages', e.target.value)} />
                    </td>
                    <td>
                      <input value={item.contents || ''} onChange={(e) => updateItem(index, 'contents', e.target.value)} />
                    </td>
                    <td>
                      <input type="number" value={item.weight} onChange={(e) => updateItem(index, 'weight', e.target.value)} />
                    </td>
                    <td>
                      <input type="number" value={item.rate} onChange={(e) => updateItem(index, 'rate', e.target.value)} />
                    </td>
                    <td>{money(item.total_amount)}</td>
                    <td>{money(item.payment_received)}</td>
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
              {totals && (
                <tfoot>
                  <tr>
                    <td colSpan={5}>Totals</td>
                    <td>{money(totals.sumPackages)}</td>
                    <td></td>
                    <td>{money(totals.sumWeight)}</td>
                    <td></td>
                    <td>{money(totals.sumTotal)}</td>
                    <td>{money(totals.sumReceived)}</td>
                    <td colSpan={Math.max(customFields.length, 1)} className="balance-hl">
                      Balance left: {money(totals.balanceLeft)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
          <datalist id="edit-agent-options">
            {agents.map((a) => (
              <option key={a.id} value={a.name} />
            ))}
          </datalist>
        </div>
      )}

      {calcOpen && (
        <div className="calc-prompt no-print">
          <div className="calc-card stack">
            <h3 style={{ margin: 0 }}>Calculate Total</h3>
            <p className="muted" style={{ margin: 0 }}>
              Use which formula for Total?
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
        <ChallanPrintSheet challan={challan} />
      </PrintPreview>
    </div>
  );
}
