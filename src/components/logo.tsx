const ACCENT = "#E1512B";

export function Wordmark({ size = 19 }: { size?: number | string }) {
  return (
    <span
      className="inline-flex items-end gap-[0.06em]"
      style={{ fontSize: size }}
    >
      <span
        style={{
          fontFamily: "var(--font-archivo-black), Arial Black, sans-serif",
          letterSpacing: "-0.01em",
          lineHeight: 1,
        }}
      >
        Futels
      </span>
      <span
        aria-hidden="true"
        style={{
          width: "0.19em",
          height: "0.19em",
          marginBottom: "0.02em",
          background: ACCENT,
          flex: "none",
        }}
      />
    </span>
  );
}
