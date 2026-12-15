import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

/**
 * Shows an on-screen preview and prints via a dedicated iframe so the printed
 * page matches the preview letterhead/layout exactly (no app chrome).
 */
export default function PrintPreview({ open, title = 'Print preview', onClose, children }) {
  const frameRef = useRef(null);
  const sheetRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  function handlePrint() {
    const source = sheetRef.current;
    if (!source) return;

    const iframe = document.createElement('iframe');
    iframe.setAttribute('title', 'Raasta print');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    frameRef.current = iframe;

    const doc = iframe.contentDocument || iframe.contentWindow.document;
    const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
      .map((node) => node.outerHTML)
      .join('\n');

    doc.open();
    doc.write(`<!DOCTYPE html><html><head><meta charset="utf-8" />${styles}
      <style>
        html, body { margin: 0; padding: 0; background: white !important; color: #111 !important; }
        body { overflow: visible !important; }
        .invoice-sheet, .print-document { background: white; color: #111; padding: 1.25rem 1.4rem; }
        @page { margin: 12mm; }
      </style>
    </head><body></body></html>`);
    doc.close();

    const mount = doc.createElement('div');
    mount.className = 'print-document';
    mount.innerHTML = source.innerHTML;
    doc.body.appendChild(mount);

    const cleanup = () => {
      try {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      } catch {
        /* ignore */
      }
      frameRef.current = null;
    };

    const trigger = () => {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      } finally {
        setTimeout(cleanup, 1000);
      }
    };

    // Wait a tick for styles/images
    setTimeout(trigger, 250);
  }

  if (!open) return null;

  return createPortal(
    <div className="preview-overlay no-print" role="dialog" aria-modal="true">
      <div className="preview-panel">
        <div className="preview-toolbar">
          <strong>{title}</strong>
          <div className="row-actions">
            <button type="button" className="btn" onClick={handlePrint}>
              Confirm print
            </button>
            <button type="button" className="btn secondary" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
        <div className="preview-body">
          <div className="print-document" ref={sheetRef}>
            {children}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
