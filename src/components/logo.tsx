import type { CSSProperties } from "react";

// The Futels mark: three rounded blocks, one per brand colour, that snap
// together into an F. Each block is a tool; together they make the company.
// Drawn on a 52x56 grid; the favicon (src/app/icon.svg) and the generated
// apple-icon use the same blocks.
export const MARK_VIEWBOX = { width: 52, height: 56 } as const;
export const MARK_RADIUS = 6.5;
export const MARK_BLOCKS = [
  { x: 0, y: 0, width: 17, height: 56, fill: "#C97A22" }, // stem, brass
  { x: 21, y: 0, width: 31, height: 17, fill: "#E1512B" }, // top bar, vermilion
  { x: 21, y: 21, width: 21, height: 17, fill: "#5C7C6E" }, // middle bar, sage
] as const;

export function LogoMark({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg
      viewBox={`0 0 ${MARK_VIEWBOX.width} ${MARK_VIEWBOX.height}`}
      className={className}
      style={style}
      aria-hidden="true"
      focusable="false"
    >
      {MARK_BLOCKS.map((block) => (
        <rect key={block.fill} {...block} rx={MARK_RADIUS} />
      ))}
    </svg>
  );
}

/** Mark + "Futels" lockup. The text takes the surrounding colour (white on dark, ink on light).
 *  With `product`, the product's name follows in a lighter weight: "Futels Education".
 *  `mark={false}` drops the F for lists where it would repeat on every row (the product menu). */
export function Wordmark({ size = 19, product, mark = true }: { size?: number | string; product?: string; mark?: boolean }) {
  return (
    <span className="inline-flex items-center" style={{ fontSize: size, gap: "0.28em", lineHeight: 1 }}>
      {mark && <LogoMark style={{ height: "0.92em", width: "auto", flex: "none" }} />}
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
