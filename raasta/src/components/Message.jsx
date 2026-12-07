export default function Message({ type = 'ok', children }) {
  if (!children) return null;
  return <div className={`msg ${type === 'error' ? 'error' : 'ok'}`}>{children}</div>;
}
