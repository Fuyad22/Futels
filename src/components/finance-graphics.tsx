// Small line icons for the Finance page's cards (styles in marketing-finance.css, "fin-icon").

const ICONS: Record<string, React.ReactNode> = {
  budget: <path d="M5 4h11l3 3v13H5zM9 12h6M9 16h6M9 8h3" />,
  "cash-flow": <path d="M4 17l5-5 4 3 7-8M15 7h5v5" />,
  pricing: <path d="M3 12l9-9h7v7l-9 9zM15.5 7.5h.01" />,
  bookkeeping: <path d="M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12M9 8h6" />,
  invoices: <path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3" />,
  dues: <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2" />,
  dashboard: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  custom: <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z" />,
};

/** The small round icon at the top of each Finance card. */
export function FinanceIcon({ name }: { name: string }) {
  return (
    <span className="fin-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        {ICONS[name]}
      </svg>
    </span>
  );
}
