import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { money } from '../lib/api';
import PrintPreview from './PrintPreview';
import ChallanPrintSheet from './ChallanPrintSheet';
import TruckSaveAnimation from './TruckSaveAnimation';
import IconButton, { DeleteIcon } from './IconButton';

function withDerived(item, basis = 'weight') {
  const weight = Number(item.weight) || 0;
  const rate = Number(item.rate) || 0;
  const packages = Number(item.packages) || 0;
  const total_by_rate = weight * rate;
  const total_by_packages = packages * rate;
  return {
    ...item,
    total_by_rate,
    total_by_packages,
    total_amount: basis === 'packages' ? total_by_packages : total_by_rate,
  };
}

function applyBasis(items, basis) {
  return (items || []).map((item, index) => ({
    ...withDerived(item, basis),
    serial_number: index + 1,
  }));
}

export default function ChallanEditorModal({
  open,
  title = 'Challan',
  initial,
  agents = [],
  customFields = [],
  onClose,
  onSave,
  onAfterSave,
  /** When true, play truck anim only for brand-new challans (no id yet). */
  playTruckAnim = false,
}) {
  const [draft, setDraft] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [animOpen, setAnimOpen] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const isNewChallan = !initial?.id;

  useEffect(() => {
    if (!open || !initial) return;
    const basis = initial.total_basis === 'packages' ? 'packages' : 'weight';
    setDraft({
      ...initial,
      total_basis: basis,
      items: applyBasis(initial.items || [], basis),
    });
    setErr('');
  }, [open, initial]);

  const totals = useMemo(() => {
    if (!draft) return null;
    const items = draft.items || [];
    const sumPackages = items.reduce((s, i) => s + (Number(i.packages) || 0), 0);
    const sumWeight = items.reduce((s, i) => s + (Number(i.weight) || 0), 0);
    const sumTotal = items.reduce((s, i) => s + (Number(i.total_amount) || 0), 0);
    const sumReceived = items.reduce((s, i) => s + (Number(i.payment_received) || 0), 0);
    return { sumPackages, sumWeight, sumTotal, sumReceived, balanceLeft: sumTotal - sumReceived };
  }, [draft]);

  if (!open || !draft) return null;

  const basis = draft.total_basis === 'packages' ? 'packages' : 'weight';

  function updateHeader(key, value) {
    setDraft((d) => ({ ...d, [key]: value }));
  }

  function updateItem(index, key, value) {
    setDraft((d) => ({
      ...d,
      items: d.items.map((row, i) => {
        if (i !== index) return row;
        if (key.startsWith('custom:')) {
          const field = key.slice(7);
          return { ...row, custom_fields: { ...(row.custom_fields || {}), [field]: value } };
        }
        return withDerived({ ...row, [key]: value }, basis);
      }),
    }));
  }

  function addItem() {
    setDraft((d) => ({
      ...d,
      items: [
        ...(d.items || []),
        {
          serial_number: (d.items || []).length + 1,
          item_date: d.challan_date,
          gr_number: '',
          party_name: '',
          receiver: '',
          item_agent: d.agent_name || '',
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
    setDraft((d) => ({
      ...d,
      items: d.items.filter((_, i) => i !== index).map((row, i) => ({ ...row, serial_number: i + 1 })),
    }));
  }

  async function handleSave() {
    setBusy(true);
    setErr('');
    try {
      const payload = {
        ...draft,
        total_basis: basis,
        items: applyBasis(draft.items || [], basis),
      };
      const wasNew = playTruckAnim && isNewChallan && !payload.id;
      const saved = await onSave?.(payload);
      const notice =
        saved?.filename ||
        payload.filename ||
        (payload.id || saved?.id ? `Challan #${payload.id || saved.id}` : 'Challan saved');
      const noticeText = `Saved ${notice}`;
      if (wasNew) {
        setSavedNotice(noticeText);
        setAnimOpen(true);
      } else {
        onClose?.();
        onAfterSave?.(noticeText);
      }
    } catch (error) {
      setErr(error.message || String(error));
    } finally {
      setBusy(false);
    }
  }

  function handlePrint() {
    setDraft((d) => ({
      ...d,
      items: applyBasis(d.items || [], basis),
    }));
    setPreviewOpen(true);
  }

  return createPortal(
    <>
      <div className="modal-overlay no-print" role="dialog" aria-modal="true">
        <div className="modal-sheet challan-modal">
          <div className="modal-toolbar">
            <div>
              <h3>{title}</h3>
              <p className="muted" style={{ margin: 0 }}>
                Review and edit before final save or print
              </p>
            </div>
            <div className="row-actions">
              <button type="button" className="btn" disabled={busy} onClick={handleSave}>
                {busy ? 'Saving…' : 'SAVE'}
              </button>
              <button type="button" className="btn secondary" onClick={handlePrint}>
                PRINT
              </button>
              <button type="button" className="btn ghost" onClick={onClose}>
                Close
              </button>
            </div>
          </div>

          {err && <div className="msg error">{err}</div>}

          <div className="modal-body stack">
            <div className="grid-3">
              <div className="field">
                <label>Challan No.</label>
                <input value={draft.filename || ''} onChange={(e) => updateHeader('filename', e.target.value)} />
              </div>
              <div className="field">
                <label>From</label>
                <input value={draft.from_station || ''} onChange={(e) => updateHeader('from_station', e.target.value)} />
              </div>
              <div className="field">
                <label>To</label>
                <input value={draft.to_station || ''} onChange={(e) => updateHeader('to_station', e.target.value)} />
              </div>
              <div className="field">
                <label>Date</label>
                <input type="date" value={draft.challan_date || ''} onChange={(e) => updateHeader('challan_date', e.target.value)} />
              </div>
              <div className="field">
                <label>Truck</label>
                <input value={draft.truck_number || ''} onChange={(e) => updateHeader('truck_number', e.target.value)} />
              </div>
              <div className="field">
                <label>Driver</label>
                <input value={draft.driver_name || ''} onChange={(e) => updateHeader('driver_name', e.target.value)} />
              </div>
              <div className="field">
                <label>Agent</label>
                <input value={draft.agent_name || ''} onChange={(e) => updateHeader('agent_name', e.target.value)} list="modal-agent-options" />
              </div>
            </div>

            <div className="row-actions">
              <button type="button" className="btn secondary" onClick={addItem}>
                Add row
              </button>
              <span className="muted">
                Total basis: {basis === 'packages' ? 'Packages × Rate' : 'Weight × Rate'}
              </span>
            </div>

            <div className="table-wrap table-scroll-x">
              <table className="sheet challan-entry wide-sheet">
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
                    <th className="col-actions" aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {(draft.items || []).map((item, index) => (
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
                        <input value={item.item_agent || ''} onChange={(e) => updateItem(index, 'item_agent', e.target.value)} list="modal-agent-options" />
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
                      <td className="money">{money(item.total_amount)}</td>
                      <td className="money">{money(item.payment_received)}</td>
                      {customFields.map((f) => (
                        <td key={f.id}>
                          <input
                            value={item.custom_fields?.[f.name] || ''}
                            onChange={(e) => updateItem(index, `custom:${f.name}`, e.target.value)}
                          />
                        </td>
                      ))}
                      <td className="col-actions">
                        <IconButton title="Delete row" variant="danger" onClick={() => removeItem(index)}>
                          <DeleteIcon />
                        </IconButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
                {totals && (
                  <tfoot>
                    <tr>
                      <td colSpan={5}>Totals</td>
                      <td className="money">{money(totals.sumPackages)}</td>
                      <td></td>
                      <td className="money">{money(totals.sumWeight)}</td>
                      <td></td>
                      <td className="money">{money(totals.sumTotal)}</td>
                      <td className="money">{money(totals.sumReceived)}</td>
                      <td colSpan={Math.max(customFields.length + 1, 1)} className="balance-hl money">
                        Balance left: {money(totals.balanceLeft)}
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
            <datalist id="modal-agent-options">
              {agents.map((a) => (
                <option key={a.id} value={a.name} />
              ))}
            </datalist>
          </div>
        </div>
      </div>

      <PrintPreview open={previewOpen} title="Challan print preview" onClose={() => setPreviewOpen(false)}>
        <ChallanPrintSheet challan={draft} />
      </PrintPreview>

      <TruckSaveAnimation
        open={animOpen}
        onDone={() => {
          const notice = savedNotice;
          setAnimOpen(false);
          setSavedNotice('');
          onClose?.();
          if (notice) onAfterSave?.(notice);
        }}
      />
    </>,
    document.body
  );
}
