// A drawn payment card for the Futels Finance product card: an illustration, not a real card
// (4242 is the well-known test-card ending, never a real number).

export function PaymentCard() {
  return (
    <svg className="fin-card" viewBox="0 0 160 100" role="img" aria-label="Illustration: a payment card">
      <defs>
        <linearGradient id="fin-card-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d98a2e" />
          <stop offset="0.55" stopColor="#c97a22" />
          <stop offset="1" stopColor="#e1512b" />
        </linearGradient>
        <clipPath id="fin-card-clip">
          <rect width="160" height="100" rx="12" />
        </clipPath>
      </defs>
      <g clipPath="url(#fin-card-clip)">
        <rect width="160" height="100" fill="url(#fin-card-fill)" />
        {/* soft sheen */}
        <circle cx="150" cy="-10" r="70" fill="#fff" fillOpacity="0.1" />
        <circle cx="-20" cy="120" r="60" fill="#000" fillOpacity="0.07" />
        {/* chip */}
        <rect x="16" y="34" width="24" height="18" rx="4" fill="#f6d9a6" />
        <path d="M16 43h24M28 34v18M22 34v6M34 46v6" stroke="#c8994e" strokeWidth="1.1" />
        {/* contactless */}
        <path d="M48 37a8 8 0 0 1 0 12M52 34a12 12 0 0 1 0 18" fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="1.6" strokeLinecap="round" />
        {/* Futels mark, in white */}
        <rect x="130" y="12" width="5" height="15" rx="2.5" fill="#fff" fillOpacity="0.9" />
        <rect x="137" y="12" width="9" height="6" rx="3" fill="#fff" fillOpacity="0.7" />
        <rect x="137" y="20" width="6" height="6" rx="3" fill="#fff" fillOpacity="0.55" />
        <text x="16" y="78" fill="#fff" fontSize="11" fontWeight="600" letterSpacing="1.5">
          •••• 4242
        </text>
        <text x="16" y="90" fill="#fff" fillOpacity="0.7" fontSize="7" letterSpacing="0.8">
          BUSINESS
        </text>
      </g>
    </svg>
  );
}
