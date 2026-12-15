import { useEffect, useMemo, useState } from 'react';
import { api, money, todayISO } from '../lib/api';
import Message from '../components/Message';
import PrintPreview from '../components/PrintPreview';
import ChallanPrintSheet from '../components/ChallanPrintSheet';
import { MONTH_NAMES } from '../lib/letterhead';

function withDerived(item, basis = 'weight') {
  const weight = Number(item.weight) || 0;
  const rate = Number(item.rate) || 0;
  const packages = Number(item.packages) || 0;
  const total_by_rate = weight * rate;
  const total_by_packages = packages * rate;
  const total_amount = basis === 'packages' ? total_by_packages : total_by_rate;
  return {
    ...item,
    total_by_rate,
    total_by_packages,
    total_amount,
  };
}

function applyStoredBasis(items, basis) {
  const mode = basis === 'packages' ? 'packages' : 'weight';
  return (items || []).map((item, index) => ({
    ...withDerived(item, mode),
    serial_number: index + 1,
  }));
}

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
  const [monthNum, setMonthNum] = useState('');
  const [monthList, setMonthList] = useState([]);
  const [challan, setChallan] = useState(null);
  const [customFields, setCustomFields] = useState([]);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [detailsItem, setDetailsItem] = useState(null);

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
    if (!monthYear || !monthNum) {
      setMonthList([]);
      return;
    }
    const month = `${monthYear}-${monthNum}`;
    api
      .listChallansByMonth(month)
      .then(setMonthList)
      .catch((e) => setErr(e.message));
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
        setChallan(null);
        setErr('No challan found for that station and date.');
        return;
      }
      setChallan(found);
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
        setChallan(null);
        setErr('No challan found for that agent and date.');
        return;
      }
      setChallan(found);
    } catch (error) {
      setErr(error.message);
    }
  }

  async function openFromList(row) {
    setErr('');
    setMsg('');
    try {
      const full = await api.getChallan(row.id);
      setChallan(full);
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
    setChallan((c) => {
      const basis = c.total_basis === 'packages' ? 'packages' : 'weight';
      return {
        ...c,
        items: c.items.map((row, i) => {
          if (i !== index) return row;
          if (key.startsWith('custom:')) {
            const field = key.slice(7);
            return { ...row, custom_fields: { ...(row.custom_fields || {}), [field]: value } };
          }
          return withDerived({ ...row, [key]: value }, basis);
        }),
      };
    });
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

  async function save() {
    setErr('');
    setMsg('');
    const basis = challan.total_basis === 'packages' ? 'packages' : 'weight';
    const payload = {
      ...challan,
      total_basis: basis,
      items: applyStoredBasis(challan.items || [], basis),
    };
    try {
      const saved = await api.saveChallan(payload);
      setChallan(saved);
      setMsg(`Saved ${saved.filename}`);
    } catch (error) {
      setErr(error.message);
    }
  }

  function openPreview() {
    const basis = challan.total_basis === 'packages' ? 'packages' : 'weight';
    const next = {
      ...challan,
      total_basis: basis,
      items: applyStoredBasis(challan.items || [], basis),
    };
    setChallan(next);
    setPreviewOpen(true);
  }

  return (
    <div className="panel stack">
      <h2>Edit / View / Print Challan</h2>

      <div className="toolbar no-print lookup-bar">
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
        <span className="or-sep">OR</span>
        <div className="field month-picker">
          <label>Month</label>
          <select value={monthYear} onChange={(e) => setMonthYear(e.target.value)}>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <div className="month-grid">
            {MONTH_NAMES.map((name, index) => {
              const value = String(index + 1).padStart(2, '0');
              return (
                <button
                  key={name}
                  type="button"
                  className={`btn month-btn ${monthNum === value ? 'active' : ''}`}
                  onClick={() => setMonthNum((prev) => (prev === value ? '' : value))}
                >
                  {name.slice(0, 3)}
                </button>
              );
            })}
          </div>
        </div>
        <button className="btn" type="button" onClick={lookupByStationDate}>
          Open by station + date
        </button>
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

      {monthList.length > 0 && (
        <div className="table-wrap no-print">
          <table className="sheet clickable-rows">
            <thead>
              <tr>
                <th>Date</th>
                <th>Challan No</th>
                <th>From</th>
                <th>To</th>
                <th>Truck</th>
                <th>Driver</th>
                <th>Agent</th>
              </tr>
            </thead>
            <tbody>
              {monthList.map((row) => (
                <tr key={row.id} onClick={() => openFromList(row)} title="Open challan">
                  <td>{row.challan_date}</td>
                  <td>{row.filename}</td>
                  <td>{row.from_station}</td>
                  <td>{row.to_station}</td>
                  <td>{row.truck_number}</td>
                  <td>{row.driver_name}</td>
                  <td>{row.agent_name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="toolbar no-print">
        <button className="btn secondary" type="button" onClick={save} disabled={!challan}>
          Save changes
        </button>
        <button className="btn secondary" type="button" onClick={openPreview} disabled={!challan}>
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

          <div className="table-scroll-hint muted no-print">Scroll horizontally to see all columns, or use View details.</div>
          <div className="table-wrap table-scroll-x">
            <table className="sheet wide-sheet">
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
                  <th className="no-print">Details</th>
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
                      <button className="btn ghost" type="button" onClick={() => setDetailsItem({ ...item, index })}>
                        View details
                      </button>
                    </td>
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
                    <td colSpan={Math.max(customFields.length + 2, 1)} className="balance-hl">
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

      {detailsItem && (
        <div className="calc-prompt no-print">
          <div className="calc-card stack" style={{ width: 'min(520px, 100%)' }}>
            <h3 style={{ margin: 0 }}>Row {detailsItem.index + 1} details</h3>
            <div className="grid-2">
              <div>
                <div className="muted">GR No</div>
                <div>{detailsItem.gr_number || '—'}</div>
              </div>
              <div>
                <div className="muted">Sender</div>
                <div>{detailsItem.party_name || '—'}</div>
              </div>
              <div>
                <div className="muted">Receiver</div>
                <div>{detailsItem.receiver || '—'}</div>
              </div>
              <div>
                <div className="muted">Agent</div>
                <div>{detailsItem.item_agent || '—'}</div>
              </div>
              <div>
                <div className="muted">Packages</div>
                <div>{detailsItem.packages || '—'}</div>
              </div>
              <div>
                <div className="muted">Content</div>
                <div>{detailsItem.contents || '—'}</div>
              </div>
              <div>
                <div className="muted">Weight</div>
                <div>{detailsItem.weight || '—'}</div>
              </div>
              <div>
                <div className="muted">Rate</div>
                <div>{detailsItem.rate || '—'}</div>
              </div>
              <div>
                <div className="muted">Total</div>
                <div>{money(detailsItem.total_amount)}</div>
              </div>
              <div>
                <div className="muted">Payment Received</div>
                <div>{money(detailsItem.payment_received)}</div>
              </div>
            </div>
            <button className="btn secondary" type="button" onClick={() => setDetailsItem(null)}>
              Close
            </button>
          </div>
        </div>
      )}

      <PrintPreview open={previewOpen} title="Challan print preview" onClose={() => setPreviewOpen(false)}>
        <ChallanPrintSheet challan={challan} />
      </PrintPreview>
    </div>
  );
}
