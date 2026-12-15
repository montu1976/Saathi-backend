import { useEffect } from 'react';

export default function Toast({ message, onClose, ms = 2200 }) {
  useEffect(() => {
    if (!message) return undefined;
    const t = setTimeout(() => onClose?.(), ms);
    return () => clearTimeout(t);
  }, [message, onClose, ms]);

  if (!message) return null;
  return <div className="toast-banner no-print">{message}</div>;
}
