import LetterheadBlock from './LetterheadBlock';
import { money } from '../lib/api';

export default function ReportPrintSheet({ rows = [], filters = {} }) {
  return (
    <div className="invoice-sheet">
      <LetterheadBlock />
      <h2 className="report-title">Challan Report</h2>
      <div className="invoice-meta report-filters">
        {filters.date_from && (
          <div>
            <span>Date From</span>
            <strong>{filters.date_from}</strong>
          </div>
        )}
        {filters.date_to && (
          <div>
            <span>Date To</span>
            <strong>{filters.date_to}</strong>
          </div>
        )}
        {filters.month && (
          <div>
            <span>Month</span>
            <strong>{filters.month}</strong>
          </div>
        )}
        {filters.station_name && (
          <div>
            <span>Station</span>
            <strong>{filters.station_name}</strong>
          </div>
        )}
        {filters.agent_name && (
          <div>
            <span>Agent</span>
            <strong>{filters.agent_name}</strong>
          </div>
        )}
        {filters.party_name && (
          <div>
            <span>Party</span>
            <strong>{filters.party_name}</strong>
          </div>
        )}
        {filters.truck_number && (
          <div>
            <span>Truck</span>
            <strong>{filters.truck_number}</strong>
          </div>
        )}
      </div>
      <table className="invoice-table">
        <thead>
          <tr>
            <th>S.No</th>
            <th>Challan No</th>
            <th>Date</th>
            <th>From</th>
            <th>To</th>
            <th>Truck No</th>
            <th>Driver</th>
            <th>Agent</th>
            <th>Total</th>
            <th>Payment Received</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, index) => (
            <tr key={r.id}>
              <td>{index + 1}</td>
              <td>{r.filename}</td>
              <td>{r.challan_date}</td>
              <td>{r.from_station}</td>
              <td>{r.to_station}</td>
              <td>{r.truck_number}</td>
              <td>{r.driver_name}</td>
              <td>{r.agent_name}</td>
              <td className="money">{money(r.total_amount)}</td>
              <td className="money">{money(r.total_received)}</td>
            </tr>
          ))}
          {!rows.length && (
            <tr>
              <td colSpan={10}>No records</td>
            </tr>
          )}
        </tbody>
      </table>
      <div className="invoice-signs">
        <div>Sign of Driver/Owner</div>
        <div>Sign of Loading Clerk</div>
      </div>
    </div>
  );
}
