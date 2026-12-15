import LetterheadBlock from './LetterheadBlock';
import { money } from '../lib/api';

export default function ChallanPrintSheet({ challan }) {
  if (!challan) return null;
  const items = challan.items || [];
  const sumTotal = items.reduce((s, i) => s + (Number(i.total_amount) || 0), 0);
  const sumReceived = items.reduce((s, i) => s + (Number(i.payment_received) || 0), 0);
  const balance = sumTotal - sumReceived;

  return (
    <div className="invoice-sheet">
      <LetterheadBlock />
      <div className="invoice-meta">
        <div>
          <span>Challan No.</span>
          <strong>{challan.filename || '—'}</strong>
        </div>
        <div>
          <span>Driver Name</span>
          <strong>{challan.driver_name || '—'}</strong>
        </div>
        <div>
          <span>Date</span>
          <strong>{challan.challan_date || '—'}</strong>
        </div>
        <div>
          <span>Truck No.</span>
          <strong>{challan.truck_number || '—'}</strong>
        </div>
        <div>
          <span>From</span>
          <strong>{challan.from_station || '—'}</strong>
        </div>
        <div>
          <span>To</span>
          <strong>{challan.to_station || '—'}</strong>
        </div>
      </div>

      <table className="invoice-table">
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
          </tr>
        </thead>
        <tbody>
          {items.map((item, index) => (
            <tr key={item.id || index}>
              <td>{index + 1}</td>
              <td>{item.gr_number || ''}</td>
              <td>{item.party_name || item.sender || ''}</td>
              <td>{item.receiver || ''}</td>
              <td>{item.item_agent || challan.agent_name || ''}</td>
              <td>{item.packages || ''}</td>
              <td>{item.contents || ''}</td>
              <td>{item.weight || ''}</td>
              <td>{item.rate || ''}</td>
              <td className="money">{money(item.total_amount)}</td>
              <td className="money">{money(item.payment_received)}</td>
            </tr>
          ))}
          {!items.length && (
            <tr>
              <td colSpan={11}>&nbsp;</td>
            </tr>
          )}
        </tbody>
      </table>

      <div className="invoice-balance">
        <span>BALANCE</span>
        <strong>{money(balance)}</strong>
      </div>

      <div className="invoice-signs">
        <div>Sign of Driver/Owner</div>
        <div>Sign of Loading Clerk</div>
      </div>
    </div>
  );
}
