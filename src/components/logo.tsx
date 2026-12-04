import { useId, type CSSProperties } from "react";

// The Futels mark: three rounded blocks, one per brand colour, that snap
// together into an F. Each block is a tool; together they make the company.
// Drawn on a 52x56 grid; the favicon (src/app/icon.svg), the generated apple-icon and
// brand/scripts/render_logo_enhanced.mjs use the same blocks. Each block has a soft
// same-hue gradient (light top-left, deeper bottom-right) and a light tinted shadow.
export const MARK_VIEWBOX = { width: 52, height: 56 } as const;
export const MARK_RADIUS = 6.5;
export const MARK_BLOCKS = [
  { x: 0, y: 0, width: 17, height: 56, fill: "#C97A22", shades: ["#D98B31", "#C97A22", "#B4691A"] }, // stem, brass
  { x: 21, y: 0, width: 31, height: 17, fill: "#E1512B", shades: ["#EA6139", "#E1512B", "#CC4220"] }, // top bar, vermilion
  { x: 21, y: 21, width: 21, height: 17, fill: "#5C7C6E", shades: ["#719485", "#5C7C6E", "#4E6B5E"] }, // middle bar, sage
] as const;

export function LogoMark({ className, style }: { className?: string; style?: CSSProperties }) {
  // Unique gradient/filter ids: the mark can appear several times on one page.
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <svg
      viewBox={`0 0 ${MARK_VIEWBOX.width} ${MARK_VIEWBOX.height}`}
      className={className}
      style={{ overflow: "visible", ...style }}
      aria-hidden="true"
      focusable="false"
    >
      {/* The rects come first so CSS can address them as rect:nth-child(1..3). */}
      {MARK_BLOCKS.map(({ x, y, width, height, fill }, i) => (
        <rect key={fill} x={x} y={y} width={width} height={height} rx={MARK_RADIUS} fill={`url(#${id}g${i})`} filter={`url(#${id}s${i})`} />
      ))}
      <defs>
        {MARK_BLOCKS.map(({ x, y, width, height, shades }, i) => (
          <linearGradient key={`g${i}`} id={`${id}g${i}`} gradientUnits="userSpaceOnUse" x1={x} y1={y} x2={x + width} y2={y + height}>
            <stop offset="0" stopColor={shades[0]} />
            <stop offset=".5" stopColor={shades[1]} />
            <stop offset="1" stopColor={shades[2]} />
          </linearGradient>
        ))}
        {MARK_BLOCKS.map(({ shades }, i) => (
          <filter key={`s${i}`} id={`${id}s${i}`} x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="0" dy="1" stdDeviation="1.1" floodColor={shades[2]} floodOpacity=".32" />
          </filter>
        ))}
      </defs>
    </svg>
  );
}

/** Mark + "Futels" lockup. The text takes the surrounding colour (white on dark, ink on light).
 *  With `product`, the product's name follows in a lighter weight: "Futels Education". */
export function Wordmark({ size = 19, product }: { size?: number | string; product?: string }) {
  return (
    <span className="inline-flex items-center" style={{ fontSize: size, gap: "0.28em", lineHeight: 1 }}>
      <LogoMark style={{ height: "0.92em", width: "auto", flex: "none" }} />
      <span
        style={{
          fontFamily: "var(--font-google-sans-flex), ui-sans-serif, system-ui, sans-serif",
          // A product lockup matches the product apps' own logo (e.g. Futels Education):
          // a lighter "Futels" and the product name in grey.
          fontWeight: product ? 500 : 680,
          letterSpacing: product ? "-0.02em" : "-0.03em",
        }}
      >
        Futels
        {product && <span style={{ fontWeight: 400, color: "#66656b" }}> {product}</span>}
      </span>
    </span>
  );
}

/** Just a product's name ("Education"), in the same type as the lockup. For lists where every
 *  row would otherwise start with "Futels" (the product menu). */
export function ProductName({ size = 17, children }: { size?: number | string; children: string }) {
  return (
    <span
      style={{
        fontSize: size,
        lineHeight: 1,
        fontFamily: "var(--font-google-sans-flex), ui-sans-serif, system-ui, sans-serif",
        fontWeight: 500,
        letterSpacing: "-0.02em",
      }}
    >
      {children}
    </span>
  );
}
