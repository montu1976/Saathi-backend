import { useEffect, useMemo, useState } from 'react';
import { api, money, todayISO } from '../lib/api';
import Message from '../components/Message';

function recalc(item) {
  const weight = Number(item.weight) || 0;
  const rate = Number(item.rate) || 0;
  const packages = Number(item.packages) || 0;
  return {
    ...item,
    total_by_rate: weight * rate,
    total_by_packages: packages * rate,
  };
}

export default function EditChallan({ companyHeader }) {
  const [stations, setStations] = useState([]);
  const [station, setStation] = useState('');
  const [date, setDate] = useState(todayISO());
  const [challan, setChallan] = useState(null);
  const [customFields, setCustomFields] = useState([]);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    Promise.all([api.listStations(), api.listFields()])
      .then(([s, f]) => {
        setStations(s);
        setCustomFields(f);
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
    const sumByRate = items.reduce((s, i) => s + (Number(i.total_by_rate) || 0), 0);
    const sumByPackages = items.reduce((s, i) => s + (Number(i.total_by_packages) || 0), 0);
    const sumReceived = items.reduce((s, i) => s + (Number(i.payment_received) || 0), 0);
    const basis = sumByRate > 0 ? sumByRate : sumByPackages;
    return { sumPackages, sumWeight, sumByRate, sumByPackages, sumReceived, balanceLeft: basis - sumReceived };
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
        return recalc({ ...row, [key]: value });
      }),
    }));
  }

  async function save() {
    setErr('');
    setMsg('');
    try {
      const saved = await api.saveChallan(challan);
      setChallan(saved);
      setMsg(`Saved ${saved.filename}`);
    } catch (error) {
      setErr(error.message);
    }
  }

  return (
    <div className="panel stack">
      <h2>Edit / View / Print Challan</h2>
      <p className="subtitle">Lookup by station name + date.</p>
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
        <button className="btn secondary" type="button" onClick={save} disabled={!challan}>
          Save changes
        </button>
        <button className="btn secondary" type="button" onClick={() => window.print()} disabled={!challan}>
          Print
        </button>
      </div>
      <Message type="error">{err}</Message>
      <Message type="ok">{msg}</Message>

      {challan && (
        <div className="stack">
          <div className="print-header">
            <h3 style={{ margin: 0 }}>{companyHeader || 'SAI ASHOK TRANSPORT'}</h3>
            <p className="muted" style={{ margin: '0.2rem 0 0' }}>
              Challan {challan.filename}
            </p>
          </div>
          <div className="grid-3">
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
                  <th>#</th>
                  <th>Date</th>
                  <th>GR</th>
                  <th>Party</th>
                  <th>Packages</th>
                  <th>Contents</th>
                  <th>Weight</th>
                  <th>Rate</th>
                  <th>By Rate</th>
                  <th>By Packages</th>
                  <th>Payment Recd</th>
                  {customFields.map((f) => (
                    <th key={f.id}>{f.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(challan.items || []).map((item, index) => (
                  <tr key={item.id || index}>
                    <td>{index + 1}</td>
                    <td>
                      <input type="date" value={item.item_date} onChange={(e) => updateItem(index, 'item_date', e.target.value)} />
                    </td>
                    <td>
                      <input value={item.gr_number || ''} onChange={(e) => updateItem(index, 'gr_number', e.target.value)} />
                    </td>
                    <td>
                      <input value={item.party_name || ''} onChange={(e) => updateItem(index, 'party_name', e.target.value)} />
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
                    <td>{money(item.total_by_rate)}</td>
                    <td>{money(item.total_by_packages)}</td>
                    <td>{money(item.payment_received)}</td>
                    {customFields.map((f) => (
                      <td key={f.id}>
                        <input
                          value={item.custom_fields?.[f.name] || ''}
                          onChange={(e) => updateItem(index, `custom:${f.name}`, e.target.value)}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
              {totals && (
                <tfoot>
                  <tr>
                    <td colSpan={4}>Totals</td>
                    <td>{money(totals.sumPackages)}</td>
                    <td></td>
                    <td>{money(totals.sumWeight)}</td>
                    <td></td>
                    <td>{money(totals.sumByRate)}</td>
                    <td>{money(totals.sumByPackages)}</td>
                    <td>{money(totals.sumReceived)}</td>
                    <td colSpan={Math.max(customFields.length, 1)} className="balance-hl">
                      Balance left: {money(totals.balanceLeft)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
