import { useEffect, useMemo, useState } from 'react';
import { api, todayISO, money } from '../lib/api';
import Message from '../components/Message';

function blankItem(date, customFields) {
  const custom = {};
  (customFields || []).forEach((f) => {
    custom[f.name] = '';
  });
  return {
    serial_number: 1,
    item_date: date,
    gr_number: '',
    party_name: '',
    packages: '',
    contents: '',
    weight: '',
    rate: '',
    total_by_rate: 0,
    total_by_packages: 0,
    payment_received: 0,
    custom_fields: custom,
  };
}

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

export default function CreateChallan({ companyHeader }) {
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
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [savedId, setSavedId] = useState(null);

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
    const sumByRate = items.reduce((s, i) => s + (Number(i.total_by_rate) || 0), 0);
    const sumByPackages = items.reduce((s, i) => s + (Number(i.total_by_packages) || 0), 0);
    const sumReceived = items.reduce((s, i) => s + (Number(i.payment_received) || 0), 0);
    const basis = sumByRate > 0 ? sumByRate : sumByPackages;
    return { sumPackages, sumWeight, sumByRate, sumByPackages, sumReceived, balanceLeft: basis - sumReceived };
  }, [items]);

  function updateItem(index, key, value) {
    setItems((rows) =>
      rows.map((row, i) => {
        if (i !== index) return row;
        if (key.startsWith('custom:')) {
          const field = key.slice(7);
          return { ...row, custom_fields: { ...row.custom_fields, [field]: value } };
        }
        return recalc({ ...row, [key]: value });
      })
    );
  }

  function addItem() {
    setItems((rows) => [
      ...rows,
      { ...blankItem(challanDate, customFields), serial_number: rows.length + 1 },
    ]);
  }

  function removeItem(index) {
    setItems((rows) =>
      rows
        .filter((_, i) => i !== index)
        .map((r, i) => ({ ...r, serial_number: i + 1 }))
    );
  }

  async function save() {
    setErr('');
    setMsg('');
    try {
      const saved = await api.saveChallan({
        id: savedId || undefined,
        filename,
        from_station: fromStation,
        to_station: toStation,
        truck_number: truckNumber,
        driver_name: driverName,
        agent_name: agentName,
        challan_date: challanDate,
        items: items.map((item, index) => ({
          ...item,
          serial_number: index + 1,
          payment_received: Number(item.payment_received) || 0,
        })),
      });
      setSavedId(saved.id);
      setFilename(saved.filename);
      setMsg(`Challan saved as ${saved.filename}`);
    } catch (error) {
      setErr(error.message);
    }
  }

  function printPage() {
    window.print();
  }

  return (
    <div className="panel stack">
      <h2>Create Challan</h2>
      <p className="subtitle">Payment Received (col 11) is filled later via Payment Received menu.</p>
      <Message type="error">{err}</Message>
      <Message type="ok">{msg}</Message>

      <div className="print-header">
        <h3 style={{ margin: 0 }}>{companyHeader || 'SAI ASHOK TRANSPORT'}</h3>
        <p className="muted" style={{ margin: '0.2rem 0 0' }}>
          Challan {filename || '—'}
        </p>
      </div>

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
          <label>Save filename</label>
          <input value={filename} onChange={(e) => setFilename(e.target.value.toUpperCase())} />
        </div>
      </div>

      <div className="toolbar no-print">
        <button className="btn secondary" type="button" onClick={addItem}>
          Add row
        </button>
        <button className="btn" type="button" onClick={save}>
          Save challan
        </button>
        <button className="btn secondary" type="button" onClick={printPage}>
          Print
        </button>
      </div>

      <div className="table-wrap">
        <table className="sheet">
          <thead>
            <tr>
              <th>#</th>
              <th>Date</th>
              <th>GR No.</th>
              <th>Party</th>
              <th>Packages/Nag</th>
              <th>Contents</th>
              <th>Weight</th>
              <th>Rate</th>
              <th>Total by Rate</th>
              <th>Total by Packages</th>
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
                  <input type="date" value={item.item_date} onChange={(e) => updateItem(index, 'item_date', e.target.value)} />
                </td>
                <td>
                  <input value={item.gr_number} onChange={(e) => updateItem(index, 'gr_number', e.target.value)} />
                </td>
                <td>
                  <input value={item.party_name} onChange={(e) => updateItem(index, 'party_name', e.target.value)} />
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
                <td>{money(item.total_by_rate)}</td>
                <td>{money(item.total_by_packages)}</td>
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
                    ×
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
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
              <td colSpan={customFields.length + 1} className="balance-hl">
                Balance left: {money(totals.balanceLeft)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
