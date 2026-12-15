/** Polished red/blue SVG truck labeled SAI ASHOK (fallback when no uploaded image). */
export default function SaiAshokTruck({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 220 110" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="cabBlue" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#5aa0ff" />
          <stop offset="100%" stopColor="#1f5fd6" />
        </linearGradient>
        <linearGradient id="boxRed" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ff6b6b" />
          <stop offset="100%" stopColor="#c62828" />
        </linearGradient>
      </defs>
      <ellipse cx="110" cy="96" rx="88" ry="6" fill="rgba(0,0,0,0.18)" />
      <rect x="18" y="34" width="108" height="46" rx="6" fill="url(#boxRed)" />
      <rect x="28" y="42" width="88" height="18" rx="3" fill="rgba(255,255,255,0.18)" />
      <text x="72" y="55" textAnchor="middle" fill="#fff" fontSize="11" fontFamily="Segoe UI, Trebuchet MS, sans-serif" fontWeight="700">
        SAI ASHOK
      </text>
      <path d="M126 48 h34 l18 18 v14 h-52 z" fill="url(#cabBlue)" />
      <path d="M148 52 h10 l10 12 h-20 z" fill="#dcecff" opacity="0.9" />
      <rect x="126" y="74" width="52" height="8" fill="#2a3a4e" />
      <circle cx="46" cy="86" r="12" fill="#1a2433" />
      <circle cx="46" cy="86" r="5" fill="#9aa8b8" />
      <circle cx="156" cy="86" r="12" fill="#1a2433" />
      <circle cx="156" cy="86" r="5" fill="#9aa8b8" />
      <rect x="188" y="68" width="8" height="6" rx="1" fill="#f7b731" />
    </svg>
  );
}
