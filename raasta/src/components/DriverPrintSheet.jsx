import LetterheadBlock from './LetterheadBlock';
import { money } from '../lib/api';

export default function DriverPrintSheet({ statement }) {
  if (!statement) return null;
  const purposeEntries = Object.entries(statement.totals?.byPurpose || {});

  return (
    <div className="invoice-sheet">
      <LetterheadBlock />
      <h2 className="report-title">Driver monthly statement — {statement.month}</h2>

      <div className="invoice-meta">
        <div>
          <span>Driver</span>
          <strong>{statement.driver?.name || '—'}</strong>
        </div>
        <div>
          <span>Phone</span>
          <strong>{statement.driver?.phone || '—'}</strong>
        </div>
        <div>
          <span>Month</span>
          <strong>{statement.month || '—'}</strong>
        </div>
        <div>
          <span>Monthly salary</span>
          <strong className="money">₹ {money(statement.totals?.monthlySalary)}</strong>
        </div>
        <div>
          <span>Balance salary left</span>
          <strong className="money">₹ {money(statement.totals?.balanceSalaryLeft)}</strong>
        </div>
      </div>

      <h3 style={{ margin: '0.4rem 0 0.55rem', fontSize: '1rem' }}>Totals by purpose</h3>
      <table className="invoice-table" style={{ marginBottom: '0.9rem' }}>
        <thead>
          <tr>
            <th>Purpose</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {purposeEntries.map(([name, value]) => (
            <tr key={name}>
              <td>{name}</td>
              <td className="money">₹ {money(value)}</td>
            </tr>
          ))}
          {!purposeEntries.length && (
            <tr>
              <td colSpan={2}>No purpose totals this month.</td>
            </tr>
          )}
        </tbody>
      </table>

      <h3 style={{ margin: '0.4rem 0 0.55rem', fontSize: '1rem' }}>Payments</h3>
      <table className="invoice-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Mode</th>
            <th>Stop</th>
            <th>Collected</th>
            <th>Retained</th>
            <th>To company / Given</th>
            <th>Purpose</th>
          </tr>
        </thead>
        <tbody>
          {(statement.payments || []).map((p) => (
            <tr key={p.id}>
              <td>{p.payment_date}</td>
              <td>{p.mode}</td>
              <td>{p.stop_name || '—'}</td>
              <td className="money">{p.mode === 'driver' ? money(p.amount_collected) : '—'}</td>
              <td className="money">
                {p.mode === 'driver'
                  ? `${money(p.retain1_amount)} (${p.retain1_purpose || '—'}) / ${money(p.retain2_amount)} (${
                      p.retain2_purpose || '—'
                    })`
                  : '—'}
              </td>
              <td className="money">
                {p.mode === 'driver' ? money(p.amount_to_company) : money(p.amount_given)}
              </td>
              <td>{p.mode === 'company' ? p.purpose : '—'}</td>
            </tr>
          ))}
          {!(statement.payments || []).length && (
            <tr>
              <td colSpan={7}>No payments this month.</td>
            </tr>
          )}
        </tbody>
      </table>

      <div className="invoice-meta" style={{ marginTop: '0.9rem' }}>
        <div>
          <span>Money collected</span>
          <strong className="money">₹ {money(statement.totals?.moneyCollected)}</strong>
        </div>
        <div>
          <span>Amount retained</span>
          <strong className="money">₹ {money(statement.totals?.amountRetained)}</strong>
        </div>
        <div>
          <span>Owed / net</span>
          <strong className="money">₹ {money(statement.totals?.owed)}</strong>
        </div>
        <div>
          <span>Received as salary</span>
          <strong className="money">₹ {money(statement.totals?.receivedAsSalary)}</strong>
        </div>
        <div>
          <span>Received as other</span>
          <strong className="money">₹ {money(statement.totals?.receivedAsOther)}</strong>
        </div>
        <div>
          <span>Balance salary left</span>
          <strong className="money">₹ {money(statement.totals?.balanceSalaryLeft)}</strong>
        </div>
      </div>
    </div>
  );
}
