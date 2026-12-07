import { useEffect } from 'react';

export default function PrintPreview({ open, title = 'Print preview', onClose, onPrint, children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  function handlePrint() {
    document.body.classList.add('printing-preview');
    const cleanup = () => {
      document.body.classList.remove('printing-preview');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    if (onPrint) onPrint();
    else window.print();
    // Fallback cleanup if afterprint does not fire
    setTimeout(cleanup, 1500);
  }

  return (
    <div className="preview-overlay no-print-chrome" role="dialog" aria-modal="true">
      <div className="preview-panel">
        <div className="preview-toolbar no-print">
          <strong>{title}</strong>
          <div className="row-actions">
            <button type="button" className="btn" onClick={handlePrint}>
              Print
            </button>
            <button type="button" className="btn secondary" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
        <div className="preview-body">
          <div className="print-document">{children}</div>
        </div>
      </div>
    </div>
  );
}
