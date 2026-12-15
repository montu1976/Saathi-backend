import { LETTERHEAD } from '../lib/letterhead';

export default function LetterheadBlock() {
  return (
    <header className="letterhead">
      <div className="letterhead-top">
        <span>GSTIN: {LETTERHEAD.gstin}</span>
        <span>Mob: {LETTERHEAD.phones}</span>
      </div>
      <h1 className="letterhead-company">{LETTERHEAD.company}</h1>
      <p className="letterhead-address">{LETTERHEAD.address}</p>
    </header>
  );
}
